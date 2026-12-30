import { env } from '../config/env.js';
import { cloudinaryReady, destroyImage, uploadBuffer } from '../config/cloudinary.js';
import { MERCHANTS } from '../config/merchants.js';
import { providers } from '../integrations/index.js';
import { COOKIE } from '../middleware/auth.js';
import { AffiliateLink, Banner, Blog, Brand, Category, ContactMessage, Deal, ImportRule, MatchReview, MerchantListing, OfferData, Page, Product, SyncLog } from '../models/index.js';
import * as auth from '../services/auth.service.js';
import { analytics as buildAnalytics, dashboard as buildDashboard } from '../services/analytics.service.js';
import { findDuplicates, mergeProducts, resolveReview } from '../services/import.service.js';
import { JOBS, runImport, runImportRules } from '../services/jobs.service.js';
import { identify, rejectReason } from '../services/matching.service.js';
import { ApiError, notFound } from '../utils/http.js';
import { clearCache } from '../utils/memoryCache.js';
import { crud } from './crud.js';

// ---------- Sign-in ----------
const cookie = { httpOnly: true, secure: env.isProd, sameSite: 'strict', path: '/' };
const profile = ({ _id, name, email, lastLoginAt }) => ({ id: _id, name, email, lastLoginAt });
const startSession = (res, admin) => res.cookie(COOKIE, auth.signToken(admin), { ...cookie, maxAge: env.jwtHours * 3600_000 }).json(profile(admin));

export const login = async (req, res) => startSession(res, await auth.login(req.body.email, req.body.password));
export const me = (req, res) => res.json(profile(req.admin));
export async function logout(req, res) {
  req.admin.tokenVersion += 1;
  await req.admin.save();
  res.clearCookie(COOKIE, cookie).status(204).end();
}
export const password = async (req, res) => startSession(res, await auth.changePassword(req.admin._id, req.body.current, req.body.next));

// ---------- Overview ----------
export const dashboard = async (_req, res) => res.json(await buildDashboard());
export const analytics = async (req, res) => res.json(await buildAnalytics([7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30));

// ---------- Simple sections ----------
export const categories = crud(Category, {
  label: 'This category', sort: { order: 1, name: 1 }, slugFrom: 'name',
  guardDelete: async (doc) => (await Product.exists({ category: doc._id })) && 'Move or delete the products in this category first'
});
export const brands = crud(Brand, {
  label: 'This brand', sort: { name: 1 }, slugFrom: 'name',
  guardDelete: async (doc) => (await Product.exists({ brand: doc._id })) && 'Move or delete the products of this brand first'
});
export const links = crud(AffiliateLink, { label: 'This link', search: ['url', 'note'], sort: { source: -1, updatedAt: -1 }, populate: [['product', 'name slug']], filters: ['merchant', 'source', 'product'] });
export const deals = crud(Deal, { label: 'This deal', search: ['title'], populate: [['product', 'name slug']], filters: ['merchant', 'source'] });
export const banners = crud(Banner, { label: 'This banner', search: ['title'], sort: { order: 1 } });
export const blogs = crud(Blog, { label: 'This article', search: ['title'], slugFrom: 'title', populate: [['products', 'name slug'], ['category', 'name slug']], filters: ['status', 'type'] });
export const pages = crud(Page, { label: 'This page', search: ['title', 'slug'], sort: { title: 1 } });
export const rules = crud(ImportRule, { label: 'This rule', search: ['query'], populate: [['category', 'name']], filters: ['merchant'] });
export const messages = crud(ContactMessage, { label: 'This message', search: ['name', 'email', 'subject'] });

export async function readMessage(req, res) {
  const doc = await ContactMessage.findByIdAndUpdate(req.params.id, { $set: { read: true } }, { new: true }).lean();
  if (!doc) throw notFound('This message');
  res.json(doc);
}

// ---------- Products ----------
export const products = crud(Product, {
  label: 'This product', search: ['searchText'], slugFrom: 'name', populate: [['brand', 'name slug'], ['category', 'name slug filters']], filters: ['status', 'category', 'brand'],
  async prepare(data, doc) {
    if (!data.match) return;
    const match = { ...(doc.match?.toObject?.() ?? doc.match), ...data.match };
    for (const key of ['ram', 'storage', 'color', 'network', 'modelNumber']) match[key] = match[key] || undefined;
    if (match.color) match.color = match.color.toLowerCase();
    if (match.modelNumber) match.modelNumber = match.modelNumber.toUpperCase().replace(/[\s/_]+/g, '-');
    match.modelTokens = (match.modelTokens ?? []).map((t) => t.toLowerCase());
    data.match = match;
    const [category, brand] = await Promise.all([Category.findById(data.category).lean(), Brand.findById(data.brand).lean()]);
    const brandKey = identify({ title: brand.name, brand: brand.name }, category.slug).brand;
    const family = match.modelTokens.length ? `${category.slug}|${brandKey}|${[...match.modelTokens].sort().join(' ')}` : null;
    data.familyKey = family;
    data.fingerprint = category.slug === 'mobiles' ? (family && match.storage && match.color ? `${family}|${match.ram ?? '?'}|${match.storage}|${match.color}` : null) : match.modelNumber ? `${category.slug}|${brandKey}|${match.modelNumber}` : null;
  }
});

/** The product with its store listings, live offers and links, for the editor. */
export async function readProduct(req, res) {
  const item = await Product.findById(req.params.id).populate('brand', 'name slug').populate('category', 'name slug filters').lean();
  if (!item) throw notFound('This product');
  const [listings, offers, productLinks] = await Promise.all([MerchantListing.find({ product: item._id }).lean(), OfferData.find({ product: item._id, expiresAt: { $gt: new Date() } }).lean(), AffiliateLink.find({ product: item._id }).lean()]);
  res.json({ ...item, listings: listings.map((l) => ({ ...l, offer: offers.find((o) => String(o.listing) === String(l._id)) })), links: productLinks });
}

export async function deleteProduct(req, res) {
  const { id } = req.params;
  if (!(await Product.exists({ _id: id }))) throw notFound('This product');
  await Promise.all([MerchantListing.deleteMany({ product: id }), OfferData.deleteMany({ product: id }), AffiliateLink.deleteMany({ product: id }), Product.deleteOne({ _id: id })]);
  clearCache();
  res.status(204).end();
}

export async function setStatus(req, res) {
  const ids = [].concat(req.body?.ids ?? []).filter((v) => /^[a-f\d]{24}$/i.test(v)).slice(0, 200);
  const { status } = req.body ?? {};
  if (!ids.length || !['draft', 'published', 'archived'].includes(status)) throw new ApiError(400, 'Choose products and a status');
  await Product.updateMany({ _id: { $in: ids } }, { $set: { status } });
  if (status === 'published') await Product.updateMany({ _id: { $in: ids }, publishedAt: null }, { $set: { publishedAt: new Date() } });
  clearCache();
  res.json({ updated: ids.length });
}

/** Removes a wrongly joined listing. The item can then be imported again. */
export async function detachListing(req, res) {
  const listing = await MerchantListing.findByIdAndDelete(req.params.id);
  if (!listing) throw notFound('This listing');
  await Promise.all([OfferData.deleteOne({ listing: listing._id }), AffiliateLink.deleteOne({ listing: listing._id })]);
  const { refreshPricing } = await import('../services/pricing.service.js');
  if (listing.product) await refreshPricing(listing.product);
  clearCache();
  res.status(204).end();
}

export const duplicates = async (_req, res) => res.json({ items: await findDuplicates() });
export async function merge(req, res) {
  const kept = await mergeProducts(req.body.keep, req.body.remove);
  clearCache();
  res.json({ message: 'Products merged', product: kept._id });
}

// ---------- Matching ----------
export async function reviews(_req, res) {
  const items = await MatchReview.find({ expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(100).populate('candidates.product', 'name slug match').populate('category', 'name').lean();
  res.json({
    items: items.map(({ item, ...r }) => ({ ...r, candidates: r.candidates.filter((c) => c.product), item: { title: item.title, price: item.price, url: item.url, image: item.images?.[0]?.url, merchantProductId: item.merchantProductId } }))
  });
}
export async function resolve(req, res) {
  const result = await resolveReview(req.params.id, req.body);
  clearCache();
  res.json(result);
}

// ---------- Store APIs ----------
export async function integrations(_req, res) {
  const items = await Promise.all(
    Object.values(providers).map(async (p) => ({
      id: p.id, name: `${MERCHANTS[p.id].name}${p.demo ? ' (demo data)' : ''}`, configured: p.configured, usage: p.usage(),
      listings: await MerchantListing.countDocuments({ merchant: p.id, status: { $in: ['active', 'unavailable'] } }),
      due: await MerchantListing.countDocuments({ merchant: p.id, status: { $in: ['active', 'unavailable'] }, nextSyncAt: { $lte: new Date() } }),
      lastSync: await SyncLog.findOne({ job: 'prices', merchant: p.id }).sort({ startedAt: -1 }).lean()
    }))
  );
  res.json({ items, images: cloudinaryReady, scheduler: env.enableCron, offerHours: env.offerTtlMs / 3600_000, refreshMinutes: env.priceRefreshMs / 60_000 });
}
const providerFor = (name) => {
  if (!Object.hasOwn(providers, name)) throw notFound('This store');
  return providers[name];
};
export async function testIntegration(req, res) {
  const started = Date.now();
  const result = await providerFor(req.params.merchant).test();
  res.json({ ...result, ms: Date.now() - started });
}

/** Shows what an import would bring in, without saving anything. */
export async function previewImport(req, res) {
  const { merchant, query, category: categoryId, maxItems } = req.body;
  const category = await Category.findById(categoryId).lean();
  if (!category) throw new ApiError(400, 'Choose a category');
  const items = await providers[merchant].search(query, maxItems);
  const known = await MerchantListing.find({ merchant, merchantProductId: { $in: items.map((i) => i.merchantProductId) } }).lean();
  res.json({
    items: items.map((item) => {
      const facts = identify(item, category.slug);
      return { merchantProductId: item.merchantProductId, title: item.title, image: item.images[0]?.url, price: item.price, inStock: item.inStock, url: item.url, readAs: facts.name, problem: rejectReason(item, facts), imported: known.some((k) => k.merchantProductId === item.merchantProductId) };
    })
  });
}
export const startImport = async (req, res) => {
  const { category, ...rest } = req.body;
  res.json(await runImport({ ...rest, categoryId: category }));
};
export const runRule = async (req, res) => res.json(await runImportRules({ trigger: 'manual', ruleId: req.params.id }));

export async function runJob(req, res) {
  if (!Object.hasOwn(JOBS, req.params.job)) throw notFound('This job');
  const force = req.body?.force === true && req.params.job.startsWith('prices');
  res.json(await JOBS[req.params.job]({ trigger: 'manual', ...(force && { force: true }) }));
}
export async function logs(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const filter = { ...(['success', 'partial', 'failed', 'skipped', 'running'].includes(req.query.status) && { status: req.query.status }) };
  const [items, total] = await Promise.all([SyncLog.find(filter).sort({ startedAt: -1 }).skip((page - 1) * 30).limit(30).lean(), SyncLog.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.max(Math.ceil(total / 30), 1) });
}

// ---------- Images ----------
export async function uploadImage(req, res) {
  if (!cloudinaryReady) throw new ApiError(409, 'Image upload needs the Cloudinary settings in the backend .env');
  if (!['owned', 'licensed'].includes(req.body?.licence)) throw new ApiError(400, 'Say whether you own the image or have a licence for it');
  const folder = ['products', 'categories', 'brands', 'banners', 'blog', 'deals'].includes(req.body.folder) ? req.body.folder : 'products';
  const result = await uploadBuffer(req.file.buffer, folder);
  res.status(201).json({ url: result.secure_url, publicId: result.public_id, licence: req.body.licence, alt: String(req.body.alt ?? '').slice(0, 160) });
}
export async function deleteImage(req, res) {
  const publicId = String(req.body?.publicId ?? '');
  if (!publicId.startsWith('taraju/')) throw new ApiError(400, 'That image was not uploaded here');
  if (cloudinaryReady) await destroyImage(publicId);
  res.status(204).end();
}

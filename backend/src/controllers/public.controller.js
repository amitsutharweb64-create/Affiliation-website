import { env } from '../config/env.js';
import { cloudinaryReady } from '../config/cloudinary.js';
import { dbReady } from '../config/db.js';
import { JOBS } from '../services/jobs.service.js';
import { recordEvent } from '../services/analytics.service.js';
import { compareProducts, getProduct, listDeals, listProducts, shelf, suggest, toCards } from '../services/catalog.service.js';
import { sameSecret } from '../middleware/client.js';
import { Banner, Blog, Brand, Category, ContactMessage, Page, Product } from '../models/index.js';
import { ApiError, notFound } from '../utils/http.js';
import { cached } from '../utils/memoryCache.js';

const MINUTE = 60_000;

export const health = (_req, res) => res.status(dbReady() ? 200 : 503).json({ ok: dbReady(), images: cloudinaryReady });

export async function home(_req, res) {
  res.json(
    await cached('home', MINUTE, async () => {
      const now = new Date();
      const running = { active: true, $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }, { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] }] };
      const [banners, trending, difference, discount, featured, newest, deals, guides, total] = await Promise.all([
        Banner.find(running).sort({ order: 1 }).limit(6).lean(),
        shelf('trending'), shelf('difference', 8), shelf('discount'), shelf('featured'), shelf('newest'),
        listDeals({ limit: 10 }),
        Blog.find({ status: 'published' }).sort({ publishedAt: -1 }).limit(3).select('-body').lean(),
        Product.countDocuments({ status: 'published' })
      ]);
      return { banners, trending, difference, discount, featured, newest, deals, guides, total };
    })
  );
}

/** Categories, with product counts and their brands, for the header and filters. */
export async function navigation(_req, res) {
  res.json(
    await cached('nav', 5 * MINUTE, async () => {
      const [categories, rows] = await Promise.all([
        Category.find({ active: true }).sort({ order: 1, name: 1 }).select('name slug icon description image').lean(),
        Product.aggregate([{ $match: { status: 'published' } }, { $group: { _id: { category: '$category', brand: '$brand' }, count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $lookup: { from: Brand.collection.name, localField: '_id.brand', foreignField: '_id', as: 'b' } }, { $unwind: '$b' }])
      ]);
      return categories.map((c) => {
        const own = rows.filter((r) => String(r._id.category) === String(c._id));
        return { ...c, count: own.reduce((n, r) => n + r.count, 0), brands: own.slice(0, 10).map((r) => ({ name: r.b.name, slug: r.b.slug, logo: r.b.logo })) };
      });
    })
  );
}

export const products = async (req, res) => res.json(await listProducts(req.query));

export async function product(req, res) {
  const found = await getProduct(req.params.slug);
  if (!found) throw notFound('This product');
  res.json(found);
}
export const suggestions = async (req, res) => res.json(await suggest(req.query.q));
export const compare = async (req, res) => res.json({ items: await compareProducts(req.query.slugs) });
export const deals = async (req, res) => res.json({ items: await listDeals({ merchant: req.query.store }) });

export async function category(req, res) {
  const found = await Category.findOne({ slug: String(req.params.slug), active: true }).lean();
  if (!found) throw notFound('This category');
  res.json(found);
}
export async function brands(_req, res) {
  const rows = await Product.aggregate([{ $match: { status: 'published' } }, { $group: { _id: '$brand', count: { $sum: 1 } } }, { $lookup: { from: Brand.collection.name, localField: '_id', foreignField: '_id', as: 'b' } }, { $unwind: '$b' }, { $match: { 'b.active': true } }, { $project: { _id: 0, name: '$b.name', slug: '$b.slug', logo: '$b.logo', count: 1 } }, { $sort: { name: 1 } }]);
  res.json({ items: rows });
}
export async function brand(req, res) {
  const found = await Brand.findOne({ slug: String(req.params.slug), active: true }).lean();
  if (!found) throw notFound('This brand');
  res.json(found);
}

export async function blogs(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = 12;
  const filter = { status: 'published', ...(['guide', 'article'].includes(req.query.type) && { type: req.query.type }) };
  const [items, total] = await Promise.all([Blog.find(filter).sort({ publishedAt: -1 }).skip((page - 1) * limit).limit(limit).select('-body').populate('category', 'name slug').lean(), Blog.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
}
export async function blog(req, res) {
  const found = await Blog.findOne({ slug: String(req.params.slug), status: 'published' }).populate('category', 'name slug').lean();
  if (!found) throw notFound('This article');
  const linked = await Product.find({ _id: { $in: found.products ?? [] }, status: 'published' }).populate('brand', 'name slug').populate('category', 'name slug').lean();
  res.json({ ...found, products: await toCards(linked) });
}
export async function page(req, res) {
  const found = await Page.findOne({ slug: String(req.params.slug) }).lean();
  if (!found) throw notFound('This page');
  res.json(found);
}

export async function sitemap(_req, res) {
  const pick = (Model, filter) => Model.find({ ...filter, 'seo.noindex': { $ne: true } }).select('slug updatedAt').sort({ updatedAt: -1 }).limit(20_000).lean();
  const used = await Product.distinct('brand', { status: 'published' });
  const [productList, categories, brandList, posts] = await Promise.all([pick(Product, { status: 'published' }), pick(Category, { active: true }), pick(Brand, { active: true, _id: { $in: used } }), pick(Blog, { status: 'published' })]);
  res.json({ products: productList, categories, brands: brandList, posts });
}

export async function event(req, res) {
  await recordEvent(req.body, { ip: req.clientIp ?? 'unknown', ua: req.get('user-agent') });
  res.status(204).end();
}

export async function contact(req, res) {
  const { website, ...message } = req.body;
  if (!website) await ContactMessage.create(message); // "website" is hidden from people, so only bots fill it in
  res.status(201).json({ message: 'Message sent' });
}

/** For an outside scheduler, useful when the server sleeps between visits. */
export async function cron(req, res) {
  if (!sameSecret(req.get('x-cron-secret'), env.cronSecret)) throw new ApiError(401, 'The cron secret is not correct');
  const job = Object.hasOwn(JOBS, req.params.job) && JOBS[req.params.job];
  if (!job) throw notFound('This job');
  res.json(await job({ trigger: 'external' }));
}

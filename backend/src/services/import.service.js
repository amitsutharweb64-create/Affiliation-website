import { env } from '../config/env.js';
import { isMerchantUrl } from '../config/merchants.js';
import { providers } from '../integrations/index.js';
import { AffiliateLink, Brand, Category, MatchReview, MerchantListing, OfferData, Product } from '../models/index.js';
import { ApiError, notFound } from '../utils/http.js';
import { slugify, uniqueSlug } from '../utils/text.js';
import { AUTO_MATCH, identify, rankCandidates, rejectReason } from './matching.service.js';
import { refreshPricing } from './pricing.service.js';

const later = (ms) => new Date(Date.now() + ms);

/** Stores what the store returned (24 hours at most) and updates the listing, link and price summary. */
export async function saveOffer(listing, item) {
  const url = isMerchantUrl(listing.merchant, item.url) ? item.url : undefined;
  await OfferData.updateOne(
    { listing: listing._id },
    {
      $set: {
        product: listing.product, merchant: listing.merchant, title: item.title, url, images: item.images, features: item.features, specs: item.specs,
        price: item.price, mrp: item.mrp, currency: item.currency, inStock: item.inStock && Boolean(item.price), seller: item.seller, offers: item.offers,
        deal: item.deal, fetchedAt: new Date(), expiresAt: later(env.offerTtlMs)
      }
    },
    { upsert: true }
  );
  await MerchantListing.updateOne(
    { _id: listing._id },
    { $set: { status: item.inStock ? 'active' : 'unavailable', lastSyncedAt: new Date(), nextSyncAt: later(env.priceRefreshMs), failCount: 0 }, $unset: { lastError: 1 } }
  );
  const permanent = providers[listing.merchant].permanentUrl(listing.merchantProductId) ?? url;
  if (permanent) {
    await AffiliateLink.updateOne(
      { listing: listing._id },
      { $set: { product: listing.product, merchant: listing.merchant, url: permanent, source: 'api' }, $setOnInsert: { active: true } },
      { upsert: true }
    );
  }
  await refreshPricing(listing.product);
}

async function attach(item, productId, match) {
  const listing = await MerchantListing.findOneAndUpdate(
    { merchant: item.merchant, merchantProductId: item.merchantProductId },
    { $set: { product: productId, status: 'active', match } },
    { upsert: true, new: true }
  );
  await saveOffer(listing, item);
  await MatchReview.deleteOne({ merchant: item.merchant, merchantProductId: item.merchantProductId });
  return listing;
}

async function brandFor(id) {
  const slug = slugify(id.brandLabel);
  return Brand.findOneAndUpdate({ slug }, { $setOnInsert: { name: id.brandLabel, slug, active: true } }, { upsert: true, new: true });
}

const matchKeys = (id) => ({ modelTokens: id.modelTokens, modelNumber: id.modelNumber, ram: id.ram, storage: id.storage, color: id.color, network: id.network, eans: id.eans });

async function createProduct(item, id, category, publish) {
  const brand = await brandFor(id);
  return Product.create({
    name: id.name,
    slug: await uniqueSlug(Product, id.name),
    category: category._id,
    brand: brand._id,
    status: publish ? 'published' : 'draft',
    facets: id.facets,
    match: matchKeys(id),
    familyKey: id.familyKey,
    fingerprint: id.fingerprint
  });
}

/** Returns { outcome: 'updated' | 'matched' | 'created' | 'review' | 'skipped', ... } */
export async function importItem(item, category, { publish = false } = {}) {
  const id = identify(item, category.slug);
  const listing = await MerchantListing.findOne({ merchant: item.merchant, merchantProductId: item.merchantProductId });
  if (listing?.status === 'ignored') return { outcome: 'skipped', reason: 'You chose to ignore this item' };
  if (listing) {
    await saveOffer(listing, item);
    return { outcome: 'updated', product: listing.product };
  }

  const reason = rejectReason(item, id);
  if (reason) return { outcome: 'skipped', reason };

  const brand = await Brand.findOne({ slug: slugify(id.brandLabel) }).select('_id').lean();
  const pool = brand ? await Product.find({ brand: brand._id, category: category._id, status: { $ne: 'archived' } }).select('match facets').limit(2000).lean() : [];
  const ranked = rankCandidates(id, pool);
  const [best, second] = ranked;

  // Two equally good candidates means the catalogue has a duplicate, so a person should look.
  if (best?.score >= AUTO_MATCH && !(second && second.score >= AUTO_MATCH)) {
    await attach(item, best.product, { method: best.method, score: best.score });
    // Fill gaps in our matching keys from the second store. Known values are never replaced.
    const product = await Product.findById(best.product);
    for (const key of ['modelNumber', 'ram', 'storage', 'color', 'network']) if (!product.match[key] && id[key]) product.match[key] = id[key];
    if (id.eans.length) product.match.eans = [...new Set([...product.match.eans, ...id.eans])];
    for (const facet of id.facets) if (!product.facets.some((f) => f.k === facet.k)) product.facets.push(facet);
    await product.save();
    return { outcome: 'matched', product: best.product };
  }
  if (best) {
    await MatchReview.updateOne(
      { merchant: item.merchant, merchantProductId: item.merchantProductId },
      { $set: { category: category._id, item, candidates: ranked.slice(0, 5).map(({ product, score, reasons }) => ({ product, score, reasons })), createdAt: new Date(), expiresAt: later(env.offerTtlMs) } },
      { upsert: true }
    );
    return { outcome: 'review', reason: best.reasons[0] };
  }

  const product = await createProduct(item, id, category, publish);
  await attach(item, product._id, { method: 'new', score: 1 });
  return { outcome: 'created', product: product._id };
}

export async function resolveReview(reviewId, { action, productId }) {
  const review = await MatchReview.findById(reviewId);
  if (!review) throw notFound('This match (it may have passed the 24-hour limit; run the import again)');
  const { item } = review;
  if (action === 'ignore') {
    await MerchantListing.updateOne({ merchant: item.merchant, merchantProductId: item.merchantProductId }, { $set: { status: 'ignored' } }, { upsert: true });
    await review.deleteOne();
    return { message: 'The item will be ignored from now on' };
  }
  if (action === 'link') {
    const product = await Product.findById(productId);
    if (!product) throw notFound('The product');
    await attach(item, product._id, { method: 'manual', score: 1 });
    return { message: 'Listing joined to the product', product: product._id };
  }
  const category = await Category.findById(review.category).lean();
  const id = identify(item, category.slug);
  if (id.fingerprint && (await Product.exists({ fingerprint: id.fingerprint }))) id.fingerprint = undefined;
  const product = await createProduct(item, id, category, false);
  await attach(item, product._id, { method: 'manual', score: 1 });
  return { message: 'New draft product created', product: product._id };
}

/** Moves everything from one product to another, then archives the emptied one. */
export async function mergeProducts(keepId, removeId) {
  if (String(keepId) === String(removeId)) throw new ApiError(400, 'Choose two different products');
  const [keep, remove] = await Promise.all([Product.findById(keepId), Product.findById(removeId)]);
  if (!keep || !remove) throw notFound('One of the products');
  const move = [{ product: remove._id }, { $set: { product: keep._id } }];
  await MerchantListing.updateMany(...move);
  await OfferData.updateMany(...move);
  await AffiliateLink.updateMany(...move);
  remove.status = 'archived';
  remove.fingerprint = undefined;
  remove.pricing = undefined;
  await remove.save();
  await refreshPricing(keep._id);
  return keep;
}

/** Pairs of products that look like the same variant. */
export async function findDuplicates(limit = 50) {
  const products = await Product.find({ status: { $ne: 'archived' } }).select('name slug status category brand match facets').populate('brand', 'name').populate('category', 'slug').lean();
  const groups = new Map();
  for (const p of products) {
    const key = `${p.category?._id}|${p.brand?._id}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const pairs = [];
  for (const group of groups.values()) {
    group.forEach((a, i) => {
      for (const hit of rankCandidates({ category: a.category?.slug, ...a.match }, group.slice(i + 1))) {
        const b = group.find((p) => p._id === hit.product);
        const brief = ({ _id, name, slug, status }) => ({ _id, name, slug, status });
        pairs.push({ a: brief(a), b: brief(b), score: hit.score, reasons: hit.reasons });
      }
    });
  }
  return pairs.sort((x, y) => y.score - x.score).slice(0, limit);
}

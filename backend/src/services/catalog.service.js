import { MERCHANTS } from '../config/merchants.js';
import { AffiliateLink, Brand, Category, Deal, OfferData, Product } from '../models/index.js';
import { escapeRegex } from '../utils/text.js';

const CARD = 'name slug brand category images facets pricing featured familyKey match.ram match.storage match.color summary publishedAt';
const id = String;

/** Chooses the Buy link: your manual link, then the live API link, then the saved permanent link. */
function pickUrl(offer, links) {
  const own = links.filter((l) => l.merchant === offer.merchant);
  return own.find((l) => l.source === 'manual')?.url ?? offer.url ?? own.find((l) => id(l.listing) === id(offer.listing))?.url ?? own[0]?.url;
}

const publicOffer = (offer, links) => ({
  merchant: offer.merchant,
  merchantName: MERCHANTS[offer.merchant].name,
  price: offer.price,
  mrp: offer.mrp,
  inStock: offer.inStock,
  seller: offer.seller,
  offers: offer.offers ?? [],
  deal: offer.deal && (!offer.deal.endsAt || new Date(offer.deal.endsAt) > new Date()) ? offer.deal : undefined,
  url: pickUrl(offer, links),
  fetchedAt: offer.fetchedAt,
  expiresAt: offer.expiresAt
});

/** One offer per store: in stock first, then cheapest. Stores with only a link are listed without a price. */
function offersPerMerchant(offers, links) {
  const sorted = [...offers].sort((a, b) => Number(b.inStock) - Number(a.inStock) || (a.price ?? Infinity) - (b.price ?? Infinity));
  const result = [];
  for (const merchant of Object.keys(MERCHANTS)) {
    const offer = sorted.find((o) => o.merchant === merchant);
    if (offer) result.push(publicOffer(offer, links));
    else {
      const link = links.find((l) => l.merchant === merchant && l.source === 'manual') ?? links.find((l) => l.merchant === merchant);
      if (link) result.push({ merchant, merchantName: MERCHANTS[merchant].name, inStock: false, offers: [], url: link.url });
    }
  }
  return result.sort((a, b) => Number(b.inStock) - Number(a.inStock) || (a.price ?? Infinity) - (b.price ?? Infinity));
}

function gallery(product, offers) {
  if (product.images?.length) return product.images.map((i) => ({ url: i.url, alt: i.alt || product.name, hosted: true }));
  const source = [...offers].sort((a, b) => (b.images?.length ?? 0) - (a.images?.length ?? 0))[0];
  return (source?.images ?? []).map((i) => ({ url: i.url, width: i.width, height: i.height, alt: product.name, hosted: false, merchant: source.merchant }));
}

async function liveData(products) {
  const ids = products.map((p) => p._id);
  const [offers, links] = await Promise.all([
    OfferData.find({ product: { $in: ids }, expiresAt: { $gt: new Date() } }).lean(),
    AffiliateLink.find({ product: { $in: ids }, active: true }).lean()
  ]);
  return (product) => [offers.filter((o) => id(o.product) === id(product._id)), links.filter((l) => id(l.product) === id(product._id))];
}

const live = (pricing) => (pricing?.expiresAt && new Date(pricing.expiresAt) > new Date() ? { min: pricing.min, max: pricing.max, gap: pricing.gap, discountPct: pricing.discountPct, inStock: pricing.inStock } : {});

export async function toCards(products) {
  if (!products.length) return [];
  const dataFor = await liveData(products);
  return products.map((product) => {
    const [offers, links] = dataFor(product);
    return {
      id: id(product._id),
      name: product.name,
      slug: product.slug,
      brand: product.brand && { name: product.brand.name, slug: product.brand.slug },
      category: product.category && { name: product.category.name, slug: product.category.slug },
      summary: product.summary,
      image: gallery(product, offers)[0],
      facets: Object.fromEntries((product.facets ?? []).map((f) => [f.k, f.v])),
      pricing: live(product.pricing),
      offers: offersPerMerchant(offers, links)
    };
  });
}

const withNames = (query) => query.populate('brand', 'name slug').populate('category', 'name slug').lean();
const list = (value) => [].concat(value ?? []).flatMap((v) => String(v).split(',')).map((v) => v.trim()).filter(Boolean).slice(0, 30);
const money = (value) => (Number(value) > 0 ? Number(value) : undefined);

export const tokensOf = (q) => String(q ?? '').toLowerCase().trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 8);
export const searchFilter = (q) => {
  const tokens = tokensOf(q);
  return tokens.length ? { $and: tokens.map((t) => ({ searchText: { $regex: `(^|[\\s(])${escapeRegex(t)}` } })) } : {};
};

const SORTS = {
  popular: { _live: -1, featured: -1, 'stats.trend': -1, publishedAt: -1, _id: 1 },
  'price-low': { _live: -1, _price: 1, _id: 1 },
  'price-high': { _live: -1, _price: -1, _id: 1 },
  discount: { _discount: -1, _id: 1 },
  difference: { _gap: -1, _id: 1 },
  newest: { publishedAt: -1, _id: 1 }
};

/** Filtered, sorted and paged products with counts for each filter option. */
export async function listProducts(query) {
  const page = Math.min(Math.max(parseInt(query.page, 10) || 1, 1), 500);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 24, 1), 48);
  const now = new Date();
  const [category, brands, allCategories] = await Promise.all([
    query.category ? Category.findOne({ slug: String(query.category), active: true }).lean() : null,
    list(query.brand).length ? Brand.find({ slug: { $in: list(query.brand) } }).select('_id').lean() : null,
    Category.find({ active: true }).select('_id').lean()
  ]);

  const base = { status: 'published', category: category ? category._id : { $in: query.category ? [] : allCategories.map((c) => c._id) }, ...searchFilter(query.q) };
  const parts = {}; // kept apart so each filter's own counts ignore its own selection
  if (brands) parts.brand = { brand: { $in: brands.map((b) => b._id) } };
  for (const { key } of category?.filters ?? []) {
    const values = list(query[key]);
    if (values.length) parts[key] = { facets: { $elemMatch: { k: key, v: { $in: values } } } };
  }
  const isLive = { 'pricing.expiresAt': { $gt: now } };
  const [min, max] = [money(query.minPrice), money(query.maxPrice)];
  if (min || max) parts.price = { ...isLive, 'pricing.min': { ...(min && { $gte: min }), ...(max && { $lte: max }) } };
  if (query.store) parts.store = { ...isLive, 'pricing.merchants': { $in: list(query.store) } };
  if (query.stock === '1') parts.stock = { ...isLive, 'pricing.inStock': true };
  if (query.both === '1') parts.both = { ...isLive, 'pricing.gap': { $gte: 0 } };

  const matchWithout = (skip) => ({ $match: { $and: [base, ...Object.entries(parts).filter(([k]) => k !== skip).map(([, v]) => v)] } });
  const onlyLive = (field, other) => ({ $cond: [{ $and: [{ $gt: ['$pricing.expiresAt', now] }, { $gt: [field, null] }] }, field, other] });
  const sort = SORTS[query.sort] ?? SORTS.popular;

  const [rows, total, brandCounts, priceRange, ...facetCounts] = await Promise.all([
    Product.aggregate([
      matchWithout(),
      { $addFields: { _live: { $cond: [{ $and: [{ $gt: ['$pricing.expiresAt', now] }, { $gt: ['$pricing.min', null] }] }, 1, 0] }, _price: onlyLive('$pricing.min', null), _gap: onlyLive('$pricing.gap', -1), _discount: onlyLive('$pricing.discountPct', -1) } },
      { $sort: sort },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { _id: 1 } }
    ]),
    Product.countDocuments(matchWithout().$match),
    Product.aggregate([matchWithout('brand'), { $group: { _id: '$brand', count: { $sum: 1 } } }, { $lookup: { from: Brand.collection.name, localField: '_id', foreignField: '_id', as: 'b' } }, { $unwind: '$b' }, { $project: { _id: 0, value: '$b.slug', label: '$b.name', count: 1 } }, { $sort: { count: -1, label: 1 } }]),
    Product.aggregate([matchWithout('price'), { $match: isLive }, { $group: { _id: null, min: { $min: '$pricing.min' }, max: { $max: '$pricing.min' } } }]),
    ...(category?.filters ?? []).map(({ key }) =>
      Product.aggregate([matchWithout(key), { $unwind: '$facets' }, { $match: { 'facets.k': key } }, { $group: { _id: '$facets.v', count: { $sum: 1 } } }, { $project: { _id: 0, value: '$_id', label: '$_id', count: 1 } }])
    )
  ]);

  const docs = await withNames(Product.find({ _id: { $in: rows.map((r) => r._id) } }).select(CARD));
  const byId = new Map(docs.map((d) => [id(d._id), d]));
  const size = (v) => Number.parseFloat(v) * (/TB/.test(v) ? 1024 : 1);
  return {
    items: await toCards(rows.map((r) => byId.get(id(r._id))).filter(Boolean)),
    page, limit, total, pages: Math.max(Math.ceil(total / limit), 1),
    filters: {
      brand: { label: 'Brand', options: brandCounts },
      ...Object.fromEntries((category?.filters ?? []).map(({ key, label }, i) => [key, { label, options: facetCounts[i].sort((a, b) => size(a.value) - size(b.value) || b.count - a.count || a.label.localeCompare(b.label)) }]))
    },
    priceRange: priceRange[0]?.min ? { min: Math.floor(priceRange[0].min), max: Math.ceil(priceRange[0].max) } : null
  };
}

export async function suggest(q) {
  if (String(q ?? '').trim().length < 2) return { products: [], brands: [], categories: [] };
  const start = { $regex: `(^|\\s)${escapeRegex(String(q).trim().slice(0, 60))}`, $options: 'i' };
  const [products, brands, categories] = await Promise.all([
    withNames(Product.find({ status: 'published', ...searchFilter(q) }).select(CARD).sort({ 'stats.trend': -1 }).limit(6)),
    Brand.find({ active: true, name: start }).select('name slug').limit(3).lean(),
    Category.find({ active: true, name: start }).select('name slug icon').limit(3).lean()
  ]);
  return { products: await toCards(products), brands, categories };
}

/** The product's own specifications first, then any extra groups the stores currently provide. */
function mergeSpecs(product, offers) {
  const own = product.specs ?? [];
  const richest = [...offers].sort((a, b) => count(b.specs) - count(a.specs))[0];
  const seen = new Set(own.flatMap((g) => g.items.map((i) => i.label.toLowerCase())));
  const extra = (richest?.specs ?? []).map((g) => ({ group: g.group, items: g.items.filter((i) => !seen.has(i.label.toLowerCase())).map(({ label, value }) => ({ label, value })) })).filter((g) => g.items.length);
  const merged = own.map((g) => ({ group: g.group, items: g.items.map(({ label, value }) => ({ label, value })) }));
  for (const g of extra) {
    const same = merged.find((m) => m.group.toLowerCase() === g.group.toLowerCase());
    if (same) same.items.push(...g.items);
    else merged.push(g);
  }
  return merged;
}
const count = (groups) => (groups ?? []).reduce((n, g) => n + g.items.length, 0);

async function detail(product) {
  const [offers, links] = (await liveData([product]))(product);
  const [card] = await toCards([product]);
  return {
    ...card,
    description: product.description,
    highlights: product.highlights?.length ? product.highlights : [...offers].sort((a, b) => (b.features?.length ?? 0) - (a.features?.length ?? 0))[0]?.features?.slice(0, 6) ?? [],
    images: gallery(product, offers),
    specs: mergeSpecs(product, offers),
    offers: offersPerMerchant(offers, links),
    modelNumber: product.match?.modelNumber,
    eans: product.match?.eans ?? [],
    seo: product.seo,
    updatedAt: product.updatedAt
  };
}

export async function getProduct(slug) {
  const product = await withNames(Product.findOne({ slug: String(slug), status: 'published' }));
  if (!product) return null;
  const near = product.pricing?.min;
  const [variants, related] = await Promise.all([
    product.familyKey ? Product.find({ familyKey: product.familyKey, status: 'published', category: product.category._id }).select('slug match pricing').limit(40).lean() : [],
    withNames(
      Product.find({
        _id: { $ne: product._id }, status: 'published', category: product.category._id,
        ...(product.familyKey && { familyKey: { $ne: product.familyKey } }),
        ...(near && { 'pricing.min': { $gte: near * 0.7, $lte: near * 1.35 } })
      }).select(CARD).sort({ 'stats.trend': -1 }).limit(8)
    )
  ]);
  return {
    ...(await detail(product)),
    variants: variants.map((v) => ({ slug: v.slug, ram: v.match?.ram, storage: v.match?.storage, color: v.match?.color, price: live(v.pricing).min })),
    related: await toCards(related)
  };
}

export async function compareProducts(slugs) {
  const wanted = list(slugs).slice(0, 4);
  const products = await withNames(Product.find({ slug: { $in: wanted }, status: 'published' }));
  const details = await Promise.all(products.map(detail));
  return wanted.map((s) => details.find((d) => d.slug === s)).filter(Boolean);
}

export async function listDeals({ merchant, limit = 60 } = {}) {
  const now = new Date();
  const deals = await Deal.find({ active: true, startsAt: { $lte: now }, $or: [{ endsAt: { $exists: false } }, { endsAt: null }, { endsAt: { $gt: now } }], ...(MERCHANTS[merchant] && { merchant }) })
    .sort({ source: -1, endsAt: 1, startsAt: -1 }).limit(limit).lean();
  const cards = await toCards(await withNames(Product.find({ _id: { $in: deals.map((d) => d.product).filter(Boolean) }, status: 'published' }).select(CARD)));
  return deals.map((d) => ({
    id: id(d._id), title: d.title, description: d.description, merchant: d.merchant, merchantName: MERCHANTS[d.merchant].name, url: d.url, couponCode: d.couponCode,
    image: d.image ? { url: d.image.url, alt: d.image.alt || d.title, hosted: true } : d.remoteImage ? { url: d.remoteImage, alt: d.title, hosted: false } : undefined,
    endsAt: d.endsAt, product: cards.find((c) => c.id === id(d.product))
  }));
}

/** Products for a home page shelf. Each shelf only holds products with a live price. */
export async function shelf(kind, limit = 12) {
  const now = new Date();
  const filter = { status: 'published', 'pricing.expiresAt': { $gt: now }, 'pricing.inStock': true };
  const kinds = {
    trending: [{ 'stats.trend': { $gt: 0 } }, { 'stats.trend': -1 }],
    difference: [{ 'pricing.gap': { $gt: 0 } }, { 'pricing.gap': -1 }],
    discount: [{ 'pricing.discountPct': { $gte: 10 } }, { 'pricing.discountPct': -1 }],
    featured: [{ featured: true }, { publishedAt: -1 }],
    newest: [{}, { publishedAt: -1 }]
  };
  const [extra, sort] = kinds[kind];
  return toCards(await withNames(Product.find({ ...filter, ...extra }).select(CARD).sort(sort).limit(limit)));
}

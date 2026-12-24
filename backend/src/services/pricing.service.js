import { OfferData, Product } from '../models/index.js';

/** Summarises live offers onto the product so lists can be sorted and filtered quickly. */
export function summarise(offers, now = new Date()) {
  const live = offers.filter((o) => o.price > 0 && new Date(o.expiresAt) > now);
  const best = new Map();
  for (const offer of live) {
    const current = best.get(offer.merchant);
    const better = !current || (offer.inStock && !current.inStock) || (offer.inStock === current.inStock && offer.price < current.price);
    if (better) best.set(offer.merchant, offer);
  }
  const picks = [...best.values()];
  const available = picks.filter((o) => o.inStock);
  if (!available.length) return { merchants: picks.map((o) => o.merchant), inStock: false, expiresAt: picks[0]?.expiresAt };
  const prices = available.map((o) => o.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const mrp = Math.max(0, ...available.map((o) => o.mrp ?? 0));
  return {
    min,
    max,
    gap: available.length > 1 ? max - min : undefined,
    discountPct: mrp > min ? Math.round(((mrp - min) / mrp) * 100) : undefined,
    merchants: picks.map((o) => o.merchant),
    inStock: true,
    expiresAt: new Date(Math.min(...picks.map((o) => new Date(o.expiresAt).getTime())))
  };
}

export async function refreshPricing(productId) {
  const offers = await OfferData.find({ product: productId }).lean();
  await Product.updateOne({ _id: productId }, { $set: { pricing: summarise(offers) } });
}

/** Clears price summaries whose offers have passed their time limit. */
export async function clearExpiredPricing() {
  const stale = await Product.find({ 'pricing.expiresAt': { $lte: new Date() } }).select('_id').lean();
  for (const { _id } of stale) await refreshPricing(_id);
  return stale.length;
}

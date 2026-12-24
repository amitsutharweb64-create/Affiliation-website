import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { ClickEvent, ContactMessage, Deal, MatchReview, MerchantListing, Product, SyncLog } from '../models/index.js';

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|curl|wget|python|axios/i;
const TZ = 'Asia/Kolkata';

const deviceOf = (ua) => (/ipad|tablet/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop');
/** Changes every day and cannot be turned back into an IP address. */
const visitorOf = (ip, ua) => createHash('sha256').update(`${env.jwtSecret}|${new Date().toISOString().slice(0, 10)}|${ip}|${ua}`).digest('hex').slice(0, 24);
const hostOf = (value) => {
  try {
    return new URL(value).hostname.slice(0, 120);
  } catch {
    return undefined;
  }
};

export async function recordEvent(event, { ip, ua = '' }) {
  if (!ua || BOT.test(ua)) return false;
  const { referrer, ...rest } = event;
  await ClickEvent.create({ ...rest, referrer: hostOf(referrer), device: deviceOf(ua), visitor: visitorOf(ip, ua) });
  return true;
}

const since = (days) => new Date(Date.now() - days * 86_400_000);
const dayKey = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } };

async function daily(days) {
  const rows = await ClickEvent.aggregate([{ $match: { createdAt: { $gte: since(days) } } }, { $group: { _id: { day: dayKey, type: '$type', merchant: '$merchant' }, n: { $sum: 1 } } }]);
  const format = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
  return Array.from({ length: days }, (_, i) => {
    const day = format.format(since(days - 1 - i));
    const pick = (type, merchant) => rows.filter((r) => r._id.day === day && r._id.type === type && (!merchant || r._id.merchant === merchant)).reduce((n, r) => n + r.n, 0);
    return { day, views: pick('view'), amazon: pick('click', 'amazon'), flipkart: pick('click', 'flipkart') };
  });
}

const breakdown = async (field, days) =>
  (await ClickEvent.aggregate([{ $match: { type: 'click', createdAt: { $gte: since(days) }, [field]: { $exists: true, $ne: null } } }, { $group: { _id: `$${field}`, clicks: { $sum: 1 } } }, { $sort: { clicks: -1 } }, { $limit: 10 }])).map((r) => ({ label: r._id, clicks: r.clicks }));

export async function analytics(days) {
  const match = { createdAt: { $gte: since(days) } };
  const [series, totals, products, placements, devices, referrers] = await Promise.all([
    daily(days),
    ClickEvent.aggregate([{ $match: match }, { $group: { _id: { type: '$type', visitor: '$visitor' }, n: { $sum: 1 } } }, { $group: { _id: '$_id.type', total: { $sum: '$n' }, unique: { $sum: 1 } } }]),
    ClickEvent.aggregate([
      { $match: { ...match, product: { $exists: true } } },
      { $group: { _id: '$product', clicks: { $sum: { $cond: [{ $eq: ['$type', 'click'] }, 1, 0] } }, views: { $sum: { $cond: [{ $eq: ['$type', 'view'] }, 1, 0] } } } },
      { $sort: { clicks: -1, views: -1 } }, { $limit: 15 },
      { $lookup: { from: Product.collection.name, localField: '_id', foreignField: '_id', as: 'p' } }, { $unwind: '$p' },
      { $project: { clicks: 1, views: 1, name: '$p.name', slug: '$p.slug' } }
    ]),
    breakdown('placement', days), breakdown('device', days), breakdown('referrer', days)
  ]);
  const total = (type) => totals.find((t) => t._id === type) ?? { total: 0, unique: 0 };
  return { days, series, clicks: total('click').total, uniqueClicks: total('click').unique, views: total('view').total, products, placements, devices, referrers };
}

export async function dashboard() {
  const now = new Date();
  const [published, drafts, livePriced, compared, unavailable, reviews, deals, unread, series, logs] = await Promise.all([
    Product.countDocuments({ status: 'published' }),
    Product.countDocuments({ status: 'draft' }),
    Product.countDocuments({ status: 'published', 'pricing.expiresAt': { $gt: now }, 'pricing.inStock': true }),
    Product.countDocuments({ status: 'published', 'pricing.expiresAt': { $gt: now }, 'pricing.gap': { $gte: 0 } }),
    MerchantListing.countDocuments({ status: 'unavailable' }),
    MatchReview.countDocuments({ expiresAt: { $gt: now } }),
    Deal.countDocuments({ active: true, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] }),
    ContactMessage.countDocuments({ read: false }),
    daily(30),
    SyncLog.find().sort({ startedAt: -1 }).limit(6).lean()
  ]);
  return { published, drafts, livePriced, compared, unavailable, reviews, deals, unread, series, logs };
}

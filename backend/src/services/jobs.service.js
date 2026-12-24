import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { isMerchantUrl } from '../config/merchants.js';
import { providers } from '../integrations/index.js';
import { stopsJob } from '../integrations/providerError.js';
import { Category, ClickEvent, Deal, ImportRule, JobLock, MerchantListing, OfferData, Product, SyncLog } from '../models/index.js';
import { ApiError } from '../utils/http.js';
import { clearCache } from '../utils/memoryCache.js';
import { importItem, saveOffer } from './import.service.js';
import { clearExpiredPricing, refreshPricing } from './pricing.service.js';

const LOCK_MS = 30 * 60_000;

async function lock(name) {
  await JobLock.deleteOne({ _id: name, until: { $lte: new Date() } });
  try {
    await JobLock.create({ _id: name, until: new Date(Date.now() + LOCK_MS) });
    return true;
  } catch (error) {
    if (error.code === 11000) return false;
    throw error;
  }
}

/** Runs a job once at a time and records what happened. */
async function logged({ job, merchant, trigger }, work) {
  const name = [job, merchant].filter(Boolean).join(':');
  if (!(await lock(name))) throw new ApiError(409, 'This job is already running');
  const log = await SyncLog.create({ job, merchant, trigger });
  const counts = {};
  const problems = [];
  const add = (key, by = 1) => { counts[key] = (counts[key] ?? 0) + by; };
  let status = 'success';
  let message;
  try {
    message = await work({ add, problem: (text) => problems.length < 50 && problems.push(text) });
    if (problems.length) status = 'partial';
  } catch (error) {
    status = Object.keys(counts).length ? 'partial' : error.code === 'NOT_CONFIGURED' ? 'skipped' : 'failed';
    message = error.message;
  } finally {
    await JobLock.deleteOne({ _id: name });
    clearCache();
  }
  Object.assign(log, { status, message, problems, counts, finishedAt: new Date() });
  await log.save();
  return log.toObject({ flattenMaps: true });
}

const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** Refreshes the oldest prices first. `force` ignores the due time. */
export const syncPrices = ({ merchant, limit = 300, trigger = 'schedule', force = false }) =>
  logged({ job: 'prices', merchant, trigger }, async ({ add, problem }) => {
    const provider = providers[merchant];
    const listings = await MerchantListing.find({ merchant, status: { $in: ['active', 'unavailable'] }, ...(!force && { nextSyncAt: { $lte: new Date() } }) })
      .sort({ nextSyncAt: 1 })
      .limit(limit);
    if (!listings.length) return 'Every price is up to date';

    for (const batch of chunk(listings, provider.batchSize)) {
      let items;
      try {
        items = await provider.getMany(batch.map((l) => l.merchantProductId));
      } catch (error) {
        const wait = Math.min(2 ** batch[0].failCount, 24) * 3600_000;
        await MerchantListing.updateMany({ _id: { $in: batch.map((l) => l._id) } }, { $set: { lastError: error.message, nextSyncAt: new Date(Date.now() + (stopsJob(error) ? 0 : wait)) }, ...(!stopsJob(error) && { $inc: { failCount: 1 } }) });
        if (stopsJob(error)) throw error;
        problem(error.message);
        add('failed', batch.length);
        continue;
      }
      const found = new Map(items.map((item) => [item.merchantProductId, item]));
      for (const listing of batch) {
        const item = found.get(listing.merchantProductId);
        if (item) {
          try {
            await saveOffer(listing, item);
            add(item.inStock && item.price ? 'updated' : 'outOfStock');
          } catch (error) {
            add('failed');
            problem(`${listing.merchantProductId}: ${error.message}`);
            await MerchantListing.updateOne({ _id: listing._id }, { $set: { lastError: error.message, nextSyncAt: new Date(Date.now() + 3600_000) } });
          }
        } else {
          // The store no longer returns it: stop showing the old price, look again in six hours.
          await OfferData.deleteOne({ listing: listing._id });
          await MerchantListing.updateOne({ _id: listing._id }, { $set: { status: 'unavailable', lastSyncedAt: new Date(), nextSyncAt: new Date(Date.now() + 6 * 3600_000), lastError: 'The store no longer returns this product' } });
          await refreshPricing(listing.product);
          add('unavailable');
        }
      }
    }
    return undefined;
  });

async function importInto(category, items, publish, { add, problem }) {
  for (const item of items) {
    try {
      const { outcome } = await importItem(item, category, { publish });
      add(outcome);
    } catch (error) {
      add('failed');
      problem(`${item.merchantProductId}: ${error.message}`);
    }
  }
}

export const runImport = ({ merchant, query, categoryId, maxItems = 10, publish = false, trigger = 'manual', only }) =>
  logged({ job: 'import', merchant, trigger }, async (tools) => {
    const category = await Category.findById(categoryId).lean();
    if (!category) throw new ApiError(400, 'Choose a category');
    let items = await providers[merchant].search(query, maxItems);
    if (only?.length) items = items.filter((i) => only.includes(i.merchantProductId));
    await importInto(category, items, publish, tools);
    return `Searched for "${query}"`;
  });

export const runImportRules = ({ trigger = 'schedule', ruleId } = {}) =>
  logged({ job: 'import-rules', trigger }, async (tools) => {
    const rules = await ImportRule.find(ruleId ? { _id: ruleId } : { active: true }).sort({ lastRunAt: 1 });
    if (!rules.length) return 'There are no active import rules';
    const blocked = new Set();
    for (const rule of rules) {
      if (blocked.has(rule.merchant)) continue;
      try {
        const category = await Category.findById(rule.category).lean();
        const items = await providers[rule.merchant].search(rule.query, rule.maxItems);
        await importInto(category, items, rule.autoPublish, tools);
        rule.lastResult = `${items.length} found`;
      } catch (error) {
        if (stopsJob(error)) blocked.add(rule.merchant);
        tools.problem(`${rule.query}: ${error.message}`);
        rule.lastResult = error.message.slice(0, 200);
      }
      rule.lastRunAt = new Date();
      await rule.save();
    }
    return undefined;
  });

export const syncDeals = ({ trigger = 'schedule' } = {}) =>
  logged({ job: 'deals', merchant: 'flipkart', trigger }, async ({ add }) => {
    const [daily, offers] = [await providers.flipkart.dealsOfTheDay(), await providers.flipkart.allOffers()];
    const purgeAt = new Date(Date.now() + env.offerTtlMs);
    const keys = [];
    for (const raw of [...daily, ...offers].slice(0, 200)) {
      const url = raw.url?.replace(/^http:/, 'https:');
      const endsAt = Number(raw.endTime) > 0 ? new Date(Number(raw.endTime)) : undefined;
      if (raw.availability !== 'LIVE' || !raw.title || !isMerchantUrl('flipkart', url) || (endsAt && endsAt <= new Date())) {
        add('skipped');
        continue;
      }
      const externalKey = `flipkart:${createHash('sha1').update(url).digest('hex')}`;
      keys.push(externalKey);
      const image = raw.imageUrls?.find((i) => i.resolutionType === 'mid') ?? raw.imageUrls?.[0];
      const result = await Deal.updateOne(
        { externalKey },
        {
          $set: { title: raw.title.slice(0, 200), description: raw.description?.slice(0, 500), merchant: 'flipkart', url, remoteImage: image?.url?.replace(/^http:/, 'https:'), source: 'api', endsAt, purgeAt },
          $setOnInsert: { active: true, startsAt: Number(raw.startTime) > 0 ? new Date(Number(raw.startTime)) : new Date() }
        },
        { upsert: true }
      );
      add(result.upsertedCount ? 'created' : 'updated');
    }
    await Deal.deleteMany({ source: 'api', merchant: 'flipkart', externalKey: { $nin: keys } });
    return undefined;
  });

/** Trending comes only from real visits and clicks on this site in the last seven days. */
export const updateTrends = ({ trigger = 'schedule' } = {}) =>
  logged({ job: 'trends', trigger }, async ({ add }) => {
    const since = new Date(Date.now() - 7 * 86_400_000);
    const rows = await ClickEvent.aggregate([
      { $match: { createdAt: { $gte: since }, product: { $exists: true } } },
      { $group: { _id: { product: '$product', type: '$type', visitor: '$visitor' } } },
      { $group: { _id: '$_id.product', views: { $sum: { $cond: [{ $eq: ['$_id.type', 'view'] }, 1, 0] } }, clicks: { $sum: { $cond: [{ $eq: ['$_id.type', 'click'] }, 1, 0] } } } }
    ]);
    await Product.updateMany({ 'stats.trend': { $gt: 0 }, _id: { $nin: rows.map((r) => r._id) } }, { $set: { stats: { views7: 0, clicks7: 0, trend: 0 } } });
    if (rows.length) {
      await Product.bulkWrite(rows.map((r) => ({ updateOne: { filter: { _id: r._id }, update: { $set: { stats: { views7: r.views, clicks7: r.clicks, trend: r.views + r.clicks * 5 } } } } })));
    }
    add('updated', rows.length);
    return undefined;
  });

export const expirePrices = ({ trigger = 'schedule' } = {}) => logged({ job: 'expire', trigger }, async ({ add }) => add('cleared', await clearExpiredPricing()));

/** Names accepted by the scheduler, the admin panel and /api/v1/cron/:job */
export const JOBS = {
  'prices-amazon': (o) => syncPrices({ merchant: 'amazon', ...o }),
  'prices-flipkart': (o) => syncPrices({ merchant: 'flipkart', ...o }),
  'import-rules': runImportRules,
  deals: syncDeals,
  trends: updateTrends,
  expire: expirePrices
};

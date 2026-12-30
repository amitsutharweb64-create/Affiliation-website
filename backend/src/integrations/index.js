import { env } from '../config/env.js';
import { createAmazonClient } from './amazon/client.js';
import { normalizeAmazon } from './amazon/normalizer.js';
import { createFlipkartClient } from './flipkart/client.js';
import { createFlipkartMock } from './flipkart/mock.js';
import { normalizeFlipkart } from './flipkart/normalizer.js';

const amazon = createAmazonClient();
const flipkart = env.flipkart.mock ? createFlipkartClient({ ...env.flipkart, id: 'demo', token: 'demo' }, createFlipkartMock()) : createFlipkartClient();

/**
 * Every store follows the same shape, so jobs never contain store-specific code:
 *   configured, batchSize, usage(), search(query, count), getMany(ids) -> items, test(), permanentUrl(id)
 */
export const providers = {
  amazon: {
    id: 'amazon',
    configured: Boolean(env.amazon.id && env.amazon.secret && env.amazon.tag),
    batchSize: 10,
    usage: amazon.usage,
    search: async (query, count) => (await amazon.search(query, count)).map(normalizeAmazon),
    getMany: async (ids) => (await amazon.getItems(ids)).map(normalizeAmazon),
    permanentUrl: (id) => `https://www.amazon.in/dp/${encodeURIComponent(id)}?tag=${encodeURIComponent(env.amazon.tag)}`,
    async test() {
      const items = await amazon.search('laptop', 1);
      const item = items[0] && normalizeAmazon(items[0]);
      return {
        message: 'Signed in and searched amazon.in',
        permissions: { search: true, titles: Boolean(item?.title), images: Boolean(item?.images.length), prices: Boolean(item?.price), affiliateLinks: Boolean(item?.url?.includes('tag=')) }
      };
    }
  },
  flipkart: {
    id: 'flipkart',
    demo: env.flipkart.mock,
    configured: env.flipkart.mock || Boolean(env.flipkart.id && env.flipkart.token),
    batchSize: 1,
    usage: flipkart.usage,
    search: async (query, count) => (await flipkart.search(query, count)).map(normalizeFlipkart),
    getMany: async ([id]) => {
      const raw = await flipkart.getProduct(id);
      return raw?.productBaseInfoV1 ? [normalizeFlipkart(raw)] : [];
    },
    permanentUrl: () => undefined, // Flipkart returns a tracked link with each product
    async test() {
      const items = await flipkart.search('mobile', 1);
      const item = items[0] && normalizeFlipkart(items[0]);
      return {
        message: env.flipkart.mock ? 'Demo mode: these products and prices are invented, not from Flipkart' : 'Signed in and searched Flipkart',
        permissions: { search: true, titles: Boolean(item?.title), images: Boolean(item?.images.length), prices: Boolean(item?.price), affiliateLinks: Boolean(item?.url?.includes('affid=')) }
      };
    },
    dealsOfTheDay: flipkart.dealsOfTheDay,
    allOffers: flipkart.allOffers
  }
};

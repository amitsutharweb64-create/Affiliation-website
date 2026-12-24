import test from 'node:test';
import assert from 'node:assert/strict';
import { isMerchantUrl } from '../src/config/merchants.js';
import { normalizeAmazon } from '../src/integrations/amazon/normalizer.js';
import { normalizeFlipkart } from '../src/integrations/flipkart/normalizer.js';
import { RequestGate } from '../src/utils/requestGate.js';

const amazonItem = (listing) => normalizeAmazon({ asin: 'A1', detailPageURL: 'https://www.amazon.in/dp/A1?tag=x-21', itemInfo: { title: { displayValue: 'Test' } }, offersV2: { listings: [listing] } });
const money = (amount, currency = 'INR') => ({ money: { amount, currency } });

test('Amazon: reads the price and the higher list price', () => {
  const item = amazonItem({ price: { ...money(100), savingBasis: money(150) }, availability: { type: 'IN_STOCK' }, isBuyBoxWinner: true });
  assert.deepEqual([item.price, item.mrp, item.inStock], [100, 150, true]);
});
test('Amazon: never shows a price it asks to hide, or one in another currency', () => {
  assert.equal(amazonItem({ price: money(100), violatesMAP: true }).price, undefined);
  assert.equal(amazonItem({ price: money(100, 'USD') }).price, undefined);
  assert.equal(normalizeAmazon({ asin: 'A1' }).price, undefined);
});
test('Flipkart: prefers the special price, uses https and flags refurbished items', () => {
  const item = normalizeFlipkart({ productBaseInfoV1: { productId: 'F1', title: 'Refurbished phone', productUrl: 'http://dl.flipkart.com/x?affid=me', inStock: true, flipkartSellingPrice: { amount: 200, currency: 'INR' }, flipkartSpecialPrice: { amount: 180, currency: 'INR' }, imageUrls: { '200x200': 'http://a/s.jpg', '800x800': 'http://a/l.jpg' } } });
  assert.equal(item.price, 180);
  assert.equal(item.url, 'https://dl.flipkart.com/x?affid=me');
  assert.equal(item.images[0].url, 'https://a/l.jpg');
  assert.equal(item.condition, 'Refurbished');
});
test('Buy links must be https and on the store itself', () => {
  assert.ok(isMerchantUrl('amazon', 'https://www.amazon.in/dp/1'));
  for (const url of ['http://www.amazon.in/dp/1', 'https://amazon.in.evil.com', 'https://evilamazon.in', 'javascript:alert(1)', undefined]) assert.equal(isMerchantUrl('amazon', url), false);
});
test('Requests are spaced out and stop at the daily limit', async () => {
  let now = 0;
  const waits = [];
  const gate = new RequestGate({ rps: 1, daily: 3, now: () => now, sleep: async (ms) => { waits.push(ms); now += ms; } });
  await gate.take();
  await gate.take();
  await gate.take();
  assert.deepEqual(waits, [1000, 1000]);
  await assert.rejects(gate.take(), { code: 'RATE_LIMIT' });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { isMerchantUrl } from '../src/config/merchants.js';
import { createFlipkartClient } from '../src/integrations/flipkart/client.js';
import { createFlipkartMock } from '../src/integrations/flipkart/mock.js';
import { normalizeFlipkart } from '../src/integrations/flipkart/normalizer.js';
import { AUTO_MATCH, identify, rejectReason, scoreMatch } from '../src/services/matching.service.js';

let time = 0;
const client = createFlipkartClient({ id: 'demo', token: 'demo', rps: 1000, daily: 1000 }, createFlipkartMock({ now: () => time }));
const search = async (query, count) => (await client.search(query, count)).map(normalizeFlipkart);

test('Demo Flipkart: every item can be imported and has a safe link and price', async () => {
  for (const [query, category, total] of [['mobile', 'mobiles', 6], ['laptop', 'laptops', 4]]) {
    const items = await search(query);
    assert.equal(items.length, total);
    for (const item of items) {
      const facts = identify(item, category);
      assert.equal(rejectReason(item, facts), undefined, item.title);
      assert.ok(facts.ram && facts.storage && facts.color && facts.fingerprint, item.title);
      assert.ok(item.price > 0 && item.price <= item.mrp);
      assert.ok(isMerchantUrl('flipkart', item.url));
      assert.match(item.title, /^Demo /);
    }
  }
});
test('Demo Flipkart: search narrows by words and respects the count', async () => {
  assert.deepEqual((await search('demo nova x1')).length, 2);
  assert.equal((await search('mobile', 1)).length, 1);
  assert.equal((await search('samsung')).length, 0);
});
test('Demo Flipkart: a product joins the same Amazon variant and no other', async () => {
  const [black, blue] = (await search('nova x1')).map((i) => identify(i, 'mobiles'));
  const amazon = identify({ title: 'Demo Nova X1 5G (Black, 6GB RAM, 128GB Storage)', brand: 'Demo Nova' }, 'mobiles');
  assert.ok(scoreMatch(amazon, black).score >= AUTO_MATCH);
  assert.equal(scoreMatch(amazon, blue).score, 0);
});
test('Demo Flipkart: prices move between hours, and an unknown ID is "not found"', async () => {
  const read = async () => normalizeFlipkart(await client.getProduct('DEMOMOB000000001')).price;
  time = 0;
  const first = await read();
  time = 3600_000;
  assert.notEqual(await read(), first);
  assert.equal(await client.getProduct('NOPE'), null);
});
test('Demo mode is off by default, in production and when real keys exist', () => {
  const mode = (vars) => {
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', "const { env } = await import('./src/config/env.js'); process.stdout.write('RESULT:' + env.flipkart.mock)"], {
      encoding: 'utf8', env: { ...process.env, NODE_ENV: 'development', FLIPKART_MOCK: '', FLIPKART_AFFILIATE_ID: '', FLIPKART_AFFILIATE_TOKEN: '', ...vars }
    });
    return run.stdout.split('RESULT:')[1];
  };
  assert.equal(mode({}), 'false');
  assert.equal(mode({ FLIPKART_MOCK: 'true' }), 'true');
  assert.equal(mode({ FLIPKART_MOCK: 'true', NODE_ENV: 'production' }), 'false');
  assert.equal(mode({ FLIPKART_MOCK: 'true', FLIPKART_AFFILIATE_ID: 'a', FLIPKART_AFFILIATE_TOKEN: 'b' }), 'false');
});

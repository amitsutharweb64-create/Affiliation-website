import test from 'node:test';
import assert from 'node:assert/strict';
import { identify, rejectReason, scoreMatch, AUTO_MATCH, REVIEW_MATCH } from '../src/services/matching.service.js';

// Titles written in each store's usual format. They test the parser and are never shown on the site.
const phone = (title, extra = {}) => identify({ title, ...extra }, 'mobiles');
const laptop = (title, extra = {}) => identify({ title, ...extra }, 'laptops');
const score = (a, b) => scoreMatch(a, b).score;

const s24Amazon = phone('Samsung Galaxy S24 Ultra 5G AI Smartphone (Titanium Gray, 12GB, 256GB Storage)', { brand: 'Samsung' });
const s24Flipkart = phone('SAMSUNG Galaxy S24 Ultra 5G (Titanium Gray, 256 GB)  (12 GB RAM)', { brand: 'SAMSUNG' });

test('reads model, memory and colour from both title styles', () => {
  for (const id of [s24Amazon, s24Flipkart]) {
    assert.deepEqual(id.modelTokens, ['galaxy', 's24', 'ultra']);
    assert.equal(id.ram, '12 GB');
    assert.equal(id.storage, '256 GB');
    assert.equal(id.color, 'titanium grey');
  }
  assert.equal(s24Amazon.fingerprint, s24Flipkart.fingerprint);
  assert.equal(s24Amazon.name, 'Samsung Galaxy S24 Ultra (12 GB RAM, 256 GB, Titanium Grey)');
});

test('joins the same variant automatically', () => assert.ok(score(s24Amazon, s24Flipkart) >= AUTO_MATCH));

test('never joins different storage, RAM, colour or model', () => {
  for (const title of [
    'SAMSUNG Galaxy S24 Ultra 5G (Titanium Gray, 512 GB)  (12 GB RAM)',
    'SAMSUNG Galaxy S24 Ultra 5G (Titanium Black, 256 GB)  (12 GB RAM)',
    'SAMSUNG Galaxy S24 Ultra 5G (Titanium Gray, 256 GB)  (8 GB RAM)',
    'SAMSUNG Galaxy S24 5G (Titanium Gray, 256 GB)  (12 GB RAM)',
    'SAMSUNG Galaxy S24+ 5G (Titanium Gray, 256 GB)  (12 GB RAM)'
  ]) assert.equal(score(s24Amazon, phone(title, { brand: 'SAMSUNG' })), 0, title);
});

test('Pro and Pro+ are different phones', () => {
  const pro = phone('Redmi Note 13 Pro 5G (Midnight Black, 8GB RAM, 128GB Storage)', { brand: 'Redmi' });
  const plus = phone('REDMI Note 13 Pro+ 5G (Midnight Black, 128 GB)  (8 GB RAM)', { brand: 'REDMI' });
  assert.deepEqual(pro.modelTokens, ['redmi', 'note', '13', 'pro']);
  assert.deepEqual(plus.modelTokens, ['redmi', 'note', '13', 'pro', 'plus']);
  assert.equal(score(pro, plus), 0);
  assert.match(plus.name, /Pro\+/);
});

test('iPhones match although neither store lists RAM', () => {
  const a = phone('Apple iPhone 15 (128 GB) - Black', { brand: 'Apple' });
  const b = phone('Apple iPhone 15 (Black, 128 GB)', { brand: 'Apple' });
  assert.equal(a.color, 'black');
  assert.ok(score(a, b) >= AUTO_MATCH);
});

test('a brand sold under a sub-brand still matches', () => {
  const a = phone('Redmi Note 13 5G (Arctic White, 6GB RAM, 128GB Storage) | 5G Ready', { brand: 'Xiaomi' });
  const b = phone('REDMI Note 13 5G (Arctic White, 128 GB)  (6 GB RAM)', { brand: 'REDMI' });
  assert.ok(score(a, b) >= AUTO_MATCH);
});

test('reads bracketed model names', () => {
  const id = phone('Nothing Phone (2a) 5G (Black, 128 GB)  (8 GB RAM)', { brand: 'Nothing' });
  assert.deepEqual(id.modelTokens, ['phone', '2a']);
  assert.equal(id.color, 'black');
});

test('uncertain colour names go to a person', () => {
  const a = phone('vivo T3x 5G (Celestial Green, 128 GB)  (6 GB RAM)', { brand: 'vivo' });
  const b = phone('vivo T3x 5G (Green, 6GB RAM, 128GB Storage)', { brand: 'vivo' });
  const s = score(a, b);
  assert.ok(s >= REVIEW_MATCH && s < AUTO_MATCH, String(s));
});

test('laptops join on model number only', () => {
  const a = laptop('HP Laptop 15s, 12th Gen Intel Core i3-1215U, 15.6-inch (39.6 cm), FHD, 8GB DDR4, 512GB SSD, Win 11', { brand: 'HP', modelNumber: '15s-fq5111TU' });
  const b = laptop('HP 15s Intel Core i3 12th Gen 1215U - (8 GB/512 GB SSD/Windows 11 Home) 15s-fq5111TU Thin and Light Laptop', { brand: 'HP' });
  assert.equal(b.modelNumber, '15S-FQ5111TU');
  assert.equal(a.ram, '8 GB');
  assert.equal(b.storage, '512 GB');
  assert.ok(score(a, b) >= AUTO_MATCH);

  const noNumber = laptop('HP Laptop 15s, Intel Core i3, 8GB DDR4, 512GB SSD', { brand: 'HP' });
  assert.ok(score(noNumber, b) < AUTO_MATCH);
  assert.equal(score(a, { ...b, modelNumber: '15S-FQ5007TU' }), 0);
});

test('accessories, refurbished and unclear items are refused', () => {
  const check = (title, category = 'mobiles', extra = {}) => rejectReason({ merchantProductId: 'x', title, ...extra }, identify({ title, ...extra }, category));
  assert.equal(check('Spigen Back Cover Case for iPhone 15 (Black)'), 'Looks like an accessory');
  assert.equal(check('(Renewed) Samsung Galaxy S21 (Black, 128GB)'), 'Not a new product');
  assert.match(check('Samsung Galaxy S24 (Black)', 'mobiles', { brand: 'Samsung' }), /storage/);
  assert.equal(check('Laptop Sleeve Bag 15.6 inch', 'laptops'), 'Looks like an accessory');
  assert.equal(check('Apple iPhone 15 (128 GB) - Black', 'mobiles', { brand: 'Apple' }), undefined);
});

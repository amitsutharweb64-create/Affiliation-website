/**
 * DUMMY DATA FOR TESTING ONLY. Every product, brand, price and picture here is invented.
 *
 *   node src/scripts/dummyData.js            adds it (run again to renew prices after 24 hours)
 *   node src/scripts/dummyData.js --remove   deletes it and hides the categories it switched on
 *
 * Your own products, brands, categories and settings are not edited. Remove the dummy data before
 * the site goes live: visitors must never see invented Amazon or Flipkart prices.
 */
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { AffiliateLink, Brand, Category, ClickEvent, MerchantListing, OfferData, Product } from '../models/index.js';
import { refreshPricing } from '../services/pricing.service.js';
import { slugify } from '../utils/text.js';

const STORES = { amazon: 'https://www.amazon.in/', flipkart: 'https://www.flipkart.com/' };
const COLORS = { Black: '#2b2f33', Blue: '#3567a6', Green: '#3f7d5d', Silver: '#aeb7bd', White: '#dfe5e8', Red: '#b1443c' };
const BRANDS = ['Demo Nova', 'Demo Zentra', 'Demo Orbit', 'Demo Kivo'];
const [NOVA, ZENTRA, ORBIT, KIVO] = BRANDS;

/*
 * a and f are the Amazon and Flipkart prices.
 * null: that store has a link but no price. undefined: not sold there. soldOut: no store has stock.
 */
const phone = (brand, model, ram, storage, color, mrp, a, f, extra) => ({ brand, model, ram, storage, color, mrp, a, f, network: '5G', specs: [['Display', '6.6 inch, 120 Hz'], ['Battery', '5000 mAh'], ['Rear camera', '50 MP']], ...extra });
const laptop = (brand, model, ram, storage, color, processor, mrp, a, f, extra) => ({ brand, model, ram, storage, color, processor, mrp, a, f, specs: [['Display', '15.6 inch, Full HD'], ['Processor', processor], ['Weight', '1.7 kg']], ...extra });
const other = (brand, model, color, mrp, a, f, specs, extra) => ({ brand, model, color, mrp, a, f, specs, ...extra });

const CATALOGUE = {
  mobiles: [
    phone(NOVA, 'X1', '6 GB', '128 GB', 'Black', 17999, 13999, 12999, { featured: true }),
    phone(NOVA, 'X1', '8 GB', '128 GB', 'Black', 19999, 15499, 14999),
    phone(NOVA, 'X1', '8 GB', '256 GB', 'Blue', 21999, 16999, 17499),
    phone(ZENTRA, 'Max 5', '12 GB', '256 GB', 'Green', 34999, 28999, 26499, { featured: true }),
    phone(ZENTRA, 'Lite 5', '4 GB', '64 GB', 'White', 9999, 7999, 7999),
    phone(ORBIT, 'Edge 9', '12 GB', '512 GB', 'Silver', 64999, 57999, undefined),
    phone(KIVO, 'Play 3', '8 GB', '256 GB', 'Red', 24999, null, 19999),
    phone(KIVO, 'Play 2', '6 GB', '128 GB', 'Blue', 15999, 12499, 11999, { soldOut: true })
  ],
  laptops: [
    laptop(NOVA, 'Book 15', '8 GB', '512 GB', 'Silver', 'Core i5', 62999, 47990, 45990, { featured: true }),
    laptop(NOVA, 'Book 15 Pro', '16 GB', '1 TB', 'Black', 'Core i7', 94999, 78990, 81490),
    laptop(ZENTRA, 'Air 14', '16 GB', '512 GB', 'Blue', 'Ryzen 7', 79999, 61990, 58990),
    laptop(ORBIT, 'Game 16', '16 GB', '1 TB', 'Black', 'Ryzen 9', 129999, 109990, 104990),
    laptop(KIVO, 'Study 14', '8 GB', '256 GB', 'White', 'Core i3', 39999, 29990, null)
  ],
  tablets: [
    other(NOVA, 'Tab 11', 'Silver', 29999, 23999, 22499, [['Display', '11 inch'], ['Battery', '8000 mAh']], { ram: '8 GB', storage: '256 GB', featured: true }),
    other(ZENTRA, 'Tab 10', 'Black', 18999, 13999, 14499, [['Display', '10.4 inch'], ['Battery', '7000 mAh']], { ram: '6 GB', storage: '128 GB' }),
    other(KIVO, 'Tab Kids', 'Blue', 12999, 8999, undefined, [['Display', '8.7 inch'], ['Battery', '5100 mAh']], { ram: '4 GB', storage: '64 GB' })
  ],
  tvs: [
    other(ORBIT, 'Vision 43', 'Black', 39999, 26990, 24990, [['Screen size', '43 inch'], ['Resolution', '4K']], { featured: true }),
    other(ORBIT, 'Vision 55', 'Black', 64999, 42990, 43990, [['Screen size', '55 inch'], ['Resolution', '4K']]),
    other(NOVA, 'View 32', 'Black', 19999, 11990, 10990, [['Screen size', '32 inch'], ['Resolution', 'HD Ready']])
  ],
  headphones: [
    other(KIVO, 'Buds 2', 'White', 4999, 1999, 1799, [['Type', 'True wireless'], ['Playback', '40 hours']], { featured: true }),
    other(ZENTRA, 'Studio 700', 'Black', 14999, 9990, 10490, [['Type', 'Over-ear'], ['Noise cancelling', 'Yes']]),
    other(NOVA, 'Bass Neckband', 'Red', 2999, 1099, 999, [['Type', 'Neckband'], ['Playback', '30 hours']])
  ],
  smartwatches: [
    other(ZENTRA, 'Watch Fit', 'Black', 6999, 2999, 2799, [['Display', '1.9 inch AMOLED'], ['Water resistance', '5 ATM']], { featured: true }),
    other(ORBIT, 'Watch Pro', 'Silver', 24999, 18999, 19999, [['Display', '1.4 inch AMOLED'], ['GPS', 'Built in']]),
    other(KIVO, 'Band 4', 'Blue', 3499, 1799, null, [['Display', '1.5 inch'], ['Battery', '10 days']])
  ],
  cameras: [
    other(ORBIT, 'Alpha 20', 'Black', 69999, 56990, 54990, [['Sensor', '24 MP, APS-C'], ['Video', '4K at 30 fps']], { featured: true }),
    other(NOVA, 'Vlog 1', 'White', 49999, 39990, 41990, [['Sensor', '20 MP'], ['Video', '4K at 60 fps']]),
    other(ZENTRA, 'Action 8', 'Black', 34999, 25990, 23990, [['Sensor', '12 MP'], ['Water resistance', '10 m']])
  ]
};

/* A simple drawing per category, in the product's colour, stamped DUMMY. No real product is shown. */
const SHAPES = {
  mobiles: (c) => `<rect x="170" y="70" width="160" height="330" rx="26" fill="${c}"/><rect x="188" y="92" width="58" height="82" rx="16" fill="#0003"/><circle cx="217" cy="114" r="13" fill="#111"/><circle cx="217" cy="151" r="13" fill="#111"/>`,
  laptops: (c) => `<rect x="110" y="120" width="280" height="190" rx="14" fill="${c}"/><rect x="124" y="134" width="252" height="160" rx="4" fill="#eef4f1"/><rect x="74" y="312" width="352" height="22" rx="11" fill="${c}"/>`,
  tablets: (c) => `<rect x="130" y="80" width="240" height="310" rx="22" fill="${c}"/><rect x="146" y="98" width="208" height="274" rx="8" fill="#eef4f1"/>`,
  tvs: (c) => `<rect x="60" y="110" width="380" height="225" rx="10" fill="${c}"/><rect x="72" y="122" width="356" height="200" fill="#7fa99b"/><path d="M160 335l-20 45M340 335l20 45" stroke="${c}" stroke-width="12"/>`,
  headphones: (c) => `<path d="M130 270v-30a120 120 0 0 1 240 0v30" fill="none" stroke="${c}" stroke-width="24"/><rect x="100" y="250" width="64" height="110" rx="26" fill="${c}"/><rect x="336" y="250" width="64" height="110" rx="26" fill="${c}"/>`,
  smartwatches: (c) => `<rect x="196" y="60" width="108" height="350" rx="26" fill="${c}"/><rect x="160" y="155" width="180" height="160" rx="36" fill="#17332c"/><rect x="178" y="173" width="144" height="124" rx="22" fill="#7fa99b"/>`,
  cameras: (c) => `<rect x="80" y="150" width="340" height="210" rx="24" fill="${c}"/><rect x="190" y="118" width="110" height="44" rx="10" fill="${c}"/><circle cx="250" cy="255" r="78" fill="#111"/><circle cx="250" cy="255" r="48" fill="#4b6f8a"/>`
};
const picture = (category, color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500"><rect width="500" height="500" fill="#fff"/>${SHAPES[category](COLORS[color])}<text x="250" y="465" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="700" fill="#ad2a1d">DUMMY</text></svg>`)}`;

const nameOf = (p) => `${p.brand} ${p.model} (${[p.ram && `${p.ram} RAM`, p.storage, p.color].filter(Boolean).join(', ')})`;
const items = Object.entries(CATALOGUE).flatMap(([category, list]) => list.map((p) => ({ ...p, category, name: nameOf(p), slug: slugify(nameOf(p)) })));
const brandSlugs = BRANDS.map(slugify);
const listingId = (slug, merchant) => `DUMMY-${slug.replace(/^demo-/, '').slice(0, 40)}-${merchant[0]}`;
const state = () => mongoose.connection.collection('dummydata_state');

async function add() {
  const slugs = Object.keys(CATALOGUE);
  const categories = await Category.find({ slug: { $in: slugs } }).select('slug active').lean();
  const missing = slugs.filter((s) => !categories.some((c) => c.slug === s));
  if (missing.length) throw new Error(`These categories do not exist yet: ${missing.join(', ')}. Run "npm run setup" first.`);

  // Remember which categories were hidden, so --remove can hide them again.
  const hidden = categories.filter((c) => !c.active).map((c) => c.slug);
  if (hidden.length) {
    await state().updateOne({ _id: 'categories' }, { $addToSet: { switchedOn: { $each: hidden } } }, { upsert: true });
    await Category.updateMany({ slug: { $in: hidden } }, { $set: { active: true } });
  }

  const brandIds = {};
  for (const name of BRANDS) {
    const brand = await Brand.findOneAndUpdate({ slug: slugify(name) }, { $set: { name, active: true, description: 'Dummy brand for testing.' } }, { upsert: true, new: true });
    brandIds[name] = brand._id;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.offerTtlMs);
  for (const [i, p] of items.entries()) {
    const facets = [['ram', p.ram], ['storage', p.storage], ['network', p.network], ['processor', p.processor], ['color', p.color]].filter(([, v]) => v).map(([k, v]) => ({ k, v }));
    const product = await Product.findOneAndUpdate(
      { slug: p.slug },
      {
        $set: {
          name: p.name,
          category: categories.find((c) => c.slug === p.category)._id,
          brand: brandIds[p.brand],
          status: 'published',
          featured: Boolean(p.featured),
          summary: 'Dummy product for testing. The price is not real.',
          description: 'This is dummy text for testing the page layout. The product, its prices and its specifications are invented.',
          highlights: ['Dummy highlight one', 'Dummy highlight two', 'Dummy highlight three'],
          specs: [{ group: 'General', items: [['Colour', p.color], ...(p.ram ? [['RAM', p.ram]] : []), ...(p.storage ? [['Storage', p.storage]] : []), ...p.specs].map(([label, value]) => ({ label, value })) }],
          facets,
          match: { modelTokens: slugify(p.model).split('-'), ram: p.ram, storage: p.storage, color: p.color.toLowerCase(), network: p.network, eans: [] },
          familyKey: `dummy|${p.category}|${slugify(`${p.brand} ${p.model}`)}`,
          searchText: `${p.brand} ${p.name}`.toLowerCase(),
          seo: { noindex: true },
          publishedAt: new Date(now.getTime() - i * 3600_000)
        }
      },
      { upsert: true, new: true, runValidators: true }
    );

    for (const [merchant, price] of [['amazon', p.a], ['flipkart', p.f]]) {
      if (price === undefined) continue;
      await AffiliateLink.updateOne(
        { product: product._id, merchant, note: 'DUMMY' },
        { $set: { url: STORES[merchant], source: 'manual', active: true } },
        { upsert: true }
      );
      if (price === null) continue;
      // "ignored" keeps the automatic price update from asking the stores about invented IDs.
      const listing = await MerchantListing.findOneAndUpdate(
        { merchant, merchantProductId: listingId(p.slug, merchant) },
        { $set: { product: product._id, status: 'ignored', match: { method: 'manual', score: 1 } } },
        { upsert: true, new: true }
      );
      await OfferData.updateOne(
        { listing: listing._id },
        {
          $set: {
            product: product._id, merchant, title: p.name, url: STORES[merchant], currency: 'INR', price, mrp: p.mrp, inStock: !p.soldOut,
            images: [{ url: picture(p.category, p.color), width: 500, height: 500 }],
            seller: 'Dummy seller', offers: ['Dummy bank offer for testing'], features: [], specs: [], fetchedAt: now, expiresAt
          }
        },
        { upsert: true }
      );
    }
    await refreshPricing(product._id);
  }
  console.log(`Added ${items.length} dummy products in ${slugs.length} categories.`);
  console.log(`Their prices disappear after ${env.offerTtlMs / 3600_000} hours. Run this again to renew them.`);
  console.log('Before going live, run: node src/scripts/dummyData.js --remove');
}

async function remove() {
  // Both the exact address and a dummy brand must match, so a real product can never be deleted.
  const brands = await Brand.find({ slug: { $in: brandSlugs } }).select('_id').lean();
  const products = await Product.find({ slug: { $in: items.map((p) => p.slug) }, brand: { $in: brands.map((b) => b._id) } }).select('_id').lean();
  const ids = products.map((p) => p._id);
  for (const Model of [OfferData, AffiliateLink, MerchantListing, ClickEvent]) await Model.deleteMany({ product: { $in: ids } });
  await Product.deleteMany({ _id: { $in: ids } });
  for (const { _id } of brands) if (!(await Product.exists({ brand: _id }))) await Brand.deleteOne({ _id });

  const saved = await state().findOne({ _id: 'categories' });
  let hiddenAgain = 0;
  for (const slug of saved?.switchedOn ?? []) {
    const category = await Category.findOne({ slug }).select('_id').lean();
    // Stay visible if you have added your own products to it in the meantime.
    if (!category || (await Product.exists({ category: category._id }))) continue;
    await Category.updateOne({ _id: category._id }, { $set: { active: false } });
    hiddenAgain += 1;
  }
  await state().deleteOne({ _id: 'categories' });
  console.log(`Removed ${ids.length} dummy products. ${hiddenAgain} categories are hidden again.`);
}

try {
  if (env.isProd && !process.argv.includes('--remove')) throw new Error('Dummy data cannot be added while NODE_ENV is production.');
  await connectDb();
  await (process.argv.includes('--remove') ? remove() : add());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}

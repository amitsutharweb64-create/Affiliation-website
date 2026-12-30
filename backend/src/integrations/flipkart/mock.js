/**
 * DEMO FLIPKART API. Every product and price here is invented.
 *
 * It answers in the same JSON format as Flipkart's Affiliate API 1.0, so imports, matching and
 * price updates run through the real client and normalizer. It is used only when FLIPKART_MOCK=true,
 * no real Flipkart keys are set and NODE_ENV is not production (see config/env.js).
 */
const phone = (id, brand, model, ram, storage, color, mrp, price, inStock = true) => ({ id, type: 'mobile', brand, model, ram, storage, color, mrp, price, inStock });
const laptop = (id, brand, model, processor, ram, storage, color, partNumber, mrp, price, inStock = true) => ({ id, type: 'laptop', brand, model, processor, ram, storage, color, partNumber, mrp, price, inStock });

const CATALOGUE = [
  phone('DEMOMOB000000001', 'Demo Nova', 'X1', '6 GB', '128 GB', 'Black', 17999, 12999),
  phone('DEMOMOB000000002', 'Demo Nova', 'X1', '8 GB', '256 GB', 'Blue', 21999, 17499),
  phone('DEMOMOB000000003', 'Demo Zentra', 'Max 5', '12 GB', '256 GB', 'Green', 34999, 26499),
  phone('DEMOMOB000000004', 'Demo Zentra', 'Lite 5', '4 GB', '64 GB', 'White', 9999, 7999),
  phone('DEMOMOB000000005', 'Demo Orbit', 'Edge 9', '12 GB', '512 GB', 'Silver', 64999, 56499),
  phone('DEMOMOB000000006', 'Demo Kivo', 'Play 4', '8 GB', '256 GB', 'Red', 25999, 20999, false),
  laptop('DEMOLAP000000001', 'Demo Nova', 'Book 15', 'Intel Core i5', '8 GB', '512 GB', 'Silver', 'DN-BOOK15-I5', 62999, 45990),
  laptop('DEMOLAP000000002', 'Demo Zentra', 'Air 14', 'AMD Ryzen 7', '16 GB', '512 GB', 'Blue', 'DZ-AIR14-R7', 79999, 58990),
  laptop('DEMOLAP000000003', 'Demo Orbit', 'Game 16', 'AMD Ryzen 9', '16 GB', '1 TB', 'Black', 'DO-GAME16-R9', 129999, 104990),
  laptop('DEMOLAP000000004', 'Demo Kivo', 'Study 14', 'Intel Core i3', '8 GB', '256 GB', 'White', 'DK-STUDY14-I3', 39999, 29490)
];
const WORDS = { mobile: 'mobile mobiles phone phones smartphone 5g', laptop: 'laptop laptops notebook' };

const titleOf = (p) => (p.type === 'mobile' ? `${p.brand} ${p.model} 5G (${p.color}, ${p.storage})` : `${p.brand} ${p.model} ${p.processor} - (${p.ram}/${p.storage} SSD) ${p.partNumber} Laptop`);
const inr = (amount) => ({ amount, currency: 'INR' });
const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><rect width="400" height="400" fill="#eef1f4"/><text x="200" y="212" text-anchor="middle" font-family="sans-serif" font-size="40" font-weight="700" fill="#ad2a1d">DEMO</text></svg>')}`;

/** Moves each price by up to 2% every hour, so a price refresh visibly changes something. */
function priceNow(product, now) {
  const hour = Math.floor(now / 3600_000);
  const swing = Math.sin(hour * 1.7 + Number(product.id.slice(-2))) * 0.02;
  return Math.min(product.mrp, Math.round(product.price * (1 + swing)));
}

function toFlipkart(p, now) {
  const price = priceNow(p, now);
  const values = [['Color', p.color], ['RAM', p.ram], [p.type === 'mobile' ? 'Internal Storage' : 'SSD Capacity', p.storage], ['Part Number', p.partNumber], ['Processor Name', p.processor]];
  return {
    productBaseInfoV1: {
      productId: p.id,
      title: titleOf(p),
      productDescription: 'Invented product for testing.',
      imageUrls: { '400x400': picture },
      maximumRetailPrice: inr(p.mrp),
      flipkartSellingPrice: inr(price),
      flipkartSpecialPrice: inr(price),
      productUrl: `https://www.flipkart.com/search?${new URLSearchParams({ q: `${p.brand} ${p.model}` })}`,
      productBrand: p.brand,
      inStock: p.inStock,
      codAvailable: true,
      discountPercentage: Math.round((1 - price / p.mrp) * 100),
      offers: ['Demo offer, not real'],
      categoryPath: p.type === 'mobile' ? 'Mobiles' : 'Laptops',
      attributes: { color: p.color, storage: p.storage }
    },
    productShippingInfoV1: { sellerName: 'Demo seller' },
    categorySpecificInfoV1: { keySpecs: [`${p.ram} RAM`, p.storage], specificationList: [{ key: 'General', values: values.filter(([, v]) => v).map(([key, v]) => ({ key, value: [v] })) }] }
  };
}

/** Same signature as fetchJson, so it can be handed straight to createFlipkartClient. */
export function createFlipkartMock({ now = Date.now } = {}) {
  return async function mockFetchJson(address) {
    const url = new URL(address);
    const reply = (body, status = 200) => ({ status, body });
    if (url.pathname.endsWith('/1.0/search.json')) {
      const wanted = (url.searchParams.get('query') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
      const count = Math.min(Number(url.searchParams.get('resultCount')) || 10, 10);
      const hits = CATALOGUE.filter((p) => {
        const text = ` ${titleOf(p)} ${p.ram} ${WORDS[p.type]}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
        return wanted.length && wanted.every((word) => text.includes(` ${word}`));
      });
      return reply({ productInfoList: hits.slice(0, count).map((p) => toFlipkart(p, now())) });
    }
    if (url.pathname.endsWith('/1.0/product.json')) {
      const found = CATALOGUE.find((p) => p.id === url.searchParams.get('id'));
      return found ? reply(toFlipkart(found, now())) : reply({ message: 'Product not found' }, 404);
    }
    if (url.pathname.endsWith('/offers/v1/dotd/json')) return reply({ dotdList: [] });
    if (url.pathname.endsWith('/offers/v1/all/json')) return reply({ allOffersList: [] });
    return reply({ message: 'Not part of the demo API' }, 404);
  };
}

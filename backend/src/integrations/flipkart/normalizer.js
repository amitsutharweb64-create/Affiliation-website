const amount = (money) => (money?.currency === 'INR' && Number(money.amount) > 0 ? Number(money.amount) : undefined);

// imageUrls is keyed by size, such as "400x400" or "unknown" (the original).
function bestImage(imageUrls = {}) {
  const sized = Object.entries(imageUrls)
    .map(([size, url]) => ({ url, width: Number(size.split('x')[0]) || 0, height: Number(size.split('x')[1]) || 0 }))
    .filter((image) => image.url)
    .sort((a, b) => b.width - a.width);
  if (!sized.length) return [];
  const { url, width, height } = sized[0];
  return [{ url: url.replace(/^http:/, 'https:'), ...(width && { width, height }) }];
}

export function normalizeFlipkart(raw) {
  const base = raw.productBaseInfoV1 ?? {};
  const extra = raw.categorySpecificInfoV1 ?? {};
  const specs = (extra.specificationList ?? [])
    .map((section) => ({
      group: section.key || 'General',
      items: (section.values ?? []).map(({ key, value }) => ({ label: key, value: [].concat(value ?? []).join(', ') })).filter((i) => i.label && i.value)
    }))
    .filter((section) => section.items.length);
  const spec = (pattern) => specs.flatMap((s) => s.items).find((i) => pattern.test(i.label))?.value;
  const price = amount(base.flipkartSpecialPrice) ?? amount(base.flipkartSellingPrice);
  const mrp = amount(base.maximumRetailPrice);

  return {
    merchant: 'flipkart',
    merchantProductId: base.productId,
    title: base.title ?? '',
    brand: base.productBrand,
    modelNumber: spec(/^(model number|part number)$/i),
    ram: spec(/^ram$/i),
    storage: spec(/^(internal storage|ssd capacity)$/i),
    eans: [],
    color: base.attributes?.color || spec(/^colou?r$/i),
    url: base.productUrl?.replace(/^http:/, 'https:'),
    images: bestImage(base.imageUrls),
    features: [].concat(extra.keySpecs ?? []).filter((v) => typeof v === 'string' && v),
    specs,
    price,
    mrp: mrp > (price ?? Infinity) ? mrp : undefined,
    currency: 'INR',
    inStock: Boolean(base.inStock),
    condition: /refurbished/i.test(`${base.title} ${base.categoryPath}`) ? 'Refurbished' : 'New',
    seller: raw.productShippingInfoV1?.sellerName,
    offers: [].concat(base.offers ?? []).map((o) => (typeof o === 'string' ? o : o?.title)).filter(Boolean).slice(0, 8)
  };
}

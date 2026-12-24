const show = (field) => field?.displayValue ?? undefined;
const group = (name, pairs) => {
  const items = pairs.filter(([, value]) => value !== undefined && value !== null && value !== '').map(([label, value]) => ({ label, value: String(value) }));
  return items.length ? [{ group: name, items }] : [];
};
const measure = (field) => (field?.displayValue !== undefined ? [field.displayValue, field.unit].filter(Boolean).join(' ') : undefined);

export function normalizeAmazon(raw) {
  const info = raw.itemInfo ?? {};
  const listings = raw.offersV2?.listings ?? [];
  const listing = listings.find((l) => l.isBuyBoxWinner) ?? listings[0];
  // Amazon hides some prices behind "see price in cart". Those must not be shown.
  const money = listing && !listing.violatesMAP ? listing.price?.money : undefined;
  const basis = listing?.price?.savingBasis?.money?.amount;
  const images = [raw.images?.primary?.large, ...(raw.images?.variants ?? []).map((v) => v.large)].filter((i) => i?.url);
  const deal = listing?.dealDetails;
  const inStock = ['IN_STOCK', 'IN_STOCK_SCARCE'].includes(listing?.availability?.type) || (Boolean(money) && !listing?.availability?.type);

  return {
    merchant: 'amazon',
    merchantProductId: raw.asin,
    title: show(info.title) ?? '',
    brand: show(info.byLineInfo?.brand) ?? show(info.byLineInfo?.manufacturer),
    modelNumber: show(info.manufactureInfo?.itemPartNumber) ?? show(info.manufactureInfo?.model),
    eans: info.externalIds?.eans?.displayValues ?? [],
    color: show(info.productInfo?.color),
    url: raw.detailPageURL,
    images: images.map(({ url, width, height }) => ({ url, width, height })),
    features: info.features?.displayValues ?? [],
    specs: [
      ...group('General', [
        ['Brand', show(info.byLineInfo?.brand)],
        ['Model', show(info.manufactureInfo?.model)],
        ['Colour', show(info.productInfo?.color)],
        ['Size', show(info.productInfo?.size)]
      ]),
      ...group('Dimensions', [
        ['Height', measure(info.productInfo?.itemDimensions?.height)],
        ['Width', measure(info.productInfo?.itemDimensions?.width)],
        ['Depth', measure(info.productInfo?.itemDimensions?.length)],
        ['Weight', measure(info.productInfo?.itemDimensions?.weight)]
      ])
    ],
    price: money?.currency === 'INR' && money.amount > 0 ? money.amount : undefined,
    mrp: basis > (money?.amount ?? Infinity) ? basis : undefined,
    currency: money?.currency ?? 'INR',
    inStock,
    condition: listing?.condition?.value ?? 'New',
    seller: listing?.merchantInfo?.name,
    offers: [],
    deal: deal?.endTime ? { label: deal.badge ?? 'Limited time deal', startsAt: deal.startTime, endsAt: deal.endTime } : undefined
  };
}

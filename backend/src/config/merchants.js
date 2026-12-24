/** Adding a merchant: add it here, then add a provider in src/integrations. */
export const MERCHANTS = {
  amazon: { name: 'Amazon', hosts: ['amazon.in', 'amzn.to', 'amzn.in'] },
  flipkart: { name: 'Flipkart', hosts: ['flipkart.com', 'fkrt.it', 'fkrt.co', 'fkrt.cc'] }
};
export const MERCHANT_IDS = Object.keys(MERCHANTS);

/** Only https links on the merchant's own domains may be used as Buy links. */
export function isMerchantUrl(merchant, value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(MERCHANTS[merchant]?.hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`)));
  } catch {
    return false;
  }
}

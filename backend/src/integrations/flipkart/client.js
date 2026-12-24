import { env } from '../../config/env.js';
import { RequestGate } from '../../utils/requestGate.js';
import { fetchJson } from '../fetchJson.js';
import { ProviderError } from '../providerError.js';

const API = 'https://affiliate-api.flipkart.net/affiliate';

export function createFlipkartClient(config = env.flipkart, http = fetchJson) {
  const gate = new RequestGate(config);

  async function call(path) {
    if (!config.id || !config.token) throw new ProviderError('NOT_CONFIGURED', 'Flipkart credentials are not set in the backend .env');
    await gate.take();
    const { status, body } = await http(`${API}${path}`, {
      headers: { 'Fk-Affiliate-Id': config.id, 'Fk-Affiliate-Token': config.token, Accept: 'application/json' }
    });
    if (status === 200) return body;
    const reason = body.message ?? body.error ?? `HTTP ${status}`;
    if (status === 401) throw new ProviderError('AUTH', `Flipkart rejected the ID or token (${reason}). Making a new token turns off the old one`, status);
    if (status === 403) throw new ProviderError('NOT_ELIGIBLE', `Flipkart refused access (${reason}). Check that API access is approved for the account`, status);
    if (status === 429) throw new ProviderError('RATE_LIMIT', "Flipkart's request limit was reached", status);
    if (status === 404 || status === 410) return null;
    throw new ProviderError(status >= 500 ? 'UNAVAILABLE' : 'BAD_REQUEST', `Flipkart returned an error (${reason})`, status);
  }

  return {
    usage: () => gate.usage(),
    /** Flipkart returns at most 10 results for a keyword search and has no second page. */
    async search(query, count = 10) {
      const params = new URLSearchParams({ query, resultCount: String(Math.min(count, 10)) });
      const body = await call(`/1.0/search.json?${params}`);
      return body?.productInfoList ?? [];
    },
    getProduct: (id) => call(`/1.0/product.json?${new URLSearchParams({ id })}`),
    categories: async () => Object.keys((await call(`/api/${encodeURIComponent(config.id)}.json`))?.apiGroups?.affiliate?.apiListings ?? {}),
    dealsOfTheDay: async () => (await call('/offers/v1/dotd/json'))?.dotdList ?? [],
    allOffers: async () => (await call('/offers/v1/all/json'))?.allOffersList ?? []
  };
}

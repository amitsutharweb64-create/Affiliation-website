import { env } from '../../config/env.js';
import { RequestGate } from '../../utils/requestGate.js';
import { fetchJson } from '../fetchJson.js';
import { ProviderError } from '../providerError.js';

const API = 'https://creatorsapi.amazon/catalog/v1';

// The credential version decides where the access token comes from.
const TOKEN_URLS = {
  2.1: 'https://creatorsapi.auth.us-east-1.amazoncognito.com/oauth2/token',
  2.2: 'https://creatorsapi.auth.eu-south-2.amazoncognito.com/oauth2/token',
  2.3: 'https://creatorsapi.auth.us-west-2.amazoncognito.com/oauth2/token',
  3.1: 'https://api.amazon.com/auth/o2/token',
  3.2: 'https://api.amazon.co.uk/auth/o2/token',
  3.3: 'https://api.amazon.co.jp/auth/o2/token'
};

const RESOURCES = [
  'images.primary.large',
  'images.variants.large',
  'itemInfo.title',
  'itemInfo.features',
  'itemInfo.byLineInfo',
  'itemInfo.manufactureInfo',
  'itemInfo.productInfo',
  'itemInfo.technicalInfo',
  'itemInfo.externalIds',
  'offersV2.listings.price',
  'offersV2.listings.availability',
  'offersV2.listings.condition',
  'offersV2.listings.dealDetails',
  'offersV2.listings.isBuyBoxWinner',
  'offersV2.listings.merchantInfo',
  'parentASIN'
];

export function createAmazonClient(config = env.amazon, http = fetchJson) {
  const gate = new RequestGate(config);
  let token = { value: '', expires: 0 };

  async function accessToken() {
    if (token.value && token.expires > Date.now()) return token.value;
    const url = TOKEN_URLS[config.version];
    if (!url) throw new ProviderError('AUTH', `AMAZON_CREDENTIAL_VERSION "${config.version}" is not valid. Use the version shown beside the credential, such as 3.2`);
    const legacy = config.version.startsWith('2');
    const fields = {
      grant_type: 'client_credentials',
      client_id: config.id,
      client_secret: config.secret,
      scope: legacy ? 'creatorsapi/default' : 'creatorsapi::default'
    };
    const { status, body } = await http(url, {
      method: 'POST',
      headers: { 'Content-Type': legacy ? 'application/x-www-form-urlencoded' : 'application/json' },
      body: legacy ? new URLSearchParams(fields).toString() : JSON.stringify(fields)
    });
    if (status !== 200 || !body.access_token) {
      throw new ProviderError('AUTH', `Amazon rejected the credential (${body.error_description ?? body.error ?? `HTTP ${status}`}). Check the ID, secret and version. Old PA-API keys do not work here`, status);
    }
    token = { value: body.access_token, expires: Date.now() + (Number(body.expires_in ?? 3600) - 120) * 1000 };
    return token.value;
  }

  async function call(operation, payload, retried = false) {
    if (!config.id || !config.secret || !config.tag) throw new ProviderError('NOT_CONFIGURED', 'Amazon credentials are not set in the backend .env');
    const bearer = await accessToken();
    await gate.take();
    const { status, body } = await http(`${API}/${operation}`, {
      method: 'POST',
      headers: {
        Authorization: config.version.startsWith('2') ? `Bearer ${bearer}, Version ${config.version}` : `Bearer ${bearer}`,
        'Content-Type': 'application/json',
        'x-marketplace': config.marketplace
      },
      body: JSON.stringify({ ...payload, marketplace: config.marketplace, partnerTag: config.tag, resources: RESOURCES })
    });
    if (status === 200) return body;

    const reason = body.message ?? body.reason ?? body.errors?.[0]?.message ?? `HTTP ${status}`;
    if (status === 401 && !retried) {
      token = { value: '', expires: 0 };
      return call(operation, payload, true);
    }
    if (status === 401) throw new ProviderError('AUTH', `Amazon refused the access token: ${reason}`, status);
    if (status === 403) throw new ProviderError('NOT_ELIGIBLE', `Amazon refused access: ${reason}. The account needs approved Associates status and 10 qualifying sales in the last 30 days, and the partner tag must belong to it`, status);
    if (status === 429) throw new ProviderError('RATE_LIMIT', `Amazon's request limit was reached: ${reason}`, status);
    if (status === 404) return {};
    throw new ProviderError(status >= 500 ? 'UNAVAILABLE' : 'BAD_REQUEST', `Amazon returned an error: ${reason}`, status);
  }

  return {
    usage: () => gate.usage(),
    async search(query, count = 10) {
      const items = [];
      for (let page = 1; items.length < count && page <= 5; page += 1) {
        const body = await call('searchItems', { keywords: query, searchIndex: 'Electronics', itemCount: 10, itemPage: page, condition: 'New' });
        const found = body.searchResult?.items ?? [];
        items.push(...found);
        if (found.length < 10) break;
      }
      return items.slice(0, count);
    },
    /** At most 10 ASINs per request. */
    async getItems(asins) {
      const body = await call('getItems', { itemIds: asins, itemIdType: 'ASIN', condition: 'New' });
      return body.itemsResult?.items ?? [];
    }
  };
}

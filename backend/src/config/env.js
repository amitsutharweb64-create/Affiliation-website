import 'dotenv/config';

const str = (key, fallback = '') => (process.env[key] ?? '').trim() || fallback;
const num = (key, fallback) => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const env = {
  isProd: process.env.NODE_ENV === 'production',
  port: num('PORT', 5000),
  frontendUrl: str('FRONTEND_URL', 'http://localhost:3000').replace(/\/$/, ''),
  siteName: str('SITE_NAME', 'Trazu 360'),
  contactEmail: str('CONTACT_EMAIL'),
  mongoUri: str('MONGODB_URI'),
  jwtSecret: str('JWT_SECRET'),
  jwtHours: num('JWT_EXPIRES_HOURS', 12),
  proxySecret: str('PROXY_SECRET'),
  cronSecret: str('CRON_SECRET'),
  enableCron: str('ENABLE_CRON', 'true') === 'true',
  // Amazon's licence caps storage of its content at 24 hours.
  offerTtlMs: Math.min(num('OFFER_TTL_HOURS', 24), 24) * 3600_000,
  priceRefreshMs: num('PRICE_REFRESH_MINUTES', 60) * 60_000,
  amazon: {
    id: str('AMAZON_CREDENTIAL_ID'),
    secret: str('AMAZON_CREDENTIAL_SECRET'),
    version: str('AMAZON_CREDENTIAL_VERSION', '3.2'),
    tag: str('AMAZON_PARTNER_TAG'),
    marketplace: str('AMAZON_MARKETPLACE', 'www.amazon.in'),
    rps: num('AMAZON_RPS', 1),
    daily: num('AMAZON_DAILY_LIMIT', 8000)
  },
  flipkart: {
    id: str('FLIPKART_AFFILIATE_ID'),
    token: str('FLIPKART_AFFILIATE_TOKEN'),
    // Invented products for testing. Real keys always win, and production never uses it.
    mock: str('FLIPKART_MOCK') === 'true' && process.env.NODE_ENV !== 'production' && !(str('FLIPKART_AFFILIATE_ID') && str('FLIPKART_AFFILIATE_TOKEN')),
    rps: num('FLIPKART_RPS', 1),
    daily: num('FLIPKART_DAILY_LIMIT', 5000)
  },
  cloudinary: {
    cloud: str('CLOUDINARY_CLOUD_NAME'),
    key: str('CLOUDINARY_API_KEY'),
    secret: str('CLOUDINARY_API_SECRET')
  }
};

/** Stops the server from starting with unsafe or missing settings. */
export function assertServerEnv() {
  const problems = [];
  if (!env.mongoUri) problems.push('MONGODB_URI is empty');
  if (env.jwtSecret.length < 32) problems.push('JWT_SECRET must be at least 32 characters');
  if (env.proxySecret.length < 32) problems.push('PROXY_SECRET must be at least 32 characters');
  if (env.isProd && !env.frontendUrl.startsWith('https://')) problems.push('FRONTEND_URL must start with https:// in production');
  if (problems.length) throw new Error(`Fix these settings in .env:\n- ${problems.join('\n- ')}`);
}

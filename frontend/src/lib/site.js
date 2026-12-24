export const SITE = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'Taraju',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
};

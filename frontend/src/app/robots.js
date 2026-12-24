import { absolute } from '@/lib/seo';

export default function robots() {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/search'] }], sitemap: absolute('/sitemap.xml') };
}

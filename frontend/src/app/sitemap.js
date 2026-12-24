import { api } from '@/lib/api';
import { absolute } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const data = (await api('/sitemap', 3600).catch(() => null)) ?? { products: [], categories: [], brands: [], posts: [] };
  const list = (items, prefix, priority) => items.map((i) => ({ url: absolute(`${prefix}/${i.slug}`), lastModified: i.updatedAt, priority }));
  return [
    { url: absolute('/'), changeFrequency: 'hourly', priority: 1 },
    ...['/products', '/deals', '/brands', '/blog'].map((p) => ({ url: absolute(p), changeFrequency: 'daily', priority: 0.7 })),
    ...['/about', '/contact', '/privacy-policy', '/affiliate-disclosure'].map((p) => ({ url: absolute(p), priority: 0.2 })),
    ...list(data.categories, '/category', 0.9), ...list(data.products, '/products', 0.8), ...list(data.brands, '/brand', 0.6), ...list(data.posts, '/blog', 0.6)
  ];
}

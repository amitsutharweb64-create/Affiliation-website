import { getPage } from './api';
import { SITE } from './site';

export function meta({ title, description, path, image, noindex, type = 'website' }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: path, siteName: SITE.name, locale: 'en_IN', type, ...(image && { images: [image] }) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description }
  };
}

/** Search settings for a fixed page, edited in Admin > Pages and SEO. */
export async function pageMeta(slug, path, extra = {}) {
  const page = await getPage(slug).catch(() => null);
  return meta({ title: page?.seo?.title || page?.title, description: page?.seo?.description, noindex: page?.seo?.noindex, path, ...extra });
}

export const absolute = (path) => `${SITE.url}${path}`;

export const breadcrumbs = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(({ label, href }, i) => ({ '@type': 'ListItem', position: i + 1, name: label, item: absolute(href) }))
});

export function productSchema(product, path) {
  const offers = product.offers.filter((o) => o.price && o.url);
  const available = offers.filter((o) => o.inStock);
  const images = product.images.filter((i) => i.hosted).map((i) => i.url);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    ...(product.summary && { description: product.summary }),
    ...(images.length && { image: images }),
    ...(product.brand && { brand: { '@type': 'Brand', name: product.brand.name } }),
    ...(product.modelNumber && { mpn: product.modelNumber }),
    ...(product.eans?.[0] && { gtin: product.eans[0] }),
    url: absolute(path),
    ...(available.length && {
      offers: {
        '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: Math.min(...available.map((o) => o.price)), highPrice: Math.max(...available.map((o) => o.price)), offerCount: available.length,
        offers: available.map((o) => ({ '@type': 'Offer', price: o.price, priceCurrency: 'INR', availability: 'https://schema.org/InStock', url: o.url, seller: { '@type': 'Organization', name: o.merchantName } }))
      }
    })
  };
}

import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Catalogue, canonicalPath, isFiltered, queryOf } from '@/components/site/Catalogue';
import { api } from '@/lib/api';
import { meta } from '@/lib/seo';

export async function generateMetadata({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const brand = await api(`/brands/${encodeURIComponent(slug)}`, 300);
  if (!brand) return {};
  return meta({ title: brand.seo?.title || `${brand.name} prices on Amazon and Flipkart`, description: brand.seo?.description || brand.description || `Compare current Amazon and Flipkart prices for ${brand.name} products.`, path: canonicalPath(`/brand/${slug}`, query), noindex: brand.seo?.noindex || isFiltered(query) });
}
export default async function BrandPage({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [brand, data] = await Promise.all([api(`/brands/${encodeURIComponent(slug)}`, 300), api(`/products?${queryOf(query, { brand: slug })}`)]);
  if (!brand) notFound();
  const path = `/brand/${slug}`;
  delete data.filters.brand;
  return <div className="page"><Breadcrumbs trail={[{ label: 'Brands', href: '/brands' }, { label: brand.name, href: path }]} /><Catalogue data={data} path={path} params={query} title={brand.name} intro={brand.description || `${brand.name} products with the current price at each store.`} /></div>;
}

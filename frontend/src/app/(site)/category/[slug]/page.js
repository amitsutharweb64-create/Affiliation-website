import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Catalogue, canonicalPath, isFiltered, queryOf } from '@/components/site/Catalogue';
import { api } from '@/lib/api';
import { meta } from '@/lib/seo';

export async function generateMetadata({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await api(`/categories/${encodeURIComponent(slug)}`, 300);
  if (!category) return {};
  return meta({ title: category.seo?.title || `${category.name}: Amazon and Flipkart prices`, description: category.seo?.description || category.description, path: canonicalPath(`/category/${slug}`, query), noindex: category.seo?.noindex || isFiltered(query) });
}
export default async function CategoryPage({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [category, data] = await Promise.all([api(`/categories/${encodeURIComponent(slug)}`, 300), api(`/products?${queryOf(query, { category: slug })}`)]);
  if (!category) notFound();
  const path = `/category/${slug}`;
  return <div className="page"><Breadcrumbs trail={[{ label: category.name, href: path }]} /><Catalogue data={data} path={path} params={query} title={category.name} intro={category.description} /></div>;
}

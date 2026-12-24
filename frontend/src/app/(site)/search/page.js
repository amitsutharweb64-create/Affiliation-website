import { Catalogue, queryOf } from '@/components/site/Catalogue';
import { api } from '@/lib/api';
import { meta } from '@/lib/seo';

export async function generateMetadata({ searchParams }) {
  const { q } = await searchParams;
  return meta({ title: q ? `Results for "${String(q).slice(0, 60)}"` : 'Search', path: '/search', noindex: true });
}
export default async function SearchPage({ searchParams }) {
  const params = await searchParams;
  const data = await api(`/products?${queryOf(params)}`);
  return <div className="page pt-12"><Catalogue data={data} path="/search" params={params} title={params.q ? `Results for "${String(params.q).slice(0, 60)}"` : 'Search'} intro="Matches on brand, model and model number." emptyAction={{ href: '/products', label: 'See all products' }} /></div>;
}

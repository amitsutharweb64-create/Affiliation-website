import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Catalogue, canonicalPath, isFiltered, queryOf } from '@/components/site/Catalogue';
import { api } from '@/lib/api';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  return pageMeta('products', canonicalPath('/products', params), isFiltered(params) ? { noindex: true } : {});
}
export default async function ProductsPage({ searchParams }) {
  const params = await searchParams;
  const data = await api(`/products?${queryOf(params)}`);
  return <div className="page"><Breadcrumbs trail={[{ label: 'All products', href: '/products' }]} /><Catalogue data={data} path="/products" params={params} title="All products" intro="Every product we track, with the current price at each store." /></div>;
}

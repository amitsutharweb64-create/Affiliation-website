import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { CompareTable } from '@/components/site/CompareTable';
import { api } from '@/lib/api';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata({ searchParams }) {
  return pageMeta('compare', '/compare', (await searchParams).items ? { noindex: true } : {});
}
export default async function ComparePage({ searchParams }) {
  const { items } = await searchParams;
  const data = items ? await api(`/compare?slugs=${encodeURIComponent(String(items))}`) : { items: [] };
  return <div className="page"><Breadcrumbs trail={[{ label: 'Compare', href: '/compare' }]} /><h1 className="mb-8 text-4xl sm:text-5xl">Compare products</h1><CompareTable products={data.items} /></div>;
}

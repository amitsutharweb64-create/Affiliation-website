import Link from 'next/link';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { DealCard } from '@/components/site/DealCard';
import { Empty } from '@/components/site/Empty';
import { Reveal } from '@/components/site/Reveal';
import { api } from '@/lib/api';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata() {
  return pageMeta('deals', '/deals');
}
export default async function DealsPage({ searchParams }) {
  const { store } = await searchParams;
  const { items } = await api(`/deals${store ? `?store=${encodeURIComponent(String(store))}` : ''}`);
  return (
    <div className="page">
      <Breadcrumbs trail={[{ label: 'Deals', href: '/deals' }]} />
      <h1 className="text-4xl sm:text-5xl">Deals and offers</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">Offers the stores are running now. Ended offers are removed.</p>
      <nav aria-label="Filter by store" className="my-8 flex gap-2">{[['All', undefined], ['Amazon', 'amazon'], ['Flipkart', 'flipkart']].map(([label, value]) => <Link key={label} href={value ? `/deals?store=${value}` : '/deals'} scroll={false} aria-current={store === value ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-full px-5 font-semibold transition-colors ${store === value ? 'bg-leaf text-white' : 'bg-mist hover:bg-leaf-soft'}`}>{label}</Link>)}</nav>
      {items.length ? <Reveal key={store} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((d) => <DealCard key={d.id} deal={d} />)}</Reveal> : <Empty title="No deals running right now" action={{ href: '/products?sort=discount', label: 'See the biggest discounts' }}>New offers are added through the day.</Empty>}
    </div>
  );
}

import { ArticleCard } from '@/components/site/ArticleCard';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Empty } from '@/components/site/Empty';
import { Pagination } from '@/components/ui/Pagination';
import { api } from '@/lib/api';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata({ searchParams }) {
  const { page } = await searchParams;
  return pageMeta('blog', Number(page) > 1 ? `/blog?page=${Number(page)}` : '/blog');
}
export default async function BlogPage({ searchParams }) {
  const { page } = await searchParams;
  const data = await api(`/blogs?page=${Number(page) || 1}`, 120);
  return (
    <div className="page">
      <Breadcrumbs trail={[{ label: 'Guides', href: '/blog' }]} />
      <h1 className="text-4xl sm:text-5xl">Buying guides</h1>
      <p className="mb-12 mt-3 max-w-2xl text-lg text-muted">Plain advice for choosing a phone or laptop in India.</p>
      {data.items.length ? <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">{data.items.map((p) => <ArticleCard key={p._id} post={p} />)}</div> : <Empty title="No guides yet" action={{ href: '/products', label: 'Browse products' }}>The first guide will appear here.</Empty>}
      <Pagination page={data.page} pages={data.pages} hrefFor={(n) => (n > 1 ? `/blog?page=${n}` : '/blog')} />
    </div>
  );
}

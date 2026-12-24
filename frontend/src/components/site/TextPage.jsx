import { notFound } from 'next/navigation';
import { getPage } from '@/lib/api';
import { date } from '@/lib/format';
import { Markdown } from '../ui/Markdown';
import { Breadcrumbs } from './Breadcrumbs';

export async function TextPage({ slug }) {
  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <div className="page">
      <Breadcrumbs trail={[{ label: page.title, href: `/${slug}` }]} />
      <div className="mx-auto max-w-3xl py-6"><h1 className="mb-8 text-4xl sm:text-5xl">{page.title}</h1><Markdown>{page.body}</Markdown><p className="mt-12 text-base text-muted">Last updated {date(page.updatedAt)}</p></div>
    </div>
  );
}

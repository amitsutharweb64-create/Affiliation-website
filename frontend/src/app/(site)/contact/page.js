import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ContactForm } from '@/components/site/ContactForm';
import { Markdown } from '@/components/ui/Markdown';
import { getPage } from '@/lib/api';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata() {
  return pageMeta('contact', '/contact');
}
export default async function ContactPage() {
  const page = await getPage('contact');
  return <div className="page"><Breadcrumbs trail={[{ label: 'Contact us', href: '/contact' }]} /><div className="grid gap-12 py-6 lg:grid-cols-2 lg:gap-20"><div><h1 className="mb-5 text-4xl sm:text-5xl">{page?.title ?? 'Contact us'}</h1><div className="text-lg"><Markdown>{page?.body ?? ''}</Markdown></div></div><ContactForm /></div></div>;
}

import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { JsonLd } from '@/components/site/JsonLd';
import { ProductShelf } from '@/components/site/Shelves';
import { Markdown } from '@/components/ui/Markdown';
import { api } from '@/lib/api';
import { date } from '@/lib/format';
import { absolute, meta } from '@/lib/seo';
import { SITE } from '@/lib/site';

// Not cached, because an article can show product prices
const load = (slug) => api(`/blogs/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await load(slug);
  if (!post) return {};
  return meta({ title: post.seo?.title || post.title, description: post.seo?.description || post.excerpt, path: `/blog/${slug}`, image: post.cover?.url, noindex: post.seo?.noindex, type: 'article' });
}
export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const post = await load(slug);
  if (!post) notFound();
  return (
    <article className="page">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.excerpt, datePublished: post.publishedAt, dateModified: post.updatedAt, author: { '@type': post.author && post.author !== SITE.name ? 'Person' : 'Organization', name: post.author || SITE.name }, publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: absolute(`/blog/${slug}`), ...(post.cover && { image: post.cover.url }) }} />
      <Breadcrumbs trail={[{ label: 'Guides', href: '/blog' }, { label: post.title, href: `/blog/${slug}` }]} />
      <header className="mx-auto max-w-3xl py-6 sm:py-10">
        <h1 className="text-4xl sm:text-5xl">{post.title}</h1>
        <p className="mt-4 text-xl leading-snug text-muted">{post.excerpt}</p>
        <p className="mt-4 text-muted">{post.author ? `By ${post.author}, ` : ''}{date(post.publishedAt)}</p>
      </header>
      {post.cover && <div className="relative mx-auto mb-10 aspect-[2/1] max-w-5xl overflow-hidden rounded-lg"><Image src={post.cover.url} alt={post.cover.alt || ''} fill priority sizes="(min-width: 1024px) 64rem, 100vw" className="object-cover" /></div>}
      <div className="mx-auto max-w-3xl text-lg"><Markdown>{post.body}</Markdown></div>
      {post.products.length > 0 && <section className="mt-20"><ProductShelf title="Products in this guide" products={post.products} /></section>}
    </article>
  );
}

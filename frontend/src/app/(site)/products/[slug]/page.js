import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { CompareButton } from '@/components/site/CompareButton';
import { Gallery } from '@/components/site/Gallery';
import { JsonLd } from '@/components/site/JsonLd';
import { OfferTable, StickyBuy } from '@/components/site/OfferTable';
import { ProductShelf } from '@/components/site/Shelves';
import { Variants } from '@/components/site/Variants';
import { ViewTracker } from '@/components/site/ViewTracker';
import { Markdown } from '@/components/ui/Markdown';
import { api } from '@/lib/api';
import { tidyName } from '@/lib/format';
import { meta, productSchema } from '@/lib/seo';

const load = (slug) => api(`/products/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) return {};
  return meta({
    title: product.seo?.title || `${product.name} price`,
    description: product.seo?.description || product.summary || `Compare the current Amazon and Flipkart price of the ${product.name}.`,
    path: `/products/${slug}`, image: product.images.find((i) => i.hosted)?.url, noindex: product.seo?.noindex
  });
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) notFound();
  const path = `/products/${slug}`;
  return (
    <div className="page">
      <JsonLd data={productSchema(product, path)} />
      <ViewTracker product={product.id} />
      <Breadcrumbs trail={[...(product.category ? [{ label: product.category.name, href: `/category/${product.category.slug}` }] : []), { label: product.name, href: path }]} />
      <div className="mt-2 grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div className="lg:sticky lg:top-22 lg:self-start"><Gallery images={product.images} name={product.name} /></div>
        <div className="min-w-0">
          {product.brand && <Link href={`/brand/${product.brand.slug}`} className="inline-flex min-h-9 items-center font-semibold text-leaf hover:underline">{product.brand.name}</Link>}
          <h1 className="text-3xl sm:text-4xl">{tidyName(product.name)}</h1>
          {product.summary && <p className="mt-3 text-lg text-muted">{product.summary}</p>}
          <Variants product={product} />
          <div className="mt-7"><OfferTable product={product} /></div>
          <div className="mt-5"><CompareButton product={product} /></div>
          {product.highlights.length > 0 && <section className="mt-10"><h2 className="text-2xl">Highlights</h2><ul className="mt-3 list-disc space-y-1.5 ps-5 marker:text-leaf">{product.highlights.map((h) => <li key={h}>{h}</li>)}</ul></section>}
        </div>
      </div>
      {product.specs.length > 0 && (
        <section className="mt-16">
          <h2 className="text-3xl">Specifications</h2>
          <div className="mt-5 border-t border-line">
            {product.specs.map((g, i) => (
              <details key={g.group} open={i < 3} className="group/spec border-b border-line">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-xl font-semibold hover:text-leaf [&::-webkit-details-marker]:hidden">{g.group}<ChevronDown className="size-5 transition-transform group-open/spec:rotate-180" aria-hidden /></summary>
                <dl className="grid gap-x-12 pb-5 md:grid-cols-2">{g.items.map((s) => <div key={s.label} className="grid grid-cols-[minmax(7rem,2fr)_3fr] gap-4 py-2"><dt className="text-muted">{s.label}</dt><dd className="min-w-0 break-words">{s.value}</dd></div>)}</dl>
              </details>
            ))}
          </div>
        </section>
      )}
      {product.description && <section className="mt-16"><h2 className="mb-4 text-3xl">About this product</h2><Markdown>{product.description}</Markdown></section>}
      {product.related.length > 0 && <section className="mt-20"><ProductShelf title={`Other ${product.category.name.toLowerCase()} to consider`} products={product.related} /></section>}
      <StickyBuy product={product} />
    </div>
  );
}

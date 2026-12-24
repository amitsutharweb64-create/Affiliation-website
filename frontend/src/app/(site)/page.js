import Link from 'next/link';
import { ArticleCard } from '@/components/site/ArticleCard';
import { Banners } from '@/components/site/Banners';
import { DealShelf, ProductShelf } from '@/components/site/Shelves';
import { Hero } from '@/components/site/Hero';
import { JsonLd } from '@/components/site/JsonLd';
import { MatchStory } from '@/components/site/MatchStory';
import { PriceRows } from '@/components/site/PriceRows';
import { api, getNavigation, getPage } from '@/lib/api';
import { meta } from '@/lib/seo';
import { SITE } from '@/lib/site';

export async function generateMetadata() {
  const page = await getPage('home').catch(() => null);
  const title = page?.seo?.title || `${SITE.name}: compare Amazon and Flipkart prices`;
  return { ...meta({ title, description: page?.seo?.description, path: '/' }), title: { absolute: title } };
}

const more = (href, label) => <Link href={href} className="inline-flex min-h-11 items-center px-2 font-semibold text-leaf underline-offset-4 hover:underline">{label}</Link>;

export default async function HomePage() {
  const [data, categories] = await Promise.all([api('/home'), getNavigation()]);
  const shelves = data ?? {};
  const popular = shelves.trending?.length >= 4 ? ['Popular this week', shelves.trending] : shelves.featured?.length >= 4 ? ['Our picks', shelves.featured] : ['Newly added', shelves.newest ?? []];
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url, potentialAction: { '@type': 'SearchAction', target: `${SITE.url}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }} />
      <Hero product={shelves.difference?.[0]} categories={categories ?? []} />
      {shelves.banners?.length > 0 && <Banners banners={shelves.banners} />}
      {shelves.difference?.length > 1 && (
        <section className="page mt-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><h2 className="text-3xl sm:text-4xl">Where the two stores disagree most</h2>{more('/products?sort=difference&both=1', 'See all')}</div>
          <PriceRows products={shelves.difference.slice(1, 6)} />
        </section>
      )}
      {popular[1].length > 0 && <section className="page mt-20"><ProductShelf title={popular[0]} products={popular[1]} action={more('/products', 'All products')} /></section>}
      {shelves.deals?.length > 0 && <section className="mt-20 bg-marigold-soft py-16"><div className="page"><DealShelf deals={shelves.deals} action={more('/deals', 'All deals')} /></div></section>}
      {shelves.discount?.length >= 4 && <section className="page mt-20"><ProductShelf title="Furthest below MRP" products={shelves.discount} action={more('/products?sort=discount', 'See all')} /></section>}
      <MatchStory />
      {shelves.guides?.length > 0 && (
        <section className="page mt-20">
          <div className="mb-7 flex items-end justify-between gap-3"><h2 className="text-3xl sm:text-4xl">Before you buy</h2>{more('/blog', 'All guides')}</div>
          <div className="grid gap-8 md:grid-cols-3">{shelves.guides.map((g) => <ArticleCard key={g._id} post={g} />)}</div>
        </section>
      )}
    </>
  );
}

import { notFound } from 'next/navigation';
import { BrandCircles } from '@/components/site/BrandCircles';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Catalogue, canonicalPath, isFiltered, queryOf } from '@/components/site/Catalogue';
import { api, getNavigation } from '@/lib/api';
import { meta } from '@/lib/seo';

export async function generateMetadata({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await api(`/categories/${encodeURIComponent(slug)}`, 300);
  if (!category) return {};
  return meta({ title: category.seo?.title || `${category.name}: Amazon and Flipkart prices`, description: category.seo?.description || category.description, path: canonicalPath(`/category/${slug}`, query), noindex: category.seo?.noindex || isFiltered(query) });
}
export default async function CategoryPage({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [category, data, navigation, allBrands] = await Promise.all([
    api(`/categories/${encodeURIComponent(slug)}`, 300),
    api(`/products?${queryOf(query, { category: slug })}`),
    getNavigation().catch(() => null), // the brand row is an extra: the page must work without it
    api('/brands', 300).catch(() => null)
  ]);
  if (!category) notFound();
  const path = `/category/${slug}`;
  const details = new Map((allBrands?.items ?? []).map((b) => [b.slug, b]));
  const brands = (navigation?.find((c) => c.slug === slug)?.brands ?? []).map((b) => details.get(b.slug)).filter(Boolean);
  const selected = [].concat(query.brand ?? []).flatMap((v) => v.split(','));
  const hrefFor = (brand) => {
    const { brand: _brand, page: _page, ...rest } = query;
    const next = queryOf(rest, { brand });
    return next ? `${path}?${next}` : path;
  };
  return (
    <div className="page">
      <Breadcrumbs trail={[{ label: category.name, href: path }]} />
      <Catalogue data={data} path={path} params={query} title={category.name} intro={category.description}>
        <BrandCircles brands={brands} selected={selected} hrefFor={hrefFor} />
      </Catalogue>
    </div>
  );
}

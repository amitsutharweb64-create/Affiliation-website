import { plural } from '@/lib/format';
import { Pagination } from '../ui/Pagination';
import { Empty } from './Empty';
import { FilterProvider, FilterSidebar, Results, Toolbar } from './Filters';
import { ProductCard } from './ProductCard';
import { Reveal } from './Reveal';

export const queryOf = (params, fixed = {}) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...fixed })) if (value) query.set(key, [].concat(value).join(','));
  return query.toString();
};
/** Filtered lists point search engines at the unfiltered page, so the same products are not indexed many times. */
export const isFiltered = (params) => Object.keys(params).some((k) => k !== 'page');
export const canonicalPath = (path, params) => (Number(params.page) > 1 && !isFiltered(params) ? `${path}?page=${params.page}` : path);

export function Catalogue({ data, path, params, title, intro, emptyAction, children }) {
  const hrefFor = (page) => {
    const query = queryOf(params, { page: page > 1 ? page : '' });
    return query ? `${path}?${query}` : path;
  };
  const filtered = Object.keys(params).some((k) => !['page', 'q', 'sort'].includes(k));
  return (
    <>
      <div className="pb-8">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">{intro}</p>
        <p className="mt-2 font-semibold" role="status">{plural(data.total, 'product')}</p>
      </div>
      {children}
      <FilterProvider>
        <div className="grid gap-10 lg:grid-cols-[16rem_1fr]">
          <FilterSidebar data={data} />
          <div className="min-w-0">
            <Toolbar data={data} />
            <Results>
              {data.items.length ? (
                <Reveal key={hrefFor(data.page)} className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">{data.items.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}</Reveal>
              ) : filtered ? (
                <Empty title="No product fits these filters">Remove one or two filters to see more.</Empty>
              ) : (
                <Empty title={params.q ? `No match for "${params.q}"` : 'No products here yet'} action={emptyAction}>{params.q ? 'Check the spelling, or search with only the brand and model.' : 'Products appear here as soon as their prices have been checked.'}</Empty>
              )}
              <Pagination page={data.page} pages={data.pages} hrefFor={hrefFor} />
            </Results>
          </div>
        </div>
      </FilterProvider>
    </>
  );
}

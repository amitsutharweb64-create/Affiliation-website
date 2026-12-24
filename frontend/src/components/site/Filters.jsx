'use client';
import { createContext, useContext, useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { price } from '@/lib/format';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';

const SORTS = [['popular', 'Popular'], ['price-low', 'Lowest price'], ['price-high', 'Highest price'], ['difference', 'Biggest price difference'], ['discount', 'Biggest discount'], ['newest', 'Newest']];
const Context = createContext(null);

/** The address bar holds every choice, so a filtered list can be shared and the Back button works. */
export function FilterProvider({ children }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const update = (change) => {
    const next = new URLSearchParams(params);
    change(next);
    next.delete('page');
    start(() => router.push(next.size ? `${path}?${next}` : path, { scroll: false }));
  };
  const values = (key) => (params.get(key) ?? '').split(',').filter(Boolean);
  const set = (key, value) => update((n) => (value ? n.set(key, value) : n.delete(key)));
  const toggle = (key, value) => set(key, (values(key).includes(value) ? values(key).filter((v) => v !== value) : [...values(key), value]).join(','));
  return <Context.Provider value={{ params, pending, update, values, set, toggle }}>{children}</Context.Provider>;
}
const useFilters = () => useContext(Context);

export const Results = ({ children }) => <div aria-busy={useFilters().pending} className={`transition-opacity duration-200 ${useFilters().pending ? 'opacity-45' : ''}`}>{children}</div>;

function Section({ title, children, count = 0 }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-b border-line">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-13 w-full items-center gap-2 text-start text-lg font-semibold">{title}{count > 0 && <span className="figure grid size-5.5 place-items-center rounded-full bg-leaf text-sm leading-none text-white">{count}</span>}<ChevronDown className={`ms-auto size-5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden /></button>
      <AnimatePresence initial={false}>
        {open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden"><div className="pb-4 ps-1 pt-1">{children}</div></motion.div>}
      </AnimatePresence>
    </div>
  );
}
const Check = ({ checked, onChange, children, count }) => (
  <label className="flex min-h-10 cursor-pointer items-center gap-3 hover:text-leaf"><input type="checkbox" checked={checked} onChange={onChange} className="size-5 shrink-0 accent-leaf" /><span className="min-w-0 flex-1 truncate">{children}</span>{count !== undefined && <span className="text-base text-muted">{count}</span>}</label>
);

function Options({ name, options }) {
  const { values, toggle } = useFilters();
  const [all, setAll] = useState(false);
  const chosen = values(name);
  const shown = all ? options : options.filter((o, i) => i < 7 || chosen.includes(o.value));
  return (
    <>
      {shown.map((o) => <Check key={o.value} checked={chosen.includes(o.value)} onChange={() => toggle(name, o.value)} count={o.count}>{o.label}</Check>)}
      {options.length > 7 && <button type="button" onClick={() => setAll(!all)} className="min-h-10 font-semibold text-leaf hover:underline">{all ? 'Show fewer' : `Show all ${options.length}`}</button>}
    </>
  );
}

function PriceFilter({ range }) {
  const { params, update } = useFilters();
  const [low, setLow] = useState(params.get('minPrice') ?? '');
  const [high, setHigh] = useState(params.get('maxPrice') ?? '');
  useEffect(() => { setLow(params.get('minPrice') ?? ''); setHigh(params.get('maxPrice') ?? ''); }, [params]);
  const digits = (setter) => (e) => setter(e.target.value.replace(/\D/g, '').slice(0, 8));
  const save = (e) => {
    e.preventDefault();
    const [a, b] = low && high && Number(low) > Number(high) ? [high, low] : [low, high];
    update((n) => { a ? n.set('minPrice', a) : n.delete('minPrice'); b ? n.set('maxPrice', b) : n.delete('maxPrice'); });
  };
  return (
    <form onSubmit={save} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
      <input className="field" inputMode="numeric" aria-label="Lowest price in rupees" placeholder="From" value={low} onChange={digits(setLow)} />
            <input className="field" inputMode="numeric" aria-label="Highest price in rupees" placeholder="To" value={high} onChange={digits(setHigh)} />
      <Button type="submit" variant="outline" className="px-3">Set</Button>
      {range && <p className="col-span-3 text-sm text-muted">Prices run from {price(range.min)} to {price(range.max)}</p>}
    </form>
  );
}

function Panel({ data }) {
  const { params, set, values, toggle } = useFilters();
  return (
    <div>
      <Section title="Price" count={Number(params.has('minPrice') || params.has('maxPrice'))}><PriceFilter range={data.priceRange} /></Section>
      <Section title="Availability" count={['both', 'stock'].filter((k) => params.has(k)).length}>
        <Check checked={params.get('both') === '1'} onChange={() => set('both', params.get('both') ? '' : '1')}>Sold by both stores</Check>
        <Check checked={params.get('stock') === '1'} onChange={() => set('stock', params.get('stock') ? '' : '1')}>In stock</Check>
      </Section>
      <Section title="Store" count={values('store').length}>{[['amazon', 'Amazon'], ['flipkart', 'Flipkart']].map(([v, l]) => <Check key={v} checked={values('store').includes(v)} onChange={() => toggle('store', v)}>{l}</Check>)}</Section>
      {Object.entries(data.filters).map(([key, { label, options }]) => options.length > 0 && <Section key={key} title={label} count={values(key).length}><Options name={key} options={options} /></Section>)}
    </div>
  );
}

export const FilterSidebar = ({ data }) => <aside aria-label="Filters" className="hidden lg:block"><div className="no-bar sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pe-2"><Panel data={data} /></div></aside>;

export function Toolbar({ data }) {
  const { params, set, toggle, update } = useFilters();
  const [open, setOpen] = useState(false);
  const chips = [
    ...Object.entries(data.filters).flatMap(([key, { options }]) => (params.get(key) ?? '').split(',').filter(Boolean).map((v) => [options.find((o) => o.value === v)?.label ?? v, () => toggle(key, v)])),
    ...(params.get('store') ?? '').split(',').filter(Boolean).map((v) => [v === 'amazon' ? 'Amazon' : 'Flipkart', () => toggle('store', v)]),
    ...(params.has('minPrice') || params.has('maxPrice') ? [[`${params.has('minPrice') ? price(params.get('minPrice')) : 'Any price'} to ${params.has('maxPrice') ? price(params.get('maxPrice')) : 'any price'}`, () => update((n) => { n.delete('minPrice'); n.delete('maxPrice'); })]] : []),
    ...(params.has('both') ? [['Sold by both stores', () => set('both', '')]] : []),
    ...(params.has('stock') ? [['In stock', () => set('stock', '')]] : [])
  ];
  const clear = () => update((n) => [...n.keys()].filter((k) => !['q', 'sort'].includes(k)).forEach((k) => n.delete(k)));
  return (
    <div className="mb-7">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => setOpen(true)} className="lg:hidden"><SlidersHorizontal className="size-4" aria-hidden />Filters{chips.length > 0 && ` (${chips.length})`}</Button>
        <label className="ms-auto flex items-center gap-2"><span className="text-muted max-sm:sr-only">Sort by</span><select className="field w-auto max-w-44 pe-8 sm:max-w-none" value={params.get('sort') ?? 'popular'} onChange={(e) => set('sort', e.target.value === 'popular' ? '' : e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <motion.ul layout className="mt-3 flex flex-wrap gap-2 empty:hidden">
        <AnimatePresence mode="popLayout">
          {chips.map(([label, remove]) => <motion.li key={label} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: 0.18 }}><button type="button" onClick={remove} aria-label={`Remove ${label}`} className="flex min-h-10 items-center gap-2 rounded-full bg-leaf-soft px-4 font-medium hover:bg-line">{label}<X className="size-4" aria-hidden /></button></motion.li>)}
          {chips.length > 1 && <motion.li key="clear" layout><button type="button" onClick={clear} className="min-h-10 px-2 font-semibold text-leaf hover:underline">Clear all</button></motion.li>}
        </AnimatePresence>
      </motion.ul>
      <Dialog open={open} onClose={() => setOpen(false)} title="Filters" side="start"><Panel data={data} /><Button onClick={() => setOpen(false)} className="sticky bottom-0 mt-5 w-full">Show {data.total} products</Button></Dialog>
    </div>
  );
}

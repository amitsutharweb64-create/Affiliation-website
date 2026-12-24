'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { LoaderCircle, Search } from 'lucide-react';
import { price } from '@/lib/format';
import { request } from '@/lib/request';
import { ProductImage } from './ProductImage';

const none = { products: [], brands: [], categories: [] };

/** Suggestions follow the standard combobox pattern: arrow keys move, Enter opens, Escape closes. */
export function SearchBox({ size = 'header', onPick, onDone, placeholder = 'Search phones and laptops', category }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(none);
  const [state, setState] = useState('idle');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef(null);
  const router = useRouter();
  const listId = useId();
  const big = size === 'hero';

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(none);
      setState('idle');
      return undefined;
    }
    const stop = new AbortController();
    setState('loading');
    const timer = setTimeout(async () => {
      try {
        setResults(await request(`/search/suggest?q=${encodeURIComponent(q)}`, { signal: stop.signal }));
        setState('ready');
        setActive(-1);
      } catch (error) {
        if (error.name !== 'AbortError') setState('error');
      }
    }, 180);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [query]);

  useEffect(() => {
    const away = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);

  const products = category ? results.products.filter((p) => p.category?.slug === category) : results.products;
  const options = [
    ...(onPick ? [] : results.categories.map((c) => ({ key: `c${c.slug}`, href: `/category/${c.slug}`, label: c.name, hint: 'Category' }))),
    ...(onPick ? [] : results.brands.map((b) => ({ key: `b${b.slug}`, href: `/brand/${b.slug}`, label: b.name, hint: 'Brand' }))),
    ...products.map((p) => ({ key: p.id, href: `/products/${p.slug}`, label: p.name, product: p }))
  ];
  const finish = () => { setOpen(false); setQuery(''); onDone?.(); };
  const go = (option) => {
    if (onPick) onPick(option.product);
    else router.push(option.href);
    finish();
  };
  const submit = (e) => {
    e.preventDefault();
    if (options[active]) return go(options[active]);
    if (onPick) return options[0] && go(options[0]);
    if (query.trim()) { router.push(`/search?q=${encodeURIComponent(query.trim())}`); finish(); }
    return undefined;
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !options.length) return;
    e.preventDefault();
    setOpen(true);
    setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % options.length : (i <= 0 ? options.length : i) - 1));
  };
  const showing = open && query.trim().length >= 2 && state !== 'idle';

  return (
    <form ref={root} role="search" onSubmit={submit} className="relative w-full text-ink">
      <div className={`flex items-center rounded-md border bg-white transition-[border-color,box-shadow] duration-200 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-marigold)_55%,transparent)] ${big ? 'border-white' : 'border-line focus-within:border-leaf'}`}>
        <Search className={`ms-3.5 shrink-0 text-leaf ${big ? 'size-6' : 'size-5'}`} aria-hidden />
        <input type="search" name="q" value={query} onChange={(e) => { setQuery(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} placeholder={placeholder} autoComplete="off" enterKeyHint="search"
          role="combobox" aria-label={placeholder} aria-expanded={showing} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          className={`min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden ${big ? 'h-15 text-lg' : 'h-11 text-base'}`} />
        {state === 'loading' && <LoaderCircle className="me-3 size-5 animate-spin text-leaf" aria-hidden />}
        {big && <button type="submit" className="me-1.5 min-h-12 rounded-sm bg-marigold px-5 font-semibold transition-[transform,background-color] hover:bg-[color-mix(in_oklab,var(--color-marigold)_86%,var(--color-ink))] active:scale-[0.97] max-sm:hidden">Search</button>}
      </div>
      <AnimatePresence>
        {showing && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }} className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(28rem,65dvh)] overflow-y-auto rounded-md border border-line bg-white p-1.5 shadow-lift">
            <ul id={listId} role="listbox" aria-label="Suggestions">
              {options.map((option, i) => (
                <li key={option.key} id={`${listId}-${i}`} role="option" aria-selected={i === active} onPointerMove={() => i !== active && setActive(i)} onClick={() => go(option)} className={`flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2 ${i === active ? 'bg-leaf-soft' : ''}`}>
                  {option.product && <span className="size-11 shrink-0"><ProductImage image={option.product.image} name="" sizes="44px" /></span>}
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 leading-snug">{option.label}</span></span>
                  <span className="shrink-0 text-sm text-muted">{option.hint ?? (option.product.pricing.min ? <b className="figure text-base text-ink">{price(option.product.pricing.min)}</b> : '')}</span>
                </li>
              ))}
            </ul>
            {!options.length && <p className="px-3 py-3 text-muted" role="status">{state === 'loading' ? 'Searching…' : state === 'error' ? 'Search is not responding. Try again in a minute.' : `No match for "${query.trim()}". Try a brand or a model name.`}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}

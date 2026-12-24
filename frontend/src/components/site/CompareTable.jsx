'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { MAX, removeFromCompare, toggleCompare, useCompare } from '@/lib/compare';
import { dateTime, price, tidyName } from '@/lib/format';
import { useToast } from '../ui/Toast';
import { BuyLink } from './BuyLink';
import { ProductImage } from './ProductImage';
import { SearchBox } from './SearchBox';
import { useFresh } from './useFresh';

function Price({ product, merchant, best }) {
  const offer = useFresh(product.offers).find((o) => o.merchant === merchant);
  if (!offer) return <span className="text-muted">Not listed</span>;
  return (
    <div>
      {offer.price ? <p><span className={`figure text-2xl ${best ? 'text-leaf' : ''}`}>{price(offer.price)}</span>{best && <span className="ms-2 rounded-sm bg-marigold px-1.5 py-0.5 text-sm font-semibold">Lowest</span>}<span className="block text-sm text-muted">{offer.inStock ? 'Checked' : 'Out of stock,'} {dateTime(offer.fetchedAt)}</span></p> : <p className="text-muted">Price not available</p>}
      <BuyLink offer={offer} product={product.id} placement="compare" variant="outline" className="mt-2 w-full" />
    </div>
  );
}

export function CompareTable({ products }) {
  const saved = useCompare();
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [different, setDifferent] = useState(false);
  const slugs = products.map((p) => p.slug);
  const show = (list) => start(() => router.replace(list.length ? `/compare?items=${list.join(',')}` : '/compare', { scroll: false }));

  // Opened from the menu without a list: use the products saved in this browser.
  useEffect(() => {
    if (!products.length && saved.length && !new URLSearchParams(location.search).get('items')) router.replace(`/compare?items=${saved.map((i) => i.slug).join(',')}`);
  }, [products.length, saved, router]);

  const add = (product) => {
    if (slugs.includes(product.slug)) return toast('This product is already in the table', 'error');
    if (products.length && product.category?.slug !== products[0].category?.slug) return toast(`Choose another product from ${products[0].category.name}`, 'error');
    if (!saved.some((i) => i.slug === product.slug)) toggleCompare(product);
    return show([...slugs, product.slug]);
  };
  const remove = (slug) => { removeFromCompare(slug); show(slugs.filter((s) => s !== slug)); };

  const rows = [];
  const seen = new Set();
  for (const p of products) for (const g of p.specs) for (const i of g.items) {
    const key = i.label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const values = products.map((q) => q.specs.flatMap((s) => s.items).find((s) => s.label.toLowerCase() === key)?.value);
    rows.push({ group: g.group, label: i.label, values, same: products.length > 1 && values.every((v) => v?.toLowerCase() === values[0]?.toLowerCase()) });
  }
  const shown = different ? rows.filter((r) => !r.same) : rows;
  const groups = [...new Set(shown.map((r) => r.group))];
  const lowest = Math.min(...products.flatMap((p) => p.offers.filter((o) => o.price && o.inStock).map((o) => o.price)));
  const picker = products.length < MAX && <div className="max-w-md"><SearchBox onPick={add} category={products[0]?.category?.slug} placeholder={products.length ? `Add another from ${products[0].category.name.toLowerCase()}` : 'Search for the first product'} /></div>;

  if (!products.length) return <div className="rounded-lg bg-mist p-6 sm:p-10"><h2 className="mb-2 text-2xl">Choose what to compare</h2><p className="mb-6 max-w-lg text-muted">Search below, or press Compare on any product. You can put up to {MAX} products side by side.</p>{picker}</div>;

  const head = 'sticky start-0 z-10 w-36 min-w-36 bg-white py-3 pe-4 text-start align-top font-medium text-muted sm:w-48 sm:min-w-48';
  return (
    <div aria-busy={pending} className={`transition-opacity ${pending ? 'opacity-50' : ''}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">{picker || <span />}{rows.length > 0 && products.length > 1 && <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium"><input type="checkbox" checked={different} onChange={(e) => setDifferent(e.target.checked)} className="size-5 accent-leaf" />Show only differences</label>}</div>
      <div className="overflow-x-auto pb-4" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="border-collapse">
          <thead>
            <tr>
              <td className={head} />
              <AnimatePresence initial={false}>
                {products.map((p) => (
                  <motion.th key={p.slug} scope="col" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-72 min-w-56 px-3 pb-5 text-start align-top">
                    <div className="relative mb-3 aspect-square max-h-52 overflow-hidden rounded-lg border border-line bg-white p-4"><ProductImage image={p.image} name={p.name} sizes="14rem" /><button type="button" onClick={() => remove(p.slug)} aria-label={`Remove ${p.name}`} className="absolute end-1.5 top-1.5 grid size-10 place-items-center rounded-full bg-mist hover:bg-danger hover:text-white"><X className="size-4" /></button></div>
                    <Link href={`/products/${p.slug}`} className="line-clamp-3 text-lg font-semibold leading-snug hover:text-leaf">{tidyName(p.name)}</Link>
                  </motion.th>
                ))}
              </AnimatePresence>
            </tr>
          </thead>
          <tbody>
            {[['amazon', 'Amazon price'], ['flipkart', 'Flipkart price']].map(([m, name]) => <tr key={m} className="border-t border-line"><th scope="row" className={head}>{name}</th>{products.map((p) => <td key={p.slug} className="px-3 py-3 align-top"><Price product={p} merchant={m} best={p.offers.some((o) => o.merchant === m && o.inStock && o.price === lowest)} /></td>)}</tr>)}
          </tbody>
          {groups.map((group) => (
            <tbody key={group}>
              <tr><th scope="colgroup" colSpan={products.length + 1} className="pt-9 text-start"><span className="sticky start-0 text-xl">{group}</span></th></tr>
              <AnimatePresence initial={false}>
                {shown.filter((r) => r.group === group).map((r) => <motion.tr key={r.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="border-b border-line"><th scope="row" className={head}>{r.label}</th>{r.values.map((v, i) => <td key={slugs[i]} className={`px-3 py-3 align-top ${!r.same && products.length > 1 ? 'font-medium' : ''}`}>{v ?? <span className="text-muted">Not given</span>}</td>)}</motion.tr>)}
              </AnimatePresence>
            </tbody>
          ))}
        </table>
      </div>
      {!rows.length && <p className="mt-6 text-muted">The stores have not given specifications for these products.</p>}
      {different && !shown.length && rows.length > 0 && <p className="mt-6 text-muted">Every listed specification is the same.</p>}
    </div>
  );
}

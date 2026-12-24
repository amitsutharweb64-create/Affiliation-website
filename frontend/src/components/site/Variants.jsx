import Link from 'next/link';
import { price } from '@/lib/format';

const label = (v) => [v.ram && `${v.ram} RAM`, v.storage].filter(Boolean).join(', ') || 'Standard';
const title = (t) => t?.replace(/\b\w/g, (c) => c.toUpperCase());

/** Moves between versions of the same model: memory first, then colour. */
export function Variants({ product }) {
  const current = product.variants.find((v) => v.slug === product.slug);
  if (!current || product.variants.length < 2) return null;
  const memories = [...new Map(product.variants.map((v) => [label(v), null])).keys()].map((name) => {
    const group = product.variants.filter((v) => label(v) === name);
    return group.find((v) => v.color === current.color) ?? group[0];
  }).sort((a, b) => label(a).localeCompare(label(b), 'en', { numeric: true }));
  const colors = product.variants.filter((v) => label(v) === label(current) && v.color);
  const chip = (on) => `inline-flex min-h-11 flex-col justify-center rounded-md border-2 px-3.5 py-1.5 leading-tight transition-colors ${on ? 'border-leaf bg-leaf-soft' : 'border-line hover:border-leaf/60'}`;
  return (
    <div className="mt-6 space-y-5">
      {memories.length > 1 && <div><p className="mb-2 font-semibold">Memory</p><ul className="flex flex-wrap gap-2">{memories.map((v) => <li key={v.slug}><Link href={`/products/${v.slug}`} aria-current={label(v) === label(current) ? 'true' : undefined} className={chip(label(v) === label(current))}><span>{label(v)}</span>{v.price && <span className="text-sm text-muted">{price(v.price)}</span>}</Link></li>)}</ul></div>}
      {colors.length > 1 && <div><p className="mb-2 font-semibold">Colour</p><ul className="flex flex-wrap gap-2">{colors.map((v) => <li key={v.slug}><Link href={`/products/${v.slug}`} aria-current={v.slug === current.slug ? 'true' : undefined} className={chip(v.slug === current.slug)}>{title(v.color)}</Link></li>)}</ul></div>}
    </div>
  );
}

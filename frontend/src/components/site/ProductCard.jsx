'use client';
import Link from 'next/link';
import { dateTime, price, tidyName } from '@/lib/format';
import { Balance } from './Balance';
import { CompareButton } from './CompareButton';
import { ProductImage } from './ProductImage';
import { useFresh } from './useFresh';

/** Amazon is always on the left, so a visitor learns which side is which. */
export const sides = (offers) => ['amazon', 'flipkart'].map((m) => {
  const offer = offers.find((o) => o.merchant === m);
  return { name: m === 'amazon' ? 'Amazon' : 'Flipkart', price: offer?.inStock ? offer.price : undefined, note: !offer ? 'Not listed' : offer.price ? 'Out of stock' : 'Check store' };
});
export const checkedAt = (offers) => {
  const times = offers.map((o) => o.price && o.fetchedAt).filter(Boolean).sort();
  return times[0] && dateTime(times[0]);
};

export function ProductCard({ product, priority }) {
  const offers = useFresh(product.offers);
  const [left, right] = sides(offers);
  const both = left.price && right.price;
  const checked = checkedAt(offers);
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-lg border border-line bg-white p-5 transition-[border-color,box-shadow,transform] duration-300 ease-settle group-hover:-translate-y-1 group-hover:border-leaf/50 group-hover:shadow-lift">
        <ProductImage image={product.image} name={product.name} priority={priority} className="transition-transform duration-500 ease-settle group-hover:scale-[1.06]" />
      </div>
      {/* Outside the image box: its hover movement would trap this button under the card's link */}
      <div className="absolute end-1.5 top-1.5 z-10 transition-opacity duration-200 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:has-[[aria-pressed=true]]:opacity-100"><CompareButton product={product} compact /></div>
      <h3 className="mt-3 line-clamp-3 min-h-[2.7em] text-[1.0625rem] sm:line-clamp-2 leading-[1.35]">
        <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:rounded-lg group-hover:text-leaf">{tidyName(product.name)}</Link>
      </h3>
      <div className="mt-auto pt-1"><Balance left={left} right={right} /></div>
      <p className="mt-1 min-h-[1.5em] text-base font-semibold text-leaf">{both && left.price !== right.price ? `${price(Math.abs(left.price - right.price))} less on ${left.price < right.price ? 'Amazon' : 'Flipkart'}` : both ? 'Same price on both' : ''}</p>
      <p className="min-h-[1.5em] text-sm text-muted">{checked ? `Checked ${checked}` : 'No current price'}</p>
    </article>
  );
}

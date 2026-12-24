'use client';
import Link from 'next/link';
import { price, tidyName } from '@/lib/format';
import { Balance } from './Balance';
import { ProductImage } from './ProductImage';
import { Reveal } from './Reveal';
import { checkedAt, sides } from './ProductCard';
import { useFresh } from './useFresh';

function Row({ product }) {
  const offers = useFresh(product.offers);
  const [left, right] = sides(offers);
  if (!left.price || !right.price) return null;
  return (
    <li className="group relative grid grid-cols-[4.5rem_1fr] items-center gap-x-5 gap-y-3 border-b border-line py-5 transition-colors hover:bg-mist sm:grid-cols-[5.5rem_1.2fr_1.4fr] sm:px-4 lg:grid-cols-[5.5rem_1.2fr_1.4fr_11rem]">
      <span className="size-18 sm:size-22"><ProductImage image={product.image} name="" sizes="88px" /></span>
      <h3 className="text-lg leading-snug"><Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 group-hover:text-leaf">{tidyName(product.name)}</Link></h3>
      <div className="max-sm:col-span-2"><Balance left={left} right={right} /></div>
      <p className="max-lg:col-span-full lg:text-end"><b className="figure text-2xl text-leaf">{price(Math.abs(left.price - right.price))}</b> <span className="lg:block">less on {left.price < right.price ? 'Amazon' : 'Flipkart'}</span><span className="block text-sm text-muted">Checked {checkedAt(offers)}</span></p>
    </li>
  );
}
export const PriceRows = ({ products }) => <Reveal as="ul" className="border-t border-line">{products.map((p) => <Row key={p.id} product={p} />)}</Reveal>;

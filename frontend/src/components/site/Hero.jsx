'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { price, tidyName } from '@/lib/format';
import { CategoryIcon } from '../ui/Icon';
import { Balance } from './Balance';
import { BuyLink } from './BuyLink';
import { ProductImage } from './ProductImage';
import { SearchBox } from './SearchBox';
import { checkedAt, sides } from './ProductCard';
import { useFresh } from './useFresh';

export function Hero({ product, categories }) {
  const offers = useFresh(product?.offers ?? []);
  const [left, right] = sides(offers);
  const ready = product && left.price && right.price;
  const checked = checkedAt(offers);
  return (
    <section className="bg-leaf-deep text-white">
      <div className="page grid items-center gap-12 py-12 lg:grid-cols-[1.08fr_1fr] lg:gap-20 lg:py-20">
        <div className="relative z-10">
          <h1 className="max-w-[17ch] text-[clamp(2.7rem,6.2vw,5rem)] font-bold leading-[0.98] [font-stretch:104%]">See which store costs less</h1>
          <p className="mt-6 max-w-lg text-xl leading-snug text-white/85">We put the Amazon and Flipkart price for the same phone or laptop side by side. You buy from the store you prefer.</p>
          <div className="mt-8 max-w-xl"><SearchBox size="hero" /></div>
          {categories.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
              {categories.slice(0, 5).map((c) => <li key={c.slug}><Link href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center gap-2 font-medium underline decoration-white/35 decoration-2 underline-offset-[6px] transition-colors hover:decoration-marigold"><CategoryIcon name={c.icon} className="size-5 text-marigold" />{c.name}</Link></li>)}
            </ul>
          )}
        </div>

        <div className="mx-auto w-full max-w-lg">
          {ready ? (
            <>
              <Link href={`/products/${product.slug}`} className="group block">
                <motion.div initial={{ scale: 0.94 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 14 }} className="mx-auto aspect-[4/3] w-[72%] overflow-hidden rounded-lg bg-white p-5">
                  <ProductImage image={product.image} name={product.name} priority sizes="22rem" className="transition-transform duration-500 ease-settle group-hover:scale-105" />
                </motion.div>
                <p className="mx-auto mt-4 line-clamp-2 max-w-sm text-center text-lg font-medium leading-snug underline-offset-4 group-hover:underline">{tidyName(product.name)}</p>
              </Link>
              <div className="mt-2"><Balance left={left} right={right} size="hero" animate /></div>
              <div className="mt-2 grid grid-cols-2 gap-4">
                {['amazon', 'flipkart'].map((m) => <BuyLink key={m} offer={offers.find((o) => o.merchant === m)} product={product.id} placement="hero" className="w-full max-sm:gap-1 max-sm:px-2 max-sm:text-base" />)}
              </div>
              <p className="mt-4 text-center text-white/85">{left.price === right.price ? 'Both stores have the same price.' : <><b className="figure text-white">{price(Math.abs(left.price - right.price))}</b> less on {left.price < right.price ? 'Amazon' : 'Flipkart'}.</>} Checked {checked}.</p>
            </>
          ) : (
            <div className="py-8">
              <Balance left={{ name: 'Amazon', note: 'Its price' }} right={{ name: 'Flipkart', note: 'Its price' }} size="hero" animate />
              <p className="mt-8 text-center text-lg text-white/85">The beam tips towards the lower price. Search for a product to see it move.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

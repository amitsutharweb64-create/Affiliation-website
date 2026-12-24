'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { dateTime, price } from '@/lib/format';
import { Balance } from './Balance';
import { BuyLink } from './BuyLink';
import { sides } from './ProductCard';
import { useFresh } from './useFresh';

export function OfferTable({ product }) {
  const offers = useFresh(product.offers);
  const [left, right] = sides(offers);
  const cheapest = offers.find((o) => o.price && o.inStock);
  const tie = left.price && left.price === right.price;
  if (!offers.length) return <p className="rounded-lg bg-mist p-5">Neither store lists this product at the moment. Prices appear here again when it returns.</p>;
  return (
    <section aria-labelledby="prices">
      <h2 id="prices" className="sr-only">Prices</h2>
      {left.price && right.price && <div className="mb-6 rounded-lg bg-mist px-5 pb-3 pt-5 sm:px-8"><Balance left={left} right={right} animate /><p className="mt-1 text-center text-lg font-semibold text-leaf">{tie ? 'The same price on both stores' : `${price(Math.abs(left.price - right.price))} less on ${cheapest.merchantName}`}</p></div>}
      <ul className="divide-y divide-line rounded-lg border border-line">
        {offers.map((offer) => (
          <motion.li key={offer.merchant} layout transition={{ type: 'spring', stiffness: 300, damping: 32 }} className="p-4 sm:p-5">
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-3 sm:grid-cols-[1fr_auto_auto]">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-xl font-semibold leading-tight">{offer.merchantName}{offer === cheapest && left.price && right.price && !tie && <span className="rounded-sm bg-marigold px-2 py-0.5 text-sm">Lowest price</span>}</p>
                <p className="mt-0.5 text-base text-muted">{offer.inStock ? (offer.seller ? `In stock, sold by ${offer.seller}` : 'In stock') : offer.price ? 'Out of stock' : 'Current price not available here'}</p>
              </div>
              {offer.price && <p className="text-end leading-tight"><span className={`figure text-[1.7rem] ${offer.inStock ? '' : 'text-muted'}`}>{price(offer.price)}</span>{offer.mrp > offer.price && <span className="block text-base text-muted">MRP <s>{price(offer.mrp)}</s></span>}</p>}
              <BuyLink offer={offer} product={product.id} placement="product" variant={offer === cheapest || tie || !cheapest ? 'accent' : 'outline'} className="max-sm:col-span-2" />
            </div>
            {offer.offers.length > 0 && (
              <details className="group/offers mt-3">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 font-semibold text-leaf [&::-webkit-details-marker]:hidden">{offer.offers.length} {offer.offers.length === 1 ? 'offer' : 'offers'} from the store<ChevronDown className="size-4 transition-transform group-open/offers:rotate-180" aria-hidden /></summary>
                <ul className="list-disc space-y-1 ps-5 text-base">{offer.offers.map((o) => <li key={o}>{o}</li>)}</ul>
              </details>
            )}
            {offer.price && <p className="mt-2 text-sm text-muted">Price checked {dateTime(offer.fetchedAt)}</p>}
          </motion.li>
        ))}
      </ul>
      <p className="mt-3 text-sm leading-normal text-muted">Prices and availability are accurate as of the time shown and can change. The price on the store when you buy applies. We may earn a commission. <Link href="/affiliate-disclosure" className="underline underline-offset-2 hover:text-leaf">How we earn</Link></p>
    </section>
  );
}

/** On phones, the cheapest store stays within reach while reading. */
export function StickyBuy({ product }) {
  const offer = useFresh(product.offers).find((o) => o.price && o.inStock);
  if (!offer) return null;
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-line bg-white px-4 py-2.5 sm:hidden">
      <p className="leading-tight"><span className="figure text-xl">{price(offer.price)}</span><span className="block text-sm text-muted">{dateTime(offer.fetchedAt)}</span></p>
      <BuyLink offer={offer} product={product.id} placement="sticky" />
    </div>
  );
}

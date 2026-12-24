'use client';
import { ExternalLink } from 'lucide-react';
import { track } from '@/lib/request';

/**
 * Links straight to the store. The click is counted separately, because Amazon does not
 * allow links to be hidden behind a redirect, and stores need to see where a visitor came from.
 */
export function BuyLink({ offer, product, deal, placement, children, className = '', variant = 'accent' }) {
  if (!offer?.url) return null;
  const look = variant === 'accent' ? 'bg-marigold text-ink hover:bg-[color-mix(in_oklab,var(--color-marigold)_86%,var(--color-ink))]' : 'border border-line bg-white hover:border-leaf hover:text-leaf';
  return (
    <a href={offer.url} target="_blank" rel="nofollow sponsored noopener" onClick={() => track({ type: 'click', product, deal, merchant: offer.merchant, placement })} onAuxClick={(e) => e.button === 1 && track({ type: 'click', product, deal, merchant: offer.merchant, placement })}
      className={`group/buy inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold leading-tight transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] ${look} ${className}`}>
      {children ?? (offer.price && offer.inStock ? `Buy on ${offer.merchantName}` : `Check on ${offer.merchantName}`)}
      <ExternalLink className="size-4 shrink-0 transition-transform duration-200 group-hover/buy:-translate-y-0.5 group-hover/buy:translate-x-0.5" aria-label="opens in a new tab" />
    </a>
  );
}

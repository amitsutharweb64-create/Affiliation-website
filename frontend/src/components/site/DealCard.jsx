'use client';
import { useEffect, useState } from 'react';
import { Copy, Timer } from 'lucide-react';
import { price } from '@/lib/format';
import { useToast } from '../ui/Toast';
import { BuyLink } from './BuyLink';
import { ProductImage } from './ProductImage';

function timeLeft(end, now) {
  const minutes = Math.floor((new Date(end) - now) / 60_000);
  if (minutes < 1) return 'Ended';
  const [d, h, m] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60), minutes % 60];
  return d > 0 ? `${d}d ${h}h left` : h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

export function DealCard({ deal }) {
  const [now, setNow] = useState(null); // set after mount, so server and browser show the same first view
  const toast = useToast();
  useEffect(() => {
    if (!deal.endsAt) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [deal.endsAt]);
  const left = now && deal.endsAt ? timeLeft(deal.endsAt, now) : null;
  const ended = left === 'Ended';
  const live = deal.product?.offers.find((o) => o.merchant === deal.merchant && o.price && o.inStock);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(deal.couponCode);
      toast('Code copied');
    } catch {
      toast(`Copy this code: ${deal.couponCode}`, 'error');
    }
  };
  return (
    <article className={`flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white transition-[opacity,border-color] hover:border-leaf/50 ${ended ? 'opacity-55' : ''}`}>
      <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-white p-4">
        <ProductImage image={deal.image ?? deal.product?.image} name={deal.title} />
        {left && <span className={`absolute start-3 top-3 flex items-center gap-1.5 rounded-sm px-2 py-1 text-sm font-semibold leading-tight ${ended ? 'bg-mist' : 'bg-marigold'}`}><Timer className="size-4" aria-hidden />{left}</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-lg">{deal.title}</h3>
        {deal.description && <p className="mt-1 line-clamp-2 text-base text-muted">{deal.description}</p>}
        {live && <p className="mt-2"><span className="figure text-2xl">{price(live.price)}</span>{live.mrp && <s className="ms-2 text-muted">{price(live.mrp)}</s>}</p>}
        <div className="mt-auto space-y-2 pt-4">
          {deal.couponCode && <button type="button" onClick={copy} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border-2 border-dashed border-marigold bg-marigold-soft px-3 font-semibold"><span className="truncate">{deal.couponCode}</span><Copy className="size-4 shrink-0" aria-label="Copy code" /></button>}
          {!ended && <BuyLink offer={{ ...deal, price: live?.price, inStock: true }} deal={deal.id} product={deal.product?.id} placement="deal" className="w-full">See it on {deal.merchantName}</BuyLink>}
        </div>
      </div>
    </article>
  );
}

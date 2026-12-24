'use client';
import { motion } from 'framer-motion';
import { price } from '@/lib/format';

/** How far each end moves, in pixels. A 1% difference is visible, and 20% or more is a full tip. */
export function tilt(left, right, reach) {
  if (!left || !right || left === right) return 0;
  const part = Math.min(Math.abs(left - right) / Math.max(left, right) / 0.2, 1);
  return Math.sign(right - left) * reach * (0.3 + 0.7 * part);
}

/**
 * The site's signature: two prices on a beam. The cheaper store sits lower.
 * `reach` is the space the beam may use, so the layout never moves when it tips.
 */
export function Balance({ left, right, size = 'card', animate = false }) {
  const big = size === 'hero';
  const reach = big ? 26 : 9;
  const drop = tilt(left?.price, right?.price, reach);
  const mid = reach + 4;
  const spring = { type: 'spring', stiffness: 46, damping: 7, delay: 0.25 };
  const from = animate ? { y: 0 } : false;
  const line = { left: { y1: mid + drop, y2: mid - drop }, level: { y1: mid, y2: mid } };

  const end = (offer, y, align) => (
    <motion.div initial={from} animate={{ y }} transition={spring} className={`min-w-0 ${align}`}>
      <span className={`block truncate leading-tight ${big ? 'text-lg text-white/85' : 'text-sm text-muted'}`}>{offer?.name}</span>
      <span className={`figure block leading-tight ${big ? 'text-3xl sm:text-4xl' : 'text-lg'} ${offer?.price ? '' : big ? 'text-white/70' : '!text-base !leading-[1.4] whitespace-nowrap font-medium text-muted'}`}>
        {offer?.price ? price(offer.price) : offer?.note ?? 'No price'}
      </span>
    </motion.div>
  );

  return (
    <div style={{ paddingBottom: reach }}>
      <svg className="block w-full overflow-visible" height={mid * 2} viewBox={`0 0 100 ${mid * 2}`} preserveAspectRatio="none" aria-hidden>
        <motion.line x1="0" x2="100" initial={animate ? line.level : false} animate={line.left} transition={spring} vectorEffect="non-scaling-stroke" strokeWidth={big ? 5 : 2.5} strokeLinecap="round" className={big ? 'stroke-white' : 'stroke-leaf'} />
      </svg>
      <div className="relative">
        <svg viewBox="0 0 20 16" className={`absolute start-1/2 -translate-x-1/2 fill-marigold rtl:translate-x-1/2 ${big ? 'h-10 w-12' : 'h-3 w-4'}`} style={{ top: -mid + (big ? 4 : 2) }} aria-hidden><path d="M10 0 20 16H0z" /></svg>
        <div className={`grid grid-cols-2 ${big ? 'gap-16 pt-3' : 'gap-6'}`}>
          {end(left, drop, 'text-start')}
          {end(right, -drop, 'text-end')}
        </div>
      </div>
    </div>
  );
}

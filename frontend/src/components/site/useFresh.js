'use client';
import { useEffect, useState } from 'react';

/** Hides prices that pass their time limit while a page is left open. */
export function useFresh(offers) {
  const [now, setNow] = useState(0);
  const next = Math.min(...offers.filter((o) => o.expiresAt).map((o) => new Date(o.expiresAt).getTime()).filter((t) => t > now), Infinity);
  useEffect(() => {
    if (!Number.isFinite(next)) return undefined;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(Math.max(next - Date.now(), 0) + 500, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [next]);
  return offers.map((o) => (o.expiresAt && new Date(o.expiresAt).getTime() <= now ? { ...o, price: undefined, mrp: undefined, inStock: false, deal: undefined, offers: [] } : o));
}

'use client';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { clearCompare, removeFromCompare, useCompare } from '@/lib/compare';
import { Button } from '../ui/Button';
import { ProductImage } from './ProductImage';

export function CompareTray() {
  const items = useCompare();
  const path = usePathname();
  const visible = items.length > 0 && path !== '/compare';
  return (
    <AnimatePresence>
      {visible && (
        <motion.aside aria-label="Products to compare" initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_28px_-18px_rgb(8_74_60/0.4)]">
          <div className="page flex items-center gap-3 py-2.5">
            <ul className="flex flex-1 gap-2">
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.li key={item.slug} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="relative size-13 rounded-md border border-line bg-white p-1" title={item.name}>
                    <ProductImage image={item.image && { url: item.image }} name={item.name} sizes="52px" className="text-[0px]" />
                    <button type="button" onClick={() => removeFromCompare(item.slug)} aria-label={`Remove ${item.name}`} className="absolute -end-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-white hover:bg-danger"><X className="size-3.5" /></button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <Button variant="quiet" onClick={clearCompare} className="max-sm:hidden">Clear</Button>
            {items.length > 1 ? <Button href={`/compare?items=${items.map((i) => i.slug).join(',')}`}>Compare {items.length}</Button> : <p className="text-end text-base text-muted">Add one more to compare</p>}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { toggleCompare, useCompare } from '@/lib/compare';
import { useToast } from '../ui/Toast';

export function CompareButton({ product, compact = false }) {
  const added = useCompare().some((i) => i.slug === product.slug);
  const toast = useToast();
  const Glyph = added ? Check : Plus;
  return (
    <button type="button" aria-pressed={added} aria-label={`Compare ${product.name}`} onClick={() => { const problem = toggleCompare(product); if (problem) toast(problem, 'error'); }}
      className={`inline-flex min-h-11 items-center gap-2 rounded-md font-semibold transition-colors ${compact ? 'justify-center text-base max-sm:w-11 sm:px-2.5' : 'border px-4'} ${added ? 'border-leaf bg-leaf text-white' : `text-ink hover:text-leaf ${compact ? 'bg-white/90' : 'border-line bg-white hover:border-leaf'}`}`}>
      <span className="relative grid size-4 place-items-center">
        <AnimatePresence initial={false}>
          <motion.span key={String(added)} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ duration: 0.18 }} className="absolute"><Glyph className="size-4" strokeWidth={2.6} aria-hidden /></motion.span>
        </AnimatePresence>
      </span>
      <span className={compact ? 'max-sm:sr-only' : ''}>{added ? 'Added' : 'Compare'}</span>
    </button>
  );
}

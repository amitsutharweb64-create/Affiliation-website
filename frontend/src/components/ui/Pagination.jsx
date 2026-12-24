import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, pages, hrefFor }) {
  if (pages <= 1) return null;
  const near = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages);
  const cell = 'grid min-h-11 min-w-11 place-items-center rounded-md px-2 font-semibold transition-colors';
  return (
    <nav aria-label="Pages" className="mt-14 flex flex-wrap items-center justify-center gap-1">
      {page > 1 && <Link href={hrefFor(page - 1)} rel="prev" className={`${cell} hover:bg-mist`} aria-label="Previous page"><ChevronLeft className="size-5" /></Link>}
      {near.map((n, i) => (
        <span key={n} className="flex items-center">
          {i > 0 && n - near[i - 1] > 1 && <span className="px-1 text-muted" aria-hidden>…</span>}
          <Link href={hrefFor(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} className={`${cell} ${n === page ? 'bg-leaf text-white' : 'hover:bg-mist'}`}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={hrefFor(page + 1)} rel="next" className={`${cell} hover:bg-mist`} aria-label="Next page"><ChevronRight className="size-5" /></Link>}
    </nav>
  );
}

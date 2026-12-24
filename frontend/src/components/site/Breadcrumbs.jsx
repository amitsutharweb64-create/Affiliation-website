import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { breadcrumbs } from '@/lib/seo';
import { JsonLd } from './JsonLd';

export function Breadcrumbs({ trail }) {
  const all = [{ label: 'Home', href: '/' }, ...trail];
  return (
    <nav aria-label="Breadcrumb" className="py-4">
      <JsonLd data={breadcrumbs(all)} />
      <ol className="flex flex-wrap items-center gap-x-1.5 text-base text-muted">
        {all.map(({ label, href }, i) => (
          <li key={href} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-4 shrink-0" aria-hidden />}
            {i === all.length - 1 ? <span aria-current="page" className="line-clamp-1 text-ink">{label}</span> : <Link href={href} className="inline-flex min-h-8 items-center hover:text-leaf hover:underline">{label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

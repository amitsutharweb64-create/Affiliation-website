import Link from 'next/link';
import { SITE } from '@/lib/site';

export const Logo = ({ light = false, href = '/' }) => (
  <Link href={href} aria-label={`${SITE.name} home`} className={`group/logo inline-flex min-h-11 items-center gap-2 text-2xl font-bold tracking-tight [font-stretch:115%] ${light ? 'text-white' : 'text-leaf-deep'}`}>
    <svg viewBox="0 0 30 26" className="h-6.5 w-7.5" aria-hidden>
      <path d="M2 5.5 28 11.5" className={`origin-center stroke-current transition-transform duration-500 ease-settle group-hover/logo:-rotate-[26deg]`} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M15 10.5 22 25H8z" className="fill-marigold" />
    </svg>
    {SITE.name}
  </Link>
);

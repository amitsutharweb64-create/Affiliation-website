import Link from 'next/link';
import { SITE } from '@/lib/site';
import { Logo } from './Logo';

export function Footer({ categories }) {
  const groups = [
    ['Compare', [...categories.map((c) => [c.name, `/category/${c.slug}`]), ['All products', '/products'], ['Brands', '/brands'], ['Deals', '/deals']]],
    ['Help', [['Guides', '/blog'], ['Compare products', '/compare'], ['Contact us', '/contact']]],
    [SITE.name, [['About us', '/about'], ['Affiliate disclosure', '/affiliate-disclosure'], ['Privacy policy', '/privacy-policy']]]
  ];
  return (
    <footer className="mt-24 bg-leaf-deep text-white">
      <div className="page grid gap-10 py-14 md:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-white/85">As an Amazon Associate we earn from qualifying purchases. We also earn from Flipkart links. The price you pay stays the same.</p>
        </div>
        {groups.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-lg">{title}</h2>
            <ul className="mt-2">{links.map(([label, href]) => <li key={href}><Link href={href} className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/20">
        <p className="page pb-24 pt-5 text-sm text-white/80">Prices and availability are accurate as of the time shown and can change. The price on the store when you buy is the one that applies. Amazon and Flipkart are trademarks of their owners.</p>
      </div>
    </footer>
  );
}

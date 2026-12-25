import Image from 'next/image';
import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';

/** "HP" and "MSI" stay whole, "Lenovo" becomes Le, "Demo Nova" becomes DN. Shown until a logo is uploaded. */
export const initials = (name) => {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : name.length > 3 ? name.slice(0, 2) : name;
};

function Circle({ href, label, active, children }) {
  return (
    <li className="shrink-0">
      <Link href={href} scroll={false} aria-current={active ? 'true' : undefined} className="group flex w-20 flex-col items-center gap-2 rounded-md text-center sm:w-24">
        <span className={`grid size-17 place-items-center overflow-hidden rounded-full border bg-white transition-[border-color,box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:border-leaf group-hover:shadow-lift sm:size-20 ${active ? 'border-leaf ring-3 ring-marigold' : 'border-line'}`}>{children}</span>
        <span className={`line-clamp-2 text-[0.9375rem] leading-tight ${active ? 'font-semibold text-leaf' : 'font-medium'}`}>{label}</span>
      </Link>
    </li>
  );
}

/** The category's brands with the most products first. Choosing one filters the list below. */
export function BrandCircles({ brands, selected = [], hrefFor }) {
  if (brands.length < 2) return null;
  return (
    <section aria-labelledby="popular-brands" className="pb-8">
      <h2 id="popular-brands" className="text-xl">Popular brands</h2>
      <ul className="no-bar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pt-2 pb-3 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        <Circle href={hrefFor('')} label="All" active={!selected.length}><LayoutGrid className="size-7 text-leaf" strokeWidth={1.75} aria-hidden /></Circle>
        {brands.map((b) => {
          const active = selected.includes(b.slug);
          return (
            <Circle key={b.slug} href={hrefFor(active ? '' : b.slug)} label={b.name} active={active}>
              {b.logo?.url ? <Image src={b.logo.url} alt="" width={96} height={96} className="size-[68%] object-contain" /> : <span className="grid size-full place-items-center bg-leaf-soft text-2xl font-bold text-leaf-deep" aria-hidden>{initials(b.name)}</span>}
            </Circle>
          );
        })}
      </ul>
    </section>
  );
}

'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, Scale, Search } from 'lucide-react';
import { useCompare } from '@/lib/compare';
import { Dialog } from '../ui/Dialog';
import { CategoryIcon } from '../ui/Icon';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

const LINKS = [['Deals', '/deals'], ['Brands', '/brands'], ['Guides', '/blog']];

function CategoryMenu({ category, current }) {
  const [open, setOpen] = useState(false);
  const timer = useRef();
  const hover = (value) => (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(value), value ? 60 : 160);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const href = `/category/${category.slug}`;
  return (
    <li className="relative flex items-center" onPointerEnter={hover(true)} onPointerLeave={hover(false)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <Link href={href} aria-current={current ? 'page' : undefined} className={`flex min-h-11 items-center ps-3 font-medium hover:text-leaf ${category.brands.length ? 'pe-0.5' : 'pe-3'} ${current ? 'text-leaf' : ''}`}>{category.name}</Link>
      {category.brands.length > 0 && <button type="button" aria-expanded={open} aria-label={`${category.name} brands`} onClick={() => setOpen(!open)} className="grid h-11 w-7 place-items-center rounded-sm hover:text-leaf"><ChevronDown className={`size-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} /></button>}
      <AnimatePresence>
        {open && category.brands.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="absolute start-0 top-full z-50 w-72 rounded-md border border-line bg-white p-2 shadow-lift">
            <ul className="grid grid-cols-2">
              {category.brands.map((b) => <li key={b.slug}><Link href={`${href}?brand=${b.slug}`} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-sm px-3 hover:bg-leaf-soft">{b.name}</Link></li>)}
            </ul>
            <Link href={href} onClick={() => setOpen(false)} className="mt-1 flex min-h-11 items-center border-t border-line px-3 font-semibold text-leaf">All {category.name.toLowerCase()}</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function Header({ categories }) {
  const path = usePathname();
  const compared = useCompare().length;
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [stuck, setStuck] = useState(false);
  const marker = useRef(null);

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting));
    watch.observe(marker.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { setMenu(false); setSearching(false); }, [path]);
  const search = path === '/' && !stuck ? 'lg:opacity-0 lg:pointer-events-none lg:invisible' : '';

  return (
    <>
      <div ref={marker} className="absolute top-32 h-px w-px" aria-hidden />
      <a href="#main" className="fixed start-4 top-2 z-[80] -translate-y-20 rounded-md bg-ink px-4 py-3 text-white focus:translate-y-0">Skip to content</a>
      <header className={`sticky top-0 z-40 border-b bg-white transition-[border-color,box-shadow] duration-300 ${stuck ? 'border-transparent shadow-lift' : 'border-line'}`}>
        <div className={`page flex items-center gap-2 transition-[height] duration-300 ease-settle sm:gap-5 ${stuck ? 'h-16' : 'h-18'}`}>
          <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="-ms-2.5 grid size-11 place-items-center rounded-md hover:bg-mist lg:hidden"><Menu className="size-6" /></button>
          <Logo />
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center">
              {categories.map((c) => <CategoryMenu key={c.slug} category={c} current={path === `/category/${c.slug}`} />)}
              {LINKS.map(([label, href]) => <li key={href}><Link href={href} aria-current={path.startsWith(href) ? 'page' : undefined} className={`flex min-h-11 items-center px-3 font-medium hover:text-leaf ${path.startsWith(href) ? 'text-leaf' : ''}`}>{label}</Link></li>)}
            </ul>
          </nav>
          <div className={`ms-auto hidden w-full max-w-sm transition-opacity duration-300 lg:block ${search}`}><SearchBox /></div>
          <div className="ms-auto flex items-center lg:ms-0">
            <button type="button" onClick={() => setSearching(!searching)} aria-expanded={searching} aria-label="Search" className="grid size-11 place-items-center rounded-md hover:bg-mist lg:hidden"><Search className="size-6" /></button>
            <Link href="/compare" className="relative flex min-h-11 items-center gap-2 rounded-md px-2.5 font-medium hover:bg-mist">
              <Scale className="size-5.5" aria-hidden /><span className="max-sm:sr-only">Compare</span>
              {compared > 0 && <motion.span key={compared} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="figure grid h-5.5 min-w-5.5 place-items-center rounded-full bg-marigold px-1 text-sm leading-none">{compared}<span className="sr-only"> products</span></motion.span>}
            </Link>
          </div>
        </div>
        <AnimatePresence>
          {searching && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="page absolute inset-x-0 top-full border-b border-line bg-white py-3 lg:hidden"><SearchBox onDone={() => setSearching(false)} /></motion.div>}
        </AnimatePresence>
      </header>
      <Dialog open={menu} onClose={() => setMenu(false)} title="Menu" side="start">
        <nav aria-label="Mobile">
          <motion.ul initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.08 } } }}>
            {[...categories.map((c) => [c.name, `/category/${c.slug}`, c.icon]), ...LINKS, ['Compare', '/compare'], ['About us', '/about'], ['Contact us', '/contact']].map(([label, href, icon]) => (
              <motion.li key={href} variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0 } }}>
                <Link href={href} onClick={() => setMenu(false)} className="flex min-h-13 items-center gap-3 border-b border-line text-lg font-medium">{icon && <CategoryIcon name={icon} className="size-5 text-leaf" />}{label}</Link>
              </motion.li>
            ))}
          </motion.ul>
        </nav>
      </Dialog>
    </>
  );
}

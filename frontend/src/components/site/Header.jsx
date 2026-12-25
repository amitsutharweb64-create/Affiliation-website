'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Menu, Scale, Search } from 'lucide-react';
import { useCompare } from '@/lib/compare';
import { Dialog } from '../ui/Dialog';
import { CategoryIcon } from '../ui/Icon';
import { initials } from './BrandCircles';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

const LINKS = [['Deals', '/deals'], ['Brands', '/brands'], ['Guides', '/blog']];

const PANEL = 384; // width of the brand panel, w-96

/** Only one menu is open at a time, so the header holds which one. */
function CategoryMenu({ category, current, open, setOpen, onHover }) {
  const item = useRef(null);
  const [fromEnd, setFromEnd] = useState(false);
  const href = `/category/${category.slug}`;
  const hasBrands = category.brands.length > 0;
  // Near the right side of the window the panel lines up with the other edge, so it is never cut off.
  const place = () => setFromEnd(item.current.getBoundingClientRect().left + PANEL + 16 > document.documentElement.clientWidth);
  const close = () => setOpen(null);
  return (
    <li
      ref={item}
      className={`relative flex shrink-0 items-center transition-colors lg:rounded-t-md ${open ? 'lg:bg-white' : ''}`}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') { place(); onHover(hasBrands ? category.slug : null); } }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}
      onBlur={(e) => open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && close()}
      onKeyDown={(e) => e.key === 'Escape' && close()}
    >
      <Link href={href} onClick={close} aria-current={current ? 'page' : undefined} className={`flex items-center whitespace-nowrap font-medium hover:text-leaf max-lg:min-w-19 max-lg:flex-col max-lg:gap-1.5 max-lg:px-2 max-lg:text-sm max-lg:leading-tight lg:min-h-11 lg:gap-2 lg:px-3 ${category.brands.length ? 'lg:pe-0.5' : ''} ${current ? 'text-leaf max-lg:font-semibold lg:underline lg:decoration-marigold lg:decoration-2 lg:underline-offset-8' : ''}`}>
        <span className={`grid shrink-0 place-items-center max-lg:size-12 max-lg:rounded-full max-lg:border lg:max-xl:hidden ${current ? 'max-lg:border-leaf max-lg:bg-leaf max-lg:text-white lg:text-leaf' : 'text-leaf max-lg:border-line max-lg:bg-white'}`}><CategoryIcon name={category.icon} className="size-5.5 lg:size-4.5" /></span>
        {category.name}
      </Link>
      {hasBrands && <button type="button" aria-expanded={open} aria-label={`${category.name} brands`} onClick={() => { place(); setOpen(open ? null : category.slug); }} className="hidden h-11 w-7 place-items-center rounded-sm hover:text-leaf lg:grid"><ChevronDown className={`size-4 transition-transform duration-200 ${open ? 'rotate-180 text-leaf' : ''}`} /></button>}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.06 } }} transition={{ duration: 0.16 }} className={`absolute top-full z-50 w-96 overflow-hidden rounded-b-lg border border-t-2 border-line border-t-marigold bg-white shadow-lift max-lg:hidden ${fromEnd ? 'end-0 rounded-ss-lg' : 'start-0 rounded-se-lg'}`}>
            <p className="px-5 pt-4 pb-1 text-sm font-semibold text-muted">Popular brands</p>
            <ul className="grid grid-cols-2 gap-1 px-2 pb-2">
              {category.brands.map((b) => (
                <li key={b.slug}>
                  <Link href={`${href}?brand=${b.slug}`} onClick={close} className="flex min-h-13 items-center gap-3 rounded-md px-3 font-medium leading-tight transition-colors hover:bg-leaf-soft hover:text-leaf-deep">
                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-white" aria-hidden>
                      {b.logo?.url ? <Image src={b.logo.url} alt="" width={48} height={48} className="size-[68%] object-contain" /> : <span className="grid size-full place-items-center bg-leaf-soft text-sm font-bold text-leaf-deep">{initials(b.name)}</span>}
                    </span>
                    <span className="line-clamp-2">{b.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={href} onClick={close} className="group flex min-h-12 items-center justify-between border-t border-line bg-mist px-5 font-semibold text-leaf hover:bg-leaf-soft">See all {category.name}<ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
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
  const strip = useRef(null);
  const [openMenu, setOpenMenu] = useState(null);
  const timer = useRef();
  // The first menu waits a moment, so moving across the strip opens nothing. After that, menus switch at once.
  const hoverMenu = (slug) => {
    clearTimeout(timer.current);
    if (slug && openMenu) setOpenMenu(slug);
    else timer.current = setTimeout(() => setOpenMenu(slug), slug ? 120 : 200);
  };
  const chooseMenu = (slug) => { clearTimeout(timer.current); setOpenMenu(slug); };
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting));
    watch.observe(marker.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { setMenu(false); setSearching(false); setOpenMenu(null); }, [path]);
  // On a phone the open category can be off the side of the strip, so bring it to the middle.
  useEffect(() => {
    const item = strip.current?.querySelector('[aria-current="page"]')?.parentElement;
    if (item) strip.current.scrollLeft = item.offsetLeft - (strip.current.clientWidth - item.offsetWidth) / 2;
  }, [path]);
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
      {categories.length > 0 && (
        <nav aria-label="Categories" className="relative z-30 border-b border-line bg-mist">
          <ul ref={strip} className="no-bar relative flex items-center overflow-x-auto px-2 py-2.5 lg:page lg:flex-wrap lg:overflow-visible lg:py-0 lg:[&>li:first-child]:-ms-3">
            {categories.map((c) => <CategoryMenu key={c.slug} category={c} current={path === `/category/${c.slug}`} open={openMenu === c.slug} setOpen={chooseMenu} onHover={hoverMenu} />)}
          </ul>
        </nav>
      )}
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

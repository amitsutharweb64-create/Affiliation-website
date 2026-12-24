'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChartNoAxesColumn, ExternalLink, FileText, GitMerge, Image as ImageIcon, LayoutDashboard, Link2, LogOut, Mail, Menu, Package, PlugZap, ScrollText, Search, Shapes, Tag, Tags, UserRound } from 'lucide-react';
import { request } from '@/lib/request';
import { Logo } from '../site/Logo';
import { MotionRoot } from '../site/MotionRoot';
import { Dialog } from '../ui/Dialog';
import { Skeleton } from '../ui/Skeleton';
import { useApi } from './useApi';

const GROUPS = [
  ['Overview', [['Dashboard', '', LayoutDashboard], ['Analytics', '/analytics', ChartNoAxesColumn], ['Messages', '/messages', Mail]]],
  ['Catalogue', [['Products', '/products', Package], ['Categories', '/categories', Shapes], ['Brands', '/brands', Tags], ['Matching', '/matching', GitMerge]]],
  ['Stores', [['APIs and imports', '/integrations', PlugZap], ['Affiliate links', '/links', Link2], ['Sync logs', '/logs', ScrollText]]],
  ['Website', [['Deals', '/deals', Tag], ['Banners', '/banners', ImageIcon], ['Guides', '/blogs', FileText], ['Pages and SEO', '/pages', Search]]]
];

function Nav({ path, id, onPick }) {
  return (
    <nav aria-label="Admin" className="space-y-5">
      {GROUPS.map(([title, links]) => (
        <div key={title}>
          <p className="px-3 pb-1 text-sm text-white/70">{title}</p>
          <ul>{links.map(([label, end, Glyph]) => {
            const href = `/admin${end}`;
            const on = end ? path.startsWith(href) : path === href;
            return <li key={href} className="relative">{on && <motion.span layoutId={`nav-${id}`} transition={{ type: 'spring', stiffness: 420, damping: 36 }} className="absolute inset-0 rounded-md bg-white" />}<Link href={href} onClick={onPick} aria-current={on ? 'page' : undefined} className={`relative flex min-h-11 items-center gap-3 rounded-md px-3 font-medium transition-colors ${on ? 'text-leaf-deep' : 'text-white/90 hover:bg-white/10'}`}><Glyph className="size-5" aria-hidden />{label}</Link></li>;
          })}</ul>
        </div>
      ))}
    </nav>
  );
}

function Frame({ children }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { data: admin, error } = useApi('/auth/me');
  const signOut = async () => {
    await request('/admin/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/admin/login');
  };
  const foot = <div className="mt-6 border-t border-white/20 pt-3">{[['View the website', '/', ExternalLink], [admin?.name ?? 'Account', '/admin/account', UserRound]].map(([label, href, Glyph]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-md px-3 text-white/90 hover:bg-white/10"><Glyph className="size-5" aria-hidden /><span className="truncate">{label}</span></Link>)}<button type="button" onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-white/90 hover:bg-white/10"><LogOut className="size-5" aria-hidden />Sign out</button></div>;
  return (
    <div className="min-h-dvh bg-[color-mix(in_oklab,var(--color-mist)_55%,white)] lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="no-bar sticky top-0 hidden h-dvh overflow-y-auto bg-leaf-deep p-4 lg:block"><div className="mb-5 ps-2"><Logo light href="/admin" /></div><Nav path={path} id="desk" />{foot}</aside>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-white px-3 lg:hidden"><button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-11 place-items-center rounded-md hover:bg-mist"><Menu className="size-6" /></button><Logo href="/admin" /></header>
      <Dialog open={open} onClose={() => setOpen(false)} title="Menu" side="start"><div className="-m-5 min-h-full bg-leaf-deep p-4"><Nav path={path} id="phone" onPick={() => setOpen(false)} />{foot}</div></Dialog>
      <main className="min-w-0 p-4 sm:p-8"><div className="mx-auto max-w-6xl">{admin ? children : error ? <p className="rounded-lg bg-danger-soft p-6 text-danger">{error.message}</p> : <div className="space-y-4" role="status" aria-label="Loading"><Skeleton className="h-10 w-56" /><Skeleton className="h-64" /></div>}</div></main>
    </div>
  );
}
export const Shell = ({ children }) => <MotionRoot><Frame>{children}</Frame></MotionRoot>;

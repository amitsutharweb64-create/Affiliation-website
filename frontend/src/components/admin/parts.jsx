'use client';
import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { number } from '@/lib/format';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Skeleton } from '../ui/Skeleton';

export const PageHead = ({ title, children, text }) => <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl">{title}</h1>{text && <p className="mt-1 max-w-2xl text-muted">{text}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></div>;
export const Card = ({ title, action, children, className = '' }) => <section className={`rounded-lg border border-line bg-white p-5 ${className}`}>{(title || action) && <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">{title}</h2>{action}</div>}{children}</section>;

const TONES = { good: 'bg-leaf-soft text-leaf-deep', warn: 'bg-marigold-soft', bad: 'bg-danger-soft text-danger', plain: 'bg-mist text-muted' };
const TONE_OF = { published: 'good', success: 'good', active: 'good', draft: 'warn', partial: 'warn', running: 'warn', unavailable: 'warn', failed: 'bad', skipped: 'plain', archived: 'plain' };
export const Badge = ({ children, tone }) => <span className={`inline-block whitespace-nowrap rounded-sm px-2 py-0.5 text-sm font-semibold first-letter:uppercase ${TONES[tone ?? TONE_OF[children] ?? 'plain']}`}>{children}</span>;

/** Counts up once when the number arrives. The final value is always in the page for screen readers. */
export function Counter({ value }) {
  const ref = useRef(null);
  const last = useRef(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) { ref.current.textContent = number(value); return undefined; }
    const run = animate(last.current, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = number(Math.round(v)); } });
    last.current = value;
    return () => run.stop();
  }, [value, still]);
  return <><span ref={ref} aria-hidden>0</span><span className="sr-only">{number(value)}</span></>;
}

export function Loadable({ state, children, rows = 6 }) {
  if (state.error && !state.data) return <div className="rounded-lg bg-danger-soft p-6"><p className="font-semibold text-danger">{state.error.message}</p><Button variant="outline" className="mt-4" onClick={state.reload}>Try again</Button></div>;
  if (!state.data) return <div className="space-y-2.5" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-13" />)}</div>;
  return <div className={`transition-opacity ${state.loading ? 'opacity-60' : ''}`}>{children(state.data)}</div>;
}

export const Blank = ({ children, action }) => <div className="rounded-lg bg-mist px-6 py-12 text-center"><p className="mx-auto max-w-md text-muted">{children}</p>{action && <div className="mt-5">{action}</div>}</div>;

export function Table({ columns, rows, keyOf = (r) => r._id, empty }) {
  if (!rows.length) return empty;
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white" tabIndex={0} role="region" aria-label="Table">
      <table className="w-full text-start text-base">
        <thead><tr className="border-b border-line bg-mist">{columns.map((c) => <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-3 font-semibold ${c.end ? 'text-end' : 'text-start'}`}>{c.label ?? <span className="sr-only">Actions</span>}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{rows.map((row) => <tr key={keyOf(row)} className="transition-colors hover:bg-mist/60">{columns.map((c) => <td key={c.key} className={`px-4 py-2.5 ${c.end ? 'text-end' : ''} ${c.className ?? ''}`}>{c.render ? c.render(row) : row[c.key]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return <div className="mt-4 flex items-center justify-end gap-3"><span className="text-muted">Page {page} of {pages}</span><Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" className="px-3"><ChevronLeft className="size-5" /></Button><Button variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" className="px-3"><ChevronRight className="size-5" /></Button></div>;
}

/** Asks before anything that cannot be undone. */
export function Confirm({ ask, onClose }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); await ask.action(); setBusy(false); onClose(); };
  return <Dialog open={Boolean(ask)} onClose={onClose} title={ask?.title ?? ''} className="!w-[min(28rem,calc(100vw-2rem))]"><p>{ask?.text}</p><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="danger" busy={busy} onClick={go}>{ask?.label}</Button></div></Dialog>;
}

export function SearchInput({ value, onChange, label }) {
  const [text, setText] = useState(value);
  useEffect(() => {
    if (text === value) return undefined;
    const timer = setTimeout(() => onChange(text), 300);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);
  return <input type="search" className="field max-w-xs" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />;
}

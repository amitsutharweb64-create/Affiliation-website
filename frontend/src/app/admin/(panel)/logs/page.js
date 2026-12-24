'use client';
import { useState } from 'react';
import { Badge, Blank, Loadable, PageHead, Pager } from '@/components/admin/parts';
import { jobName } from '@/components/admin/resources';
import { useApi } from '@/components/admin/useApi';
import { dateTime } from '@/lib/format';

const WHO = { schedule: 'Automatic', manual: 'Started by you', external: 'Outside scheduler' };
const took = (l) => (l.finishedAt ? `${Math.max(1, Math.round((new Date(l.finishedAt) - new Date(l.startedAt)) / 1000))} s` : 'Still running');

export default function LogsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const state = useApi(`/logs?page=${page}${status ? `&status=${status}` : ''}`);
  return (
    <>
      <PageHead title="Sync logs" text="Every import and update. Records are kept for 90 days."><select aria-label="Status" className="field w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Any result</option>{['success', 'partial', 'failed', 'skipped', 'running'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></PageHead>
      <Loadable state={state}>{(d) => (d.items.length ? <><ul className="divide-y divide-line rounded-lg border border-line bg-white">{d.items.map((l) => <li key={l._id} className="p-4"><div className="flex flex-wrap items-center gap-x-4 gap-y-1"><Badge>{l.status}</Badge><b className="flex-1 font-semibold">{jobName(l)}</b><span className="text-muted">{WHO[l.trigger]}, {dateTime(l.startedAt)}, {took(l)}</span></div>{Object.keys(l.counts ?? {}).length > 0 && <p className="mt-1.5">{Object.entries(l.counts).map(([k, n]) => `${k.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`)}: ${n}`).join(', ')}</p>}{l.message && <p className={`mt-1 ${l.status === 'failed' ? 'text-danger' : 'text-muted'}`}>{l.message}</p>}{l.problems?.length > 0 && <details className="mt-1"><summary className="min-h-9 cursor-pointer font-semibold text-leaf">{l.problems.length} problems</summary><ul className="list-disc ps-6 text-base">{l.problems.map((p, i) => <li key={i}>{p}</li>)}</ul></details>}</li>)}</ul><Pager page={d.page} pages={d.pages} onPage={setPage} /></> : <Blank>No jobs match.</Blank>)}</Loadable>
    </>
  );
}

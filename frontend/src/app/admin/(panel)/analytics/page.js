'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ClicksChart, ViewsChart } from '@/components/admin/Charts';
import { Blank, Card, Counter, Loadable, PageHead, Table } from '@/components/admin/parts';
import { useApi } from '@/components/admin/useApi';
import { number } from '@/lib/format';

const PLACES = { hero: 'Homepage top', product: 'Product page', sticky: 'Phone buy bar', compare: 'Compare table', deal: 'Deal card' };
const DEVICES = { mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer' };
function Bars({ rows, names = {} }) {
  const top = Math.max(...rows.map((r) => r.clicks), 1);
  if (!rows.length) return <p className="text-muted">No clicks yet.</p>;
  return <ul className="space-y-3">{rows.map((r) => <li key={r.label}><div className="flex justify-between gap-3"><span className="truncate">{names[r.label] ?? r.label}</span><b className="figure">{number(r.clicks)}</b></div><div className="mt-1 h-2 rounded-sm bg-mist"><div className="h-full rounded-sm bg-leaf" style={{ width: `${(r.clicks / top) * 100}%` }} /></div></li>)}</ul>;
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const state = useApi(`/analytics?days=${days}`);
  return (
    <>
      <PageHead title="Analytics" text="Counted on this site, without bots. Orders and commission are in your Amazon and Flipkart affiliate accounts."><div role="group" aria-label="Period" className="flex rounded-md border border-line bg-white p-1">{[7, 30, 90].map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`min-h-10 rounded-sm px-4 font-semibold ${days === d ? 'bg-leaf text-white' : 'hover:bg-mist'}`}>{d} days</button>)}</div></PageHead>
      <Loadable state={state}>{(d) => (
        <div className="space-y-6">
          <dl className="grid grid-cols-3 divide-x divide-line rounded-lg border border-line bg-white">{[['Store clicks', d.clicks], ['Visitors who clicked, by day', d.uniqueClicks], ['Product views', d.views]].map(([l, v]) => <div key={l} className="p-5"><dt className="text-base leading-snug text-muted">{l}</dt><dd className="figure mt-1 text-3xl leading-none"><Counter value={v} /></dd></div>)}</dl>
          <Card title="Store clicks each day"><ClicksChart series={d.series} /></Card>
          <Card title="Product views each day"><ViewsChart series={d.series} /></Card>
          <div className="grid gap-6 md:grid-cols-3"><Card title="Where people click"><Bars rows={d.placements} names={PLACES} /></Card><Card title="Device"><Bars rows={d.devices} names={DEVICES} /></Card><Card title="Came from"><Bars rows={d.referrers} /></Card></div>
          <div><h2 className="mb-3 text-xl">Products</h2><Table rows={d.products} empty={<Blank>Views and clicks appear after your first visitors.</Blank>} columns={[{ key: 'name', label: 'Product', render: (p) => <Link href={`/products/${p.slug}`} target="_blank" className="font-medium hover:text-leaf">{p.name}</Link> }, { key: 'views', label: 'Views', end: true, render: (p) => number(p.views) }, { key: 'clicks', label: 'Store clicks', end: true, render: (p) => number(p.clicks) }, { key: 'rate', label: 'Clicks per 100 views', end: true, render: (p) => (p.views ? Math.round((p.clicks / p.views) * 100) : 'No views') }]} /></div>
        </div>
      )}</Loadable>
    </>
  );
}

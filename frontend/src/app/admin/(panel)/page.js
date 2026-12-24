'use client';
import Link from 'next/link';
import { ClicksChart } from '@/components/admin/Charts';
import { Badge, Card, Counter, Loadable, PageHead } from '@/components/admin/parts';
import { jobName } from '@/components/admin/resources';
import { useApi } from '@/components/admin/useApi';
import { dateTime } from '@/lib/format';

export default function DashboardPage() {
  const state = useApi('/dashboard');
  return (
    <>
      <PageHead title="Dashboard" />
      <Loadable state={state}>{(d) => {
        const clicks = d.series.reduce((n, s) => n + s.amazon + s.flipkart, 0);
        const todo = [[d.reviews, 'listing needs a decision', 'listings need a decision', '/admin/matching'], [d.drafts, 'draft product is waiting to be published', 'draft products are waiting to be published', '/admin/products?status=draft'], [d.unavailable, 'listing is unavailable at its store', 'listings are unavailable at their store', '/admin/integrations'], [d.unread, 'new message', 'new messages', '/admin/messages']].filter(([n]) => n > 0);
        return (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 divide-line overflow-hidden rounded-lg border border-line bg-white max-lg:[&>*:nth-child(-n+2)]:border-b max-lg:[&>*]:border-line lg:grid-cols-4 lg:divide-x">
              {[['Published products', d.published], ['With a current price', d.livePriced], ['Priced at both stores', d.compared], ['Store clicks in 30 days', clicks]].map(([label, value]) => <div key={label} className="p-5"><dt className="text-base text-muted">{label}</dt><dd className="figure mt-1 text-4xl leading-none"><Counter value={value} /></dd></div>)}
            </dl>
            <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
              <Card title="Store clicks">{clicks ? <ClicksChart series={d.series} /> : <p className="grid h-72 place-items-center text-center text-muted">Clicks on Buy buttons appear here.</p>}</Card>
              <Card title="Needs attention">{todo.length ? <ul className="divide-y divide-line">{todo.map(([n, one, many, href]) => <li key={href}><Link href={href} className="flex min-h-14 items-center gap-3 py-2 hover:text-leaf"><b className="figure grid h-8 min-w-8 place-items-center rounded-md bg-marigold px-2">{n}</b>{n === 1 ? one : many}</Link></li>)}</ul> : <p className="text-muted">Nothing to do. New matches, drafts and messages show up here.</p>}</Card>
            </div>
            <Card title="Latest jobs" action={<Link href="/admin/logs" className="font-semibold text-leaf hover:underline">All logs</Link>}>{d.logs.length ? <ul className="divide-y divide-line">{d.logs.map((l) => <li key={l._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5"><Badge>{l.status}</Badge><span className="flex-1 font-medium">{jobName(l)}</span><span className="text-muted">{dateTime(l.startedAt)}</span></li>)}</ul> : <p className="text-muted">No jobs have run yet. Start with an import under APIs and imports.</p>}</Card>
          </div>
        );
      }}</Loadable>
    </>
  );
}

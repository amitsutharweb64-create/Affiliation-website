'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, CircleX, Play, RefreshCw } from 'lucide-react';
import { Badge, Card, Loadable, PageHead } from '@/components/admin/parts';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { STORES, storeName } from '@/components/admin/resources';
import { useAction, useApi } from '@/components/admin/useApi';
import { ProductImage } from '@/components/site/ProductImage';
import { Button } from '@/components/ui/Button';
import { dateTime, number, price } from '@/lib/format';

const KEYS = { amazon: 'AMAZON_CREDENTIAL_ID, AMAZON_CREDENTIAL_SECRET and AMAZON_PARTNER_TAG', flipkart: 'FLIPKART_AFFILIATE_ID and FLIPKART_AFFILIATE_TOKEN' };
const ALLOWED = { search: 'Search', titles: 'Names', images: 'Images', prices: 'Prices', affiliateLinks: 'Affiliate links' };
const NAMES = { created: 'new', matched: 'joined to a product', updated: 'updated', review: 'need a decision', skipped: 'skipped', failed: 'failed', outOfStock: 'out of stock', unavailable: 'unavailable', cleared: 'cleared' };
const summary = (log) => { const parts = Object.entries(log.counts ?? {}).filter(([, n]) => n).map(([k, n]) => `${n} ${NAMES[k] ?? k}`); return [parts.join(', '), log.message].filter(Boolean).join('. ') || 'Finished'; };

function Store({ store, reload }) {
  const { busy, run } = useAction();
  const [test, setTest] = useState(null);
  const check = async () => { setTest(null); const { ok, result, error } = await run('test', `/integrations/${store.id}/test`, {}); setTest(ok ? result : { error: error.message }); };
  const sync = async (force) => { await run(force ? 'all' : 'sync', `/jobs/prices-${store.id}`, { data: { force } }, summary); reload(); };
  return (
    <Card title={store.name} action={<Badge tone={store.configured ? 'good' : 'bad'}>{store.configured ? 'Keys are set' : 'Keys are missing'}</Badge>}>
      {store.configured ? (
        <>
          <dl className="grid grid-cols-3 gap-4">{[['Listings', store.listings], ['Due for a check', store.due], ['Requests today', `${number(store.usage.used)} of ${number(store.usage.daily)}`]].map(([l, v]) => <div key={l}><dt className="text-sm text-muted">{l}</dt><dd className="figure text-xl">{typeof v === 'number' ? number(v) : v}</dd></div>)}</dl>
          <p className="mt-3 text-base text-muted">{store.lastSync ? `Last price update ${dateTime(store.lastSync.startedAt)}: ${store.lastSync.status}` : 'Prices have not been updated yet'}</p>
          <div className="mt-4 flex flex-wrap gap-2"><Button busy={busy === 'test'} onClick={check}>Test connection</Button><Button variant="outline" busy={busy === 'sync'} onClick={() => sync(false)}><RefreshCw className="size-4" aria-hidden />Update due prices</Button><Button variant="quiet" busy={busy === 'all'} onClick={() => sync(true)}>Update all</Button></div>
        </>
      ) : <p>Add {KEYS[store.id]} to the backend settings and restart it.{store.id === 'amazon' && ' Keys from the old PA-API 5 do not work. Create new ones under Creators API in Associates Central.'}</p>}
      <AnimatePresence>{test && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden"><div className={`mt-4 rounded-md p-4 ${test.error ? 'bg-danger-soft text-danger' : 'bg-leaf-soft'}`} role="status">{test.error ?? <><p className="font-semibold">{test.message} in {number(test.ms)} ms</p><ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{Object.entries(test.permissions).map(([k, ok]) => <li key={k} className="flex items-center gap-1.5">{ok ? <CircleCheck className="size-4 text-leaf" aria-label="Works" /> : <CircleX className="size-4 text-danger" aria-label="Not returned" />}{ALLOWED[k]}</li>)}</ul></>}</div></motion.div>}</AnimatePresence>
    </Card>
  );
}

function Importer({ reload }) {
  const categories = useApi('/categories?limit=100');
  const [form, setForm] = useState({ merchant: 'amazon', query: '', category: '', maxItems: 10 });
  const [found, setFound] = useState(null);
  const [picked, setPicked] = useState([]);
  const { busy, run } = useAction();
  const set = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setFound(null); };
  const look = async (e) => {
    e.preventDefault();
    const { ok, result } = await run('look', '/import/preview', { data: form });
    if (ok) { setFound(result.items); setPicked(result.items.filter((i) => !i.problem).map((i) => i.merchantProductId)); }
  };
  const bring = async (publish) => {
    const { ok } = await run(publish ? 'publish' : 'draft', '/import', { data: { ...form, publish, only: picked } }, summary);
    if (ok) { setFound(null); reload(); }
  };
  return (
    <Card title="Import products" className="mt-6">
      <form onSubmit={look} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[9rem_1fr_11rem_7rem_auto]">
        <label className="font-medium">Store<select className="field mt-1" value={form.merchant} onChange={set('merchant')}>{STORES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="font-medium">Search for<input className="field mt-1" required minLength={2} placeholder="Brand and model work best" value={form.query} onChange={set('query')} /></label>
        <label className="font-medium">Category<select className="field mt-1" required value={form.category} onChange={set('category')}><option value="">Choose one</option>{categories.data?.items.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
        <label className="font-medium">How many<input className="field mt-1" type="number" min={1} max={form.merchant === 'flipkart' ? 10 : 50} value={form.maxItems} onChange={set('maxItems')} /></label>
        <Button type="submit" busy={busy === 'look'}>Find products</Button>
      </form>
      {found && (
        <div className="mt-5">
          {found.length ? <ul className="divide-y divide-line border-y border-line">{found.map((i) => <li key={i.merchantProductId}><label className={`flex items-center gap-4 py-3 ${i.problem ? '' : 'cursor-pointer'}`}><input type="checkbox" className="size-5 shrink-0 accent-leaf" disabled={Boolean(i.problem)} checked={picked.includes(i.merchantProductId)} onChange={() => setPicked(picked.includes(i.merchantProductId) ? picked.filter((p) => p !== i.merchantProductId) : [...picked, i.merchantProductId])} /><span className="size-14 shrink-0"><ProductImage image={i.image && { url: i.image }} name="" sizes="56px" /></span><span className="min-w-0 flex-1"><b className="line-clamp-1 font-medium">{i.title}</b><span className={`block text-base ${i.problem ? 'text-danger' : 'text-muted'}`}>{i.problem ?? `Read as ${i.readAs}`}</span></span>{i.imported && <Badge tone="plain">Already here</Badge>}<span className="figure w-24 text-end text-lg">{i.price ? price(i.price) : ''}</span></label></li>)}</ul> : <p className="text-muted">The store returned nothing for this search.</p>}
          {picked.length > 0 && <div className="mt-4 flex flex-wrap gap-2"><Button busy={busy === 'draft'} onClick={() => bring(false)}>Import {picked.length} as drafts</Button><Button variant="outline" busy={busy === 'publish'} onClick={() => bring(true)}>Import and publish</Button></div>}
        </div>
      )}
    </Card>
  );
}

export default function IntegrationsPage() {
  const state = useApi('/integrations');
  const { busy, run } = useAction();
  const job = (name) => async () => { await run(name, `/jobs/${name}`, {}, summary); state.reload(); };
  return (
    <>
      <PageHead title="APIs and imports" />
      <Loadable state={state} rows={4}>{(d) => (
        <>
          <div className="grid gap-6 lg:grid-cols-2">{d.items.map((s) => <Store key={s.id} store={s} reload={state.reload} />)}</div>
          <p className="mt-4 text-muted">Prices are checked again after {d.refreshMinutes} minutes and removed after {d.offerHours} hours. Automatic jobs are {d.scheduler ? 'on' : 'off'}. Image upload is {d.images ? 'ready' : 'off until the Cloudinary keys are set'}.</p>
          <Importer reload={state.reload} />
        </>
      )}</Loadable>
      <div className="mt-10">
        <ResourceManager embedded title="Automatic imports" one="Rule" path="rules" text="Each search runs every night at 3:30 am and brings in new products." empty="Add a rule to keep a brand or range up to date without searching by hand." nameOf={(r) => `the rule for "${r.query}"`}
          columns={[{ key: 'query', label: 'Search', render: (r) => <b className="font-semibold">{r.query}</b> }, { key: 'merchant', label: 'Store', render: (r) => storeName(r.merchant) }, { key: 'category', label: 'Category', render: (r) => r.category?.name }, { key: 'last', label: 'Last run', render: (r) => (r.lastRunAt ? <span>{dateTime(r.lastRunAt)}<span className="block max-w-xs truncate text-sm text-muted">{r.lastResult}</span></span> : 'Not yet') }, { key: 'active', label: 'Status', render: (r) => <Badge tone={r.active ? 'good' : 'plain'}>{r.active ? 'On' : 'Off'}</Badge> }]}
          fields={[{ name: 'merchant', label: 'Store', type: 'select', options: STORES, required: true, initial: 'amazon' }, { name: 'query', label: 'Search for', required: true, max: 120 }, { name: 'category', label: 'Category', type: 'select', from: 'categories', required: true }, { name: 'maxItems', label: 'Products per run', type: 'number', min: 1, initial: 10, hint: 'Flipkart returns 10 at most.' }, { name: 'autoPublish', label: 'Publish new products at once', type: 'check', hint: 'Leave this off to check each new product first.' }, { name: 'active', label: 'Run every night', type: 'check', initial: true }]}
          rowActions={(r, reload) => <button type="button" disabled={busy === r._id} onClick={async () => { await run(r._id, `/rules/${r._id}/run`, {}, summary); reload(); }} aria-label={`Run ${r.query} now`} title="Run now" className="inline-grid size-10 place-items-center rounded-md hover:bg-leaf-soft hover:text-leaf disabled:opacity-40"><Play className="size-4.5" /></button>} />
      </div>
      <Card title="Run a job now" className="mt-10"><div className="flex flex-wrap gap-2">{[['import-rules', 'All automatic imports'], ['deals', 'Flipkart deals'], ['trends', 'Popularity'], ['expire', 'Remove old prices']].map(([name, label]) => <Button key={name} variant="outline" busy={busy === name} onClick={job(name)}>{label}</Button>)}</div></Card>
    </>
  );
}

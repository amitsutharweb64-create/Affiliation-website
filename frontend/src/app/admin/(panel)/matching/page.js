'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, GitMerge } from 'lucide-react';
import { ProductPicker } from '@/components/admin/fields';
import { Blank, Card, Confirm, Loadable, PageHead } from '@/components/admin/parts';
import { storeName } from '@/components/admin/resources';
import { useAction, useApi } from '@/components/admin/useApi';
import { ProductImage } from '@/components/site/ProductImage';
import { Button } from '@/components/ui/Button';
import { price } from '@/lib/format';

function Review({ review, onDone }) {
  const { busy, run } = useAction();
  const [other, setOther] = useState(null);
  const decide = async (key, data) => { const { ok } = await run(key, `/reviews/${review._id}`, { data }, (r) => r.message); if (ok) onDone(); };
  return (
    <motion.li layout exit={{ opacity: 0, x: 40 }} className="rounded-lg border border-line bg-white p-5">
      <div className="flex gap-4"><span className="size-20 shrink-0"><ProductImage image={review.item.image && { url: review.item.image }} name="" sizes="80px" /></span><div className="min-w-0"><p className="text-base text-muted">{storeName(review.merchant)} in {review.category?.name}{review.item.price ? `, ${price(review.item.price)}` : ''}</p><h3 className="text-lg leading-snug">{review.item.title}</h3>{review.item.url && <a href={review.item.url} target="_blank" rel="nofollow sponsored noopener" className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-leaf hover:underline">Open at the store<ExternalLink className="size-4" aria-hidden /></a>}</div></div>
      <ul className="mt-4 divide-y divide-line rounded-md border border-line">{review.candidates.map((c) => <li key={c.product._id} className="flex flex-wrap items-center gap-3 p-3 ps-4"><span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{c.product.name}</b><span className="text-sm text-muted">{Math.round(c.score * 100)}% alike. {c.reasons.join('. ')}</span></span><Button busy={busy === c.product._id} onClick={() => decide(c.product._id, { action: 'link', productId: c.product._id })}>Same product</Button></li>)}</ul>
      <div className="mt-4 flex flex-wrap items-start gap-2"><Button variant="outline" busy={busy === 'create'} onClick={() => decide('create', { action: 'create' })}>It is a new product</Button><Button variant="outline" busy={busy === 'ignore'} onClick={() => decide('ignore', { action: 'ignore' })}>Ignore it</Button><div className="flex min-w-64 flex-1 items-start gap-2"><div className="flex-1"><ProductPicker value={other} onChange={setOther} /></div>{other && <Button busy={busy === 'other'} onClick={() => decide('other', { action: 'link', productId: other._id })}>Join</Button>}</div></div>
    </motion.li>
  );
}

export default function MatchingPage() {
  const reviews = useApi('/reviews');
  const duplicates = useApi('/duplicates');
  const { run } = useAction();
  const [ask, setAsk] = useState(null);
  const merge = (keep, remove) => setAsk({ title: 'Merge these products?', text: `"${remove.name}" is archived. Its store listings and links move to "${keep.name}".`, label: 'Merge', action: async () => { await run('merge', '/duplicates/merge', { data: { keep: keep._id, remove: remove._id } }, 'Products merged'); duplicates.reload(); } });
  return (
    <>
      <PageHead title="Matching" text="Listings the importer was not certain about. Compare the model, RAM, storage and colour before joining, because a wrong match shows a wrong price." />
      <Loadable state={reviews} rows={3}>{({ items }) => (items.length ? <ul className="space-y-4"><AnimatePresence initial={false}>{items.map((r) => <Review key={r._id} review={r} onDone={() => { reviews.reload(); duplicates.reload(); }} />)}</AnimatePresence></ul> : <Blank>No listings are waiting. Uncertain ones stay here for 24 hours, and come back with the next import.</Blank>)}</Loadable>
      <Card title="Possible duplicates" className="mt-8"><Loadable state={duplicates} rows={2}>{({ items }) => (items.length ? <ul className="divide-y divide-line">{items.map(({ a, b, score, reasons }) => <li key={a._id + b._id} className="py-4"><p className="mb-2 text-sm text-muted">{Math.round(score * 100)}% alike. {reasons.join('. ')}</p><div className="grid gap-3 md:grid-cols-2">{[[a, b], [b, a]].map(([keep, drop]) => <div key={keep._id} className="flex items-center justify-between gap-3 rounded-md bg-mist p-3 ps-4"><b className="font-medium leading-snug">{keep.name}</b><Button variant="outline" onClick={() => merge(keep, drop)} className="shrink-0"><GitMerge className="size-4" aria-hidden />Keep this</Button></div>)}</div></li>)}</ul> : <p className="text-muted">No two products look the same.</p>)}</Loadable></Card>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}

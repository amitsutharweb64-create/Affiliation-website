'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Badge, Blank, Loadable, PageHead, Pager, SearchInput, Table } from '@/components/admin/parts';
import { useAction, useApi } from '@/components/admin/useApi';
import { Button } from '@/components/ui/Button';
import { dateTime, price } from '@/lib/format';

const STATUSES = [['published', 'Published'], ['draft', 'Draft'], ['archived', 'Archived']];

function Products() {
  const start = useSearchParams().get('status') ?? '';
  const [filter, setFilter] = useState({ q: '', status: start, category: '', page: 1 });
  const [picked, setPicked] = useState([]);
  const categories = useApi('/categories?limit=100');
  const state = useApi(`/products?${new URLSearchParams(Object.entries(filter).filter(([, v]) => v))}`);
  const { busy, run } = useAction();
  const change = (patch) => { setFilter((f) => ({ ...f, page: 1, ...patch })); setPicked([]); };
  const search = useCallback((q) => { setFilter((f) => ({ ...f, q, page: 1 })); setPicked([]); }, []);
  const setStatus = async (status) => {
    const { ok } = await run(status, '/products/status', { data: { ids: picked, status } }, (r) => `${r.updated} updated`);
    if (ok) { setPicked([]); state.reload(); }
  };
  const live = (p) => p.pricing?.min && new Date(p.pricing.expiresAt) > new Date();
  return (
    <>
      <PageHead title="Products"><Button href="/admin/integrations" variant="outline">Import from a store</Button><Button href="/admin/products/new"><Plus className="size-4" aria-hidden />Add product</Button></PageHead>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput value={filter.q} onChange={search} label="Search products" />
        <select aria-label="Status" className="field w-auto" value={filter.status} onChange={(e) => change({ status: e.target.value })}><option value="">Any status</option>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select aria-label="Category" className="field w-auto" value={filter.category} onChange={(e) => change({ category: e.target.value })}><option value="">All categories</option>{categories.data?.items.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
      </div>
      {picked.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md bg-leaf-soft p-2 ps-4"><b className="me-2 font-semibold">{picked.length} chosen</b><Button busy={busy === 'published'} onClick={() => setStatus('published')}>Publish</Button><Button variant="outline" busy={busy === 'draft'} onClick={() => setStatus('draft')}>Make draft</Button><Button variant="outline" busy={busy === 'archived'} onClick={() => setStatus('archived')}>Archive</Button></div>}
      <Loadable state={state}>{(data) => {
        const all = data.items.length > 0 && data.items.every((p) => picked.includes(p._id));
        return (
          <>
            {data.items.length > 0 && <label className="mb-2 flex min-h-10 w-fit cursor-pointer items-center gap-3 px-4"><input type="checkbox" className="size-5 accent-leaf" checked={all} onChange={() => setPicked(all ? [] : data.items.map((p) => p._id))} />Choose all on this page</label>}
            <Table rows={data.items} empty={<Blank>{filter.q || filter.status || filter.category ? 'No product fits these filters.' : 'Import products from a store, or add one yourself.'}</Blank>} columns={[
              { key: 'pick', label: '', className: 'w-10', render: (p) => <input type="checkbox" aria-label={`Choose ${p.name}`} className="size-5 accent-leaf" checked={picked.includes(p._id)} onChange={() => setPicked(picked.includes(p._id) ? picked.filter((i) => i !== p._id) : [...picked, p._id])} /> },
              { key: 'name', label: 'Product', render: (p) => <Link href={`/admin/products/${p._id}`} className="block max-w-md hover:text-leaf"><b className="font-semibold leading-snug">{p.name}</b><span className="block text-sm text-muted">{p.category?.name}</span></Link> },
              { key: 'price', label: 'Lowest price', end: true, render: (p) => (live(p) ? <span className="figure text-lg">{price(p.pricing.min)}</span> : <span className="text-muted">None</span>) },
              { key: 'stores', label: 'Stores', render: (p) => (live(p) ? p.pricing.merchants?.length ?? 0 : 0) },
              { key: 'status', label: 'Status', render: (p) => <Badge>{p.status}</Badge> },
              { key: 'updated', label: 'Edited', className: 'whitespace-nowrap', render: (p) => dateTime(p.updatedAt) },
              { key: 'edit', end: true, render: (p) => <Link href={`/admin/products/${p._id}`} aria-label={`Edit ${p.name}`} className="inline-grid size-10 place-items-center rounded-md hover:bg-leaf-soft hover:text-leaf"><Pencil className="size-4.5" /></Link> }
            ]} />
            <Pager page={data.page} pages={data.pages} onPage={(page) => change({ page })} />
          </>
        );
      }}</Loadable>
    </>
  );
}

// Next.js needs this boundary because the page reads the address bar
export default function ProductsPage() {
  return <Suspense><Products /></Suspense>;
}

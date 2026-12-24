'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Trash2, Unlink } from 'lucide-react';
import { dateTime, price } from '@/lib/format';
import { Button } from '../ui/Button';
import { Field, toPayload } from './fields';
import { Badge, Card, Confirm, Loadable, PageHead } from './parts';
import { storeName } from './resources';
import { useAction, useApi } from './useApi';

const MAIN = [
  { name: 'name', label: 'Name', required: true, max: 200, hint: 'Include RAM, storage and colour, because each version is its own product.' },
  { name: 'slug', label: 'Web address name', max: 120, hint: 'Changing it after publishing breaks old links.' },
  { name: 'summary', label: 'Short summary', type: 'textarea', max: 400 },
  { name: 'description', label: 'Your description or review', type: 'markdown' }
];
const SIDE = [
  { name: 'status', label: 'Status', type: 'select', required: true, options: [['draft', 'Draft'], ['published', 'Published'], ['archived', 'Archived']] },
  { name: 'category', label: 'Category', type: 'select', from: 'categories', required: true },
  { name: 'brand', label: 'Brand', type: 'select', from: 'brands', required: true },
  { name: 'featured', label: 'Feature on the homepage', type: 'check' }
];
const MATCH = [['model', 'Model name'], ['modelNumber', 'Model number'], ['ram', 'RAM'], ['storage', 'Storage'], ['color', 'Colour'], ['network', 'Network']];
const PLACE = { model: 'galaxy s24 ultra', modelNumber: 'Best for laptops', ram: '8 GB', storage: '256 GB', color: 'titanium grey', network: '5G' };

function Editor({ product, reload }) {
  const router = useRouter();
  const { busy, run } = useAction();
  const [ask, setAsk] = useState(null);
  const [form, setForm] = useState(() => ({ status: 'draft', ...product, highlights: (product?.highlights ?? []).map((text) => ({ text })), match: { ...product?.match, model: product?.match?.modelTokens?.join(' ') ?? '' } }));
  useEffect(() => { if (product) setForm((f) => ({ ...f, slug: product.slug })); }, [product]);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const field = (f) => <Field key={f.name} field={f} value={form[f.name]} onChange={set(f.name)} />;

  const save = async (e) => {
    e.preventDefault();
    const { model, eans, ...match } = form.match;
    const facets = [...(form.facets ?? []).filter((f) => !['ram', 'storage', 'network'].includes(f.k)), ...['ram', 'storage', 'network'].filter((k) => match[k]).map((k) => ({ k, v: match[k] }))].map(({ k, v }) => ({ k, v }));
    const data = {
      ...toPayload([...MAIN, ...SIDE], form), facets, seo: form.seo && { title: form.seo.title, description: form.seo.description, noindex: form.seo.noindex },
      highlights: form.highlights.map((h) => h.text?.trim()).filter(Boolean),
      images: (form.images ?? []).map(({ url, publicId, alt, licence }) => ({ url, publicId, alt, licence })),
      specs: (form.specs ?? []).map((g) => ({ group: g.group, items: g.items.filter((i) => i.label && i.value).map(({ label, value }) => ({ label, value })) })).filter((g) => g.group && g.items.length),
      match: { ...Object.fromEntries(Object.entries(match).filter(([k]) => MATCH.some(([m]) => m === k))), modelTokens: model.trim().split(/\s+/).filter(Boolean) }
    };
    const { ok, result } = await run('save', `/products${product ? `/${product._id}` : ''}`, { method: product ? 'PUT' : 'POST', data }, 'Product saved');
    if (!ok) return;
    if (product) reload();
    else router.replace(`/admin/products/${result._id}`);
  };
  const detach = (l) => setAsk({ title: `Separate this ${storeName(l.merchant)} listing?`, text: 'Its price and link leave this product. The next import can add it again as its own product.', label: 'Separate', action: async () => { await run('detach', `/listings/${l._id}`, { method: 'DELETE' }, 'Listing separated'); reload(); } });
  const remove = () => setAsk({ title: 'Delete this product?', text: 'Its listings and links are deleted too. This cannot be undone. Archive it instead to keep the record.', label: 'Delete product', action: async () => { const { ok } = await run('delete', `/products/${product._id}`, { method: 'DELETE' }, 'Product deleted'); if (ok) router.replace('/admin/products'); } });

  return (
    <form onSubmit={save}>
      <PageHead title={product ? 'Edit product' : 'Add product'}>
        {product?.status === 'published' && <Button variant="outline" href={`/products/${product.slug}`} target="_blank"><ExternalLink className="size-4" aria-hidden />View</Button>}
        <Button type="submit" busy={busy === 'save'}>Save product</Button>
      </PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_19rem]">
        <div className="min-w-0 space-y-6">
          <Card className="space-y-5">{MAIN.map(field)}<Field field={{ type: 'rows', label: 'Highlights', columns: [['text', 'One short fact']], add: 'Add a highlight' }} value={form.highlights} onChange={set('highlights')} /></Card>
          {product && (
            <Card title="Store listings">
              {product.listings.length ? <ul className="divide-y divide-line">{product.listings.map((l) => <li key={l._id} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3"><b className="w-20 font-semibold">{storeName(l.merchant)}</b><span className="min-w-0 flex-1"><span className="block truncate">{l.offer?.title ?? l.merchantProductId}</span><span className="block text-sm text-muted">{l.merchantProductId}, {l.match?.method === 'manual' ? 'joined by you' : l.match?.method === 'new' ? 'first listing' : `joined by ${l.match?.method}`}{l.lastSyncedAt && `, checked ${dateTime(l.lastSyncedAt)}`}</span>{l.lastError && <span className="block text-sm text-danger">{l.lastError}</span>}</span>{l.offer?.price ? <span className="figure text-lg">{price(l.offer.price)}</span> : <Badge tone="warn">No current price</Badge>}<button type="button" onClick={() => detach(l)} aria-label="Separate this listing" title="Separate this listing" className="grid size-10 place-items-center rounded-md hover:bg-danger-soft hover:text-danger"><Unlink className="size-4.5" /></button></li>)}</ul> : <p className="text-muted">No store listing is joined yet. Import the product from a store, or add your own link under Affiliate links.</p>}
            </Card>
          )}
          <Card title="Specifications"><p className="mb-4 text-muted">Details you add stay for good and come first. Details from the stores are shown after them while they are current.</p><Field field={{ type: 'specs', label: 'Sections' }} value={form.specs} onChange={set('specs')} /></Card>
          <Card title="Images"><p className="mb-4 text-muted">Upload only images you own or have a licence for. Without any, the store&apos;s own images are shown while they are current.</p><Field field={{ type: 'images', label: 'Your images', folder: 'products' }} value={form.images} onChange={set('images')} /></Card>
        </div>
        <div className="space-y-6">
          <Card className="space-y-4">{SIDE.map(field)}</Card>
          <Card title="Matching details"><p className="mb-4 text-base text-muted">Used to recognise the same version at another store.</p><div className="space-y-3">{MATCH.map(([key, label]) => <label key={key} className="block text-base font-medium">{label}<input className="field mt-1" placeholder={PLACE[key]} value={form.match[key] ?? ''} onChange={(e) => set('match')({ ...form.match, [key]: e.target.value })} /></label>)}</div></Card>
          <Field field={{ type: 'seo' }} value={form.seo} onChange={set('seo')} />
          {product && <Button variant="outline" onClick={remove} className="w-full hover:!border-danger hover:!text-danger"><Trash2 className="size-4" aria-hidden />Delete product</Button>}
        </div>
      </div>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </form>
  );
}

export function ProductEditor({ id }) {
  const state = useApi(id === 'new' ? null : `/products/${id}`);
  if (id === 'new') return <Editor />;
  return <Loadable state={state}>{(product) => <Editor product={product} reload={state.reload} />}</Loadable>;
}

'use client';
import { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Plus, Trash2, X } from 'lucide-react';
import { request } from '@/lib/request';
import { Button } from '../ui/Button';
import { Markdown } from '../ui/Markdown';
import { useToast } from '../ui/Toast';

const toLocal = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return new Date(d - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const move = (list, from, to) => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; };
const small = 'grid size-10 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-mist hover:text-ink disabled:opacity-30';

function useOptions(path) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (path) request(`/admin/${path}?limit=200`).then((r) => setItems(r.items.map((i) => [i._id, i.name]))).catch(() => {});
  }, [path]);
  return items;
}
function Select({ field, value, onChange, id }) {
  const remote = useOptions(field.from);
  return <select id={id} className="field" required={field.required} value={value?._id ?? value ?? ''} onChange={(e) => onChange(e.target.value)}>{(!field.options || !field.required) && <option value="">{field.required ? 'Choose one' : 'None'}</option>}{(field.options ?? remote).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}

/** Finds products by name. Stores the whole product while editing, and only its ID is saved. */
export function ProductPicker({ value, onChange, many, id }) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState([]);
  const chosen = many ? value ?? [] : value ? [value] : [];
  useEffect(() => {
    if (query.trim().length < 2) { setFound([]); return undefined; }
    const timer = setTimeout(() => request(`/admin/products?limit=8&q=${encodeURIComponent(query.trim())}`).then((r) => setFound(r.items)).catch(() => setFound([])), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const pick = (p) => { onChange(many ? [...chosen.filter((c) => c._id !== p._id), p] : p); setQuery(''); };
  return (
    <div className="relative">
      {chosen.map((p) => <div key={p._id} className="mb-2 flex items-center justify-between gap-2 rounded-md bg-leaf-soft py-1 ps-3 pe-1"><span className="min-w-0 truncate">{p.name}</span><button type="button" className={small} aria-label={`Remove ${p.name}`} onClick={() => onChange(many ? chosen.filter((c) => c._id !== p._id) : null)}><X className="size-4" /></button></div>)}
      {(many || !chosen.length) && <input id={id} className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type a product name" autoComplete="off" />}
      {found.length > 0 && query && <ul className="absolute inset-x-0 z-10 mt-1 max-h-64 overflow-y-auto rounded-md border border-line bg-white p-1 shadow-lift">{found.map((p) => <li key={p._id}><button type="button" onClick={() => pick(p)} className="min-h-11 w-full rounded-sm px-3 py-1.5 text-start leading-snug hover:bg-leaf-soft">{p.name}</button></li>)}</ul>}
    </div>
  );
}

export function ImageField({ value, onChange, folder, id }) {
  const [busy, setBusy] = useState(false);
  const [licence, setLicence] = useState('');
  const toast = useToast();
  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { toast('The image is larger than 4 MB', 'error'); return; }
    setBusy(true);
    try {
      const form = new FormData();
      form.append('licence', licence);
      form.append('folder', folder);
      form.append('image', file);
      onChange(await request('/admin/images', { method: 'POST', form }));
    } catch (error) {
      toast(error.message, 'error');
    }
    setBusy(false);
  };
  if (value?.url) {
    return (
      <div className="flex items-center gap-4 rounded-md border border-line p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value.url} alt="" className="size-20 rounded-sm bg-mist object-contain" />
        <label className="min-w-0 flex-1 text-base">Describe the image<input className="field mt-1" maxLength={160} value={value.alt ?? ''} onChange={(e) => onChange({ ...value, alt: e.target.value })} /></label>
        <button type="button" className={small} aria-label="Remove image" onClick={() => onChange(null)}><Trash2 className="size-5" /></button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-line p-3">
      <select aria-label="Who owns this image?" className="field w-auto" value={licence} onChange={(e) => setLicence(e.target.value)}><option value="">Who owns this image?</option><option value="owned">I own it</option><option value="licensed">I have a licence</option></select>
      <label className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold ${licence && !busy ? 'cursor-pointer bg-leaf text-white hover:bg-leaf-deep' : 'pointer-events-none bg-mist text-muted'}`}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" aria-hidden />}{busy ? 'Uploading' : 'Upload image'}<input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={!licence || busy} onChange={upload} /></label>
    </div>
  );
}

function Images({ value = [], onChange, folder }) {
  return <div className="space-y-2">{value.map((image, i) => <div key={image.url} className="flex items-center gap-1"><div className="min-w-0 flex-1"><ImageField value={image} onChange={(v) => onChange(v ? value.map((x, n) => (n === i ? v : x)) : value.filter((_, n) => n !== i))} folder={folder} /></div><button type="button" className={small} disabled={i === 0} aria-label="Move up" onClick={() => onChange(move(value, i, i - 1))}><ArrowUp className="size-4" /></button></div>)}<ImageField key={value.length} folder={folder} onChange={(v) => v && onChange([...value, v])} /></div>;
}

/** A list of small rows, such as filters or highlights. `columns` is [key, label] pairs. */
function Rows({ value = [], onChange, columns, add }) {
  const set = (i, key, v) => onChange(value.map((r, n) => (n === i ? { ...r, [key]: v } : r)));
  return <div className="space-y-2">{value.map((row, i) => <div key={i} className="flex items-center gap-2">{columns.map(([key, label]) => <input key={key} className="field" aria-label={label} placeholder={label} value={row[key] ?? ''} onChange={(e) => set(i, key, e.target.value)} />)}<button type="button" className={small} aria-label="Remove row" onClick={() => onChange(value.filter((_, n) => n !== i))}><Trash2 className="size-4" /></button></div>)}<Button variant="quiet" onClick={() => onChange([...value, {}])}><Plus className="size-4" aria-hidden />{add}</Button></div>;
}

function Specs({ value = [], onChange }) {
  const set = (i, patch) => onChange(value.map((g, n) => (n === i ? { ...g, ...patch } : g)));
  return (
    <div className="space-y-4">
      {value.map((group, i) => (
        <div key={i} className="rounded-md border border-line p-4">
          <div className="mb-3 flex items-center gap-1"><input className="field font-semibold" aria-label="Section name" placeholder="Section, such as Display" value={group.group} onChange={(e) => set(i, { group: e.target.value })} /><button type="button" className={small} disabled={i === 0} aria-label="Move up" onClick={() => onChange(move(value, i, i - 1))}><ArrowUp className="size-4" /></button><button type="button" className={small} disabled={i === value.length - 1} aria-label="Move down" onClick={() => onChange(move(value, i, i + 1))}><ArrowDown className="size-4" /></button><button type="button" className={small} aria-label="Remove section" onClick={() => onChange(value.filter((_, n) => n !== i))}><Trash2 className="size-4" /></button></div>
          <Rows value={group.items} onChange={(items) => set(i, { items })} columns={[['label', 'Name'], ['value', 'Value']]} add="Add a line" />
        </div>
      ))}
      <Button variant="outline" onClick={() => onChange([...value, { group: '', items: [{}] }])}><Plus className="size-4" aria-hidden />Add a section</Button>
    </div>
  );
}

function MarkdownField({ value = '', onChange, id, required }) {
  const [preview, setPreview] = useState(false);
  return <div><div className="mb-2 flex gap-1">{[['Write', false], ['Preview', true]].map(([l, v]) => <button key={l} type="button" aria-pressed={preview === v} onClick={() => setPreview(v)} className={`min-h-10 rounded-md px-3 font-semibold ${preview === v ? 'bg-leaf-soft text-leaf' : 'text-muted hover:bg-mist'}`}>{l}</button>)}</div>{preview ? <div className="min-h-72 rounded-md border border-line p-5"><Markdown>{value || 'Nothing to show yet.'}</Markdown></div> : <textarea id={id} required={required} className="field min-h-72 font-mono text-[0.95rem]" value={value} onChange={(e) => onChange(e.target.value)} />}<p className="mt-1 text-sm text-muted">Use ## for a heading, **bold** for bold, - for a list and [text](link) for a link.</p></div>;
}

function Seo({ value = {}, onChange }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  return <fieldset className="space-y-3 rounded-md bg-mist p-4"><legend className="sr-only">Search engine settings</legend><p className="font-semibold">Search engines</p>{[['title', 'Title', 70], ['description', 'Description', 170]].map(([key, label, max]) => <label key={key} className="block text-base"><span className="flex justify-between"><span>{label}</span><span className="text-muted">{(value[key] ?? '').length} of {max}</span></span><input className="field mt-1" maxLength={max} value={value[key] ?? ''} onChange={(e) => set(key, e.target.value)} placeholder="Made automatically when empty" /></label>)}<label className="flex min-h-10 items-center gap-3"><input type="checkbox" className="size-5 accent-leaf" checked={value.noindex ?? false} onChange={(e) => set('noindex', e.target.checked)} />Hide from search engines</label></fieldset>;
}

export function Field({ field, value, onChange }) {
  const id = useId();
  const { type = 'text', label, hint, required } = field;
  if (type === 'check') return <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-leaf" checked={value ?? field.initial ?? false} onChange={(e) => onChange(e.target.checked)} /><span>{label}{hint && <span className="block text-sm font-normal text-muted">{hint}</span>}</span></label>;
  if (type === 'seo') return <Seo value={value} onChange={onChange} />;
  const shared = { id, value, onChange, required };
  const control = {
    select: () => <Select field={field} {...shared} />,
    textarea: () => <textarea id={id} className="field" rows={field.rows ?? 3} maxLength={field.max} required={required} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />,
    markdown: () => <MarkdownField {...shared} />,
    image: () => <ImageField {...shared} folder={field.folder} />,
    images: () => <Images {...shared} folder={field.folder} />,
    product: () => <ProductPicker {...shared} />,
    products: () => <ProductPicker {...shared} many />,
    rows: () => <Rows {...shared} columns={field.columns} add={field.add} />,
    specs: () => <Specs {...shared} />,
    date: () => <input id={id} type="datetime-local" className="field" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} />
  }[type] ?? (() => <input id={id} type={type} className="field" maxLength={field.max} min={field.min} required={required} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />);
  return <div><label htmlFor={id} className="mb-1.5 block font-medium">{label}{!required && ['text', 'textarea', 'url'].includes(type) && <span className="font-normal text-muted"> (optional)</span>}</label>{control()}{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}</div>;
}

/** Turns the edited record into what the API expects: IDs for linked records, no empty image or number. */
export function toPayload(fields, form) {
  const out = {};
  for (const { name, type } of fields) {
    let value = form[name];
    if (value === undefined) continue;
    if (type === 'product' || type === 'select') value = value?._id ?? value;
    if (type === 'products') value = (value ?? []).map((p) => p._id ?? p);
    if (type === 'number' && value === '') continue;
    if (type === 'image' && value) value = { url: value.url, publicId: value.publicId, alt: value.alt, licence: value.licence };
    out[name] = value;
  }
  return out;
}

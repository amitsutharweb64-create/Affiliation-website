'use client';
import { useCallback, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, toPayload } from './fields';
import { Blank, Confirm, Loadable, PageHead, Pager, SearchInput, Table } from './parts';
import { useAction, useApi } from './useApi';

/** The list, search, add, edit and delete screen used by every simple section. */
export function ResourceManager({ title, text, one, path, columns, fields, nameOf = (r) => r.name, empty, canCreate = true, canDelete = true, filter, rowActions, children, embedded }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [filterBy, setFilterBy] = useState('');
  const [form, setForm] = useState(null);
  const [ask, setAsk] = useState(null);
  const [problem, setProblem] = useState('');
  const params = new URLSearchParams({ page, ...(query && { q: query }), ...(filterBy && { [filter?.key]: filterBy }) });
  const state = useApi(`/${path}?${params}`);
  const { busy, run } = useAction();
  const search = useCallback((q) => { setQuery(q); setPage(1); }, []);

  const save = async (e) => {
    e.preventDefault();
    const editing = Boolean(form._id);
    setProblem('');
    const { ok, error } = await run('save', `/${path}${editing ? `/${form._id}` : ''}`, { method: editing ? 'PUT' : 'POST', data: toPayload(fields, form) }, `${one} saved`);
    if (ok) { setForm(null); state.reload(); } else setProblem(error.message);
  };
  const edit = (row) => { setProblem(''); setForm(row); };
  const remove = (row) => setAsk({ title: `Delete ${nameOf(row)}?`, text: 'This cannot be undone.', label: 'Delete', action: async () => { await run('delete', `/${path}/${row._id}`, { method: 'DELETE' }, `${one} deleted`); state.reload(); } });
  const addButton = canCreate && <Button onClick={() => setForm(Object.fromEntries(fields.filter((f) => f.initial !== undefined).map((f) => [f.name, f.initial])))}><Plus className="size-4" aria-hidden />Add {one.toLowerCase()}</Button>;
  const actions = { key: 'actions', end: true, className: 'whitespace-nowrap', render: (row) => <>{rowActions?.(row, state.reload)}<button type="button" onClick={() => edit(row)} aria-label={`Edit ${nameOf(row)}`} className="inline-grid size-10 place-items-center rounded-md hover:bg-leaf-soft hover:text-leaf"><Pencil className="size-4.5" /></button>{canDelete && <button type="button" onClick={() => remove(row)} aria-label={`Delete ${nameOf(row)}`} className="inline-grid size-10 place-items-center rounded-md hover:bg-danger-soft hover:text-danger"><Trash2 className="size-4.5" /></button>}</> };

  return (
    <>
      {embedded ? <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl">{title}</h2>{text && <p className="max-w-2xl text-muted">{text}</p>}</div>{addButton}</div> : <PageHead title={title} text={text}>{addButton}</PageHead>}
      {children}
      <div className="mb-4 flex flex-wrap gap-3"><SearchInput value={query} onChange={search} label="Search" />{filter && <select aria-label={filter.label} className="field w-auto" value={filterBy} onChange={(e) => { setFilterBy(e.target.value); setPage(1); }}><option value="">{filter.label}</option>{filter.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</div>
      <Loadable state={state}>{(data) => <><Table columns={[...columns, actions]} rows={data.items} empty={<Blank action={!query && addButton}>{query ? `Nothing matches "${query}".` : empty}</Blank>} /><Pager page={data.page} pages={data.pages} onPage={setPage} /></>}</Loadable>
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? `Edit ${one.toLowerCase()}` : `Add ${one.toLowerCase()}`} side="end">
        {form && <form onSubmit={save} className="space-y-5">{fields.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(v) => setForm((now) => ({ ...now, [f.name]: v }))} />)}{problem && <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger">{problem}</p>}<div className="sticky -bottom-5 -mx-5 flex justify-end gap-2 border-t border-line bg-white px-5 py-3"><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" busy={busy === 'save'}>Save {one.toLowerCase()}</Button></div></form>}
      </Dialog>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}

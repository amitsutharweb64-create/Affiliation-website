'use client';
import { useState } from 'react';
import { Mail, Trash2 } from 'lucide-react';
import { Badge, Blank, Confirm, Loadable, PageHead, Pager } from '@/components/admin/parts';
import { useAction, useApi } from '@/components/admin/useApi';
import { Button } from '@/components/ui/Button';
import { dateTime } from '@/lib/format';

export default function MessagesPage() {
  const [page, setPage] = useState(1);
  const [ask, setAsk] = useState(null);
  const state = useApi(`/messages?page=${page}`);
  const { run } = useAction();
  const open = async (m, e) => { if (e.currentTarget.open && !m.read) { await run(m._id, `/messages/${m._id}/read`, {}); state.reload(); } };
  const remove = (m) => setAsk({ title: 'Delete this message?', text: 'This cannot be undone.', label: 'Delete', action: async () => { await run('delete', `/messages/${m._id}`, { method: 'DELETE' }, 'Message deleted'); state.reload(); } });
  return (
    <>
      <PageHead title="Messages" text="Sent from the contact page. Deleted automatically after one year." />
      <Loadable state={state}>{(d) => (d.items.length ? <><ul className="divide-y divide-line rounded-lg border border-line bg-white">{d.items.map((m) => <li key={m._id}><details onToggle={(e) => open(m, e)}><summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 p-4">{!m.read && <Badge tone="warn">New</Badge>}<b className="flex-1 font-semibold">{m.subject}</b><span className="text-muted">{m.name}, {dateTime(m.createdAt)}</span></summary><div className="px-4 pb-5"><p className="max-w-2xl whitespace-pre-wrap break-words">{m.message}</p><div className="mt-4 flex gap-2"><a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-leaf px-4 font-semibold text-white hover:bg-leaf-deep"><Mail className="size-4" aria-hidden />Reply to {m.email}</a><Button variant="outline" onClick={() => remove(m)}><Trash2 className="size-4" aria-hidden />Delete</Button></div></div></details></li>)}</ul><Pager page={d.page} pages={d.pages} onPage={setPage} /></> : <Blank>No messages yet.</Blank>)}</Loadable>
      <Confirm ask={ask} onClose={() => setAsk(null)} />
    </>
  );
}

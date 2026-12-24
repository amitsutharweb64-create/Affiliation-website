'use client';
import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { request } from '@/lib/request';
import { Button } from '../ui/Button';

const FIELDS = [['name', 'Your name', 'text', 'name'], ['email', 'Email', 'email', 'email'], ['subject', 'What is it about?', 'text', 'off']];

export function ContactForm() {
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const send = async (e) => {
    e.preventDefault();
    setState('busy');
    setError('');
    try {
      await request('/contact', { method: 'POST', data: Object.fromEntries(new FormData(e.currentTarget)) });
      setState('sent');
    } catch (problem) {
      setError(problem.message);
      setState('idle');
    }
  };
  if (state === 'sent') return <div role="status" className="rounded-lg bg-leaf-soft p-8"><CircleCheck className="size-9 text-leaf" aria-hidden /><h2 className="mt-3 text-2xl">Message sent</h2><p className="mt-1">We will reply to the email address you gave.</p><Button variant="outline" className="mt-5" onClick={() => setState('idle')}>Send another message</Button></div>;
  return (
    <form onSubmit={send} className="space-y-5">
      {FIELDS.map(([name, label, type, auto]) => <label key={name} className="block font-medium">{label}<input name={name} type={type} autoComplete={auto} required maxLength={name === 'email' ? 160 : name === 'name' ? 80 : 120} className="field mt-1.5" /></label>)}
      <label className="block font-medium">Message<textarea name="message" required minLength={10} maxLength={4000} rows={6} className="field mt-1.5" /></label>
      <label className="absolute -left-[9999px]" aria-hidden>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      {error && <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger">{error}</p>}
      <Button type="submit" busy={state === 'busy'}>Send message</Button>
    </form>
  );
}

'use client';
import { useState } from 'react';
import { Card, PageHead } from '@/components/admin/parts';
import { useAction } from '@/components/admin/useApi';
import { Button } from '@/components/ui/Button';

export default function AccountPage() {
  const { busy, run } = useAction();
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { current, next, again } = Object.fromEntries(new FormData(form));
    if (next !== again) return setError('The two new passwords are different');
    setError('');
    const { ok } = await run('save', '/auth/password', { data: { current, next } }, 'Password changed. Other devices are signed out');
    if (ok) form.reset();
    return undefined;
  };
  return (
    <>
      <PageHead title="Account" />
      <Card title="Change password" className="max-w-md">
        <form onSubmit={save} className="space-y-4">{[['current', 'Current password', 'current-password'], ['next', 'New password', 'new-password'], ['again', 'New password again', 'new-password']].map(([name, label, auto]) => <label key={name} className="block font-medium">{label}<input name={name} type="password" autoComplete={auto} required minLength={name === 'current' ? 1 : 12} className="field mt-1.5" /></label>)}<p className="text-base text-muted">Use at least 12 characters.</p>{error && <p role="alert" className="text-danger">{error}</p>}<Button type="submit" busy={busy === 'save'}>Change password</Button></form>
      </Card>
    </>
  );
}

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Logo } from '@/components/site/Logo';
import { Button } from '@/components/ui/Button';
import { request } from '@/lib/request';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const signIn = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request('/admin/auth/login', { method: 'POST', data: Object.fromEntries(new FormData(e.currentTarget)) });
      router.replace('/admin');
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  return (
    <main className="grid min-h-dvh place-items-center bg-leaf-deep p-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-7 sm:p-9">
        <Logo />
        <h1 className="mt-6 text-2xl">Sign in to admin</h1>
        <form onSubmit={signIn} className="mt-5 space-y-4">
          <label className="block font-medium">Email<input name="email" type="email" autoComplete="username" required className="field mt-1.5" /></label>
          <label className="block font-medium">Password<span className="relative mt-1.5 block"><input name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required className="field pe-12" /><button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute inset-y-0 end-0 grid w-11 place-items-center text-muted hover:text-ink">{visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button></span></label>
          {error && <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-danger">{error}</p>}
          <Button type="submit" busy={busy} className="w-full">Sign in</Button>
        </form>
      </div>
    </main>
  );
}

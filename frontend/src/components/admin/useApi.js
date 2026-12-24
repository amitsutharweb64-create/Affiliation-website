'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/request';
import { useToast } from '../ui/Toast';

/** Loads admin data and sends the person to sign in when their session has ended. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [turn, setTurn] = useState(0);
  const router = useRouter();
  useEffect(() => {
    if (!path) return undefined;
    const stop = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    request(`/admin${path}`, { signal: stop.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        if (error.status === 401) router.replace('/admin/login');
        else setState((s) => ({ ...s, error, loading: false }));
      });
    return () => stop.abort();
  }, [path, turn, router]);
  return { ...state, reload: useCallback(() => setTurn((t) => t + 1), []) };
}

/** Runs a change, shows the result, and reports whether it worked. */
export function useAction() {
  const [busy, setBusy] = useState(null);
  const toast = useToast();
  const router = useRouter();
  const run = async (key, path, options, done) => {
    setBusy(key);
    try {
      const result = await request(`/admin${path}`, { method: 'POST', ...options });
      if (done) toast(typeof done === 'function' ? done(result) : done);
      return { ok: true, result };
    } catch (error) {
      if (error.status === 401) router.replace('/admin/login');
      toast(error.message, 'error');
      return { ok: false, error };
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

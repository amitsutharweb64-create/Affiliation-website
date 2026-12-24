import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';

const API = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');

/**
 * Reads from the backend while rendering on the server.
 * Anything with a price must stay uncached (the default), because prices may not be shown once they expire.
 * Returns null when the backend answers 404.
 */
export const api = cache(async (path, revalidate = 0) => {
  await connection(); // render on request, so a build never needs the backend to be running
  const response = await fetch(`${API}/api/v1${path}`, {
    headers: { 'x-proxy-secret': process.env.PROXY_SECRET ?? '' },
    signal: AbortSignal.timeout(50_000), // free hosting can take this long to wake up
    ...(revalidate ? { next: { revalidate } } : { cache: 'no-store' })
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The product service answered ${response.status}`);
  return response.json();
});

export const getNavigation = () => api('/navigation', 300);
export const getPage = (slug) => api(`/pages/${slug}`, 300);

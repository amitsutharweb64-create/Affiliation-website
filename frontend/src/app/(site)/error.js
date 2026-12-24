'use client';
import { Button } from '@/components/ui/Button';

export default function ErrorPage({ reset }) {
  return <div className="page py-24 text-center"><h1 className="text-4xl">This page did not load</h1><p className="mx-auto mt-3 max-w-md text-lg text-muted">The price service is not responding. It may be starting up, which can take a minute.</p><Button onClick={reset} className="mt-7">Try again</Button></div>;
}

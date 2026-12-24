import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/site/Logo';

export const metadata = { title: 'Page not found', robots: { index: false } };
export default function NotFound() {
  return <main className="page grid min-h-dvh place-items-center text-center"><div><Logo /><h1 className="mt-8 text-4xl">There is nothing at this address</h1><p className="mx-auto mt-3 max-w-md text-lg text-muted">The product may have been removed, or the link may be wrong.</p><div className="mt-7 flex justify-center gap-3"><Button href="/">Go home</Button><Button href="/products" variant="outline">All products</Button></div></div></main>;
}

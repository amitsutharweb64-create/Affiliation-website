import Image from 'next/image';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Empty } from '@/components/site/Empty';
import { api } from '@/lib/api';
import { plural } from '@/lib/format';
import { meta } from '@/lib/seo';

export const metadata = meta({ title: 'Brands', description: 'Browse phones and laptops by brand and compare store prices.', path: '/brands' });

export default async function BrandsPage() {
  const { items } = await api('/brands', 300);
  return (
    <div className="page">
      <Breadcrumbs trail={[{ label: 'Brands', href: '/brands' }]} />
      <h1 className="mb-10 text-4xl sm:text-5xl">Brands</h1>
      {items.length ? (
        <ul className="grid border-s border-t border-line sm:grid-cols-2 lg:grid-cols-4">
          {items.map((b) => <li key={b.slug} className="border-b border-e border-line"><Link href={`/brand/${b.slug}`} className="flex min-h-24 items-center gap-4 p-5 transition-colors hover:bg-leaf-soft">{b.logo && <Image src={b.logo.url} alt="" width={48} height={48} className="size-12 object-contain" />}<span><b className="block text-xl font-semibold leading-tight">{b.name}</b><span className="text-muted">{plural(b.count, 'product')}</span></span></Link></li>)}
        </ul>
      ) : <Empty title="No brands yet">Brands appear here when their first product is published.</Empty>}
    </div>
  );
}

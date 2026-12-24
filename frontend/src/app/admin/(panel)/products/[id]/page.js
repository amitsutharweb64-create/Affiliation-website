import { ProductEditor } from '@/components/admin/ProductEditor';

export default async function Page({ params }) {
  const { id } = await params;
  return <ProductEditor key={id} id={id} />;
}

import { CardSkeletons, Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return <div className="page py-12"><Skeleton className="mb-3 h-12 w-72 max-w-full" /><Skeleton className="mb-12 h-6 w-96 max-w-full" /><CardSkeletons /></div>;
}

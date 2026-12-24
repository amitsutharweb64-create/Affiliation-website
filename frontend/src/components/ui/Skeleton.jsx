export function Skeleton({ className = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-md bg-mist ${className}`} aria-hidden>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-white/60 [clip-path:polygon(30%_0,60%_0,45%_100%,15%_100%)]" />
    </div>
  );
}

export function CardSkeletons({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4" role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-square rounded-lg" />
          <Skeleton className="h-5 w-11/12" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-16" />
        </div>
      ))}
    </div>
  );
}

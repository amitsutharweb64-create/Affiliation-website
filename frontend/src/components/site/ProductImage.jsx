'use client';
import Image from 'next/image';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/**
 * Your own images are optimised by Next.js. Store images load straight from the store,
 * because their licences do not allow this site to keep copies.
 */
export function ProductImage({ image, name, sizes = '(min-width: 1280px) 20rem, (min-width: 768px) 33vw, 50vw', priority = false, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (!image?.url || failed) {
    return (
      <span className={`grid size-full place-items-center text-muted ${className}`}>
        <span className="flex flex-col items-center gap-2 text-sm"><ImageOff className="size-7" aria-hidden />No image</span>
      </span>
    );
  }
  const shared = { alt: image.alt || name || '', onError: () => setFailed(true), className: `size-full object-contain ${className}` };
  if (image.hosted) return <Image src={image.url} width={800} height={800} sizes={sizes} priority={priority} {...shared} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.url} width={image.width || 500} height={image.height || 500} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" {...shared} />;
}

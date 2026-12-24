import Image from 'next/image';
import Link from 'next/link';
import { date } from '@/lib/format';

export const ArticleCard = ({ post }) => (
  <article className="group relative flex h-full flex-col border-t-4 border-leaf pt-5">
    {post.cover && <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-md"><Image src={post.cover.url} alt={post.cover.alt || ''} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 ease-settle group-hover:scale-105" /></div>}
    <h3 className="text-xl"><Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-leaf">{post.title}</Link></h3>
    <p className="mt-2 text-muted">{post.excerpt}</p>
    <p className="mt-auto pt-4 text-base text-muted">{date(post.publishedAt)}</p>
  </article>
);

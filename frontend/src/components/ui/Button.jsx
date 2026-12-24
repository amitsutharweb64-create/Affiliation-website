import Link from 'next/link';
import { LoaderCircle } from 'lucide-react';

const base = 'group/btn inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold leading-none transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50';
const variants = {
  primary: 'bg-leaf text-white hover:bg-leaf-deep',
  accent: 'bg-marigold text-ink hover:bg-[color-mix(in_oklab,var(--color-marigold)_86%,var(--color-ink))]',
  outline: 'border border-line bg-white text-ink hover:border-leaf hover:text-leaf',
  quiet: 'text-leaf hover:bg-leaf-soft',
  danger: 'bg-danger text-white hover:bg-[color-mix(in_oklab,var(--color-danger)_85%,var(--color-ink))]'
};

export function Button({ variant = 'primary', className = '', href, busy, disabled, children, ...props }) {
  const classes = `${base} ${variants[variant]} ${className}`;
  if (href) return <Link href={href} className={classes} {...props}>{children}</Link>;
  return (
    <button type="button" className={classes} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>
      {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

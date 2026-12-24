import { Button } from '../ui/Button';

export const Empty = ({ title, children, action }) => (
  <div className="rounded-lg bg-mist px-6 py-14 text-center">
    <svg viewBox="0 0 80 50" className="mx-auto h-14" aria-hidden><path d="M6 16h68" className="stroke-leaf" strokeWidth="4" strokeLinecap="round" /><path d="m40 19 12 26H28z" className="fill-marigold" /></svg>
    <h2 className="mt-5 text-2xl">{title}</h2>
    <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>
    {action && <Button href={action.href} className="mt-6">{action.label}</Button>}
  </div>
);

'use client';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Uses the browser's own dialog, which traps focus and closes with Escape. */
export function Dialog({ open, onClose, title, children, side = 'center', className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);
  const shape = {
    center: 'm-auto w-[min(44rem,calc(100vw-2rem))] max-h-[88dvh] rounded-lg translate-y-4 open:translate-y-0 starting:open:translate-y-4',
    start: 'me-auto ms-0 my-0 h-dvh max-h-none w-[min(23rem,88vw)] max-w-none -translate-x-full open:translate-x-0 starting:open:-translate-x-full',
    end: 'ms-auto me-0 my-0 h-dvh max-h-none w-[min(40rem,100vw)] max-w-none translate-x-full open:translate-x-0 starting:open:translate-x-full'
  }[side];
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className={`overflow-hidden bg-white p-0 text-ink opacity-0 transition-[opacity,translate,overlay,display] transition-discrete duration-300 ease-settle backdrop:bg-ink/45 open:opacity-100 starting:open:opacity-0 ${shape} ${className}`}>
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line py-3 ps-5 pe-3">
          <h2 className="text-xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-md hover:bg-mist"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{open && children}</div>
      </div>
    </dialog>
  );
}

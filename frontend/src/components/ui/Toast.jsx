'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

const Context = createContext(() => {});
export const useToast = () => useContext(Context);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const next = useRef(0);
  const layer = useRef(null);
  const newest = toasts.at(-1)?.id;
  // A popover opened last sits above an open dialog, so messages are never hidden behind a form
  useEffect(() => {
    if (!newest || !layer.current?.showPopover) return;
    if (layer.current.matches(':popover-open')) layer.current.hidePopover();
    layer.current.showPopover();
  }, [newest]);
  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const show = useCallback((message, kind = 'ok') => {
    const id = (next.current += 1);
    setToasts((all) => [...all.slice(-2), { id, message, kind }]);
    setTimeout(() => dismiss(id), kind === 'error' ? 8000 : 4000);
  }, [dismiss]);
  return (
    <Context.Provider value={show}>
      {children}
      <div ref={layer} popover="manual" className="pointer-events-none fixed inset-x-4 bottom-4 top-auto z-[90] m-0 w-auto flex-col overflow-visible border-0 bg-transparent p-0 open:flex items-center gap-2 sm:inset-x-auto sm:end-6 sm:items-end" role="status" aria-live="polite">
        <AnimatePresence>
          {toasts.map(({ id, message, kind }) => (
            <motion.div key={id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-md py-2 ps-4 pe-2 text-white shadow-lift ${kind === 'error' ? 'bg-danger' : 'bg-ink'}`}>
              {kind === 'error' ? <CircleAlert className="size-5 shrink-0" aria-hidden /> : <CircleCheck className="size-5 shrink-0 text-marigold" aria-hidden />}
              <span className="py-1 leading-snug">{message}</span>
              <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss" className="grid size-9 shrink-0 place-items-center rounded-sm hover:bg-white/15"><X className="size-4" /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Context.Provider>
  );
}

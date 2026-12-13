import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface TopToastData {
  id: string;
  message: string;
  undoLabel?: string;
}

interface TopActionToastProps {
  toast: TopToastData | null;
  onUndo?: () => void;
  onDismiss: () => void;
}

export function TopActionToast({ toast, onUndo, onDismiss }: TopActionToastProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-center px-4 pt-[max(env(safe-area-inset-top),12px)]"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: -96, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -80, opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            role="status"
            data-testid="top-action-toast"
            onClick={onDismiss}
            className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-[26px] bg-white px-3.5 py-2.5 text-neutral-900 shadow-[0_14px_38px_rgba(0,0,0,0.45)] ring-1 ring-black/5"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                <Check className="h-5 w-5 stroke-[2.8]" />
              </span>
              <p className="text-[14px] font-extrabold leading-snug text-neutral-900">
                {toast.message}
              </p>
            </div>

            {onUndo && toast.undoLabel && (
              <button
                type="button"
                data-testid="top-toast-undo-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onUndo();
                }}
                className="h-10 shrink-0 rounded-full bg-[#14170F] px-4 text-xs font-extrabold text-white transition-transform active:scale-95 hover:bg-neutral-800"
              >
                {toast.undoLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

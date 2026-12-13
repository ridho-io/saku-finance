import { ArrowLeft, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { AppThemeMode } from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface SettingsFullModalShellProps {
  isOpen: boolean;
  title: string;
  theme?: AppThemeMode;
  canGoBack?: boolean;
  onClose: () => void;
  rightAction?: ReactNode;
  testId?: string;
  children: ReactNode;
}

export function SettingsFullModalShell({
  isOpen,
  title,
  theme = 'dark',
  canGoBack = false,
  onClose,
  rightAction,
  testId,
  children,
}: SettingsFullModalShellProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isDark = surface.isDarkSheet;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const dialogs = document.querySelectorAll('[role="dialog"]');
        if (dialogs.length > 0 && dialogRef.current && dialogs[dialogs.length - 1] !== dialogRef.current) {
          return;
        }
        triggerHaptic('dismiss');
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          data-testid={testId}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-0 z-[55] flex flex-col overflow-hidden ${
            isDark ? 'bg-[#0E1109] text-white' : 'bg-[#F4F5F2] text-neutral-900'
          }`}
        >
          {/* Sticky Header Bar */}
          <header
            className={`sticky top-0 z-20 shrink-0 border-b backdrop-blur-md pt-safe ${
              isDark
                ? 'border-white/[0.08] bg-[#0E1109]/92'
                : 'border-black/[0.06] bg-[#F4F5F2]/92'
            }`}
          >
            <div className="mx-auto grid h-16 w-full max-w-3xl grid-cols-[44px_1fr_auto] items-center gap-2 px-4 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('dismiss');
                  onCloseRef.current();
                }}
                aria-label={canGoBack ? 'Kembali' : 'Tutup'}
                data-testid={testId ? `${testId}-close` : 'modal-close-btn'}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors active:scale-95 ${
                  isDark
                    ? 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
                    : 'bg-white text-neutral-900 shadow-xs ring-1 ring-black/[0.06] hover:bg-neutral-50'
                }`}
              >
                {canGoBack ? <ArrowLeft className="h-5 w-5" /> : <X className="h-5 w-5" />}
              </button>

              <h2 className="truncate text-center text-[17px] font-extrabold tracking-tight">
                {title}
              </h2>

              <div className="flex min-w-[44px] items-center justify-end">
                {rightAction}
              </div>
            </div>
          </header>

          {/* Scrollable Content */}
          <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6 pb-safe">
            <div className="mx-auto w-full max-w-3xl py-5 pb-12">{children}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

import { ArrowLeft, Pencil, Pin, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { AppThemeMode, HomeShortcut, HomeShortcutAction } from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface SubViewFrameProps {
  title: string;
  pinAction: HomeShortcutAction;
  pinLabel: string;
  pinEmoji: string;
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  onBack: () => void;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
  onHeaderAdd?: () => void;
  headerAddLabel?: string;
  headerAddTestId?: string;
  headerAddIcon?: 'plus' | 'pencil';
  hero: ReactNode;
  children: ReactNode;
}

export function SubViewFrame({
  title,
  pinAction,
  pinLabel,
  pinEmoji,
  shortcuts,
  theme = 'dark',
  onBack,
  onTogglePin,
  onHeaderAdd,
  headerAddLabel = 'Tambah baru',
  headerAddTestId,
  headerAddIcon = 'plus',
  hero,
  children,
}: SubViewFrameProps) {
  const isPinned = shortcuts.some((s) => s.action === pinAction);
  const surface = getThemeSurfaceTokens(theme);

  return (
    <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-5xl">
      {/* Top Theme-Aware Header & Hero Canvas */}
      <div className="px-5 lg:px-6 pt-safe lg:pt-6 pb-5">
        <div className="relative flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Lainnya"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${surface.headerButton}`}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <h1
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 max-w-[54%] truncate font-display text-[17px] font-bold tracking-tight ${surface.topTitleText}`}
          >
            {title}
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid={`pin-subview-${pinAction}`}
              onClick={() => {
                triggerHaptic('toggle');
                onTogglePin(pinAction, pinLabel, pinEmoji);
              }}
              aria-label={isPinned ? 'Lepas dari Beranda' : 'Sematkan ke Beranda'}
              aria-pressed={isPinned}
              title={isPinned ? 'Tersemat di Beranda' : 'Sematkan ke Beranda'}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                isPinned ? 'bg-saku-lime text-[var(--saku-accent-fg)]' : surface.headerButton
              }`}
            >
              <Pin className="h-4.5 w-4.5" />
            </button>

            {onHeaderAdd && (
              <button
                type="button"
                onClick={onHeaderAdd}
                data-testid={headerAddTestId}
                aria-label={headerAddLabel}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  surface.isLight
                    ? 'bg-[#0E1109] text-white hover:bg-neutral-800'
                    : 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                }`}
              >
                {headerAddIcon === 'pencil' ? (
                  <Pencil className="h-4 w-4" />
                ) : (
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Hero Visual Module */}
        <div className="mt-4">{hero}</div>
      </div>

      {/* Theme-Aware Rounded Bottom Sheet */}
      <div
        className={`flex-1 rounded-t-[30px] lg:rounded-[30px] px-5 lg:px-6 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
      >
        <div className="mb-3 flex justify-center lg:hidden">
          <div
            className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
            aria-hidden="true"
          />
        </div>
        {children}
      </div>
    </div>
  );
}

interface SubScreenSheetModalProps {
  isOpen: boolean;
  title: string;
  theme?: AppThemeMode;
  onClose: () => void;
  children: ReactNode;
}

export function SubScreenSheetModal({
  isOpen,
  title,
  theme = 'dark',
  onClose,
  children,
}: SubScreenSheetModalProps) {
  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const surface = getThemeSurfaceTokens(theme);
  const modal = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/70"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
              surface.isDarkSheet
                ? 'bg-[#171A12] text-white border border-white/10'
                : 'bg-white text-neutral-900'
            }`}
          >
            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div
                className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
                aria-hidden="true"
              />
            </div>
            <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-2">
              <h2 className={`font-display text-lg font-extrabold tracking-tight ${surface.primaryText}`}>
                {title}
              </h2>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={`Tutup ${title}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(env(safe-area-inset-bottom,0px),20px)]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

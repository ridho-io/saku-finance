import { Check, ChevronDown, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { AppThemeMode } from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from './AppIcon';

export interface BottomSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

function renderOptionIcon(icon: ReactNode, className = 'h-4.5 w-4.5'): ReactNode {
  if (typeof icon === 'string') {
    return <AppIcon icon={icon} className={className} />;
  }
  return icon;
}

interface BottomSelectModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  options: BottomSelectOption[];
  selectedValue: string;
  theme?: AppThemeMode;
  testId?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export function BottomSelectModal({
  isOpen,
  title,
  subtitle,
  options,
  selectedValue,
  theme = 'dark',
  testId = 'bottom-select-modal',
  onSelect,
  onClose,
}: BottomSelectModalProps) {
  const surface = getThemeSurfaceTokens(theme);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          data-testid={testId}
        >
          <div
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/70"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex max-h-full sm:max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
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

            <div className="flex items-center justify-between px-5 pt-3 pb-3 shrink-0">
              <div className="min-w-0 pr-3">
                <h3 className={`font-display text-lg font-extrabold tracking-tight ${surface.primaryText}`}>
                  {title}
                </h3>
                {subtitle && (
                  <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={`Tutup ${title}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${surface.iconCircle}`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-safe">
              <div className="space-y-1 pb-3">
                {options.map((option) => {
                  const isSelected = option.value === selectedValue;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={option.disabled}
                      data-testid={`${testId}-option-${option.value}`}
                      onClick={() => {
                        triggerHaptic('tap');
                        onSelect(option.value);
                        onClose();
                      }}
                      className={`-mx-2 flex min-h-[54px] w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors ${
                        option.disabled
                          ? 'cursor-not-allowed opacity-40'
                          : isSelected
                            ? surface.isDarkSheet
                              ? 'bg-white/[0.07]'
                              : 'bg-[#F4F5F2]'
                            : surface.isDarkSheet
                              ? 'hover:bg-white/[0.05] active:bg-white/[0.09]'
                              : 'hover:bg-neutral-50 active:bg-neutral-100/80'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        {option.icon !== undefined && (
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                              surface.isDarkSheet
                                ? 'bg-white/[0.08] text-white'
                                : 'bg-neutral-100 text-neutral-800'
                            }`}
                          >
                            {renderOptionIcon(option.icon, 'h-4.5 w-4.5')}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className={`truncate text-sm font-bold ${surface.primaryText}`}>
                            {option.label}
                          </p>
                          {option.sublabel && (
                            <p className={`mt-0.5 text-xs font-medium tabular-nums ${surface.secondaryText}`}>
                              {option.sublabel}
                            </p>
                          )}
                        </div>
                      </div>

                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                            surface.isDarkSheet
                              ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                              : 'bg-[#0E1109] text-white'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

interface BottomSelectTriggerProps {
  id?: string;
  testId?: string;
  ariaLabel?: string;
  icon?: ReactNode;
  label: string;
  sublabel?: string;
  theme?: AppThemeMode;
  className?: string;
  onClick: () => void;
}

export function BottomSelectTrigger({
  id,
  testId,
  ariaLabel,
  icon,
  label,
  sublabel,
  theme = 'dark',
  className = '',
  onClick,
}: BottomSelectTriggerProps) {
  const surface = getThemeSurfaceTokens(theme);

  return (
    <button
      id={id}
      type="button"
      data-testid={testId}
      aria-label={ariaLabel}
      onClick={() => {
        triggerHaptic('tap');
        onClick();
      }}
      className={`flex h-11 w-full items-center justify-between gap-2 rounded-2xl border px-3 text-left text-xs font-bold transition-colors focus:outline-none ${
        surface.isDarkSheet
          ? 'border-white/15 bg-white/[0.07] text-white hover:bg-white/[0.11] focus:border-saku-lime'
          : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 hover:bg-neutral-200/70 focus:border-[#0E1109]'
      } ${className}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        {icon !== undefined && (
          <span className="flex shrink-0 items-center justify-center">
            {renderOptionIcon(icon, 'h-4 w-4')}
          </span>
        )}
        <span className="truncate">{label}</span>
        {sublabel && (
          <span className={`hidden sm:inline shrink-0 text-[11px] font-medium tabular-nums ${surface.secondaryText}`}>
            · {sublabel}
          </span>
        )}
      </span>
      <ChevronDown className={`h-4 w-4 shrink-0 ${surface.secondaryText}`} />
    </button>
  );
}

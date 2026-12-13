import { Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Eye, EyeOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { Wallet } from '../../types/finance';
import {
  buildCalendarMonthGrid,
  formatCalendarMonthTitle,
  getLocalNowTimeHM,
  getLocalTodayDateKey,
  shiftDateKeyDays,
} from '../../utils/datePicker';
import { computeCreditCardMetrics } from '../../utils/creditCard';
import { formatIDR, splitBalanceDecimals } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { AppIcon } from '../shared/AppIcon';

interface WalletPickerSheetProps {
  isOpen: boolean;
  title: string;
  wallets: Wallet[];
  selectedWalletId: string;
  disabledWalletId?: string;
  onSelect: (walletId: string) => void;
  onClose: () => void;
}

export function WalletPickerSheet({
  isOpen,
  title,
  wallets,
  selectedWalletId,
  disabledWalletId,
  onSelect,
  onClose,
}: WalletPickerSheetProps) {
  const [hideBalances, setHideBalances] = useState(false);
  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-picker-title"
          data-testid="tx-wallet-picker-sheet"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/60"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
            className="relative z-10 flex max-h-full sm:max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white text-neutral-900 shadow-2xl"
          >
            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
            </div>

            <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-3">
              <h3
                id="wallet-picker-title"
                className="text-lg font-extrabold tracking-tight text-neutral-900"
              >
                {title}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('toggle');
                    setHideBalances((v) => !v);
                  }}
                  aria-label={hideBalances ? 'Tampilkan saldo dompet' : 'Sembunyikan saldo dompet'}
                  data-testid="wallet-picker-privacy-btn"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition-colors hover:bg-neutral-200"
                >
                  {hideBalances ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Tutup pemilih dompet"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 transition-colors hover:bg-neutral-200"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-safe">
              <div className="divide-y divide-neutral-100 pb-3">
                {wallets.map((w) => {
                  const selected = w.id === selectedWalletId;
                  const isDisabled = Boolean(disabledWalletId && w.id === disabledWalletId);
                  const parts = splitBalanceDecimals(w.balance);

                  return (
                    <button
                      key={w.id}
                      type="button"
                      disabled={isDisabled}
                      data-testid={`wallet-picker-item-${w.id}`}
                      onClick={() => {
                        triggerHaptic('tap');
                        onSelect(w.id);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors ${
                        isDisabled
                          ? 'cursor-not-allowed opacity-40'
                          : 'hover:bg-neutral-50 active:bg-neutral-100/70 rounded-2xl -mx-2 px-2'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-800">
                          <AppIcon icon={w.emoji} fallback="card" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[15px] font-bold text-neutral-900">
                              {w.shortName}
                            </p>
                            {w.type === 'credit' && (
                              <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                Kredit
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-neutral-500 tabular-nums">
                            {hideBalances ? (
                              'Rp ••••••'
                            ) : w.type === 'credit' ? (
                              (() => {
                                const cc = computeCreditCardMetrics(w);
                                return (
                                  <span>
                                    Tagihan {formatIDR(cc.usedAmount)}
                                    {cc.creditLimit > 0
                                      ? ` · Sisa limit ${formatIDR(cc.availableLimit)}`
                                      : ''}
                                  </span>
                                );
                              })()
                            ) : (
                              <>
                                <span>
                                  {parts.main}
                                  {parts.mutedThousands}
                                </span>
                                {parts.decimals && (
                                  <span className="text-[10px] text-neutral-400">
                                    {parts.decimals}
                                  </span>
                                )}
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      {selected && (
                        <span
                          aria-hidden="true"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0E1109] text-white"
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
        </div>
      )}
    </AnimatePresence>
  );
}

interface DatePickerSheetProps {
  isOpen: boolean;
  value: string; // YYYY-MM-DDTHH:mm
  todayDateKey?: string;
  onConfirm: (nextValue: string) => void;
  onClose: () => void;
}

const WEEKDAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function DatePickerSheet({
  isOpen,
  value,
  todayDateKey: propTodayDateKey,
  onConfirm,
  onClose,
}: DatePickerSheetProps) {
  const todayDateKey = propTodayDateKey ?? getLocalTodayDateKey();
  const [draftDate, setDraftDate] = useState<string>(() => todayDateKey);
  const [draftTime, setDraftTime] = useState<string>(() => getLocalNowTimeHM());
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth0, setViewMonth0] = useState<number>(() => new Date().getMonth());

  useEffect(() => {
    if (!isOpen) return;
    const now = new Date();
    const liveToday = propTodayDateKey ?? getLocalTodayDateKey(now);
    const liveTime = getLocalNowTimeHM(now);
    const [dPart, tPart] = value.split('T');
    const safeDate = dPart && /^\d{4}-\d{2}-\d{2}$/.test(dPart) ? dPart : liveToday;
    const safeTime = tPart && /^\d{2}:\d{2}/.test(tPart) ? tPart.slice(0, 5) : liveTime;
    setDraftDate(safeDate);
    setDraftTime(safeTime);
    const [y, m] = safeDate.split('-').map(Number);
    setViewYear(y || now.getFullYear());
    setViewMonth0((m || now.getMonth() + 1) - 1);
  }, [isOpen, value, propTodayDateKey]);

  const cells = useMemo(
    () => buildCalendarMonthGrid(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const yesterdayKey = shiftDateKeyDays(todayDateKey, -1);
  const twoDaysAgoKey = shiftDateKeyDays(todayDateKey, -2);

  const selectDateAndSyncMonth = (dateKey: string) => {
    setDraftDate(dateKey);
    const [y, m] = dateKey.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth0(m - 1);
    }
  };

  const shiftCalendarMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth0 + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth0(dt.getMonth());
  };

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="date-picker-title"
          data-testid="tx-date-picker-sheet"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/60"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
            className="relative z-10 flex max-h-full sm:max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white text-neutral-900 shadow-2xl"
          >
            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
            </div>

            {/* Header */}
            <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-3">
              <h3
                id="date-picker-title"
                className="text-lg font-extrabold tracking-tight text-neutral-900"
              >
                Pilih Tanggal
              </h3>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup pemilih tanggal"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 transition-colors hover:bg-neutral-200"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-3">
              {/* Quick Relative Presets */}
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-4">
                {[
                  { label: 'Hari ini', dateKey: todayDateKey },
                  { label: 'Kemarin', dateKey: yesterdayKey },
                  { label: '2 hari lalu', dateKey: twoDaysAgoKey },
                ].map((preset) => {
                  const active = draftDate === preset.dateKey;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => selectDateAndSyncMonth(preset.dateKey)}
                      className={`h-9 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0E1109] text-white'
                          : 'bg-[#F4F5F2] text-neutral-700 hover:bg-neutral-200/80'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Month Navigation */}
              <div className="flex items-center justify-between pb-3">
                <span className="text-[15px] font-bold tracking-tight text-neutral-900">
                  {formatCalendarMonthTitle(viewYear, viewMonth0)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => shiftCalendarMonth(-1)}
                    aria-label="Bulan sebelumnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F5F2] text-neutral-700 hover:bg-neutral-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftCalendarMonth(1)}
                    aria-label="Bulan berikutnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F5F2] text-neutral-700 hover:bg-neutral-200"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 pb-2 text-center">
                {WEEKDAY_HEADERS.map((wd) => (
                  <span key={wd} className="text-xs font-medium text-neutral-400">
                    {wd}
                  </span>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center">
                {cells.map((cell) => {
                  const isSelected = cell.dateKey === draftDate;
                  const isToday = cell.dateKey === todayDateKey;
                  return (
                    <div key={cell.dateKey} className="flex items-center justify-center">
                      <button
                        type="button"
                        data-testid={`calendar-day-${cell.dateKey}`}
                        onClick={() => selectDateAndSyncMonth(cell.dateKey)}
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-sm transition-colors tabular-nums ${
                          isSelected
                            ? 'bg-[#0E1109] font-bold text-white'
                            : !cell.inMonth
                              ? 'font-medium text-neutral-300 hover:bg-neutral-100'
                              : isToday
                                ? 'font-bold text-neutral-900 ring-1 ring-neutral-300 hover:bg-neutral-100'
                                : 'font-semibold text-neutral-800 hover:bg-neutral-100'
                        }`}
                      >
                        {cell.day}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Time + Confirm CTA Bar */}
            <div className="flex items-center gap-3 border-t border-neutral-100 bg-white px-5 pt-3 pb-safe">
              <label className="relative flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 focus-within:border-neutral-900 focus-within:ring-2 focus-within:ring-neutral-900/10">
                <Clock className="h-4 w-4 text-neutral-500 shrink-0 pointer-events-none" />
                <span className="text-sm font-bold text-neutral-900 tabular-nums pointer-events-none select-none">
                  {draftTime.replace(':', '.')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-400 shrink-0 pointer-events-none" />
                <input
                  type="time"
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value || getLocalNowTimeHM())}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // Ignore browsers that block programmatic showPicker
                    }
                  }}
                  aria-label="Waktu transaksi"
                  data-testid="date-picker-time-input"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  onConfirm(`${draftDate}T${draftTime}`);
                  onClose();
                }}
                data-testid="date-picker-confirm-btn"
                className="h-12 flex-1 rounded-full bg-[#0E1109] text-sm font-bold text-white transition-transform active:scale-[0.98] hover:bg-neutral-800"
              >
                Pilih
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

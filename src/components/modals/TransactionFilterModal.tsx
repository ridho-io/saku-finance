import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CATEGORIES } from '../../data/mockFinance';
import type { Transaction, TransactionType, Wallet } from '../../types/finance';
import {
  formatShortDateKey,
  getLocalTodayDateKey,
  shiftDateKeyDays,
} from '../../utils/datePicker';
import {
  createDefaultTransactionFilter,
  filterTransactions,
  formatMonthKeyLabel,
  shiftMonthKey,
  type TransactionDateMode,
  type TransactionFilterState,
} from '../../utils/transactionFilters';
import { triggerHaptic } from '../../utils/haptics';
import { AppIcon } from '../shared/AppIcon';

interface TransactionFilterModalProps {
  isOpen: boolean;
  initialFilter: TransactionFilterState;
  transactions: Transaction[];
  wallets: Wallet[];
  hideWalletFilter?: boolean;
  onClose: () => void;
  onApply: (nextFilter: TransactionFilterState) => void;
}

export function TransactionFilterModal({
  isOpen,
  initialFilter,
  transactions,
  wallets,
  hideWalletFilter = false,
  onClose,
  onApply,
}: TransactionFilterModalProps) {
  const modal = (
    <AnimatePresence>
      {isOpen && (
        <TransactionFilterDialog
          key={`${initialFilter.type}-${initialFilter.dateMode}-${initialFilter.monthKey}-${initialFilter.walletIds.join(',')}-${initialFilter.categoryIds.join(',')}`}
          initialFilter={initialFilter}
          transactions={transactions}
          wallets={wallets}
          hideWalletFilter={hideWalletFilter}
          onClose={onClose}
          onApply={onApply}
        />
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

function TransactionFilterDialog({
  initialFilter,
  transactions,
  wallets,
  hideWalletFilter,
  onClose,
  onApply,
}: Omit<TransactionFilterModalProps, 'isOpen'>) {
  const [draft, setDraft] = useState<TransactionFilterState>(initialFilter);
  const [showAllCategories, setShowAllCategories] = useState(false);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const visibleCategories = showAllCategories ? CATEGORIES : CATEGORIES.slice(0, 6);
  const extraCategoriesCount = Math.max(0, CATEGORIES.length - 6);

  const matchingCount = useMemo(
    () => filterTransactions(transactions, draft).length,
    [transactions, draft]
  );

  const toggleWallet = (walletId: string) => {
    setDraft((prev) => ({
      ...prev,
      walletIds: prev.walletIds.includes(walletId)
        ? prev.walletIds.filter((id) => id !== walletId)
        : [...prev.walletIds, walletId],
    }));
  };

  const toggleCategory = (categoryId: string) => {
    setDraft((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(categoryId)
        ? prev.categoryIds.filter((id) => id !== categoryId)
        : [...prev.categoryIds, categoryId],
    }));
  };

  const handleReset = () => {
    setDraft((prev) => ({
      ...createDefaultTransactionFilter(),
      searchQuery: prev.searchQuery,
    }));
  };

  const handleApply = () => {
    triggerHaptic('tap');
    onApply(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-filter-modal-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleDismiss}
        className="fixed inset-0 bg-black/65"
      />

      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 380 }}
        data-testid="tx-filter-modal"
        className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] bg-white text-neutral-900 shadow-2xl"
      >
        <div className="flex shrink-0 justify-center pt-3 sm:hidden">
          <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-2">
          <h2 id="tx-filter-modal-title" className="text-lg font-extrabold tracking-tight text-neutral-900">
            Filter
          </h2>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup filter"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 transition-colors hover:bg-neutral-200"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2 space-y-5">
          {/* Jenis */}
          <div>
            <p className="mb-2.5 text-xs font-semibold text-neutral-500">Jenis</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'expense', label: 'Keluar' },
                  { id: 'income', label: 'Masuk' },
                  { id: 'transfer', label: 'Transfer' },
                ] as Array<{ id: 'all' | TransactionType; label: string }>
              ).map((opt) => {
                const active = draft.type === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, type: opt.id }))}
                    className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0E1109] text-white'
                        : 'bg-[#F4F5F2] text-neutral-800 hover:bg-neutral-200/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dompet */}
          {!hideWalletFilter && wallets.length > 0 && (
            <div>
              <p className="mb-2.5 text-xs font-semibold text-neutral-500">Dompet</p>
              <div className="flex flex-wrap gap-2">
                {wallets.map((w) => {
                  const active = draft.walletIds.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleWallet(w.id)}
                      className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0E1109] text-white'
                          : 'bg-[#F4F5F2] text-neutral-800 hover:bg-neutral-200/70'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: w.accentColor }}
                      />
                      <span>{w.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kategori */}
          <div>
            <p className="mb-2.5 text-xs font-semibold text-neutral-500">Kategori</p>
            <div className="flex flex-wrap gap-2">
              {visibleCategories.map((cat) => {
                const active = draft.categoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0E1109] text-white'
                        : 'bg-[#F4F5F2] text-neutral-800 hover:bg-neutral-200/70'
                    }`}
                  >
                    <AppIcon icon={cat.emoji} className="h-3.5 w-3.5 shrink-0" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
              {extraCategoriesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((v) => !v)}
                  className="inline-flex h-9 items-center rounded-full bg-[#F4F5F2] px-3.5 text-xs font-bold text-neutral-700 hover:bg-neutral-200/70"
                >
                  {showAllCategories ? 'Ringkas' : `+${extraCategoriesCount}`}
                </button>
              )}
            </div>
          </div>

          {/* Tanggal */}
          <div>
            <p className="mb-2.5 text-xs font-semibold text-neutral-500">Tanggal</p>
            <div className="grid grid-cols-5 gap-1 rounded-full bg-[#F4F5F2] p-1">
              {(
                [
                  { id: 'day', label: 'Hari' },
                  { id: 'week', label: 'Minggu' },
                  { id: 'month', label: 'Bulan' },
                  { id: 'all', label: 'Semua' },
                  { id: 'custom', label: 'Kustom' },
                ] as Array<{ id: TransactionDateMode; label: string }>
              ).map((mode) => {
                const active = draft.dateMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    data-testid={`filter-datemode-${mode.id}`}
                    onClick={() => setDraft((prev) => ({ ...prev, dateMode: mode.id }))}
                    className={`h-9 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0E1109] text-white'
                        : 'text-neutral-700 hover:text-neutral-950'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {draft.dateMode === 'month' && (
              <div className="mt-2.5 flex h-12 items-center justify-between rounded-2xl border border-neutral-200 bg-white px-3">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, monthKey: shiftMonthKey(prev.monthKey, -1) }))
                  }
                  aria-label="Bulan sebelumnya"
                  data-testid="filter-prev-month"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <span
                  data-testid="filter-month-label"
                  className="text-sm font-bold text-neutral-900"
                >
                  {formatMonthKeyLabel(draft.monthKey)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, monthKey: shiftMonthKey(prev.monthKey, 1) }))
                  }
                  aria-label="Bulan berikutnya"
                  data-testid="filter-next-month"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
              </div>
            )}

            {draft.dateMode === 'custom' && (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="filter-start-date" className="mb-1 block text-[11px] font-semibold text-neutral-500">
                    Dari tanggal
                  </label>
                  <input
                    id="filter-start-date"
                    type="date"
                    value={draft.customStartDate}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, customStartDate: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-neutral-200 px-2.5 text-xs font-semibold text-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="filter-end-date" className="mb-1 block text-[11px] font-semibold text-neutral-500">
                    Sampai tanggal
                  </label>
                  <input
                    id="filter-end-date"
                    type="date"
                    value={draft.customEndDate}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, customEndDate: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-neutral-200 px-2.5 text-xs font-semibold text-neutral-900"
                  />
                </div>
              </div>
            )}

            {draft.dateMode === 'day' && (
              <p className="mt-2.5 rounded-2xl bg-[#F4F5F2] px-3.5 py-2.5 text-center text-xs font-semibold text-neutral-700">
                Menampilkan transaksi hari ini ({formatShortDateKey(getLocalTodayDateKey(), 'Indonesia', true)})
              </p>
            )}

            {draft.dateMode === 'week' && (
              <p className="mt-2.5 rounded-2xl bg-[#F4F5F2] px-3.5 py-2.5 text-center text-xs font-semibold text-neutral-700">
                Menampilkan transaksi 7 hari terakhir (
                {formatShortDateKey(shiftDateKeyDays(getLocalTodayDateKey(), -6), 'Indonesia', false)} –{' '}
                {formatShortDateKey(getLocalTodayDateKey(), 'Indonesia', true)})
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-neutral-100 bg-white px-5 pt-3 pb-safe">
          <button
            type="button"
            onClick={handleReset}
            data-testid="filter-reset-btn"
            className="h-12 px-4 text-sm font-bold text-neutral-700 transition-colors hover:text-neutral-950"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleApply}
            data-testid="filter-apply-btn"
            className="h-12 flex-1 rounded-full bg-[#0E1109] px-5 text-sm font-bold text-white transition-transform active:scale-[0.98] hover:bg-neutral-800"
          >
            Tampilkan {matchingCount} transaksi
          </button>
        </div>
      </motion.div>
    </div>
  );
}

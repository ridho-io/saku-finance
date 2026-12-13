import { Calendar, Copy, Pencil, PieChart, Trash2, Users, Wallet, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import type { Transaction } from '../../types/finance';
import { formatDateTimeLabel, formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { AppIcon } from '../shared/AppIcon';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onEdit?: (tx: Transaction) => void;
  onDuplicate: (tx: Transaction) => void;
  onDelete: (txId: string) => void;
  onSplitBill?: (tx: Transaction) => void;
}

export function TransactionDetailModal({
  transaction,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onSplitBill,
}: TransactionDetailModalProps) {
  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!transaction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transaction, onClose]);

  return (
    <AnimatePresence>
      {transaction && (
        <motion.div
          key="tx-detail-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-title"
          data-testid="tx-detail-modal"
        >
          <div
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] bg-white text-neutral-900 shadow-2xl"
          >
            {/* Pinned Header + Grabber (always visible & reachable) */}
            <div className="shrink-0 px-6 pt-3 pb-2">
              <div className="flex justify-center pb-2 sm:hidden">
                <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between pt-1">
                <h2 id="detail-title" className="text-lg font-bold tracking-tight text-neutral-900">
                  Detail transaksi
                </h2>
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Tutup detail transaksi"
                  data-testid="tx-detail-close-btn"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-2 pb-safe sm:pb-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-800">
                  <AppIcon icon={transaction.categoryEmoji} className="h-6 w-6" />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-white"
                    style={{ backgroundColor: transaction.walletColor }}
                  />
                </div>

                <p
                  className={`mt-3 text-[32px] sm:text-[34px] font-extrabold tracking-tight tabular-nums break-words max-w-full ${
                    transaction.type === 'income' ? 'text-[#16A34A]' : 'text-neutral-950'
                  }`}
                >
                  {transaction.type === 'transfer'
                    ? formatIDR(transaction.amount)
                    : formatIDR(
                        transaction.type === 'expense' ? -transaction.amount : transaction.amount,
                        { showSign: true }
                      )}
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900 break-words max-w-full">
                  {transaction.title}
                </p>
                <p className="text-xs font-medium text-neutral-500">
                  {transaction.type === 'expense'
                    ? 'Pengeluaran'
                    : transaction.type === 'income'
                      ? 'Pemasukan'
                      : 'Transfer antar dompet'}
                </p>
              </div>

              <div className="mt-5 divide-y divide-neutral-100 text-sm">
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 text-neutral-600 shrink-0">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-800">
                      <AppIcon icon={transaction.categoryEmoji} className="h-4 w-4" />
                    </span>
                    <span>Kategori</span>
                  </div>
                  <span className="min-w-0 truncate font-semibold text-neutral-900 text-right">
                    {transaction.categoryLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 text-neutral-600 shrink-0">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
                      <Wallet className="h-4 w-4" />
                    </span>
                    <span>Dompet</span>
                  </div>
                  <span className="min-w-0 truncate font-semibold text-neutral-900 text-right">
                    {transaction.type === 'transfer' && transaction.toWalletName
                      ? `${transaction.walletName} → ${transaction.toWalletName}`
                      : transaction.walletName}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 text-neutral-600 shrink-0">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <span>Waktu</span>
                  </div>
                  <span className="min-w-0 truncate font-semibold text-neutral-900 tabular-nums text-right">
                    {formatDateTimeLabel(transaction.dateISO)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 text-neutral-600 shrink-0">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
                      <PieChart className="h-4 w-4" />
                    </span>
                    <span>Dihitung di laporan</span>
                  </div>
                  <span className="font-semibold text-neutral-900">
                    {transaction.includeInReport ? 'Ya' : 'Tidak'}
                  </span>
                </div>

                {transaction.note && (
                  <div className="py-3">
                    <p className="text-xs font-medium text-neutral-500">Catatan</p>
                    <p className="mt-1 text-sm font-medium text-neutral-800 break-words">
                      {transaction.note}
                    </p>
                  </div>
                )}
              </div>

              <div
                className={`mt-5 pb-2 ${
                  transaction.type === 'expense' && onSplitBill
                    ? 'grid grid-cols-2 gap-2'
                    : 'flex items-center gap-2'
                }`}
              >
                {onEdit && (
                  <button
                    type="button"
                    data-testid="tx-detail-edit-btn"
                    onClick={() => {
                      triggerHaptic('tap');
                      onClose();
                      onEdit(transaction);
                    }}
                    className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0E1109] text-sm font-bold text-saku-lime transition-colors hover:bg-neutral-800"
                  >
                    <Pencil className="h-4 w-4" />
                    <span>Ubah</span>
                  </button>
                )}

                {transaction.type === 'expense' && onSplitBill && (
                  <button
                    type="button"
                    data-testid="tx-detail-split-btn"
                    onClick={() => {
                      triggerHaptic('tap');
                      onClose();
                      onSplitBill(transaction);
                    }}
                    className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover"
                  >
                    <Users className="h-4 w-4 stroke-[2.3]" />
                    <span>Patungan</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="tx-detail-duplicate-btn"
                  onClick={() => {
                    onDuplicate(transaction);
                    onClose();
                  }}
                  className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-100 text-sm font-bold text-neutral-900 transition-colors hover:bg-neutral-200"
                >
                  <Copy className="h-4 w-4" />
                  <span>Duplikat</span>
                </button>

                <button
                  type="button"
                  data-testid="tx-detail-delete-btn"
                  onClick={() => {
                    onDelete(transaction.id);
                    onClose();
                  }}
                  aria-label={`Hapus transaksi ${transaction.title}`}
                  className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-red-50 text-sm font-bold text-[#DC2626] transition-colors hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

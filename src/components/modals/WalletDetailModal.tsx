import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Palette,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  AppThemeMode,
  Transaction,
  TransactionType,
  Wallet,
  WalletType,
} from '../../types/finance';
import { computeCreditCardMetrics } from '../../utils/creditCard';
import { getLocalTodayDateKey } from '../../utils/datePicker';
import { formatIDR, groupTransactionsByDate } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';
import {
  countActiveAdvancedFilters,
  createDefaultTransactionFilter,
  filterTransactions,
  formatMonthKeyLabel,
  getDatePeriodSummary,
  shiftMonthKey,
  type TransactionFilterState,
} from '../../utils/transactionFilters';
import { buildWallet30DayStats, computeWalletPeriodTotals } from '../../utils/walletAnalytics';
import { BalanceText } from '../shared/BalanceText';
import { SubtleTopBackdrop } from '../shared/SubtleAccentMotif';
import { TransactionFilterModal } from './TransactionFilterModal';

interface WalletDetailModalProps {
  isOpen: boolean;
  wallet: Wallet | null;
  wallets: Wallet[];
  transactions: Transaction[];
  isBalanceHidden: boolean;
  theme?: AppThemeMode;
  onClose: () => void;
  onQuickAdd: (walletId: string) => void;
  onQuickTransfer: (walletId: string) => void;
  onPayCreditCard?: (creditWallet: Wallet) => void;
  onEditWallet: (wallet: Wallet, initialTab?: 'info' | 'design') => void;
  onSelectTransaction: (tx: Transaction) => void;
}

const WALLET_TYPE_LABEL: Record<WalletType, string> = {
  bank: 'Bank',
  ewallet: 'E-Wallet',
  cash: 'Tunai',
  card: 'Kartu',
  credit: 'Kartu Kredit',
};

export function WalletDetailModal({
  isOpen,
  wallet,
  wallets,
  transactions,
  isBalanceHidden,
  theme = 'dark',
  onClose,
  onQuickAdd,
  onQuickTransfer,
  onPayCreditCard,
  onEditWallet,
  onSelectTransaction,
}: WalletDetailModalProps) {
  const modal = (
    <AnimatePresence>
      {isOpen && wallet && (
        <WalletDetailScreen
          key={wallet.id}
          wallet={wallet}
          wallets={wallets}
          transactions={transactions}
          isBalanceHidden={isBalanceHidden}
          theme={theme}
          onClose={onClose}
          onQuickAdd={onQuickAdd}
          onQuickTransfer={onQuickTransfer}
          onPayCreditCard={onPayCreditCard}
          onEditWallet={onEditWallet}
          onSelectTransaction={onSelectTransaction}
        />
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

function WalletDetailScreen({
  wallet,
  wallets,
  transactions,
  isBalanceHidden,
  theme = 'dark',
  onClose,
  onQuickAdd,
  onQuickTransfer,
  onPayCreditCard,
  onEditWallet,
  onSelectTransaction,
}: Omit<WalletDetailModalProps, 'isOpen' | 'wallet'> & { wallet: Wallet }) {
  const surface = getThemeSurfaceTokens(theme);
  const isLightTheme = surface.isLight;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filter, setFilter] = useState<TransactionFilterState>(() =>
    createDefaultTransactionFilter()
  );

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (filterModalOpen) return;
      if (menuOpen) {
        triggerHaptic('dismiss');
        setMenuOpen(false);
        return;
      }
      triggerHaptic('dismiss');
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filterModalOpen, menuOpen, onClose]);

  const walletTransactions = useMemo(
    () =>
      transactions.filter(
        (tx) => tx.walletId === wallet.id || tx.toWalletId === wallet.id
      ),
    [transactions, wallet.id]
  );

  const stats30 = useMemo(
    () => buildWallet30DayStats(wallet, walletTransactions, getLocalTodayDateKey()),
    [wallet, walletTransactions]
  );

  const filtered = useMemo(
    () => filterTransactions(walletTransactions, filter),
    [walletTransactions, filter]
  );

  const periodTotals = useMemo(
    () => computeWalletPeriodTotals(wallet.id, filtered),
    [wallet.id, filtered]
  );

  const grouped = useMemo(
    () => groupTransactionsByDate(filtered, getLocalTodayDateKey()),
    [filtered]
  );

  const advancedFilterCount = useMemo(
    () => countActiveAdvancedFilters(filter),
    [filter]
  );
  const periodLabel = useMemo(() => getDatePeriodSummary(filter), [filter]);

  // Build SVG polyline & area paths for 30-day trend
  const chartGeometry = useMemo(() => {
    const W = 320;
    const H = 82;
    const padX = 4;
    const padY = 10;
    const values = stats30.series.map((p) => p.balance);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = Math.max(1, max - min);

    const coords = stats30.series.map((pt, idx) => {
      const x = padX + (idx / Math.max(1, stats30.series.length - 1)) * (W - padX * 2);
      const ratio = (pt.balance - min) / span;
      // Keep flat lines slightly raised in the top third for calm visual balance like reference
      const y = span <= 1 ? H * 0.35 : padY + (1 - ratio) * (H - padY * 2);
      return { x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${H} L ${coords[0].x.toFixed(1)} ${H} Z`;
    const last = coords[coords.length - 1];

    return { W, H, linePath, areaPath, last };
  }, [stats30.series]);

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 32, stiffness: 330 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-detail-title"
      data-testid="wallet-detail-screen"
      className={`fixed inset-0 z-[45] flex flex-col overflow-y-auto ${surface.appCanvas}`}
    >
      <SubtleTopBackdrop isLight={isLightTheme} />

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-3xl flex-col pt-safe">
        {/* Top Bar */}
        <header className="relative flex items-center justify-between px-5 pt-3 pb-2">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Kembali ke daftar dompet"
            data-testid="wallet-detail-back-btn"
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              isLightTheme
                ? 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <AppIcon icon={wallet.emoji} fallback="card" className="h-5 w-5 shrink-0" />
            <h2
              id="wallet-detail-title"
              className="truncate text-[17px] font-bold tracking-tight"
            >
              {wallet.name}
            </h2>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Opsi kartu dompet"
              aria-expanded={menuOpen}
              data-testid="wallet-detail-menu-btn"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isLightTheme
                  ? 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200'
                  : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              <MoreVertical className="h-4.5 w-4.5" />
            </button>

            {menuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-20"
                />
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-44 rounded-2xl border border-black/10 bg-white p-1.5 text-neutral-900 shadow-xl z-30"
                >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onEditWallet(wallet, 'design');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold hover:bg-neutral-100"
                >
                  <Palette className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Desain Kartu</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onEditWallet(wallet, 'info');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold hover:bg-neutral-100"
                >
                  <Pencil className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Edit &amp; Hapus Dompet</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onQuickAdd(wallet.id);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold hover:bg-neutral-100"
                >
                  <Plus className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Catat Transaksi</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onQuickTransfer(wallet.id);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold hover:bg-neutral-100"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-neutral-600" />
                  <span>Transfer Saldo</span>
                </button>
              </div>
              </>
            )}
          </div>
        </header>

        {/* Hero Balance & 30-Day Trend Chart */}
        <section className="px-5 pt-2 pb-5">
          {(() => {
            const ccMetrics =
              wallet.type === 'credit'
                ? computeCreditCardMetrics(wallet, transactions)
                : null;
            return (
              <>
                <p className={`text-xs font-medium ${isLightTheme ? 'text-neutral-500' : 'text-[#8D9386]'}`}>
                  {ccMetrics
                    ? `${WALLET_TYPE_LABEL[wallet.type]} · Limit ${isBalanceHidden ? '••••••' : formatIDR(ccMetrics.creditLimit)} · Tagihan berjalan`
                    : `${WALLET_TYPE_LABEL[wallet.type]} · IDR · di total saldo`}
                </p>
              </>
            );
          })()}

          <div className="mt-1.5 flex items-baseline tracking-tight tabular-nums">
            {isBalanceHidden ? (
              <span className="text-[34px] sm:text-[40px] font-extrabold leading-none tracking-widest">
                Rp •••••••
              </span>
            ) : (
              <p
                data-testid="wallet-detail-balance"
                className="text-[34px] sm:text-[40px] font-extrabold leading-none whitespace-nowrap"
              >
                <BalanceText
                  amount={wallet.balance}
                  mutedThousandsClassName={isLightTheme ? 'text-neutral-400' : 'text-[#6F7568]'}
                  decimalsClassName={`text-[18px] sm:text-[21px] font-bold ${
                    isLightTheme ? 'text-neutral-400' : 'text-[#7C8375]'
                  }`}
                />
              </p>
            )}
          </div>

          <p className="mt-2 text-xs font-semibold tabular-nums">
            <span
              className={
                stats30.delta30Days >= 0
                  ? isLightTheme
                    ? 'text-[var(--saku-accent-light-ink)]'
                    : 'text-saku-lime'
                  : 'text-[#F26D6D]'
              }
            >
              {stats30.delta30Days >= 0 ? '↗ ' : '↘ '}
              {isBalanceHidden
                ? '••••••'
                : `${formatIDR(stats30.delta30Days, { showSign: true })} dalam 30 hari`}
            </span>
          </p>

          {/* 30-Day Area Chart */}
          <div className="mt-3">
            <svg
              viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H}`}
              className="h-20 w-full overflow-visible"
              aria-label="Grafik tren saldo 30 hari"
            >
              <defs>
                <linearGradient id={`wallet-area-${wallet.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-saku-lime)" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="var(--color-saku-lime)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d={chartGeometry.areaPath} fill={`url(#wallet-area-${wallet.id})`} />
              <path
                d={chartGeometry.linePath}
                fill="none"
                stroke="var(--color-saku-lime)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={chartGeometry.last.x}
                cy={chartGeometry.last.y}
                r="4"
                fill="var(--color-saku-lime)"
              />
            </svg>
            <div className={`mt-1 flex items-center justify-between text-[11px] font-medium ${surface.topMutedText}`}>
              <span>{stats30.startLabel}</span>
              <span>{stats30.midLabel}</span>
              <span>{stats30.endLabel}</span>
            </div>
          </div>

          {/* 3 Quick Action Pills */}
          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onQuickAdd(wallet.id)}
              data-testid="wallet-detail-add-btn"
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Catat</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickTransfer(wallet.id)}
              data-testid="wallet-detail-transfer-btn"
              className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors active:scale-95 ${surface.headerButton}`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Transfer</span>
            </button>

            <button
              type="button"
              onClick={() => onEditWallet(wallet)}
              data-testid="wallet-detail-edit-btn"
              className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors active:scale-95 ${surface.headerButton}`}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          </div>

          {wallet.type === 'credit' && (() => {
            const cc = computeCreditCardMetrics(wallet, transactions);
            return (
              <div
                data-testid="wallet-detail-credit-panel"
                className={`mt-3.5 rounded-2xl border p-3.5 ${
                  isLightTheme
                    ? 'border-neutral-200 bg-white'
                    : 'border-white/[0.08] bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-semibold ${surface.secondaryText}`}>
                    Pemakaian limit ({cc.utilizationPct}%)
                  </span>
                  <span className={`font-bold tabular-nums ${surface.primaryText}`}>
                    {isBalanceHidden
                      ? '••••••'
                      : cc.overLimitAmount > 0
                        ? `Overlimit ${formatIDR(cc.overLimitAmount)}`
                        : `Sisa ${formatIDR(cc.availableLimit)}`}
                  </span>
                </div>

                {cc.creditLimit > 0 && (
                  <div
                    className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${
                      isLightTheme ? 'bg-neutral-200' : 'bg-white/10'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all ${
                        cc.utilizationStatus === 'over'
                          ? 'bg-[#EF4444]'
                          : cc.utilizationStatus === 'warning'
                            ? 'bg-[#F59E0B]'
                            : 'bg-saku-lime'
                      }`}
                      style={{ width: `${Math.min(100, cc.utilizationPct)}%` }}
                    />
                  </div>
                )}

                <div className={`mt-2.5 grid grid-cols-2 gap-2 text-[11px] font-semibold tabular-nums ${surface.secondaryText}`}>
                  <div>
                    Tgl cetak: <span className={surface.primaryText}>{cc.statementDay}</span>
                  </div>
                  <div className="text-right">
                    Jatuh tempo:{' '}
                    <span className={cc.daysUntilDue <= 5 && cc.usedAmount > 0 ? 'text-amber-500 font-bold' : surface.primaryText}>
                      tgl {cc.dueDay} ({cc.daysUntilDue === 0 ? 'Hari ini' : `H-${cc.daysUntilDue}`})
                    </span>
                  </div>
                </div>

                {onPayCreditCard && (
                  <button
                    type="button"
                    data-testid="wallet-detail-pay-credit-btn"
                    onClick={() => {
                      onClose();
                      onPayCreditCard(wallet);
                    }}
                    className="mt-3 flex h-10 w-full items-center justify-center rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98] hover:bg-saku-lime-hover"
                  >
                    Bayar Tagihan Kartu Kredit
                  </button>
                )}
              </div>
            );
          })()}
        </section>

        {/* Bottom Sheet: Month Stepper + Masuk/Keluar Summary + Full Filters + History */}
        <section className={`flex flex-1 flex-col rounded-t-[30px] pb-10 ${surface.sheet}`}>
          <div className="flex justify-center pt-3 pb-1">
            <div
              className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
              aria-hidden="true"
            />
          </div>

          {/* Month Stepper + Search & Filter */}
          <div className="flex items-center justify-between gap-2 px-5 pt-2 pb-3">
            <button
              type="button"
              onClick={() =>
                filter.dateMode === 'month'
                  ? setFilter((prev) => ({
                      ...prev,
                      monthKey: shiftMonthKey(prev.monthKey, -1),
                    }))
                  : setFilterModalOpen(true)
              }
              aria-label="Bulan sebelumnya"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              className={`min-w-0 truncate rounded-full px-3 py-1 text-[15px] font-extrabold tracking-tight ${surface.primaryText} ${
                surface.isDarkSheet ? 'hover:bg-white/10' : 'hover:bg-neutral-100'
              }`}
            >
              {filter.dateMode === 'month' ? formatMonthKeyLabel(filter.monthKey) : periodLabel}
            </button>

            <button
              type="button"
              onClick={() =>
                filter.dateMode === 'month'
                  ? setFilter((prev) => ({
                      ...prev,
                      monthKey: shiftMonthKey(prev.monthKey, 1),
                    }))
                  : setFilterModalOpen(true)
              }
              aria-label="Bulan berikutnya"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Two Summary Tiles: Masuk & Keluar */}
          <div className="grid grid-cols-2 gap-3 px-5 pb-3">
            <div
              className={`rounded-2xl px-4 py-3 ${
                surface.isDarkSheet ? 'bg-white/[0.07] border border-white/10' : 'bg-[#F4F5F2]'
              }`}
            >
              <p className={`text-xs font-medium ${surface.secondaryText}`}>Masuk</p>
              <p className="mt-1 text-base font-extrabold text-[#16A34A] tabular-nums">
                {isBalanceHidden ? 'Rp •••••' : formatIDR(periodTotals.incoming, { showSign: true })}
              </p>
            </div>
            <div
              className={`rounded-2xl px-4 py-3 ${
                surface.isDarkSheet ? 'bg-white/[0.07] border border-white/10' : 'bg-[#F4F5F2]'
              }`}
            >
              <p className={`text-xs font-medium ${surface.secondaryText}`}>Keluar</p>
              <p className={`mt-1 text-base font-extrabold tabular-nums ${surface.primaryText}`}>
                {isBalanceHidden
                  ? 'Rp •••••'
                  : periodTotals.outgoing > 0
                    ? formatIDR(-periodTotals.outgoing, { showSign: true })
                    : 'Rp 0'}
              </p>
            </div>
          </div>

          {/* Moved Filter & Search Bar inside Card Detail */}
          <div className="flex items-center justify-between gap-2 px-5 pb-3">
            <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'expense', label: 'Pengeluaran' },
                  { id: 'income', label: 'Pemasukan' },
                  { id: 'transfer', label: 'Transfer' },
                ] as Array<{ id: 'all' | TransactionType; label: string }>
              ).map((opt) => {
                const active = filter.type === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter((prev) => ({ ...prev, type: opt.id }))}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active ? surface.pillActive : surface.pillInactive
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setFilterModalOpen(true)}
                aria-label="Filter lanjutan kartu"
                data-testid="wallet-detail-filter-btn"
                className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                  advancedFilterCount > 0 ? surface.pillActive : surface.iconCircle
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {advancedFilterCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-saku-lime" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setFilter((prev) => ({ ...prev, searchQuery: '' }));
                }}
                aria-label={searchOpen ? 'Tutup pencarian' : 'Cari transaksi dompet'}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                  searchOpen ? surface.pillActive : surface.iconCircle
                }`}
              >
                {searchOpen ? <X className="h-3.5 w-3.5" /> : <Search className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="px-5 pb-3">
              <input
                type="search"
                value={filter.searchQuery}
                onChange={(e) => setFilter((prev) => ({ ...prev, searchQuery: e.target.value }))}
                placeholder={`Cari transaksi di ${wallet.name}...`}
                autoFocus
                className={`h-10 w-full rounded-xl border px-3.5 text-sm focus:outline-none ${
                  surface.isDarkSheet
                    ? 'border-white/15 bg-white/[0.08] text-white placeholder:text-white/45 focus:border-saku-lime'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white'
                }`}
              />
            </div>
          )}

          {/* Grouped Transactions */}
          <div className="px-5 pt-1">
            {grouped.length === 0 ? (
              <div className="py-10 text-center">
                <p className={`text-sm font-semibold ${surface.primaryText}`}>
                  Belum ada transaksi di {periodLabel}
                </p>
                <p className={`mt-1 text-xs ${surface.secondaryText}`}>
                  Ketuk Catat atau ubah filter untuk melihat riwayat lain.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {grouped.map((group) => (
                  <div key={group.dateKey}>
                    <div className="flex items-center justify-between pb-2">
                      <span className={`text-[13px] font-medium ${surface.secondaryText}`}>
                        {group.label}
                      </span>
                      <span className={`text-[13px] font-semibold tabular-nums ${surface.secondaryText}`}>
                        {isBalanceHidden
                          ? '••••••'
                          : group.dailyNet === 0
                            ? 'Rp 0'
                            : formatIDR(group.dailyNet, { showSign: true })}
                      </span>
                    </div>

                    <div className={`divide-y ${surface.divider}`}>
                      {group.items.map((tx) => {
                        const amountText = isBalanceHidden
                          ? 'Rp •••••'
                          : tx.type === 'transfer'
                            ? formatIDR(tx.amount)
                            : formatIDR(tx.type === 'expense' ? -tx.amount : tx.amount, {
                                showSign: true,
                              });
                        const amountColor =
                          tx.type === 'expense'
                            ? surface.primaryText
                            : tx.type === 'income'
                              ? 'text-[#16A34A]'
                              : surface.secondaryText;

                        const timeStr = tx.dateISO.slice(11, 16);
                        const subtitle =
                          tx.type === 'transfer' && tx.toWalletName
                            ? `${tx.walletName} → ${tx.toWalletName} · ${timeStr}`
                            : `${tx.categoryLabel} · ${timeStr}`;

                        return (
                          <button
                            key={tx.id}
                            type="button"
                            onClick={() => onSelectTransaction(tx)}
                            className={`flex w-full items-center justify-between gap-3 py-3 text-left transition-colors rounded-2xl -mx-2 px-2 ${
                              surface.isDarkSheet ? 'hover:bg-white/[0.06]' : 'hover:bg-neutral-50/80'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3.5">
                              <div
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
                              >
                                <AppIcon icon={tx.categoryEmoji} className="h-5 w-5" />
                              </div>
                              <div className="min-w-0">
                                <p className={`truncate text-[15px] font-semibold ${surface.primaryText}`}>
                                  {tx.title}
                                </p>
                                <p className={`mt-0.5 truncate text-xs font-medium ${surface.secondaryText}`}>
                                  {subtitle}
                                </p>
                              </div>
                            </div>

                            <span className={`shrink-0 text-[15px] font-bold tabular-nums ${amountColor}`}>
                              {amountText}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <TransactionFilterModal
        isOpen={filterModalOpen}
        initialFilter={filter}
        transactions={walletTransactions}
        wallets={wallets}
        hideWalletFilter
        onClose={() => setFilterModalOpen(false)}
        onApply={setFilter}
      />
    </motion.div>
  );
}

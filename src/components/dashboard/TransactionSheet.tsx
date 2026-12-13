import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  AppThemeMode,
  Transaction,
  TransactionType,
  Wallet,
} from '../../types/finance';
import { getLocalCurrentMonthKey, getLocalTodayDateKey } from '../../utils/datePicker';
import { formatIDR, groupTransactionsByDate } from '../../utils/formatters';
import { getTranslations } from '../../utils/i18n';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import {
  countActiveAdvancedFilters,
  createDefaultTransactionFilter,
  filterTransactions,
  formatMonthKeyLabel,
  getDatePeriodSummary,
  shiftMonthKey,
  type TransactionFilterState,
} from '../../utils/transactionFilters';
import { TransactionFilterModal } from '../modals/TransactionFilterModal';
import { AppIcon } from '../shared/AppIcon';

interface TransactionSheetProps {
  transactions: Transaction[];
  wallets?: Wallet[];
  isBalanceHidden: boolean;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  title?: string;
  embedded?: boolean;
  seamlessTop?: boolean;
  hideWalletFilter?: boolean;
  simpleMode?: boolean;
  onOpenDetail?: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export function TransactionSheet({
  transactions,
  wallets = [],
  isBalanceHidden,
  theme = 'duotone',
  language = 'Indonesia',
  title,
  embedded = false,
  seamlessTop = false,
  hideWalletFilter = false,
  simpleMode = false,
  onOpenDetail,
  onSelectTransaction,
}: TransactionSheetProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isDarkSheet = surface.isDarkSheet;
  const t = getTranslations(language).transactions;
  const isEn = language === 'English';
  const displayTitle = title ?? t.title;

  const PAGE_SIZE = 30;
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filter, setFilter] = useState<TransactionFilterState>(() =>
    createDefaultTransactionFilter()
  );
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [filter, simpleMode]);

  const advancedFilterCount = useMemo(
    () => countActiveAdvancedFilters(filter),
    [filter]
  );

  const filtered = useMemo(() => {
    if (simpleMode) {
      const q = filter.searchQuery.trim().toLowerCase();
      if (!q) return transactions;
      return transactions.filter(
        (tx) =>
          tx.title.toLowerCase().includes(q) ||
          tx.categoryLabel.toLowerCase().includes(q) ||
          tx.walletName.toLowerCase().includes(q) ||
          (tx.note && tx.note.toLowerCase().includes(q))
      );
    }
    return filterTransactions(transactions, filter);
  }, [transactions, filter, simpleMode]);

  const grouped = useMemo(
    () => groupTransactionsByDate(filtered, getLocalTodayDateKey()),
    [filtered]
  );

  const visibleGrouped = useMemo(() => {
    if (filtered.length <= visibleLimit) return grouped;
    const out: typeof grouped = [];
    let count = 0;
    for (const group of grouped) {
      if (count >= visibleLimit) break;
      const remaining = visibleLimit - count;
      if (group.items.length <= remaining) {
        out.push(group);
        count += group.items.length;
      } else {
        out.push({
          ...group,
          items: group.items.slice(0, remaining),
        });
        count += remaining;
      }
    }
    return out;
  }, [filtered.length, grouped, visibleLimit]);

  const remainingCount = Math.max(0, filtered.length - visibleLimit);

  const periodLabel = useMemo(() => getDatePeriodSummary(filter), [filter]);

  return (
    <section
      aria-label={displayTitle}
      className={
        embedded
          ? `flex-1 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheetEmbedded}`
          : seamlessTop
            ? 'flex-1 rounded-none lg:rounded-[30px] pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 bg-white text-neutral-900 shadow-none ring-0 lg:shadow-[0_-10px_40px_rgba(0,0,0,0.28)] lg:ring-1 lg:ring-black/[0.04]'
            : `flex-1 rounded-t-[30px] lg:rounded-[30px] pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`
      }
    >
      {/* Grabber Handle */}
      {!embedded && !seamlessTop && (
        <div className="flex justify-center pt-3 pb-1 lg:hidden">
          <div
            className={`h-1 w-9 rounded-full ${isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Sheet Header */}
      {simpleMode ? (
        <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-2">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setFilter((prev) => ({ ...prev, searchQuery: '' }));
            }}
            aria-label={searchOpen ? (isEn ? 'Close search' : 'Tutup pencarian') : isEn ? 'Search transactions' : 'Cari transaksi'}
            aria-expanded={searchOpen}
            data-testid="wallet-sheet-search-btn"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
              searchOpen ? surface.pillActive : surface.iconCircle
            }`}
          >
            {searchOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
          </button>

          <h2 className={`text-[17px] font-bold tracking-tight truncate ${surface.primaryText}`}>
            {displayTitle}
          </h2>

          <button
            type="button"
            onClick={onOpenDetail}
            aria-label={isEn ? 'Open card details & filters' : 'Buka detail & filter kartu'}
            data-testid="wallets-open-detail-btn"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${surface.iconCircle}`}
          >
            <ArrowUpRight className="h-[18px] w-[18px]" />
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-2">
            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              aria-label={isEn ? 'Filter transactions' : 'Filter transaksi'}
              data-testid="tx-open-filter-btn"
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                advancedFilterCount > 0 ? surface.pillActive : surface.iconCircle
              }`}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" />
              {advancedFilterCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-saku-lime"
                />
              )}
            </button>

            {/* Centered Title + Clean Monthly Period Switcher */}
            <div className="flex flex-col items-center min-w-0">
              <h2 className={`text-[17px] font-bold tracking-tight truncate ${surface.primaryText}`}>
                {displayTitle}
              </h2>
              {filter.dateMode === 'month' ? (
                <div className="mt-0.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFilter((prev) => ({
                        ...prev,
                        monthKey: shiftMonthKey(prev.monthKey, -1),
                      }))
                    }
                    aria-label={isEn ? 'Previous month' : 'Bulan sebelumnya'}
                    data-testid="tx-sheet-prev-month"
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${
                      isDarkSheet
                        ? 'text-white/55 hover:bg-white/10 hover:text-white'
                        : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900'
                    }`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterModalOpen(true)}
                    data-testid="tx-sheet-period-label"
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      isDarkSheet
                        ? 'text-white/65 hover:bg-white/10 hover:text-white'
                        : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
                    }`}
                  >
                    {formatMonthKeyLabel(filter.monthKey)}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFilter((prev) => ({
                        ...prev,
                        monthKey: shiftMonthKey(prev.monthKey, 1),
                      }))
                    }
                    aria-label={isEn ? 'Next month' : 'Bulan berikutnya'}
                    data-testid="tx-sheet-next-month"
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${
                      isDarkSheet
                        ? 'text-white/55 hover:bg-white/10 hover:text-white'
                        : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900'
                    }`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFilterModalOpen(true)}
                  data-testid="tx-sheet-period-label"
                  className={`mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isDarkSheet
                      ? 'text-white/65 hover:bg-white/10 hover:text-white'
                      : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
                  }`}
                >
                  {periodLabel}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) setFilter((prev) => ({ ...prev, searchQuery: '' }));
              }}
              aria-label={searchOpen ? (isEn ? 'Close search' : 'Tutup pencarian') : isEn ? 'Search transactions' : 'Cari transaksi'}
              aria-expanded={searchOpen}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                searchOpen ? surface.pillActive : surface.iconCircle
              }`}
            >
              {searchOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
            </button>
          </div>

          {/* Permanent Ultra-Clean Type Filter Strip */}
          <div
            data-testid="tx-permanent-type-filter"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-5 pt-0.5 pb-2.5"
          >
            {(
              [
                { id: 'all', label: t.all },
                { id: 'expense', label: t.expense },
                { id: 'income', label: t.income },
                { id: 'transfer', label: t.transfer },
              ] as Array<{ id: 'all' | TransactionType; label: string }>
            ).map((opt) => {
              const active = filter.type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`tx-type-pill-${opt.id}`}
                  aria-pressed={active}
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
        </>
      )}

      {/* Expandable Search Input */}
      {searchOpen && (
        <div className="px-5 pt-0.5 pb-3">
          <label htmlFor="tx-search" className="sr-only">
            {isEn ? 'Search transactions' : 'Cari transaksi'}
          </label>
          <input
            id="tx-search"
            type="search"
            value={filter.searchQuery}
            onChange={(e) => setFilter((prev) => ({ ...prev, searchQuery: e.target.value }))}
            placeholder={t.searchPlaceholder}
            autoFocus
            className={`h-11 w-full rounded-xl border px-3.5 text-sm focus:outline-none ${
              isDarkSheet
                ? 'border-white/15 bg-white/[0.08] text-white placeholder:text-white/45 focus:border-saku-lime'
                : 'border-neutral-200 bg-neutral-50 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white'
            }`}
          />
        </div>
      )}

      {/* Transaction List */}
      <div className="px-5 pt-1">
        {visibleGrouped.length === 0 ? (
          <div className="py-12 text-center">
            <p className={`text-sm font-semibold ${surface.primaryText}`}>
              {simpleMode
                ? isEn
                  ? 'No transactions yet'
                  : 'Belum ada transaksi'
                : isEn
                  ? `No transactions in ${periodLabel}`
                  : `Belum ada transaksi di ${periodLabel}`}
            </p>
            <p className={`mt-1 text-xs ${surface.secondaryText}`}>
              {filter.searchQuery || (!simpleMode && (filter.type !== 'all' || advancedFilterCount > 0))
                ? isEn
                  ? 'Try changing filters or search keywords.'
                  : 'Coba ubah filter atau kata kunci pencarian.'
                : isEn
                  ? 'Tap + Record to add your first transaction.'
                  : 'Ketuk + Catat untuk menambahkan transaksi pertamamu.'}
            </p>
            {!simpleMode && (filter.type !== 'all' || advancedFilterCount > 0 || filter.searchQuery) && (
              <button
                type="button"
                onClick={() => setFilter(createDefaultTransactionFilter())}
                className={`mt-4 inline-flex h-9 items-center rounded-full px-4 text-xs font-bold ${
                  isDarkSheet
                    ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                    : 'bg-[#0E1109] text-white hover:bg-neutral-800'
                }`}
              >
                {isEn
                  ? `Reset to ${formatMonthKeyLabel(getLocalCurrentMonthKey())}`
                  : `Reset ke ${formatMonthKeyLabel(getLocalCurrentMonthKey())}`}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {visibleGrouped.map((group) => (
              <div key={group.dateKey}>
                <div className="flex items-center justify-between pb-2">
                  <span className={`text-[13px] font-medium ${surface.secondaryText}`}>
                    {group.label}
                  </span>
                  <span className={`text-[13px] font-semibold tabular-nums ${surface.secondaryText}`}>
                    {isBalanceHidden
                      ? '••••••'
                      : group.dailyNet === 0
                        ? formatIDR(0)
                        : formatIDR(group.dailyNet, { showSign: true })}
                  </span>
                </div>

                <div className={`divide-y ${surface.divider}`}>
                  {group.items.map((tx) => {
                    const amountText = isBalanceHidden
                      ? '•••••'
                      : tx.type === 'transfer'
                        ? formatIDR(tx.amount)
                        : formatIDR(tx.type === 'expense' ? -tx.amount : tx.amount, {
                            showSign: true,
                          });

                    const amountColor =
                      tx.type === 'expense'
                        ? isDarkSheet
                          ? 'text-[#F87171]'
                          : 'text-[#DC2626]'
                        : tx.type === 'income'
                          ? isDarkSheet
                            ? 'text-[#4ADE80]'
                            : 'text-[#16A34A]'
                          : surface.primaryText;

                    const subtitle =
                      tx.type === 'transfer' && tx.toWalletName
                        ? `${tx.walletName} → ${tx.toWalletName}`
                        : `${tx.categoryLabel} · ${tx.walletName}`;

                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => onSelectTransaction(tx)}
                        className={`flex w-full items-center justify-between gap-3 py-3 text-left transition-colors -mx-2 px-2 rounded-2xl ${
                          isDarkSheet
                            ? 'hover:bg-white/[0.06] active:bg-white/[0.1]'
                            : 'hover:bg-neutral-50/80 active:bg-neutral-100/80'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                              isDarkSheet ? 'bg-white/[0.10] text-white/90' : 'bg-neutral-100 text-neutral-800'
                            }`}
                          >
                            <AppIcon icon={tx.categoryEmoji} className="h-5 w-5" strokeWidth={2} />
                            <span
                              aria-hidden="true"
                              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 ${
                                isDarkSheet ? 'border-[#171A12]' : 'border-white'
                              }`}
                              style={{ backgroundColor: tx.walletColor }}
                            />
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

            {remainingCount > 0 && (
              <div className="pt-1 pb-2 text-center">
                <button
                  type="button"
                  data-testid="tx-load-more-btn"
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${surface.pillInactive}`}
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>
                    {isEn
                      ? `Load ${Math.min(PAGE_SIZE, remainingCount)} more (${remainingCount} left)`
                      : `Muat ${Math.min(PAGE_SIZE, remainingCount)} lagi (${remainingCount} tersisa)`}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {!simpleMode && (
        <TransactionFilterModal
          isOpen={filterModalOpen}
          initialFilter={filter}
          transactions={transactions}
          wallets={wallets}
          hideWalletFilter={hideWalletFilter}
          onClose={() => setFilterModalOpen(false)}
          onApply={setFilter}
        />
      )}
    </section>
  );
}

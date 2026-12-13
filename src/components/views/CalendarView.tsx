import { ChevronLeft, ChevronRight, CreditCard, Plus, Repeat } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AppThemeMode,
  HomeShortcut,
  HomeShortcutAction,
  RecurringItem,
  Transaction,
  Wallet,
} from '../../types/finance';
import {
  buildCalendarMonthGrid,
  formatCalendarMonthTitle,
  formatShortDateKey,
  getLocalTodayDateKey,
} from '../../utils/datePicker';
import { buildMonthCalendarSummary, getCalendarDayAgenda } from '../../utils/financialCalendar';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';
import { SubViewFrame } from './MoreFeatureFrame';

interface CalendarViewProps {
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  wallets: Wallet[];
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  isBalanceHidden?: boolean;
  onBack: () => void;
  onSelectTransaction: (tx: Transaction) => void;
  onAddTransactionForDate: (dateKey: string) => void;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
}

const WEEKDAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function CalendarView({
  transactions,
  recurringItems,
  wallets,
  shortcuts,
  theme = 'dark',
  isBalanceHidden = false,
  onBack,
  onSelectTransaction,
  onAddTransactionForDate,
  onTogglePin,
}: CalendarViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const todayKey = getLocalTodayDateKey();

  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth0, setViewMonth0] = useState<number>(() => new Date().getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const cells = useMemo(
    () => buildCalendarMonthGrid(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const monthSummary = useMemo(
    () => buildMonthCalendarSummary(viewYear, viewMonth0, transactions, recurringItems, wallets),
    [viewYear, viewMonth0, transactions, recurringItems, wallets]
  );

  const agenda = useMemo(
    () => getCalendarDayAgenda(selectedDateKey, transactions, recurringItems, wallets),
    [selectedDateKey, transactions, recurringItems, wallets]
  );

  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w.shortName])), [wallets]);

  const shiftMonth = (delta: number) => {
    triggerHaptic('tap');
    const next = new Date(viewYear, viewMonth0 + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth0(next.getMonth());
  };

  const jumpToToday = () => {
    triggerHaptic('tap');
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth0(now.getMonth());
    setSelectedDateKey(getLocalTodayDateKey(now));
  };

  const mask = (v: string) => (isBalanceHidden ? '••••••' : v);

  const cardClass = surface.isDarkSheet
    ? 'border-white/[0.08] bg-[#181C12] text-white'
    : 'border-neutral-200/80 bg-white text-neutral-900 shadow-2xs';

  const isViewingTodayMonth =
    viewYear === new Date().getFullYear() && viewMonth0 === new Date().getMonth();

  return (
    <SubViewFrame
      title="Kalender Keuangan"
      pinAction="open_calendar"
      pinLabel="Kalender"
      pinEmoji="calendar"
      shortcuts={shortcuts}
      theme={theme}
      onBack={onBack}
      onTogglePin={onTogglePin}
      onHeaderAdd={() => onAddTransactionForDate(selectedDateKey)}
      headerAddLabel={`Catat transaksi tanggal ${formatShortDateKey(selectedDateKey)}`}
      headerAddTestId="calendar-header-add-btn"
      hero={
        <div
          className={`rounded-[26px] border p-4 ${
            surface.isLight
              ? 'border-neutral-200/80 bg-white text-neutral-900 shadow-sm'
              : 'border-white/10 bg-[#151910] text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Bulan sebelumnya"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                surface.isLight ? 'bg-neutral-100 hover:bg-neutral-200' : 'bg-white/10 hover:bg-white/15'
              }`}
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>

            <div className="text-center">
              <p data-testid="calendar-month-title" className="font-display text-base font-extrabold">
                {formatCalendarMonthTitle(viewYear, viewMonth0)}
              </p>
              {!isViewingTodayMonth && (
                <button
                  type="button"
                  onClick={jumpToToday}
                  className={`mt-0.5 text-[11px] font-bold ${
                    surface.isLight ? 'text-[#3F6212]' : 'text-saku-lime'
                  }`}
                >
                  Kembali ke Hari Ini
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Bulan berikutnya"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                surface.isLight ? 'bg-neutral-100 hover:bg-neutral-200' : 'bg-white/10 hover:bg-white/15'
              }`}
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-1.5 sm:gap-2">
            <div
              className={`rounded-2xl px-2.5 sm:px-3 py-2 ${
                surface.isLight ? 'bg-[#F5F6F3]' : 'bg-white/[0.06]'
              }`}
            >
              <p className={`text-[10px] font-medium ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                Masuk
              </p>
              <p className="mt-0.5 truncate text-[11px] sm:text-xs font-extrabold tracking-tight text-[#16A34A] tabular-nums">
                {mask(formatIDR(monthSummary.monthIncome))}
              </p>
            </div>
            <div
              className={`rounded-2xl px-2.5 sm:px-3 py-2 ${
                surface.isLight ? 'bg-[#F5F6F3]' : 'bg-white/[0.06]'
              }`}
            >
              <p className={`text-[10px] font-medium ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                Keluar
              </p>
              <p className="mt-0.5 truncate text-[11px] sm:text-xs font-extrabold tracking-tight text-[#F26D6D] tabular-nums">
                {mask(formatIDR(monthSummary.monthExpense))}
              </p>
            </div>
            <div
              className={`rounded-2xl px-2.5 sm:px-3 py-2 ${
                surface.isLight ? 'bg-[#F5F6F3]' : 'bg-white/[0.06]'
              }`}
            >
              <p className={`text-[10px] font-medium ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                Jadwal Rutin
              </p>
              <p className="mt-0.5 truncate text-[11px] sm:text-xs font-extrabold tracking-tight tabular-nums">
                {mask(formatIDR(monthSummary.monthScheduledBills))}
              </p>
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Calendar Grid */}
        <div className={`rounded-[24px] border p-3.5 ${cardClass}`}>
          <div className="grid grid-cols-7 gap-1 pb-2 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <span
                key={wd}
                className={`text-[11px] font-bold ${surface.secondaryText}`}
              >
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const info = monthSummary.days[cell.dateKey];
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  data-testid={`calendar-cell-${cell.dateKey}`}
                  onClick={() => {
                    triggerHaptic('tap');
                    setSelectedDateKey(cell.dateKey);
                    if (!cell.inMonth) {
                      const [y, m] = cell.dateKey.split('-').map(Number);
                      if (y && m) {
                        setViewYear(y);
                        setViewMonth0(m - 1);
                      }
                    }
                  }}
                  aria-label={`Tanggal ${formatShortDateKey(cell.dateKey)}`}
                  aria-pressed={isSelected}
                  className={`flex min-h-[48px] flex-col items-center justify-between rounded-2xl py-1.5 transition-colors ${
                    isSelected
                      ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                      : isToday
                        ? surface.isDarkSheet
                          ? 'bg-white/10 text-white ring-1 ring-saku-lime/70'
                          : 'bg-neutral-100 text-neutral-900 ring-1 ring-[#0E1109]'
                        : !cell.inMonth
                          ? surface.isDarkSheet
                            ? 'text-white/25 hover:bg-white/[0.04]'
                            : 'text-neutral-300 hover:bg-neutral-100'
                          : surface.isDarkSheet
                            ? 'text-white hover:bg-white/[0.06]'
                            : 'text-neutral-900 hover:bg-neutral-100'
                  }`}
                >
                  <span className="text-xs font-bold tabular-nums leading-none mt-0.5">
                    {cell.day}
                  </span>

                  <span className="flex h-2 items-center gap-0.5" aria-hidden="true">
                    {info && info.incomeTotal > 0 && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected ? 'bg-[#166534]' : 'bg-[#22C55E]'
                        }`}
                      />
                    )}
                    {info && info.expenseTotal > 0 && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected ? 'bg-[#991B1B]' : 'bg-[#F26D6D]'
                        }`}
                      />
                    )}
                    {info && info.dueBillsCount > 0 && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected ? 'bg-[#1D4ED8]' : 'bg-[#38BDF8]'
                        }`}
                      />
                    )}
                    {info && info.creditEventsCount > 0 && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected ? 'bg-[#92400E]' : 'bg-[#F59E0B]'
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className={`mt-3 flex flex-wrap items-center justify-center gap-3.5 border-t pt-2.5 text-[11px] ${
              surface.isDarkSheet ? 'border-white/[0.08]' : 'border-neutral-100'
            } ${surface.secondaryText}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> Masuk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F26D6D]" /> Keluar
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Tagihan Rutin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Kartu Kredit
            </span>
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className={`rounded-[24px] border p-4 ${cardClass}`}>
          <div className="flex items-center justify-between gap-2 pb-3">
            <div className="min-w-0">
              <p data-testid="calendar-agenda-date" className={`text-sm font-extrabold ${surface.primaryText}`}>
                {selectedDateKey === todayKey
                  ? `Hari ini · ${formatShortDateKey(selectedDateKey)}`
                  : formatShortDateKey(selectedDateKey)}
              </p>
              <p className={`text-xs tabular-nums ${surface.secondaryText}`}>
                {agenda.transactions.length} transaksi · {agenda.bills.length} jadwal rutin
                {agenda.creditEvents.length > 0 ? ` · ${agenda.creditEvents.length} kartu kredit` : ''}
              </p>
            </div>

            <button
              type="button"
              data-testid="calendar-add-on-date-btn"
              onClick={() => onAddTransactionForDate(selectedDateKey)}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-saku-lime px-3.5 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Catat</span>
            </button>
          </div>

          {agenda.bills.length > 0 && (
            <div className="mb-3 space-y-2">
              <p className={`text-[11px] font-bold uppercase tracking-wider ${surface.secondaryText}`}>
                Jadwal Tagihan / Rutin
              </p>
              {agenda.bills.map((bill) => (
                <div
                  key={bill.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 ${
                    surface.isDarkSheet ? 'bg-white/[0.05]' : 'bg-[#F5F6F3]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        surface.isDarkSheet ? 'bg-white/10 text-white' : 'bg-white text-neutral-800'
                      }`}
                    >
                      <AppIcon icon={bill.emoji} fallback="repeat" className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-xs font-bold ${surface.primaryText}`}>
                        {bill.title}
                      </p>
                      <p className={`text-[11px] ${surface.secondaryText}`}>
                        <Repeat className="mr-1 inline h-3 w-3" />
                        {bill.cycle} · {walletMap.get(bill.walletId) ?? 'Dompet'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-extrabold tabular-nums ${
                      bill.type === 'income' ? 'text-[#16A34A]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {mask(
                      formatIDR(bill.type === 'income' ? bill.amount : -bill.amount, {
                        showSign: true,
                      })
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}

          {agenda.creditEvents.length > 0 && (
            <div className="mb-3 space-y-2">
              <p className={`text-[11px] font-bold uppercase tracking-wider ${surface.secondaryText}`}>
                Jadwal Kartu Kredit
              </p>
              {agenda.creditEvents.map((ev) => (
                <div
                  key={ev.id}
                  data-testid={`calendar-credit-event-${ev.walletId}-${ev.eventKind}`}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 ${
                    surface.isDarkSheet ? 'bg-white/[0.05]' : 'bg-[#FFFBEB]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        surface.isDarkSheet
                          ? 'bg-[#F59E0B]/15 text-[#FBBF24]'
                          : 'bg-white text-[#D97706]'
                      }`}
                    >
                      <CreditCard className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-xs font-bold ${surface.primaryText}`}>
                        {ev.eventKind === 'statement'
                          ? `Cetak Tagihan · ${ev.walletName}`
                          : `Jatuh Tempo · ${ev.walletName}`}
                      </p>
                      <p className={`text-[11px] ${surface.secondaryText}`}>
                        {ev.eventKind === 'statement'
                          ? `Tutup buku tgl ${ev.dayOfMonth}`
                          : `Batas bayar tgl ${ev.dayOfMonth}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-extrabold tabular-nums ${
                        ev.eventKind === 'due' && ev.usedAmount > 0
                          ? 'text-[#F59E0B]'
                          : surface.primaryText
                      }`}
                    >
                      {ev.usedAmount > 0 ? mask(formatIDR(ev.usedAmount)) : 'Rp 0'}
                    </p>
                    {ev.creditLimit > 0 && (
                      <p className={`text-[10px] tabular-nums ${surface.secondaryText}`}>
                        Limit {mask(formatIDR(ev.creditLimit))}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {agenda.transactions.length > 0 ? (
            <div className={`divide-y ${surface.divider}`}>
              {agenda.transactions.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onSelectTransaction(tx)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                        surface.isDarkSheet ? 'bg-white/[0.08] text-white' : 'bg-[#F3F4F0] text-neutral-800'
                      }`}
                    >
                      <AppIcon icon={tx.categoryEmoji} className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-bold ${surface.primaryText}`}>
                        {tx.title}
                      </p>
                      <p className={`truncate text-xs ${surface.secondaryText}`}>
                        {tx.categoryLabel} · {tx.walletName} · {tx.dateISO.slice(11, 16)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 text-sm font-extrabold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-[#16A34A]'
                        : tx.type === 'expense'
                          ? 'text-[#F26D6D]'
                          : surface.primaryText
                    }`}
                  >
                    {isBalanceHidden
                      ? '•••••'
                      : tx.type === 'transfer'
                        ? formatIDR(tx.amount)
                        : formatIDR(tx.type === 'expense' ? -tx.amount : tx.amount, {
                            showSign: true,
                          })}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            agenda.bills.length === 0 &&
            agenda.creditEvents.length === 0 && (
              <div
                className={`rounded-2xl py-5 text-center ${
                  surface.isDarkSheet ? 'bg-white/[0.03]' : 'bg-[#F7F8F5]'
                }`}
              >
                <p className={`text-xs font-semibold ${surface.secondaryText}`}>
                  Belum ada catatan transaksi di tanggal ini.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </SubViewFrame>
  );
}

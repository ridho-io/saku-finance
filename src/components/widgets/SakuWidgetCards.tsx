import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Gauge,
  Repeat,
  ShoppingCart,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { WidgetThemeMode } from '../../types/finance';
import { formatShortDateKey } from '../../utils/datePicker';
import { formatIDR } from '../../utils/formatters';
import type { LiveWidgetSnapshot, WidgetId } from '../../utils/widgets';
import { AppIcon } from '../shared/AppIcon';

interface WidgetCardProps {
  id: WidgetId;
  snapshot: LiveWidgetSnapshot;
  widgetTheme: WidgetThemeMode;
  language?: 'Indonesia' | 'English';
  isBalanceHidden?: boolean;
  onAction?: (id: WidgetId) => void;
}

export function SakuWidgetCard({
  id,
  snapshot,
  widgetTheme,
  language = 'Indonesia',
  isBalanceHidden = false,
  onAction,
}: WidgetCardProps) {
  const isEn = language === 'English';
  const isDark = widgetTheme === 'dark';

  const maskMoney = (amount: number) => (isBalanceHidden ? 'Rp ••••••' : formatIDR(amount));

  const shellCls = isDark
    ? 'bg-[#151910] text-white ring-1 ring-white/[0.1] shadow-sm'
    : 'bg-white text-neutral-900 ring-1 ring-black/[0.06] shadow-xs';

  const mutedCls = isDark ? 'text-[#9EA496]' : 'text-neutral-500';
  const chipCls = isDark ? 'bg-white/[0.08] text-white/85' : 'bg-neutral-100 text-neutral-600';
  const ctaCls = isDark
    ? 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
    : 'bg-[#0E1109] text-white hover:bg-[#1E2317]';

  if (id === 'nw') {
    return (
      <button
        type="button"
        onClick={() => onAction?.('nw')}
        data-testid="saku-widget-nw"
        className={`flex h-full min-h-[146px] w-full flex-col justify-between rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] ${shellCls}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${chipCls}`}>
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
          <span className={`truncate text-[11px] font-semibold ${mutedCls}`}>
            {isEn ? 'Net worth' : 'Kekayaan bersih'}
          </span>
        </div>

        <div className="my-auto py-2">
          <p className="text-[20px] sm:text-[22px] font-black tracking-tight tabular-nums leading-tight break-words">
            {maskMoney(snapshot.netWorth)}
          </p>
        </div>

        <div className={`flex items-center justify-between text-[11px] font-semibold tabular-nums ${mutedCls}`}>
          <span>
            {snapshot.walletCount} {isEn ? 'wallets' : 'dompet'}
          </span>
          {snapshot.assetTotal > 0 && (
            <span className={isDark ? 'text-saku-lime' : 'text-emerald-600'}>
              +{isEn ? 'Assets' : 'Aset'}
            </span>
          )}
        </div>
      </button>
    );
  }

  if (id === 'sp') {
    return (
      <button
        type="button"
        onClick={() => onAction?.('sp')}
        data-testid="saku-widget-sp"
        className={`flex h-full min-h-[146px] w-full flex-col justify-between rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] ${shellCls}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${chipCls}`}>
            <ShoppingCart className="h-3.5 w-3.5" />
          </span>
          <span className={`truncate text-[11px] font-semibold ${mutedCls}`}>
            {isEn ? 'Spent this month' : 'Pengeluaran'}
          </span>
        </div>

        {snapshot.hasMonthSpending ? (
          <>
            <div className="my-auto py-2">
              <p className="text-[20px] sm:text-[22px] font-black tracking-tight tabular-nums leading-tight break-words">
                {maskMoney(snapshot.monthlyExpense)}
              </p>
            </div>
            <p className={`text-[11px] font-semibold tabular-nums ${mutedCls}`}>
              {snapshot.monthTxCount} {isEn ? 'transactions' : 'transaksi'}
            </p>
          </>
        ) : (
          <div className="mt-2 space-y-2">
            <p className="text-[13px] font-bold leading-snug">
              {isEn ? 'No spending yet this month' : 'Belum ada belanja bulan ini'}
            </p>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isEn ? 'A fresh month' : 'Awal bulan bersih'}
            </span>
          </div>
        )}
      </button>
    );
  }

  if (id === 'sf') {
    return (
      <button
        type="button"
        onClick={() => onAction?.('sf')}
        data-testid="saku-widget-sf"
        className={`flex h-full min-h-[146px] w-full flex-col justify-between rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] ${shellCls}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${chipCls}`}>
            <Gauge className="h-3.5 w-3.5" />
          </span>
          <span className={`truncate text-[11px] font-semibold ${mutedCls}`}>
            {isEn ? 'Safe to spend' : 'Aman belanja'}
          </span>
        </div>

        {snapshot.hasBudgetConfigured ? (
          <>
            <div className="my-auto py-2">
              <p
                className={`text-[20px] sm:text-[22px] font-black tracking-tight tabular-nums leading-tight ${
                  isDark ? 'text-saku-lime' : 'text-neutral-900'
                }`}
              >
                {maskMoney(snapshot.dailySafeSpend)}
                <span className={`text-xs font-bold ${mutedCls}`}>
                  {isEn ? '/day' : '/hr'}
                </span>
              </p>
            </div>
            <p className={`text-[11px] font-semibold tabular-nums ${mutedCls}`}>
              {isEn ? 'Left' : 'Sisa'} {maskMoney(snapshot.remainingBudget)}
            </p>
          </>
        ) : (
          <div className="mt-2 space-y-2.5">
            <p className="text-[12px] font-semibold leading-snug">
              {isEn ? 'Set a monthly budget in Saku' : 'Atur anggaran bulanan di Saku'}
            </p>
            <span
              className={`inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold ${ctaCls}`}
            >
              {isEn ? 'Set budget' : 'Atur anggaran'}
            </span>
          </div>
        )}
      </button>
    );
  }

  if (id === 'nd') {
    const due = snapshot.nextDue;
    return (
      <button
        type="button"
        onClick={() => onAction?.('nd')}
        data-testid="saku-widget-nd"
        className={`flex h-full min-h-[146px] w-full flex-col justify-between rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] ${shellCls}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${chipCls}`}>
            {due ? <AppIcon icon={due.emoji} fallback="repeat" className="h-4 w-4" /> : <Repeat className="h-3.5 w-3.5" />}
          </span>
          {due ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                isDark ? 'bg-saku-lime text-[var(--saku-accent-fg)]' : 'bg-neutral-900 text-white'
              }`}
            >
              {due.countdownLabel}
            </span>
          ) : (
            <span className={`text-[11px] font-semibold ${mutedCls}`}>
              {isEn ? 'Next due' : 'Tagihan'}
            </span>
          )}
        </div>

        {due ? (
          <div className="mt-2">
            <p className="truncate text-sm font-extrabold leading-tight">{due.title}</p>
            <p className="mt-1 text-[18px] font-black tracking-tight tabular-nums leading-tight">
              {maskMoney(due.amount)}
            </p>
            <p className={`mt-1 text-[11px] font-medium ${mutedCls}`}>
              {isEn ? 'Due' : 'Jatuh tempo'} {formatShortDateKey(due.nextDueDateISO, language, true)}
            </p>
          </div>
        ) : (
          <div className="mt-2 space-y-2">
            <p className="text-[12px] font-semibold leading-snug">
              {isEn ? 'No upcoming bills scheduled' : 'Belum ada tagihan rutin aktif'}
            </p>
            <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold ${ctaCls}`}>
              {isEn ? 'Add bill' : 'Tambah tagihan'}
            </span>
          </div>
        )}
      </button>
    );
  }

  if (id === 'wl') {
    const wallet = snapshot.primaryWallet;
    return (
      <button
        type="button"
        onClick={() => onAction?.('wl')}
        data-testid="saku-widget-wl"
        className={`flex w-full flex-col justify-between gap-3 rounded-[24px] p-4 text-left transition-transform active:scale-[0.98] ${shellCls}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${chipCls}`}>
              <CreditCard className="h-3.5 w-3.5" />
            </span>
            <span className={`truncate text-xs font-semibold ${mutedCls}`}>
              {wallet
                ? `${wallet.name} · ${isEn ? 'Remaining limit' : 'Sisa anggaran'}`
                : isEn
                  ? 'Remaining limit'
                  : 'Dompet & Sisa Limit'}
            </span>
          </div>
          {snapshot.hasBudgetConfigured && (
            <span className="text-xs font-extrabold tabular-nums">
              {snapshot.budgetUsedPct}%
            </span>
          )}
        </div>

        {wallet ? (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[22px] font-black tracking-tight tabular-nums leading-none">
                {maskMoney(wallet.balance)}
              </p>
              <p className={`mt-1 text-[11px] font-medium tabular-nums ${mutedCls}`}>
                {snapshot.hasBudgetConfigured
                  ? `${isEn ? 'Budget left' : 'Sisa limit'}: ${maskMoney(snapshot.remainingBudget)}`
                  : `${snapshot.walletCount} ${isEn ? 'active wallets' : 'dompet aktif'}`}
              </p>
            </div>
            {!snapshot.hasBudgetConfigured && (
              <span className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold ${ctaCls}`}>
                {isEn ? 'Set budget' : 'Atur anggaran'}
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">
              {isEn ? 'Add a wallet in Saku' : 'Tambah dompet pertamamu di Saku'}
            </p>
            <span className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold ${ctaCls}`}>
              {isEn ? 'Add wallet' : 'Tambah dompet'}
            </span>
          </div>
        )}

        {snapshot.hasBudgetConfigured && (
          <div className={`h-2 w-full overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-neutral-100'}`}>
            <div
              className={`h-full rounded-full ${
                snapshot.budgetUsedPct >= 100
                  ? 'bg-[#F26D6D]'
                  : snapshot.budgetUsedPct >= 80
                    ? 'bg-amber-400'
                    : 'bg-saku-lime'
              }`}
              style={{ width: `${snapshot.budgetUsedPct}%` }}
            />
          </div>
        )}
      </button>
    );
  }

  // id === 'cf' (2x2 large cashflow & savings goal)
  const netFlow = snapshot.monthlyIncome - snapshot.monthlyExpense;
  return (
    <button
      type="button"
      onClick={() => onAction?.('cf')}
      data-testid="saku-widget-cf"
      className={`flex w-full flex-col justify-between gap-3.5 rounded-[26px] p-4 text-left transition-transform active:scale-[0.98] ${shellCls}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${chipCls}`}>
            <Target className="h-3.5 w-3.5" />
          </span>
          <span className={`text-xs font-semibold ${mutedCls}`}>
            {isEn ? 'Monthly Cashflow & Goal' : 'Arus Kas & Target Bulan Ini'}
          </span>
        </div>
        <span
          className={`text-xs font-extrabold tabular-nums ${
            netFlow >= 0
              ? isDark
                ? 'text-saku-lime'
                : 'text-emerald-600'
              : 'text-[#F26D6D]'
          }`}
        >
          {isBalanceHidden ? '••••' : formatIDR(netFlow, { showSign: true })}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className={`rounded-2xl p-3 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F6F7F4]'}`}>
          <div className={`flex items-center gap-1 text-[11px] font-semibold ${mutedCls}`}>
            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
            <span>{isEn ? 'Income' : 'Masuk'}</span>
          </div>
          <p className="mt-1 text-sm font-black tabular-nums">
            {maskMoney(snapshot.monthlyIncome)}
          </p>
        </div>

        <div className={`rounded-2xl p-3 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F6F7F4]'}`}>
          <div className={`flex items-center gap-1 text-[11px] font-semibold ${mutedCls}`}>
            <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
            <span>{isEn ? 'Expense' : 'Keluar'}</span>
          </div>
          <p className="mt-1 text-sm font-black tabular-nums">
            {maskMoney(snapshot.monthlyExpense)}
          </p>
        </div>
      </div>

      {snapshot.featuredGoal ? (
        <div className={`rounded-2xl p-3 ${isDark ? 'bg-white/[0.05]' : 'bg-[#F6F7F4]'}`}>
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="truncate">{snapshot.featuredGoal.title}</span>
            <span className="tabular-nums">{snapshot.featuredGoalPct}%</span>
          </div>
          <div className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-neutral-200'}`}>
            <div
              className="h-full rounded-full bg-saku-lime"
              style={{ width: `${snapshot.featuredGoalPct}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className={`text-xs font-medium ${mutedCls}`}>
            {isEn ? 'Track a savings goal here' : 'Tambahkan target tabungan untuk pantau progres'}
          </p>
          <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold ${ctaCls}`}>
            {isEn ? 'Add goal' : 'Buat target'}
          </span>
        </div>
      )}
    </button>
  );
}

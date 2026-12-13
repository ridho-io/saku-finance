import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutGrid,
  List,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  Repeat,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CATEGORIES } from '../../data/mockFinance';
import type { NewRecurringInput } from '../../hooks/usePrototypeFinance';
import type { NotificationSyncResult } from '../../services/localNotifications';
import type {
  AppThemeMode,
  HomeShortcut,
  HomeShortcutAction,
  RecurringCycle,
  RecurringItem,
  Wallet,
} from '../../types/finance';
import { getLocalTodayDateKey } from '../../utils/datePicker';
import { formatIDR } from '../../utils/formatters';
import {
  calculateLoanSimulation,
  computeAnnualizedRecurringTotal,
  computeNextThreeDueDates,
  type LoanCalculationMethod,
  type LoanInterestScheme,
  type LoanPurpose,
} from '../../utils/loanCalculator';
import {
  formatLocalYMD,
  formatShortIndoDate,
  type ScheduledBillReminder,
} from '../../utils/recurringReminders';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { triggerHaptic } from '../../utils/haptics';
import { ICON_KEY_LABELS, RECURRING_ICON_KEYS } from '../../utils/iconRegistry';
import { AppIcon } from '../shared/AppIcon';
import { BottomSelectModal, BottomSelectTrigger } from '../shared/BottomSelectModal';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';

interface SubscriptionsViewProps {
  items: RecurringItem[];
  wallets: Wallet[];
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  remindersEnabled: boolean;
  notificationSync: NotificationSyncResult | null;
  onBack: () => void;
  onAdd: (input: NewRecurringInput) => void;
  onUpdateItem: (
    id: string,
    patch: Partial<
      Pick<
        RecurringItem,
        | 'title'
        | 'amount'
        | 'type'
        | 'cycle'
        | 'nextDueDateISO'
        | 'categoryId'
        | 'walletId'
        | 'emoji'
        | 'autoLog'
        | 'cardColor'
        | 'note'
      >
    >
  ) => void;
  onToggleActive: (id: string) => void;
  onSkipCycle: (id: string) => void;
  onDelete: (id: string) => void;
  onLogNow: (item: RecurringItem, advanceSchedule?: boolean) => void;
  onToggleReminders: () => void;
  onTestReminder: (
    reminder?: ScheduledBillReminder
  ) => Promise<{ ok: boolean; title: string; body: string }>;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
}

const CARD_COLORS = [
  '#EF4444',
  '#16A34A',
  '#2563EB',
  '#7C3AED',
  '#EA580C',
  '#0D9488',
  '#14170F',
];

const RECURRING_PRESETS: Array<{ title: string; emoji: string; type: 'expense' | 'income'; categoryId: string; amount: number; color: string }> = [
  { title: 'Kos / Sewa', emoji: 'home', type: 'expense', categoryId: 'bills', amount: 1800000, color: '#EF4444' },
  { title: 'Internet Wi-Fi', emoji: 'wifi', type: 'expense', categoryId: 'bills', amount: 349000, color: '#2563EB' },
  { title: 'Listrik PLN', emoji: 'zap', type: 'expense', categoryId: 'bills', amount: 250000, color: '#EA580C' },
  { title: 'Spotify / Musik', emoji: 'music', type: 'expense', categoryId: 'entertainment', amount: 54990, color: '#16A34A' },
  { title: 'Netflix', emoji: 'film', type: 'expense', categoryId: 'entertainment', amount: 120000, color: '#EF4444' },
  { title: 'Gaji Bulanan', emoji: 'salary', type: 'income', categoryId: 'salary', amount: 8500000, color: '#2563EB' },
];

function daysBetweenLocalYMD(targetISO: string, baseISO: string = getLocalTodayDateKey()): number {
  const [y1, m1, d1] = baseISO.split('-').map(Number);
  const [y2, m2, d2] = targetISO.split('-').map(Number);
  const t1 = new Date(y1 || 2026, (m1 || 1) - 1, d1 || 1).getTime();
  const t2 = new Date(y2 || 2026, (m2 || 1) - 1, d2 || 1).getTime();
  return Math.round((t2 - t1) / 86400000);
}

function formatDueBadge(item: RecurringItem): string {
  if (!item.isActive) return 'Dijeda';
  const diff = daysBetweenLocalYMD(item.nextDueDateISO);
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Besok';
  if (diff > 1) return `${diff} hari lagi`;
  return `Lewat ${Math.abs(diff)} hr`;
}

export function SubscriptionsView({
  items,
  wallets,
  shortcuts,
  theme = 'dark',
  remindersEnabled,
  notificationSync,
  onBack,
  onAdd,
  onUpdateItem,
  onToggleActive,
  onSkipCycle,
  onDelete,
  onLogNow,
  onToggleReminders,
  onTestReminder,
  onTogglePin,
}: SubscriptionsViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isPinned = shortcuts.some((s) => s.action === 'open_subscriptions');

  const defaultTomorrow = useMemo(() => {
    const d = new Date(2026, 10, 30);
    return formatLocalYMD(d);
  }, []);

  const [viewMode, setViewMode] = useState<'carousel' | 'list'>('carousel');
  const [filter, setFilter] = useState<'all' | 'expense' | 'income' | 'paused'>('all');
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  // Add Menu & Sub-flows
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [rutinWizardOpen, setRutinWizardOpen] = useState(false);
  const [ccWizardOpen, setCcWizardOpen] = useState(false);
  const [loanCalcOpen, setLoanCalcOpen] = useState(false);

  const [testAlert, setTestAlert] = useState<{ title: string; body: string } | null>(null);
  const [loggedId, setLoggedId] = useState<string | null>(null);

  const activeExpenses = items.filter((i) => i.isActive && i.type === 'expense');
  const activeIncomes = items.filter((i) => i.isActive && i.type === 'income');
  const pausedItems = items.filter((i) => !i.isActive);

  const monthlyOut = activeExpenses.reduce((sum, i) => sum + i.amount, 0);
  const monthlyIn = activeIncomes.reduce((sum, i) => sum + i.amount, 0);
  const scheduledMap = new Map((notificationSync?.scheduled ?? []).map((r) => [r.itemId, r]));
  const scheduledCount = notificationSync?.scheduled.length ?? 0;

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        if (filter === 'expense') return item.isActive && item.type === 'expense';
        if (filter === 'income') return item.isActive && item.type === 'income';
        if (filter === 'paused') return !item.isActive;
        return true;
      }),
    [items, filter]
  );

  const safeIdx = filteredItems.length > 0 ? Math.min(carouselIdx, filteredItems.length - 1) : 0;
  const focusedItem = filteredItems[safeIdx] ?? null;
  const detailItem = items.find((i) => i.id === selectedDetailId) ?? null;

  const walletById = (id: string) => wallets.find((w) => w.id === id) ?? wallets[0];

  const cardClass = surface.isDarkSheet
    ? 'border-white/[0.08] bg-[#1D2017] text-white'
    : 'border-neutral-200/80 bg-white text-neutral-900 shadow-2xs';

  const handleLogWithFeedback = (item: RecurringItem) => {
    onLogNow(item, true);
    setLoggedId(item.id);
    window.setTimeout(() => setLoggedId((curr) => (curr === item.id ? null : curr)), 1800);
  };

  return (
    <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-5xl">
      {/* Top Canvas Header */}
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
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 max-w-[50%] truncate font-display text-[17px] font-bold tracking-tight ${surface.topTitleText}`}
          >
            Rutin &amp; Cicilan
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="pin-subview-open_subscriptions"
              onClick={() => onTogglePin('open_subscriptions', 'Rutin', 'repeat')}
              aria-label={isPinned ? 'Lepas dari Beranda' : 'Sematkan ke Beranda'}
              aria-pressed={isPinned}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                isPinned ? 'bg-saku-lime text-[var(--saku-accent-fg)]' : surface.headerButton
              }`}
            >
              <Pin className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setAddMenuOpen(true)}
              data-testid="toggle-add-recurring"
              aria-label="Tambah jadwal rutin atau cicilan"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                surface.isLight
                  ? 'bg-[#0E1109] text-white hover:bg-neutral-800'
                  : 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
              }`}
            >
              <Plus className="h-5 w-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Hero Summary */}
        <div className="mt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className={`text-xs font-medium ${surface.topMutedText}`}>
                Keluar rutin bulan ini
              </p>
              <p
                className={`mt-1 font-display text-[32px] sm:text-[36px] font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums ${surface.topTitleText}`}
              >
                {formatIDR(monthlyOut)}
              </p>
            </div>
            {monthlyIn > 0 && (
              <div className="text-right shrink-0">
                <p className={`text-xs font-medium ${surface.topMutedText}`}>Masuk rutin</p>
                <p
                  className={`mt-1 font-display text-base font-bold whitespace-nowrap tabular-nums ${surface.topAccentText}`}
                >
                  +{formatIDR(monthlyIn)}
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <p
              data-testid="h1-reminder-status-badge"
              className={`min-w-0 truncate text-xs ${surface.topMutedText}`}
            >
              {activeExpenses.length} tagihan ·{' '}
              {remindersEnabled ? `${scheduledCount} pengingat H-1` : 'H-1 nonaktif'}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const res = await onTestReminder(notificationSync?.scheduled[0]);
                  setTestAlert({ title: res.title, body: res.body });
                }}
                data-testid="test-bill-notification-btn"
                className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-bold transition-colors ${
                  surface.isLight
                    ? 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200'
                    : 'bg-white/10 text-saku-lime hover:bg-white/15'
                }`}
              >
                <BellRing className="h-3 w-3" />
                <span>Uji H-1</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={remindersEnabled}
                aria-label="Aktifkan pengingat tagihan H-1"
                onClick={onToggleReminders}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  remindersEnabled
                    ? 'bg-saku-lime'
                    : surface.isLight
                      ? 'bg-neutral-300'
                      : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
                    remindersEnabled ? 'translate-x-5 bg-[#0E1109]' : 'translate-x-0 bg-white'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Sheet */}
      <div
        className={`flex-1 rounded-t-[30px] lg:rounded-[30px] px-5 lg:px-6 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
      >
        <div className="mb-3 flex justify-center lg:hidden">
          <div
            className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
            aria-hidden="true"
          />
        </div>

        {/* Test Notification Alert */}
        {testAlert && (
          <div
            role="status"
            data-testid="bill-notification-preview"
            className={`mb-3 flex items-start justify-between gap-3 rounded-2xl border border-saku-lime/60 p-3.5 ${
              surface.isDarkSheet ? 'bg-saku-lime/10 text-white' : 'bg-[#F7FEE7] text-[#0E1109]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0E1109] text-saku-lime">
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold">{testAlert.title}</p>
                <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>{testAlert.body}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTestAlert(null)}
              className={`shrink-0 text-xs font-bold ${surface.primaryText} hover:underline`}
            >
              Tutup
            </button>
          </div>
        )}

        {/* Clean Underline Filter Tabs + View Switch */}
        <div
          className={`mb-4 flex items-center justify-between gap-2 border-b pb-1 ${
            surface.isDarkSheet ? 'border-white/10' : 'border-neutral-200/80'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
            {(
              [
                { id: 'all', label: 'Semua', count: items.length },
                { id: 'expense', label: 'Keluar', count: activeExpenses.length },
                { id: 'income', label: 'Masuk', count: activeIncomes.length },
                { id: 'paused', label: 'Jeda', count: pausedItems.length },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setCarouselIdx(0);
                  }}
                  className={`relative pb-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? surface.isDarkSheet
                        ? 'text-saku-lime'
                        : 'text-neutral-900'
                      : `${surface.secondaryText} hover:opacity-90`
                  }`}
                >
                  <span>{tab.label}</span>{' '}
                  <span className="opacity-60 tabular-nums">{tab.count}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 -bottom-1 h-0.5 rounded-full ${
                        surface.isDarkSheet ? 'bg-saku-lime' : 'bg-[#0E1109]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className={`mb-1 flex items-center gap-0.5 rounded-full p-0.5 shrink-0 ${surface.pillTrack}`}>
            <button
              type="button"
              data-testid="rutin-view-carousel"
              aria-label="Tampilan karusel"
              aria-pressed={viewMode === 'carousel'}
              onClick={() => setViewMode('carousel')}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                viewMode === 'carousel' ? surface.pillActive : surface.secondaryText
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-testid="rutin-view-list"
              aria-label="Tampilan daftar"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                viewMode === 'list' ? surface.pillActive : surface.secondaryText
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Empty State */}
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
              <AppIcon icon="repeat" className="h-7 w-7" />
            </div>
            <p className={`mt-4 text-base font-extrabold ${surface.primaryText}`}>Belum ada jadwal</p>
            <p className={`mt-1 max-w-xs text-xs leading-relaxed ${surface.secondaryText}`}>
              Catat langganan, kos, cicilan kartu kredit, atau simulasi pinjaman bank.
            </p>
            <button
              type="button"
              onClick={() => setAddMenuOpen(true)}
              className={`mt-5 inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold transition-transform active:scale-95 ${
                surface.isDarkSheet
                  ? 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                  : 'bg-[#0E1109] text-white hover:bg-neutral-800'
              }`}
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </div>
        ) : viewMode === 'carousel' && focusedItem ? (
          /* CAROUSEL VIEW matching Screenshot_20261204-220900 */
          <div className="space-y-4">
            {/* Swipeable Colored Card Track */}
            <div className="relative">
              <div className="flex items-center justify-center gap-2">
                {filteredItems.length > 1 && (
                  <button
                    type="button"
                    aria-label="Kartu sebelumnya"
                    onClick={() =>
                      setCarouselIdx((i) => (i - 1 + filteredItems.length) % filteredItems.length)
                    }
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${surface.pillInactive}`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                <motion.div
                  key={focusedItem.id}
                  initial={{ opacity: 0.75, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  drag={filteredItems.length > 1 ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.2}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -45 || info.velocity.x < -300) {
                      setCarouselIdx((i) => (i + 1) % filteredItems.length);
                    } else if (info.offset.x > 45 || info.velocity.x > 300) {
                      setCarouselIdx((i) => (i - 1 + filteredItems.length) % filteredItems.length);
                    }
                  }}
                  onClick={() => setSelectedDetailId(focusedItem.id)}
                  role="button"
                  tabIndex={0}
                  data-testid={`rutin-carousel-card-${focusedItem.id}`}
                  style={{ background: focusedItem.cardColor || '#1D4ED8' }}
                  className="relative overflow-hidden flex w-full max-w-[290px] cursor-pointer flex-col items-center justify-between rounded-[26px] px-5 py-5 text-center text-white shadow-md select-none"
                >
                  <SubtleCardMotif variant={2} />
                  <div className="relative z-10 flex w-full items-center justify-between">
                    <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-bold">
                      {formatDueBadge(focusedItem)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {focusedItem.kindTag && focusedItem.kindTag !== 'rutin' && (
                        <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                          {focusedItem.kindTag}
                        </span>
                      )}
                      {focusedItem.autoLog && (
                        <span
                          title="Lunas otomatis aktif"
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/18"
                        >
                          <Repeat className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 my-3.5 flex flex-col items-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/18 text-white">
                      <AppIcon icon={focusedItem.emoji} fallback="repeat" className="h-7 w-7" />
                    </div>
                    <h3 className="mt-3 text-base font-extrabold tracking-tight">{focusedItem.title}</h3>
                    <p className="mt-0.5 text-xl font-black tabular-nums">
                      {focusedItem.type === 'income' ? '+' : ''}
                      {formatIDR(focusedItem.amount)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-white/75">
                      {walletById(focusedItem.walletId)?.shortName ?? 'Dompet'} · {focusedItem.cycle}
                      {typeof focusedItem.totalInstallments === 'number' &&
                        ` · ${focusedItem.paidInstallments ?? 0}/${focusedItem.totalInstallments} bln`}
                    </p>
                  </div>

                  <span className="relative z-10 text-[11px] font-medium text-white/70">
                    Ketuk untuk detail →
                  </span>
                </motion.div>

                {filteredItems.length > 1 && (
                  <button
                    type="button"
                    aria-label="Kartu berikutnya"
                    onClick={() => setCarouselIdx((i) => (i + 1) % filteredItems.length)}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${surface.pillInactive}`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Dots */}
              {filteredItems.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {filteredItems.map((it, idx) => (
                    <button
                      key={it.id}
                      type="button"
                      aria-label={`Pilih ${it.title}`}
                      onClick={() => setCarouselIdx(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === safeIdx
                          ? surface.isDarkSheet
                            ? 'w-5 bg-saku-lime'
                            : 'w-5 bg-[#0E1109]'
                          : surface.isDarkSheet
                            ? 'w-1.5 bg-white/25'
                            : 'w-1.5 bg-neutral-300'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Focused "Bayar" Schedule Panel */}
            <div className={`rounded-[22px] border p-4 ${cardClass}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: focusedItem.cardColor || '#1D4ED8' }}
                  />
                  <span className={`text-xs font-bold uppercase tracking-wider ${surface.secondaryText}`}>
                    {focusedItem.type === 'income' ? 'Jadwal Masuk' : 'Bayar'}
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="rutin-open-detail-btn"
                  onClick={() => setSelectedDetailId(focusedItem.id)}
                  className={`inline-flex items-center gap-0.5 text-xs font-bold ${surface.accentTextOnSurface} hover:underline`}
                >
                  <span>Detail</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <p className={`text-base font-extrabold ${surface.primaryText}`}>
                  {formatDueBadge(focusedItem)}
                </p>
                <p className={`text-base font-black tabular-nums ${surface.primaryText}`}>
                  {formatIDR(focusedItem.amount)}
                </p>
              </div>

              {/* Horizontal 3-Date Stepper •───○───○ */}
              <div className="mt-4">
                <div className="grid grid-cols-3 gap-2">
                  {computeNextThreeDueDates(focusedItem.nextDueDateISO, focusedItem.cycle).map(
                    (chip, idx) => (
                      <div key={chip.iso} className="relative flex flex-col items-center text-center">
                        <div className="relative flex w-full items-center justify-center">
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className={`absolute right-1/2 left-0 h-[2px] ${
                                surface.isDarkSheet ? 'bg-white/15' : 'bg-neutral-200'
                              }`}
                            />
                          )}
                          {idx < 2 && (
                            <span
                              aria-hidden="true"
                              className={`absolute left-1/2 right-0 h-[2px] ${
                                surface.isDarkSheet ? 'bg-white/15' : 'bg-neutral-200'
                              }`}
                            />
                          )}
                          <span
                            className={`relative z-10 h-3 w-3 rounded-full border-2 ${
                              idx === 0
                                ? 'border-saku-lime bg-saku-lime'
                                : surface.isDarkSheet
                                  ? 'border-white/35 bg-[#1D2017]'
                                  : 'border-neutral-300 bg-white'
                            }`}
                          />
                        </div>
                        <span
                          className={`mt-1.5 text-[11px] font-bold tabular-nums ${
                            idx === 0 ? surface.primaryText : surface.secondaryText
                          }`}
                        >
                          {chip.dayNumber} {chip.monthYearShort}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className={`mt-4 flex items-center justify-between gap-2 border-t pt-3 ${surface.divider}`}>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(focusedItem.autoLog)}
                    aria-label="Catat otomatis"
                    onClick={() => onUpdateItem(focusedItem.id, { autoLog: !focusedItem.autoLog })}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      focusedItem.autoLog
                        ? 'bg-saku-lime'
                        : surface.isDarkSheet
                          ? 'bg-white/15'
                          : 'bg-neutral-200'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full transition-transform ${
                        focusedItem.autoLog ? 'translate-x-5 bg-[#0E1109]' : 'translate-x-0 bg-white'
                      }`}
                    />
                  </button>
                  <span className={`text-xs font-semibold ${surface.primaryText}`}>Catat otomatis</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleLogWithFeedback(focusedItem)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{loggedId === focusedItem.id ? 'Tercatat!' : 'Tandai Dibayar'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* LIST VIEW */
          <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3.5 lg:space-y-0">
            {filteredItems.map((item) => {
              const reminder = scheduledMap.get(item.id);
              const w = walletById(item.walletId);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 transition-opacity ${
                    item.isActive
                      ? cardClass
                      : surface.isDarkSheet
                        ? 'border-white/[0.05] bg-white/[0.03] opacity-60'
                        : 'border-neutral-100 bg-neutral-50 opacity-65'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDetailId(item.id)}
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        style={{ backgroundColor: item.cardColor || '#1D4ED8' }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs"
                      >
                        <AppIcon icon={item.emoji} fallback="repeat" className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-extrabold ${surface.primaryText}`}>
                          {item.title}
                        </p>
                        <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>
                          {w?.shortName ?? 'Dompet'} · {item.cycle} ·{' '}
                          {formatShortIndoDate(reminder?.dueDateISO ?? item.nextDueDateISO)}
                        </p>
                        {reminder && remindersEnabled && (
                          <p
                            className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${surface.accentTextOnSurface}`}
                          >
                            <BellRing className="h-3 w-3 shrink-0" />
                            <span>
                              {reminder.isDueTomorrow
                                ? 'Pengingat H-1 hari ini · Besok'
                                : reminder.isDueToday
                                  ? 'Jatuh tempo hari ini'
                                  : `Pengingat H-1: ${formatShortIndoDate(reminder.notifyDateISO)}`}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                    <p
                      className={`text-sm font-extrabold tabular-nums shrink-0 ${
                        item.type === 'income'
                          ? surface.accentTextOnSurface
                          : surface.primaryText
                      }`}
                    >
                      {item.type === 'income' ? '+' : '-'}
                      {formatIDR(item.amount)}
                    </p>
                  </button>

                  <div
                    className={`mt-3 flex items-center justify-between gap-2 border-t pt-3 ${surface.divider}`}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLogWithFeedback(item)}
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-saku-lime px-3.5 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{loggedId === item.id ? 'Tercatat!' : 'Tandai Dibayar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDetailId(item.id)}
                        className={`h-8.5 rounded-full px-3 text-xs font-bold ${surface.pillInactive}`}
                      >
                        Detail
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Hapus ${item.title}`}
                      className={`flex h-8.5 w-8.5 items-center justify-center rounded-full ${
                        surface.isDarkSheet
                          ? 'text-white/50 hover:bg-red-500/15 hover:text-red-400'
                          : 'text-neutral-400 hover:bg-red-50 hover:text-red-600'
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* "+" Action Sheet Menu matching Screenshot_20261204-220318 */}
      <BottomSheetPortal
        isOpen={addMenuOpen}
        title="Tambah"
        theme={theme}
        onClose={() => setAddMenuOpen(false)}
      >
        <div className="space-y-2.5 pb-4">
          <button
            type="button"
            data-testid="rutin-menu-rutin"
            onClick={() => {
              setAddMenuOpen(false);
              setRutinWizardOpen(true);
            }}
            className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors ${cardClass}`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-saku-lime text-[var(--saku-accent-fg)]">
              <Repeat className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Rutin</p>
              <p className={`text-xs ${surface.secondaryText}`}>
                Langganan, kos, tagihan, atau gaji berulang
              </p>
            </div>
            <ChevronRight className="h-4 w-4 opacity-50" />
          </button>

          <button
            type="button"
            data-testid="rutin-menu-cc"
            onClick={() => {
              setAddMenuOpen(false);
              setCcWizardOpen(true);
            }}
            className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors ${cardClass}`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-400">
              <CreditCard className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Cicilan kartu kredit</p>
              <p className={`text-xs ${surface.secondaryText}`}>
                Pecah transaksi jadi cicilan bulanan + pantau sisa tenor
              </p>
            </div>
            <ChevronRight className="h-4 w-4 opacity-50" />
          </button>

          <button
            type="button"
            data-testid="rutin-menu-loan"
            onClick={() => {
              setAddMenuOpen(false);
              setLoanCalcOpen(true);
            }}
            className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors ${cardClass}`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400">
              <Building2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Pinjaman bank &amp; Simulasi KPR</p>
              <p className={`text-xs ${surface.secondaryText}`}>
                Hitung bunga anuitas/flat, floating rate, &amp; simpan jadwal
              </p>
            </div>
            <ChevronRight className="h-4 w-4 opacity-50" />
          </button>
        </div>
      </BottomSheetPortal>

      {/* 5-Step Tambah Rutin Wizard */}
      <TambahRutinWizardModal
        isOpen={rutinWizardOpen}
        wallets={wallets}
        defaultDueDate={defaultTomorrow}
        theme={theme}
        onClose={() => setRutinWizardOpen(false)}
        onSave={(input) => {
          onAdd(input);
          setRutinWizardOpen(false);
          setCarouselIdx(0);
        }}
      />

      {/* 3-Step Cicilan Kartu Kredit Wizard */}
      <CreditCardInstallmentWizardModal
        isOpen={ccWizardOpen}
        wallets={wallets}
        defaultDueDate={defaultTomorrow}
        theme={theme}
        onClose={() => setCcWizardOpen(false)}
        onSave={(input) => {
          onAdd(input);
          setCcWizardOpen(false);
          setCarouselIdx(0);
        }}
      />

      {/* Hitung Cicilan Bank Loan Calculator */}
      <BankLoanCalculatorModal
        isOpen={loanCalcOpen}
        wallets={wallets}
        defaultDueDate={defaultTomorrow}
        theme={theme}
        onClose={() => setLoanCalcOpen(false)}
        onSaveAsLoan={(input) => {
          onAdd(input);
          setLoanCalcOpen(false);
          setCarouselIdx(0);
        }}
      />

      {/* Rutin Detail Modal */}
      {detailItem && (
        <RutinDetailModal
          item={detailItem}
          wallets={wallets}
          theme={theme}
          onClose={() => setSelectedDetailId(null)}
          onLogNow={() => handleLogWithFeedback(detailItem)}
          onSkipCycle={() => onSkipCycle(detailItem.id)}
          onUpdate={(patch) => onUpdateItem(detailItem.id, patch)}
          onToggleActive={() => onToggleActive(detailItem.id)}
          onDelete={() => {
            onDelete(detailItem.id);
            setSelectedDetailId(null);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- SHARED BOTTOM SHEET PORTAL ---------------- */
function BottomSheetPortal({
  isOpen,
  title,
  theme = 'dark',
  onClose,
  children,
}: {
  isOpen: boolean;
  title: string;
  theme?: AppThemeMode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const surface = getThemeSurfaceTokens(theme);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const node = (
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
              />
            </div>
            <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-2">
              <h2 className="font-display text-lg font-extrabold tracking-tight">{title}</h2>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={`Tutup ${title}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-safe">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  if (typeof document === 'undefined') return node;
  return createPortal(node, document.body);
}

/* ---------------- 5-STEP TAMBAH RUTIN WIZARD ---------------- */
function TambahRutinWizardModal({
  isOpen,
  wallets,
  defaultDueDate,
  theme,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  wallets: Wallet[];
  defaultDueDate: string;
  theme: AppThemeMode;
  onClose: () => void;
  onSave: (input: NewRecurringInput) => void;
}) {
  const surface = getThemeSurfaceTokens(theme);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [emoji, setEmoji] = useState('repeat');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [cycle, setCycle] = useState<RecurringCycle>('Bulanan');
  const [dueDateISO, setDueDateISO] = useState(defaultDueDate);
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('bills');
  const [autoLog, setAutoLog] = useState(false);
  const [cardColor, setCardColor] = useState('#2563EB');
  const [errorMsg, setErrorMsg] = useState('');

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const resetAndClose = () => {
    setStep(1);
    setErrorMsg('');
    onClose();
  };

  const amountVal = Number(amountText.replace(/\D/g, '')) || 0;
  const nextThree = useMemo(() => computeNextThreeDueDates(dueDateISO, cycle), [dueDateISO, cycle]);

  const handleNext = () => {
    setErrorMsg('');
    if (step === 2) {
      if (!title.trim()) {
        setErrorMsg('Masukkan nama tagihan atau pemasukan terlebih dahulu.');
        return;
      }
      if (amountVal <= 0) {
        setErrorMsg('Masukkan nominal lebih dari Rp 0.');
        return;
      }
    }
    if (step < 5) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5);
    } else {
      onSave({
        title: title.trim(),
        amount: amountVal,
        type: txType,
        cycle,
        nextDueDateISO: dueDateISO,
        categoryId,
        walletId: walletId || wallets[0]?.id || '',
        emoji,
        autoLog,
        cardColor,
        kindTag: 'rutin',
        note: note.trim() || undefined,
      });
      setStep(1);
      setTitle('');
      setAmountText('');
      setNote('');
    }
  };

  const filteredCategories = CATEGORIES.filter((c) => c.type === txType);

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          data-testid="rutin-wizard-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-black/75"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
            className={`relative z-10 flex h-full max-h-full sm:h-auto sm:max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
              surface.isDarkSheet
                ? 'bg-[#14170F] text-white border border-white/10'
                : 'bg-white text-neutral-900'
            }`}
          >
            {/* Wizard Header + Progress Bar */}
            <div className="px-5 pt-4 pb-3 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => (step > 1 ? setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5) : resetAndClose())}
                  aria-label={step > 1 ? 'Langkah sebelumnya' : 'Tutup'}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${surface.iconCircle}`}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className={`text-xs font-bold ${surface.secondaryText}`}>
                  Langkah {step} dari 5
                </span>
                <button
                  type="button"
                  onClick={resetAndClose}
                  aria-label="Tutup wizard rutin"
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${surface.iconCircle}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full transition-colors ${
                      idx <= step
                        ? 'bg-saku-lime'
                        : surface.isDarkSheet
                          ? 'bg-white/15'
                          : 'bg-neutral-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Step Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2 pb-6 space-y-4">
              {step === 1 && (
                <div className="space-y-3">
                  <h2 className="font-display text-xl font-extrabold">Pilih jenis rutin</h2>
                  <p className={`text-xs ${surface.secondaryText}`}>
                    Tentukan apakah ini tagihan rutin yang keluar atau pemasukan rutin setiap periode.
                  </p>
                  <div className="space-y-2.5 pt-2">
                    {(
                      [
                        {
                          id: 'expense',
                          title: 'Pengeluaran Rutin',
                          desc: 'Kos, listrik, Wi-Fi, asuransi, atau langganan',
                          emoji: 'bills',
                        },
                        {
                          id: 'income',
                          title: 'Pemasukan Rutin',
                          desc: 'Gaji bulanan, uang saku, atau dividen tetap',
                          emoji: 'salary',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = txType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTxType(opt.id);
                            setCategoryId(opt.id === 'income' ? 'salary' : 'bills');
                          }}
                          className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                            active
                              ? 'border-saku-lime bg-saku-lime/10 ring-1 ring-saku-lime'
                              : surface.isDarkSheet
                                ? 'border-white/10 bg-white/[0.04]'
                                : 'border-neutral-200 bg-neutral-50'
                          }`}
                        >
                          <span
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                              surface.isDarkSheet
                                ? 'bg-black/20 text-saku-lime'
                                : 'bg-[#0E1109] text-saku-lime'
                            }`}
                          >
                            <AppIcon icon={opt.emoji} className="h-6 w-6" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold">{opt.title}</p>
                            <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>{opt.desc}</p>
                          </div>
                          {active && <Check className={`h-5 w-5 shrink-0 ${surface.accentTextOnSurface}`} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5">
                  <h2 className="font-display text-xl font-extrabold">Detail &amp; nominal</h2>
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                    {RECURRING_PRESETS.filter((p) => p.type === txType).map((preset) => (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() => {
                          setTitle(preset.title);
                          setEmoji(preset.emoji);
                          setAmountText(String(preset.amount));
                          setCategoryId(preset.categoryId);
                          setCardColor(preset.color);
                          setErrorMsg('');
                        }}
                        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold ${surface.pillInactive}`}
                      >
                        <AppIcon icon={preset.emoji} className="h-3.5 w-3.5 shrink-0" />
                        <span>{preset.title}</span>
                      </button>
                    ))}
                  </div>

                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                    {RECURRING_ICON_KEYS.map((iconKey) => (
                      <button
                        key={iconKey}
                        type="button"
                        aria-label={`Pilih ikon ${ICON_KEY_LABELS[iconKey]}`}
                        onClick={() => setEmoji(iconKey)}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          emoji === iconKey
                            ? 'bg-saku-lime text-[var(--saku-accent-fg)] ring-2 ring-saku-lime'
                            : surface.isDarkSheet
                              ? 'bg-white/10 text-white/80'
                              : 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        <AppIcon icon={iconKey} className="h-5 w-5" />
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setErrorMsg('');
                    }}
                    data-testid="rutin-wizard-title"
                    placeholder={txType === 'income' ? 'Nama pemasukan (mis. Gaji)' : 'Nama tagihan (mis. Kos)'}
                    className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
                  />

                  <input
                    type="text"
                    inputMode="numeric"
                    value={amountText}
                    onChange={(e) => {
                      setAmountText(e.target.value.replace(/\D/g, ''));
                      setErrorMsg('');
                    }}
                    data-testid="rutin-wizard-amount"
                    placeholder="Nominal (Rp)"
                    className={`h-12 w-full rounded-2xl border px-3.5 text-base font-extrabold tabular-nums focus:outline-none ${inputClass}`}
                  />

                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Catatan singkat (opsional)"
                    className={`h-11 w-full rounded-2xl border px-3.5 text-sm focus:outline-none ${inputClass}`}
                  />
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-extrabold">Jadwal berulang</h2>
                  <div>
                    <span className={`block text-xs font-semibold mb-2 ${surface.secondaryText}`}>
                      Siklus pengulangan
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Bulanan', 'Akhir Bulan', 'Mingguan', 'Tahunan'] as RecurringCycle[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCycle(c)}
                          className={`h-10 rounded-xl text-xs font-bold transition-colors ${
                            cycle === c ? surface.pillActive : surface.pillInactive
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-due-date"
                      className={`block text-xs font-semibold mb-1.5 ${surface.secondaryText}`}
                    >
                      Tanggal mulai / jatuh tempo berikutnya
                    </label>
                    <input
                      id="wizard-due-date"
                      type="date"
                      value={dueDateISO}
                      onChange={(e) => setDueDateISO(e.target.value)}
                      className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-bold focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div
                    className={`rounded-2xl border p-3.5 ${
                      surface.isDarkSheet ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'
                    }`}
                  >
                    <p className={`text-xs font-bold mb-2.5 ${surface.secondaryText}`}>
                      Tiga tanggal berikutnya
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {nextThree.map((chip) => (
                        <div
                          key={chip.iso}
                          className={`flex flex-col items-center rounded-xl py-2.5 px-2 text-center ${
                            surface.isDarkSheet ? 'bg-white/[0.06]' : 'bg-white border border-neutral-200'
                          }`}
                        >
                          <span className="text-[10px] font-semibold opacity-65">
                            {chip.weekdayShort}
                          </span>
                          <span className="text-lg font-black tabular-nums leading-tight">
                            {chip.dayNumber}
                          </span>
                          <span className="text-[10px] font-bold opacity-75">
                            {chip.monthYearShort}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-extrabold">Dompet &amp; otomatisasi</h2>

                  <div>
                    <span className={`block text-xs font-semibold mb-2 ${surface.secondaryText}`}>
                      Pilih dompet
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {wallets.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setWalletId(w.id)}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold ${
                            walletId === w.id
                              ? 'border-saku-lime bg-saku-lime/15'
                              : surface.isDarkSheet
                                ? 'border-white/10 bg-white/[0.04]'
                                : 'border-neutral-200 bg-neutral-50'
                          }`}
                        >
                          <AppIcon icon={w.emoji} fallback="card" className="h-4 w-4 shrink-0" />
                          <span className="truncate">{w.shortName}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className={`block text-xs font-semibold mb-2 ${surface.secondaryText}`}>
                      Kategori
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {filteredCategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategoryId(cat.id)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                            categoryId === cat.id ? surface.pillActive : surface.pillInactive
                          }`}
                        >
                          <AppIcon icon={cat.emoji} className="h-3.5 w-3.5 shrink-0" />
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      surface.isDarkSheet ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold">Lunas otomatis</p>
                      <p className={`text-xs ${surface.secondaryText}`}>
                        Tandai siap dicatat otomatis saat tanggal jatuh tempo tiba
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoLog}
                      onClick={() => setAutoLog((v) => !v)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        autoLog ? 'bg-saku-lime' : surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-300'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-[#0E1109] transition-transform ${
                          autoLog ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-extrabold">Cek dulu sebelum simpan</h2>

                  <div
                    className="rounded-2xl p-4 text-white shadow-md"
                    style={{ background: cardColor }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-white">
                        <AppIcon icon={emoji} fallback="repeat" className="h-6 w-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-extrabold">{title}</p>
                        <p className="text-sm font-bold opacity-90 tabular-nums">
                          {formatIDR(amountVal)} · {cycle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className={`block text-xs font-semibold mb-2 ${surface.secondaryText}`}>
                      Warna kartu
                    </span>
                    <div className="flex items-center gap-2.5">
                      {CARD_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Pilih warna ${c}`}
                          onClick={() => setCardColor(c)}
                          style={{ backgroundColor: c }}
                          className={`h-8 w-8 rounded-full transition-transform ${
                            cardColor === c
                              ? `scale-110 ring-2 ring-saku-lime ring-offset-2 ${
                                  surface.isDarkSheet ? 'ring-offset-[#14170F]' : 'ring-offset-white'
                                }`
                              : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div
                    className={`divide-y rounded-2xl border px-4 ${
                      surface.isDarkSheet ? 'divide-white/10 border-white/10 bg-white/[0.04]' : 'divide-neutral-200 border-neutral-200 bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between py-2.5 text-xs">
                      <span className={surface.secondaryText}>Tipe &amp; Judul</span>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className={`font-bold ${surface.accentTextOnSurface} hover:underline`}
                      >
                        Ubah
                      </button>
                    </div>
                    <div className="flex items-center justify-between py-2.5 text-xs">
                      <span className={surface.secondaryText}>
                        Jadwal: {cycle} · {formatShortIndoDate(dueDateISO)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className={`font-bold ${surface.accentTextOnSurface} hover:underline`}
                      >
                        Ubah
                      </button>
                    </div>
                    <div className="flex items-center justify-between py-2.5 text-xs">
                      <span className={surface.secondaryText}>
                        Dompet: {wallets.find((w) => w.id === walletId)?.shortName ?? 'Dompet'} · {autoLog ? 'Otomatis' : 'Manual'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className={`font-bold ${surface.accentTextOnSurface} hover:underline`}
                      >
                        Ubah
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p role="alert" className="text-xs font-semibold text-rose-400">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="px-5 pt-2 pb-4 pb-safe shrink-0">
              <button
                type="button"
                data-testid="rutin-wizard-next"
                onClick={handleNext}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
              >
                <span>{step < 5 ? 'Lanjut' : 'Simpan Rutin'}</span>
                {step < 5 ? <ArrowRight className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

/* ---------------- 3-STEP CICILAN KARTU KREDIT WIZARD ---------------- */
function CreditCardInstallmentWizardModal({
  isOpen,
  wallets,
  defaultDueDate,
  theme,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  wallets: Wallet[];
  defaultDueDate: string;
  theme: AppThemeMode;
  onClose: () => void;
  onSave: (input: NewRecurringInput) => void;
}) {
  const surface = getThemeSurfaceTokens(theme);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [totalText, setTotalText] = useState('');
  const [tenorMonths, setTenorMonths] = useState(6);
  const [monthlyInterestPct, setMonthlyInterestPct] = useState('0');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [dueDateISO, setDueDateISO] = useState(defaultDueDate);
  const [cardColor, setCardColor] = useState('#2563EB');
  const [errorMsg, setErrorMsg] = useState('');
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) setWalletPickerOpen(false);
  }, [isOpen]);

  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];
  const totalAmount = Number(totalText.replace(/\D/g, '')) || 0;
  const rate = Math.max(0, Number(monthlyInterestPct) || 0);
  const monthlyPayment =
    totalAmount > 0
      ? Math.round(totalAmount / tenorMonths + totalAmount * (rate / 100))
      : 0;

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const handleNext = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!title.trim() || totalAmount <= 0) {
        setErrorMsg('Isi nama barang/cicilan dan total nominal lebih dari Rp 0.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    onSave({
      title: `Cicilan · ${title.trim()}`,
      amount: monthlyPayment,
      type: 'expense',
      cycle: 'Bulanan',
      nextDueDateISO: dueDateISO,
      categoryId: 'bills',
      walletId: walletId || wallets[0]?.id || '',
      emoji: 'card',
      cardColor,
      kindTag: 'cicilan',
      totalInstallments: tenorMonths,
      note: `Tenor ${tenorMonths} bln · Bunga ${rate}%/bln`,
    });
    setStep(1);
    setTitle('');
    setTotalText('');
  };

  return (
    <>
      <BottomSheetPortal
        isOpen={isOpen}
        title={`Cicilan Kartu Kredit (${step}/3)`}
        theme={theme}
        onClose={onClose}
      >
      <div className="space-y-4 pb-4">
        {step === 1 && (
          <>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrorMsg('');
              }}
              placeholder="Nama transaksi / barang (mis. iPhone 16)"
              className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
            />
            <input
              type="text"
              inputMode="numeric"
              value={totalText}
              onChange={(e) => {
                setTotalText(e.target.value.replace(/\D/g, ''));
                setErrorMsg('');
              }}
              placeholder="Total nominal cicilan (Rp)"
              className={`h-12 w-full rounded-2xl border px-3.5 text-base font-extrabold tabular-nums focus:outline-none ${inputClass}`}
            />
            <div>
              <span className={`block text-xs font-semibold mb-1.5 ${surface.secondaryText}`}>
                Pilih tenor (bulan)
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {[3, 6, 12, 18, 24].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTenorMonths(m)}
                    className={`h-9 rounded-xl text-xs font-bold tabular-nums ${
                      tenorMonths === m ? surface.pillActive : surface.pillInactive
                    }`}
                  >
                    {m}x
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className={`block text-xs font-semibold mb-1.5 ${surface.secondaryText}`}>
                Bunga per bulan (%)
              </span>
              <div className="flex gap-2">
                {['0', '0.5', '1.25', '1.99'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setMonthlyInterestPct(r)}
                    className={`h-9 flex-1 rounded-xl text-xs font-bold ${
                      monthlyInterestPct === r ? surface.pillActive : surface.pillInactive
                    }`}
                  >
                    {r}%
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <span className={`block text-xs font-semibold mb-1.5 ${surface.secondaryText}`}>
                Kartu / Dompet pembayar
              </span>
              <BottomSelectTrigger
                testId="cc-installment-wallet-select"
                ariaLabel="Kartu atau Dompet pembayar"
                icon={selectedWallet?.emoji ?? 'card'}
                label={selectedWallet?.name ?? 'Pilih dompet'}
                theme={theme}
                onClick={() => setWalletPickerOpen(true)}
              />
            </div>
            <div>
              <span className={`block text-xs font-semibold mb-1.5 ${surface.secondaryText}`}>
                Jatuh tempo tagihan pertama
              </span>
              <input
                type="date"
                value={dueDateISO}
                onChange={(e) => setDueDateISO(e.target.value)}
                className={`h-11 w-full rounded-2xl border px-3 text-xs font-bold ${inputClass}`}
              />
            </div>
            <div className={`rounded-2xl border p-4 ${surface.isDarkSheet ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'}`}>
              <p className={`text-xs ${surface.secondaryText}`}>Cicilan per bulan</p>
              <p className={`mt-1 text-2xl font-black tabular-nums ${surface.accentTextOnSurface}`}>
                {formatIDR(monthlyPayment)} / bln
              </p>
              <p className={`mt-1 text-xs ${surface.secondaryText}`}>
                Total bayar {tenorMonths}×: {formatIDR(monthlyPayment * tenorMonths)}
              </p>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="rounded-2xl p-4 text-white" style={{ background: cardColor }}>
              <p className="text-xs font-semibold opacity-80">Cicilan {tenorMonths} bulan</p>
              <p className="mt-1 text-lg font-extrabold">{title}</p>
              <p className="mt-1 text-xl font-black tabular-nums">{formatIDR(monthlyPayment)} / bln</p>
            </div>
            <div className="flex items-center gap-2">
              {CARD_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCardColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-8 w-8 rounded-full ${cardColor === c ? 'ring-2 ring-saku-lime ring-offset-2' : ''}`}
                />
              ))}
            </div>
          </>
        )}

        {errorMsg && <p role="alert" className="text-xs font-semibold text-rose-400">{errorMsg}</p>}

        <div className="flex gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              className={`h-12 flex-1 rounded-full text-sm font-bold ${surface.pillInactive}`}
            >
              Kembali
            </button>
          )}
          <button
            type="button"
            onClick={handleNext}
            className="h-12 flex-1 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)]"
          >
            {step < 3 ? 'Lanjut' : 'Simpan Cicilan'}
          </button>
        </div>
        </div>
      </BottomSheetPortal>

      <BottomSelectModal
        isOpen={isOpen && walletPickerOpen}
        title="Pilih Kartu / Dompet"
        subtitle="Pilih sumber dana untuk cicilan kartu kredit"
        selectedValue={walletId}
        theme={theme}
        testId="cc-installment-wallet-picker-modal"
        options={wallets.map((w) => ({
          value: w.id,
          label: w.name,
          sublabel: formatIDR(w.balance),
          icon: w.emoji,
        }))}
        onSelect={(val) => setWalletId(val)}
        onClose={() => setWalletPickerOpen(false)}
      />
    </>
  );
}

/* ---------------- HITUNG CICILAN BANK LOAN CALCULATOR ---------------- */
function BankLoanCalculatorModal({
  isOpen,
  wallets,
  defaultDueDate,
  theme,
  onClose,
  onSaveAsLoan,
}: {
  isOpen: boolean;
  wallets: Wallet[];
  defaultDueDate: string;
  theme: AppThemeMode;
  onClose: () => void;
  onSaveAsLoan: (input: NewRecurringInput) => void;
}) {
  const surface = getThemeSurfaceTokens(theme);
  const [purpose, setPurpose] = useState<LoanPurpose>('kpr');
  const [assetPriceText, setAssetPriceText] = useState('650000000');
  const [dpText, setDpText] = useState('130000000');
  const [tenorYears, setTenorYears] = useState(15);
  const [method, setMethod] = useState<LoanCalculationMethod>('annuity');
  const [scheme, setScheme] = useState<LoanInterestScheme>('floating');
  const [promoRateText, setPromoRateText] = useState('5.5');
  const [promoYears, setPromoYears] = useState(3);
  const [floatingRateText, setFloatingRateText] = useState('11');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [showSchedule, setShowSchedule] = useState(false);
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);
  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      setWalletPickerOpen(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !walletPickerOpen) {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, walletPickerOpen, onClose]);

  const assetPrice = Number(assetPriceText.replace(/\D/g, '')) || 0;
  const downPayment = Number(dpText.replace(/\D/g, '')) || 0;
  const promoRatePercent = Math.max(0, Number(promoRateText) || 0);
  const floatingRatePercent = Math.max(0, Number(floatingRateText) || 0);

  const simulation = useMemo(
    () =>
      calculateLoanSimulation({
        purpose,
        assetPrice,
        downPayment,
        tenorYears,
        method,
        scheme,
        promoRatePercent,
        promoYears,
        floatingRatePercent,
      }),
    [purpose, assetPrice, downPayment, tenorYears, method, scheme, promoRatePercent, promoYears, floatingRatePercent]
  );

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const maxYearlyTotal = Math.max(1, ...simulation.yearlyBreakdown.map((y) => y.totalPaid));

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          data-testid="loan-calculator-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex h-full max-h-full sm:h-auto sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
              surface.isDarkSheet
                ? 'bg-[#14170F] text-white border border-white/10'
                : 'bg-white text-neutral-900'
            }`}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
              <div>
                <h2 className="font-display text-lg font-extrabold">Hitung cicilan</h2>
                <p className={`text-[11px] ${surface.secondaryText}`}>
                  Simulasi KPR, kendaraan, &amp; pinjaman bank
                </p>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup kalkulator pinjaman"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2 pb-6 space-y-4">
              {/* Purpose Pills */}
              <div className={`grid grid-cols-3 gap-1.5 rounded-full p-1 ${surface.isDarkSheet ? 'bg-white/[0.06]' : 'bg-neutral-100'}`}>
                {(
                  [
                    { id: 'kpr', label: 'KPR', icon: 'home' },
                    { id: 'kendaraan', label: 'Kendaraan', icon: 'car' },
                    { id: 'lainnya', label: 'Lainnya', icon: 'salary' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPurpose(p.id)}
                    className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold ${
                      purpose === p.id ? surface.pillActive : surface.secondaryText
                    }`}
                  >
                    <AppIcon icon={p.icon} className="h-3.5 w-3.5 shrink-0" />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className={`block text-[11px] font-semibold mb-1 ${surface.secondaryText}`}>
                    Harga / Plafon (Rp)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={assetPriceText}
                    onChange={(e) => setAssetPriceText(e.target.value.replace(/\D/g, ''))}
                    className={`h-10 w-full rounded-xl border px-3 text-xs font-bold tabular-nums focus:outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <span className={`block text-[11px] font-semibold mb-1 ${surface.secondaryText}`}>
                    Uang muka DP (Rp)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dpText}
                    onChange={(e) => setDpText(e.target.value.replace(/\D/g, ''))}
                    className={`h-10 w-full rounded-xl border px-3 text-xs font-bold tabular-nums focus:outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={surface.secondaryText}>Tenor pinjaman</span>
                  <span className="font-extrabold tabular-nums">{tenorYears} tahun ({tenorYears * 12} bln)</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={tenorYears}
                  onChange={(e) => setTenorYears(Number(e.target.value))}
                  style={{ accentColor: 'var(--color-saku-lime)' }}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="grid grid-cols-2 gap-1 rounded-xl p-1 bg-white/[0.06]">
                  {(
                    [
                      { id: 'annuity', label: 'Anuitas' },
                      { id: 'flat', label: 'Flat' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`h-9 rounded-lg text-[11px] font-bold ${
                        method === m.id ? surface.pillActive : surface.secondaryText
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl p-1 bg-white/[0.06]">
                  {(
                    [
                      { id: 'fixed', label: 'Fix' },
                      { id: 'tiered', label: 'Berjenjang' },
                      { id: 'floating', label: 'Float' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScheme(s.id)}
                      className={`h-9 rounded-lg text-[11px] font-bold ${
                        scheme === s.id ? surface.pillActive : surface.secondaryText
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className={`block text-[10px] font-semibold mb-1 ${surface.secondaryText}`}>
                    Bunga awal (%)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={promoRateText}
                    onChange={(e) => setPromoRateText(e.target.value)}
                    className={`h-9 w-full rounded-xl border px-2.5 text-xs font-bold tabular-nums focus:outline-none ${inputClass}`}
                  />
                </div>
                {scheme !== 'fixed' && (
                  <>
                    <div>
                      <span className={`block text-[10px] font-semibold mb-1 ${surface.secondaryText}`}>
                        Masa fix (thn)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={tenorYears}
                        value={promoYears}
                        onChange={(e) => setPromoYears(Math.max(1, Number(e.target.value) || 1))}
                        className={`h-9 w-full rounded-xl border px-2.5 text-xs font-bold tabular-nums focus:outline-none ${inputClass}`}
                      />
                    </div>
                    <div>
                      <span className={`block text-[10px] font-semibold mb-1 ${surface.secondaryText}`}>
                        Floating (%)
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        value={floatingRateText}
                        onChange={(e) => setFloatingRateText(e.target.value)}
                        className={`h-9 w-full rounded-xl border px-2.5 text-xs font-bold tabular-nums focus:outline-none ${inputClass}`}
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Simulation Summary Card */}
              <div className="rounded-2xl bg-[#1D2216] border border-saku-lime/25 p-4 text-white space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-white/65">Cicilan awal / bulan</span>
                  <span className="text-xs font-semibold text-saku-lime">
                    Pokok {formatIDR(simulation.principal)}
                  </span>
                </div>
                <p data-testid="loan-monthly-result" className="text-2xl font-black tabular-nums">
                  {formatIDR(simulation.initialMonthlyInstallment)}
                </p>

                {simulation.floatingMonthlyInstallment && simulation.floatingStartsAtMonth && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />
                    <span>
                      Mulai bulan ke-{simulation.floatingStartsAtMonth}, cicilan berubah menjadi{' '}
                      <strong className="tabular-nums">
                        {formatIDR(simulation.floatingMonthlyInstallment)}/bln
                      </strong>
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 text-[11px]">
                  <div>
                    <p className="text-white/55">Total bunga</p>
                    <p className="font-bold tabular-nums">{formatIDR(simulation.totalInterest)}</p>
                  </div>
                  <div>
                    <p className="text-white/55">Total bayar</p>
                    <p className="font-bold tabular-nums">{formatIDR(simulation.totalPayment)}</p>
                  </div>
                  <div>
                    <p className="text-white/55">Perkiraan lunas</p>
                    <p className="font-bold text-saku-lime">{simulation.payoffLabel}</p>
                  </div>
                </div>
              </div>

              {/* Yearly Pokok vs Bunga Chart */}
              {simulation.yearlyBreakdown.length > 0 && (
                <div className={`rounded-2xl border p-3.5 ${surface.isDarkSheet ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'}`}>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-extrabold">Porsi Pokok vs Bunga per Tahun</span>
                    <div className="flex items-center gap-2 text-[10px] font-semibold">
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-saku-lime" /> Pokok
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-amber-400" /> Bunga
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {simulation.yearlyBreakdown.slice(0, 8).map((y) => {
                      const pPct = (y.principalPaid / maxYearlyTotal) * 100;
                      const iPct = (y.interestPaid / maxYearlyTotal) * 100;
                      return (
                        <div key={y.year} className="flex items-center gap-2 text-[10px]">
                          <span className="w-8 font-bold opacity-70 tabular-nums">Th {y.year}</span>
                          <div
                            className={`flex h-2.5 flex-1 overflow-hidden rounded-full ${
                              surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-200'
                            }`}
                          >
                            <div className="bg-saku-lime" style={{ width: `${pPct}%` }} />
                            <div className="bg-amber-400" style={{ width: `${iPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Expandable Schedule */}
              {simulation.schedule.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowSchedule((v) => !v)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${surface.pillInactive}`}
                  >
                    <span>Jadwal angsuran bulanan ({simulation.totalMonths} bln)</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${showSchedule ? 'rotate-180' : ''}`} />
                  </button>
                  {showSchedule && (
                    <div
                      className={`mt-2 max-h-48 overflow-y-auto rounded-xl border text-[11px] divide-y ${
                        surface.isDarkSheet
                          ? 'border-white/10 divide-white/10'
                          : 'border-neutral-200 divide-neutral-200'
                      }`}
                    >
                      {simulation.schedule.slice(0, 24).map((row) => (
                        <div key={row.month} className="grid grid-cols-4 gap-1 px-3 py-1.5 tabular-nums">
                          <span className="font-bold">Bln {row.month}</span>
                          <span>{formatIDR(row.principal)}</span>
                          <span className={surface.isDarkSheet ? 'text-amber-300' : 'text-amber-700'}>
                            {formatIDR(row.interest)}
                          </span>
                          <span className="text-right font-bold">{formatIDR(row.installment)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <span className={`block text-xs font-semibold mb-1 ${surface.secondaryText}`}>
                  Dompet pembayaran
                </span>
                <BottomSelectTrigger
                  testId="loan-wallet-select"
                  ariaLabel="Dompet pembayaran"
                  icon={selectedWallet?.emoji ?? 'card'}
                  label={selectedWallet?.name ?? 'Pilih dompet'}
                  theme={theme}
                  className="h-10 rounded-xl"
                  onClick={() => setWalletPickerOpen(true)}
                />
              </div>
            </div>

            <div
              className={`px-5 pt-3 pb-4 pb-safe shrink-0 border-t ${
                surface.isDarkSheet ? 'border-white/10' : 'border-neutral-200/80'
              }`}
            >
              <button
                type="button"
                data-testid="loan-save-btn"
                disabled={simulation.initialMonthlyInstallment <= 0}
                onClick={() => {
                  const label =
                    purpose === 'kpr' ? 'Cicilan KPR' : purpose === 'kendaraan' ? 'Cicilan Kendaraan' : 'Pinjaman Bank';
                  onSaveAsLoan({
                    title: label,
                    amount: simulation.initialMonthlyInstallment,
                    type: 'expense',
                    cycle: 'Bulanan',
                    nextDueDateISO: defaultDueDate,
                    categoryId: 'bills',
                    walletId: walletId || wallets[0]?.id || '',
                    emoji: purpose === 'kpr' ? 'home' : purpose === 'kendaraan' ? 'car' : 'bank',
                    cardColor: '#7C3AED',
                    kindTag: 'pinjaman',
                    totalInstallments: simulation.totalMonths,
                    note: `${method === 'annuity' ? 'Anuitas' : 'Flat'} · Lunas ${simulation.payoffLabel}`,
                  });
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>Simpan sebagai pinjaman</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  const walletPicker = (
    <BottomSelectModal
      isOpen={isOpen && walletPickerOpen}
      title="Pilih Dompet Pembayaran"
      subtitle="Pilih sumber dana untuk angsuran pinjaman"
      selectedValue={walletId}
      theme={theme}
      testId="loan-wallet-picker-modal"
      options={wallets.map((w) => ({
        value: w.id,
        label: w.name,
        sublabel: formatIDR(w.balance),
        icon: w.emoji,
      }))}
      onSelect={(val) => setWalletId(val)}
      onClose={() => setWalletPickerOpen(false)}
    />
  );

  if (typeof document === 'undefined') {
    return (
      <>
        {modal}
        {walletPicker}
      </>
    );
  }
  return (
    <>
      {createPortal(modal, document.body)}
      {walletPicker}
    </>
  );
}

/* ---------------- RUTIN DETAIL MODAL ---------------- */
function RutinDetailModal({
  item,
  wallets,
  theme,
  onClose,
  onLogNow,
  onSkipCycle,
  onUpdate,
  onToggleActive,
  onDelete,
}: {
  item: RecurringItem;
  wallets: Wallet[];
  theme: AppThemeMode;
  onClose: () => void;
  onLogNow: () => void;
  onSkipCycle: () => void;
  onUpdate: (
    patch: Partial<
      Pick<
        RecurringItem,
        'title' | 'amount' | 'cycle' | 'nextDueDateISO' | 'walletId' | 'emoji' | 'autoLog' | 'cardColor'
      >
    >
  ) => void;
  onToggleActive: () => void;
  onDelete: () => void;
}) {
  const surface = getThemeSurfaceTokens(theme);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(item.title);
  const [editAmount, setEditAmount] = useState(String(item.amount));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [justPaid, setJustPaid] = useState(false);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const wallet = wallets.find((w) => w.id === item.walletId) ?? wallets[0];
  const yearlyTotal = computeAnnualizedRecurringTotal(item.amount, item.cycle);
  const nextThree = computeNextThreeDueDates(item.nextDueDateISO, item.cycle);

  const modal = (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
      role="dialog"
      aria-modal="true"
      data-testid="rutin-detail-modal"
    >
      <div onClick={handleDismiss} className="fixed inset-0 bg-black/75" />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        className={`relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
          surface.isDarkSheet ? 'bg-[#171A12] text-white border border-white/10' : 'bg-white text-neutral-900'
        }`}
      >
        {/* Colored Top Banner */}
        <div
          style={{ background: item.cardColor || '#1D4ED8' }}
          className="shrink-0 px-5 pt-4 pb-5 text-white"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold">
              {formatDueBadge(item)}
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Tutup detail rutin"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/20 text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white">
              <AppIcon icon={item.emoji} fallback="repeat" className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold">{item.title}</h2>
              <p className="text-2xl font-black tabular-nums">
                {item.type === 'income' ? '+' : ''}
                {formatIDR(item.amount)}
                <span className="text-xs font-semibold opacity-80"> / {item.cycle}</span>
              </p>
              <p className="text-xs opacity-80">
                {wallet?.shortName ?? 'Dompet'} · Jatuh tempo {formatShortIndoDate(item.nextDueDateISO)}
              </p>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-safe space-y-4">
          {/* Primary Actions: Tandai Dibayar & Lewati sekali */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="rutin-detail-mark-paid"
              onClick={() => {
                onLogNow();
                setJustPaid(true);
                window.setTimeout(() => setJustPaid(false), 1800);
              }}
              className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)]"
            >
              <Check className="h-4 w-4" />
              <span>{justPaid ? 'Tercatat!' : 'Tandai Dibayar'}</span>
            </button>
            <button
              type="button"
              data-testid="rutin-detail-skip"
              onClick={onSkipCycle}
              className={`flex h-11 items-center justify-center gap-1.5 rounded-full text-xs font-bold ${surface.pillInactive}`}
            >
              <SkipForward className="h-4 w-4" />
              <span>Lewati sekali</span>
            </button>
          </div>

          {/* Info Metrics */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className={`rounded-2xl border p-3 ${surface.isDarkSheet ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'}`}>
              <p className={`text-[11px] ${surface.secondaryText}`}>Total per tahun</p>
              <p className="mt-0.5 text-sm font-extrabold tabular-nums">{formatIDR(yearlyTotal)}</p>
            </div>
            <div className={`rounded-2xl border p-3 ${surface.isDarkSheet ? 'border-white/10 bg-white/[0.04]' : 'border-neutral-200 bg-neutral-50'}`}>
              <p className={`text-[11px] ${surface.secondaryText}`}>Catat otomatis</p>
              <button
                type="button"
                onClick={() => onUpdate({ autoLog: !item.autoLog })}
                className={`mt-0.5 text-sm font-extrabold ${surface.accentTextOnSurface}`}
              >
                {item.autoLog ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          </div>

          {/* Upcoming 3 Dates */}
          <div>
            <p className={`text-xs font-bold mb-2 ${surface.secondaryText}`}>3 jadwal berikutnya</p>
            <div className="grid grid-cols-3 gap-2">
              {nextThree.map((c) => (
                <div
                  key={c.iso}
                  className={`rounded-xl py-2 px-2 text-center ${
                    surface.isDarkSheet ? 'bg-white/[0.05]' : 'bg-neutral-100'
                  }`}
                >
                  <span className="block text-[10px] opacity-65">{c.weekdayShort}</span>
                  <span className="text-sm font-extrabold tabular-nums">
                    {c.dayNumber} {c.monthYearShort}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment History */}
          <div>
            <p className={`text-xs font-bold mb-1.5 ${surface.secondaryText}`}>
              Riwayat pembayaran ({item.historyDates?.length ?? 0})
            </p>
            {item.historyDates && item.historyDates.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {item.historyDates.map((d, idx) => (
                  <span
                    key={`${d}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-400"
                  >
                    <Calendar className="h-3 w-3" />
                    {formatShortIndoDate(d)}
                  </span>
                ))}
              </div>
            ) : (
              <p className={`text-xs ${surface.secondaryText}`}>Belum ada catatan pembayaran.</p>
            )}
          </div>

          {/* Quick Color & Edit */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              {CARD_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdate({ cardColor: c })}
                  style={{ backgroundColor: c }}
                  className={`h-7 w-7 rounded-full ${
                    item.cardColor === c
                      ? `ring-2 ring-saku-lime ring-offset-2 ${
                          surface.isDarkSheet ? 'ring-offset-[#171A12]' : 'ring-offset-white'
                        }`
                      : ''
                  }`}
                />
              ))}
            </div>

            {editing && (
              <div
                className={`space-y-2 rounded-2xl border p-3 ${
                  surface.isDarkSheet ? 'border-white/10 bg-white/[0.03]' : 'border-neutral-200 bg-neutral-50'
                }`}
              >
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className={`h-10 w-full rounded-xl border px-3 text-xs font-bold focus:outline-none ${
                    surface.isDarkSheet
                      ? 'border-white/15 bg-white/[0.07] text-white focus:border-saku-lime'
                      : 'border-neutral-200 bg-white text-neutral-900 focus:border-[#0E1109]'
                  }`}
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value.replace(/\D/g, ''))}
                    className={`min-w-0 h-10 flex-1 rounded-xl border px-3 text-xs font-bold tabular-nums focus:outline-none ${
                      surface.isDarkSheet
                        ? 'border-white/15 bg-white/[0.07] text-white focus:border-saku-lime'
                        : 'border-neutral-200 bg-white text-neutral-900 focus:border-[#0E1109]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Number(editAmount) || item.amount;
                      onUpdate({ title: editTitle.trim() || item.title, amount: amt });
                      setEditing(false);
                    }}
                    className="h-10 shrink-0 rounded-xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)]"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer Management Buttons */}
          <div className={`flex items-center justify-between gap-2 border-t pt-3 ${surface.divider}`}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${surface.pillInactive}`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Ubah</span>
              </button>
              <button
                type="button"
                onClick={onToggleActive}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${surface.pillInactive}`}
              >
                {item.isActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{item.isActive ? 'Jeda' : 'Aktifkan'}</span>
              </button>
            </div>

            {confirmDelete ? (
              <button
                type="button"
                onClick={onDelete}
                className="h-9 rounded-full bg-red-600 px-3.5 text-xs font-bold text-white"
              >
                Ya, Hapus
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Hapus rutin"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/15 text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

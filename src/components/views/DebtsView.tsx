import { ArrowRight, Check, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import type { NewDebtInput } from '../../hooks/usePrototypeFinance';
import type {
  AppThemeMode,
  DebtRecord,
  HomeShortcut,
  HomeShortcutAction,
  Wallet,
} from '../../types/finance';
import { computeDebtRatioSplit } from '../../utils/featureInsights';
import type { DebtSummary } from '../../utils/financeModules';
import { formatIDR } from '../../utils/formatters';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { DebtPaymentModal } from '../modals/DebtPaymentModal';
import { AppIcon } from '../shared/AppIcon';
import { BalanceText } from '../shared/BalanceText';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';
import { SubScreenSheetModal, SubViewFrame } from './MoreFeatureFrame';

interface DebtsViewProps {
  debts: DebtRecord[];
  debtSummary: DebtSummary;
  wallets: Wallet[];
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  onBack: () => void;
  onAddDebt: (input: NewDebtInput) => void;
  onToggleSettled: (id: string) => void;
  onRecordPayment: (
    debtId: string,
    amount: number,
    walletId: string,
    dateISO?: string,
    note?: string
  ) => void;
  onDeleteDebt: (id: string) => void;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
  onOpenSplitBill?: () => void;
}

export function DebtsView({
  debts,
  debtSummary,
  wallets,
  shortcuts,
  theme = 'dark',
  onBack,
  onAddDebt,
  onToggleSettled,
  onRecordPayment,
  onDeleteDebt,
  onTogglePin,
  onOpenSplitBill,
}: DebtsViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [activeSide, setActiveSide] = useState<'hutang' | 'piutang'>('hutang');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'settled'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [payingDebt, setPayingDebt] = useState<DebtRecord | null>(null);
  const [person, setPerson] = useState('');
  const [kind, setKind] = useState<'hutang' | 'piutang'>('hutang');
  const [amountText, setAmountText] = useState('');
  const [dueDate, setDueDate] = useState('15 Des 2026');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const sideDebts = debts.filter((d) => d.kind === activeSide);
  const filteredDebts = sideDebts.filter((item) => {
    if (statusFilter === 'active') return !item.isSettled;
    if (statusFilter === 'settled') return item.isSettled;
    return true;
  });

  const openModalForSide = (defaultKind: 'hutang' | 'piutang' = activeSide) => {
    setKind(defaultKind);
    setFormError('');
    setShowCreateModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(amountText.replace(/\D/g, '')) || 0;
    if (!person.trim()) {
      setFormError('Masukkan nama orang terlebih dahulu.');
      return;
    }
    if (amount <= 0) {
      setFormError('Masukkan nominal lebih dari Rp 0.');
      return;
    }
    onAddDebt({
      person: person.trim(),
      kind,
      amount,
      dueDateLabel: dueDate.trim() || 'Segera',
      note: note.trim() || undefined,
    });
    setActiveSide(kind);
    setPerson('');
    setAmountText('');
    setNote('');
    setFormError('');
    setShowCreateModal(false);
  };

  const ratioSplit = computeDebtRatioSplit(debtSummary.totalHutang, debtSummary.totalPiutang);
  const primaryTotal =
    activeSide === 'hutang' ? debtSummary.totalHutang : debtSummary.totalPiutang;

  const cardClass = surface.isDarkSheet
    ? 'border-white/[0.08] bg-[#191D13] text-white'
    : 'border-neutral-200/80 bg-white text-neutral-900 shadow-2xs';

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  return (
    <SubViewFrame
      title="Hutang & Piutang"
      pinAction="open_debts"
      pinLabel="Hutang"
      pinEmoji="handshake"
      shortcuts={shortcuts}
      theme={theme}
      onBack={onBack}
      onTogglePin={onTogglePin}
      onHeaderAdd={() => openModalForSide(activeSide)}
      headerAddLabel="Tambah catatan hutang atau piutang"
      headerAddTestId="toggle-add-debt"
      hero={
        <div className="space-y-4">
          {/* Segmented Switch */}
          <div
            className={`grid grid-cols-2 rounded-full p-1 ${
              surface.isLight ? 'bg-neutral-200/80' : 'bg-[#1A1D14]'
            }`}
          >
            {(
              [
                { id: 'hutang', label: 'Saya berhutang' },
                { id: 'piutang', label: 'Orang berhutang' },
              ] as const
            ).map((tab) => {
              const active = activeSide === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`debts-tab-${tab.id}`}
                  onClick={() => setActiveSide(tab.id)}
                  className={`h-10 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? surface.isLight
                        ? 'bg-[#0E1109] text-white shadow-xs'
                        : 'bg-white text-[#0E1109] shadow-xs'
                      : `${surface.topMutedText} hover:opacity-100`
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Net Balance Position Card */}
          <div
            className={`relative overflow-hidden rounded-[26px] border p-4 sm:p-5 ${
              surface.isLight
                ? 'border-neutral-200/80 bg-white text-neutral-900 shadow-sm'
                : 'border-white/10 bg-[#151910] text-white'
            }`}
          >
            <SubtleCardMotif variant={3} isLight={surface.isLight} />
            <div className="relative z-10">
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className={`text-xs font-medium ${surface.topMutedText}`}>
                    {activeSide === 'hutang' ? 'Total kewajiban hutang' : 'Total tagihan piutang'}
                  </p>
                  <p className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums">
                    <BalanceText amount={primaryTotal} />
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className={`text-[11px] font-medium ${surface.topMutedText}`}>
                    Posisi bersih
                  </p>
                  <p
                    className={`mt-1 font-display text-base font-extrabold whitespace-nowrap tabular-nums ${
                      ratioSplit.netPosition >= 0 ? surface.topAccentText : 'text-[#F26D6D]'
                    }`}
                  >
                    {formatIDR(ratioSplit.netPosition, { showSign: true })}
                  </p>
                </div>
              </div>

              {/* Dual-sided visual comparison bar */}
              <div className="mt-4">
                <div
                  className={`flex h-2 w-full overflow-hidden rounded-full gap-0.5 ${
                    surface.isLight ? 'bg-neutral-100' : 'bg-white/10'
                  }`}
                >
                  {debtSummary.totalHutang + debtSummary.totalPiutang > 0 && (
                    <>
                      <div
                        style={{ width: `${ratioSplit.hutangPct}%` }}
                        className="h-full rounded-l-full bg-[#F26D6D] transition-all"
                      />
                      <div
                        style={{ width: `${ratioSplit.piutangPct}%` }}
                        className="h-full rounded-r-full bg-saku-lime transition-all"
                      />
                    </>
                  )}
                </div>
                <div className={`mt-2 flex items-center justify-between text-[11px] tabular-nums ${surface.topMutedText}`}>
                  <span>Hutang {formatIDR(debtSummary.totalHutang)}</span>
                  <span>Piutang {formatIDR(debtSummary.totalPiutang)}</span>
                </div>
              </div>
            </div>
          </div>

          {onOpenSplitBill && (
            <button
              type="button"
              data-testid="debts-open-split-bill"
              onClick={onOpenSplitBill}
              className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[20px] border px-4 py-2.5 text-left transition-transform active:scale-[0.99] ${
                surface.isLight
                  ? 'border-neutral-200/80 bg-[#0E1109] text-white hover:bg-[#191E12]'
                  : 'border-saku-lime/25 bg-saku-lime/[0.1] text-white hover:bg-saku-lime/[0.16]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-saku-lime text-[var(--saku-accent-fg)]">
                  <Users className="h-4.5 w-4.5 stroke-[2.2]" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold">Patungan Bareng (Split Bill)</p>
                  <p className="truncate text-[11px] text-[#A4AA9C]">
                    Hitung bagi tagihan & otomatis catat piutang/hutang
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-saku-lime">
                <span>Mulai</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}
        </div>
      }
    >
      {/* Sheet Section Heading + Minimalist Underline Status Tabs */}
      <div
        className={`mb-4 flex items-center justify-between gap-2 border-b pb-1 ${
          surface.isDarkSheet ? 'border-white/10' : 'border-neutral-200/80'
        }`}
      >
        <h2 className={`pb-1.5 font-display text-[15px] font-extrabold tracking-tight ${surface.primaryText}`}>
          {activeSide === 'hutang' ? 'Daftar Hutang' : 'Daftar Piutang'}
        </h2>

        <div className="flex items-center gap-4">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'active', label: 'Belum' },
              { id: 'settled', label: 'Lunas' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`relative pb-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? surface.isDarkSheet
                      ? 'text-saku-lime'
                      : 'text-neutral-900'
                    : `${surface.secondaryText} hover:opacity-90`
                }`}
              >
                {tab.label}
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
      </div>

      {/* Empty State or List */}
      {filteredDebts.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
              surface.isDarkSheet ? 'bg-saku-lime/15 text-saku-lime' : 'bg-[#ECFCCB] text-[#3F6212]'
            }`}
            aria-hidden="true"
          >
            <AppIcon icon="handshake" className="h-7 w-7" />
          </div>
          <p className={`mt-4 text-base font-extrabold ${surface.primaryText}`}>Belum ada catatan</p>
          <p className={`mt-1 max-w-xs text-xs leading-relaxed ${surface.secondaryText}`}>
            Catat uang yang kamu pinjam atau pinjamkan supaya tidak lupa.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => openModalForSide(activeSide)}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-saku-lime px-5 text-sm font-bold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover"
            >
              <Plus className="h-4 w-4" />
              <span>{activeSide === 'hutang' ? 'Tambah hutang' : 'Tambah piutang'}</span>
            </button>
            {onOpenSplitBill && (
              <button
                type="button"
                data-testid="debts-empty-split-bill"
                onClick={onOpenSplitBill}
                className={`inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${surface.pillInactive}`}
              >
                <Users className="h-4 w-4" />
                <span>Patungan</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3.5 lg:space-y-0">
          {filteredDebts.map((item) => {
            const isPiutang = item.kind === 'piutang';
            const initial = item.person.trim().charAt(0).toUpperCase() || '?';

            return (
              <div
                key={item.id}
                className={`rounded-[22px] border p-4 transition-opacity ${
                  item.isSettled
                    ? surface.isDarkSheet
                      ? 'border-white/[0.05] bg-white/[0.03] opacity-65'
                      : 'border-neutral-100 bg-neutral-50 opacity-70'
                    : cardClass
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-extrabold ${
                        isPiutang
                          ? surface.isDarkSheet
                            ? 'bg-saku-lime/15 text-saku-lime'
                            : 'bg-neutral-100 text-neutral-900'
                          : surface.isDarkSheet
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {initial}
                    </span>

                    <div className="min-w-0">
                      <p className={`truncate text-[15px] font-extrabold ${surface.primaryText}`}>
                        {item.person}
                      </p>
                      <p className={`mt-0.5 truncate text-xs ${surface.secondaryText}`}>
                        Jatuh tempo {item.dueDateLabel}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-display text-base font-extrabold tabular-nums ${surface.primaryText}`}
                    >
                      {formatIDR(item.amount)}
                    </p>
                    <p
                      className={`text-[11px] font-bold ${
                        item.isSettled
                          ? surface.accentTextOnSurface
                          : isPiutang
                            ? surface.accentTextOnSurface
                            : surface.isDarkSheet
                              ? 'text-rose-400'
                              : 'text-red-600'
                      }`}
                    >
                      {item.isSettled ? 'Lunas' : isPiutang ? 'Piutang · Terima' : 'Hutang · Bayar'}
                    </p>
                  </div>
                </div>

                <div
                  className={`mt-3.5 flex items-center justify-between gap-2 border-t pt-3 ${surface.divider}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.isSettled ? (
                      <>
                        <button
                          type="button"
                          data-testid={`debt-pay-btn-${item.id}`}
                          onClick={() => setPayingDebt(item)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover"
                        >
                          <span>{isPiutang ? 'Terima cicilan' : 'Bayar cicilan'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSettled(item.id)}
                          className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${surface.pillInactive}`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Tandai lunas</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleSettled(item.id)}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${
                          surface.isDarkSheet
                            ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200/70'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Sudah Lunas</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteDebt(item.id)}
                    aria-label={`Hapus catatan ${item.person}`}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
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

      {/* Create Debt / Receivable Modal */}
      <SubScreenSheetModal
        isOpen={showCreateModal}
        title="Catat Hutang / Piutang"
        theme={theme}
        onClose={() => {
          setFormError('');
          setShowCreateModal(false);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 pb-3">
          <div className={`grid grid-cols-2 gap-1 rounded-full p-1 ${surface.pillTrack}`}>
            {(
              [
                { id: 'hutang', label: 'Saya berhutang' },
                { id: 'piutang', label: 'Orang berhutang' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKind(opt.id)}
                className={`h-9 rounded-full text-xs font-bold transition-colors ${
                  kind === opt.id ? surface.pillActive : surface.secondaryText
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={person}
            onChange={(e) => {
              setPerson(e.target.value);
              setFormError('');
            }}
            placeholder="Nama orang (mis. Budi)"
            className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              inputMode="numeric"
              value={amountText}
              onChange={(e) => {
                setAmountText(e.target.value.replace(/\D/g, ''));
                setFormError('');
              }}
              placeholder="Nominal (Rp)"
              className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium tabular-nums focus:outline-none ${inputClass}`}
            />
            <input
              type="text"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              placeholder="Jatuh tempo"
              className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
            />
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat (opsional, mis. Talangan makan)"
            className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
          />

          {formError && (
            <p role="alert" className="text-xs font-semibold text-[#DC2626]">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
          >
            <Plus className="h-4 w-4" />
            <span>Simpan Catatan</span>
          </button>
        </form>
      </SubScreenSheetModal>

      <DebtPaymentModal
        debt={payingDebt}
        wallets={wallets}
        theme={theme}
        onClose={() => setPayingDebt(null)}
        onConfirmPayment={onRecordPayment}
      />
    </SubViewFrame>
  );
}

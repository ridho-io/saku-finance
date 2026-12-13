import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AppThemeMode, DebtRecord, Wallet } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { formatLocalYMD } from '../../utils/recurringReminders';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { BottomSelectModal, BottomSelectTrigger } from '../shared/BottomSelectModal';

interface DebtPaymentModalProps {
  debt: DebtRecord | null;
  wallets: Wallet[];
  theme?: AppThemeMode;
  onClose: () => void;
  onConfirmPayment: (
    debtId: string,
    amount: number,
    walletId: string,
    dateISO?: string,
    note?: string
  ) => void;
}

export function DebtPaymentModal({
  debt,
  wallets,
  theme = 'dark',
  onClose,
  onConfirmPayment,
}: DebtPaymentModalProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [amountText, setAmountText] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [dateISO, setDateISO] = useState(() => formatLocalYMD(new Date()));
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);

  useEffect(() => {
    if (!debt) return;
    setAmountText(String(debt.amount));
    setWalletId(wallets[0]?.id ?? '');
    setDateISO(formatLocalYMD(new Date()));
    setNote('');
    setErrorMsg('');
    setWalletPickerOpen(false);
  }, [debt, wallets]);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!debt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !walletPickerOpen) {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [debt, walletPickerOpen, onClose]);

  const numericAmount = Number(amountText.replace(/\D/g, '')) || 0;
  const maxRemaining = debt?.amount ?? 0;
  const clampedPayment = Math.min(numericAmount, maxRemaining);
  const remainingAfter = Math.max(0, maxRemaining - clampedPayment);
  const isFullPayment = numericAmount > 0 && numericAmount >= maxRemaining;
  const isPiutang = debt?.kind === 'piutang';
  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!debt) return;
    if (numericAmount <= 0) {
      triggerHaptic('warning');
      setErrorMsg('Masukkan nominal pembayaran lebih dari Rp 0.');
      return;
    }
    if (!walletId) {
      triggerHaptic('warning');
      setErrorMsg('Pilih dompet terlebih dahulu.');
      return;
    }
    onConfirmPayment(debt.id, numericAmount, walletId, dateISO, note.trim() || undefined);
    onClose();
  };

  const quickAmounts = debt
    ? Array.from(
        new Set(
          [
            Math.round(debt.amount * 0.25),
            Math.round(debt.amount * 0.5),
            100000,
            debt.amount,
          ].filter((v) => v > 0 && v <= debt.amount)
        )
      )
    : [];

  const modal = (
    <AnimatePresence>
      {debt && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Lakukan Pembayaran"
          data-testid="debt-payment-modal"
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
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
            className={`relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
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

            <div className="flex items-center justify-between px-5 pt-3 pb-2 shrink-0">
              <div>
                <h2 className={`font-display text-lg font-extrabold tracking-tight ${surface.primaryText}`}>
                  Lakukan Pembayaran
                </h2>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isPiutang ? `Terima dari ${debt.person}` : `Bayar ke ${debt.person}`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup modal pembayaran"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-safe space-y-4">
              {/* Debt summary header */}
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 ${
                  surface.isDarkSheet
                    ? 'border border-white/10 bg-white/[0.05]'
                    : 'border border-neutral-200 bg-[#F7F8F5]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isPiutang
                        ? surface.isDarkSheet
                          ? 'bg-saku-lime/20 text-saku-lime'
                          : 'bg-[#ECFCCB] text-[#3F6212]'
                        : surface.isDarkSheet
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {isPiutang ? (
                      <ArrowDownLeft className="h-5 w-5" />
                    ) : (
                      <ArrowUpRight className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className={`truncate text-sm font-extrabold ${surface.primaryText}`}>
                      {debt.person}
                    </p>
                    <p className={`text-xs ${surface.secondaryText}`}>
                      Sisa saat ini · Tempo {debt.dueDateLabel}
                    </p>
                  </div>
                </div>
                <p className={`font-display text-base font-extrabold tabular-nums shrink-0 ${surface.primaryText}`}>
                  {formatIDR(debt.amount)}
                </p>
              </div>

              {/* Amount Input & Bayar Lunas */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="debt-payment-amount"
                    className={`text-xs font-bold ${surface.secondaryText}`}
                  >
                    Nominal pembayaran (Rp)
                  </label>
                  <button
                    type="button"
                    data-testid="debt-pay-full-chip"
                    onClick={() => {
                      setAmountText(String(debt.amount));
                      setErrorMsg('');
                    }}
                    className={`text-xs font-extrabold hover:underline ${surface.accentTextOnSurface}`}
                  >
                    Bayar Lunas
                  </button>
                </div>

                <input
                  id="debt-payment-amount"
                  data-testid="debt-payment-amount-input"
                  type="text"
                  inputMode="numeric"
                  value={amountText}
                  onChange={(e) => {
                    setAmountText(e.target.value.replace(/\D/g, ''));
                    setErrorMsg('');
                  }}
                  placeholder="Masukkan nominal bayar"
                  className={`h-12 w-full rounded-2xl border px-3.5 font-display text-lg font-extrabold tabular-nums focus:outline-none ${inputClass}`}
                />

                {/* Quick chips */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickAmounts.map((val) => {
                    const isFull = val === debt.amount;
                    const active = numericAmount === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setAmountText(String(val));
                          setErrorMsg('');
                        }}
                        className={`h-8 rounded-full px-3 text-xs font-bold tabular-nums transition-colors ${
                          active ? surface.pillActive : surface.pillInactive
                        }`}
                      >
                        {isFull ? 'Lunas' : formatIDR(val)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Receipt preview badge */}
              {numericAmount > 0 && (
                <div
                  data-testid="debt-payment-preview"
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs ${
                    isFullPayment
                      ? surface.isDarkSheet
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : surface.isDarkSheet
                        ? 'bg-saku-lime/12 text-saku-lime border border-saku-lime/25'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-extrabold">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    {isFullPayment ? 'Pelunasan penuh' : 'Pembayaran sebagian'}
                  </span>
                  <span className="font-bold tabular-nums">
                    {isFullPayment ? 'Status -> Lunas' : `Sisa: ${formatIDR(remainingAfter)}`}
                  </span>
                </div>
              )}

              {/* Wallet & Date */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="debt-payment-wallet"
                    className={`mb-1 block text-xs font-bold ${surface.secondaryText}`}
                  >
                    {isPiutang ? 'Terima ke dompet' : 'Bayar dari dompet'}
                  </label>
                  <BottomSelectTrigger
                    id="debt-payment-wallet"
                    testId="debt-payment-wallet-select"
                    ariaLabel={isPiutang ? 'Terima ke dompet' : 'Bayar dari dompet'}
                    icon={selectedWallet?.emoji ?? 'card'}
                    label={selectedWallet?.shortName ?? 'Pilih dompet'}
                    theme={theme}
                    onClick={() => setWalletPickerOpen(true)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="debt-payment-date"
                    className={`mb-1 block text-xs font-bold ${surface.secondaryText}`}
                  >
                    Tanggal bayar
                  </label>
                  <input
                    id="debt-payment-date"
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className={`h-11 w-full rounded-2xl border px-3 text-xs font-bold ${inputClass}`}
                  />
                </div>
              </div>

              {/* Optional note */}
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan pembayaran (opsional)"
                className={`h-11 w-full rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
              />

              {/* Auto-sync info banner */}
              <div
                className={`flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-[11px] leading-relaxed ${
                  surface.isDarkSheet
                    ? 'bg-white/[0.04] text-white/70'
                    : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                <Info className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${surface.accentTextOnSurface}`} />
                <span>
                  Otomatis mencatat transaksi {isPiutang ? 'pemasukan' : 'pengeluaran'} ke dompet
                  pilihan dan memperbarui sisa saldo catatan ini.
                </span>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-semibold text-[#EF4444]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                data-testid="debt-payment-confirm-btn"
                className="flex h-12 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
              >
                Konfirmasi Pembayaran
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  const walletPicker = (
    <BottomSelectModal
      isOpen={Boolean(debt) && walletPickerOpen}
      title={isPiutang ? 'Terima ke Dompet' : 'Bayar dari Dompet'}
      subtitle={isPiutang ? 'Pilih dompet penerima pelunasan' : 'Pilih dompet untuk membayar'}
      selectedValue={walletId}
      theme={theme}
      testId="debt-wallet-picker-modal"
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

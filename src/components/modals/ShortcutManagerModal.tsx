import { Check, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CATEGORIES } from '../../data/mockFinance';
import type { CustomShortcutInput } from '../../hooks/usePrototypeFinance';
import type {
  HomeShortcut,
  HomeShortcutAction,
  TransactionType,
  Wallet,
} from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { ICON_KEY_LABELS, SHORTCUT_ICON_KEYS } from '../../utils/iconRegistry';
import { formatShortcutSublabel } from '../../utils/shortcuts';
import { AppIcon } from '../shared/AppIcon';
import { BottomSelectModal, BottomSelectTrigger } from '../shared/BottomSelectModal';

interface ShortcutManagerModalProps {
  isOpen: boolean;
  shortcuts: HomeShortcut[];
  wallets: Wallet[];
  onClose: () => void;
  onAddShortcut: (input: CustomShortcutInput) => void;
  onDeleteShortcut: (shortcutId: string) => void;
  onToggleFeatureShortcut: (
    action: HomeShortcutAction,
    label: string,
    emoji: string
  ) => void;
}

const PINNABLE_FEATURES: Array<{
  action: HomeShortcutAction;
  label: string;
  emoji: string;
}> = [
  { action: 'open_ai_input', label: 'Catat AI', emoji: 'sparkles' },
  { action: 'open_savvy', label: 'Kira AI', emoji: 'bot' },
  { action: 'open_emoney', label: 'e-Money', emoji: 'card' },
  { action: 'open_budgeting', label: 'Budget', emoji: 'compass' },
  { action: 'open_subscriptions', label: 'Rutin', emoji: 'repeat' },
  { action: 'open_targets', label: 'Target', emoji: 'target' },
  { action: 'open_debts', label: 'Hutang', emoji: 'handshake' },
  { action: 'open_assets', label: 'Aset', emoji: 'gem' },
  { action: 'open_calendar', label: 'Kalender', emoji: 'calendar' },
  { action: 'open_split_bill', label: 'Patungan', emoji: 'split' },
];

export function ShortcutManagerModal({
  isOpen,
  shortcuts,
  wallets,
  onClose,
  onAddShortcut,
  onDeleteShortcut,
  onToggleFeatureShortcut,
}: ShortcutManagerModalProps) {
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('coffee');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState('coffee');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [errorMsg, setErrorMsg] = useState('');
  const [activePicker, setActivePicker] = useState<'category' | 'wallet' | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLabel('');
      setEmoji('coffee');
      setTxType('expense');
      setAmountText('');
      setCategoryId('coffee');
      setWalletId(wallets[0]?.id ?? '');
      setErrorMsg('');
      setActivePicker(null);
    }
  }, [isOpen, wallets]);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activePicker) {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activePicker, onClose]);

  const availableCategories = CATEGORIES.filter((c) =>
    txType === 'income' ? c.type === 'income' : c.type === 'expense'
  );
  const selectedCategory =
    availableCategories.find((c) => c.id === categoryId) ?? availableCategories[0];
  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      triggerHaptic('warning');
      setErrorMsg('Masukkan nama pintasan terlebih dahulu');
      return;
    }

    const parsedAmount = Number(amountText.replace(/\D/g, '')) || 0;
    onAddShortcut({
      label: cleanLabel,
      emoji,
      action: 'transaction_preset',
      type: txType,
      amount: parsedAmount,
      categoryId,
      walletId: walletId || wallets[0]?.id || '',
    });
    triggerHaptic('success');

    setLabel('');
    setAmountText('');
    setErrorMsg('');
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcut-modal-title"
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
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            className="relative z-10 flex max-h-full sm:max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-white/10 bg-[#14170F] text-white shadow-2xl"
          >
            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div className="h-1 w-9 rounded-full bg-white/20" aria-hidden="true" />
            </div>

            <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-3 border-b border-white/[0.08]">
              <div>
                <h2 id="shortcut-modal-title" className="text-base font-bold tracking-tight">
                  Atur Pintasan Beranda
                </h2>
                <p className="text-xs text-[#8D9386]">
                  Sematkan fitur atau transaksi favorit ke Beranda
                </p>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup pengaturan pintasan"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
              {/* Quick Feature Pinning */}
              <div>
                <p className="mb-2 text-xs font-semibold text-[#9EA496]">
                  Sematkan Fitur Saku
                </p>
                <div className="flex flex-wrap gap-2">
                  {PINNABLE_FEATURES.map((feat) => {
                    const isPinned = shortcuts.some((s) => s.action === feat.action);
                    return (
                      <button
                        key={feat.action}
                        type="button"
                        data-testid={`pin-feature-${feat.action}`}
                        onClick={() => onToggleFeatureShortcut(feat.action, feat.label, feat.emoji)}
                        className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors ${
                          isPinned
                            ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                            : 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
                        }`}
                      >
                        <AppIcon icon={feat.emoji} className="h-3.5 w-3.5" />
                        <span>{feat.label}</span>
                        {isPinned && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active shortcuts list */}
              <div>
                <p className="mb-2 text-xs font-semibold text-[#9EA496]">
                  Pintasan aktif ({shortcuts.length})
                </p>
                <div className="divide-y divide-white/[0.06] rounded-2xl bg-white/[0.04]">
                  {shortcuts.map((sc) => {
                    const sub = formatShortcutSublabel(sc);
                    return (
                      <div
                        key={sc.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-saku-lime">
                            <AppIcon icon={sc.emoji} fallback="zap" className="h-4.5 w-4.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">
                              {sc.label}
                            </p>
                            {sub && (
                              <p className="text-[11px] text-[#8D9386] tabular-nums">{sub}</p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={shortcuts.length <= 1}
                          onClick={() => onDeleteShortcut(sc.id)}
                          aria-label={`Hapus pintasan ${sc.label}`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#9EA496] transition-colors hover:bg-red-500/15 hover:text-[#F26D6D] disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add new shortcut form */}
              <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl bg-white/[0.04] p-4">
                <p className="text-xs font-bold text-white">Tambah Pintasan Catat Cepat</p>

                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {SHORTCUT_ICON_KEYS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setEmoji(item)}
                      aria-label={`Pilih ikon ${ICON_KEY_LABELS[item] ?? item}`}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        emoji === item
                          ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                          : 'bg-white/[0.07] text-white/85 hover:bg-white/[0.12]'
                      }`}
                    >
                      <AppIcon icon={item} className="h-4.5 w-4.5" />
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="shortcut-label" className="mb-1 block text-[11px] text-[#9EA496]">
                      Nama pintasan
                    </label>
                    <input
                      id="shortcut-label"
                      type="text"
                      maxLength={20}
                      value={label}
                      onChange={(e) => {
                        setLabel(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="Mis. Parkir"
                      className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white placeholder:text-[#6F7568] focus:border-saku-lime focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="shortcut-amount" className="mb-1 block text-[11px] text-[#9EA496]">
                      Nominal (opsional)
                    </label>
                    <input
                      id="shortcut-amount"
                      type="text"
                      inputMode="numeric"
                      value={amountText}
                      onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ''))}
                      placeholder="Mis. 5000"
                      className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white tabular-nums placeholder:text-[#6F7568] focus:border-saku-lime focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/[0.05] p-1">
                  {(
                    [
                      { id: 'expense', label: 'Pengeluaran' },
                      { id: 'income', label: 'Pemasukan' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTxType(opt.id);
                        setCategoryId(opt.id === 'income' ? 'salary' : 'food');
                      }}
                      className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                        txType === opt.id
                          ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                          : 'text-[#9EA496] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="shortcut-category" className="mb-1 block text-[11px] text-[#9EA496]">
                      Kategori
                    </label>
                    <BottomSelectTrigger
                      id="shortcut-category"
                      testId="shortcut-category-select"
                      ariaLabel="Kategori"
                      icon={selectedCategory?.emoji ?? 'tag'}
                      label={selectedCategory?.label ?? 'Pilih kategori'}
                      theme="dark"
                      className="rounded-xl border-white/10 bg-white/[0.06]"
                      onClick={() => setActivePicker('category')}
                    />
                  </div>

                  <div>
                    <label htmlFor="shortcut-wallet" className="mb-1 block text-[11px] text-[#9EA496]">
                      Dompet
                    </label>
                    <BottomSelectTrigger
                      id="shortcut-wallet"
                      testId="shortcut-wallet-select"
                      ariaLabel="Dompet"
                      icon={selectedWallet?.emoji ?? 'card'}
                      label={selectedWallet?.shortName ?? 'Pilih dompet'}
                      theme="dark"
                      className="rounded-xl border-white/10 bg-white/[0.06]"
                      onClick={() => setActivePicker('wallet')}
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-semibold text-[#F26D6D]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover active:scale-[0.99]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Simpan Pintasan</span>
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
      </AnimatePresence>

      <BottomSelectModal
        isOpen={isOpen && activePicker === 'category'}
        title="Pilih Kategori Pintasan"
        subtitle={txType === 'income' ? 'Kategori pemasukan' : 'Kategori pengeluaran'}
        selectedValue={categoryId}
        theme="dark"
        testId="shortcut-category-picker-modal"
        options={availableCategories.map((c) => ({
          value: c.id,
          label: c.label,
          icon: c.emoji,
        }))}
        onSelect={(val) => setCategoryId(val)}
        onClose={() => setActivePicker(null)}
      />

      <BottomSelectModal
        isOpen={isOpen && activePicker === 'wallet'}
        title="Pilih Dompet Pintasan"
        subtitle="Dompet default saat pintasan diketuk"
        selectedValue={walletId}
        theme="dark"
        testId="shortcut-wallet-picker-modal"
        options={wallets.map((w) => ({
          value: w.id,
          label: w.name,
          sublabel: formatIDR(w.balance),
          icon: w.emoji,
        }))}
        onSelect={(val) => setWalletId(val)}
        onClose={() => setActivePicker(null)}
      />
    </>
  );
}

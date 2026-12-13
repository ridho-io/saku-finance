import { ArrowRight, Loader2, Sparkles, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppSettings } from '../../types/finance';

interface EmptyAccountSetupModalProps {
  email: string;
  displayName?: string | null;
  language?: AppSettings['language'];
  isBusy?: boolean;
  onChooseSetup: () => void;
  onChooseEmpty: () => void;
}

export function EmptyAccountSetupModal({
  email,
  displayName,
  language = 'Indonesia',
  isBusy = false,
  onChooseSetup,
  onChooseEmpty,
}: EmptyAccountSetupModalProps) {
  const isEn = language === 'English';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="empty-account-setup-title"
      data-testid="empty-account-setup-modal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 pt-[max(env(safe-area-inset-top,0px),16px)] backdrop-blur-xs sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] border border-black/[0.06] bg-white text-[#11140C] shadow-2xl sm:rounded-[30px]"
      >
        <div className="shrink-0 px-6 pt-3 sm:hidden">
          <div
            className="mx-auto h-1 w-10 rounded-full bg-black/15"
            aria-hidden="true"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-3 sm:pt-5 pb-safe sm:pb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4D4] text-[#4C6B00] ring-1 ring-[#D2FC2B]/50">
              <Wallet className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="empty-account-setup-title"
                className="font-display text-lg font-extrabold leading-tight text-[#11140C]"
              >
                {isEn ? 'Set up your Saku account?' : 'Atur akun Saku sekarang?'}
              </h2>
              <p className="truncate text-xs font-medium text-[#62685B]">
                {displayName ? `${displayName} · ${email}` : email}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-black/[0.06] bg-[#F5F6F3] p-3.5 text-xs leading-relaxed text-[#4F5549]">
            {isEn
              ? 'This Google account has registered with Saku before, but has no saved wallets or transactions yet. Would you like to run the quick setup or start with a blank workspace?'
              : 'Akun Google ini sudah pernah terdaftar di Saku, tetapi belum memiliki catatan dompet atau transaksi. Mau jalankan setup awal atau langsung lanjut kosongan?'}
          </div>

          <div className="mt-5 space-y-2.5 pb-3">
            <button
              type="button"
              disabled={isBusy}
              data-testid="empty-account-choose-setup"
              onClick={onChooseSetup}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#D2FC2B] text-sm font-extrabold text-[#14170F] shadow-sm transition-transform hover:brightness-95 active:scale-[0.98] disabled:opacity-60"
            >
              {isBusy ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 stroke-[2.3]" />
              )}
              <span>{isEn ? 'Set up now (Guided Setup)' : 'Atur Sekarang (Setup Awal)'}</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              data-testid="empty-account-choose-empty"
              onClick={onChooseEmpty}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-black/[0.08] bg-[#F5F6F3] text-xs font-bold text-[#11140C] transition-colors hover:bg-[#ECEEE9] disabled:opacity-60"
            >
              <span>{isEn ? 'Continue with empty workspace' : 'Lanjut kosongan saja'}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#62685B]" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

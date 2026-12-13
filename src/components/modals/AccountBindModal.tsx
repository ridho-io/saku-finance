import { Cloud, Layers, Loader2, Smartphone, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppSettings } from '../../types/finance';
import type {
  AccountBindConflictState,
  BindConflictResolution,
} from '../../utils/accountBinding';

interface AccountBindModalProps {
  conflict: AccountBindConflictState;
  language?: AppSettings['language'];
  isBusy?: boolean;
  onResolve: (choice: BindConflictResolution) => Promise<void>;
  onCancel?: () => Promise<void>;
}

export function AccountBindModal({
  conflict,
  language = 'Indonesia',
  isBusy = false,
  onResolve,
  onCancel,
}: AccountBindModalProps) {
  const isEn = language === 'English';

  const localStats = `${conflict.guestPayload.wallets.length} ${isEn ? 'wallets' : 'dompet'} · ${conflict.guestPayload.transactions.length} ${isEn ? 'transactions' : 'transaksi'}`;
  const cloudStats = conflict.hasCloudData
    ? `${conflict.cloudPayload.wallets.length} ${isEn ? 'wallets' : 'dompet'} · ${conflict.cloudPayload.transactions.length} ${isEn ? 'transactions' : 'transaksi'}`
    : isEn
      ? 'Registered · Empty (0 entries)'
      : 'Sudah terdaftar · Kosong (0 catatan)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bind-conflict-title"
      data-testid="account-bind-modal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 pt-[max(env(safe-area-inset-top,0px),16px)] backdrop-blur-xs sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] border border-black/[0.06] bg-white text-[#11140C] shadow-2xl sm:rounded-[30px]"
      >
        <div className="shrink-0 px-6 pt-3 sm:hidden">
          <div className="mx-auto h-1 w-10 rounded-full bg-black/15" aria-hidden="true" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-3 sm:pt-5 pb-safe sm:pb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4D4] text-[#4C6B00] ring-1 ring-[#D2FC2B]/50">
              <Layers className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="bind-conflict-title"
                className="font-display text-lg font-extrabold leading-tight text-[#11140C]"
              >
                {conflict.hasCloudData
                  ? isEn
                    ? 'Merge or replace data?'
                    : 'Gabungkan atau timpa data?'
                  : isEn
                    ? 'Google account already registered'
                    : 'Akun Google sudah terdaftar'}
              </h2>
              <p className="truncate text-xs font-medium text-[#62685B]">{conflict.email}</p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#4F5549]">
            {conflict.hasCloudData
              ? isEn
                ? 'This device has local entries and your Google account already has saved records. Choose whether to merge both or replace one side:'
                : 'Perangkat ini menyimpan catatan lokal dan akun Google-mu sudah memiliki data tersimpan. Pilih apakah ingin menggabungkan atau me-replace data:'
              : isEn
                ? 'This Google account was registered before and currently has no financial entries. Choose whether to merge your local data into it or replace:'
                : 'Akun Google ini sudah pernah terdaftar sebelumnya dan saat ini belum berisi catatan keuangan. Pilih untuk menggabungkan data lokal atau me-replace:'}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-black/[0.06] bg-[#F5F6F3] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#62685B]">
                <Smartphone className="h-3.5 w-3.5 text-[#4C6B00]" />
                <span>{isEn ? 'On this device' : 'Data Lokal'}</span>
              </div>
              <p className="mt-1 text-xs font-extrabold text-[#11140C]">{localStats}</p>
            </div>

            <div className="rounded-2xl border border-black/[0.06] bg-[#F5F6F3] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#62685B]">
                <Cloud className="h-3.5 w-3.5 text-[#4C6B00]" />
                <span>{isEn ? 'Google account' : 'Data Akun Google'}</span>
              </div>
              <p className="mt-1 text-xs font-extrabold text-[#11140C]">{cloudStats}</p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5 pb-3">
            <button
              type="button"
              disabled={isBusy}
              data-testid="bind-choice-merge"
              onClick={() => void onResolve('merge')}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98] disabled:opacity-60"
            >
              {isBusy ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 stroke-[2.4]" />
              )}
              <span>
                {isEn ? 'Merge data (Recommended)' : 'Gabungkan data (Disarankan)'}
              </span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              data-testid="bind-choice-guest"
              onClick={() => void onResolve('keep-guest')}
              className="flex h-11 w-full items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F6F3] text-xs font-bold text-[#11140C] transition-colors hover:bg-[#ECEEE9] disabled:opacity-60"
            >
              {isEn
                ? 'Replace account with local data'
                : 'Replace akun dengan data perangkat ini'}
            </button>

            <button
              type="button"
              disabled={isBusy}
              data-testid="bind-choice-cloud"
              onClick={() => void onResolve('keep-cloud')}
              className="flex h-11 w-full items-center justify-center rounded-full border border-black/[0.08] bg-white text-xs font-semibold text-[#62685B] transition-colors hover:bg-[#F5F6F3] hover:text-[#11140C] disabled:opacity-60"
            >
              {conflict.hasCloudData
                ? isEn
                  ? 'Replace local with Google account data'
                  : 'Replace lokal dengan data akun Google'
                : isEn
                  ? 'Use empty Google account (discard local)'
                  : 'Pakai akun kosong (hapus data lokal)'}
            </button>

            {onCancel && (
              <button
                type="button"
                disabled={isBusy}
                data-testid="bind-choice-cancel"
                onClick={() => void onCancel()}
                className="flex h-10 w-full items-center justify-center rounded-full text-xs font-bold text-[#62685B] transition-colors hover:text-[#11140C] disabled:opacity-60"
              >
                {isEn ? 'Cancel & stay as Guest' : 'Batal & tetap di mode Guest'}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

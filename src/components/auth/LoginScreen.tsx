import { CloudOff, Loader2, Smartphone, UserPlus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { AppSettings } from '../../types/finance';
import { SubtleTopBackdrop } from '../shared/SubtleAccentMotif';

interface LoginScreenProps {
  isAuthBusy: boolean;
  authError?: string | null;
  language?: AppSettings['language'];
  onSignInGoogle: () => Promise<boolean>;
  onContinueWithoutAccount: () => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4.5 w-4.5 shrink-0">
      <path
        fill="#14170F"
        d="M21.8 12.23c0-.72-.06-1.41-.18-2.08H12v3.93h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.49Z"
      />
      <path
        fill="#14170F"
        d="M12 22c2.75 0 5.06-.91 6.75-2.48l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#14170F"
        d="M6.3 13.74A6 6 0 0 1 6 12c0-.6.11-1.19.3-1.74V7.62H2.89a10 10 0 0 0 0 8.76l3.41-2.64Z"
      />
      <path
        fill="#14170F"
        d="M12 6.06c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 3.01 14.74 2 12 2A10 10 0 0 0 2.89 7.62L6.3 10.26c.8-2.41 3.05-4.2 5.7-4.2Z"
      />
    </svg>
  );
}

export function LoginScreen({
  isAuthBusy,
  authError = null,
  language = 'Indonesia',
  onSignInGoogle,
  onContinueWithoutAccount,
}: LoginScreenProps) {
  const isEn = language === 'English';
  const [logoError, setLogoError] = useState(false);
  const [guestSheetOpen, setGuestSheetOpen] = useState(false);

  const guestPoints = isEn
    ? [
        {
          icon: Smartphone,
          title: 'Saved on this device only',
          desc: 'Your wallets, bills, and transactions stay stored locally here.',
        },
        {
          icon: CloudOff,
          title: 'No cloud backup or sync',
          desc: 'Clearing browser data or uninstalling the app removes local records.',
        },
        {
          icon: UserPlus,
          title: 'Connect an account any time',
          desc: 'Sign in with Google later and carry all existing local data into your account.',
        },
      ]
    : [
        {
          icon: Smartphone,
          title: 'Tersimpan di perangkat ini saja',
          desc: 'Dompet, tagihan, dan transaksimu tetap tersimpan secara lokal.',
        },
        {
          icon: CloudOff,
          title: 'Tanpa backup atau sinkron cloud',
          desc: 'Menghapus data browser atau aplikasi akan menghapus catatan lokalmu.',
        },
        {
          icon: UserPlus,
          title: 'Hubungkan akun kapan saja',
          desc: 'Masuk Google nanti dan semua catatan lokalmu otomatis ikut masuk ke akun.',
        },
      ];

  return (
    <div
      data-testid="login-screen"
      className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#F5F6F3] text-[#11140C]"
    >
      <SubtleTopBackdrop isLight />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-safe pb-safe">
        <div className="my-auto flex flex-col items-center py-8 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full space-y-6"
          >
            {/* App Logo + Title */}
            <div className="space-y-4">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-white p-1.5 shadow-[0_14px_34px_rgba(17,20,12,0.08)] ring-1 ring-black/[0.06]">
                {logoError ? (
                  <span className="flex h-full w-full items-center justify-center rounded-[18px] bg-saku-lime font-display text-3xl font-black text-[var(--saku-accent-fg)]">
                    S
                  </span>
                ) : (
                  <img
                    src="/saku-logo.png"
                    alt="Saku"
                    onError={() => setLogoError(true)}
                    className="h-full w-full rounded-[18px] object-cover"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <h1 className="font-display text-[30px] font-extrabold leading-[1.12] tracking-tight text-[#11140C]">
                  {isEn ? 'Sign in to Saku' : 'Masuk ke Saku'}
                </h1>
                <p className="text-sm font-medium text-[#62685B]">
                  {isEn ? 'Your money, in one place.' : 'Semua uangmu, dalam satu tempat.'}
                </p>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="login-error-alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-left text-xs font-semibold leading-relaxed text-red-700"
              >
                {authError}
              </div>
            )}

            {/* Simple Auth Actions */}
            <div className="space-y-3 pt-2">
              <button
                type="button"
                data-testid="login-google-btn"
                disabled={isAuthBusy}
                onClick={() => void onSignInGoogle()}
                className="flex h-13 w-full items-center justify-center gap-2.5 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-[0_8px_20px_rgba(17,20,12,0.08)] transition-transform hover:bg-saku-lime-hover active:scale-[0.98] disabled:opacity-60"
              >
                {isAuthBusy ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-[#14170F]" />
                ) : (
                  <GoogleMark />
                )}
                <span>
                  {isAuthBusy
                    ? isEn
                      ? 'Connecting to Google...'
                      : 'Menghubungkan ke Google...'
                    : isEn
                      ? 'Continue with Google'
                      : 'Lanjutkan dengan Google'}
                </span>
              </button>

              <button
                type="button"
                data-testid="login-continue-guest-btn"
                disabled={isAuthBusy}
                onClick={() => setGuestSheetOpen(true)}
                className="flex h-12 w-full items-center justify-center rounded-full border border-black/[0.08] bg-white text-sm font-bold text-[#11140C] shadow-2xs transition-colors hover:bg-[#ECEEE9] active:scale-[0.98]"
              >
                {isEn ? 'Continue without an account' : 'Lanjutkan tanpa akun'}
              </button>
            </div>
          </motion.div>
        </div>

        {/* Minimal Footer */}
        <div className="pb-6 text-center">
          <p className="text-[11px] font-medium leading-relaxed text-[#72786B]">
            {isEn
              ? 'Free forever · Sync across devices with Google or keep data locally.'
              : 'Gratis selamanya · Sinkron antar perangkat dengan Google atau simpan lokal.'}
          </p>
        </div>
      </div>

      {/* Confirmation Sheet: Use Without an Account? */}
      <AnimatePresence>
        {guestSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:items-center sm:p-4">
            <motion.button
              type="button"
              aria-label={isEn ? 'Close dialog' : 'Tutup dialog'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGuestSheetOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-xs"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="guest-sheet-title"
              data-testid="guest-confirm-sheet"
              initial={{ y: '100%', opacity: 0.7 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.7 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] border border-black/[0.06] bg-white text-[#11140C] shadow-2xl sm:rounded-[30px]"
            >
              <div className="shrink-0 px-6 pt-3 pb-2">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 sm:hidden" aria-hidden="true" />

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setGuestSheetOpen(false)}
                    aria-label={isEn ? 'Close' : 'Tutup'}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F4F0] text-[#11140C] transition-colors hover:bg-[#E7E9E3]"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF4D4] text-[#4C6B00]">
                    <Smartphone className="h-5 w-5" />
                  </span>
                  <span className="h-10 w-10 shrink-0" aria-hidden="true" />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-2 pb-safe sm:pb-6">
                <h2
                  id="guest-sheet-title"
                  className="text-center font-display text-[22px] font-extrabold leading-tight tracking-tight text-[#11140C]"
                >
                  {isEn ? 'Use Saku without an account?' : 'Gunakan Saku tanpa akun?'}
                </h2>

                <div className="mt-5 divide-y divide-black/[0.06] rounded-[22px] border border-black/[0.06] bg-[#F5F6F3] px-4">
                  {guestPoints.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-3 py-3.5">
                        <Icon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#4C6B00]" />
                        <div className="min-w-0">
                          <p className="text-[13px] font-extrabold text-[#11140C]">{item.title}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[#62685B]">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 space-y-2 pb-2">
                  <button
                    type="button"
                    data-testid="confirm-guest-mode-btn"
                    onClick={() => {
                      setGuestSheetOpen(false);
                      onContinueWithoutAccount();
                    }}
                    className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                  >
                    {isEn ? 'Continue without an account' : 'Lanjutkan tanpa akun'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuestSheetOpen(false);
                      void onSignInGoogle();
                    }}
                    className="flex h-11 w-full items-center justify-center rounded-full text-xs font-bold text-[#62685B] transition-colors hover:text-[#11140C]"
                  >
                    {isEn ? 'Sign in with Google instead' : 'Masuk dengan akun Google saja'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

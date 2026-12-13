import {
  Check,
  ChevronRight,
  Cloud,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  Pencil,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CloudSyncStatus } from '../../hooks/usePrototypeFinance';
import type { AppSettings, UserProfile } from '../../types/finance';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { SettingsFullModalShell } from './SettingsFullModalShell';

interface AccountSettingsModalProps {
  isOpen: boolean;
  profile: UserProfile;
  settings: AppSettings;
  cloudEmail?: string | null;
  cloudPhotoUrl?: string | null;
  cloudSyncStatus?: CloudSyncStatus;
  isGuestMode?: boolean;
  isAuthBusy?: boolean;
  onClose: () => void;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'email'>>) => void;
  onOpenFullProfile: () => void;
  onBindGoogle?: () => Promise<boolean>;
  onSignInGoogle?: () => Promise<boolean>;
  onSignOutCloud?: () => Promise<void>;
  onExitGuestToLogin?: () => void;
  onResetAll: () => Promise<boolean> | boolean | void;
}

export function AccountSettingsModal({
  isOpen,
  profile,
  settings,
  cloudEmail = null,
  cloudPhotoUrl = null,
  cloudSyncStatus = 'local',
  isGuestMode = false,
  isAuthBusy = false,
  onClose,
  onUpdateProfile,
  onOpenFullProfile,
  onBindGoogle,
  onSignInGoogle,
  onSignOutCloud,
  onExitGuestToLogin,
  onResetAll,
}: AccountSettingsModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNameDraft(profile.name);
    setEditing(false);
    setConfirmDelete(false);
    setImgErr(false);
    setNotice(null);
  }, [isOpen, profile.name, cloudPhotoUrl]);

  const cardCls = isDark
    ? 'rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08]'
    : 'rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.05]';

  const handleSaveName = () => {
    const clean = nameDraft.trim();
    if (!clean) return;
    onUpdateProfile({ name: clean });
    setEditing(false);
    setNotice(isEn ? 'Profile name updated.' : 'Nama profil berhasil diperbarui.');
  };

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'Account' : 'Akun'}
      theme={settings.theme}
      onClose={onClose}
      testId="account-settings-modal"
    >
      <div className="space-y-5">
        {notice && (
          <div
            role="status"
            className="rounded-2xl border border-saku-lime/35 bg-[#151A0E] px-4 py-3 text-xs font-semibold text-white"
          >
            {notice}
          </div>
        )}

        {/* Profile Summary Card */}
        <div className={`${cardCls} p-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full bg-saku-lime text-lg font-black text-[var(--saku-accent-fg)]">
                {cloudPhotoUrl && !imgErr ? (
                  <img
                    src={cloudPhotoUrl}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  profile.avatarInitial
                )}
              </div>

              <div className="min-w-0">
                <p className="truncate text-base font-extrabold">{profile.name}</p>
                <p className={`truncate text-xs ${surface.secondaryText}`}>
                  {cloudEmail || profile.email || (isEn ? 'Local device mode' : 'Mode perangkat lokal')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label={isEn ? 'Edit profile name' : 'Ubah nama profil'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                isDark ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>

          {editing && (
            <div
              className={`mt-3.5 flex items-center gap-2 border-t pt-3.5 ${
                isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'
              }`}
            >
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder={isEn ? 'Your name' : 'Nama tampilan'}
                className={`h-11 flex-1 rounded-xl border px-3 text-sm font-semibold focus:outline-none ${
                  isDark
                    ? 'border-white/15 bg-white/10 text-white focus:border-saku-lime'
                    : 'border-neutral-300 bg-[#F8F9F6] text-neutral-900 focus:border-[#0E1109]'
                }`}
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)]"
              >
                <Check className="h-4 w-4" />
                <span>{isEn ? 'Save' : 'Simpan'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Cloud Sync & Sign-In Section */}
        <section>
          <h3 className={`mb-2 px-1 text-xs font-bold uppercase tracking-wider ${surface.secondaryText}`}>
            {isEn ? 'Sync & Account Access' : 'Sinkronisasi & Akses Akun'}
          </h3>
          <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
            <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                  <Cloud className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {cloudEmail
                      ? isEn
                        ? 'Google Cloud Sync'
                        : 'Sinkronisasi Cloud Google'
                      : isEn
                        ? 'Local Storage Mode'
                        : 'Penyimpanan Lokal Perangkat'}
                  </p>
                  <p className={`truncate text-xs ${surface.secondaryText}`}>
                    {cloudEmail
                      ? cloudSyncStatus === 'syncing'
                        ? isEn
                          ? 'Syncing latest records...'
                          : 'Menyinkronkan data terbaru...'
                        : cloudSyncStatus === 'error'
                          ? isEn
                            ? 'Waiting for connection'
                            : 'Menunggu jaringan'
                          : isEn
                            ? `Active · ${cloudEmail}`
                            : `Aktif · ${cloudEmail}`
                      : isEn
                        ? 'Stored offline on this device'
                        : 'Data tersimpan lokal di perangkat ini'}
                  </p>
                </div>
              </div>
              <span className={`shrink-0 text-xs font-extrabold ${surface.accentTextOnSurface}`}>
                {cloudEmail ? (isEn ? 'Synced' : 'Aktif') : isEn ? 'Local' : 'Lokal'}
              </span>
            </div>

            {!cloudEmail && onBindGoogle && (
              <button
                type="button"
                data-testid="account-modal-bind-btn"
                disabled={isAuthBusy}
                onClick={() => void onBindGoogle()}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isDark ? 'bg-saku-lime/15 text-saku-lime' : 'bg-[#0E1109] text-saku-lime'
                    }`}
                  >
                    {isAuthBusy ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Link2 className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">
                      {isEn ? 'Bind Local Data to Google' : 'Bind Data ke Akun Google'}
                    </p>
                    <p className={`text-xs ${surface.secondaryText}`}>
                      {isEn
                        ? 'Keep all existing local wallets & transactions in your Google account'
                        : 'Pindahkan semua dompet & transaksi lokal ke akun Google'}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
              </button>
            )}

            {!cloudEmail && onSignInGoogle && (
              <button
                type="button"
                data-testid="account-modal-login-btn"
                disabled={isAuthBusy}
                onClick={() => void onSignInGoogle()}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                    <LogIn className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">
                      {isEn ? 'Sign In with Google' : 'Login dengan Akun Google'}
                    </p>
                    <p className={`text-xs ${surface.secondaryText}`}>
                      {isEn
                        ? 'Switch to an existing cloud account without merging local data'
                        : 'Masuk ke akun Google yang sudah ada tanpa membawa data lokal'}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullProfile();
              }}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {isEn ? 'Profile & Streak Badges' : 'Profil Lengkap & Lencana'}
                  </p>
                  <p className={`text-xs ${surface.secondaryText}`}>
                    {isEn ? 'Manage pinned badges and streak stats' : 'Atur lencana tersemat & statistik streak'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
            </button>
          </div>
        </section>

        {/* Sign Out & Delete All Data Section */}
        <section>
          <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
            {(cloudEmail ? onSignOutCloud : isGuestMode ? onExitGuestToLogin : undefined) && (
              <button
                type="button"
                data-testid="account-modal-logout-btn"
                disabled={isAuthBusy}
                onClick={() => {
                  if (cloudEmail) {
                    void onSignOutCloud?.().then(() => onClose());
                  } else {
                    onClose();
                    onExitGuestToLogin?.();
                  }
                }}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-[#F26D6D] disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <LogOut className="h-5 w-5 shrink-0" />
                  <span className="text-sm font-bold">
                    {cloudEmail
                      ? isEn
                        ? 'Log out'
                        : 'Keluar dari Akun'
                      : isEn
                        ? 'Exit Guest Mode'
                        : 'Keluar Mode Tanpa Akun'}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 opacity-70" />
              </button>
            )}

            <div className="px-4 py-3.5">
              {confirmDelete ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F26D6D]">
                    {cloudEmail
                      ? isEn
                        ? 'Delete all cloud & local Saku data?'
                        : 'Hapus seluruh data akun & kembalikan ke awal?'
                      : isEn
                        ? 'Delete all local Saku data on this device?'
                        : 'Hapus seluruh data lokal di perangkat ini?'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className={`h-9 rounded-full px-3.5 text-xs font-bold ${
                        isDark ? 'bg-white/10 text-white' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {isEn ? 'Cancel' : 'Batal'}
                    </button>
                    <button
                      type="button"
                      data-testid="account-modal-confirm-reset"
                      disabled={isDeleting}
                      onClick={() => {
                        setIsDeleting(true);
                        void Promise.resolve(onResetAll())
                          .then((res) => {
                            setConfirmDelete(false);
                            if (res !== false) {
                              setNotice(
                                isEn
                                  ? 'All data deleted and reset cleanly.'
                                  : 'Semua data berhasil dihapus dan direset.'
                              );
                            }
                          })
                          .finally(() => setIsDeleting(false));
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-xs font-bold text-white disabled:opacity-60"
                    >
                      {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{isEn ? 'Delete All' : 'Hapus'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="account-modal-reset-btn"
                  onClick={() => setConfirmDelete(true)}
                  className="flex min-h-[36px] w-full items-center justify-between text-left text-[#F26D6D]"
                >
                  <div className="flex items-center gap-3">
                    <Trash2 className="h-5 w-5 shrink-0" />
                    <span className="text-sm font-bold">
                      {isEn ? 'Delete Account Data' : 'Hapus Semua Data'}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 opacity-70" />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </SettingsFullModalShell>
  );
}

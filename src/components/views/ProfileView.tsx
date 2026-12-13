import { ArrowLeft, Check, ChevronRight, Cloud, CloudOff, Link2, Loader2, LogIn, LogOut, Pencil, Share2, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CloudSyncStatus } from '../../hooks/usePrototypeFinance';
import type { AppThemeMode, UserProfile } from '../../types/finance';
import type { StreakProfile } from '../../utils/financeModules';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { validateProfileInput } from '../../utils/transactionOps';
import { PixelDragonMascot } from '../shared/PixelDragonMascot';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';

interface ProfileViewProps {
  profile: UserProfile;
  photoUrl?: string | null;
  streakDays: number;
  streakProfile: StreakProfile;
  theme?: AppThemeMode;
  cloudEmail?: string | null;
  cloudSyncStatus?: CloudSyncStatus;
  isGuestMode?: boolean;
  demoModeEnabled?: boolean;
  isAuthBusy?: boolean;
  onBindGoogle?: () => Promise<boolean>;
  onSignInGoogle?: () => Promise<boolean>;
  onSignOutCloud?: () => Promise<void>;
  onExitGuestToLogin?: () => void;
  onToggleDemoMode?: (enable: boolean) => Promise<void>;
  onBack: () => void;
  onOpenStreak: () => void;
  onOpenShareReport?: () => void;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'email'>>) => void;
  onTogglePinnedBadge: (badgeId: string) => void;
}

export function ProfileView({
  profile,
  photoUrl = null,
  streakDays,
  streakProfile,
  theme = 'duotone',
  cloudEmail = null,
  cloudSyncStatus = 'local',
  isGuestMode = false,
  demoModeEnabled = false,
  isAuthBusy = false,
  onBindGoogle,
  onSignInGoogle,
  onSignOutCloud,
  onExitGuestToLogin,
  onToggleDemoMode,
  onBack,
  onOpenStreak,
  onOpenShareReport,
  onUpdateProfile,
  onTogglePinnedBadge,
}: ProfileViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isDarkSurface = surface.isDarkSheet;
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [emailInput, setEmailInput] = useState(profile.email);
  const [formError, setFormError] = useState('');
  const [activeBadgeHint, setActiveBadgeHint] = useState<string | null>(null);
  const [avatarImgError, setAvatarImgError] = useState(false);

  useEffect(() => {
    setAvatarImgError(false);
  }, [photoUrl]);

  const unlockedCount = streakProfile.badges.filter((b) => b.unlocked).length;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProfileInput(nameInput, emailInput);
    if (!check.ok) {
      setFormError(check.error ?? 'Periksa kembali data profil Anda.');
      return;
    }
    setFormError('');
    onUpdateProfile({ name: nameInput, email: emailInput });
    setIsEditing(false);
  };

  return (
    <div
      data-testid="profile-view"
      className={`flex flex-1 flex-col lg:mx-auto lg:my-2 lg:w-full lg:max-w-5xl lg:rounded-[30px] ${
        isDarkSurface ? 'bg-[#0E1109] text-white' : 'bg-[#F5F6F3] text-neutral-900'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-5 lg:px-6 pt-safe lg:pt-5 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Lainnya"
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              isDarkSurface
                ? 'bg-white/10 text-white hover:bg-white/15'
                : 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200'
            }`}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-extrabold tracking-tight">Profil</h1>
        </div>

        <div className="flex items-center gap-2">
          {onOpenShareReport && (
            <button
              type="button"
              onClick={onOpenShareReport}
              data-testid="profile-share-report-btn"
              className="flex h-11 items-center gap-1.5 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Bagikan rapor</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setNameInput(profile.name);
              setEmailInput(profile.email);
              setFormError('');
              setIsEditing((prev) => !prev);
            }}
            aria-label={isEditing ? 'Batal edit profil' : 'Ubah profil'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              isDarkSurface
                ? 'bg-white/10 text-white hover:bg-white/15'
                : 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200'
            }`}
          >
            {isEditing ? <X className="h-5 w-5" /> : <Pencil className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Main Responsive 2-Col Grid */}
      <div className="grid grid-cols-1 gap-6 px-5 lg:px-6 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 lg:grid-cols-12">
        {/* Left Column: Identity + Streak Card */}
        <div className="space-y-5 lg:col-span-5">
          {isEditing ? (
            <form
              onSubmit={handleSaveProfile}
              className={`space-y-3 rounded-[26px] p-5 shadow-xs ${
                isDarkSurface
                  ? 'bg-[#171A12] border border-white/10 text-white'
                  : 'bg-white text-neutral-900'
              }`}
            >
              <div>
                <label
                  htmlFor="profile-name-input"
                  className={`mb-1 block text-xs font-semibold ${
                    isDarkSurface ? 'text-white/70' : 'text-neutral-500'
                  }`}
                >
                  Nama Lengkap
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setFormError('');
                  }}
                  className={`h-11 w-full rounded-xl border px-3 text-sm font-semibold focus:outline-none ${
                    isDarkSurface
                      ? 'border-white/15 bg-white/10 text-white focus:border-saku-lime'
                      : 'border-neutral-200 bg-white text-neutral-900 focus:border-[#0E1109]'
                  }`}
                />
              </div>
              <div>
                <label
                  htmlFor="profile-email-input"
                  className={`mb-1 block text-xs font-semibold ${
                    isDarkSurface ? 'text-white/70' : 'text-neutral-500'
                  }`}
                >
                  Email
                </label>
                <input
                  id="profile-email-input"
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setFormError('');
                  }}
                  className={`h-11 w-full rounded-xl border px-3 text-sm font-semibold focus:outline-none ${
                    isDarkSurface
                      ? 'border-white/15 bg-white/10 text-white focus:border-saku-lime'
                      : 'border-neutral-200 bg-white text-neutral-900 focus:border-[#0E1109]'
                  }`}
                />
              </div>
              {formError && (
                <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                  {formError}
                </p>
              )}
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
                <span>Simpan Profil</span>
              </button>
            </form>
          ) : (
            <div
              className={`relative overflow-hidden rounded-[26px] p-5 ${
                isDarkSurface
                  ? 'bg-[#171A12] border border-white/10 text-white'
                  : 'bg-white text-neutral-900 shadow-xs'
              }`}
            >
              <SubtleCardMotif variant={0} isLight={!isDarkSurface} />
              <div className="relative z-10 flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-saku-lime text-2xl font-extrabold text-[var(--saku-accent-fg)] shadow-xs">
                  {photoUrl && !avatarImgError ? (
                    <img
                      src={photoUrl}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarImgError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    profile.avatarInitial
                  )}
                </div>
                <div className="min-w-0">
                  <h2
                    className={`truncate font-display text-xl font-extrabold tracking-tight ${
                      isDarkSurface ? 'text-white' : 'text-neutral-900'
                    }`}
                  >
                    {profile.name}
                  </h2>
                  <p className={`truncate text-sm ${isDarkSurface ? 'text-white/70' : 'text-neutral-500'}`}>
                    {cloudEmail || profile.email}
                  </p>
                  <p className={`mt-1 text-xs font-semibold ${surface.accentTextOnSurface}`}>
                    {cloudEmail
                      ? 'Gratis selamanya · Tersinkron di Akun Google'
                      : 'Gratis selamanya · Tersimpan lokal di perangkat'}
                  </p>
                </div>
              </div>

              {demoModeEnabled && onToggleDemoMode && (
                <div
                  className={`relative z-10 mt-3.5 flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs ${
                    isDarkSurface
                      ? 'border-saku-lime/30 bg-saku-lime/12'
                      : 'border-[#3F6212]/20 bg-[#ECFCCB]'
                  }`}
                >
                  <span
                    className={`font-bold ${isDarkSurface ? 'text-saku-lime' : 'text-[#3F6212]'}`}
                  >
                    Data Demo sedang aktif
                  </span>
                  <button
                    type="button"
                    onClick={() => void onToggleDemoMode(false)}
                    className="rounded-full bg-saku-lime px-2.5 py-1 text-[11px] font-extrabold text-[var(--saku-accent-fg)]"
                  >
                    Matikan
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Cloud Sync / Bind vs Login & Logout Card */}
          <div
            data-testid="profile-cloud-sync-card"
            className={`rounded-[24px] p-4 ${
              isDarkSurface
                ? 'bg-[#171A12] border border-white/10 text-white'
                : 'bg-white text-neutral-900 shadow-2xs'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    cloudEmail
                      ? isDarkSurface
                        ? 'bg-saku-lime/20 text-saku-lime'
                        : 'bg-neutral-100 text-[var(--saku-accent-light-ink)]'
                      : isDarkSurface
                        ? 'bg-white/10 text-white/70'
                        : 'bg-neutral-100 text-neutral-500'
                  }`}
                >
                  {cloudEmail ? <Cloud className="h-5 w-5" /> : <CloudOff className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-bold ${isDarkSurface ? 'text-white' : 'text-neutral-900'}`}>
                    {cloudEmail ? 'Sinkron Firebase Aktif' : 'Mode Tanpa Akun (Lokal)'}
                  </p>
                  <p className={`truncate text-xs ${isDarkSurface ? 'text-white/65' : 'text-neutral-500'}`}>
                    {cloudEmail
                      ? cloudSyncStatus === 'syncing'
                        ? `Menyinkronkan · ${cloudEmail}`
                        : cloudSyncStatus === 'error'
                          ? `Menunggu koneksi · ${cloudEmail}`
                          : `Tersimpan di akun · ${cloudEmail}`
                      : 'Bind data lokal ke akun Google atau masuk akun lain'}
                  </p>
                </div>
              </div>

              {cloudEmail && onSignOutCloud && (
                <button
                  type="button"
                  data-testid="profile-signout-btn"
                  disabled={isAuthBusy}
                  onClick={() => void onSignOutCloud()}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold transition-colors disabled:opacity-50 ${
                    isDarkSurface
                      ? 'bg-red-500/15 text-[#FCA5A5] hover:bg-red-500/25'
                      : 'bg-red-50 text-red-600 hover:bg-red-100'
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              )}
            </div>

            {!cloudEmail && (
              <div className="mt-3.5 space-y-2">
                {onBindGoogle && (
                  <button
                    type="button"
                    data-testid="profile-bind-google-btn"
                    disabled={isAuthBusy}
                    onClick={() => void onBindGoogle()}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98] hover:bg-saku-lime-hover disabled:opacity-50"
                  >
                    {isAuthBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span>Bind Akun &amp; Pindahkan Data Lokal</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {onSignInGoogle && (
                    <button
                      type="button"
                      data-testid="profile-google-signin-btn"
                      disabled={isAuthBusy}
                      onClick={() => void onSignInGoogle()}
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition-colors disabled:opacity-50 ${
                        isDarkSurface
                          ? 'bg-white/10 text-white hover:bg-white/15'
                          : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                      }`}
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Login Akun Lain</span>
                    </button>
                  )}

                  {isGuestMode && onExitGuestToLogin && (
                    <button
                      type="button"
                      data-testid="profile-exit-guest-btn"
                      onClick={onExitGuestToLogin}
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition-colors ${
                        isDarkSurface
                          ? 'bg-white/[0.06] text-white/75 hover:bg-white/12'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar Guest</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Clickable Streak Card */}
          <button
            type="button"
            onClick={onOpenStreak}
            data-testid="profile-streak-card"
            className={`relative overflow-hidden w-full rounded-[26px] p-5 text-left shadow-xs transition-transform active:scale-[0.99] ${
              isDarkSurface
                ? 'bg-[#171A12] border border-white/10 text-white'
                : 'bg-white text-neutral-900'
            }`}
          >
            <SubtleCardMotif variant={2} isLight={!isDarkSurface} />
            <div className="relative z-10">
              <div className="flex items-center gap-3.5">
                <div className="shrink-0">
                  <PixelDragonMascot level={streakProfile.level} size={74} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${isDarkSurface ? 'text-white/65' : 'text-neutral-500'}`}>
                    Streak mencatat
                  </p>
                  <p
                    className={`font-display text-[30px] font-black leading-tight tracking-tight tabular-nums ${
                      isDarkSurface ? 'text-white' : 'text-neutral-900'
                    }`}
                  >
                    {streakDays} hari
                  </p>
                  <p className={`text-xs font-semibold ${isDarkSurface ? 'text-white/85' : 'text-neutral-700'}`}>
                    {streakProfile.stageLabel}
                  </p>
                </div>
                <ChevronRight
                  className={`h-5 w-5 shrink-0 ${isDarkSurface ? 'text-white/40' : 'text-neutral-400'}`}
                />
              </div>

              <div
                className={`mt-4 h-2 w-full overflow-hidden rounded-full ${
                  isDarkSurface ? 'bg-white/12' : 'bg-neutral-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-saku-lime transition-all"
                  style={{ width: `${streakProfile.progressPercent}%` }}
                />
              </div>

              <p className={`mt-2.5 text-xs ${isDarkSurface ? 'text-white/65' : 'text-neutral-500'}`}>
                {streakProfile.nextStageLabel
                  ? `${streakProfile.daysToNextStage} hari menuju ${streakProfile.nextStageLabel} · rekor ${profile.longestStreak} hari`
                  : `Tahap maksimal tercapai · rekor ${profile.longestStreak} hari`}
              </p>
            </div>
          </button>

          {/* Perisai Streak card */}
          <div
            className={`flex items-center justify-between rounded-[24px] px-4 py-3.5 ${
              isDarkSurface
                ? 'bg-[#171A12] border border-white/10'
                : 'bg-white shadow-2xs'
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  isDarkSurface
                    ? 'bg-saku-lime/20 text-saku-lime'
                    : 'bg-neutral-100 text-[var(--saku-accent-light-ink)]'
                }`}
              >
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className={`text-sm font-bold ${isDarkSurface ? 'text-white' : 'text-neutral-900'}`}>
                  Perisai streak
                </p>
                <p className={`text-xs ${isDarkSurface ? 'text-white/65' : 'text-neutral-500'}`}>
                  Melindungi streak 2x per bulan
                </p>
              </div>
            </div>
            <span className={`text-xs font-extrabold ${surface.accentTextOnSurface}`}>
              Aktif
            </span>
          </div>
        </div>

        {/* Right Column: Lencana Showcase & Grid */}
        <div
          className={`lg:col-span-7 rounded-[26px] p-5 ${
            isDarkSurface
              ? 'bg-[#171A12] border border-white/10'
              : 'bg-white shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className={`font-display text-base font-extrabold ${isDarkSurface ? 'text-white' : 'text-neutral-900'}`}>
              Lencana{' '}
              <span className={`font-semibold tabular-nums ${isDarkSurface ? 'text-white/50' : 'text-neutral-400'}`}>
                {unlockedCount}/{streakProfile.badges.length}
              </span>
            </h3>
            <span className={`text-xs font-medium ${isDarkSurface ? 'text-white/60' : 'text-neutral-500'}`}>
              Pilih 3 untuk dipajang
            </span>
          </div>

          {/* 3 Showcase Slots */}
          <div className="mt-3.5 grid grid-cols-3 gap-2.5">
            {profile.pinnedBadges.map((badgeId, slotIdx) => {
              const badge = badgeId
                ? streakProfile.badges.find((b) => b.id === badgeId)
                : null;

              return badge ? (
                <button
                  key={`slot-${slotIdx}`}
                  type="button"
                  onClick={() => onTogglePinnedBadge(badge.id)}
                  className={`flex h-22 flex-col items-center justify-center rounded-2xl border px-2 text-center transition-colors ${
                    isDarkSurface
                      ? 'border-white/15 bg-white/[0.06] hover:bg-white/[0.11]'
                      : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100'
                  }`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-saku-lime/70 bg-[#14170F] text-xs font-black text-saku-lime">
                    {badge.code}
                  </span>
                  <span
                    className={`mt-1.5 w-full truncate text-[11px] font-bold ${
                      isDarkSurface ? 'text-white' : 'text-neutral-800'
                    }`}
                  >
                    {badge.title}
                  </span>
                </button>
              ) : (
                <div
                  key={`slot-${slotIdx}`}
                  className={`flex h-22 items-center justify-center rounded-2xl border border-dashed px-2 text-center text-[11px] font-medium leading-tight ${
                    isDarkSurface
                      ? 'border-white/20 text-white/45'
                      : 'border-neutral-300 text-neutral-400'
                  }`}
                >
                  Slot kosong
                </div>
              );
            })}
          </div>

          {/* Badge Grid */}
          <div className="mt-4 grid grid-cols-5 gap-2.5">
            {streakProfile.badges.map((badge) => {
              const isPinned = profile.pinnedBadges.includes(badge.id);
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => {
                    setActiveBadgeHint(`${badge.title}: ${badge.description}`);
                    if (badge.unlocked) {
                      onTogglePinnedBadge(badge.id);
                    }
                  }}
                  aria-label={`${badge.title} (${badge.unlocked ? 'Terbuka' : 'Terkunci'})`}
                  className={`relative flex aspect-square items-center justify-center rounded-2xl border-2 transition-transform active:scale-95 ${
                    badge.unlocked
                      ? isPinned
                        ? 'border-saku-lime bg-[#14170F] text-saku-lime shadow-sm'
                        : 'border-amber-500/60 bg-[#1A1D14] text-white shadow-xs'
                      : isDarkSurface
                        ? 'border-white/10 bg-white/[0.04] text-white/30'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-300'
                  }`}
                >
                  <span className="text-sm font-black tracking-tight tabular-nums">
                    {badge.code}
                  </span>
                </button>
              );
            })}
          </div>

          {activeBadgeHint && (
            <p
              className={`mt-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                isDarkSurface
                  ? 'bg-white/[0.06] text-white/85'
                  : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              {activeBadgeHint}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

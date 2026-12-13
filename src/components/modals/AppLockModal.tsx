import { Check, ChevronRight, Fingerprint, Grid3X3, Hash, Lock, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  checkBiometricCapability,
  getStoredSecurityPattern,
  getStoredSecurityPin,
  saveStoredSecurityPattern,
  saveStoredSecurityPin,
  type BiometricCapability,
} from '../../services/biometricAuth';
import type { AppLockMethod, AppSettings } from '../../types/finance';
import {
  getNativeFeatureStatus,
  getWebUnavailableMessage,
} from '../../utils/platformCapabilities';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { PatternPad } from '../auth/PatternPad';
import { SettingsFullModalShell } from './SettingsFullModalShell';

interface AppLockModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onLockNow: () => void;
}

export function AppLockModal({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
  onLockNow,
}: AppLockModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;

  const [biometricCap, setBiometricCap] = useState<BiometricCapability | null>(null);
  const [hasPin, setHasPin] = useState(() => Boolean(getStoredSecurityPin()));
  const [hasPattern, setHasPattern] = useState(() => Boolean(getStoredSecurityPattern()));
  const [editorMode, setEditorMode] = useState<'none' | 'pin' | 'pattern'>('none');
  const [pinDraft, setPinDraft] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const activeMethod: AppLockMethod = settings.appLockMethod ?? 'biometric';

  useEffect(() => {
    if (!isOpen) return;
    setHasPin(Boolean(getStoredSecurityPin()));
    setHasPattern(Boolean(getStoredSecurityPattern()));
    setNotice(null);
    let active = true;
    checkBiometricCapability().then((cap) => {
      if (active) setBiometricCap(cap);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const cardCls = isDark
    ? 'rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08]'
    : 'rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.05]';

  const switchTrack = (checked: boolean) =>
    `relative h-7 w-12 shrink-0 rounded-full transition-colors ${
      checked
        ? isDark
          ? 'bg-saku-lime/25 ring-1 ring-saku-lime/50'
          : 'bg-[#0E1109]'
        : isDark
          ? 'bg-white/15'
          : 'bg-neutral-200'
    }`;

  const switchThumb = (checked: boolean) =>
    `absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
      checked ? 'translate-x-5 bg-saku-lime' : 'translate-x-0 bg-white shadow-xs'
    }`;

  const isNativeBioSupported =
    getNativeFeatureStatus('biometric_hardware').available ||
    biometricCap?.runtime === 'capacitor-native' ||
    biometricCap?.runtime === 'webauthn';

  const handleToggleRequireLock = () => {
    if (!settings.appLockEnabled) {
      if (!isNativeBioSupported && activeMethod === 'biometric') {
        if (hasPin) {
          onUpdateSettings({ appLockEnabled: true, appLockMethod: 'pin' });
          setNotice(
            isEn
              ? 'App lock enabled with Saku PIN (device biometrics are only available in the Android app).'
              : 'Kunci aplikasi diaktifkan dengan PIN Saku (biometrik perangkat hanya tersedia di aplikasi Android).'
          );
          return;
        }
        if (hasPattern) {
          onUpdateSettings({ appLockEnabled: true, appLockMethod: 'pattern' });
          setNotice(
            isEn
              ? 'App lock enabled with Saku Pattern (device biometrics are only available in the Android app).'
              : 'Kunci aplikasi diaktifkan dengan Pola Saku (biometrik perangkat hanya tersedia di aplikasi Android).'
          );
          return;
        }
        setEditorMode('pin');
        setNotice(
          isEn
            ? 'Device biometrics are unavailable on the web. Set a Saku PIN or Pattern below to enable App Lock.'
            : 'Maaf, sensor biometrik tidak tersedia di web. Atur PIN Saku atau Pola Saku di bawah untuk mengaktifkan kunci.'
        );
        return;
      }
    }
    onUpdateSettings({ appLockEnabled: !settings.appLockEnabled });
  };

  const handleSelectMethod = (method: AppLockMethod) => {
    if (method === 'biometric' && !isNativeBioSupported) {
      setNotice(getWebUnavailableMessage('biometric_hardware', settings.language));
      if (!hasPin && !hasPattern) {
        setEditorMode('pin');
      }
      return;
    }
    if (method === 'pin' && !hasPin) {
      setEditorMode('pin');
      setPinDraft('');
      setNotice(
        isEn
          ? 'Set a 4–6 digit Saku PIN first.'
          : 'Atur 4–6 angka PIN Saku terlebih dahulu.'
      );
      return;
    }
    if (method === 'pattern' && !hasPattern) {
      setEditorMode('pattern');
      setNotice(
        isEn
          ? 'Draw a pattern connecting at least 4 dots.'
          : 'Gambar pola minimal 4 titik untuk mengaktifkan.'
      );
      return;
    }
    onUpdateSettings({ appLockMethod: method, appLockEnabled: true });
    setEditorMode('none');
    setNotice(
      method === 'biometric'
        ? isEn
          ? 'Device biometric unlock enabled.'
          : 'Kunci perangkat / biometrik diaktifkan.'
        : method === 'pin'
          ? isEn
            ? 'Saku PIN unlock enabled.'
            : 'Kunci PIN Saku diaktifkan.'
          : isEn
            ? 'Saku Pattern unlock enabled.'
            : 'Kunci Pola Saku diaktifkan.'
    );
  };

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'App Lock' : 'Kunci Aplikasi'}
      theme={settings.theme}
      onClose={onClose}
      testId="app-lock-modal"
    >
      <div className="space-y-5">
        {notice && (
          <div
            role="status"
            data-testid="applock-notice"
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold leading-relaxed ${
              isDark
                ? 'border-saku-lime/35 bg-[#151A0E] text-white'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            {notice}
          </div>
        )}

        {/* Require Unlock Toggle */}
        <div className={`${cardCls} px-4 py-3.5`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-bold">
                {isEn ? 'Require unlock to open' : 'Wajibkan buka kunci saat membuka Saku'}
              </p>
              <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>
                {isNativeBioSupported && biometricCap?.label
                  ? biometricCap.label
                  : isEn
                    ? 'Protected with Saku PIN or Pattern (biometric hardware active in Android app)'
                    : 'Gunakan PIN atau Pola di web · Sidik jari/wajah aktif di aplikasi Android'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.appLockEnabled}
              aria-label={isEn ? 'Require unlock to open' : 'Wajibkan buka kunci'}
              data-testid="applock-require-toggle"
              onClick={handleToggleRequireLock}
              className={switchTrack(settings.appLockEnabled)}
            >
              <span className={switchThumb(settings.appLockEnabled)} />
            </button>
          </div>
        </div>

        {/* Unlock With Section */}
        <section>
          <h3 className={`mb-2.5 px-1 text-sm font-extrabold ${surface.primaryText}`}>
            {isEn ? 'Unlock With' : 'Buka Dengan'}
          </h3>

          <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
            {/* Option 1: Phone Unlock / Biometric */}
            <button
              type="button"
              data-testid="applock-method-biometric"
              onClick={() => handleSelectMethod('biometric')}
              className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:opacity-80"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-500">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold">
                    {isEn ? 'Phone unlock' : 'Kunci Perangkat / Biometrik'}
                  </p>
                  <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                    {isEn
                      ? "Fingerprint, face or the phone's screen lock"
                      : 'Sidik jari, pengenalan wajah, atau kunci layar'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeMethod === 'biometric' && settings.appLockEnabled && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                  </span>
                )}
                <ChevronRight className={`h-4 w-4 ${surface.mutedText}`} />
              </div>
            </button>

            {/* Option 2: Saku PIN */}
            <div className="px-4 py-3.5">
              <div className="flex min-h-[48px] items-center justify-between gap-3">
                <button
                  type="button"
                  data-testid="applock-method-pin"
                  onClick={() => handleSelectMethod('pin')}
                  className="flex flex-1 items-center gap-3.5 text-left min-w-0"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                    <Hash className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold">
                      {isEn ? 'Saku PIN' : 'PIN Saku'}
                    </p>
                    <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                      {hasPin
                        ? isEn
                          ? '4–6 digits configured for Saku'
                          : '4–6 angka sudah tersimpan khusus untuk Saku'
                        : isEn
                          ? '4–6 digits, just for Saku'
                          : '4–6 angka khusus untuk membuka Saku'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {activeMethod === 'pin' && settings.appLockEnabled && hasPin && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                      <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    </span>
                  )}
                  <button
                    type="button"
                    data-testid="applock-edit-pin-btn"
                    onClick={() => {
                      setEditorMode((m) => (m === 'pin' ? 'none' : 'pin'));
                      setPinDraft('');
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      isDark
                        ? 'bg-white/10 text-white hover:bg-white/15'
                        : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                    }`}
                  >
                    {hasPin ? (isEn ? 'Change' : 'Ubah') : isEn ? 'Set' : 'Atur'}
                  </button>
                </div>
              </div>

              {editorMode === 'pin' && (
                <div className="mt-3 flex flex-wrap items-center gap-2 pl-[54px]">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinDraft}
                    data-testid="applock-pin-input"
                    onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={isEn ? '4-6 digit PIN' : '4-6 angka PIN'}
                    className={`h-11 w-40 rounded-xl border px-3 text-sm font-bold tracking-widest tabular-nums focus:outline-none ${
                      isDark
                        ? 'border-white/20 bg-white/10 text-white placeholder:text-white/40 focus:border-saku-lime'
                        : 'border-neutral-300 bg-[#F8F9F6] text-neutral-900 focus:border-[#0E1109]'
                    }`}
                  />
                  <button
                    type="button"
                    data-testid="applock-pin-save-btn"
                    onClick={() => {
                      if (pinDraft.length < 4) {
                        setNotice(
                          isEn
                            ? 'PIN must be at least 4 digits.'
                            : 'PIN minimal harus 4 angka.'
                        );
                        return;
                      }
                      saveStoredSecurityPin(pinDraft);
                      setHasPin(true);
                      setPinDraft('');
                      setEditorMode('none');
                      onUpdateSettings({ appLockEnabled: true, appLockMethod: 'pin' });
                      setNotice(
                        isEn
                          ? 'Saku PIN saved and activated.'
                          : 'PIN Saku berhasil disimpan dan diaktifkan.'
                      );
                    }}
                    className="h-11 rounded-xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)]"
                  >
                    {isEn ? 'Save PIN' : 'Simpan PIN'}
                  </button>
                  {hasPin && (
                    <button
                      type="button"
                      onClick={() => {
                        saveStoredSecurityPin(null);
                        setHasPin(false);
                        setEditorMode('none');
                        if (activeMethod === 'pin') {
                          onUpdateSettings({ appLockMethod: 'biometric' });
                        }
                        setNotice(isEn ? 'Saku PIN removed.' : 'PIN Saku dihapus.');
                      }}
                      className={`h-11 rounded-xl px-3 text-xs font-semibold ${
                        isDark ? 'bg-white/10 text-white/75' : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {isEn ? 'Delete' : 'Hapus'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Option 3: Saku Pattern */}
            <div className="px-4 py-3.5">
              <div className="flex min-h-[48px] items-center justify-between gap-3">
                <button
                  type="button"
                  data-testid="applock-method-pattern"
                  onClick={() => handleSelectMethod('pattern')}
                  className="flex flex-1 items-center gap-3.5 text-left min-w-0"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                    <Grid3X3 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold">
                      {isEn ? 'Saku pattern' : 'Pola Saku'}
                    </p>
                    <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                      {hasPattern
                        ? isEn
                          ? 'Pattern configured · 4+ dots'
                          : 'Pola sudah tersimpan · 4+ titik'
                        : isEn
                          ? '4 or more dots, just for Saku'
                          : '4 titik atau lebih, khusus untuk Saku'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {activeMethod === 'pattern' && settings.appLockEnabled && hasPattern && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                      <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    </span>
                  )}
                  <button
                    type="button"
                    data-testid="applock-edit-pattern-btn"
                    onClick={() =>
                      setEditorMode((m) => (m === 'pattern' ? 'none' : 'pattern'))
                    }
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      isDark
                        ? 'bg-white/10 text-white hover:bg-white/15'
                        : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                    }`}
                  >
                    {hasPattern ? (isEn ? 'Change' : 'Ubah') : isEn ? 'Set' : 'Atur'}
                  </button>
                </div>
              </div>

              {editorMode === 'pattern' && (
                <div className="mt-4 flex flex-col items-center gap-3 pb-2">
                  <p className={`text-xs font-semibold ${surface.secondaryText}`}>
                    {isEn
                      ? 'Drag across at least 4 dots to set your new pattern'
                      : 'Usap minimal 4 titik untuk menyimpan pola baru'}
                  </p>
                  <PatternPad
                    isLightSurface={!isDark}
                    testIdPrefix="applock-setup-pattern-pad"
                    onComplete={(seq) => {
                      if (seq.length < 4) {
                        setNotice(
                          isEn
                            ? 'Connect at least 4 dots for your pattern.'
                            : 'Hubungkan minimal 4 titik untuk membuat pola.'
                        );
                        return;
                      }
                      saveStoredSecurityPattern(seq);
                      setHasPattern(true);
                      setEditorMode('none');
                      onUpdateSettings({ appLockEnabled: true, appLockMethod: 'pattern' });
                      setNotice(
                        isEn
                          ? `Pattern (${seq.length} dots) saved and activated.`
                          : `Pola (${seq.length} titik) berhasil disimpan dan diaktifkan.`
                      );
                    }}
                  />
                  {hasPattern && (
                    <button
                      type="button"
                      onClick={() => {
                        saveStoredSecurityPattern(null);
                        setHasPattern(false);
                        setEditorMode('none');
                        if (activeMethod === 'pattern') {
                          onUpdateSettings({ appLockMethod: 'biometric' });
                        }
                        setNotice(isEn ? 'Saku pattern removed.' : 'Pola Saku dihapus.');
                      }}
                      className={`h-9 rounded-full px-4 text-xs font-semibold ${
                        isDark ? 'bg-white/10 text-white/75' : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {isEn ? 'Remove Pattern' : 'Hapus Pola'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Test Lock Now Action */}
        <button
          type="button"
          data-testid="applock-test-now-btn"
          onClick={() => {
            onClose();
            onLockNow();
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform active:scale-[0.98] hover:bg-saku-lime-hover"
        >
          {activeMethod === 'biometric' ? (
            <Fingerprint className="h-4.5 w-4.5 stroke-[2.3]" />
          ) : (
            <Lock className="h-4.5 w-4.5 stroke-[2.3]" />
          )}
          <span>{isEn ? 'Test Lock Screen Now' : 'Tes Layar Kunci Sekarang'}</span>
        </button>
      </div>
    </SettingsFullModalShell>
  );
}

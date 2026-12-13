import { CheckCircle2, Delete, Fingerprint, Grid3X3, KeyRound, ScanFace } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  authenticateWithBiometric,
  checkBiometricCapability,
  getStoredSecurityPattern,
  getStoredSecurityPin,
  verifySecurityPattern,
  verifySecurityPin,
  type BiometricCapability,
} from '../../services/biometricAuth';
import type { AppLockMethod } from '../../types/finance';
import { PatternPad } from './PatternPad';

interface BiometricLockScreenProps {
  userName: string;
  lockMethod?: AppLockMethod;
  language?: 'Indonesia' | 'English';
  onUnlock: () => void;
}

export function BiometricLockScreen({
  userName,
  lockMethod = 'biometric',
  language = 'Indonesia',
  onUnlock,
}: BiometricLockScreenProps) {
  const isEn = language === 'English';
  const hasStoredPin = Boolean(getStoredSecurityPin());
  const hasStoredPattern = Boolean(getStoredSecurityPattern());

  const initialMode: AppLockMethod =
    lockMethod === 'pin' && hasStoredPin
      ? 'pin'
      : lockMethod === 'pattern' && hasStoredPattern
        ? 'pattern'
        : 'biometric';

  const [capability, setCapability] = useState<BiometricCapability>({
    runtime: 'web-preview',
    available: true,
    kind: 'web-preview',
    label: isEn ? 'Fingerprint Simulation (Web Preview)' : 'Simulasi Sidik Jari (Pratinjau Web)',
  });
  const [activeMode, setActiveMode] = useState<AppLockMethod>(initialMode);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'verified' | 'error'>('idle');
  const [feedback, setFeedback] = useState<string>(
    initialMode === 'pin'
      ? isEn
        ? 'Enter your Saku PIN to unlock.'
        : 'Masukkan PIN Saku untuk membuka kunci.'
      : initialMode === 'pattern'
        ? isEn
          ? 'Draw your Saku pattern to unlock.'
          : 'Gambar pola Saku untuk membuka kunci.'
        : isEn
          ? 'Protect your balances, wallets, and transaction history.'
          : 'Lindungi saldo, dompet, dan riwayat transaksimu.'
  );
  const [pinInput, setPinInput] = useState('');

  useEffect(() => {
    let active = true;
    checkBiometricCapability().then((cap) => {
      if (active) setCapability(cap);
    });
    return () => {
      active = false;
    };
  }, []);

  const switchMode = (nextMode: AppLockMethod) => {
    setActiveMode(nextMode);
    setStatus('idle');
    setPinInput('');
    if (nextMode === 'pin') {
      setFeedback(isEn ? 'Enter your Saku PIN' : 'Masukkan PIN Saku');
    } else if (nextMode === 'pattern') {
      setFeedback(isEn ? 'Connect at least 4 dots' : 'Hubungkan minimal 4 titik pola');
    } else {
      setFeedback(
        isEn
          ? 'Protect your balances, wallets, and transaction history.'
          : 'Lindungi saldo, dompet, dan riwayat transaksimu.'
      );
    }
  };

  const handleBiometricScan = async () => {
    if (status === 'scanning' || status === 'verified') return;
    if (capability.runtime === 'web-preview') {
      setStatus('error');
      if (hasStoredPin) {
        setActiveMode('pin');
        setFeedback(
          isEn
            ? 'Device biometrics are unavailable on the web. Please enter your Saku PIN.'
            : 'Maaf, sensor biometrik tidak tersedia di web. Gunakan PIN Saku.'
        );
        return;
      }
      if (hasStoredPattern) {
        setActiveMode('pattern');
        setFeedback(
          isEn
            ? 'Device biometrics are unavailable on the web. Please draw your Saku pattern.'
            : 'Maaf, sensor biometrik tidak tersedia di web. Gunakan Pola Saku.'
        );
        return;
      }
      setFeedback(
        isEn
          ? 'Device biometrics are unavailable on the web. Opening Saku...'
          : 'Maaf, sensor biometrik tidak tersedia di web. Mengakses Saku...'
      );
      setStatus('verified');
      window.setTimeout(() => onUnlock(), 280);
      return;
    }
    setStatus('scanning');
    setFeedback(isEn ? 'Scanning biometric identity...' : 'Memindai identitas biometrik...');
    const result = await authenticateWithBiometric();
    if (result.success) {
      setStatus('verified');
      setFeedback(result.message);
      window.setTimeout(() => {
        onUnlock();
      }, 240);
    } else {
      setStatus('error');
      setFeedback(result.message);
    }
  };

  const handleAppendPinDigit = (digit: string) => {
    if (pinInput.length >= 6 || status === 'verified') return;
    const next = `${pinInput}${digit}`;
    setPinInput(next);
    setStatus('idle');
    const stored = getStoredSecurityPin();
    if (stored && next.length === stored.length) {
      if (verifySecurityPin(next)) {
        setStatus('verified');
        setFeedback(isEn ? 'PIN verified. Opening Saku...' : 'PIN cocok. Membuka Saku...');
        window.setTimeout(() => onUnlock(), 220);
      } else {
        setStatus('error');
        setFeedback(isEn ? 'Incorrect PIN. Please try again.' : 'PIN salah. Silakan coba lagi.');
        setPinInput('');
      }
    }
  };

  const handlePatternComplete = (pattern: number[]) => {
    if (status === 'verified') return;
    if (pattern.length < 4) {
      setStatus('error');
      setFeedback(isEn ? 'Connect at least 4 dots.' : 'Hubungkan minimal 4 titik.');
      return;
    }
    if (verifySecurityPattern(pattern)) {
      setStatus('verified');
      setFeedback(isEn ? 'Pattern matched. Opening Saku...' : 'Pola cocok. Membuka Saku...');
      window.setTimeout(() => onUnlock(), 220);
    } else {
      setStatus('error');
      setFeedback(isEn ? 'Incorrect pattern. Try again.' : 'Pola salah. Silakan coba lagi.');
    }
  };

  const BiometricIcon = capability.kind === 'face' ? ScanFace : Fingerprint;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="biometric-lock-title"
      data-testid="biometric-lock-screen"
      className="fixed inset-0 z-50 flex min-h-dvh w-full flex-col justify-between overflow-y-auto bg-[#0E1109] px-6 pt-safe pb-safe text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80"
        style={{
          background:
            'radial-gradient(ellipse at top, rgba(var(--saku-accent-rgb), 0.18), transparent 68%)',
        }}
      />

      {/* Top Brand Crest */}
      <div className="relative z-10 mx-auto flex w-full max-w-sm flex-col items-center pt-10 text-center">
        <img
          src="/saku-logo.png"
          alt="Logo Saku"
          className="h-14 w-14 rounded-2xl object-cover shadow-lg ring-1 ring-saku-lime/35"
        />
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#9EA496]">
          {isEn ? 'Saku Security' : 'Keamanan Saku'} · {userName}
        </p>
        <h1
          id="biometric-lock-title"
          className="mt-1.5 text-2xl font-black tracking-tight text-white"
        >
          {isEn ? 'Saku Locked' : 'Saku Terkunci'}
        </h1>
        <p
          className={`mt-1.5 max-w-xs text-xs leading-relaxed ${
            status === 'error' ? 'text-[#F26D6D] font-semibold' : 'text-[#9EA496]'
          }`}
        >
          {feedback}
        </p>
      </div>

      {/* Center Unlock Surface: Biometric, PIN Keypad, or 3x3 Pattern */}
      <div className="relative z-10 mx-auto my-6 flex w-full max-w-xs flex-col items-center">
        {activeMode === 'biometric' && (
          <>
            <motion.button
              type="button"
              onClick={handleBiometricScan}
              aria-label={isEn ? 'Scan fingerprint or FaceID' : 'Pindai Sidik Jari atau FaceID'}
              data-testid="biometric-scan-trigger"
              whileTap={{ scale: 0.94 }}
              className={`relative flex h-28 w-28 items-center justify-center rounded-[32px] border-2 transition-colors ${
                status === 'verified'
                  ? 'border-saku-lime bg-saku-lime text-[var(--saku-accent-fg)]'
                  : status === 'error'
                    ? 'border-[#F26D6D] bg-[#F26D6D]/15 text-[#F26D6D]'
                    : 'border-saku-lime/50 bg-[#1B1F14] text-saku-lime hover:bg-[#23281A]'
              }`}
            >
              {status === 'verified' ? (
                <CheckCircle2 className="h-12 w-12 stroke-[2.2]" />
              ) : (
                <BiometricIcon className="h-12 w-12 stroke-[1.9]" />
              )}
            </motion.button>

            <span className="mt-4 rounded-full bg-white/[0.07] px-3 py-1 text-[11px] font-semibold text-[#C6CCB9]">
              {capability.label}
            </span>
          </>
        )}

        {activeMode === 'pin' && (
          <div className="w-full" data-testid="lock-pin-pad">
            <div className="mb-5 flex justify-center gap-3">
              {Array.from({ length: getStoredSecurityPin()?.length ?? 4 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all ${
                    idx < pinInput.length
                      ? 'border-saku-lime bg-saku-lime'
                      : 'border-white/25 bg-transparent'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleAppendPinDigit(digit)}
                  className="flex h-13 items-center justify-center rounded-2xl bg-white/[0.08] text-lg font-extrabold text-white tabular-nums active:scale-95"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => switchMode('biometric')}
                aria-label={isEn ? 'Use Biometric' : 'Gunakan Biometrik'}
                className="flex h-13 items-center justify-center rounded-2xl bg-white/[0.05] text-xs font-bold text-saku-lime"
              >
                <Fingerprint className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleAppendPinDigit('0')}
                className="flex h-13 items-center justify-center rounded-2xl bg-white/[0.08] text-lg font-extrabold text-white tabular-nums active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPinInput((p) => p.slice(0, -1))}
                aria-label={isEn ? 'Delete PIN digit' : 'Hapus digit PIN'}
                className="flex h-13 items-center justify-center rounded-2xl bg-white/[0.05] text-white/80 active:scale-95"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {activeMode === 'pattern' && (
          <div data-testid="lock-pattern-pad">
            <PatternPad
              onComplete={handlePatternComplete}
              error={status === 'error'}
              success={status === 'verified'}
              testIdPrefix="lock-screen-pattern-pad"
            />
          </div>
        )}
      </div>

      {/* Bottom Primary & Method Switcher Actions */}
      <div className="relative z-10 mx-auto w-full max-w-sm space-y-2.5 pb-6">
        {activeMode === 'biometric' && (
          <button
            type="button"
            onClick={handleBiometricScan}
            disabled={status === 'scanning' || status === 'verified'}
            data-testid="biometric-unlock-btn"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98] hover:bg-saku-lime-hover disabled:opacity-65"
          >
            <BiometricIcon className="h-4.5 w-4.5 stroke-[2.3]" />
            <span>
              {status === 'scanning'
                ? isEn
                  ? 'Verifying...'
                  : 'Memverifikasi...'
                : capability.kind === 'face'
                  ? isEn
                    ? 'Unlock with FaceID'
                    : 'Buka dengan FaceID'
                  : isEn
                    ? 'Unlock with Biometrics'
                    : 'Buka dengan Sidik Jari'}
            </span>
          </button>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2">
          {activeMode !== 'biometric' && (
            <button
              type="button"
              onClick={() => switchMode('biometric')}
              className="flex h-11 flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-full bg-white/[0.08] px-4 text-xs font-bold text-white hover:bg-white/[0.14]"
            >
              <Fingerprint className="h-4 w-4 text-saku-lime" />
              <span>{isEn ? 'Device Lock' : 'Biometrik'}</span>
            </button>
          )}
          {hasStoredPin && activeMode !== 'pin' && (
            <button
              type="button"
              onClick={() => switchMode('pin')}
              className="flex h-11 flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-full bg-white/[0.08] px-4 text-xs font-bold text-white hover:bg-white/[0.14]"
            >
              <KeyRound className="h-4 w-4 text-saku-lime" />
              <span>{isEn ? 'Use Saku PIN' : 'Gunakan PIN'}</span>
            </button>
          )}
          {hasStoredPattern && activeMode !== 'pattern' && (
            <button
              type="button"
              onClick={() => switchMode('pattern')}
              className="flex h-11 flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-full bg-white/[0.08] px-4 text-xs font-bold text-white hover:bg-white/[0.14]"
            >
              <Grid3X3 className="h-4 w-4 text-saku-lime" />
              <span>{isEn ? 'Use Pattern' : 'Gunakan Pola'}</span>
            </button>
          )}
        </div>

        <p className="pt-1 text-center text-[11px] text-[#7D8375]">
          {isEn
            ? 'Supported via Capacitor Native Biometric for Android & iOS'
            : 'Didukung Capacitor Native Biometric untuk Android & iOS'}
        </p>
      </div>
    </div>
  );
}

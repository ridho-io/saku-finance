import { AlertCircle, ArrowUpRight, CheckCircle2, Nfc, RefreshCw, Settings2, Smartphone, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  isAndroidCapacitorRuntime,
  SakuNfc,
  type NativeNfcAvailability,
} from '../../services/nativeAndroidBridge';
import type { EmoneyCardScan } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { SUPPORTED_EMONEY_PROVIDERS } from '../../utils/nfcEmoney';
import {
  getNativeFeatureStatus,
  getWebUnavailableMessage,
} from '../../utils/platformCapabilities';

interface EmoneyScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTopUpOrRecord?: (provider: string) => void;
}

export function EmoneyScanModal({
  isOpen,
  onClose,
  onTopUpOrRecord,
}: EmoneyScanModalProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCard, setScannedCard] = useState<(EmoneyCardScan & { balanceReadable?: boolean }) | null>(null);
  const [nfcNotice, setNfcNotice] = useState<string | null>(null);
  const [nativeNfcState, setNativeNfcState] = useState<NativeNfcAvailability | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const isAndroidNative = isAndroidCapacitorRuntime();
  const nfcStatus = getNativeFeatureStatus('nfc_emoney');
  const isNfcSupported = isAndroidNative
    ? nativeNfcState
      ? nativeNfcState.hasHardware
      : true
    : nfcStatus.available;

  const handleDismiss = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (isAndroidNative) {
      void SakuNfc.stopScan().catch(() => undefined);
    }
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      if (isAndroidNative) {
        void SakuNfc.stopScan().catch(() => undefined);
      }
      setIsScanning(false);
      setScannedCard(null);
      setNfcNotice(null);
      return;
    }

    let active = true;
    const listenerRemovers: Array<() => Promise<void>> = [];

    if (isAndroidNative) {
      void SakuNfc.isAvailable()
        .then((res) => {
          if (!active) return;
          setNativeNfcState(res);
          if (!res.hasHardware) {
            setNfcNotice('Perangkat Android ini tidak memiliki chip NFC.');
          } else if (!res.enabled) {
            setNfcNotice('Sensor NFC HP sedang nonaktif. Aktifkan NFC di Pengaturan untuk memindai kartu.');
          }
        })
        .catch(() => {
          if (active) setNativeNfcState({ hasHardware: true, enabled: true });
        });

      void SakuNfc.addListener('nfcCardDetected', (evt) => {
        if (!active) return;
        setIsScanning(false);
        triggerHaptic('success');
        setScannedCard({
          provider: evt.provider || 'Kartu e-Money NFC',
          cardNumber: evt.cardNumber || evt.uidHex || 'UID Terbaca',
          balance: evt.balanceReadable ? Math.max(0, Math.round(evt.balance)) : 0,
          balanceReadable: evt.balanceReadable,
          lastUpdated: 'Baru saja · Sensor NFC Android',
          accentGradient: evt.provider.toLowerCase().includes('mandiri')
            ? 'linear-gradient(135deg, #003D79 0%, #0A5EB0 58%, #F4B41A 140%)'
            : 'linear-gradient(135deg, #161A10 0%, #263119 65%, #D2FC2B 175%)',
        });
        setNfcNotice(evt.note || 'Kartu NFC berhasil dibaca oleh perangkat.');
      }).then((h) => {
        if (!active) void h.remove();
        else listenerRemovers.push(h.remove);
      });

      void SakuNfc.addListener('nfcError', (evt) => {
        if (!active) return;
        setIsScanning(false);
        triggerHaptic('warning');
        setNfcNotice(evt.message || 'Gagal membaca kartu NFC. Tempelkan kartu lebih stabil.');
      }).then((h) => {
        if (!active) void h.remove();
        else listenerRemovers.push(h.remove);
      });
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
        if (isAndroidNative) {
          void SakuNfc.stopScan().catch(() => undefined);
        }
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      active = false;
      abortControllerRef.current?.abort();
      if (isAndroidNative) {
        void SakuNfc.stopScan().catch(() => undefined);
      }
      for (const removeFn of listenerRemovers) {
        void removeFn();
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isAndroidNative, onClose]);

  const handleTriggerScan = async () => {
    if (!isNfcSupported) {
      triggerHaptic('warning');
      setNfcNotice(getWebUnavailableMessage('nfc_emoney', 'Indonesia'));
      return;
    }

    if (isAndroidNative) {
      try {
        const availability = await SakuNfc.isAvailable();
        setNativeNfcState(availability);
        if (!availability.hasHardware) {
          triggerHaptic('warning');
          setNfcNotice('Perangkat Android ini tidak memiliki sensor NFC.');
          return;
        }
        if (!availability.enabled) {
          triggerHaptic('warning');
          setNfcNotice('NFC HP sedang mati. Ketuk tombol Buka Pengaturan NFC di bawah.');
          return;
        }
        setNfcNotice(null);
        setScannedCard(null);
        setIsScanning(true);
        triggerHaptic('tap');
        await SakuNfc.startScan();
      } catch (err) {
        setIsScanning(false);
        triggerHaptic('warning');
        setNfcNotice(
          err instanceof Error && err.message
            ? err.message
            : 'Gagal memulai pembaca NFC perangkat.'
        );
      }
      return;
    }

    const win = window as unknown as {
      NDEFReader?: new () => {
        scan: (opts?: { signal?: AbortSignal }) => Promise<void>;
        addEventListener: (
          type: 'reading' | 'readingerror',
          listener: (event: unknown) => void
        ) => void;
      };
    };

    if (!win.NDEFReader) {
      triggerHaptic('warning');
      setNfcNotice(
        'Browser ini tidak menyediakan Web NFC. Gunakan APK Android Saku pada perangkat berfitur NFC.'
      );
      return;
    }

    try {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setNfcNotice(null);
      setScannedCard(null);
      setIsScanning(true);
      triggerHaptic('tap');

      const ndef = new win.NDEFReader();
      ndef.addEventListener('reading', (evt: unknown) => {
        const event = evt as { serialNumber?: string };
        setIsScanning(false);
        triggerHaptic('success');
        setScannedCard({
          provider: 'Kartu e-Money NFC',
          cardNumber: event.serialNumber || 'UID Terbaca',
          balance: 0,
          balanceReadable: false,
          lastUpdated: 'Baru saja · NFC Perangkat',
          accentGradient: 'linear-gradient(135deg, #003D79 0%, #0A5EB0 58%, #F4B41A 140%)',
        });
        setNfcNotice(
          'Kartu NFC terdeteksi. Pembacaan saldo terenkripsi penuh memerlukan aplikasi Android Saku.'
        );
      });
      ndef.addEventListener('readingerror', () => {
        setIsScanning(false);
        triggerHaptic('warning');
        setNfcNotice('Gagal membaca kartu NFC. Coba tempelkan ulang kartu tanpa digeser.');
      });

      await ndef.scan({ signal: controller.signal });
    } catch (err) {
      setIsScanning(false);
      triggerHaptic('warning');
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Izin NFC ditolak atau sensor NFC perangkat sedang mati.';
      setNfcNotice(msg);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emoney-modal-title"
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
            transition={{ type: 'spring', damping: 30, stiffness: 360 }}
            data-testid="emoney-scan-modal"
            className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] bg-white text-neutral-900 shadow-2xl"
          >
            <div className="shrink-0 px-6 pt-3 pb-2">
              <div className="flex justify-center pb-2 sm:hidden">
                <div className="h-1 w-9 rounded-full bg-neutral-300" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between pt-1">
                <h2 id="emoney-modal-title" className="text-lg font-extrabold tracking-tight text-neutral-900">
                  Pindai e-money
                </h2>
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Tutup pemindai e-money"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition-colors hover:bg-neutral-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-2 pb-safe sm:pb-6">
              {scannedCard ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2"
                  data-testid="emoney-scan-result"
                >
                  <div
                    style={{ background: scannedCard.accentGradient }}
                    className="rounded-[24px] p-5 text-white shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Kartu Terbaca
                      </span>
                      <Nfc className="h-5 w-5 text-white/90" />
                    </div>

                    <p className="mt-4 text-sm font-bold text-white/90">{scannedCard.provider}</p>
                    {scannedCard.balanceReadable !== false ? (
                      <p className="mt-1 text-[30px] font-extrabold tracking-tight tabular-nums">
                        {formatIDR(scannedCard.balance)}
                      </p>
                    ) : (
                      <div className="mt-1">
                        <p className="text-[22px] font-extrabold tracking-tight">
                          UID Kartu Terdeteksi
                        </p>
                        <p className="text-xs font-medium text-white/80">
                          Saldo terenkripsi SAM bank · Catat top up manual di bawah
                        </p>
                      </div>
                    )}
                    <div className="mt-4 flex items-center justify-between text-xs text-white/80">
                      <span className="font-mono">{scannedCard.cardNumber}</span>
                      <span>{scannedCard.lastUpdated}</span>
                    </div>
                  </div>

                  {nfcNotice && (
                    <p className="mt-3 rounded-2xl bg-neutral-100 px-3.5 py-2.5 text-xs font-medium text-neutral-700">
                      {nfcNotice}
                    </p>
                  )}

                  <div className="mt-4 flex gap-2.5 pb-2">
                    <button
                      type="button"
                      onClick={() => void handleTriggerScan()}
                      className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-100 text-xs font-bold text-neutral-900 transition-colors hover:bg-neutral-200"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Scan Kartu Lain</span>
                    </button>
                    {onTopUpOrRecord && (
                      <button
                        type="button"
                        onClick={() => {
                          onTopUpOrRecord(scannedCard.provider);
                          onClose();
                        }}
                        className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover"
                      >
                        <span>
                          {scannedCard.balanceReadable !== false ? 'Catat Saldo' : 'Catat Top Up'}
                        </span>
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : (
                <div className="mt-2 flex flex-col items-center text-center">
                  {/* Phone + Angled Mandiri e-money Illustration */}
                  <div className="relative flex h-40 w-full items-center justify-center">
                    {isScanning && (
                      <motion.div
                        initial={{ scale: 0.75, opacity: 0.7 }}
                        animate={{ scale: 1.35, opacity: 0 }}
                        transition={{ duration: 0.9, repeat: Infinity }}
                        className="absolute h-28 w-28 rounded-full bg-saku-lime/55"
                      />
                    )}
                    <svg
                      width="164"
                      height="156"
                      viewBox="0 0 180 172"
                      fill="none"
                      aria-hidden="true"
                    >
                      <rect
                        x="48"
                        y="10"
                        width="84"
                        height="148"
                        rx="18"
                        fill="#FFFFFF"
                        stroke="#111111"
                        strokeWidth="3"
                      />
                      <rect x="78" y="18" width="24" height="4" rx="2" fill="#E5E7EB" />
                      <g transform="translate(68 78) rotate(-8)">
                        <rect width="102" height="64" rx="11" fill="#003D79" />
                        <path
                          d="M58 0H91C97.075 0 102 4.925 102 11V53C102 59.075 97.075 64 91 64H62C46 46 46 18 58 0Z"
                          fill="#F4B41A"
                        />
                        <text
                          x="51"
                          y="24"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="800"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          mandiri e-
                        </text>
                        <text
                          x="51"
                          y="37"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="800"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          money
                        </text>
                        <text
                          x="51"
                          y="50"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="7.5"
                          fontWeight="600"
                          opacity="0.95"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          Kartu uang
                        </text>
                        <text
                          x="51"
                          y="59"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="7.5"
                          fontWeight="600"
                          opacity="0.95"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          elektronik
                        </text>
                      </g>
                    </svg>
                  </div>

                  <h3 className="mt-1 text-[21px] font-extrabold tracking-tight text-neutral-900">
                    {isScanning ? 'Membaca kartu NFC...' : 'Tempelkan kartu'}
                  </h3>

                  <p className="mt-1.5 max-w-[290px] text-[13px] leading-relaxed text-neutral-500">
                    Letakkan kartu di bagian belakang HP, di dekat kamera, lalu tahan sampai selesai.
                  </p>

                  <p className="mt-2 max-w-[300px] text-xs leading-relaxed text-neutral-500">
                    Didukung: {SUPPORTED_EMONEY_PROVIDERS.slice(0, -1).join(', ')}, dan{' '}
                    {SUPPORTED_EMONEY_PROVIDERS[SUPPORTED_EMONEY_PROVIDERS.length - 1]}.
                  </p>

                  {!isNfcSupported && (
                    <div
                      data-testid="emoney-web-unavailable-banner"
                      className="mt-3.5 flex w-full items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-left text-xs font-semibold leading-relaxed text-amber-950"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        {nfcNotice ||
                          'Maaf, fitur ini tidak tersedia di web atau perangkat ini belum mendukung NFC. Gunakan aplikasi Android Saku pada HP berfitur NFC.'}
                      </span>
                    </div>
                  )}

                  {isNfcSupported && nfcNotice && (
                    <div
                      role="status"
                      className="mt-3.5 flex w-full items-start gap-2.5 rounded-2xl border border-neutral-200 bg-neutral-100 px-3.5 py-2.5 text-left text-xs font-semibold text-neutral-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-600" />
                      <span>{nfcNotice}</span>
                    </div>
                  )}

                  <div className="mt-4 flex w-full flex-col gap-2 pb-1">
                    {isAndroidNative && nativeNfcState?.hasHardware && !nativeNfcState.enabled && (
                      <button
                        type="button"
                        data-testid="emoney-open-nfc-settings-btn"
                        onClick={() => void SakuNfc.openNfcSettings().catch(() => undefined)}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-neutral-300 bg-neutral-100 text-xs font-extrabold text-neutral-900 transition-colors hover:bg-neutral-200"
                      >
                        <Settings2 className="h-4 w-4" />
                        <span>Buka Pengaturan NFC</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isScanning || (isAndroidNative && nativeNfcState !== null && !nativeNfcState.hasHardware)}
                      onClick={() => void handleTriggerScan()}
                      data-testid="emoney-scan-action-btn"
                      className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold shadow-xs transition-transform active:scale-[0.98] disabled:opacity-60 ${
                        isNfcSupported
                          ? 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                          : 'bg-neutral-900 text-white hover:bg-neutral-800'
                      }`}
                    >
                      <Nfc className="h-4 w-4 stroke-[2.3]" />
                      <span>
                        {isScanning
                          ? 'Menunggu kartu NFC...'
                          : isNfcSupported
                            ? 'Mulai Scan NFC'
                            : 'Pindai NFC (Khusus Aplikasi HP)'}
                      </span>
                    </button>

                    <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-neutral-500">
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>
                        {isNfcSupported
                          ? isAndroidNative && nativeNfcState && !nativeNfcState.enabled
                            ? 'Sensor NFC nonaktif · Aktifkan NFC terlebih dahulu'
                            : 'Sensor NFC terdeteksi · Siap membaca kartu'
                          : 'Tidak tersedia di browser web · Aktif di aplikasi Android berfitur NFC'}
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

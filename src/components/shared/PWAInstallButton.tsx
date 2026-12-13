import { Download, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type { AppSettings, AppThemeMode } from '../../types/finance';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface PWAInstallButtonProps {
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  variant?: 'row' | 'button';
}

export function PWAInstallButton({
  theme = 'dark',
  language = 'Indonesia',
  variant = 'row',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isEn = language === 'English';
  const surface = getThemeSurfaceTokens(theme);
  const isDarkSurface = surface.isDarkSheet;

  if (isInstallable) {
    if (variant === 'button') {
      return (
        <button
          type="button"
          data-testid="pwa-install-btn"
          onClick={() => void install()}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-saku-lime px-3.5 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-colors hover:bg-saku-lime-hover"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isEn ? 'Install Saku App' : 'Instal Aplikasi Saku'}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => void install()}
        className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Smartphone className={`h-4.5 w-4.5 shrink-0 ${isDarkSurface ? 'text-saku-lime' : 'text-neutral-700'}`} />
          <div className="min-w-0">
            <p className={`text-sm font-bold ${isDarkSurface ? 'text-white' : 'text-neutral-900'}`}>
              {isEn ? 'Install Saku as App' : 'Instal Saku ke Layar Utama'}
            </p>
            <p className={`text-xs ${isDarkSurface ? 'text-white/60' : 'text-neutral-500'}`}>
              {isEn
                ? 'Launch faster offline without browser bar'
                : 'Buka lebih cepat seperti aplikasi bawaan & bisa offline'}
            </p>
          </div>
        </div>
        <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-saku-lime px-3 text-xs font-extrabold text-[var(--saku-accent-fg)]">
          <Download className="h-3.5 w-3.5" />
          <span>{isEn ? 'Install' : 'Instal'}</span>
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-ios-btn"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'button'
              ? `inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${
                  isDarkSurface
                    ? 'bg-white/10 text-white hover:bg-white/15'
                    : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                }`
              : 'flex w-full items-center justify-between gap-3 py-3.5 text-left'
          }
        >
          {variant === 'row' ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <Smartphone
                  className={`h-4.5 w-4.5 shrink-0 ${isDarkSurface ? 'text-saku-lime' : 'text-neutral-700'}`}
                />
                <div className="min-w-0">
                  <p className={`text-sm font-bold ${isDarkSurface ? 'text-white' : 'text-neutral-900'}`}>
                    {isEn ? 'Install on iPhone / iPad' : 'Instal di iPhone / iPad'}
                  </p>
                  <p className={`text-xs ${isDarkSurface ? 'text-white/60' : 'text-neutral-500'}`}>
                    {isEn ? 'Add Saku to your Home Screen via Safari' : 'Tambahkan Saku ke Layar Utama Safari'}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold ${
                  isDarkSurface ? 'bg-white/10 text-white' : 'bg-neutral-100 text-neutral-800'
                }`}
              >
                {isEn ? 'Guide' : 'Panduan'}
              </span>
            </>
          ) : (
            <>
              <Share className="h-3.5 w-3.5" />
              <span>{isEn ? 'Install on iOS' : 'Instal di iOS'}</span>
            </>
          )}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 pb-4 pt-[max(env(safe-area-inset-top,0px),16px)]">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-guide-title"
              className={`max-h-full w-full max-w-sm overflow-y-auto overscroll-contain rounded-[28px] p-6 shadow-2xl ${
                isDarkSurface
                  ? 'bg-[#191D14] text-white ring-1 ring-white/12'
                  : 'bg-white text-neutral-900 ring-1 ring-black/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 id="ios-install-guide-title" className="text-base font-extrabold">
                  {isEn ? 'Install Saku on iPhone / iPad' : 'Instal Saku di iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={isEn ? 'Close' : 'Tutup'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    isDarkSurface ? 'bg-white/10 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol
                className={`mt-3 space-y-2 text-xs leading-relaxed ${
                  isDarkSurface ? 'text-white/75' : 'text-neutral-600'
                }`}
              >
                <li>
                  1. {isEn ? 'Tap the ' : 'Ketuk tombol '}
                  <strong className={isDarkSurface ? 'text-white' : 'text-neutral-900'}>
                    {isEn ? 'Share' : 'Bagikan (Share)'}
                  </strong>
                  {isEn ? ' button in Safari.' : ' di bilah bawah Safari.'}
                </li>
                <li>
                  2. {isEn ? 'Scroll down and tap ' : 'Gulir ke bawah lalu pilih '}
                  <strong className={isDarkSurface ? 'text-white' : 'text-neutral-900'}>
                    {isEn ? 'Add to Home Screen' : 'Tambahkan ke Layar Utama'}
                  </strong>
                  .
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 h-10 w-full rounded-full bg-saku-lime text-xs font-extrabold text-[var(--saku-accent-fg)]"
              >
                {isEn ? 'Got it' : 'Mengerti'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

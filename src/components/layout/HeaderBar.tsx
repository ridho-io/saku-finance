import { Bell, Flame, Sparkles } from 'lucide-react';
import { memo, useEffect, useState, type ReactNode } from 'react';
import { MARKET_RATES } from '../../data/mockFinance';
import { fetchLiveMarketRates, getCachedLiveMarketRates } from '../../services/marketRates';
import type { AppSettings, AppThemeMode } from '../../types/finance';
import type { LiveMarketRatesPayload } from '../../utils/marketRates';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface HeaderBarProps {
  avatarInitial?: string;
  photoUrl?: string | null;
  title?: string;
  subtitle?: string;
  streakDays: number;
  showTicker: boolean;
  tickerMoving?: boolean;
  ratesRefreshKey?: number;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  hasUnreadAlerts: boolean;
  onOpenStreak: () => void;
  onOpenProfile: () => void;
  onOpenAlerts: () => void;
  onOpenSavvy?: () => void;
  rightActions?: ReactNode;
}

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export const HeaderBar = memo(function HeaderBar({
  avatarInitial = 'S',
  photoUrl = null,
  title,
  subtitle,
  streakDays,
  showTicker,
  tickerMoving = true,
  ratesRefreshKey = 0,
  theme = 'duotone',
  language = 'Indonesia',
  hasUnreadAlerts,
  onOpenStreak,
  onOpenProfile,
  onOpenAlerts,
  onOpenSavvy,
  rightActions,
}: HeaderBarProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isLight = surface.isLight;
  const isEn = language === 'English';
  const [avatarImgError, setAvatarImgError] = useState(false);

  useEffect(() => {
    setAvatarImgError(false);
  }, [photoUrl]);

  const [tickerData, setTickerData] = useState<LiveMarketRatesPayload>(() => {
    const cached = getCachedLiveMarketRates(true);
    if (cached) return cached;
    return {
      rates: MARKET_RATES,
      updatedAt: '',
      source: 'Offline Baseline',
      isLive: false,
    };
  });

  useEffect(() => {
    if (!showTicker) return;
    let mounted = true;

    const refresh = (force = false) => {
      void fetchLiveMarketRates(force).then((payload) => {
        if (mounted && payload.rates.length > 0) {
          setTickerData(payload);
        }
      });
    };

    refresh(false);

    const timer = window.setInterval(() => refresh(true), REFRESH_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      mounted = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [showTicker, ratesRefreshKey]);

  const activeRates = tickerData.rates.length > 0 ? tickerData.rates : MARKET_RATES;
  const tickerTitle = tickerData.isLive
    ? `${isEn ? 'Live market rates' : 'Kurs pasar live'} · ${tickerData.source}`
    : isEn
      ? 'Offline market baseline'
      : 'Kurs referensi offline';

  return (
    <header className="pt-safe lg:pt-5">
      <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={isEn ? 'Saku Profile' : 'Profil Saku'}
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-saku-lime text-base font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saku-lime"
          >
            {photoUrl && !avatarImgError ? (
              <img
                src={photoUrl}
                alt={avatarInitial}
                referrerPolicy="no-referrer"
                onError={() => setAvatarImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              avatarInitial
            )}
          </button>

          {title && (
            <div className="min-w-0">
              <h1
                className={`truncate text-lg font-extrabold tracking-tight leading-tight ${surface.topTitleText}`}
              >
                {title}
              </h1>
              {subtitle && (
                <p className={`truncate text-xs font-medium ${surface.topMutedText}`}>
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightActions ?? (
            <>
              {onOpenSavvy && (
                <button
                  type="button"
                  onClick={onOpenSavvy}
                  data-testid="header-open-savvy"
                  aria-label={isEn ? 'Open Kira AI assistant' : 'Buka asisten AI Kira'}
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saku-lime ${
                    isLight
                      ? 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                      : 'bg-saku-lime/15 text-saku-lime ring-1 ring-saku-lime/35 hover:bg-saku-lime/25'
                  }`}
                >
                  <Sparkles className="h-[18px] w-[18px] stroke-[2.2]" />
                </button>
              )}

              <button
                type="button"
                onClick={onOpenStreak}
                aria-label={
                  isEn
                    ? `Logging streak ${streakDays} days`
                    : `Streak mencatat ${streakDays} hari`
                }
                className={`flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saku-lime ${surface.headerButton}`}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-saku-lime/20">
                  <Flame
                    className={`h-3.5 w-3.5 fill-current ${
                      isLight ? 'text-[var(--saku-accent-light-ink)]' : 'text-saku-lime'
                    }`}
                  />
                </span>
                <span className="tabular-nums">{streakDays}</span>
                <span className={`text-xs font-medium ${surface.topMutedText}`}>
                  {isEn ? 'days' : 'hari'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenAlerts}
                aria-label={isEn ? 'Budget notifications' : 'Notifikasi anggaran'}
                className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saku-lime ${surface.headerButton}`}
              >
                <Bell className="h-[18px] w-[18px]" />
                {hasUnreadAlerts && (
                  <span
                    aria-hidden="true"
                    className="absolute right-3 top-3 h-2 w-2 rounded-full bg-saku-lime"
                  />
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {showTicker && (
        <div
          data-testid="market-ticker-rail"
          data-live={String(tickerData.isLive)}
          title={tickerTitle}
          className={`ticker-rail relative overflow-hidden border-y lg:mx-6 lg:rounded-2xl lg:border py-2 ${
            isLight
              ? 'border-neutral-200 bg-neutral-100/70'
              : 'border-white/[0.06] bg-white/[0.02]'
          }`}
          aria-label={isEn ? 'Market rates ticker' : 'Kurs dan harga pasar terkini'}
        >
          <div
            className={`flex w-max items-center gap-6 px-5 ${
              tickerMoving ? 'animate-ticker' : ''
            }`}
          >
            {(tickerMoving ? [...activeRates, ...activeRates] : activeRates).map((rate, idx) => (
              <div
                key={`${rate.pair}-${idx}`}
                className="flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0"
              >
                {idx % activeRates.length === 0 && (
                  <span
                    aria-hidden="true"
                    className={`mr-1 inline-flex items-center gap-1 text-[10px] font-bold tracking-wide uppercase ${
                      tickerData.isLive
                        ? isLight
                          ? 'text-emerald-700'
                          : 'text-saku-lime'
                        : isLight
                          ? 'text-neutral-400'
                          : 'text-white/40'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        tickerData.isLive
                          ? isLight
                            ? 'bg-emerald-600'
                            : 'bg-saku-lime'
                          : 'bg-neutral-400'
                      }`}
                    />
                    {tickerData.isLive ? 'LIVE' : 'REF'}
                  </span>
                )}
                <span className={`font-medium ${isLight ? 'text-neutral-500' : 'text-white/55'}`}>
                  {rate.pair}
                </span>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    isLight ? 'text-neutral-900' : 'text-white/90'
                  }`}
                >
                  {rate.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
});

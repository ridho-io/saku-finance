import type { AppThemeMode, NavbarStyle } from '../../types/finance';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface SkeletonProps {
  theme?: AppThemeMode;
  statusLabel?: string;
  showTicker?: boolean;
  navbarStyle?: NavbarStyle;
}

export function FloatingNavSkeleton({
  theme = 'duotone',
  navbarStyle = 'default',
  activeIndex = 0,
}: {
  theme?: AppThemeMode;
  navbarStyle?: NavbarStyle;
  activeIndex?: number;
}) {
  const surface = getThemeSurfaceTokens(theme);
  const isGlass = navbarStyle === 'glass';
  const isDarkSheet = surface.isDarkSheet;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-safe"
    >
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Left Main 4-Tab Pill (matches FloatingNav) */}
        <div
          className={`saku-radius-keep flex items-center rounded-full p-1.5 ${
            isGlass
              ? isDarkSheet
                ? 'gap-0.5 sm:gap-1 border border-white/18 bg-[#181B12]/72 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.42)]'
                : 'gap-0.5 sm:gap-1 border border-white/80 bg-white/75 backdrop-blur-md shadow-[0_12px_34px_rgba(14,17,9,0.12)]'
              : 'gap-1 border border-white/10 bg-[#12150D]/[0.97] shadow-[0_14px_40px_rgba(0,0,0,0.45)]'
          }`}
        >
          {[0, 1, 2, 3].map((idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={idx}
                className={`relative flex items-center justify-center rounded-full ${
                  isGlass
                    ? 'h-12 min-w-[58px] sm:min-w-[66px] px-2 flex-col gap-1'
                    : 'h-12 w-[56px] sm:w-[64px]'
                }`}
              >
                {isActive && (
                  <span
                    className={`absolute inset-0 rounded-full ${
                      isGlass
                        ? isDarkSheet
                          ? 'bg-white/20 ring-1 ring-white/35'
                          : 'bg-white/90 ring-1 ring-white/95 shadow-xs'
                        : 'bg-white/95 shadow-sm'
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 rounded-md ${
                    isGlass ? 'h-[18px] w-[18px]' : 'h-[20px] w-[20px]'
                  } ${
                    isActive
                      ? isGlass && isDarkSheet
                        ? 'bg-white/70'
                        : 'bg-[#0E1109]/20'
                      : isGlass && !isDarkSheet
                        ? 'bg-[#0E1109]/15'
                        : 'bg-white/20'
                  }`}
                />
                {isGlass && (
                  <span
                    className={`relative z-10 h-2 w-8 rounded-full ${
                      isActive
                        ? isDarkSheet
                          ? 'bg-white/65'
                          : 'bg-[#0E1109]/25'
                        : !isDarkSheet
                          ? 'bg-[#0E1109]/12'
                          : 'bg-white/15'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Detached Right Quick-Add Orb (matches FloatingNav) */}
        <div className="saku-radius-keep flex h-[56px] w-[56px] sm:h-[58px] sm:w-[58px] shrink-0 items-center justify-center rounded-full border border-black/15 bg-saku-lime/45 shadow-[0_14px_36px_rgba(0,0,0,0.38)]">
          <div className="relative h-5 w-5">
            <span className="absolute left-1/2 top-0 h-5 w-0.5 -translate-x-1/2 rounded-full bg-[#0E1109]/35" />
            <span className="absolute top-1/2 left-0 h-0.5 w-5 -translate-y-1/2 rounded-full bg-[#0E1109]/35" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomeDashboardSkeleton({
  theme = 'duotone',
  statusLabel,
  showTicker = true,
  navbarStyle = 'default',
}: SkeletonProps) {
  const surface = getThemeSurfaceTokens(theme);
  const topBlock = surface.isLight ? 'saku-shimmer-light' : 'saku-shimmer';
  const sheetBlock = surface.isDarkSheet ? 'saku-shimmer' : 'saku-shimmer-light';

  return (
    <div
      data-testid="auth-loading-splash"
      aria-busy="true"
      aria-label={statusLabel ?? 'Memuat halaman utama Saku'}
      data-theme={theme}
      className={`relative flex min-h-dvh w-full flex-col overflow-x-hidden ${surface.appCanvas}`}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
        {/* Top Header Skeleton (matches HeaderBar) */}
        <header className="pt-safe lg:pt-5">
          <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pb-3.5">
            <div className={`h-11 w-11 shrink-0 rounded-[14px] ${topBlock}`} />
            <div className="flex items-center gap-2 shrink-0">
              <div className={`h-11 w-11 rounded-full ${topBlock}`} />
              <div className={`h-11 w-[88px] rounded-full ${topBlock}`} />
              <div className={`h-11 w-11 rounded-full ${topBlock}`} />
            </div>
          </div>

          {showTicker && (
            <div
              className={`border-y lg:mx-6 lg:rounded-2xl lg:border py-2 px-5 overflow-hidden ${
                surface.isLight
                  ? 'border-neutral-200 bg-neutral-100/70'
                  : 'border-white/[0.06] bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-6">
                <div className={`h-3 w-28 shrink-0 rounded-full ${topBlock}`} />
                <div className={`h-3 w-24 shrink-0 rounded-full ${topBlock}`} />
                <div className={`h-3 w-24 shrink-0 rounded-full ${topBlock}`} />
                <div className={`hidden sm:block h-3 w-24 shrink-0 rounded-full ${topBlock}`} />
              </div>
            </div>
          )}
        </header>

        <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:px-6 lg:pb-28">
          {/* Left Column on Desktop / Top on Mobile */}
          <div className="lg:col-span-5 flex flex-col">
            {/* Balance Hero + Peeking Stacked Wallet Tab Skeleton */}
            <section className="relative px-5 pt-3.5 pb-4.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-2">
                    <div className={`h-3.5 w-20 rounded-full ${topBlock}`} />
                    <div className={`h-5 w-5 rounded-full ${topBlock}`} />
                  </div>
                  <div className={`mt-2.5 h-9 sm:h-10 w-52 rounded-2xl ${topBlock}`} />
                  <div className={`mt-3 h-3.5 w-40 rounded-full ${topBlock}`} />
                  <div className="mt-5 flex items-center gap-2.5">
                    <div className="h-12 w-28 rounded-full bg-saku-lime/30" />
                    <div className={`h-12 w-28 rounded-full ${topBlock}`} />
                  </div>
                </div>

                {/* Right-edge peeking wallet stack matching BalanceHero */}
                <div className="relative mt-0.5 -mr-6 lg:mr-0 h-[144px] w-[62px] shrink-0">
                  <div
                    className={`absolute right-4 top-2 h-[128px] w-[40px] rounded-[15px] opacity-65 ${topBlock}`}
                  />
                  <div
                    className={`absolute right-2 top-1 h-[136px] w-[42px] rounded-[15px] opacity-80 ${topBlock}`}
                  />
                  <div
                    className={`absolute right-0 top-0 h-[144px] w-[44px] rounded-[15px] shadow-md ${topBlock}`}
                  />
                </div>
              </div>
            </section>

            {/* Shortcuts Row Skeleton (matches HomeShortcuts) */}
            <section className="pb-3">
              <div className="flex items-center justify-between px-5 pb-1.5">
                <div className={`h-3.5 w-16 rounded-full ${topBlock}`} />
                <div className={`h-3.5 w-9 rounded-full ${topBlock}`} />
              </div>
              <div className="flex items-start gap-2.5 overflow-hidden px-5 pb-0.5 lg:flex-wrap">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div key={idx} className="flex min-w-[64px] shrink-0 flex-col items-center gap-1.5 py-1">
                    <div className={`h-12 w-12 rounded-[18px] ${topBlock}`} />
                    <div className={`h-2.5 w-11 rounded-full ${topBlock}`} />
                  </div>
                ))}
              </div>
            </section>

            {/* Insight Carousel Skeleton (matches InsightCarousel + pagination dots) */}
            <section className="relative pt-2 pb-3">
              <div className="flex gap-3 overflow-hidden px-5 pt-0.5 pb-3 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pt-0 lg:pb-0">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className={`flex min-h-[126px] w-[calc(100vw-68px)] min-w-[260px] max-w-[324px] lg:w-auto lg:min-w-0 lg:max-w-none shrink-0 flex-col justify-between rounded-[22px] p-4 ${
                      surface.isLight
                        ? 'bg-white border border-black/[0.06] shadow-xs'
                        : 'bg-[#1D2017] ring-1 ring-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className={`h-3.5 w-32 rounded-full ${topBlock}`} />
                      <div className={`h-5 w-11 rounded-full ${topBlock}`} />
                    </div>
                    <div className={`mt-2 h-7 w-36 rounded-xl ${topBlock}`} />
                    <div className={`mt-2 h-3 w-44 rounded-full ${topBlock}`} />
                  </div>
                ))}
              </div>
              <div className="flex lg:hidden items-center justify-center gap-1.5">
                <span className={`h-1.5 w-4 rounded-full ${surface.isLight ? 'bg-[#0E1109]/35' : 'bg-saku-lime/45'}`} />
                {[0, 1, 2, 3, 4, 5].map((dot) => (
                  <span
                    key={dot}
                    className={`h-1.5 w-1.5 rounded-full ${surface.isLight ? 'bg-neutral-300' : 'bg-white/20'}`}
                  />
                ))}
              </div>
            </section>
          </div>

          {/* Right Column on Desktop / Bottom Sheet on Mobile (matches TransactionSheet) */}
          <div className="lg:col-span-7 flex flex-1 flex-col">
            <div
              className={`flex-1 rounded-t-[30px] lg:rounded-[30px] pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
            >
              <div className="flex justify-center pt-3 pb-1 lg:hidden">
                <div className={`h-1 w-9 rounded-full ${sheetBlock}`} />
              </div>

              <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-2">
                <div className={`h-11 w-11 shrink-0 rounded-full ${sheetBlock}`} />
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`h-4 w-24 rounded-full ${sheetBlock}`} />
                  <div className={`h-3 w-28 rounded-full ${sheetBlock}`} />
                </div>
                <div className={`h-11 w-11 shrink-0 rounded-full ${sheetBlock}`} />
              </div>

              <div className="flex items-center gap-1.5 px-5 pt-0.5 pb-2.5">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`h-8 rounded-full ${idx === 0 ? 'w-16' : 'w-22'} ${sheetBlock}`}
                  />
                ))}
              </div>

              <div className="px-5 pt-1 space-y-5">
                {[0, 1].map((groupIdx) => (
                  <div key={groupIdx}>
                    <div className="flex items-center justify-between pb-2">
                      <div className={`h-3.5 w-20 rounded-full ${sheetBlock}`} />
                      <div className={`h-3.5 w-20 rounded-full ${sheetBlock}`} />
                    </div>
                    <div className={`divide-y ${surface.divider}`}>
                      {[0, 1].map((rowIdx) => (
                        <div key={rowIdx} className="flex items-center justify-between gap-3 py-3">
                          <div className="flex items-center gap-3.5">
                            <div className={`h-11 w-11 shrink-0 rounded-full ${sheetBlock}`} />
                            <div className="space-y-2">
                              <div className={`h-3.5 w-36 rounded-full ${sheetBlock}`} />
                              <div className={`h-2.5 w-24 rounded-full ${sheetBlock}`} />
                            </div>
                          </div>
                          <div className={`h-4 w-20 rounded-full ${sheetBlock}`} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detached Pill + Orb Floating Nav Skeleton */}
      <FloatingNavSkeleton theme={theme} navbarStyle={navbarStyle} activeIndex={0} />
    </div>
  );
}

export function AnalyticsSkeleton({ theme = 'duotone' }: SkeletonProps) {
  const surface = getThemeSurfaceTokens(theme);
  const topBlock = surface.isLight ? 'saku-shimmer-light' : 'saku-shimmer';
  const sheetBlock = surface.isDarkSheet ? 'saku-shimmer' : 'saku-shimmer-light';

  return (
    <div aria-busy="true" className="flex flex-1 flex-col">
      {/* HeaderBar Skeleton */}
      <header className="pt-safe lg:pt-5">
        <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pb-3.5">
          <div className="flex items-center gap-3">
            <div className={`h-11 w-11 shrink-0 rounded-[14px] ${topBlock}`} />
            <div className={`h-5 w-24 rounded-full ${topBlock}`} />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className={`h-11 w-24 rounded-full ${topBlock}`} />
            <div className={`h-11 w-22 rounded-full ${topBlock}`} />
          </div>
        </div>
      </header>

      <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:px-6 lg:pt-2 lg:pb-28 flex-1">
        {/* Left / Top Underline Tabs + 6-Month Bar Chart Card */}
        <div className="lg:col-span-5 px-5 pt-1 lg:px-0 lg:pt-0 pb-5">
          <div
            className={`flex items-center justify-between gap-3 border-b ${
              surface.isLight ? 'border-neutral-200' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-6 py-2.5">
              <div className={`h-4 w-18 rounded-full ${topBlock}`} />
              <div className={`h-4 w-16 rounded-full ${topBlock}`} />
              <div className={`h-4 w-16 rounded-full ${topBlock}`} />
            </div>
            <div className={`h-3.5 w-14 rounded-full ${topBlock}`} />
          </div>

          <div className="mt-4 rounded-[24px] bg-[#1A1D14] p-5 ring-1 ring-white/[0.08]">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2">
                <div className="h-3 w-28 rounded-full saku-shimmer" />
                <div className="h-8 w-44 rounded-xl saku-shimmer" />
              </div>
              <div className="h-3 w-14 rounded-full saku-shimmer" />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.05] px-3 py-2.5">
              <div className="space-y-1.5">
                <div className="h-2.5 w-14 rounded-full saku-shimmer" />
                <div className="h-4 w-24 rounded-full saku-shimmer" />
              </div>
              <div className="flex flex-col items-end space-y-1.5">
                <div className="h-2.5 w-16 rounded-full saku-shimmer" />
                <div className="h-4 w-24 rounded-full saku-shimmer" />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-6 items-end gap-2 h-32">
              {[56, 72, 64, 84, 68, 92].map((h, idx) => (
                <div key={idx} className="flex h-full flex-col items-center justify-end gap-2 py-1">
                  <div className="flex h-22 w-full items-end justify-center gap-1">
                    <div
                      className="w-2.5 rounded-full saku-shimmer"
                      style={{ height: `${h}%` }}
                    />
                    <div
                      className="w-2.5 rounded-full saku-shimmer"
                      style={{ height: `${Math.max(30, h - 22)}%` }}
                    />
                  </div>
                  <div className="h-2.5 w-6 rounded-full saku-shimmer" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right / Bottom Sheet: Smart Budget Forecast + Summary Rows */}
        <div
          className={`lg:col-span-7 flex-1 rounded-t-[30px] lg:rounded-[30px] px-5 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
        >
          <div className="flex justify-center pb-2 lg:hidden">
            <div className={`h-1 w-9 rounded-full ${sheetBlock}`} />
          </div>

          <div className="pt-2 space-y-5">
            <div
              className={`rounded-[24px] p-4 ${
                surface.isDarkSheet
                  ? 'border border-white/[0.08] bg-[#1D2017]'
                  : 'border border-neutral-200 bg-[#F8F9F6]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1.5">
                  <div className={`h-4 w-36 rounded-full ${sheetBlock}`} />
                  <div className={`h-2.5 w-48 rounded-full ${sheetBlock}`} />
                </div>
                <div className="h-6 w-28 rounded-full bg-saku-lime/35" />
              </div>

              <div className={`mt-4 grid grid-cols-2 gap-3 border-y py-3 ${surface.divider}`}>
                <div className="space-y-1.5">
                  <div className={`h-3 w-24 rounded-full ${sheetBlock}`} />
                  <div className={`h-5 w-28 rounded-lg ${sheetBlock}`} />
                </div>
                <div className="flex flex-col items-end space-y-1.5">
                  <div className={`h-3 w-28 rounded-full ${sheetBlock}`} />
                  <div className={`h-5 w-28 rounded-lg ${sheetBlock}`} />
                </div>
              </div>

              <div className={`mt-3.5 h-24 w-full rounded-2xl ${sheetBlock}`} />

              <div className="mt-3.5 flex items-center gap-2">
                <div className="h-10 w-28 rounded-full bg-saku-lime/35" />
                <div className={`h-10 w-24 rounded-full ${sheetBlock}`} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between pb-3">
                <div className="space-y-1.5">
                  <div className={`h-4 w-32 rounded-full ${sheetBlock}`} />
                  <div className={`h-3 w-20 rounded-full ${sheetBlock}`} />
                </div>
                <div className="h-10 w-28 rounded-full bg-saku-lime/35" />
              </div>

              <div className={`divide-y ${surface.divider}`}>
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="flex items-center justify-between py-3.5">
                    <div className="space-y-1.5">
                      <div className={`h-4 w-28 rounded-full ${sheetBlock}`} />
                      <div className={`h-3 w-36 rounded-full ${sheetBlock}`} />
                    </div>
                    <div className={`h-4 w-24 rounded-full ${sheetBlock}`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MoreHubSkeleton({ theme = 'duotone' }: SkeletonProps) {
  const surface = getThemeSurfaceTokens(theme);
  const topBlock = surface.isLight ? 'saku-shimmer-light' : 'saku-shimmer';
  const sheetBlock = surface.isDarkSheet ? 'saku-shimmer' : 'saku-shimmer-light';

  return (
    <div aria-busy="true" className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-5xl">
      {/* Top Identity Strip (matches MoreView) */}
      <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pt-safe lg:pt-5 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`h-11 w-11 shrink-0 rounded-[14px] ${topBlock}`} />
          <div className="space-y-1.5">
            <div className={`h-4 w-28 rounded-full ${topBlock}`} />
            <div className={`h-3 w-36 rounded-full ${topBlock}`} />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className={`h-11 w-[84px] rounded-full ${topBlock}`} />
          <div className={`h-11 w-11 rounded-full ${topBlock}`} />
        </div>
      </div>

      {/* Main Sheet */}
      <div
        className={`flex-1 w-full rounded-t-[30px] lg:rounded-[30px] px-5 lg:px-6 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
      >
        <div className="flex justify-center pb-2.5 lg:hidden">
          <div className={`h-1 w-9 rounded-full ${sheetBlock}`} />
        </div>

        {/* 3-Column Dark Smart Quick Modules */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex min-h-[92px] flex-col justify-between rounded-[20px] bg-[#1A1D14] p-3 ring-1 ring-white/[0.08]"
            >
              <div className="flex items-center justify-between">
                <div className="h-8 w-8 rounded-xl saku-shimmer" />
                <div className="h-3.5 w-3.5 rounded-full saku-shimmer" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3.5 w-14 rounded-full saku-shimmer" />
                <div className="h-2.5 w-16 rounded-full saku-shimmer" />
              </div>
            </div>
          ))}
        </div>

        {/* 2x3 Bento Modules Grid */}
        <div className="mt-4">
          <div className={`mb-2.5 h-3.5 w-36 rounded-full ${sheetBlock}`} />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`flex min-h-[116px] flex-col justify-between rounded-[20px] p-3.5 ${
                  surface.isDarkSheet
                    ? 'border border-white/[0.08] bg-[#191D13]'
                    : 'border border-neutral-200/80 bg-white shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`h-9 w-9 rounded-xl ${sheetBlock}`} />
                  <div className={`h-3.5 w-10 rounded-full ${sheetBlock}`} />
                </div>
                <div className="space-y-1.5">
                  <div className={`h-3.5 w-24 rounded-full ${sheetBlock}`} />
                  <div className={`h-2.5 w-20 rounded-full ${sheetBlock}`} />
                  <div className={`mt-1 h-2 w-full rounded-full ${sheetBlock}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ScreenListSkeleton({ theme = 'duotone' }: SkeletonProps) {
  const surface = getThemeSurfaceTokens(theme);
  const topBlock = surface.isLight ? 'saku-shimmer-light' : 'saku-shimmer';
  const sheetBlock = surface.isDarkSheet ? 'saku-shimmer' : 'saku-shimmer-light';

  return (
    <div aria-busy="true" className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-5xl">
      {/* Top SubView Header + Hero (matches SubViewFrame) */}
      <div className="px-5 lg:px-6 pt-safe lg:pt-6 pb-5">
        <div className="flex items-center justify-between gap-2">
          <div className={`h-11 w-11 rounded-full ${topBlock}`} />
          <div className={`h-4.5 w-32 rounded-full ${topBlock}`} />
          <div className="flex items-center gap-2">
            <div className={`h-11 w-11 rounded-full ${topBlock}`} />
            <div className={`h-11 w-11 rounded-full ${topBlock}`} />
          </div>
        </div>

        <div
          className={`mt-4 rounded-[26px] border p-4 sm:p-5 ${
            surface.isLight
              ? 'border-neutral-200/80 bg-white shadow-xs'
              : 'border-white/10 bg-[#151910]'
          }`}
        >
          <div className={`h-3.5 w-28 rounded-full ${topBlock}`} />
          <div className={`mt-3 h-8 w-44 rounded-2xl ${topBlock}`} />
          <div className="mt-4 flex gap-2">
            <div className={`h-8 w-24 rounded-full ${topBlock}`} />
            <div className={`h-8 w-24 rounded-full ${topBlock}`} />
          </div>
        </div>
      </div>

      {/* Curved Bottom Sheet */}
      <div
        className={`flex-1 rounded-t-[30px] lg:rounded-[30px] px-5 lg:px-6 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
      >
        <div className="mb-3 flex justify-center lg:hidden">
          <div className={`h-1 w-9 rounded-full ${sheetBlock}`} />
        </div>

        <div className="space-y-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`flex items-center justify-between rounded-[22px] border p-4 ${
                surface.isDarkSheet
                  ? 'border-white/[0.08] bg-[#191D13]'
                  : 'border-neutral-200/75 bg-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`h-11 w-11 rounded-2xl ${sheetBlock}`} />
                <div className="space-y-2">
                  <div className={`h-3.5 w-36 rounded-full ${sheetBlock}`} />
                  <div className={`h-2.5 w-24 rounded-full ${sheetBlock}`} />
                </div>
              </div>
              <div className={`h-4 w-16 rounded-full ${sheetBlock}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuthScreenSkeleton({ dark = false }: { dark?: boolean }) {
  const block = dark ? 'saku-shimmer' : 'saku-shimmer-light';

  if (dark) {
    // Mirrors BiometricLockScreen
    return (
      <div
        aria-busy="true"
        className="fixed inset-0 z-50 flex min-h-dvh w-full flex-col justify-between bg-[#0E1109] px-6 pt-safe pb-safe text-white"
      >
        <div className="mx-auto flex w-full max-w-sm flex-col items-center pt-10 text-center">
          <div className={`h-14 w-14 rounded-2xl ${block}`} />
          <div className={`mt-4 h-3 w-36 rounded-full ${block}`} />
          <div className={`mt-3 h-6 w-48 rounded-full ${block}`} />
        </div>

        <div className="mx-auto flex flex-col items-center gap-4">
          <div className={`h-28 w-28 rounded-full ${block}`} />
          <div className={`h-3.5 w-52 rounded-full ${block}`} />
        </div>

        <div className="mx-auto flex w-full max-w-xs justify-center pb-8">
          <div className={`h-10 w-40 rounded-full ${block}`} />
        </div>
      </div>
    );
  }

  // Mirrors borderless LoginScreen
  return (
    <div
      aria-busy="true"
      className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#F5F6F3]"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-safe pb-safe">
        <div className="my-auto flex flex-col items-center py-8 text-center">
          <div className={`h-20 w-20 rounded-[24px] ${block}`} />
          <div className={`mt-5 h-7 w-44 rounded-full ${block}`} />
          <div className={`mt-2.5 h-4 w-52 rounded-full ${block}`} />

          <div className="mt-8 w-full space-y-3">
            <div className="h-13 w-full rounded-full bg-saku-lime/40" />
            <div className={`h-12 w-full rounded-full ${block}`} />
          </div>
        </div>

        <div className="flex justify-center pb-6">
          <div className={`h-3 w-64 rounded-full ${block}`} />
        </div>
      </div>
    </div>
  );
}

import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronRight,
  CircleDollarSign,
  Droplets,
  Globe,
  Layers,
  Moon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SunMedium,
  Tag,
  TrendingUp,
  Type,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  AppAccentColor,
  AppAnimationLevel,
  AppCornerRadius,
  AppSettings,
  AppThemeMode,
  LiquidGlassConfig,
  NavbarStyle,
  UiDisplayPrefs,
} from '../../types/finance';
import { syncGlobalHapticsEnabled, triggerHaptic } from '../../utils/haptics';
import {
  ACCENT_PALETTES,
  CURRENCY_CONFIGS,
  DEFAULT_LIQUID_GLASS_CONFIG,
  DEFAULT_UI_DISPLAY_PREFS,
  getCornerRadiusTokens,
  getLiquidGlassStyleTokens,
  parseLiquidGlassConfig,
  parseUiDisplayPrefs,
  serializeLiquidGlassConfig,
  serializeUiDisplayPrefs,
} from '../../utils/preferences';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { SettingsFullModalShell } from './SettingsFullModalShell';

const ACCENT_LIST: AppAccentColor[] = ['lime', 'emerald', 'sky', 'amber', 'violet'];
const CYCLE_DAY_OPTIONS = [1, 5, 10, 15, 25];

interface AppearanceSettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  showTicker: boolean;
  onClose: () => void;
  onToggleTicker: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export function AppearanceSettingsModal({
  isOpen,
  settings,
  showTicker,
  onClose,
  onToggleTicker,
  onUpdateSettings,
}: AppearanceSettingsModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;

  const activeRadius: AppCornerRadius = settings.cornerRadius ?? 'rounded';
  const radiusTokens = getCornerRadiusTokens(activeRadius);
  const glassCfg = parseLiquidGlassConfig(settings.glassStyle);
  const glassTokens = getLiquidGlassStyleTokens(glassCfg, isDark);
  const uiPrefs = parseUiDisplayPrefs(settings.uiPrefs);

  const updateGlassCfg = (patch: Partial<LiquidGlassConfig>) => {
    triggerHaptic('tap');
    onUpdateSettings({
      glassStyle: serializeLiquidGlassConfig({ ...glassCfg, ...patch }),
    });
  };

  const updateUiPrefs = (patch: Partial<UiDisplayPrefs>) => {
    triggerHaptic('tap');
    onUpdateSettings({
      uiPrefs: serializeUiDisplayPrefs({ ...uiPrefs, ...patch }),
    });
  };

  const handleResetAppearance = () => {
    triggerHaptic('tap');
    onUpdateSettings({
      theme: 'dark',
      accentColor: 'lime',
      navbarStyle: 'default',
      animationLevel: 'full',
      cornerRadius: 'rounded',
      glassStyle: serializeLiquidGlassConfig(DEFAULT_LIQUID_GLASS_CONFIG),
      uiPrefs: serializeUiDisplayPrefs(DEFAULT_UI_DISPLAY_PREFS),
    });
  };

  const themeOptions: Array<{
    id: AppThemeMode;
    label: string;
    topBg: string;
    sheetBg: string;
  }> = [
    { id: 'light', label: isEn ? 'Light' : 'Terang', topBg: '#FFFFFF', sheetBg: '#EFEFEA' },
    { id: 'duotone', label: isEn ? 'Duotone' : 'Dua warna', topBg: '#0E1109', sheetBg: '#FFFFFF' },
    { id: 'dark', label: isEn ? 'Dark' : 'Gelap', topBg: '#0E1109', sheetBg: '#1C2016' },
  ];

  const radiusOptions: Array<{
    id: AppCornerRadius;
    label: string;
    previewPx: number;
  }> = [
    { id: 'sharp', label: isEn ? 'Sharp' : 'Tajam', previewPx: 4 },
    { id: 'balanced', label: isEn ? 'Balanced' : 'Seimbang', previewPx: 8 },
    { id: 'rounded', label: isEn ? 'Rounded' : 'Bulat', previewPx: 13 },
    { id: 'pill', label: isEn ? 'Extra' : 'Ekstra', previewPx: 18 },
  ];

  const cardCls = isDark
    ? 'rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08] divide-y divide-white/[0.08]'
    : 'rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.05] divide-y divide-neutral-100';

  const segTrackCls = `mt-2.5 grid gap-1.5 rounded-full p-1 ${
    isDark ? 'bg-white/[0.07] border border-white/10' : 'bg-neutral-100'
  }`;

  const segBtn = (active: boolean) =>
    `h-9 rounded-full text-xs font-bold transition-colors ${
      active
        ? isDark
          ? 'bg-saku-lime text-[var(--saku-accent-fg)] shadow-xs'
          : 'bg-[#0E1109] text-white shadow-xs'
        : isDark
          ? 'text-white/70 hover:text-white'
          : 'text-neutral-500 hover:text-neutral-900'
    }`;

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

  const activePalette = ACCENT_PALETTES[settings.accentColor] ?? ACCENT_PALETTES.lime;

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'Appearance & Style' : 'Tampilan & Gaya'}
      theme={settings.theme}
      onClose={onClose}
      testId="appearance-settings-modal"
    >
      <div className="space-y-5">
        {/* Live Mini Style Preview */}
        <div
          data-testid="appearance-live-preview"
          className={`relative overflow-hidden p-4 ring-1 ${
            settings.theme === 'light'
              ? 'bg-[#F4F5F2] text-neutral-900 ring-black/[0.06]'
              : 'bg-[#0E1109] text-white ring-white/[0.08]'
          }`}
          style={{ borderRadius: `${radiusTokens.cardPx}px` }}
        >
          {uiPrefs.ambientGlow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(70% 80% at 88% 8%, rgba(${activePalette.rgb}, 0.22) 0%, transparent 72%)`,
              }}
            />
          )}

          <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
            <div>
              <p
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  settings.theme === 'light' ? 'text-neutral-500' : 'text-white/60'
                }`}
              >
                {isEn ? 'Live Preview' : 'Pratinjau Langsung'}
              </p>
              <p className="mt-0.5 text-lg font-extrabold tracking-tight tabular-nums">
                Rp 14.850.000
              </p>
            </div>
            <span
              className="inline-flex h-8 items-center px-3 text-[11px] font-extrabold shadow-xs"
              style={{
                backgroundColor: activePalette.hex,
                color: activePalette.onAccentFg,
                borderRadius:
                  radiusTokens.controlPx >= 9999 ? '9999px' : `${radiusTokens.controlPx}px`,
              }}
            >
              + {isEn ? 'Record' : 'Catat'}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-2 pb-3">
            <div
              className={`p-2.5 ring-1 ${
                settings.theme === 'light'
                  ? 'bg-white text-neutral-900 ring-black/[0.06]'
                  : 'bg-[#1D2017] text-white ring-white/[0.08]'
              }`}
              style={{
                borderRadius: `${Math.max(8, Math.round(radiusTokens.cardPx * 0.82))}px`,
                ...(settings.navbarStyle === 'glass' && glassCfg.surfaces
                  ? {
                      backdropFilter: glassTokens.backdropFilter,
                      WebkitBackdropFilter: glassTokens.backdropFilter,
                      backgroundColor:
                        settings.theme === 'light'
                          ? 'rgba(255,255,255,0.72)'
                          : 'rgba(29,32,23,0.74)',
                    }
                  : {}),
              }}
            >
              <p
                className={`text-[10px] ${
                  settings.theme === 'light' ? 'text-neutral-500' : 'text-white/65'
                }`}
              >
                {isEn ? 'Monthly Spend' : 'Pengeluaran'}
              </p>
              <p className="mt-0.5 text-xs font-extrabold tabular-nums">Rp 3.420.000</p>
            </div>

            <div
              className={`p-2.5 ${
                settings.theme === 'dark'
                  ? 'bg-[#171A12] text-white ring-1 ring-white/[0.08]'
                  : 'bg-white text-neutral-900 ring-1 ring-black/[0.05]'
              }`}
              style={{ borderRadius: `${Math.max(8, Math.round(radiusTokens.sheetPx * 0.65))}px` }}
            >
              <div
                className={`mx-auto mb-1.5 h-1 w-6 rounded-full ${
                  settings.theme === 'dark' ? 'bg-white/25' : 'bg-neutral-200'
                }`}
              />
              <p className="text-[10px] font-bold">{isEn ? 'Sheet Edge' : 'Lengkungan'}</p>
              <p
                className={`text-[10px] ${
                  settings.theme === 'dark' ? 'text-white/60' : 'text-neutral-500'
                }`}
              >
                {radiusOptions.find((r) => r.id === activeRadius)?.label} ·{' '}
                {settings.navbarStyle === 'glass' ? 'Glass' : 'Solid'}
              </p>
            </div>
          </div>

          {/* Mini Bottom Navigation Preview */}
          <div className="relative z-10 flex items-center justify-center gap-2 pt-0.5">
            <div
              style={
                settings.navbarStyle === 'glass'
                  ? {
                      background: glassTokens.navBackground,
                      borderColor: glassTokens.navBorderColor,
                      boxShadow: glassTokens.navBoxShadow,
                      backdropFilter: glassTokens.backdropFilter,
                      WebkitBackdropFilter: glassTokens.backdropFilter,
                    }
                  : undefined
              }
              className={`saku-radius-keep flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                settings.navbarStyle === 'glass'
                  ? 'border'
                  : 'border border-white/10 bg-[#12150D]'
              }`}
            >
              <span
                style={
                  settings.navbarStyle === 'glass'
                    ? {
                        background: glassTokens.activePillBackground,
                        boxShadow: glassTokens.activePillShadow,
                      }
                    : undefined
                }
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  settings.navbarStyle === 'glass'
                    ? isDark
                      ? 'text-white ring-1 ring-white/35'
                      : 'text-[#0E1109] ring-1 ring-white/90'
                    : 'bg-white text-[#0E1109]'
                }`}
              >
                {isEn ? 'Home' : 'Beranda'}
              </span>
              <span
                className={`px-1.5 text-[10px] font-semibold ${
                  settings.navbarStyle === 'glass' && !isDark
                    ? 'text-[#14180E]/75'
                    : 'text-white/70'
                }`}
              >
                {isEn ? 'Wallets' : 'Dompet'}
              </span>
              <span
                className={`px-1.5 text-[10px] font-semibold ${
                  settings.navbarStyle === 'glass' && !isDark
                    ? 'text-[#14180E]/75'
                    : 'text-white/70'
                }`}
              >
                {isEn ? 'Reports' : 'Laporan'}
              </span>
            </div>
            <span
              className="saku-radius-keep relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full text-xs font-black"
              style={{
                backgroundColor: activePalette.hex,
                color: activePalette.onAccentFg,
                ...(settings.navbarStyle === 'glass'
                  ? {
                      boxShadow: glassTokens.orbBoxShadow,
                      border: `1px solid ${glassTokens.orbBorderColor}`,
                    }
                  : {}),
              }}
            >
              +
            </span>
          </div>
        </div>

        {/* Theme & Accent Card */}
        <div className={cardCls}>
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                <Moon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Theme' : 'Tema'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Pick a comfortable Saku interface' : 'Pilih tampilan antarmuka Saku yang nyaman'}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {themeOptions.map((opt) => {
                const selected = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`theme-option-${opt.id}`}
                    onClick={() => onUpdateSettings({ theme: opt.id })}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-xs font-bold transition-all ${
                      selected
                        ? isDark
                          ? 'border-saku-lime bg-saku-lime/15 text-saku-lime shadow-xs'
                          : 'border-[#0E1109] bg-neutral-50 text-neutral-900 shadow-xs'
                        : isDark
                          ? 'border-white/10 text-white/65 hover:border-white/25'
                          : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <div
                      className={`saku-radius-keep flex h-12 w-full flex-col overflow-hidden rounded-xl border ${
                        isDark ? 'border-white/15' : 'border-neutral-200'
                      }`}
                      style={{ backgroundColor: opt.topBg }}
                    >
                      <div className="h-4 w-full" />
                      <div
                        className="saku-radius-keep flex-1 rounded-t-lg p-1.5"
                        style={{ backgroundColor: opt.sheetBg }}
                      >
                        <div className="h-1.5 w-6 rounded-full bg-saku-lime" />
                      </div>
                    </div>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isDark ? 'bg-saku-lime/15 text-saku-lime' : 'bg-[#0E1109] text-saku-lime'
                }`}
              >
                <Palette className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Accent Color' : 'Warna Aksen'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Customize primary buttons & highlights' : 'Sesuaikan warna tombol & sorotan utama'}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-2">
              {ACCENT_LIST.map((colorKey) => {
                const palette = ACCENT_PALETTES[colorKey];
                const active = settings.accentColor === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    data-testid={`accent-swatch-${colorKey}`}
                    onClick={() => onUpdateSettings({ accentColor: colorKey })}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2 text-[11px] font-bold transition-all ${
                      active
                        ? isDark
                          ? 'border-saku-lime bg-saku-lime/15 text-white'
                          : 'border-[#0E1109] bg-neutral-50 text-neutral-900'
                        : isDark
                          ? 'border-white/10 text-white/65'
                          : 'border-neutral-200 text-neutral-600'
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full shadow-xs ring-1 ring-black/10"
                      style={{ backgroundColor: palette.hex }}
                    >
                      {active && (
                        <Check
                          className="h-3.5 w-3.5 stroke-[2.8]"
                          style={{ color: palette.onAccentFg }}
                        />
                      )}
                    </span>
                    <span>{isEn ? palette.labelEn : palette.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Shape, Corner Roundness, Density & Typography */}
        <div className={cardCls}>
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime-500/12 text-lime-500">
                <Layers className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Corner Roundness' : 'Kelengkungan Sudut'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Adjust card, sheet, and button corners' : 'Atur tingkat lengkungan kartu, sheet, dan tombol'}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {radiusOptions.map((opt) => {
                const selected = activeRadius === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`corner-radius-${opt.id}`}
                    onClick={() => {
                      triggerHaptic('tap');
                      onUpdateSettings({ cornerRadius: opt.id });
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 text-xs font-bold transition-all ${
                      selected
                        ? isDark
                          ? 'border-saku-lime bg-saku-lime/15 text-saku-lime'
                          : 'border-[#0E1109] bg-neutral-50 text-neutral-900'
                        : isDark
                          ? 'border-white/10 text-white/70 hover:border-white/25'
                          : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`saku-radius-keep h-6 w-9 border-2 ${
                        selected
                          ? isDark
                            ? 'border-saku-lime bg-saku-lime/20'
                            : 'border-[#0E1109] bg-[#0E1109]/10'
                          : isDark
                            ? 'border-white/40'
                            : 'border-neutral-400'
                      }`}
                      style={{ borderRadius: `${opt.previewPx}px` }}
                    />
                    <span className="text-[11px]">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/12 text-cyan-500">
                <SlidersHorizontal className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Layout Spacing' : 'Kerapatan Tata Letak'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Compact fits more, Spacious feels airy' : 'Padat memuat lebih banyak, Lega terasa lebih lapang'}
                </p>
              </div>
            </div>
            <div className={`${segTrackCls} grid-cols-3`}>
              {([
                { id: 'compact', label: isEn ? 'Compact' : 'Padat' },
                { id: 'comfortable', label: isEn ? 'Balanced' : 'Nyaman' },
                { id: 'spacious', label: isEn ? 'Spacious' : 'Lega' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`ui-density-${opt.id}`}
                  onClick={() => updateUiPrefs({ density: opt.id })}
                  className={segBtn(uiPrefs.density === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/12 text-orange-500">
                <Type className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Text Scale' : 'Ukuran Teks'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Scale readability across all screens' : 'Sesuaikan kenyamanan baca di seluruh halaman'}
                </p>
              </div>
            </div>
            <div className={`${segTrackCls} grid-cols-3`}>
              {([
                { id: 'small', label: isEn ? 'Small' : 'Kecil' },
                { id: 'default', label: isEn ? 'Default' : 'Standar' },
                { id: 'large', label: isEn ? 'Large' : 'Besar' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`font-scale-${opt.id}`}
                  onClick={() => updateUiPrefs({ fontScale: opt.id })}
                  className={segBtn(uiPrefs.fontScale === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Style & Liquid Glass Studio */}
        <div className={cardCls}>
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-500">
                <Droplets className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Navigation & Glass Style' : 'Gaya Navigasi & Kaca'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Switch between solid dock or translucent Liquid Glass' : 'Pilih dok solid atau efek kaca transparan Liquid Glass'}
                </p>
              </div>
            </div>
            <div className={`${segTrackCls} grid-cols-2`}>
              {(['default', 'glass'] as NavbarStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  data-testid={`navbar-style-${style}`}
                  onClick={() => {
                    triggerHaptic('tap');
                    onUpdateSettings({ navbarStyle: style });
                  }}
                  className={segBtn(settings.navbarStyle === style)}
                >
                  {style === 'default' ? 'Solid' : 'Liquid Glass'}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence initial={false}>
            {settings.navbarStyle === 'glass' && (
              <motion.div
                data-testid="liquid-glass-customizer"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-4 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-saku-lime">
                      {isEn ? 'Liquid Glass Settings' : 'Pengaturan Liquid Glass'}
                    </p>
                    <span className={`text-[11px] font-semibold ${surface.secondaryText}`}>
                      {glassCfg.blur === 'soft'
                        ? isEn
                          ? 'Soft'
                          : 'Ringan'
                        : glassCfg.blur === 'deep'
                          ? isEn
                            ? 'Deep'
                            : 'Kuat'
                          : isEn
                            ? 'Balanced'
                            : 'Standar'}
                    </span>
                  </div>

                  {/* Blur Intensity */}
                  <div>
                    <p className="text-xs font-bold">{isEn ? 'Blur Intensity' : 'Kekuatan Blur'}</p>
                    <div className={`${segTrackCls} grid-cols-3`}>
                      {([
                        { id: 'soft', label: isEn ? 'Light' : 'Ringan' },
                        { id: 'medium', label: isEn ? 'Standard' : 'Standar' },
                        { id: 'deep', label: isEn ? 'Strong' : 'Kuat' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`glass-blur-${opt.id}`}
                          onClick={() => updateGlassCfg({ blur: opt.id })}
                          className={segBtn(glassCfg.blur === opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frost / Opacity */}
                  <div>
                    <p className="text-xs font-bold">{isEn ? 'Glass Transparency' : 'Transparansi Kaca'}</p>
                    <div className={`${segTrackCls} grid-cols-3`}>
                      {([
                        { id: 'clear', label: isEn ? 'Clear' : 'Bening' },
                        { id: 'balanced', label: isEn ? 'Balanced' : 'Seimbang' },
                        { id: 'frosted', label: isEn ? 'Frosted' : 'Pekat' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`glass-frost-${opt.id}`}
                          onClick={() => updateGlassCfg({ frost: opt.id })}
                          className={segBtn(glassCfg.frost === opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Glass Tint */}
                  <div>
                    <p className="text-xs font-bold">{isEn ? 'Glass Tint' : 'Nuansa Pantulan Kaca'}</p>
                    <div className={`${segTrackCls} grid-cols-2`}>
                      {([
                        { id: 'neutral', label: isEn ? 'Crystal Neutral' : 'Kristal Netral' },
                        { id: 'accent', label: isEn ? 'Accent Glow' : 'Nuansa Aksen' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`glass-tint-${opt.id}`}
                          onClick={() => updateGlassCfg({ tint: opt.id })}
                          className={segBtn(glassCfg.tint === opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Specular Sheen Toggle */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <p className="text-sm font-bold">
                        {isEn ? 'Specular Edge Sheen' : 'Kilau Tepi Kaca'}
                      </p>
                      <p className={`text-xs ${surface.secondaryText}`}>
                        {isEn ? 'Crisp light highlight along glass rim' : 'Pantulan cahaya halus di pinggiran kaca'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      data-testid="glass-sheen-toggle"
                      aria-checked={glassCfg.sheen}
                      onClick={() => updateGlassCfg({ sheen: !glassCfg.sheen })}
                      className={switchTrack(glassCfg.sheen)}
                    >
                      <span className={switchThumb(glassCfg.sheen)} />
                    </button>
                  </div>

                  {/* Apply Glass to Summary Cards Toggle */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <p className="text-sm font-bold">
                        {isEn ? 'Glass Summary Cards' : 'Efek Kaca di Kartu Beranda'}
                      </p>
                      <p className={`text-xs ${surface.secondaryText}`}>
                        {isEn ? 'Apply translucent frost to insight cards' : 'Beri nuansa kaca transparan di kartu ringkasan'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      data-testid="glass-surfaces-toggle"
                      aria-checked={glassCfg.surfaces}
                      onClick={() => updateGlassCfg({ surfaces: !glassCfg.surfaces })}
                      className={switchTrack(glassCfg.surfaces)}
                    >
                      <span className={switchThumb(glassCfg.surfaces)} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Visual Effects, Animation, Ticker & Haptics */}
        <div className={cardCls}>
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <p className="text-sm font-bold">{isEn ? 'Animation Level' : 'Level Animasi'}</p>
            </div>
            <div className={`${segTrackCls} grid-cols-3`}>
              {([
                { id: 'off', label: isEn ? 'Off' : 'Mati' },
                { id: 'fast', label: isEn ? 'Fast' : 'Cepat' },
                { id: 'full', label: isEn ? 'Full' : 'Penuh' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ animationLevel: opt.id as AppAnimationLevel })}
                  className={segBtn(settings.animationLevel === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-yellow-500/12 text-yellow-500">
                <SunMedium className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Ambient Header Glow' : 'Cahaya & Garis Latar'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Subtle top accent light and contour lines' : 'Pendar cahaya aksen & garis halus di latar atas'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="ambient-glow-toggle"
              aria-checked={uiPrefs.ambientGlow}
              onClick={() => updateUiPrefs({ ambientGlow: !uiPrefs.ambientGlow })}
              className={switchTrack(uiPrefs.ambientGlow)}
            >
              <span className={switchThumb(uiPrefs.ambientGlow)} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/12 text-purple-500">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Card Accent Motif' : 'Motif Garis Kartu'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Fine contour lines inside summary cards' : 'Garis kontur halus di dalam kartu ringkasan'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="card-motif-toggle"
              aria-checked={uiPrefs.cardMotif}
              onClick={() => updateUiPrefs({ cardMotif: !uiPrefs.cardMotif })}
              className={switchTrack(uiPrefs.cardMotif)}
            >
              <span className={switchThumb(uiPrefs.cardMotif)} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/12 text-teal-500">
                <TrendingUp className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Market & Gold Ticker' : 'Ticker Kurs & Emas'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Live USD, SGD, and Gold rates on header' : 'Tampilkan kurs USD, SGD & emas di header'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showTicker}
              onClick={onToggleTicker}
              className={switchTrack(showTicker)}
            >
              <span className={switchThumb(showTicker)} />
            </button>
          </div>

          {showTicker && (
            <div className="flex items-center justify-between gap-3 p-4">
              <div className="pl-12 min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Scrolling Ticker' : 'Ticker Berjalan Otomatis'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Smooth horizontal animation' : 'Gerak horizontal halus di header'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.tickerMoving}
                onClick={() => onUpdateSettings({ tickerMoving: !settings.tickerMoving })}
                className={switchTrack(settings.tickerMoving)}
              >
                <span className={switchThumb(settings.tickerMoving)} />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-500">
                <Smartphone className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Haptic Feedback' : 'Getaran Haptik'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Subtle tactile vibration on tap' : 'Getaran halus saat mengetuk tombol'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled ?? true}
              onClick={() => {
                const next = !(settings.hapticsEnabled ?? true);
                syncGlobalHapticsEnabled(next);
                if (next) triggerHaptic('toggle');
                onUpdateSettings({ hapticsEnabled: next });
              }}
              className={switchTrack(settings.hapticsEnabled ?? true)}
            >
              <span className={switchThumb(settings.hapticsEnabled ?? true)} />
            </button>
          </div>
        </div>

        {/* Language & Display Currency */}
        <div className={cardCls}>
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                <Globe className="h-4.5 w-4.5" />
              </span>
              <p className="text-sm font-bold">{isEn ? 'Language' : 'Bahasa'}</p>
            </div>
            <div className={`${segTrackCls} grid-cols-2`}>
              {(['Indonesia', 'English'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  data-testid={`language-option-${lang}`}
                  onClick={() => onUpdateSettings({ language: lang })}
                  className={segBtn(settings.language === lang)}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                <CircleDollarSign className="h-4.5 w-4.5" />
              </span>
              <p className="text-sm font-bold">{isEn ? 'Display Currency' : 'Mata Uang Tampilan'}</p>
            </div>
            <div className={`${segTrackCls} grid-cols-3`}>
              {(['IDR', 'USD', 'SGD'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  data-testid={`currency-option-${cur}`}
                  onClick={() => onUpdateSettings({ currency: cur })}
                  className={segBtn(settings.currency === cur)}
                >
                  {cur} · {CURRENCY_CONFIGS[cur].symbol}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reset Customization Button */}
        <button
          type="button"
          data-testid="reset-appearance-btn"
          onClick={handleResetAppearance}
          className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-xs font-bold transition-colors ${
            isDark
              ? 'bg-white/[0.06] text-white/75 ring-1 ring-white/10 hover:bg-white/[0.1] hover:text-white'
              : 'bg-white text-neutral-700 shadow-2xs ring-1 ring-black/[0.06] hover:bg-neutral-50'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{isEn ? 'Reset appearance to default' : 'Kembalikan gaya ke bawaan'}</span>
        </button>
      </div>
    </SettingsFullModalShell>
  );
}

interface FinanceSettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  budgetCategoryCount: number;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenBudgeting: () => void;
}

export function FinanceSettingsModal({
  isOpen,
  settings,
  budgetCategoryCount,
  onClose,
  onUpdateSettings,
  onOpenBudgeting,
}: FinanceSettingsModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;

  const cardCls = isDark
    ? 'rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08] divide-y divide-white/[0.08]'
    : 'rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.05] divide-y divide-neutral-100';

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

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'Finance & Budget' : 'Keuangan & Anggaran'}
      theme={settings.theme}
      onClose={onClose}
      testId="finance-settings-modal"
    >
      <div className="space-y-5">
        <div className={cardCls}>
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                <Calendar className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-bold">{isEn ? 'Monthly Cycle Start Day' : 'Tanggal Awal Siklus Bulanan'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? `Resets every day ${settings.cycleStartDay}` : `Reset laporan setiap tanggal ${settings.cycleStartDay}`}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {CYCLE_DAY_OPTIONS.map((day) => (
                <button
                  key={day}
                  type="button"
                  data-testid={`cycle-day-${day}`}
                  onClick={() => onUpdateSettings({ cycleStartDay: day })}
                  className={`h-10 rounded-xl text-xs font-extrabold tabular-nums transition-colors ${
                    settings.cycleStartDay === day
                      ? isDark
                        ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                        : 'bg-[#0E1109] text-white'
                      : isDark
                        ? 'bg-white/[0.06] text-white/70 hover:bg-white/10'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }`}
                >
                  {isEn ? `Day ${day}` : `Tgl ${day}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <AlertTriangle className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Budget Warning Alert' : 'Peringatan Anggaran'}</p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Warn when spending reaches 85% of budget' : 'Beri tanda saat pemakaian mencapai 85% batas'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.budgetWarning}
              onClick={() => onUpdateSettings({ budgetWarning: !settings.budgetWarning })}
              className={switchTrack(settings.budgetWarning)}
            >
              <span className={switchThumb(settings.budgetWarning)} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBudgeting();
            }}
            className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                <Tag className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">{isEn ? 'Category Budgets' : 'Kategori & Batas Anggaran'}</p>
                <p className={`text-xs tabular-nums ${surface.secondaryText}`}>
                  {budgetCategoryCount} {isEn ? 'active categories' : 'kategori aktif'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>
        </div>
      </div>
    </SettingsFullModalShell>
  );
}

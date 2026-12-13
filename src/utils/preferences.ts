import type {
  AppAccentColor,
  AppCornerRadius,
  AppSettings,
  LiquidGlassBlur,
  LiquidGlassConfig,
  LiquidGlassFrost,
  LiquidGlassTint,
  UiDensity,
  UiDisplayPrefs,
  UiFontScale,
} from '../types/finance';

export interface AccentPalette {
  id: AppAccentColor;
  label: string;
  labelEn: string;
  hex: string;
  hoverHex: string;
  onAccentFg: string;
  lightInk: string;
  rgb: string;
}

export const ACCENT_PALETTES: Record<AppAccentColor, AccentPalette> = {
  lime: {
    id: 'lime',
    label: 'Lime',
    labelEn: 'Lime',
    hex: '#D2FC2B',
    hoverHex: '#C2EC1E',
    onAccentFg: '#0E1109',
    lightInk: '#4D6B00',
    rgb: '210, 252, 43',
  },
  emerald: {
    id: 'emerald',
    label: 'Zamrud',
    labelEn: 'Emerald',
    hex: '#34D399',
    hoverHex: '#10B981',
    onAccentFg: '#052E1E',
    lightInk: '#047857',
    rgb: '52, 211, 153',
  },
  sky: {
    id: 'sky',
    label: 'Biru Langit',
    labelEn: 'Sky Blue',
    hex: '#38BDF8',
    hoverHex: '#0EA5E9',
    onAccentFg: '#082032',
    lightInk: '#0369A1',
    rgb: '56, 189, 248',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    labelEn: 'Amber',
    hex: '#FBBF24',
    hoverHex: '#F59E0B',
    onAccentFg: '#1F1402',
    lightInk: '#B45309',
    rgb: '251, 191, 36',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    labelEn: 'Violet',
    hex: '#C084FC',
    hoverHex: '#A855F7',
    onAccentFg: '#1E0B36',
    lightInk: '#7E22CE',
    rgb: '192, 132, 252',
  },
};

export interface CurrencyConfig {
  id: AppSettings['currency'];
  nameId: string;
  nameEn: string;
  symbol: string;
  /** Multiplier to convert base IDR into this display currency */
  rateFromIdr: number;
  thousandsSep: '.' | ',';
  decimalSep: ',' | '.';
  spaceAfterSymbol: boolean;
}

export const CURRENCY_CONFIGS: Record<AppSettings['currency'], CurrencyConfig> = {
  IDR: {
    id: 'IDR',
    nameId: 'Rupiah Indonesia',
    nameEn: 'Indonesian Rupiah',
    symbol: 'Rp',
    rateFromIdr: 1,
    thousandsSep: '.',
    decimalSep: ',',
    spaceAfterSymbol: true,
  },
  USD: {
    id: 'USD',
    nameId: 'Dolar Amerika',
    nameEn: 'US Dollar',
    symbol: '$',
    rateFromIdr: 1 / 16000,
    thousandsSep: ',',
    decimalSep: '.',
    spaceAfterSymbol: false,
  },
  SGD: {
    id: 'SGD',
    nameId: 'Dolar Singapura',
    nameEn: 'Singapore Dollar',
    symbol: 'S$',
    rateFromIdr: 1 / 12000,
    thousandsSep: ',',
    decimalSep: '.',
    spaceAfterSymbol: false,
  },
};

export const DEFAULT_LIQUID_GLASS_CONFIG: LiquidGlassConfig = {
  blur: 'medium',
  frost: 'balanced',
  tint: 'neutral',
  sheen: true,
  surfaces: false,
};

export const DEFAULT_UI_DISPLAY_PREFS: UiDisplayPrefs = {
  density: 'comfortable',
  fontScale: 'default',
  ambientGlow: true,
  cardMotif: true,
};

const BLUR_CODE_TO_VAL: Record<string, LiquidGlassBlur> = {
  s: 'soft',
  m: 'medium',
  d: 'deep',
};
const BLUR_VAL_TO_CODE: Record<LiquidGlassBlur, string> = {
  soft: 's',
  medium: 'm',
  deep: 'd',
};

const FROST_CODE_TO_VAL: Record<string, LiquidGlassFrost> = {
  c: 'clear',
  b: 'balanced',
  f: 'frosted',
};
const FROST_VAL_TO_CODE: Record<LiquidGlassFrost, string> = {
  clear: 'c',
  balanced: 'b',
  frosted: 'f',
};

const TINT_CODE_TO_VAL: Record<string, LiquidGlassTint> = {
  n: 'neutral',
  a: 'accent',
};
const TINT_VAL_TO_CODE: Record<LiquidGlassTint, string> = {
  neutral: 'n',
  accent: 'a',
};

const DENSITY_CODE_TO_VAL: Record<string, UiDensity> = {
  k: 'compact',
  c: 'comfortable',
  s: 'spacious',
};
const DENSITY_VAL_TO_CODE: Record<UiDensity, string> = {
  compact: 'k',
  comfortable: 'c',
  spacious: 's',
};

const FONT_CODE_TO_VAL: Record<string, UiFontScale> = {
  s: 'small',
  d: 'default',
  l: 'large',
};
const FONT_VAL_TO_CODE: Record<UiFontScale, string> = {
  small: 's',
  default: 'd',
  large: 'l',
};

export function parseLiquidGlassConfig(raw?: string): LiquidGlassConfig {
  if (!raw || typeof raw !== 'string') return { ...DEFAULT_LIQUID_GLASS_CONFIG };
  const [b, f, t, sh, sf] = raw.split('|');
  return {
    blur: BLUR_CODE_TO_VAL[b] ?? DEFAULT_LIQUID_GLASS_CONFIG.blur,
    frost: FROST_CODE_TO_VAL[f] ?? DEFAULT_LIQUID_GLASS_CONFIG.frost,
    tint: TINT_CODE_TO_VAL[t] ?? DEFAULT_LIQUID_GLASS_CONFIG.tint,
    sheen: sh !== undefined ? sh !== '0' : DEFAULT_LIQUID_GLASS_CONFIG.sheen,
    surfaces: sf !== undefined ? sf === '1' : DEFAULT_LIQUID_GLASS_CONFIG.surfaces,
  };
}

export function serializeLiquidGlassConfig(cfg: LiquidGlassConfig): string {
  return [
    BLUR_VAL_TO_CODE[cfg.blur] ?? 'm',
    FROST_VAL_TO_CODE[cfg.frost] ?? 'b',
    TINT_VAL_TO_CODE[cfg.tint] ?? 'n',
    cfg.sheen ? '1' : '0',
    cfg.surfaces ? '1' : '0',
  ].join('|');
}

export function parseUiDisplayPrefs(raw?: string): UiDisplayPrefs {
  if (!raw || typeof raw !== 'string') return { ...DEFAULT_UI_DISPLAY_PREFS };
  const [d, f, g, m] = raw.split('|');
  return {
    density: DENSITY_CODE_TO_VAL[d] ?? DEFAULT_UI_DISPLAY_PREFS.density,
    fontScale: FONT_CODE_TO_VAL[f] ?? DEFAULT_UI_DISPLAY_PREFS.fontScale,
    ambientGlow: g !== undefined ? g !== '0' : DEFAULT_UI_DISPLAY_PREFS.ambientGlow,
    cardMotif: m !== undefined ? m !== '0' : DEFAULT_UI_DISPLAY_PREFS.cardMotif,
  };
}

export function serializeUiDisplayPrefs(prefs: UiDisplayPrefs): string {
  return [
    DENSITY_VAL_TO_CODE[prefs.density] ?? 'c',
    FONT_VAL_TO_CODE[prefs.fontScale] ?? 'd',
    prefs.ambientGlow ? '1' : '0',
    prefs.cardMotif ? '1' : '0',
  ].join('|');
}

export interface CornerRadiusTokens {
  id: AppCornerRadius;
  cardPx: number;
  sheetPx: number;
  innerPx: number;
  controlPx: number;
}

export function getCornerRadiusTokens(radius: AppCornerRadius = 'rounded'): CornerRadiusTokens {
  switch (radius) {
    case 'sharp':
      return { id: 'sharp', cardPx: 12, sheetPx: 18, innerPx: 10, controlPx: 10 };
    case 'balanced':
      return { id: 'balanced', cardPx: 18, sheetPx: 24, innerPx: 14, controlPx: 16 };
    case 'pill':
      return { id: 'pill', cardPx: 30, sheetPx: 36, innerPx: 22, controlPx: 9999 };
    case 'rounded':
    default:
      return { id: 'rounded', cardPx: 24, sheetPx: 30, innerPx: 18, controlPx: 9999 };
  }
}

export interface LiquidGlassStyleTokens {
  backdropFilter: string;
  navBackground: string;
  navBorderColor: string;
  navBoxShadow: string;
  activePillBackground: string;
  activePillShadow: string;
  orbBorderColor: string;
  orbBoxShadow: string;
  showSheen: boolean;
}

export function getLiquidGlassStyleTokens(
  cfg: LiquidGlassConfig,
  isDarkSheet: boolean
): LiquidGlassStyleTokens {
  const blurPx = cfg.blur === 'soft' ? 12 : cfg.blur === 'deep' ? 36 : 24;
  const saturate = cfg.blur === 'soft' ? 1.45 : cfg.blur === 'deep' ? 2.15 : 1.9;

  const alphaScale = cfg.frost === 'clear' ? 0.58 : cfg.frost === 'frosted' ? 1.45 : 1;
  const clampA = (n: number) => Math.min(0.94, Math.max(0.06, Number((n * alphaScale).toFixed(3))));

  const isAccent = cfg.tint === 'accent';
  const accentMixDark = isAccent ? clampA(0.14) : 0;
  const accentMixLight = isAccent ? clampA(0.12) : 0;

  const topHighlight = cfg.sheen
    ? isDarkSheet
      ? 'inset 0 1.5px 0 rgba(255,255,255,0.42), inset 0 -1px 1px rgba(0,0,0,0.42)'
      : 'inset 0 1.5px 0 rgba(255,255,255,0.96), inset 0 -1px 1px rgba(14,17,9,0.08)'
    : isDarkSheet
      ? 'inset 0 1px 0 rgba(255,255,255,0.12)'
      : 'inset 0 1px 0 rgba(255,255,255,0.45)';

  const navBackground = isDarkSheet
    ? isAccent
      ? `linear-gradient(180deg, rgba(var(--saku-accent-rgb), ${accentMixDark}) 0%, rgba(16,20,12,${clampA(0.54)}) 100%)`
      : `linear-gradient(180deg, rgba(255,255,255,${clampA(0.16)}) 0%, rgba(16,20,12,${clampA(0.5)}) 100%)`
    : isAccent
      ? `linear-gradient(180deg, rgba(255,255,255,${clampA(0.46)}) 0%, rgba(var(--saku-accent-rgb), ${accentMixLight}) 100%)`
      : `linear-gradient(180deg, rgba(255,255,255,${clampA(0.44)}) 0%, rgba(242,246,238,${clampA(0.28)}) 100%)`;

  const navBorderColor = isDarkSheet
    ? isAccent
      ? 'rgba(var(--saku-accent-rgb), 0.36)'
      : cfg.sheen
        ? 'rgba(255,255,255,0.28)'
        : 'rgba(255,255,255,0.16)'
    : isAccent
      ? 'rgba(var(--saku-accent-rgb), 0.48)'
      : 'rgba(255,255,255,0.85)';

  const activePillBackground = isDarkSheet
    ? isAccent
      ? `linear-gradient(180deg, rgba(var(--saku-accent-rgb), 0.28) 0%, rgba(255,255,255,0.14) 100%)`
      : `linear-gradient(180deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.13) 100%)`
    : isAccent
      ? `linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(var(--saku-accent-rgb), 0.22) 100%)`
      : `linear-gradient(180deg, rgba(255,255,255,0.86) 0%, rgba(245,248,240,0.68) 100%)`;

  const activePillShadow = cfg.sheen
    ? isDarkSheet
      ? '0 4px 14px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.55)'
      : '0 4px 14px rgba(14,17,9,0.12), inset 0 1px 0 rgba(255,255,255,1)'
    : isDarkSheet
      ? '0 4px 12px rgba(0,0,0,0.28)'
      : '0 4px 12px rgba(14,17,9,0.1)';

  return {
    backdropFilter: `blur(${blurPx}px) saturate(${saturate})`,
    navBackground,
    navBorderColor,
    navBoxShadow: isDarkSheet
      ? `${topHighlight}, 0 16px 40px rgba(0,0,0,0.56)`
      : `${topHighlight}, 0 14px 34px rgba(14,17,9,0.16)`,
    activePillBackground,
    activePillShadow,
    orbBorderColor: isDarkSheet ? 'rgba(255,255,255,0.35)' : 'rgba(14,17,9,0.15)',
    orbBoxShadow: cfg.sheen
      ? isDarkSheet
        ? 'inset 0 1.5px 0 rgba(255,255,255,0.6), 0 14px 34px rgba(0,0,0,0.52)'
        : 'inset 0 1.5px 0 rgba(255,255,255,0.72), 0 12px 28px rgba(14,17,9,0.20)'
      : isDarkSheet
        ? '0 14px 34px rgba(0,0,0,0.45)'
        : '0 12px 28px rgba(14,17,9,0.18)',
    showSheen: cfg.sheen,
  };
}

export function getAccentPalette(accent: AppAccentColor = 'lime'): AccentPalette {
  return ACCENT_PALETTES[accent] ?? ACCENT_PALETTES.lime;
}

export function getCurrencyConfig(currency: AppSettings['currency'] = 'IDR'): CurrencyConfig {
  return CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.IDR;
}

export function convertIdrToCurrency(
  amountIdr: number,
  currency: AppSettings['currency'] = 'IDR'
): number {
  const safe = Number.isFinite(amountIdr) ? amountIdr : 0;
  const cfg = getCurrencyConfig(currency);
  return safe * cfg.rateFromIdr;
}

export function applyAccentVariablesToDocument(accent: AppAccentColor) {
  if (typeof document === 'undefined') return;
  const palette = getAccentPalette(accent);
  const root = document.documentElement;
  root.style.setProperty('--color-saku-lime', palette.hex);
  root.style.setProperty('--color-saku-lime-hover', palette.hoverHex);
  root.style.setProperty('--saku-accent-fg', palette.onAccentFg);
  root.style.setProperty('--saku-accent-light-ink', palette.lightInk);
  root.style.setProperty('--saku-accent-rgb', palette.rgb);
}

export function applyUiCustomizationToDocument(settings: AppSettings) {
  applyAccentVariablesToDocument(settings.accentColor);
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const radius = settings.cornerRadius ?? 'rounded';
  const radiusTokens = getCornerRadiusTokens(radius);
  const uiPrefs = parseUiDisplayPrefs(settings.uiPrefs);
  const glassCfg = parseLiquidGlassConfig(settings.glassStyle);
  const glassSurfacesActive = settings.navbarStyle === 'glass' && glassCfg.surfaces;
  const glassBlurPx = glassCfg.blur === 'soft' ? 12 : glassCfg.blur === 'deep' ? 32 : 20;

  root.dataset.radius = radius;
  root.dataset.density = uiPrefs.density;
  root.dataset.fontScale = uiPrefs.fontScale;
  root.dataset.ambientGlow = uiPrefs.ambientGlow ? '1' : '0';
  root.dataset.cardMotif = uiPrefs.cardMotif ? '1' : '0';
  root.dataset.glassSurfaces = glassSurfacesActive ? '1' : '0';

  root.style.setProperty('--saku-radius-card', `${radiusTokens.cardPx}px`);
  root.style.setProperty('--saku-radius-sheet', `${radiusTokens.sheetPx}px`);
  root.style.setProperty('--saku-radius-inner', `${radiusTokens.innerPx}px`);
  root.style.setProperty(
    '--saku-radius-control',
    radiusTokens.controlPx >= 9999 ? '9999px' : `${radiusTokens.controlPx}px`
  );
  root.style.setProperty('--saku-glass-blur', `${glassBlurPx}px`);

  const fontSizePx =
    uiPrefs.fontScale === 'small' ? '14.5px' : uiPrefs.fontScale === 'large' ? '17.25px' : '16px';
  root.style.fontSize = fontSizePx;
}

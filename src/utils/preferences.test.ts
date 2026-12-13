import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatIDR,
  getDateGroupLabel,
  setActiveDisplayPreferences,
  splitBalanceDecimals,
} from './formatters';
import { getTranslations } from './i18n';
import { INITIAL_SETTINGS } from '../data/mockFinance.ts';
import { sanitizeSettingsMap } from './firestoreValidation.ts';
import {
  convertIdrToCurrency,
  DEFAULT_LIQUID_GLASS_CONFIG,
  DEFAULT_UI_DISPLAY_PREFS,
  getAccentPalette,
  getCornerRadiusTokens,
  getCurrencyConfig,
  getLiquidGlassStyleTokens,
  parseLiquidGlassConfig,
  parseUiDisplayPrefs,
  serializeLiquidGlassConfig,
  serializeUiDisplayPrefs,
} from './preferences.ts';
import { getThemeSurfaceTokens } from './themeSurface.ts';

test('getAccentPalette returns distinct accessible palettes for all 5 options', () => {
  const lime = getAccentPalette('lime');
  const sky = getAccentPalette('sky');
  const emerald = getAccentPalette('emerald');
  const amber = getAccentPalette('amber');
  const violet = getAccentPalette('violet');

  assert.equal(lime.hex, '#D2FC2B');
  assert.equal(sky.hex, '#38BDF8');
  assert.equal(emerald.hex, '#34D399');
  assert.equal(amber.hex, '#FBBF24');
  assert.equal(violet.hex, '#C084FC');
});

test('currency conversion and formatting work for IDR, USD, and SGD', () => {
  assert.equal(convertIdrToCurrency(160000, 'USD'), 10);
  assert.equal(convertIdrToCurrency(120000, 'SGD'), 10);
  assert.equal(getCurrencyConfig('USD').symbol, '$');

  assert.equal(formatIDR(14850000, { currency: 'USD' }), '$928.13');
  assert.equal(formatIDR(1200000, { currency: 'SGD', showSign: true }), '+S$100.00');

  const usdSplit = splitBalanceDecimals(14850000, 'USD');
  assert.equal(usdSplit.main, '$928');
  assert.equal(usdSplit.decimals, '.13');
});

test('active display preferences affect formatIDR and restore cleanly to IDR/Indonesia', () => {
  setActiveDisplayPreferences({ currency: 'USD', language: 'English' });
  assert.equal(formatIDR(320000), '$20.00');
  assert.equal(getDateGroupLabel('2026-11-29', '2026-11-29'), 'Today');
  assert.equal(getDateGroupLabel('2026-11-28', '2026-11-29'), 'Yesterday');

  // Restore defaults so other test files remain deterministic
  setActiveDisplayPreferences({ currency: 'IDR', language: 'Indonesia' });
  assert.equal(formatIDR(320000), 'Rp 320.000');
  assert.equal(getDateGroupLabel('2026-11-29', '2026-11-29'), 'Hari ini');
});

test('getThemeSurfaceTokens distinguishes duotone, dark, and light modes', () => {
  const light = getThemeSurfaceTokens('light');
  const duotone = getThemeSurfaceTokens('duotone');
  const dark = getThemeSurfaceTokens('dark');

  assert.equal(light.isLight, true);
  assert.equal(duotone.isDarkSheet, false);
  assert.equal(dark.isDarkSheet, true);
  assert.ok(dark.sheet.includes('#171A12'));
});

test('getTranslations switches copy cleanly between Indonesia and English', () => {
  const id = getTranslations('Indonesia');
  const en = getTranslations('English');
  assert.equal(id.home.totalBalance, 'Total saldo');
  assert.equal(en.home.totalBalance, 'Total balance');
  assert.equal(en.settings.title, 'Settings');
});

test('Liquid Glass, corner radius, and UI display preferences round-trip cleanly within Firestore key limit', () => {
  const customGlass = {
    blur: 'deep' as const,
    frost: 'clear' as const,
    tint: 'accent' as const,
    sheen: false,
    surfaces: true,
  };
  const encodedGlass = serializeLiquidGlassConfig(customGlass);
  assert.deepEqual(parseLiquidGlassConfig(encodedGlass), customGlass);
  assert.deepEqual(parseLiquidGlassConfig(undefined), DEFAULT_LIQUID_GLASS_CONFIG);

  const glassTokens = getLiquidGlassStyleTokens(customGlass, true);
  assert.ok(glassTokens.backdropFilter.includes('blur(36px)'));
  assert.equal(glassTokens.showSheen, false);

  const customUi = {
    density: 'compact' as const,
    fontScale: 'large' as const,
    ambientGlow: false,
    cardMotif: false,
  };
  const encodedUi = serializeUiDisplayPrefs(customUi);
  assert.deepEqual(parseUiDisplayPrefs(encodedUi), customUi);
  assert.deepEqual(parseUiDisplayPrefs(undefined), DEFAULT_UI_DISPLAY_PREFS);

  assert.equal(getCornerRadiusTokens('sharp').cardPx, 12);
  assert.equal(getCornerRadiusTokens('pill').sheetPx, 36);

  const sanitized = sanitizeSettingsMap({
    ...INITIAL_SETTINGS,
    cornerRadius: 'balanced',
    glassStyle: encodedGlass,
    uiPrefs: encodedUi,
  });
  assert.equal(Object.keys(sanitized).length <= 24, true);
  assert.equal(sanitized.cornerRadius, 'balanced');
  assert.equal(sanitized.glassStyle, encodedGlass);
  assert.equal(sanitized.uiPrefs, encodedUi);
});

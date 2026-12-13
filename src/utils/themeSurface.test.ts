import assert from 'node:assert/strict';
import test from 'node:test';
import { getThemeSurfaceTokens } from './themeSurface';

test('duotone uses bright topAccentText on dark top canvas and ink accentTextOnSurface on white sheet', () => {
  const duotone = getThemeSurfaceTokens('duotone');
  assert.equal(duotone.topAccentText, 'text-saku-lime');
  assert.equal(duotone.accentTextOnSurface, 'text-[var(--saku-accent-light-ink)]');
  assert.equal(duotone.isDarkSheet, false);
});

test('dark uses bright accent text on both top canvas and sheet', () => {
  const dark = getThemeSurfaceTokens('dark');
  assert.equal(dark.topAccentText, 'text-saku-lime');
  assert.equal(dark.accentTextOnSurface, 'text-saku-lime');
  assert.equal(dark.isDarkSheet, true);
});

test('light uses dark ink accent text on both top canvas and sheet', () => {
  const light = getThemeSurfaceTokens('light');
  assert.equal(light.topAccentText, 'text-[var(--saku-accent-light-ink)]');
  assert.equal(light.accentTextOnSurface, 'text-[var(--saku-accent-light-ink)]');
  assert.equal(light.isLight, true);
});

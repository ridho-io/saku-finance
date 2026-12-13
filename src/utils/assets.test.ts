import test from 'node:test';
import assert from 'node:assert/strict';
import type { AssetItem } from '../types/finance';
import {
  computeAssetItemStats,
  computeAssetPortfolioSummary,
  computeTotalNetWorth,
  getAssetCategoryMeta,
} from './assets';

const SAMPLE_ASSETS: AssetItem[] = [
  {
    id: 'a1',
    name: 'Emas Antam 5g',
    category: 'gold',
    emoji: '🥇',
    purchaseValue: 6000000,
    currentValue: 7200000,
  },
  {
    id: 'a2',
    name: 'Reksa Dana',
    category: 'investment',
    emoji: '📈',
    purchaseValue: 4000000,
    currentValue: 4400000,
  },
  {
    id: 'a3',
    name: 'Motor',
    category: 'vehicle',
    emoji: '🛵',
    purchaseValue: 10000000,
    currentValue: 8400000,
  },
];

test('computeAssetItemStats computes appreciation and depreciation accurately', () => {
  const gain = computeAssetItemStats(SAMPLE_ASSETS[0]);
  assert.equal(gain.gainAmount, 1200000);
  assert.equal(gain.gainPercent, 20);
  assert.equal(gain.isGain, true);

  const loss = computeAssetItemStats(SAMPLE_ASSETS[2]);
  assert.equal(loss.gainAmount, -1600000);
  assert.equal(loss.gainPercent, -16);
  assert.equal(loss.isGain, false);
});

test('computeAssetPortfolioSummary aggregates totals and sorted category breakdown', () => {
  const summary = computeAssetPortfolioSummary(SAMPLE_ASSETS);
  assert.equal(summary.assetCount, 3);
  assert.equal(summary.totalPurchaseValue, 20000000);
  assert.equal(summary.totalCurrentValue, 20000000);
  assert.equal(summary.totalGainAmount, 0);
  assert.equal(summary.totalGainPercent, 0);
  assert.equal(summary.categoryBreakdown[0].category, 'vehicle');
  assert.equal(summary.categoryBreakdown[0].sharePercent, 42);
});

test('computeTotalNetWorth combines wallets, assets, and subtracts debts', () => {
  assert.equal(computeTotalNetWorth(14850000, 27930000, 125000), 42655000);
  assert.equal(getAssetCategoryMeta('gold').emoji, 'gold');
});

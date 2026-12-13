import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMarketRatesFromFeeds, formatMarketIDR } from './marketRates.ts';

test('formatMarketIDR formats integer IDR amounts cleanly without decimals', () => {
  assert.equal(formatMarketIDR(18410.6), 'Rp 18.411');
  assert.equal(formatMarketIDR(115.2), 'Rp 115');
  assert.equal(formatMarketIDR(-1), 'Rp 0');
});

test('buildMarketRatesFromFeeds combines FX from erRates and commodities/crypto from idrRates', () => {
  const rates = buildMarketRatesFromFeeds({
    erRates: {
      IDR: 18410,
      SGD: 1.293,
      EUR: 0.92,
      JPY: 159.8,
      AUD: 1.518,
    },
    idrRates: {
      xau: 1 / 69340818,
      xag: 1 / 843297,
      btc: 1 / 884810502,
    },
  });

  assert.equal(rates.length, 8);
  assert.deepEqual(rates[0], { pair: 'USD/IDR', value: 'Rp 18.410' });
  assert.equal(rates[3]?.pair, 'JPY/IDR');
  assert.equal(rates[3]?.value, 'Rp 115');
  assert.equal(rates[5]?.pair, 'XAU/gr');
  assert.equal(rates[5]?.value, 'Rp 2.229.359');
  assert.deepEqual(rates[6], { pair: 'XAG/oz', value: 'Rp 843.297' });
  assert.deepEqual(rates[7], { pair: 'BTC/IDR', value: 'Rp 884.810.502' });
});

test('buildMarketRatesFromFeeds falls back cleanly to idrRates when erRates is unavailable', () => {
  const rates = buildMarketRatesFromFeeds({
    idrRates: {
      usd: 1 / 18412,
      sgd: 1 / 14219,
      eur: 1 / 19942,
      jpy: 1 / 115,
      aud: 1 / 12131,
      xag: 1 / 843297,
    },
  });

  assert.equal(rates.length, 6);
  assert.deepEqual(rates[0], { pair: 'USD/IDR', value: 'Rp 18.412' });
  assert.deepEqual(rates[1], { pair: 'SGD/IDR', value: 'Rp 14.219' });
  assert.deepEqual(rates[5], { pair: 'XAG/oz', value: 'Rp 843.297' });
});

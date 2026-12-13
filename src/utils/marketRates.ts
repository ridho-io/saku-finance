import type { MarketRate } from '../types/finance';

export interface LiveMarketRatesPayload {
  rates: MarketRate[];
  updatedAt: string;
  source: string;
  isLive: boolean;
}

const TROY_OUNCE_IN_GRAMS = 31.1034768;

export function formatMarketIDR(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return 'Rp 0';
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

function getIdrPerCurrency(
  codeUpper: string,
  erRates?: Record<string, number>,
  idrRates?: Record<string, number>
): number | null {
  const usdToIdr = erRates?.IDR;
  if (typeof usdToIdr === 'number' && Number.isFinite(usdToIdr) && usdToIdr > 0) {
    if (codeUpper === 'USD') return usdToIdr;
    const usdToTarget = erRates?.[codeUpper];
    if (typeof usdToTarget === 'number' && Number.isFinite(usdToTarget) && usdToTarget > 0) {
      return usdToIdr / usdToTarget;
    }
  }

  const inv = idrRates?.[codeUpper.toLowerCase()];
  if (typeof inv === 'number' && Number.isFinite(inv) && inv > 0) {
    return 1 / inv;
  }

  return null;
}

/**
 * Combines live FX rates (open.er-api) and commodity/crypto rates (currency-api)
 * into formatted IDR pairs for Saku's live market ticker.
 */
export function buildMarketRatesFromFeeds(params: {
  erRates?: Record<string, number>;
  idrRates?: Record<string, number>;
}): MarketRate[] {
  const { erRates, idrRates } = params;
  const out: MarketRate[] = [];

  const fxPairs: Array<{ code: string; label: string }> = [
    { code: 'USD', label: 'USD/IDR' },
    { code: 'SGD', label: 'SGD/IDR' },
    { code: 'EUR', label: 'EUR/IDR' },
    { code: 'JPY', label: 'JPY/IDR' },
    { code: 'AUD', label: 'AUD/IDR' },
  ];

  for (const item of fxPairs) {
    const rate = getIdrPerCurrency(item.code, erRates, idrRates);
    if (rate && rate > 0) {
      out.push({ pair: item.label, value: formatMarketIDR(rate) });
    }
  }

  const xauPerIdr = idrRates?.xau;
  if (typeof xauPerIdr === 'number' && Number.isFinite(xauPerIdr) && xauPerIdr > 0) {
    const xauPerGram = 1 / xauPerIdr / TROY_OUNCE_IN_GRAMS;
    if (xauPerGram > 0) {
      out.push({ pair: 'XAU/gr', value: formatMarketIDR(xauPerGram) });
    }
  }

  const xagPerIdr = idrRates?.xag;
  if (typeof xagPerIdr === 'number' && Number.isFinite(xagPerIdr) && xagPerIdr > 0) {
    const xagPerOz = 1 / xagPerIdr;
    if (xagPerOz > 0) {
      out.push({ pair: 'XAG/oz', value: formatMarketIDR(xagPerOz) });
    }
  }

  const btcPerIdr = idrRates?.btc;
  if (typeof btcPerIdr === 'number' && Number.isFinite(btcPerIdr) && btcPerIdr > 0) {
    const btcIdr = 1 / btcPerIdr;
    if (btcIdr > 0) {
      out.push({ pair: 'BTC/IDR', value: formatMarketIDR(btcIdr) });
    }
  }

  return out;
}

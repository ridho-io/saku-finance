import { MARKET_RATES } from '../data/mockFinance';
import {
  buildMarketRatesFromFeeds,
  type LiveMarketRatesPayload,
} from '../utils/marketRates';
import { resolveApiUrl } from './sakuAi';

const CACHE_KEY = 'saku_live_market_rates_v1';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const ER_API_URL = 'https://open.er-api.com/v6/latest/USD';
const CURRENCY_API_URL =
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/idr.json';

interface CachedMarketEntry {
  cachedAt: number;
  payload: LiveMarketRatesPayload;
}

export function getCachedLiveMarketRates(allowExpired = false): LiveMarketRatesPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedMarketEntry;
    if (!parsed?.payload?.rates?.length) return null;
    if (!allowExpired && Date.now() - parsed.cachedAt > CACHE_TTL_MS) {
      return null;
    }
    return parsed.payload;
  } catch {
    return null;
  }
}

function saveCachedLiveMarketRates(payload: LiveMarketRatesPayload): void {
  if (typeof window === 'undefined') return;
  try {
    const entry: CachedMarketEntry = {
      cachedAt: Date.now(),
      payload,
    };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchDirectPublicFeeds(): Promise<LiveMarketRatesPayload | null> {
  const [erRes, idrRes] = await Promise.allSettled([
    fetchJsonWithTimeout<{ result?: string; rates?: Record<string, number>; time_last_update_utc?: string }>(
      ER_API_URL
    ),
    fetchJsonWithTimeout<{ date?: string; idr?: Record<string, number> }>(CURRENCY_API_URL),
  ]);

  const erRates =
    erRes.status === 'fulfilled' && erRes.value?.rates ? erRes.value.rates : undefined;
  const idrRates =
    idrRes.status === 'fulfilled' && idrRes.value?.idr ? idrRes.value.idr : undefined;

  const rates = buildMarketRatesFromFeeds({ erRates, idrRates });
  if (rates.length === 0) return null;

  const updatedAt =
    (erRes.status === 'fulfilled' && erRes.value?.time_last_update_utc) ||
    (idrRes.status === 'fulfilled' && idrRes.value?.date) ||
    new Date().toISOString();

  return {
    rates,
    updatedAt,
    source: erRates && idrRates ? 'ExchangeRate-API & Currency-API' : erRates ? 'ExchangeRate-API' : 'Currency-API',
    isLive: true,
  };
}

/**
 * Fetches live FX & commodity rates.
 * 1) Uses fresh localStorage cache (< 10m) unless forceRefresh is true
 * 2) Tries /api/market-rates (server cache)
 * 3) Falls back to direct public CORS-enabled feeds (for static hosting / Capacitor APK)
 * 4) Falls back to last saved rates or baseline MARKET_RATES only when completely offline
 */
export async function fetchLiveMarketRates(
  forceRefresh = false
): Promise<LiveMarketRatesPayload> {
  if (!forceRefresh) {
    const freshCache = getCachedLiveMarketRates(false);
    if (freshCache) return freshCache;
  }

  // Try backend /api/market-rates first when running on web or with VITE_API_BASE_URL
  const marketEndpoint = resolveApiUrl('/api/market-rates');
  if (
    typeof window !== 'undefined' &&
    (!window.location.protocol.startsWith('capacitor') || marketEndpoint !== '/api/market-rates')
  ) {
    try {
      const serverRes = await fetchJsonWithTimeout<LiveMarketRatesPayload>(
        marketEndpoint,
        3500
      );
      if (serverRes?.rates?.length) {
        saveCachedLiveMarketRates(serverRes);
        return serverRes;
      }
    } catch {
      // Fall through to direct public CORS endpoints
    }
  }

  try {
    const directPayload = await fetchDirectPublicFeeds();
    if (directPayload) {
      saveCachedLiveMarketRates(directPayload);
      return directPayload;
    }
  } catch {
    // Fall through to stale cache / baseline
  }

  const staleCache = getCachedLiveMarketRates(true);
  if (staleCache) {
    return { ...staleCache, isLive: false };
  }

  return {
    rates: MARKET_RATES,
    updatedAt: new Date().toISOString(),
    source: 'Offline Baseline',
    isLive: false,
  };
}

import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Content, FunctionDeclaration, GenerateContentResponse, Part } from '@google/genai';
import { buildMarketRatesFromFeeds, type LiveMarketRatesPayload } from './marketRates.js';

export interface ApiRequestLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export interface ApiResponseLike {
  status: (code: number) => ApiResponseLike;
  json: (payload: unknown) => unknown;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => unknown;
}

const MARKET_CACHE_TTL_MS = 10 * 60 * 1000;
let cachedMarketPayload: { fetchedAt: number; data: LiveMarketRatesPayload } | null = null;
let transcribeModelUnavailable = false;

const TEXT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_TEXT_MODEL = 'gemini-4-hydrogen';
const LAST_RESORT_TEXT_MODEL = 'gemini-2.5-flash';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

export function applyApiCors(req: ApiRequestLike, res: ApiResponseLike): boolean {
  const rawOrigin = req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
  const allowedOrigin =
    origin &&
    (/^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?|capacitor:\/\/localhost|https:\/\/[a-z0-9.-]+\.(vercel\.app|run\.app))$/i.test(
      origin
    ) ||
      origin.startsWith('https://'))
      ? origin
      : '*';

  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

function getServerNowLocalISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}:${ss}`;
}

async function fetchLiveRatesOnServer(): Promise<LiveMarketRatesPayload | null> {
  if (cachedMarketPayload && Date.now() - cachedMarketPayload.fetchedAt < MARKET_CACHE_TTL_MS) {
    return cachedMarketPayload.data;
  }

  const fetchJson = async <T,>(url: string): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  };

  const [erRes, idrRes] = await Promise.allSettled([
    fetchJson<{ rates?: Record<string, number>; time_last_update_utc?: string }>(
      'https://open.er-api.com/v6/latest/USD'
    ),
    fetchJson<{ date?: string; idr?: Record<string, number> }>(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/idr.json'
    ),
  ]);

  const erRates =
    erRes.status === 'fulfilled' && erRes.value?.rates ? erRes.value.rates : undefined;
  const idrRates =
    idrRes.status === 'fulfilled' && idrRes.value?.idr ? idrRes.value.idr : undefined;

  const rates = buildMarketRatesFromFeeds({ erRates, idrRates });
  if (rates.length === 0) return cachedMarketPayload?.data ?? null;

  const updatedAt =
    (erRes.status === 'fulfilled' && erRes.value?.time_last_update_utc) ||
    (idrRes.status === 'fulfilled' && idrRes.value?.date) ||
    new Date().toISOString();

  const payload: LiveMarketRatesPayload = {
    rates,
    updatedAt,
    source:
      erRates && idrRates
        ? 'ExchangeRate-API & Currency-API'
        : erRates
          ? 'ExchangeRate-API'
          : 'Currency-API',
    isLive: true,
  };
  cachedMarketPayload = { fetchedAt: Date.now(), data: payload };
  return payload;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Kunci API Gemini belum tersedia. Silakan atur GEMINI_API_KEY di environment server.'
      ),
      { status: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 25000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractUpstreamError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; code?: number; message?: string };
  let status = anyErr?.status || anyErr?.code || 500;
  let message = anyErr?.message || 'Gagal memproses permintaan AI.';

  if (typeof message === 'string' && message.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(message) as {
        error?: { code?: number; status?: string; message?: string };
      };
      if (parsed?.error) {
        status = parsed.error.code || status;
        message = parsed.error.message || message;
      }
    } catch {
      // keep raw message
    }
  }

  return { status, message };
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const { status, message: rawMsg } = extractUpstreamError(err);

  if (
    status === 400 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)
  ) {
    return {
      status: status === 403 ? 403 : 400,
      message:
        'Akses Gemini API ditolak atau kunci API tidak valid. Periksa GEMINI_API_KEY di server.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'Kuota AI sementara penuh. Coba lagi sebentar lagi.',
    };
  }
  if (status === 503 || /UNAVAILABLE|high demand|overloaded/i.test(rawMsg)) {
    return {
      status: 503,
      message: 'Server AI sedang sangat sibuk. Coba ulangi beberapa detik lagi.',
    };
  }
  if (status === 404 || /NOT_FOUND|not supported/i.test(rawMsg)) {
    return {
      status: 404,
      message: 'Model AI sementara tidak tersedia. Silakan coba lagi sebentar.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: 'Terjadi kendala saat memproses permintaan AI. Coba lagi sebentar.',
  };
}

function isModelUnsupportedError(err: unknown): boolean {
  const { status, message } = extractUpstreamError(err);
  return status === 404 || /NOT_FOUND|not found|not supported/i.test(message);
}

function isTransientError(err: unknown): boolean {
  const { status, message } = extractUpstreamError(err);
  return (
    status === 429 ||
    status === 503 ||
    status === 504 ||
    /RESOURCE_EXHAUSTED|UNAVAILABLE|high demand|overloaded|timeout|fetch/i.test(message)
  );
}

function buildModelParams(
  model: string,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
): Parameters<GoogleGenAI['models']['generateContent']>[0] {
  const params = buildParams(model);
  if (model === 'gemini-4-hydrogen') {
    return {
      ...params,
      config: {
        ...params.config,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    };
  }
  return params;
}

async function generateTextWithFallback(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
): Promise<GenerateContentResponse> {
  try {
    return await ai.models.generateContent(buildModelParams(TEXT_MODEL, buildParams));
  } catch (err) {
    if (isTransientError(err) || isModelUnsupportedError(err)) {
      try {
        return await ai.models.generateContent(buildModelParams(FALLBACK_TEXT_MODEL, buildParams));
      } catch (fallbackErr) {
        if (isModelUnsupportedError(fallbackErr)) {
          return await ai.models.generateContent(
            buildModelParams(LAST_RESORT_TEXT_MODEL, buildParams)
          );
        }
        throw fallbackErr;
      }
    }
    throw err;
  }
}

function normalizeMediaMimeType(rawMime: unknown, fallback: string): string {
  if (typeof rawMime !== 'string' || !rawMime.trim()) return fallback;
  return rawMime.split(';')[0].trim().toLowerCase() || fallback;
}

interface WalletBrief {
  id: string;
  shortName: string;
  name?: string;
}

interface CategoryBrief {
  id: string;
  label: string;
  type: string;
}

async function parseNaturalLanguageToTx(
  ai: GoogleGenAI,
  params: {
    text: string;
    wallets: WalletBrief[];
    categories: CategoryBrief[];
    todayISO: string;
  }
) {
  const walletList = params.wallets
    .map((w) => `${w.id} (${w.shortName}${w.name ? ` / ${w.name}` : ''})`)
    .join(', ');
  const categoryList = params.categories
    .map((c) => `${c.id} (${c.label}, type=${c.type})`)
    .join(', ');

  const response: GenerateContentResponse = await generateTextWithFallback(ai, (model) => ({
    model,
    contents: `Kalimat pengguna: "${params.text}"\nTanggal referensi hari ini: ${params.todayISO}\nDompet tersedia: ${walletList}\nKategori tersedia: ${categoryList}`,
    config: {
      systemInstruction:
        'Kamu adalah parser transaksi keuangan Indonesia untuk aplikasi Saku. Ubah kalimat sehari-hari bahasa Indonesia (seperti "hari ini makan siang 23rb di warteg", "kemarin isi bensin 50k dari bca", "gaji masuk 8.5jt ke mandiri", "transfer 300rb dari bca ke gopay") menjadi JSON transaksi terstruktur. Pahami singkatan nominal Indonesia: rb/ribu=x1000, jt/juta=x1000000, k=x1000, cepek=100, goceng=5000, ceban=10000, noceng=2000, goban=50000. Jika dompet tidak disebut, pilih dompet pertama yang paling masuk akal. Jika waktu relatif seperti "kemarin", kurangi 1 hari dari tanggal referensi; jika jam tidak disebut, pakai jam dari tanggal referensi.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description: 'Salah satu dari: expense, income, transfer',
          },
          amount: {
            type: Type.NUMBER,
            description: 'Nominal bulat positif dalam Rupiah (tanpa titik/koma)',
          },
          title: {
            type: Type.STRING,
            description: 'Judul singkat transaksi atau nama tempat/merchant',
          },
          categoryId: {
            type: Type.STRING,
            description: 'ID kategori yang paling sesuai dari daftar kategori',
          },
          walletId: {
            type: Type.STRING,
            description: 'ID dompet asal atau penerima',
          },
          toWalletId: {
            type: Type.STRING,
            description: 'ID dompet tujuan jika type=transfer',
          },
          dateISO: {
            type: Type.STRING,
            description: 'Format YYYY-MM-DDTHH:mm:ss',
          },
          note: {
            type: Type.STRING,
            description: 'Catatan tambahan singkat jika ada',
          },
          summaryText: {
            type: Type.STRING,
            description: 'Ringkasan 1 kalimat sangat singkat dalam bahasa Indonesia',
          },
        },
        required: ['type', 'amount', 'title', 'categoryId', 'walletId', 'dateISO', 'summaryText'],
      },
    },
  }));

  const rawJson = (response.text ?? '{}').trim();
  return JSON.parse(rawJson);
}

const prepareTransactionDeclaration: FunctionDeclaration = {
  name: 'prepare_transaction',
  description:
    'Siapkan draf transaksi keuangan dari cerita, kalimat sehari-hari, atau foto struk pengguna agar bisa dicek lalu disimpan ke aplikasi Saku dengan sekali ketuk.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      type: {
        type: Type.STRING,
        description: 'expense, income, atau transfer',
      },
      amount: {
        type: Type.NUMBER,
        description: 'Nominal bulat Rupiah (> 0)',
      },
      title: {
        type: Type.STRING,
        description: 'Nama merchant atau deskripsi transaksi singkat',
      },
      categoryId: {
        type: Type.STRING,
        description: 'ID kategori yang cocok (food, transport, bills, shopping, entertainment, coffee, salary, freelance, cashback, atau transfer)',
      },
      walletId: {
        type: Type.STRING,
        description: 'ID dompet yang dipakai (mandiri, bca, blu, seabank, gopay, dll)',
      },
      toWalletId: {
        type: Type.STRING,
        description: 'ID dompet tujuan khusus transfer',
      },
      dateISO: {
        type: Type.STRING,
        description: 'Format YYYY-MM-DDTHH:mm:ss',
      },
      note: {
        type: Type.STRING,
        description: 'Detail opsional atau ringkasan item struk',
      },
      summaryText: {
        type: Type.STRING,
        description: 'Keterangan singkat draf',
      },
    },
    required: ['type', 'amount', 'title', 'categoryId', 'walletId', 'dateISO'],
  },
};

const navigateAppDeclaration: FunctionDeclaration = {
  name: 'navigate_app',
  description:
    'Tawarkan tombol navigasi cepat ke layar tertentu di dalam aplikasi Saku ketika pengguna ingin membuka atau mengecek fitur tersebut.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      target: {
        type: Type.STRING,
        description:
          'Salah satu dari: home, wallets, analytics, budgeting, subscriptions, targets, debts, assets, calendar, profile, settings, emoney',
      },
    },
    required: ['target'],
  },
};

function getBodyObject(req: ApiRequestLike): Record<string, unknown> {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
}

export async function handleHealth(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  res.status(200).json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function handleMarketRates(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  try {
    const data = await fetchLiveRatesOnServer();
    if (!data) {
      res.status(503).json({ error: 'Data kurs pasar sedang tidak tersedia.' });
      return;
    }
    res.status(200).json(data);
  } catch {
    res.status(503).json({ error: 'Gagal mengambil kurs pasar terkini.' });
  }
}

export async function handleParseTransaction(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  try {
    const { text, wallets, categories, todayISO } = getBodyObject(req);
    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Teks transaksi tidak boleh kosong.' });
      return;
    }
    const ai = getGeminiClient();
    const parsed = await parseNaturalLanguageToTx(ai, {
      text: text.trim(),
      wallets: Array.isArray(wallets) ? (wallets as WalletBrief[]) : [],
      categories: Array.isArray(categories) ? (categories as CategoryBrief[]) : [],
      todayISO: typeof todayISO === 'string' && todayISO ? todayISO : getServerNowLocalISO(),
    });
    res.status(200).json({ draft: parsed });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleTranscribeAndParse(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  try {
    const { audioBase64, mimeType, mode, wallets, categories, todayISO } = getBodyObject(req);
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Data audio tidak ditemukan.' });
      return;
    }

    const ai = getGeminiClient();
    const cleanMime = normalizeMediaMimeType(mimeType, 'audio/webm');
    const walletList = Array.isArray(wallets)
      ? (wallets as WalletBrief[])
          .map((w) => `${w.id} (${w.shortName}${w.name ? ` / ${w.name}` : ''})`)
          .join(', ')
      : '';
    const categoryList = Array.isArray(categories)
      ? (categories as CategoryBrief[])
          .map((c) => `${c.id} (${c.label}, type=${c.type})`)
          .join(', ')
      : '';
    const refToday = typeof todayISO === 'string' && todayISO ? todayISO : getServerNowLocalISO();

    let transcript = '';

    if (!transcribeModelUnavailable) {
      try {
        const transcribeRes: GenerateContentResponse = await ai.models.generateContent({
          model: TRANSCRIBE_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64,
                },
              },
              {
                text: 'Transkripsikan rekaman suara berbahasa Indonesia ini secara akurat tanpa menambahkan komentar tambahan.',
              },
            ],
          },
        });
        transcript = (transcribeRes.text ?? '').trim();
      } catch (err) {
        if (isModelUnsupportedError(err)) {
          transcribeModelUnavailable = true;
        } else if (!isTransientError(err)) {
          throw err;
        }
      }
    }

    if (!transcript) {
      if (mode !== 'transcript_only') {
        const multiRes: GenerateContentResponse = await generateTextWithFallback(ai, (model) => ({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64,
                },
              },
              {
                text: `Dengarkan rekaman suara berbahasa Indonesia ini, transkripsikan kata-katanya, lalu ubah menjadi JSON transaksi keuangan Saku.\nTanggal referensi hari ini: ${refToday}\nDompet tersedia: ${walletList}\nKategori tersedia: ${categoryList}`,
              },
            ],
          },
          config: {
            systemInstruction:
              'Kamu adalah asisten pencatat keuangan Saku. Transkripsikan rekaman suara pengguna berbahasa Indonesia lalu ekstrak detail transaksi ke JSON. Jika audio sunyi, hening, atau tidak terdengar ucapan transaksi yang jelas, wajib isi transcript dengan string kosong "". Pahami singkatan nominal Indonesia: rb/ribu=x1000, jt/juta=x1000000, k=x1000, goceng=5000, ceban=10000, goban=50000. Jika dompet tidak disebut, pilih dompet pertama yang paling masuk akal.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                transcript: { type: Type.STRING, description: 'Transkripsi kalimat suara pengguna' },
                type: { type: Type.STRING, description: 'expense, income, atau transfer' },
                amount: { type: Type.NUMBER, description: 'Nominal bulat Rupiah (>0)' },
                title: { type: Type.STRING, description: 'Judul singkat transaksi atau merchant' },
                categoryId: { type: Type.STRING, description: 'ID kategori paling sesuai' },
                walletId: { type: Type.STRING, description: 'ID dompet asal atau penerima' },
                toWalletId: { type: Type.STRING, description: 'ID dompet tujuan jika transfer' },
                dateISO: { type: Type.STRING, description: 'Format YYYY-MM-DDTHH:mm:ss' },
                note: { type: Type.STRING, description: 'Catatan singkat jika ada' },
                summaryText: { type: Type.STRING, description: 'Ringkasan 1 kalimat singkat' },
              },
              required: ['transcript', 'type', 'amount', 'title', 'categoryId', 'walletId', 'dateISO', 'summaryText'],
            },
          },
        }));

        const parsed = JSON.parse((multiRes.text ?? '{}').trim()) as Record<string, unknown>;
        const parsedTranscript = String(parsed.transcript ?? '').trim();
        if (!parsedTranscript) {
          res.status(422).json({
            error: 'Suara kurang jelas terdengar. Coba ucapkan lebih dekat ke mikrofon.',
          });
          return;
        }
        res.status(200).json({ transcript: parsedTranscript, draft: parsed });
        return;
      }

      const fallbackTranscribeRes: GenerateContentResponse = await generateTextWithFallback(
        ai,
        (model) => ({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64,
                },
              },
              {
                text: 'Transkripsikan rekaman suara berbahasa Indonesia ini apa adanya tanpa menambahkan komentar atau penjelasan tambahan.',
              },
            ],
          },
        })
      );
      transcript = (fallbackTranscribeRes.text ?? '').trim();
    }

    if (!transcript) {
      res.status(422).json({
        error: 'Suara kurang jelas terdengar. Coba ucapkan lebih dekat ke mikrofon.',
      });
      return;
    }

    if (mode === 'transcript_only') {
      res.status(200).json({ transcript });
      return;
    }

    const draft = await parseNaturalLanguageToTx(ai, {
      text: transcript,
      wallets: Array.isArray(wallets) ? (wallets as WalletBrief[]) : [],
      categories: Array.isArray(categories) ? (categories as CategoryBrief[]) : [],
      todayISO: refToday,
    });

    res.status(200).json({ transcript, draft });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleScanReceipt(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  try {
    const { imageBase64, mimeType, wallets, categories, todayISO } = getBodyObject(req);
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Gambar struk tidak ditemukan.' });
      return;
    }

    const ai = getGeminiClient();
    const walletList = (Array.isArray(wallets) ? (wallets as WalletBrief[]) : [])
      .map((w) => `${w.id} (${w.shortName})`)
      .join(', ');
    const categoryList = (Array.isArray(categories) ? (categories as CategoryBrief[]) : [])
      .map((c) => `${c.id} (${c.label})`)
      .join(', ');

    const response: GenerateContentResponse = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: typeof mimeType === 'string' && mimeType ? mimeType : 'image/jpeg',
              data: imageBase64,
            },
          },
          {
            text: `Ekstrak informasi transaksi dari foto struk / bukti pembayaran ini.\nTanggal referensi jika tanggal di struk tidak terlihat: ${
              typeof todayISO === 'string' && todayISO ? todayISO : getServerNowLocalISO()
            }\nDompet tersedia: ${walletList}\nKategori tersedia: ${categoryList}`,
          },
        ],
      },
      config: {
        systemInstruction:
          'Kamu adalah pembaca struk belanja dan bukti transfer Indonesia untuk aplikasi Saku. Baca nama toko/merchant, total akhir pembayaran (TOTAL / Grand Total / Bayar, dalam angka bulat Rupiah), metode pembayaran jika tampak (misalnya BCA, Mandiri, GoPay, SeaBank, blu), tanggal/jam struk jika ada, serta daftar ringkas item yang dibeli.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, description: 'expense, income, atau transfer' },
            amount: { type: Type.NUMBER, description: 'Total akhir pembayaran dalam Rupiah' },
            title: { type: Type.STRING, description: 'Nama merchant atau toko pada struk' },
            categoryId: { type: Type.STRING, description: 'ID kategori paling tepat' },
            walletId: { type: Type.STRING, description: 'ID dompet paling sesuai' },
            dateISO: { type: Type.STRING, description: 'YYYY-MM-DDTHH:mm:ss' },
            itemsSummary: {
              type: Type.STRING,
              description: 'Ringkasan 2-4 item utama yang terlihat pada struk',
            },
            summaryText: {
              type: Type.STRING,
              description: 'Ringkasan 1 kalimat hasil scan struk dalam bahasa Indonesia',
            },
          },
          required: ['type', 'amount', 'title', 'categoryId', 'walletId', 'dateISO', 'summaryText'],
        },
      },
    }));

    const draft = JSON.parse((response.text ?? '{}').trim());
    res.status(200).json({ draft });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleForecastInsight(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  try {
    const { forecast, categoryBreakdown } = getBodyObject(req);
    const ai = getGeminiClient();
    const response: GenerateContentResponse = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: `Data Smart Budget Forecast bulan ini:\n${JSON.stringify({
        forecast,
        categoryBreakdown,
      })}`,
      config: {
        systemInstruction:
          'Kamu adalah penasihat keuangan pribadi di aplikasi Saku bernama Kira. Tulis ringkasan analisis singkat maksimal 2 kalimat berbahasa Indonesia yang ramah dan langsung memberi 1 langkah praktis berdasarkan prediksi sisa saldo akhir bulan dan batas harian aman.',
      },
    }));

    res.status(200).json({ insight: (response.text ?? '').trim() });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleAiChat(req: ApiRequestLike, res: ApiResponseLike) {
  if (applyApiCors(req, res)) return;
  try {
    const { message, history, attachment, appContext } = getBodyObject(req) as {
      message?: unknown;
      history?: unknown;
      attachment?: { base64?: string; mimeType?: string };
      appContext?: { todayISO?: string };
    };
    const userMessage = typeof message === 'string' ? message.trim() : '';

    if (!userMessage && !attachment?.base64) {
      res.status(400).json({ error: 'Pesan atau lampiran tidak boleh kosong.' });
      return;
    }

    const ai = getGeminiClient();

    const priorHistory: Content[] = Array.isArray(history)
      ? history.slice(-10).map((item: { role?: string; text?: string }) => ({
          role: item.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(item.text ?? '') }],
        }))
      : [];

    const currentParts: Part[] = [];
    if (attachment?.base64) {
      currentParts.push({
        inlineData: {
          mimeType: attachment.mimeType || 'image/jpeg',
          data: attachment.base64,
        },
      });
    }
    currentParts.push({
      text:
        userMessage ||
        'Tolong baca foto struk ini dan siapkan draf transaksinya untuk aku simpan.',
    });

    const contents: Content[] = [
      ...priorHistory,
      { role: 'user', parts: currentParts },
    ];

    const systemInstruction = `Kamu adalah Kira, asisten AI keuangan pribadi yang terintegrasi langsung di dalam aplikasi Saku.
Kamu menguasai seluruh fitur aplikasi Saku:
- Dompet & kartu (Mandiri, BCA, blu, SeaBank, GoPay, Kartu Kredit dengan limit/tanggal cetak/jatuh tempo, serta tambah/edit dompet)
- Catat transaksi cepat, kalkulator nominal, transfer antar dompet, riwayat transaksi
- Smart Budget Forecast di menu Laporan (prediksi sisa saldo & anggaran akhir bulan dari histori bulanan + laju harian + tagihan rutin)
- Budgeting per kategori, Rutin & Langganan (termasuk pengingat H-1), Target Tabungan, Hutang & Piutang, Aset & Kekayaan, Kalender Keuangan, Cek Saldo e-Money NFC (untuk perangkat Capacitor Android), Streak harian, serta Pengaturan (tema, kunci biometrik sidik jari, ekspor/impor JSON).

Aturan respon:
1. Selalu jawab dengan bahasa Indonesia yang hangat, ringkas, jelas, natural, dan mudah dipahami seperti asisten chat modern (pakai format Rp dengan titik pemisah ribuan). Hindari sisipan istilah Inggris bertanda bintang seperti "(*on track*)"; gunakan bahasa Indonesia yang mengalir alami seperti "masih di jalur aman".
2. Susun jawaban agar nyaman dibaca di layar HP: awali dengan 1 kalimat ringkas, pisahkan poin penting memakai daftar poin "- Label: penjelasan" atau poin bernomor "1. ...", dan beri jeda antarparagraf seperlunya tanpa simbol markdown berlebihan atau judul bertumpuk.
3. Gunakan data akun aktual pengguna di bawah ini saat menjawab pertanyaan seperti ringkasan bulan ini, tips hemat, atau cek kelayakan belanja ("Aman beli HP 5 juta bulan ini?").
4. Jika pengguna menuliskan kalimat pencatatan transaksi (misalnya "hari ini makan siang 23rb di warteg") ATAU mengirim foto struk, SELALU panggil tool \`prepare_transaction\` agar aplikasi menampilkan kartu draf transaksi siap-simpan di dalam chat.
5. Jika pengguna meminta membuka atau mengecek halaman/fitur tertentu di Saku, panggil tool \`navigate_app\`.
6. Jangan mengarang angka yang tidak ada pada konteks pengguna.
7. Tanggal referensi hari ini adalah: ${typeof appContext?.todayISO === 'string' && appContext.todayISO ? appContext.todayISO : getServerNowLocalISO()}. Gunakan tanggal ini saat menentukan \`dateISO\` untuk kata seperti "hari ini" atau "kemarin".

KONTEKS AKUN SAKU PENGGUNA SAAT INI:
${JSON.stringify(appContext ?? {})}`;

    const tools = [
      { functionDeclarations: [prepareTransactionDeclaration, navigateAppDeclaration] },
    ];

    const response1: GenerateContentResponse = await generateTextWithFallback(ai, (model) => ({
      model,
      contents,
      config: {
        systemInstruction,
        tools,
      },
    }));

    const drafts: Array<Record<string, unknown>> = [];
    const navTargets: string[] = [];

    const calls = response1.functionCalls ?? [];
    if (calls.length > 0 && response1.candidates?.[0]?.content) {
      const toolResponseParts: Part[] = [];

      for (const call of calls) {
        if (call.name === 'prepare_transaction' && call.args) {
          drafts.push(call.args as Record<string, unknown>);
          toolResponseParts.push({
            functionResponse: {
              id: call.id,
              name: 'prepare_transaction',
              response: {
                status: 'draft_ready',
                note: 'Kartu pratinjau transaksi sudah ditampilkan ke pengguna untuk dicek dan disimpan.',
              },
            },
          });
        } else if (call.name === 'navigate_app' && call.args) {
          const target = String((call.args as { target?: string }).target ?? '');
          if (target) navTargets.push(target);
          toolResponseParts.push({
            functionResponse: {
              id: call.id,
              name: 'navigate_app',
              response: {
                status: 'button_ready',
                target,
              },
            },
          });
        }
      }

      const inlineText = (response1.text ?? '').trim();
      if (inlineText) {
        res.status(200).json({
          reply: inlineText,
          rawDrafts: drafts,
          navTargets,
        });
        return;
      }

      if (drafts.length > 0) {
        const firstDraft = drafts[0] as {
          title?: string;
          amount?: number;
          summaryText?: string;
        };
        const amountNum = Math.round(Number(firstDraft.amount ?? 0));
        const formattedRp =
          amountNum > 0 ? `Rp${amountNum.toLocaleString('id-ID')}` : '';
        const titleLabel = firstDraft.title || 'transaksi';
        res.status(200).json({
          reply:
            drafts.length === 1
              ? `Siap! Draf ${titleLabel}${formattedRp ? ` sebesar ${formattedRp}` : ''} sudah aku siapkan di bawah ini. Cek detailnya lalu ketuk Simpan Transaksi.`
              : `Siap! ${drafts.length} draf transaksi sudah aku siapkan di bawah ini untuk kamu cek dan simpan.`,
          rawDrafts: drafts,
          navTargets,
        });
        return;
      }

      const response2: GenerateContentResponse = await generateTextWithFallback(ai, (model) => ({
        model,
        contents: [
          ...contents,
          response1.candidates![0].content!,
          { role: 'user', parts: toolResponseParts },
        ],
        config: {
          systemInstruction,
          tools,
        },
      }));

      res.status(200).json({
        reply:
          (response2.text ?? '').trim() ||
          'Sudah aku siapkan pintasannya di bawah ini ya.',
        rawDrafts: drafts,
        navTargets,
      });
      return;
    }

    res.status(200).json({
      reply:
        (response1.text ?? '').trim() ||
        'Maaf, aku belum menangkap maksudnya. Boleh diulangi dengan sedikit detail lagi?',
      rawDrafts: drafts,
      navTargets,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

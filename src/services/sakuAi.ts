import { Capacitor } from '@capacitor/core';
import { CATEGORIES } from '../data/mockFinance';
import type { Category, Wallet } from '../types/finance';
import {
  normalizeNavigationAction,
  normalizeParsedTransactionDraft,
  parseLocalTransactionFallback,
  type AppNavigationAction,
  type ParsedTransactionDraft,
  type RawAiTransactionInput,
  type SakuAiContextPayload,
} from '../utils/aiDraftParser';
import type { SmartBudgetForecastResult } from '../utils/budgetForecast';
import { getLocalNowDateTimeISO } from '../utils/datePicker';

export interface SavvyChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface SavvyChatResponse {
  reply: string;
  drafts: ParsedTransactionDraft[];
  navigationActions: AppNavigationAction[];
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas audio/gambar.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses receipt/photo attachments on mobile & desktop before upload
 * so scanning is fast and stays well under payload limits.
 */
export async function compressReceiptImage(
  file: File,
  maxWidth = 1280
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Gagal memuat gambar struk.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Format gambar tidak didukung.'));
    image.src = dataUrl;
  });

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const base64 = dataUrl.split(',')[1] ?? '';
    return { base64, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const compressedUrl = canvas.toDataURL('image/jpeg', 0.84);
  return {
    base64: compressedUrl.split(',')[1] ?? '',
    mimeType: 'image/jpeg',
    previewUrl: compressedUrl,
  };
}

export function resolveApiUrl(path: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL).trim().replace(/\/+$/, '')
      : '';
  return rawBase ? `${rawBase}${path}` : path;
}

export function hasConfiguredRemoteApiBase(): boolean {
  return Boolean(
    typeof import.meta !== 'undefined' &&
      import.meta.env?.VITE_API_BASE_URL &&
      String(import.meta.env.VITE_API_BASE_URL).trim()
  );
}

async function postJson<T>(url: string, body: unknown, timeoutMs = 15000): Promise<T> {
  const targetUrl = resolveApiUrl(url);
  if (Capacitor.isNativePlatform() && !hasConfiguredRemoteApiBase()) {
    throw new Error(
      'Kira AI di APK Android membutuhkan alamat server backend (VITE_API_BASE_URL) saat proses build APK.'
    );
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller?.signal,
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || `Gagal menghubungi layanan AI (${res.status}).`);
    }
    return data;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Permintaan AI terlalu lama. Coba ulangi sebentar lagi.');
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function parseNaturalLanguageTransaction(params: {
  text: string;
  wallets: Wallet[];
  categories?: Category[];
  todayISO?: string;
}): Promise<ParsedTransactionDraft> {
  const cats = params.categories ?? CATEGORIES;
  const todayISO = params.todayISO ?? getLocalNowDateTimeISO();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const offlineDraft = parseLocalTransactionFallback({
      text: params.text,
      wallets: params.wallets,
      categories: cats,
      todayISO,
    });
    if (offlineDraft) return offlineDraft;
    throw new Error('Sedang offline dan nominal belum terdeteksi. Coba tulis mis. "kopi 25rb gopay".');
  }

  try {
    const res = await postJson<{ draft: RawAiTransactionInput }>(
      '/api/ai/parse-transaction',
      {
        text: params.text,
        wallets: params.wallets.map((w) => ({ id: w.id, shortName: w.shortName, name: w.name })),
        categories: cats.map((c) => ({ id: c.id, label: c.label, type: c.type })),
        todayISO,
      },
      8500
    );

    const normalized = normalizeParsedTransactionDraft(res.draft, params.wallets, cats, todayISO);
    if (normalized) return normalized;
  } catch (err) {
    const localDraft = parseLocalTransactionFallback({
      text: params.text,
      wallets: params.wallets,
      categories: cats,
      todayISO,
    });
    if (localDraft) return localDraft;
    throw err;
  }

  const fallback = parseLocalTransactionFallback({
    text: params.text,
    wallets: params.wallets,
    categories: cats,
    todayISO,
  });
  if (fallback) return fallback;

  throw new Error('Nominal atau detail transaksi belum terdeteksi. Coba tulis lebih jelas ya.');
}

export async function transcribeAudioAndParse(params: {
  audioBlob: Blob;
  wallets: Wallet[];
  mode?: 'transaction' | 'transcript_only';
  todayISO?: string;
}): Promise<{ transcript: string; draft: ParsedTransactionDraft | null }> {
  const audioBase64 = await blobToBase64(params.audioBlob);
  const todayISO = params.todayISO ?? getLocalNowDateTimeISO();
  const mode = params.mode ?? 'transaction';

  const res = await postJson<{ transcript: string; draft?: RawAiTransactionInput }>(
    '/api/ai/transcribe-and-parse',
    {
      audioBase64,
      mimeType: params.audioBlob.type || 'audio/webm',
      mode,
      wallets: params.wallets.map((w) => ({ id: w.id, shortName: w.shortName, name: w.name })),
      categories: CATEGORIES.map((c) => ({ id: c.id, label: c.label, type: c.type })),
      todayISO,
    }
  );

  if (mode === 'transcript_only') {
    return { transcript: res.transcript, draft: null };
  }

  const draft = res.draft
    ? normalizeParsedTransactionDraft(res.draft, params.wallets, CATEGORIES, todayISO)
    : null;
  if (!draft) {
    throw new Error(`Terdengar: "${res.transcript}" — tapi nominalnya belum jelas.`);
  }
  return { transcript: res.transcript, draft };
}

export async function scanReceiptImage(params: {
  file: File;
  wallets: Wallet[];
  todayISO?: string;
}): Promise<ParsedTransactionDraft> {
  const compressed = await compressReceiptImage(params.file);
  const todayISO = params.todayISO ?? getLocalNowDateTimeISO();

  const res = await postJson<{ draft: RawAiTransactionInput }>('/api/ai/scan-receipt', {
    imageBase64: compressed.base64,
    mimeType: compressed.mimeType,
    wallets: params.wallets.map((w) => ({ id: w.id, shortName: w.shortName, name: w.name })),
    categories: CATEGORIES.map((c) => ({ id: c.id, label: c.label, type: c.type })),
    todayISO,
  });

  const normalized = normalizeParsedTransactionDraft(res.draft, params.wallets, CATEGORIES, todayISO);
  if (!normalized) {
    throw new Error('Total pembayaran pada struk belum terbaca jelas. Coba foto ulang ya.');
  }
  return normalized;
}

export async function sendSavvyChatMessage(params: {
  message: string;
  history: SavvyChatTurn[];
  attachment?: { base64: string; mimeType: string };
  appContext: SakuAiContextPayload;
  wallets: Wallet[];
}): Promise<SavvyChatResponse> {
  const res = await postJson<{
    reply: string;
    rawDrafts?: RawAiTransactionInput[];
    navTargets?: string[];
  }>('/api/ai/chat', {
    message: params.message,
    history: params.history,
    attachment: params.attachment,
    appContext: params.appContext,
  });

  const drafts = (res.rawDrafts ?? [])
    .map((raw, idx) =>
      normalizeParsedTransactionDraft(
        raw,
        params.wallets,
        CATEGORIES,
        params.appContext.todayISO,
        `savvy-draft-${Date.now()}-${idx}`
      )
    )
    .filter((d): d is ParsedTransactionDraft => d !== null);

  const navigationActions = (res.navTargets ?? [])
    .map((t) => normalizeNavigationAction(t))
    .filter((a): a is AppNavigationAction => a !== null);

  return {
    reply: res.reply,
    drafts,
    navigationActions,
  };
}

export async function fetchForecastAiInsight(params: {
  forecast: SmartBudgetForecastResult;
  categoryBreakdown: Array<{ label: string; spent: number }>;
}): Promise<string> {
  const res = await postJson<{ insight: string }>('/api/ai/forecast-insight', params);
  return res.insight;
}

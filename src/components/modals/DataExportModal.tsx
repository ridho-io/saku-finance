import {
  ChevronRight,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AppSettings } from '../../types/finance';
import {
  generateCsvTemplate,
  getLastBackupTimestamp,
  markLastBackupNow,
} from '../../utils/dataTransfer';
import { exportTextDocument } from '../../services/nativeAndroidBridge';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { SettingsFullModalShell } from './SettingsFullModalShell';

interface DataExportModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onExportJson: () => string;
  onImportBackupOrCsv: (rawText: string, fileName?: string) => { ok: boolean; message: string };
  onExportCsvReport: () => void;
  onOpenShareReport?: () => void;
  onResetAll: () => Promise<boolean> | boolean | void;
}

export function DataExportModal({
  isOpen,
  settings,
  onClose,
  onExportJson,
  onImportBackupOrCsv,
  onExportCsvReport,
  onOpenShareReport,
  onResetAll,
}: DataExportModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [lastBackupISO, setLastBackupISO] = useState<string | null>(() => getLastBackupTimestamp());
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLastBackupISO(getLastBackupTimestamp());
    setConfirmReset(false);
    setNotice(null);
  }, [isOpen]);

  const cardCls = isDark
    ? 'rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08]'
    : 'rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.05]';

  const triggerDownload = async (content: string, fileName: string, mime: string) => {
    return exportTextDocument({
      filename: fileName,
      content,
      mimeType: mime,
      title: fileName,
    });
  };

  const handleExportJson = async () => {
    const json = onExportJson();
    const res = await triggerDownload(
      json,
      `saku-cadangan-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    const ts = markLastBackupNow();
    setLastBackupISO(ts);
    setNotice(
      res.location
        ? isEn
          ? `Backup saved to ${res.location}`
          : `Cadangan JSON tersimpan di ${res.location}`
        : isEn
          ? 'JSON backup downloaded safely.'
          : 'File cadangan JSON berhasil diunduh.'
    );
  };

  const handleDownloadCsvTemplate = async () => {
    const csv = generateCsvTemplate(settings.language);
    const res = await triggerDownload(
      csv,
      `saku-template-impor-${settings.language === 'English' ? 'en' : 'id'}.csv`,
      'text/csv;charset=utf-8;'
    );
    setNotice(
      res.location
        ? isEn
          ? `CSV template saved to ${res.location}`
          : `Template CSV tersimpan di ${res.location}`
        : isEn
          ? 'Sample CSV template downloaded.'
          : 'Template CSV contoh berhasil diunduh.'
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportBackupOrCsv(String(reader.result ?? ''), file.name);
      setNotice(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const formattedBackupDate = lastBackupISO
    ? new Date(lastBackupISO).toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'Export & Import Data' : 'Ekspor & Impor Data'}
      theme={settings.theme}
      onClose={onClose}
      testId="data-export-modal"
    >
      <div className="space-y-5">
        {notice && (
          <div
            role="status"
            className="rounded-2xl border border-saku-lime/35 bg-[#151A0E] px-4 py-3 text-xs font-semibold text-white"
          >
            {notice}
          </div>
        )}

        {/* Top Reassurance Status Card */}
        <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
          <div className="flex items-center gap-3.5 px-4 py-4">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                formattedBackupDate
                  ? 'bg-emerald-500/12 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {formattedBackupDate ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </span>
            <p className="text-sm font-semibold leading-snug">
              {formattedBackupDate
                ? isEn
                  ? `Last local backup created on ${formattedBackupDate}.`
                  : `Cadangan terakhir dibuat pada ${formattedBackupDate}.`
                : isEn
                  ? 'Export now to make your first backup.'
                  : 'Ekspor sekarang untuk membuat cadangan pertamamu.'}
            </p>
          </div>

          <div className="flex items-center gap-3 px-4 py-3.5">
            <Lock className={`h-4 w-4 shrink-0 ${surface.secondaryText}`} />
            <p className={`text-xs leading-snug ${surface.secondaryText}`}>
              {isEn
                ? 'No PINs, patterns, or private credentials are included in backup files.'
                : 'Tidak menyimpan PIN kunci, pola, atau kredensial rahasia di dalam file.'}
            </p>
          </div>
        </div>

        {/* Main Actions Card */}
        <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
          <button
            type="button"
            data-testid="export-json-btn"
            onClick={handleExportJson}
            className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                <Upload className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold">
                  {isEn ? 'Export data' : 'Ekspor data (JSON)'}
                </p>
                <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                  {isEn
                    ? 'One JSON file with wallets, transactions, goals & settings'
                    : 'Satu file JSON berisi dompet, transaksi, target & pengaturan'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>

          <button
            type="button"
            data-testid="import-data-btn"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/12 text-pink-500">
                <Download className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold">
                  {isEn ? 'Import data' : 'Impor data'}
                </p>
                <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                  {isEn
                    ? 'Restore a JSON backup or import CSV transaction history'
                    : 'Pulihkan cadangan JSON atau impor riwayat transaksi CSV'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>

          <button
            type="button"
            data-testid="download-csv-template-btn"
            onClick={handleDownloadCsvTemplate}
            className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/12 text-orange-500">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold">
                  {isEn ? 'Download CSV template' : 'Unduh template CSV'}
                </p>
                <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                  {isEn
                    ? 'Sample format for spreadsheets or other finance apps'
                    : 'Format contoh untuk Excel, Google Sheets, atau aplikasi lain'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>

          <button
            type="button"
            data-testid="export-csv-report-btn"
            onClick={() => {
              onExportCsvReport();
              setNotice(
                isEn ? 'CSV financial report downloaded.' : 'Laporan keuangan CSV diunduh.'
              );
            }}
            className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold">
                  {isEn ? 'Export financial report (CSV)' : 'Ekspor laporan keuangan (CSV)'}
                </p>
                <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                  {isEn
                    ? 'Monthly summary & transaction ledger for Excel'
                    : 'Ringkasan bulanan & daftar transaksi siap buka di Excel'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>

          {onOpenShareReport && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShareReport();
              }}
              className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/12 text-teal-500">
                  <FileJson className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold">
                    {isEn ? 'Share Visual Monthly Card' : 'Rapor Keuangan Bulanan'}
                  </p>
                  <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                    {isEn
                      ? 'Save or share visual summary card of your month'
                      : 'Buat kartu ringkasan rapor bulanan siap simpan'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
            </button>
          )}
        </div>

        {/* Reset Data Card */}
        <div className={`${cardCls} px-4 py-3.5`}>
          {confirmReset ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F26D6D]">
                {isEn
                  ? 'Reset all wallets, transactions & budgets?'
                  : 'Reset semua dompet, transaksi & anggaran ke awal?'}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`h-9 rounded-full px-3.5 text-xs font-bold ${
                    isDark ? 'bg-white/10 text-white' : 'bg-neutral-100 text-neutral-700'
                  }`}
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void Promise.resolve(onResetAll()).then(() => {
                      setConfirmReset(false);
                      setNotice(isEn ? 'All data reset cleanly.' : 'Semua data berhasil direset.');
                    });
                  }}
                  className="h-9 rounded-full bg-red-600 px-3.5 text-xs font-bold text-white"
                >
                  {isEn ? 'Reset' : 'Reset'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-[36px] w-full items-center justify-between text-left text-[#F26D6D]"
            >
              <div className="flex items-center gap-3">
                <RotateCcw className="h-5 w-5 shrink-0" />
                <span className="text-sm font-bold">
                  {isEn ? 'Reset All Finance Data' : 'Reset Semua Data Keuangan'}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 opacity-70" />
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </SettingsFullModalShell>
  );
}

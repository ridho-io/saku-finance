import { Check, Copy, Download, Eye, EyeOff, Flame, Share2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { exportBase64Image, shareTextNativeOrWeb } from '../../services/nativeAndroidBridge';
import type { MonthlySummary, Transaction } from '../../types/finance';
import type { SmartBudgetForecastResult } from '../../utils/budgetForecast';
import type { StreakProfile } from '../../utils/financeModules';
import { getLocalCurrentMonthKey } from '../../utils/datePicker';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { buildShareableReportText, getTopExpenseCategory } from '../../utils/shareReport';
import { formatMonthKeyLabel } from '../../utils/transactionFilters';
import { AppIcon } from '../shared/AppIcon';
import { PixelDragonMascot } from '../shared/PixelDragonMascot';

interface ShareReportModalProps {
  isOpen: boolean;
  userName: string;
  periodLabel?: string;
  summary: MonthlySummary;
  forecast: SmartBudgetForecastResult;
  streakDays: number;
  streakProfile: StreakProfile;
  transactions: Transaction[];
  initialHideAmounts?: boolean;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

export function ShareReportModal({
  isOpen,
  userName,
  periodLabel = formatMonthKeyLabel(getLocalCurrentMonthKey()),
  summary,
  forecast,
  streakDays,
  streakProfile,
  transactions,
  initialHideAmounts = false,
  onClose,
  onNotify,
}: ShareReportModalProps) {
  const [hideAmounts, setHideAmounts] = useState(initialHideAmounts);
  const [copied, setCopied] = useState(false);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  const mask = (v: string) => (hideAmounts ? 'Rp ••••••' : v);
  const netFlow = summary.monthlyIncome - summary.monthlyExpense;
  const budgetPct =
    summary.monthlyBudget > 0
      ? Math.round((summary.monthlyExpense / summary.monthlyBudget) * 100)
      : 0;

  const topCat = useMemo(() => getTopExpenseCategory(transactions), [transactions]);

  const reportText = useMemo(
    () =>
      buildShareableReportText({
        userName,
        periodLabel,
        summary,
        forecast,
        streakDays,
        streakProfile,
        transactions,
        hideAmounts,
      }),
    [userName, periodLabel, summary, forecast, streakDays, streakProfile, transactions, hideAmounts]
  );

  const handleCopyText = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(reportText);
      }
    } catch {
      // Clipboard optional in sandboxed webviews
    }
    setCopied(true);
    onNotify?.('Ringkasan rapor berhasil disalin');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    try {
      const mode = await shareTextNativeOrWeb({
        title: `Rapor Saku — ${periodLabel}`,
        text: reportText,
      });
      if (mode === 'shared') {
        onNotify?.('Rapor Saku berhasil dibagikan');
      } else {
        setCopied(true);
        onNotify?.('Ringkasan rapor berhasil disalin');
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      await handleCopyText();
    }
  };

  const handleDownloadCardPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark olive background
    ctx.fillStyle = '#0E1109';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const rootStyles =
      typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null;
    const accentHex = rootStyles?.getPropertyValue('--color-saku-lime').trim() || '#D2FC2B';
    const accentFg = rootStyles?.getPropertyValue('--saku-accent-fg').trim() || '#0E1109';
    const accentRgb = rootStyles?.getPropertyValue('--saku-accent-rgb').trim() || '210, 252, 43';

    // Subtle olive top glow
    const grad = ctx.createRadialGradient(780, 120, 20, 780, 120, 520);
    grad.addColorStop(0, `rgba(${accentRgb}, 0.22)`);
    grad.addColorStop(1, 'rgba(14, 17, 9, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header badge
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.roundRect(64, 64, 154, 46, 23);
    ctx.fill();
    ctx.fillStyle = accentFg;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('SAKU RAPOR', 84, 95);

    ctx.fillStyle = '#9EA496';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(periodLabel, 64, 154);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 42px system-ui, sans-serif';
    ctx.fillText(userName, 64, 210);

    // Streak Pill
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(64, 245, 360, 64, 20);
    ctx.fill();
    ctx.fillStyle = accentHex;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(`${streakDays} HARI STREAK · ${streakProfile.stageLabel}`, 88, 286);

    // Summary Box
    ctx.fillStyle = '#181C11';
    ctx.beginPath();
    ctx.roundRect(64, 348, 832, 340, 32);
    ctx.fill();

    ctx.fillStyle = '#9EA496';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('Arus Bersih Bulanan', 104, 408);

    ctx.fillStyle = accentHex;
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillText(mask(formatIDR(netFlow, { showSign: true })), 104, 476);

    ctx.fillStyle = '#9EA496';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('Pemasukan', 104, 558);
    ctx.fillText('Pengeluaran', 504, 558);

    ctx.fillStyle = '#4ADE80';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText(mask(formatIDR(summary.monthlyIncome, { showSign: true })), 104, 608);

    ctx.fillStyle = '#F87171';
    ctx.fillText(mask(formatIDR(-summary.monthlyExpense, { showSign: true })), 504, 608);

    // Health & Top category
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(64, 728, 832, 260, 32);
    ctx.fill();

    ctx.fillStyle = '#6B7280';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('KESEHATAN ANGGARAN', 104, 788);

    ctx.fillStyle = '#0E1109';
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText(`${budgetPct}% terpakai · ${streakProfile.healthLabel}`, 104, 842);

    if (topCat) {
      ctx.fillStyle = '#4B5563';
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText(
        `Pos terbesar: ${topCat.label} (${topCat.sharePercent}% · ${mask(formatIDR(topCat.spent))})`,
        104,
        920
      );
    }

    ctx.fillStyle = '#6F7568';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Dicatat konsisten dengan Saku', 64, 1054);

    const url = canvas.toDataURL('image/png');
    const filename = `saku-rapor-${periodLabel.toLowerCase().replace(/\s+/g, '-')}.png`;
    void exportBase64Image({
      filename,
      dataUrl: url,
      title: `Rapor Saku — ${periodLabel}`,
    }).then((res) => {
      onNotify?.(
        res.location
          ? `Kartu rapor tersimpan di ${res.location}`
          : 'Kartu rapor PNG berhasil diunduh'
      );
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-report-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.94 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.94 }}
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            data-testid="share-report-modal"
            className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] bg-white text-neutral-900 shadow-2xl"
          >
            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
            </div>

            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-3">
              <div>
                <h2 id="share-report-title" className="text-lg font-extrabold tracking-tight text-neutral-900">
                  Bagikan Rapor
                </h2>
                <p className="text-xs text-neutral-500">Ringkasan keuangan & streak {periodLabel}</p>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup bagikan rapor"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 hover:bg-neutral-200"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Scrollable Preview Card */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
              {/* Visual Share Card */}
              <div
                data-testid="share-report-card"
                className="relative overflow-hidden rounded-[26px] bg-[#0E1109] p-5 text-white shadow-lg"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top_right,rgba(var(--saku-accent-rgb),0.22),transparent_68%)]"
                />

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-saku-lime px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[var(--saku-accent-fg)] uppercase">
                        <Sparkles className="h-3 w-3" />
                        Rapor Saku
                      </span>
                      <p className="mt-2 font-display text-lg font-extrabold tracking-tight">{userName}</p>
                      <p className="text-xs text-[#9EA496]">{periodLabel}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <PixelDragonMascot level={streakProfile.level} size={52} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-saku-lime tabular-nums">
                        <Flame className="h-3 w-3 fill-current" />
                        {streakDays} hari
                      </span>
                    </div>
                  </div>

                  {/* Key Financial Figures */}
                  <div className="mt-4 rounded-2xl bg-white/[0.06] p-3.5">
                    <p className="text-[11px] font-medium text-[#9EA496]">Arus bersih bulan ini</p>
                    <p className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-saku-lime tabular-nums">
                      {mask(formatIDR(netFlow, { showSign: true }))}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-2.5 text-xs tabular-nums">
                      <div>
                        <p className="text-[11px] text-[#9EA496]">Pemasukan</p>
                        <p className="mt-0.5 font-bold text-emerald-400">
                          {mask(formatIDR(summary.monthlyIncome, { showSign: true }))}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#9EA496]">Pengeluaran</p>
                        <p className="mt-0.5 font-bold text-rose-400">
                          {mask(formatIDR(-summary.monthlyExpense, { showSign: true }))}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Health & Top Category */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-2xl bg-white/[0.05] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9EA496]">
                        Anggaran
                      </p>
                      <p className="mt-1 font-extrabold text-white tabular-nums">
                        {budgetPct}% terpakai
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-saku-lime">
                        <ShieldCheck className="h-3 w-3" />
                        {streakProfile.healthLabel}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/[0.05] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9EA496]">
                        Pos Terbesar
                      </p>
                      {topCat ? (
                        <>
                          <p className="mt-1 flex items-center gap-1.5 truncate font-extrabold text-white">
                            <AppIcon icon={topCat.emoji} className="h-3.5 w-3.5 shrink-0 text-saku-lime" />
                            <span className="truncate">{topCat.label}</span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#9EA496] tabular-nums">
                            {topCat.sharePercent}% · {mask(formatIDR(topCat.spent))}
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 font-semibold text-[#9EA496]">Belum ada data</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Privacy Switch before sharing */}
              <button
                type="button"
                role="switch"
                aria-checked={hideAmounts}
                onClick={() => setHideAmounts((v) => !v)}
                data-testid="share-report-privacy-toggle"
                className="mt-3.5 flex w-full items-center justify-between rounded-2xl bg-[#F4F5F2] px-4 py-3 text-left transition-colors hover:bg-neutral-200/70"
              >
                <div className="flex items-center gap-2.5">
                  {hideAmounts ? (
                    <EyeOff className="h-4 w-4 text-neutral-700" />
                  ) : (
                    <Eye className="h-4 w-4 text-neutral-700" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-neutral-900">Sembunyikan nominal Rupiah</p>
                    <p className="text-[11px] text-neutral-500">
                      Tampilkan persentase & streak saja saat dibagikan
                    </p>
                  </div>
                </div>
                <span
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    hideAmounts ? 'bg-[#0E1109]' : 'bg-neutral-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full transition-transform ${
                      hideAmounts ? 'translate-x-5 bg-saku-lime' : 'translate-x-0 bg-white shadow-2xs'
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* Footer Action Buttons */}
            <div className="border-t border-neutral-100 bg-white px-5 pt-3 pb-safe space-y-2">
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                data-testid="share-report-primary-btn"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0E1109] text-sm font-extrabold text-saku-lime transition-transform active:scale-[0.98]"
              >
                <Share2 className="h-4 w-4" />
                <span>Bagikan Rapor</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyText()}
                  data-testid="share-report-copy-btn"
                  className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#F4F5F2] text-xs font-bold text-neutral-900 hover:bg-neutral-200/70"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Disalin!' : 'Salin Teks'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCardPng}
                  data-testid="share-report-download-btn"
                  className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#F4F5F2] text-xs font-bold text-neutral-900 hover:bg-neutral-200/70"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan Kartu</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

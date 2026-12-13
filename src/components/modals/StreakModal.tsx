import { ArrowLeft, Check, Share2, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { STREAK_STAGES, type StreakProfile } from '../../utils/financeModules';
import { triggerHaptic } from '../../utils/haptics';
import { PixelDragonMascot } from '../shared/PixelDragonMascot';

interface StreakModalProps {
  isOpen: boolean;
  streakDays: number;
  streakProfile: StreakProfile;
  onClose: () => void;
  onOpenShareReport?: () => void;
}

export function StreakModal({
  isOpen,
  streakDays,
  streakProfile,
  onClose,
  onOpenShareReport,
}: StreakModalProps) {
  const [sharedNotice, setSharedNotice] = useState(false);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  const handleShareReport = async () => {
    if (onOpenShareReport) {
      onOpenShareReport();
      return;
    }
    const summaryText = `Rapor Saku: ${streakDays} HARI STREAK (${streakProfile.stageLabel}) · Kesehatan Anggaran: ${streakProfile.healthLabel}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      }
    } catch {
      // Clipboard optional in sandboxed webviews
    }
    setSharedNotice(true);
    window.setTimeout(() => setSharedNotice(false), 2200);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/80"
          />

          <motion.div
            initial={{ y: '100%', opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.92 }}
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            data-testid="streak-modal"
            className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-white/10 bg-[#0E1109] text-white shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-60 bg-[radial-gradient(ellipse_at_top_right,rgba(var(--saku-accent-rgb),0.18),transparent_65%)]"
            />

            {/* Header */}
            <div className="relative z-10 flex shrink-0 items-center gap-3 px-5 pt-4 pb-2">
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup ringkasan streak"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/15"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h2 id="streak-modal-title" className="text-base font-extrabold tracking-tight">
                Saku
              </h2>
            </div>

            <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-3">
              {/* Giant Streak Number & Badge */}
              <div className="flex items-center gap-3.5">
                <span className="font-display text-[56px] font-black leading-none tracking-tighter text-saku-lime tabular-nums">
                  {streakDays}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <span className="rounded-lg bg-saku-lime px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-[var(--saku-accent-fg)] uppercase">
                    HARI STREAK
                  </span>
                  {streakProfile.nextStageLabel && (
                    <span className="text-xs text-[#9EA496]">
                      {streakProfile.daysToNextStage} hari lagi menuju {streakProfile.nextStageLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Metrics rows matching reference */}
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex items-center gap-6">
                  <span className="w-16 text-[#8D9386]">Tahap</span>
                  <span className="font-bold text-white">{streakProfile.stageLabel}</span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="w-16 text-[#8D9386]">Health</span>
                  <span className="font-bold text-white">{streakProfile.healthLabel}</span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="w-16 text-[#8D9386]">Perisai</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-saku-lime">
                    <ShieldCheck className="h-4 w-4" />
                    {streakProfile.shieldLabel}
                  </span>
                </div>
              </div>

              {/* Pixel Speech Bubble */}
              <div className="relative mt-4 max-w-[270px] rounded-2xl bg-white px-4 py-2.5 text-[13px] font-medium leading-snug text-[#14170F] shadow-md">
                <p>{streakProfile.mascotSpeech}</p>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 right-7 h-4 w-4 rotate-45 bg-white"
                />
              </div>

              {/* Mascot Showcase Stage */}
              <div className="relative mt-2 flex flex-col items-center pt-1 pb-2">
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <PixelDragonMascot level={streakProfile.level} size={126} />
                </motion.div>

                {/* Stepped pixel snow/ground accent */}
                <div
                  aria-hidden="true"
                  className="mt-1 h-2 w-40 rounded-full bg-white/15"
                />
              </div>

              {/* Evolution Stage Track */}
              <div className="mt-1 grid grid-cols-4 gap-1.5 rounded-2xl bg-white/[0.06] p-1.5">
                {STREAK_STAGES.map((stage) => {
                  const unlocked = streakDays >= stage.minDays;
                  return (
                    <div
                      key={stage.level}
                      className={`flex flex-col items-center rounded-xl py-1.5 px-1 text-center ${
                        unlocked
                          ? 'bg-saku-lime/15 text-white ring-1 ring-saku-lime/35'
                          : 'text-[#6F7568]'
                      }`}
                    >
                      <span className="text-[10px] font-extrabold">Lv{stage.level}</span>
                      <span className="mt-0.5 truncate w-full text-[10px] font-medium">
                        {stage.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Share CTA */}
            <div className="relative z-10 border-t border-white/[0.06] bg-[#0E1109] px-5 pt-3 pb-safe">
              <button
                type="button"
                onClick={handleShareReport}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98] hover:bg-saku-lime-hover"
              >
                {sharedNotice ? (
                  <>
                    <Check className="h-4 w-4 stroke-[2.5]" />
                    <span>Rapor Streak Disalin!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 stroke-[2.3]" />
                    <span>Bagikan rapor</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}


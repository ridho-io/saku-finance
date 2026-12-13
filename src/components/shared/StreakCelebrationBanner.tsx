import { Flame } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface StreakCelebrationData {
  id: string;
  streakDays: number;
  deltaDays: number;
}

interface StreakCelebrationBannerProps {
  streakNotice: StreakCelebrationData | null;
  onDismiss: () => void;
  onOpenStreakModal: () => void;
}

export function StreakCelebrationBanner({
  streakNotice,
  onDismiss,
  onOpenStreakModal,
}: StreakCelebrationBannerProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[65] flex justify-center px-4"
    >
      <AnimatePresence mode="wait">
        {streakNotice && (
          <motion.button
            key={streakNotice.id}
            type="button"
            initial={{ y: 24, scale: 0.88, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 16, scale: 0.9, opacity: 0, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            data-testid="streak-celebration-toast"
            onClick={() => {
              onDismiss();
              onOpenStreakModal();
            }}
            className="pointer-events-auto relative flex min-w-[218px] max-w-[260px] flex-col items-center rounded-[28px] border border-white/10 bg-[#1B1D17]/98 px-5 pt-6 pb-5 text-center text-white shadow-[0_22px_48px_rgba(0,0,0,0.68)] backdrop-blur-md"
          >
            <span className="absolute -top-3 -right-2 rounded-full bg-saku-lime px-3 py-1 text-xs font-black text-[var(--saku-accent-fg)] shadow-md tabular-nums">
              +{streakNotice.deltaDays} hari
            </span>

            <span className="flex h-11 w-11 items-center justify-center text-saku-lime">
              <Flame className="h-10 w-10 fill-current" />
            </span>

            <p className="mt-2.5 text-[19px] font-extrabold tracking-tight text-white tabular-nums">
              {streakNotice.streakDays} hari beruntun
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#9EA496]">
              Catatan pertama hari ini
            </p>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

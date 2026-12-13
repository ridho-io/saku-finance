import { ArrowLeftRight, ChevronLeft, Eye, EyeOff, Plus, Wallet as WalletIcon } from 'lucide-react';
import { motion, type PanInfo } from 'motion/react';
import { useMemo, useRef, type RefObject } from 'react';
import type { AppSettings, AppThemeMode, Wallet } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { getTranslations } from '../../utils/i18n';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { getHeroPeekWallets } from '../../utils/walletDeck';
import { BalanceText } from '../shared/BalanceText';
import { peekCardUsesLightIcons, WalletPeekCardSurface } from '../wallets/WalletCardSurface';

interface BalanceHeroProps {
  totalBalance: number;
  monthlyDelta: number;
  isBalanceHidden: boolean;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  wallets: Wallet[];
  selectedWalletId: string;
  peekAnchorRef?: RefObject<HTMLDivElement | null>;
  hidePeekStack?: boolean;
  onTogglePrivacy: () => void;
  onQuickAdd: () => void;
  onQuickTransfer: () => void;
  onOpenWallets: () => void;
  onScrubStart?: () => void;
  onScrubMove?: (offsetX: number) => void;
  onScrubEnd?: (offsetX: number, velocityX: number) => void;
}

export function BalanceHero({
  totalBalance,
  monthlyDelta,
  isBalanceHidden,
  theme = 'duotone',
  language = 'Indonesia',
  wallets,
  selectedWalletId,
  peekAnchorRef,
  hidePeekStack = false,
  onTogglePrivacy,
  onQuickAdd,
  onQuickTransfer,
  onOpenWallets,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: BalanceHeroProps) {
  const isPositive = monthlyDelta >= 0;
  const surface = getThemeSurfaceTokens(theme);
  const isLight = surface.isLight;
  const t = getTranslations(language).home;
  const isEn = language === 'English';

  const peekWallets = useMemo(
    () => getHeroPeekWallets(wallets, selectedWalletId, 3),
    [wallets, selectedWalletId]
  );

  const wasPannedRef = useRef(false);

  const handlePanStart = () => {
    wasPannedRef.current = true;
    onScrubStart?.();
  };

  const handlePan = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    onScrubMove?.(info.offset.x);
  };

  const handlePanEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (onScrubEnd) {
      onScrubEnd(info.offset.x, info.velocity.x);
    } else if (info.offset.x < -34 || info.velocity.x < -220) {
      onOpenWallets();
    }
    setTimeout(() => {
      wasPannedRef.current = false;
    }, 90);
  };

  return (
    <section className="relative px-5 pt-3.5 pb-4.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 pr-2">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${surface.topMutedText}`}>
              {t.totalBalance}
            </span>
            <button
              type="button"
              onClick={onTogglePrivacy}
              aria-label={
                isBalanceHidden
                  ? isEn
                    ? 'Show balance'
                    : 'Tampilkan saldo'
                  : isEn
                    ? 'Hide balance'
                    : 'Sembunyikan saldo'
              }
              className={`flex h-10 w-10 -my-2.5 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-saku-lime ${
                isLight
                  ? 'text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900'
                  : 'text-[#9EA496] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {isBalanceHidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-1.5 flex items-baseline tracking-tight tabular-nums">
            {isBalanceHidden ? (
              <span
                className={`text-[34px] sm:text-[42px] font-bold leading-none tracking-widest ${surface.topTitleText}`}
              >
                •••••••
              </span>
            ) : (
              <h1
                data-testid="home-total-balance"
                className={`text-[34px] sm:text-[42px] font-bold leading-none tracking-[-0.025em] whitespace-nowrap ${surface.topTitleText}`}
              >
                <BalanceText
                  amount={totalBalance}
                  mutedThousandsClassName={`font-semibold ${
                    isLight ? 'text-neutral-400' : 'text-white/45'
                  }`}
                  decimalsClassName={`text-[18px] sm:text-[22px] font-semibold ${
                    isLight ? 'text-neutral-400' : 'text-white/50'
                  }`}
                />
              </h1>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium tabular-nums">
            <span
              className={
                isPositive
                  ? isLight
                    ? 'text-[var(--saku-accent-light-ink)]'
                    : 'text-saku-lime'
                  : 'text-[#DC2626]'
              }
              aria-hidden="true"
            >
              {isPositive ? '↗' : '↘'}
            </span>
            <span
              className={
                isPositive
                  ? isLight
                    ? 'text-[var(--saku-accent-light-ink)] font-semibold'
                    : 'text-saku-lime'
                  : 'text-[#DC2626]'
              }
            >
              {isBalanceHidden
                ? '••••••'
                : `${formatIDR(Math.abs(monthlyDelta))} ${t.fromLastMonth}`}
            </span>
          </div>

          <div className="mt-5 flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onQuickAdd}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-saku-lime px-5 sm:px-6 text-[15px] font-bold text-[var(--saku-accent-fg)] shadow-sm transition-colors hover:bg-saku-lime-hover whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saku-lime"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>{t.record}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onQuickTransfer}
              className={`flex h-12 items-center justify-center gap-2 rounded-full px-4 sm:px-5 text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isLight
                  ? 'bg-neutral-200/85 text-neutral-900 hover:bg-neutral-200 focus-visible:outline-neutral-900'
                  : 'bg-white/[0.11] text-white hover:bg-white/[0.16] focus-visible:outline-white'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>{t.transfer}</span>
            </motion.button>
          </div>
        </div>

        {/* Interactive swipeable peeking stacked wallet tab on the right edge */}
        <motion.div
          role="button"
          tabIndex={0}
          data-testid="home-wallet-peek"
          aria-label={
            isEn
              ? `Open ${wallets.length} wallets. Swipe left or tap`
              : `Buka ${wallets.length} dompet. Geser ke kiri atau ketuk`
          }
          onPanStart={handlePanStart}
          onPan={handlePan}
          onPanEnd={handlePanEnd}
          onClick={() => {
            if (wasPannedRef.current) return;
            onOpenWallets();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowLeft') {
              e.preventDefault();
              onOpenWallets();
            }
          }}
          className={`relative mt-0.5 -mr-6 lg:mr-0 flex shrink-0 touch-pan-y cursor-grab active:cursor-grabbing select-none items-center rounded-2xl focus-visible:outline-2 focus-visible:outline-saku-lime ${
            hidePeekStack ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="relative h-[144px] w-[62px]">
            {/* Exact 44x144 slimmer & taller front card anchor measured by WalletTransitionStage */}
            <div ref={peekAnchorRef} className="relative ml-auto h-[144px] w-[44px]">
              {peekWallets.map((wallet, idx) => {
                const depth = peekWallets.length - 1 - idx;
                const isFront = depth === 0;
                const useLightIcons = peekCardUsesLightIcons(wallet);
                const textCls = useLightIcons ? 'text-white' : 'text-[#14170F]';

                return (
                  <div
                    key={wallet.id}
                    data-wallet-peek-id={wallet.id}
                    data-card-template-id={wallet.cardCustom?.cardTemplateId ?? ''}
                    style={{
                      background: wallet.cardGradient,
                      borderRadius: 15,
                      right: depth * 8,
                      top: depth * 4,
                      height: 144 - depth * 8,
                      width: 44 - depth * 2,
                      zIndex: idx + 1,
                    }}
                    className={`absolute overflow-hidden shadow-[0_8px_20px_rgba(0,0,0,0.46)] ring-1 ring-inset ${
                      isLight ? 'ring-black/15' : 'ring-white/20'
                    } ${isFront ? textCls : 'opacity-95'}`}
                  >
                    <WalletPeekCardSurface wallet={wallet} />

                    {isFront && (
                      <div className="relative z-10 flex h-full flex-col items-center justify-between py-3.5 pr-1 lg:pr-0">
                        <WalletIcon className="h-4 w-4 stroke-[2.2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]" />
                        <span className="text-[15px] font-extrabold tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                          {wallets.length}
                        </span>
                        <ChevronLeft
                          className="h-4 w-4 stroke-[2.2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

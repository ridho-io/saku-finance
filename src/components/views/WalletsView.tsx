import { ArrowLeftRight, BarChart3, ChevronDown, CreditCard, Eye, EyeOff, Palette, Plus } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type PanInfo,
} from 'motion/react';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type {
  AppSettings,
  AppThemeMode,
  Transaction,
  Wallet,
} from '../../types/finance';
import { getCardTemplateById } from '../../utils/cardTemplates';
import {
  computeCreditCardMetrics,
  computeCreditPortfolioTotals,
} from '../../utils/creditCard';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { getTranslations } from '../../utils/i18n';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import {
  computeCascadeCardPose,
  cycleDeckWalletId,
  getIsoCardHeight,
  getStackedWallets,
  resolveSwipeDirection,
  resolveVerticalDeckGesture,
} from '../../utils/walletDeck';
import { TransactionSheet } from '../dashboard/TransactionSheet';
import { WalletDetailModal } from '../modals/WalletDetailModal';
import { AppIcon } from '../shared/AppIcon';
import { BalanceText } from '../shared/BalanceText';
import { WalletCardSurface } from '../wallets/WalletCardSurface';

interface WalletsViewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  selectedWalletId: string;
  isBalanceHidden: boolean;
  showCardDetails?: boolean;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  deckAnchorRef?: RefObject<HTMLDivElement | null>;
  hideStackedDeck?: boolean;
  isActiveScreen?: boolean;
  onSelectWallet: (id: string) => void;
  onTogglePrivacy: () => void;
  onQuickAdd: (walletId: string) => void;
  onQuickTransfer: (walletId: string) => void;
  onOpenAnalytics: () => void;
  onSelectTransaction: (tx: Transaction) => void;
  onEditWallet: (wallet: Wallet, initialTab?: 'info' | 'design') => void;
  onPayCreditCard?: (creditWallet: Wallet) => void;
}

const FAN_STRIP_HEIGHT = 52;
const COLLAPSED_TOP_OFFSET = 26;

const DECK_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 38,
  mass: 0.95,
};

const SWIPE_TWEEN = {
  type: 'tween' as const,
  duration: 0.16,
  ease: [0.22, 1, 0.36, 1] as const,
};

interface CascadeWalletCardProps {
  wallet: Wallet;
  stackOrderIndex: number;
  depthFromFront: number;
  totalWallets: number;
  isFront: boolean;
  isFanned: boolean;
  isBalanceHidden: boolean;
  showCardDetails?: boolean;
  language: AppSettings['language'];
  expandProgress: MotionValue<number>;
  swipeX: MotionValue<number>;
  swipeScale: MotionValue<number>;
  wasDraggedRef: React.MutableRefObject<boolean>;
  onTapCard: (walletId: string, isFrontCard: boolean) => void;
  onCycle: (direction: 1 | -1) => void;
  onExpand: () => void;
  onCollapse: () => void;
  mask: (v: string) => string;
}

function CascadeWalletCard({
  wallet,
  stackOrderIndex,
  depthFromFront,
  totalWallets,
  isFront,
  isFanned,
  isBalanceHidden,
  showCardDetails = true,
  language,
  expandProgress,
  swipeX,
  swipeScale,
  wasDraggedRef,
  onTapCard,
  onCycle,
  onExpand,
  onCollapse,
  mask,
}: CascadeWalletCardProps) {
  const initialPose = computeCascadeCardPose(
    depthFromFront,
    totalWallets,
    expandProgress.get(),
    FAN_STRIP_HEIGHT
  );

  const yPose = useMotionValue(initialPose.y);
  const scalePose = useMotionValue(initialPose.scale);
  const opacityPose = useMotionValue(initialPose.opacity);
  const stripOpacityPose = useMotionValue(initialPose.headerStripOpacity);
  const bodyOpacityPose = useTransform(stripOpacityPose, (s) => 1 - s);

  const animRefs = useRef<AnimationPlaybackControls[]>([]);
  const prevDepthRef = useRef(depthFromFront);
  const prevTotalRef = useRef(totalWallets);

  const stopPoseAnims = () => {
    for (const ctrl of animRefs.current) ctrl.stop();
    animRefs.current = [];
  };

  // Drive pose live at 60fps whenever expandProgress scrubs or springs
  useEffect(() => {
    const syncImmediate = (p: number) => {
      stopPoseAnims();
      const pose = computeCascadeCardPose(depthFromFront, totalWallets, p, FAN_STRIP_HEIGHT);
      yPose.set(pose.y);
      scalePose.set(pose.scale);
      opacityPose.set(pose.opacity);
      stripOpacityPose.set(pose.headerStripOpacity);
    };

    const unsubscribe = expandProgress.on('change', syncImmediate);
    return () => {
      unsubscribe();
    };
  }, [depthFromFront, totalWallets, expandProgress, yPose, scalePose, opacityPose, stripOpacityPose]);

  // Animate smoothly to new depth pose when active card cycles / changes
  useEffect(() => {
    const depthChanged =
      prevDepthRef.current !== depthFromFront || prevTotalRef.current !== totalWallets;
    prevDepthRef.current = depthFromFront;
    prevTotalRef.current = totalWallets;

    if (!depthChanged) return;

    stopPoseAnims();
    const target = computeCascadeCardPose(
      depthFromFront,
      totalWallets,
      expandProgress.get(),
      FAN_STRIP_HEIGHT
    );
    const poseTransition = isFanned ? DECK_SPRING : SWIPE_TWEEN;

    animRefs.current = [
      animate(yPose, target.y, poseTransition),
      animate(scalePose, target.scale, poseTransition),
      animate(opacityPose, target.opacity, { duration: 0.16 }),
      animate(stripOpacityPose, target.headerStripOpacity, { duration: 0.16 }),
    ];
  }, [
    depthFromFront,
    totalWallets,
    isFanned,
    expandProgress,
    yPose,
    scalePose,
    opacityPose,
    stripOpacityPose,
  ]);

  useEffect(() => stopPoseAnims, []);

  const isDeepHiddenCollapsed = depthFromFront > 2 && !isFanned;
  const isDarkText = wallet.textColor === 'dark';
  const hasCardArtwork =
    (wallet.cardDesign === 'custom' && Boolean(wallet.cardCustom?.customImage)) ||
    Boolean(getCardTemplateById(wallet.cardCustom?.cardTemplateId)?.imageUrl);
  const stripDarkText = !hasCardArtwork && isDarkText;

  const rimCls = isDarkText
    ? 'ring-1 ring-inset ring-black/10 shadow-[0_-6px_20px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.55)]'
    : 'ring-1 ring-inset ring-white/18 shadow-[0_-6px_22px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.24)]';

  return (
    <motion.div
      style={{
        y: yPose,
        scale: scalePose,
        opacity: opacityPose,
        zIndex: stackOrderIndex + 1,
      }}
      className={`absolute inset-x-0 top-0 mx-auto w-full aspect-[85.6/53.98] origin-top ${
        isDeepHiddenCollapsed ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        role={isFront && !isFanned ? 'group' : 'button'}
        tabIndex={isDeepHiddenCollapsed ? -1 : 0}
        data-testid={`wallet-card-${wallet.id}`}
        data-active-card={isFront ? 'true' : 'false'}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && isFanned) {
            e.preventDefault();
            onCollapse();
            return;
          }
          if (isFront && !isFanned) {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              onCycle(1);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              onCycle(-1);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              onExpand();
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onTapCard(wallet.id, true);
            }
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTapCard(wallet.id, isFront);
          }
        }}
        onClick={() => {
          if (wasDraggedRef.current) return;
          onTapCard(wallet.id, isFront);
        }}
        aria-label={`${wallet.type === 'credit' ? 'Kartu kredit' : 'Dompet'} ${wallet.name}, ${
          wallet.type === 'credit' ? 'tagihan berjalan' : 'saldo'
        } ${formatIDR(wallet.balance)}${
          isFront && !isFanned
            ? '. Ketuk untuk lihat detail, geser kiri kanan ganti dompet, tarik ke bawah lihat semua dompet'
            : ''
        }`}
        style={{
          borderRadius: 20,
          ...(isFront
            ? {
                x: swipeX,
                scale: swipeScale,
              }
            : {}),
        }}
        className={`relative h-full w-full overflow-hidden text-left select-none focus-visible:outline-2 focus-visible:outline-saku-lime ${rimCls} ${
          isFront && !isFanned ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
        } ${
          isFanned && isFront
            ? 'ring-1 ring-inset ring-saku-lime/90 shadow-[0_-10px_28px_rgba(0,0,0,0.52)]'
            : ''
        }`}
      >
        <WalletCardSurface
          wallet={wallet}
          isBalanceHidden={isBalanceHidden}
          showCardDetails={showCardDetails}
          language={language}
          mask={mask}
          contentOpacity={bodyOpacityPose}
        />

        {/* Full-surface satin card veil when fanned so stacked back cards show clean color & zero corner bleed */}
        {!isFront && (
          <motion.div
            style={{
              opacity: stripOpacityPose,
              background: wallet.cardGradient,
            }}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${
              stripDarkText ? 'text-[#14170F]' : 'text-white'
            }`}
          >
            {hasCardArtwork && (
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(14,17,11,0.52) 0%, rgba(10,12,8,0.74) 100%)',
                }}
              />
            )}
            <div
              className="absolute inset-x-0 top-0 h-[56px]"
              style={{
                background: stripDarkText
                  ? 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 100%)',
              }}
            />
            <div className="relative z-10 flex h-[52px] items-center justify-between gap-3 px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <AppIcon icon={wallet.emoji} fallback="card" className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate text-[15px] font-bold tracking-tight">
                  {wallet.name}
                </span>
              </div>
              <span className="shrink-0 text-[14px] font-bold tracking-tight tabular-nums whitespace-nowrap">
                {isBalanceHidden ? 'Rp ••••••' : formatIDR(wallet.balance)}
              </span>
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

export function WalletsView({
  wallets,
  transactions,
  selectedWalletId,
  isBalanceHidden,
  showCardDetails = true,
  theme = 'dark',
  language = 'Indonesia',
  deckAnchorRef,
  hideStackedDeck = false,
  isActiveScreen = true,
  onSelectWallet,
  onTogglePrivacy,
  onQuickAdd,
  onQuickTransfer,
  onOpenAnalytics,
  onSelectTransaction,
  onEditWallet,
  onPayCreditCard,
}: WalletsViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const t = getTranslations(language);
  const isLightTheme = surface.isLight;
  const [isFanned, setIsFanned] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deckWidth, setDeckWidth] = useState(350);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  const deckStageRef = useRef<HTMLDivElement | null>(null);
  const wasDraggedRef = useRef(false);
  const dragClearTimerRef = useRef<number | null>(null);
  const expandAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const swipeAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    axis: 'pending' | 'horizontal' | 'vertical';
    startExpanded: boolean;
    startProgress: number;
  }>({
    active: false,
    axis: 'pending',
    startExpanded: false,
    startProgress: 0,
  });

  const expandProgress = useMotionValue(0);
  const chevronRotate = useTransform(expandProgress, [0, 1], [0, 180]);
  const hintOpacity = useTransform(expandProgress, [0, 0.35], [1, 0]);
  const sheetY = useTransform(expandProgress, [0, 0.72], [0, 140]);
  const sheetOpacity = useTransform(expandProgress, [0, 0.45], [1, 0]);

  const swipeX = useMotionValue(0);
  const swipeScale = useMotionValue(1);

  const cardHeight = useMemo(() => getIsoCardHeight(deckWidth), [deckWidth]);
  const collapsedDeckHeight = cardHeight + COLLAPSED_TOP_OFFSET;
  const expandedDeckHeight =
    wallets.length > 1
      ? cardHeight + (wallets.length - 1) * FAN_STRIP_HEIGHT
      : collapsedDeckHeight;

  const animatedDeckHeight = useMotionValue(collapsedDeckHeight);

  useEffect(() => {
    const syncHeight = (p: number) => {
      animatedDeckHeight.set(
        collapsedDeckHeight + (expandedDeckHeight - collapsedDeckHeight) * Math.max(0, Math.min(1, p))
      );
    };
    syncHeight(expandProgress.get());
    return expandProgress.on('change', syncHeight);
  }, [expandProgress, collapsedDeckHeight, expandedDeckHeight, animatedDeckHeight]);

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = deckStageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateWidth = () => {
      const nextW = el.getBoundingClientRect().width;
      if (nextW > 0) setDeckWidth(nextW);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      expandAnimRef.current?.stop();
      swipeAnimRef.current?.stop();
      if (dragClearTimerRef.current !== null) {
        window.clearTimeout(dragClearTimerRef.current);
      }
    };
  }, []);

  const animateExpandTo = (targetExpanded: boolean, velocityY = 0) => {
    if (wallets.length <= 1) {
      setIsFanned(false);
      expandProgress.set(0);
      return;
    }

    expandAnimRef.current?.stop();
    swipeAnimRef.current?.stop();
    swipeX.set(0);
    setIsFanned(targetExpanded);

    const dragSpan = Math.max(120, (wallets.length - 1) * 44);
    const normalizedVel = Math.max(-4, Math.min(4, velocityY / dragSpan));

    expandAnimRef.current = animate(expandProgress, targetExpanded ? 1 : 0, {
      ...DECK_SPRING,
      velocity: normalizedVel,
    });
  };

  useEffect(() => {
    if (!isActiveScreen && isFanned) {
      animateExpandTo(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActiveScreen]);

  const totalBalance = useMemo(
    () => wallets.reduce((s, w) => (w.type === 'credit' ? s : s + w.balance), 0),
    [wallets]
  );

  const creditPortfolio = useMemo(() => computeCreditPortfolioTotals(wallets), [wallets]);

  const selectedWallet = wallets.find((w) => w.id === selectedWalletId) ?? wallets[0];
  const selectedCreditMetrics = useMemo(
    () =>
      selectedWallet?.type === 'credit'
        ? computeCreditCardMetrics(selectedWallet, transactions)
        : null,
    [selectedWallet, transactions]
  );

  const orderedWallets = useMemo(
    () => getStackedWallets(wallets, selectedWallet.id),
    [wallets, selectedWallet.id]
  );

  const cycleWallet = (direction: 1 | -1) => {
    const nextId = cycleDeckWalletId(wallets, selectedWallet.id, direction);
    if (!nextId || nextId === selectedWallet.id) {
      swipeAnimRef.current = animate(swipeX, 0, SWIPE_TWEEN);
      return;
    }

    swipeAnimRef.current?.stop();
    triggerHaptic('tap');
    onSelectWallet(nextId);
    swipeX.set(direction * 22);
    swipeAnimRef.current = animate(swipeX, 0, SWIPE_TWEEN);
  };

  const handleTapCard = (walletId: string, isFrontCard: boolean) => {
    if (isFanned) {
      triggerHaptic('tap');
      if (walletId !== selectedWallet.id) {
        onSelectWallet(walletId);
      }
      animateExpandTo(false);
      return;
    }

    if (!isFrontCard) {
      triggerHaptic('tap');
      swipeAnimRef.current?.stop();
      swipeX.set(0);
      onSelectWallet(walletId);
    } else {
      triggerHaptic('tap');
      setDetailOpen(true);
    }
  };

  const handleDeckPanStart = () => {
    if (detailOpen) return;
    expandAnimRef.current?.stop();
    swipeAnimRef.current?.stop();
    gestureRef.current = {
      active: true,
      axis: 'pending',
      startExpanded: isFanned,
      startProgress: expandProgress.get(),
    };
  };

  const handleDeckPan = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const g = gestureRef.current;
    if (!g.active) return;

    const { offset } = info;
    if (g.axis === 'pending') {
      if (Math.hypot(offset.x, offset.y) < 6) return;
      if (g.startExpanded) {
        g.axis = 'vertical';
      } else if (Math.abs(offset.x) > Math.abs(offset.y) * 1.15) {
        g.axis = 'horizontal';
      } else {
        g.axis = 'vertical';
      }
      wasDraggedRef.current = true;
    }

    if (g.axis === 'horizontal' && !g.startExpanded && wallets.length > 1) {
      const clampedX = Math.max(-96, Math.min(96, offset.x * 0.72));
      swipeX.set(clampedX);
    } else if (g.axis === 'vertical' && wallets.length > 1) {
      const dragSpan = Math.max(120, (wallets.length - 1) * 44);
      const nextP = Math.max(0, Math.min(1, g.startProgress + offset.y / dragSpan));
      expandProgress.set(nextP);
    }
  };

  const handleDeckPanEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const g = gestureRef.current;
    if (!g.active) return;
    const lockedAxis = g.axis;
    const startExpanded = g.startExpanded;
    g.active = false;

    if (lockedAxis === 'horizontal' && !startExpanded) {
      const dir = resolveSwipeDirection(info.offset.x, info.velocity.x);
      if (dir !== 0) {
        cycleWallet(dir);
      } else {
        swipeAnimRef.current = animate(swipeX, 0, SWIPE_TWEEN);
      }
    } else if (lockedAxis === 'vertical' && wallets.length > 1) {
      const gesture = resolveVerticalDeckGesture(info.offset.y, info.velocity.y);
      const currentP = expandProgress.get();
      const shouldExpand = !startExpanded
        ? gesture === 'expand' || (gesture !== 'collapse' && currentP > 0.34)
        : !(gesture === 'collapse' || (gesture !== 'expand' && currentP < 0.66));
      if (shouldExpand !== startExpanded) triggerHaptic('tap');
      animateExpandTo(shouldExpand, info.velocity.y);
    } else {
      swipeX.set(0);
    }

    if (dragClearTimerRef.current !== null) {
      window.clearTimeout(dragClearTimerRef.current);
    }
    dragClearTimerRef.current = window.setTimeout(() => {
      wasDraggedRef.current = false;
    }, 60);
  };

  const walletTransactions = useMemo(
    () =>
      transactions.filter(
        (tx) => tx.walletId === selectedWallet.id || tx.toWalletId === selectedWallet.id
      ),
    [transactions, selectedWallet.id]
  );

  const mask = (v: string) => (isBalanceHidden ? 'Rp ••••••' : v);

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:px-6 lg:pt-2 lg:pb-28 flex-1">
      {/* Left / Top Wallet Deck Column */}
      <div className="lg:col-span-5 flex flex-col px-4 pt-1.5 lg:px-0 lg:pt-0 pb-4">
        <div className="flex items-center justify-between gap-3 px-1 lg:px-0">
          <div className="min-w-0">
            <button
              type="button"
              data-testid="wallet-deck-toggle"
              aria-expanded={isFanned}
              disabled={wallets.length <= 1}
              onClick={() => {
                triggerHaptic('tap');
                animateExpandTo(!isFanned);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full py-1.5 -my-1 pr-2 text-xs font-medium transition-colors ${
                wallets.length > 1 ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
              } ${surface.topMutedText}`}
            >
              <span>
                {wallets.length} {t.wallets.activeWalletsBalance}
              </span>
              {wallets.length > 1 && (
                <motion.span
                  style={{ rotate: chevronRotate }}
                  className="inline-flex items-center justify-center"
                  aria-hidden="true"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </motion.span>
              )}
            </button>

            <div className="mt-1 flex items-center gap-1.5">
              {isBalanceHidden ? (
                <span
                  className={`text-[26px] sm:text-[32px] font-extrabold tracking-widest whitespace-nowrap ${
                    isLightTheme ? 'text-neutral-900' : 'text-white'
                  }`}
                >
                  Rp •••••••
                </span>
              ) : (
                <p
                  data-testid="wallets-total-balance"
                  className={`text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] tabular-nums whitespace-nowrap ${
                    isLightTheme ? 'text-neutral-900' : 'text-white'
                  }`}
                >
                  <BalanceText
                    amount={totalBalance}
                    mutedThousandsClassName={isLightTheme ? 'text-neutral-400' : 'text-[#6F7568]'}
                    decimalsClassName={`text-[15px] sm:text-[18px] font-semibold ${
                      isLightTheme ? 'text-neutral-400' : 'text-[#7C8375]'
                    }`}
                  />
                </p>
              )}
              <button
                type="button"
                onClick={onTogglePrivacy}
                aria-label={isBalanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isLightTheme
                    ? 'text-neutral-500 hover:bg-neutral-200/80 hover:text-neutral-900'
                    : 'text-[#9EA496] hover:bg-white/10 hover:text-white'
                }`}
              >
                {isBalanceHidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {creditPortfolio.creditCardCount > 0 && (
              <p
                data-testid="wallets-credit-debt-summary"
                className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
                  creditPortfolio.totalDebt > 0
                    ? isLightTheme
                      ? 'text-amber-700'
                      : 'text-amber-300'
                    : surface.topMutedText
                }`}
              >
                {creditPortfolio.totalDebt > 0
                  ? `${t.wallets.billLabel} CC: ${isBalanceHidden ? 'Rp ••••••' : formatIDR(creditPortfolio.totalDebt)}`
                  : `${creditPortfolio.creditCardCount} ${t.wallets.creditCard} · 0 ${t.wallets.billLabel.toLowerCase()}`}
              </p>
            )}
          </div>
        </div>

        {/* Unified Animated Stacked & Staggered Cascade Wallet Deck */}
        <div className="mt-3 sm:mt-4">
          <div ref={deckStageRef} className="relative mx-auto w-full max-w-[420px]">
            {/* Fixed collapsed-size measurement anchor used by Home->Wallets transition */}
            <div
              ref={deckAnchorRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 pt-[26px]"
            >
              <div className="w-full aspect-[85.6/53.98]" />
            </div>

            <motion.div
              data-testid="wallet-deck"
              data-fanned={isFanned ? 'true' : 'false'}
              onPanStart={handleDeckPanStart}
              onPan={handleDeckPan}
              onPanEnd={handleDeckPanEnd}
              style={{ height: animatedDeckHeight }}
              className={`relative w-full touch-none select-none ${
                hideStackedDeck ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {orderedWallets.map((wallet, idx) => {
                const isFront = idx === orderedWallets.length - 1;
                const depthFromFront = orderedWallets.length - 1 - idx;

                return (
                  <CascadeWalletCard
                    key={wallet.id}
                    wallet={wallet}
                    stackOrderIndex={idx}
                    depthFromFront={depthFromFront}
                    totalWallets={orderedWallets.length}
                    isFront={isFront}
                    isFanned={isFanned}
                    isBalanceHidden={isBalanceHidden}
                    showCardDetails={showCardDetails}
                    language={language}
                    expandProgress={expandProgress}
                    swipeX={swipeX}
                    swipeScale={swipeScale}
                    wasDraggedRef={wasDraggedRef}
                    onTapCard={handleTapCard}
                    onCycle={cycleWallet}
                    onExpand={() => animateExpandTo(true)}
                    onCollapse={() => animateExpandTo(false)}
                    mask={mask}
                  />
                );
              })}
            </motion.div>
          </div>

          <motion.p
            style={{ opacity: hintOpacity }}
            aria-hidden={isFanned}
            className={`mt-2 text-center text-[11px] font-medium ${surface.topMutedText} ${
              isFanned ? 'pointer-events-none select-none' : ''
            }`}
          >
            {t.wallets.swipeHint}
          </motion.p>
        </div>
      </div>

      {/* Right / Bottom Sheet with Quick Actions & Activity */}
      <div className="lg:col-span-7 flex flex-1 flex-col overflow-hidden lg:overflow-visible">
        <motion.div
          data-testid="wallet-activity-sheet"
          aria-hidden={!isDesktop && isFanned}
          style={isDesktop ? undefined : { y: sheetY, opacity: sheetOpacity }}
          className={`flex flex-col flex-1 rounded-t-[30px] lg:rounded-[30px] overflow-hidden ${surface.sheet} ${
            isFanned ? 'pointer-events-none lg:pointer-events-auto' : ''
          }`}
        >
          <div className="flex justify-center pt-3 pb-1 lg:hidden">
            <div
              className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
              aria-hidden="true"
            />
          </div>

          <div className={`grid grid-cols-4 gap-2 px-4 pt-2.5 pb-3 border-b ${surface.divider}`}>
            <button
              type="button"
              onClick={() => onQuickAdd(selectedWallet.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl py-2 transition-colors ${
                surface.isDarkSheet ? 'hover:bg-white/[0.06]' : 'hover:bg-neutral-50'
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                <Plus className="h-5 w-5 stroke-[2.5]" />
              </span>
              <span className={`text-xs font-semibold ${surface.primaryText}`}>
                {t.wallets.record}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickTransfer(selectedWallet.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl py-2 transition-colors ${
                surface.isDarkSheet ? 'hover:bg-white/[0.06]' : 'hover:bg-neutral-50'
              }`}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${surface.iconCircle}`}>
                <ArrowLeftRight className="h-4 w-4" />
              </span>
              <span className={`text-xs font-semibold ${surface.primaryText}`}>
                {t.wallets.transfer}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onEditWallet(selectedWallet, 'design')}
              data-testid="wallets-design-btn"
              className={`flex flex-col items-center gap-1.5 rounded-2xl py-2 transition-colors ${
                surface.isDarkSheet ? 'hover:bg-white/[0.06]' : 'hover:bg-neutral-50'
              }`}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${surface.iconCircle}`}>
                <Palette className="h-4 w-4" />
              </span>
              <span className={`text-xs font-semibold ${surface.primaryText}`}>
                {t.wallets.design}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAnalytics}
              className={`flex flex-col items-center gap-1.5 rounded-2xl py-2 transition-colors ${
                surface.isDarkSheet ? 'hover:bg-white/[0.06]' : 'hover:bg-neutral-50'
              }`}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${surface.iconCircle}`}>
                <BarChart3 className="h-4 w-4" />
              </span>
              <span className={`text-xs font-semibold ${surface.primaryText}`}>
                {t.wallets.analytics}
              </span>
            </button>
          </div>

          {selectedCreditMetrics && (
            <div
              data-testid="wallet-credit-card-panel"
              className={`mx-4 mt-3 rounded-2xl border p-3.5 ${
                surface.isDarkSheet
                  ? 'border-white/[0.08] bg-white/[0.04]'
                  : 'border-neutral-200/80 bg-[#F8F9F6]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                    <CreditCard className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold truncate ${surface.primaryText}`}>
                      {t.wallets.creditCard} · {selectedCreditMetrics.utilizationPct}% limit
                    </p>
                    <p className={`text-[11px] font-medium tabular-nums ${surface.secondaryText}`}>
                      {isBalanceHidden
                        ? 'Sisa limit ••••••'
                        : selectedCreditMetrics.overLimitAmount > 0
                          ? `Melebihi limit ${formatIDR(selectedCreditMetrics.overLimitAmount)}`
                          : `Sisa limit ${formatIDR(selectedCreditMetrics.availableLimit)} dari ${formatIDR(selectedCreditMetrics.creditLimit)}`}
                    </p>
                  </div>
                </div>

                {onPayCreditCard && (
                  <button
                    type="button"
                    data-testid="wallet-pay-credit-btn"
                    onClick={() => onPayCreditCard(selectedWallet)}
                    className="h-8 shrink-0 rounded-full bg-saku-lime px-3 text-[11px] font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover"
                  >
                    {t.wallets.payBill}
                  </button>
                )}
              </div>

              {selectedCreditMetrics.creditLimit > 0 && (
                <div
                  className={`mt-2.5 h-1.5 w-full overflow-hidden rounded-full ${
                    surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-200'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      selectedCreditMetrics.utilizationStatus === 'over'
                        ? 'bg-[#EF4444]'
                        : selectedCreditMetrics.utilizationStatus === 'warning'
                          ? 'bg-[#F59E0B]'
                          : 'bg-saku-lime'
                    }`}
                    style={{ width: `${Math.min(100, selectedCreditMetrics.utilizationPct)}%` }}
                  />
                </div>
              )}

              <div
                className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tabular-nums ${surface.secondaryText}`}
              >
                <span>
                  {t.wallets.statementDayLabel} {selectedCreditMetrics.statementDay} ·{' '}
                  {isBalanceHidden
                    ? '••••••'
                    : `Siklus: ${formatIDR(selectedCreditMetrics.currentCycleSpend)}`}
                </span>
                <span
                  className={
                    selectedCreditMetrics.daysUntilDue <= 5 && selectedCreditMetrics.usedAmount > 0
                      ? 'text-amber-500 font-bold'
                      : ''
                  }
                >
                  {t.wallets.dueDayLabel} {selectedCreditMetrics.dueDay} (
                  {selectedCreditMetrics.daysUntilDue === 0
                    ? 'Hari ini'
                    : `H-${selectedCreditMetrics.daysUntilDue}`}
                  )
                </span>
              </div>
            </div>
          )}

          <TransactionSheet
            embedded
            simpleMode
            hideWalletFilter
            wallets={wallets}
            transactions={walletTransactions}
            isBalanceHidden={isBalanceHidden}
            theme={theme}
            language={language}
            title={`${t.wallets.activityPrefix} ${selectedWallet.name}`}
            onOpenDetail={() => setDetailOpen(true)}
            onSelectTransaction={onSelectTransaction}
          />
        </motion.div>
      </div>

      <WalletDetailModal
        isOpen={detailOpen}
        wallet={selectedWallet}
        wallets={wallets}
        transactions={transactions}
        isBalanceHidden={isBalanceHidden}
        theme={theme}
        onClose={() => setDetailOpen(false)}
        onQuickAdd={(wId) => onQuickAdd(wId)}
        onQuickTransfer={(wId) => onQuickTransfer(wId)}
        onPayCreditCard={onPayCreditCard}
        onEditWallet={(w, tab) => onEditWallet(w, tab ?? 'info')}
        onSelectTransaction={onSelectTransaction}
      />
    </div>
  );
}

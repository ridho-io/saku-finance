import { ChevronLeft, RefreshCw, Wallet as WalletIcon } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type PanInfo,
} from 'motion/react';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppSettings,
  AppThemeMode,
  AssetItem,
  DebtRecord,
  HomeShortcut,
  MonthlySummary,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../../types/finance';
import type { CategoryBudgetProgress } from '../../utils/financeModules';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import type { WidgetId } from '../../utils/widgets';
import {
  computeWalletTransitionCard,
  getIsoCardHeight,
  getStackedCardRestingPose,
  getStackedWallets,
  resolveHomePushAction,
  type RectBox,
} from '../../utils/walletDeck';
import { BalanceHero } from '../dashboard/BalanceHero';
import { HomeShortcuts } from '../dashboard/HomeShortcuts';
import { InsightCarousel } from '../dashboard/InsightCarousel';
import { TransactionSheet } from '../dashboard/TransactionSheet';
import { WalletsView } from '../views/WalletsView';
import {
  peekCardUsesLightIcons,
  WalletCardSurface,
  WalletTransitionBackdrop,
} from '../wallets/WalletCardSurface';

export interface WalletTransitionStageHandle {
  navigateTo: (tab: 'home' | 'wallets') => void;
}

interface WalletTransitionStageProps {
  activeTab: 'home' | 'wallets';
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  animationLevel?: AppSettings['animationLevel'];
  settings?: AppSettings;
  homeHeader?: ReactNode;
  walletsHeader?: ReactNode;
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems?: RecurringItem[];
  categoryBudgetProgress?: CategoryBudgetProgress[];
  savingsGoals?: SavingsGoal[];
  debts?: DebtRecord[];
  assets?: AssetItem[];
  shortcuts: HomeShortcut[];
  summary: MonthlySummary;
  selectedWalletId: string;
  isBalanceHidden: boolean;
  showCardDetails?: boolean;
  onCommitTab: (tab: 'home' | 'wallets') => void;
  onSelectWallet: (id: string) => void;
  onTogglePrivacy: () => void;
  onQuickAdd: (walletId?: string) => void;
  onQuickTransfer: (walletId?: string) => void;
  onOpenAnalytics: () => void;
  onOpenBudgeting?: () => void;
  onOpenSubscriptions?: () => void;
  onOpenTargets?: () => void;
  onOpenDebts?: () => void;
  onSelectTransaction: (tx: Transaction) => void;
  onCreateWallet: () => void;
  onEditWallet: (wallet: Wallet, initialTab?: 'info' | 'design') => void;
  onTriggerShortcut: (shortcut: HomeShortcut) => void;
  onOpenShortcutManager: () => void;
  onOpenEmoneyScan?: () => void;
  onWidgetAction?: (id: WidgetId) => void;
  onOpenWidgetsManager?: () => void;
  onRefreshHome?: () => Promise<void> | void;
  onPayCreditCard?: (creditWallet: Wallet) => void;
}

interface OverlayCardProps {
  wallet: Wallet;
  depthFromFront: number;
  stackOrderIndex: number;
  totalWalletsCount: number;
  isBalanceHidden: boolean;
  showCardDetails?: boolean;
  language: AppSettings['language'];
  progress: MotionValue<number>;
  peekRect: RectBox;
  deckRect: RectBox;
}

function TransitionOverlayCard({
  wallet,
  depthFromFront,
  stackOrderIndex,
  totalWalletsCount,
  isBalanceHidden,
  showCardDetails = true,
  language,
  progress,
  peekRect,
  deckRect,
}: OverlayCardProps) {
  const isExtraDepth = depthFromFront >= 3;

  const x = useTransform(progress, (p) =>
    computeWalletTransitionCard(isExtraDepth ? 2 : depthFromFront, p, peekRect, deckRect).x
  );
  const y = useTransform(progress, (p) => {
    if (isExtraDepth) {
      const clamped = Math.max(0, Math.min(1, p));
      const resting = getStackedCardRestingPose(depthFromFront);
      const targetY = deckRect.y + (resting.y - 26);
      const baseTop = computeWalletTransitionCard(2, clamped, peekRect, deckRect).y;
      const t = Math.max(0, Math.min(1, (clamped - 0.6) / 0.4));
      return baseTop + (targetY - baseTop) * t;
    }
    return computeWalletTransitionCard(depthFromFront, p, peekRect, deckRect).y;
  });
  const width = useTransform(progress, (p) =>
    computeWalletTransitionCard(isExtraDepth ? 2 : depthFromFront, p, peekRect, deckRect).width
  );
  const height = useTransform(progress, (p) =>
    computeWalletTransitionCard(isExtraDepth ? 2 : depthFromFront, p, peekRect, deckRect).height
  );
  const borderRadius = useTransform(progress, (p) =>
    computeWalletTransitionCard(isExtraDepth ? 2 : depthFromFront, p, peekRect, deckRect).borderRadius
  );
  const scale = useTransform(progress, (p) =>
    isExtraDepth
      ? getStackedCardRestingPose(depthFromFront).scale
      : computeWalletTransitionCard(depthFromFront, p, peekRect, deckRect).scale
  );
  const shellOpacity = useTransform(progress, (p) => {
    if (!isExtraDepth) return 1;
    return p >= 1 ? 1 : Math.max(0, Math.min(1, (p - 0.72) / 0.28));
  });
  const miniIconOpacity = useTransform(progress, (p) =>
    isExtraDepth
      ? 0
      : computeWalletTransitionCard(depthFromFront, p, peekRect, deckRect).miniIconOpacity
  );
  const fullContentOpacity = useTransform(progress, (p) =>
    isExtraDepth
      ? 1
      : computeWalletTransitionCard(depthFromFront, p, peekRect, deckRect).fullContentOpacity
  );
  const contentScale = useTransform(width, (w) =>
    Math.max(0.35, w / Math.max(1, deckRect.width))
  );
  const contentInnerHeight = useTransform(
    [height, contentScale],
    ([h, s]: number[]) => h / Math.max(0.35, s)
  );

  const isDarkText = !peekCardUsesLightIcons(wallet);
  const textCls = isDarkText ? 'text-[#14170F]' : 'text-white';
  const rimCls = isDarkText
    ? 'ring-1 ring-inset ring-black/10 shadow-[0_-6px_22px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.55)]'
    : 'ring-1 ring-inset ring-white/20 shadow-[0_-6px_22px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.26)]';
  const mask = () => 'Rp ••••••';

  return (
    <motion.div
      style={{
        x,
        y,
        width,
        height,
        borderRadius,
        scale,
        opacity: shellOpacity,
        zIndex: stackOrderIndex + 1,
        background: wallet.cardGradient,
      }}
      className={`absolute top-0 left-0 origin-top overflow-hidden ${rimCls} ${textCls}`}
    >
      {/* Continuous card artwork & scrim crossfade across 0 -> 1 (zero blank state) */}
      <WalletTransitionBackdrop wallet={wallet} progress={progress} />

      {/* Full card details scaled cleanly into the growing card frame (never pushed out or clipped) */}
      <motion.div
        style={{
          opacity: fullContentOpacity,
          width: deckRect.width,
          height: contentInnerHeight,
          scale: contentScale,
        }}
        className="absolute top-0 left-0 z-10 origin-top-left"
      >
        <WalletCardSurface
          wallet={wallet}
          isBalanceHidden={isBalanceHidden}
          showCardDetails={showCardDetails}
          language={language}
          mask={mask}
          hideBackground
        />
      </motion.div>

      {/* Fading mini-stack icon/badge for the front card at progress ~ 0 */}
      {depthFromFront === 0 && (
        <motion.div
          style={{ opacity: miniIconOpacity }}
          className="absolute inset-0 z-20 flex flex-col items-center justify-between py-3.5 pr-1 lg:pr-0"
        >
          <WalletIcon className="h-4 w-4 stroke-[2.2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]" />
          <span className="text-[15px] font-extrabold tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            {totalWalletsCount}
          </span>
          <ChevronLeft
            className="h-4 w-4 stroke-[2.2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
            aria-hidden="true"
          />
        </motion.div>
      )}
    </motion.div>
  );
}

const DEFAULT_PEEK_RECT: RectBox = { x: 346, y: 18, width: 44, height: 144 };
const DEFAULT_DECK_RECT: RectBox = { x: 20, y: 120, width: 350, height: 221 };

export const WalletTransitionStage = forwardRef<
  WalletTransitionStageHandle,
  WalletTransitionStageProps
>(function WalletTransitionStage(
  {
    activeTab,
    theme = 'dark',
    language = 'Indonesia',
    animationLevel = 'full',
    settings,
    homeHeader,
    walletsHeader,
    wallets,
    transactions,
    recurringItems = [],
    categoryBudgetProgress = [],
    savingsGoals = [],
    debts = [],
    assets = [],
    shortcuts,
    summary,
    selectedWalletId,
    isBalanceHidden,
    showCardDetails = true,
    onCommitTab,
    onSelectWallet,
    onTogglePrivacy,
    onQuickAdd,
    onQuickTransfer,
    onOpenAnalytics,
    onOpenBudgeting,
    onOpenSubscriptions,
    onOpenTargets,
    onOpenDebts,
    onSelectTransaction,
    onCreateWallet,
    onEditWallet,
    onTriggerShortcut,
    onOpenShortcutManager,
    onOpenEmoneyScan,
    onWidgetAction,
    onOpenWidgetsManager,
    onRefreshHome,
    onPayCreditCard,
  },
  ref
) {
  const surface = getThemeSurfaceTokens(theme);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const homeLayerRef = useRef<HTMLDivElement | null>(null);
  const walletsLayerRef = useRef<HTMLDivElement | null>(null);
  const peekAnchorRef = useRef<HTMLDivElement | null>(null);
  const deckAnchorRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<AnimationPlaybackControls | null>(null);

  const progress = useMotionValue(activeTab === 'wallets' ? 1 : 0);
  const [isTransitionActive, setIsTransitionActive] = useState(false);
  const [anchors, setAnchors] = useState<{ peek: RectBox; deck: RectBox }>({
    peek: DEFAULT_PEEK_RECT,
    deck: DEFAULT_DECK_RECT,
  });

  const homeX = useTransform(progress, [0, 1], ['0%', '-24%']);
  const homeOpacity = useTransform(progress, [0, 1], [1, 0.45]);
  const homeScale = useTransform(progress, [0, 1], [1, 0.985]);
  const walletsX = useTransform(progress, [0, 1], ['100%', '0%']);
  const edgeShadowOpacity = useTransform(progress, [0, 0.03, 0.97, 1], [0, 1, 1, 0]);

  const measureAnchors = useCallback(() => {
    const homeEl = homeLayerRef.current;
    const walletsEl = walletsLayerRef.current;
    const peekEl = peekAnchorRef.current;
    const deckEl = deckAnchorRef.current;

    setAnchors((prev) => {
      let nextPeek = prev.peek;
      let nextDeck = prev.deck;

      if (homeEl && peekEl) {
        const hRect = homeEl.getBoundingClientRect();
        const pRect = peekEl.getBoundingClientRect();
        if (pRect.width > 0 && pRect.height > 0) {
          nextPeek = {
            x: pRect.left - hRect.left,
            y: pRect.top - hRect.top,
            width: pRect.width,
            height: pRect.height,
          };
        }
      }

      if (walletsEl && deckEl) {
        const wRect = walletsEl.getBoundingClientRect();
        const dRect = deckEl.getBoundingClientRect();
        if (dRect.width > 0 && dRect.height > 0) {
          nextDeck = {
            x: dRect.left - wRect.left,
            y: dRect.top - wRect.top + 26,
            width: dRect.width,
            height: getIsoCardHeight(dRect.width),
          };
        }
      }

      return { peek: nextPeek, deck: nextDeck };
    });
  }, []);

  useLayoutEffect(() => {
    measureAnchors();
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measureAnchors());
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureAnchors]);

  useEffect(() => {
    return () => {
      animRef.current?.stop();
    };
  }, []);

  const animateToTab = useCallback(
    (targetTab: 'home' | 'wallets', velocityX = 0) => {
      animRef.current?.stop();
      if (typeof window !== 'undefined' && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      measureAnchors();
      setIsTransitionActive(true);
      onCommitTab(targetTab);

      const stageWidth = stageRef.current?.clientWidth || 390;
      const dragRange = Math.max(220, stageWidth * 0.72);
      const targetVal = targetTab === 'wallets' ? 1 : 0;

      if (animationLevel === 'off') {
        progress.set(targetVal);
        setIsTransitionActive(false);
        return;
      }

      const normalizedVelocity = Math.max(-3.6, Math.min(3.6, -velocityX / dragRange));
      const isInteractiveDrag = Math.abs(velocityX) > 20;

      animRef.current = isInteractiveDrag
        ? animate(progress, targetVal, {
            type: 'spring',
            stiffness: animationLevel === 'fast' ? 520 : 340,
            damping: animationLevel === 'fast' ? 38 : 32,
            mass: 0.8,
            restDelta: 0.015,
            restSpeed: 0.15,
            velocity: normalizedVelocity,
            onComplete: () => {
              progress.set(targetVal);
              setIsTransitionActive(false);
            },
          })
        : animate(progress, targetVal, {
            type: 'tween',
            duration: animationLevel === 'fast' ? 0.2 : 0.34,
            ease: [0.22, 1, 0.36, 1],
            onComplete: () => {
              progress.set(targetVal);
              setIsTransitionActive(false);
            },
          });
    },
    [animationLevel, measureAnchors, onCommitTab, progress]
  );

  useImperativeHandle(
    ref,
    () => ({
      navigateTo: (tab) => {
        animateToTab(tab, 0);
      },
    }),
    [animateToTab]
  );

  const handleHomeScrubStart = () => {
    animRef.current?.stop();
    measureAnchors();
    setIsTransitionActive(true);
  };

  const handleHomeScrubMove = (offsetX: number) => {
    const stageWidth = stageRef.current?.clientWidth || 390;
    const dragRange = Math.max(220, stageWidth * 0.72);
    const nextProgress = Math.max(0, Math.min(1, -offsetX / dragRange));
    progress.set(nextProgress);
  };

  const handleHomeScrubEnd = (offsetX: number, velocityX: number) => {
    const isTapDrift = Math.abs(offsetX) < 10;
    if (isTapDrift) {
      animateToTab('wallets', 0);
      return;
    }

    const target = resolveHomePushAction(progress.get(), velocityX, 'home');
    animateToTab(target, velocityX);
  };

  // Left-edge swipe-back on Wallets screen to scrub smoothly back to Home
  const handleEdgeBackStart = () => {
    animRef.current?.stop();
    measureAnchors();
    setIsTransitionActive(true);
  };

  const handleEdgeBackMove = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const stageWidth = stageRef.current?.clientWidth || 390;
    const dragRange = Math.max(220, stageWidth * 0.72);
    const nextProgress = Math.max(0, Math.min(1, 1 - Math.max(0, info.offset.x) / dragRange));
    progress.set(nextProgress);
  };

  const handleEdgeBackEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const target = resolveHomePushAction(progress.get(), info.velocity.x, 'wallets');
    animateToTab(target, info.velocity.x);
  };

  const orderedWallets = useMemo(
    () => getStackedWallets(wallets, selectedWalletId),
    [wallets, selectedWalletId]
  );

  const isHomeInteractive = activeTab === 'home' && !isTransitionActive;
  const isWalletsInteractive = activeTab === 'wallets' && !isTransitionActive;
  const isHomeSettled = activeTab === 'home' && !isTransitionActive;
  const isWalletsSettled = activeTab === 'wallets' && !isTransitionActive;

  const PULL_THRESHOLD = 56;
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshingHome, setIsRefreshingHome] = useState(false);
  const pullGestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lock: 'undecided' | 'pull' | 'ignore';
    crossedThreshold: boolean;
    currentPull: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lock: 'ignore',
    crossedThreshold: false,
    currentPull: 0,
  });

  const handleHomeTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      !onRefreshHome ||
      !isHomeInteractive ||
      isRefreshingHome ||
      e.touches.length !== 1 ||
      (typeof window !== 'undefined' && window.scrollY > 2)
    ) {
      pullGestureRef.current.active = false;
      pullGestureRef.current.lock = 'ignore';
      return;
    }
    const touch = e.touches[0];
    pullGestureRef.current = {
      active: true,
      startX: touch.clientX,
      startY: touch.clientY,
      lock: 'undecided',
      crossedThreshold: false,
      currentPull: 0,
    };
  };

  const handleHomeTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = pullGestureRef.current;
    if (!g.active || isRefreshingHome || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - g.startX;
    const dy = touch.clientY - g.startY;

    if (g.lock === 'undecided') {
      if (Math.hypot(dx, dy) < 10) return;
      if (
        dy > 0 &&
        dy > Math.abs(dx) * 1.4 &&
        (typeof window === 'undefined' || window.scrollY <= 2)
      ) {
        g.lock = 'pull';
      } else {
        g.lock = 'ignore';
        g.active = false;
        return;
      }
    }

    if (g.lock !== 'pull') return;
    if (dy <= 0) {
      g.currentPull = 0;
      setPullDistance(0);
      return;
    }

    const damped = Math.min(84, Math.pow(dy, 0.84) * 1.4);
    g.currentPull = damped;
    setPullDistance(damped);

    if (!g.crossedThreshold && damped >= PULL_THRESHOLD) {
      g.crossedThreshold = true;
      triggerHaptic('tap');
    } else if (g.crossedThreshold && damped < PULL_THRESHOLD) {
      g.crossedThreshold = false;
    }
  };

  const finishPullGesture = () => {
    const g = pullGestureRef.current;
    const shouldRefresh = g.active && g.lock === 'pull' && g.currentPull >= PULL_THRESHOLD;
    g.active = false;
    g.lock = 'ignore';
    g.currentPull = 0;

    if (!shouldRefresh || !onRefreshHome || isRefreshingHome) {
      setPullDistance(0);
      return;
    }

    setIsRefreshingHome(true);
    setPullDistance(48);
    triggerHaptic('tap');

    void Promise.resolve(onRefreshHome())
      .then(() => {
        triggerHaptic('success');
      })
      .finally(() => {
        window.setTimeout(() => {
          setIsRefreshingHome(false);
          setPullDistance(0);
        }, 280);
      });
  };

  const isEn = language === 'English';

  return (
    <div ref={stageRef} className="relative flex flex-1 flex-col overflow-hidden">
      {/* Layer 1: Home Screen */}
      <motion.div
        ref={homeLayerRef}
        aria-hidden={!isHomeInteractive}
        onTouchStart={handleHomeTouchStart}
        onTouchMove={handleHomeTouchMove}
        onTouchEnd={finishPullGesture}
        onTouchCancel={finishPullGesture}
        style={{
          x: homeX,
          opacity: homeOpacity,
          scale: homeScale,
          pointerEvents: isHomeInteractive ? 'auto' : 'none',
        }}
        className={`${
          isWalletsSettled ? 'absolute inset-0 overflow-hidden invisible' : 'relative flex-1'
        } flex flex-col origin-center`}
      >
        {(pullDistance > 4 || isRefreshingHome) && (
          <div
            aria-live="polite"
            data-testid="home-pull-refresh-pill"
            style={{
              transform: `translate3d(-50%, ${Math.round(Math.min(54, pullDistance * 0.65))}px, 0)`,
              opacity: Math.min(1, pullDistance / 36),
            }}
            className={`pointer-events-none fixed left-1/2 top-2 z-40 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold shadow-lg ${
              surface.isLight
                ? 'border-black/10 bg-white text-[#11140C]'
                : 'border-white/15 bg-[#191E12] text-white'
            }`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-saku-lime ${
                isRefreshingHome ? 'animate-spin' : ''
              }`}
              style={
                isRefreshingHome
                  ? undefined
                  : { transform: `rotate(${Math.round(pullDistance * 3)}deg)` }
              }
            />
            <span>
              {isRefreshingHome
                ? isEn
                  ? 'Updating...'
                  : 'Memperbarui...'
                : pullDistance >= PULL_THRESHOLD
                  ? isEn
                    ? 'Release to refresh'
                    : 'Lepas untuk segarkan'
                  : isEn
                    ? 'Pull to refresh'
                    : 'Tarik untuk segarkan'}
            </span>
          </div>
        )}

        {homeHeader}

        <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:px-6 lg:pb-28">
          <div className="lg:col-span-5 flex flex-col">
            <BalanceHero
              totalBalance={summary.totalBalance}
              monthlyDelta={summary.previousMonthDelta}
              isBalanceHidden={isBalanceHidden}
              theme={theme}
              language={language}
              wallets={wallets}
              selectedWalletId={selectedWalletId}
              peekAnchorRef={peekAnchorRef}
              hidePeekStack={isTransitionActive}
              onTogglePrivacy={onTogglePrivacy}
              onQuickAdd={() => onQuickAdd()}
              onQuickTransfer={() => onQuickTransfer()}
              onOpenWallets={() => animateToTab('wallets', 0)}
              onScrubStart={handleHomeScrubStart}
              onScrubMove={handleHomeScrubMove}
              onScrubEnd={handleHomeScrubEnd}
            />

            <HomeShortcuts
              shortcuts={shortcuts}
              theme={theme}
              language={language}
              onTriggerShortcut={onTriggerShortcut}
              onOpenManager={onOpenShortcutManager}
            />

            <InsightCarousel
              summary={summary}
              transactions={transactions}
              wallets={wallets}
              recurringItems={recurringItems}
              categoryBudgetProgress={categoryBudgetProgress}
              savingsGoals={savingsGoals}
              debts={debts}
              isBalanceHidden={isBalanceHidden}
              theme={theme}
              language={language}
              onSelectAnalytics={onOpenAnalytics}
              onSelectBudgeting={onOpenBudgeting}
              onSelectSubscriptions={onOpenSubscriptions}
              onSelectTargets={onOpenTargets}
              onSelectDebts={onOpenDebts}
              onSelectWallets={() => animateToTab('wallets', 0)}
            />
          </div>

          <div className="lg:col-span-7 flex flex-col flex-1">
            <TransactionSheet
              transactions={transactions}
              wallets={wallets}
              isBalanceHidden={isBalanceHidden}
              theme={theme}
              language={language}
              onSelectTransaction={onSelectTransaction}
            />
          </div>
        </div>
      </motion.div>

      {/* Transition-only slide edge shadow aligned with Layer 2 left border (never bleeds at rest) */}
      {isTransitionActive && (
        <motion.div
          aria-hidden="true"
          style={{ x: walletsX, opacity: edgeShadowOpacity }}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <div className="absolute inset-y-0 -left-10 w-10 bg-gradient-to-l from-black/55 to-transparent" />
        </motion.div>
      )}

      {/* Layer 2: Wallets Screen sliding over from right */}
      <motion.div
        ref={walletsLayerRef}
        aria-hidden={!isWalletsInteractive}
        style={{
          x: walletsX,
          pointerEvents: isWalletsInteractive ? 'auto' : 'none',
        }}
        className={`${
          isWalletsSettled ? 'relative flex-1' : 'absolute inset-0 overflow-hidden'
        } ${isHomeSettled ? 'invisible' : ''} z-20 flex flex-col ${
          surface.isLight ? 'bg-[#F4F5F2]' : 'bg-[#0E1109]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72"
          style={{
            background:
              'radial-gradient(ellipse at top, rgba(var(--saku-accent-rgb), 0.16), transparent 70%)',
          }}
        />

        {/* Thin left-edge swipe-right strip to scrub smoothly back to Home */}
        <motion.div
          aria-hidden="true"
          onPanStart={handleEdgeBackStart}
          onPan={handleEdgeBackMove}
          onPanEnd={handleEdgeBackEnd}
          className="absolute inset-y-0 left-0 z-30 w-5 touch-pan-y"
        />

        <div className="relative z-10 flex flex-1 flex-col">
          {walletsHeader}

          <WalletsView
            wallets={wallets}
            transactions={transactions}
            selectedWalletId={selectedWalletId}
            isBalanceHidden={isBalanceHidden}
            showCardDetails={showCardDetails}
            theme={theme}
            language={language}
            deckAnchorRef={deckAnchorRef}
            hideStackedDeck={isTransitionActive}
            isActiveScreen={activeTab === 'wallets'}
            onSelectWallet={onSelectWallet}
            onTogglePrivacy={onTogglePrivacy}
            onQuickAdd={(wId) => onQuickAdd(wId)}
            onQuickTransfer={(wId) => onQuickTransfer(wId)}
            onOpenAnalytics={onOpenAnalytics}
            onSelectTransaction={onSelectTransaction}
            onEditWallet={onEditWallet}
            onPayCreditCard={onPayCreditCard}
          />
        </div>
      </motion.div>

      {/* Layer 3: Continuous Morphing Stacked Wallet Cards Overlay (active only mid-transition) */}
      {isTransitionActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
        >
          {orderedWallets.map((wallet, idx) => {
            const depthFromFront = orderedWallets.length - 1 - idx;
            return (
              <TransitionOverlayCard
                key={wallet.id}
                wallet={wallet}
                depthFromFront={depthFromFront}
                stackOrderIndex={idx}
                totalWalletsCount={wallets.length}
                isBalanceHidden={isBalanceHidden}
                showCardDetails={showCardDetails}
                language={language}
                progress={progress}
                peekRect={anchors.peek}
                deckRect={anchors.deck}
              />
            );
          })}
        </div>
      )}
    </div>
  );
});

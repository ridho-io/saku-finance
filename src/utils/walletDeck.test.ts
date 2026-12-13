import assert from 'node:assert/strict';
import test from 'node:test';
import type { Transaction, Wallet } from '../types/finance';
import {
  applyWalletUpdate,
  computeWalletTransitionCard,
  createWalletRecord,
  cycleDeckWalletId,
  getHeroPeekWallets,
  getStackedCardRestingPose,
  getStackedWallets,
  removeWalletAndSyncTransactions,
  resolveHeroMiniStackAction,
  resolveHomePushAction,
  resolveSwipeDirection,
  resolveVerticalDeckGesture,
} from './walletDeck';

const SAMPLE_WALLETS: Wallet[] = [
  {
    id: 'mandiri',
    name: 'Mandiri Debit Gold',
    shortName: 'Mandiri',
    type: 'bank',
    balance: 6450000,
    accentColor: '#EAB308',
    cardGradient: '',
    textColor: 'dark',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: '🏛️',
  },
  {
    id: 'bca',
    name: 'BCA Tahapan Xpresi',
    shortName: 'BCA',
    type: 'bank',
    balance: 4820000,
    accentColor: '#22C55E',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: '💳',
  },
  {
    id: 'blu',
    name: 'blu by BCA Digital',
    shortName: 'blu',
    type: 'bank',
    balance: 2350000,
    accentColor: '#06B6D4',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: '💎',
  },
];

const SAMPLE_TXS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Kopi',
    amount: 25000,
    type: 'expense',
    categoryId: 'coffee',
    categoryLabel: 'Kopi',
    categoryEmoji: '☕',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-11-29T08:00:00',
    includeInReport: true,
  },
  {
    id: 'tx-2',
    title: 'Transfer blu',
    amount: 100000,
    type: 'transfer',
    categoryId: 'transfer',
    categoryLabel: 'Transfer',
    categoryEmoji: '⇄',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#EAB308',
    toWalletId: 'bca',
    toWalletName: 'BCA',
    dateISO: '2026-11-29T09:00:00',
    includeInReport: false,
  },
];

test('resolveSwipeDirection detects left/right drags and velocity flicks', () => {
  assert.equal(resolveSwipeDirection(-50, 0), 1);
  assert.equal(resolveSwipeDirection(0, -320), 1);
  assert.equal(resolveSwipeDirection(50, 0), -1);
  assert.equal(resolveSwipeDirection(0, 320), -1);
  assert.equal(resolveSwipeDirection(20, -100), 0);
});

test('resolveVerticalDeckGesture detects swipe-down expand and swipe-up collapse', () => {
  assert.equal(resolveVerticalDeckGesture(55, 0), 'expand');
  assert.equal(resolveVerticalDeckGesture(0, 300), 'expand');
  assert.equal(resolveVerticalDeckGesture(-55, 0), 'collapse');
  assert.equal(resolveVerticalDeckGesture(0, -300), 'collapse');
  assert.equal(resolveVerticalDeckGesture(10, -50), 'none');
});

test('resolveHeroMiniStackAction detects pull-left and flick-left on Home mini stack', () => {
  assert.equal(resolveHeroMiniStackAction(-40, 0), 'open');
  assert.equal(resolveHeroMiniStackAction(-10, -260), 'open');
  assert.equal(resolveHeroMiniStackAction(-18, -80), 'none');
  assert.equal(resolveHeroMiniStackAction(25, 100), 'none');
});

test('resolveHomePushAction resolves scrub threshold and flick velocity in both directions', () => {
  assert.equal(resolveHomePushAction(0.3, 0, 'home'), 'wallets');
  assert.equal(resolveHomePushAction(0.1, -300, 'home'), 'wallets');
  assert.equal(resolveHomePushAction(0.12, -50, 'home'), 'home');
  assert.equal(resolveHomePushAction(0.7, 0, 'wallets'), 'home');
  assert.equal(resolveHomePushAction(0.9, 300, 'wallets'), 'home');
  assert.equal(resolveHomePushAction(0.85, 50, 'wallets'), 'wallets');
});

test('computeWalletTransitionCard interpolates front and behind cards seamlessly from peek to deck', () => {
  const peek = { x: 336, y: 120, width: 58, height: 116 };
  const deck = { x: 20, y: 110, width: 350, height: 186 };

  const startFront = computeWalletTransitionCard(0, 0, peek, deck);
  assert.equal(startFront.x, 336);
  assert.equal(startFront.width, 58);
  assert.equal(startFront.height, 116);
  assert.equal(startFront.miniIconOpacity, 1);
  assert.equal(startFront.fullContentOpacity, 0);

  const endFront = computeWalletTransitionCard(0, 1, peek, deck);
  assert.equal(endFront.x, 20);
  assert.equal(endFront.width, 350);
  assert.equal(endFront.height, 186);
  assert.equal(endFront.borderRadius, 20);
  assert.equal(endFront.miniIconOpacity, 0);
  assert.equal(endFront.fullContentOpacity, 1);

  const midBehind = computeWalletTransitionCard(1, 0.5, peek, deck);
  assert.ok(midBehind.x < 178 && midBehind.x > 165);
  assert.ok(midBehind.scale < 1 && midBehind.scale > 0.968);
});

test('cycleDeckWalletId wraps around smoothly in both directions', () => {
  assert.equal(cycleDeckWalletId(SAMPLE_WALLETS, 'mandiri', 1), 'bca');
  assert.equal(cycleDeckWalletId(SAMPLE_WALLETS, 'blu', 1), 'mandiri');
  assert.equal(cycleDeckWalletId(SAMPLE_WALLETS, 'mandiri', -1), 'blu');
  assert.equal(cycleDeckWalletId(SAMPLE_WALLETS, 'bca', -1), 'mandiri');
});

test('getStackedWallets places selected wallet in front and next wallet directly behind it', () => {
  const ordered = getStackedWallets(SAMPLE_WALLETS, 'mandiri');
  assert.deepEqual(
    ordered.map((w) => w.id),
    ['blu', 'bca', 'mandiri']
  );

  const afterSwipeLeft = getStackedWallets(SAMPLE_WALLETS, 'bca');
  assert.deepEqual(
    afterSwipeLeft.map((w) => w.id),
    ['mandiri', 'blu', 'bca']
  );
});

test('getHeroPeekWallets and getStackedCardRestingPose align Home preview with stacked deck', () => {
  const peek = getHeroPeekWallets(SAMPLE_WALLETS, 'bca', 2);
  assert.deepEqual(
    peek.map((w) => w.id),
    ['blu', 'bca']
  );

  assert.deepEqual(getStackedCardRestingPose(0), { y: 26, scale: 1 });
  assert.deepEqual(getStackedCardRestingPose(1), { y: 19, scale: 0.968 });
  assert.deepEqual(getStackedCardRestingPose(2), { y: 12, scale: 0.936 });
});

test('wallet CRUD helpers create, update (syncing transactions), and delete cleanly', () => {
  const created = createWalletRecord(
    {
      name: 'Dompet Tunai Harian',
      shortName: 'Tunai',
      type: 'cash',
      balance: 350000,
      themeId: 'obsidian',
      cardNumberLast4: '9912',
    },
    'wallet-tunai'
  );
  assert.equal(created.id, 'wallet-tunai');
  assert.equal(created.shortName, 'Tunai');
  assert.equal(created.cardNumberLast4, '9912');

  const updated = applyWalletUpdate(SAMPLE_WALLETS, SAMPLE_TXS, 'bca', {
    name: 'BCA Prioritas',
    shortName: 'BCA Prio',
    type: 'card',
    balance: 9000000,
    themeId: 'sunset',
    cardNumberLast4: '1234',
  });
  assert.equal(updated.wallets[1].name, 'BCA Prioritas');
  assert.equal(updated.wallets[1].balance, 9000000);
  assert.equal(updated.transactions[0].walletName, 'BCA Prio');
  assert.equal(updated.transactions[1].toWalletName, 'BCA Prio');

  const removed = removeWalletAndSyncTransactions(
    updated.wallets,
    updated.transactions,
    'bca',
    'bca'
  );
  assert.equal(removed.wallets.length, 2);
  assert.equal(removed.transactions.length, 0);
  assert.equal(removed.nextSelectedWalletId, 'mandiri');

  const guarded = removeWalletAndSyncTransactions(
    [SAMPLE_WALLETS[0]],
    SAMPLE_TXS,
    'mandiri',
    'mandiri'
  );
  assert.equal(guarded.wallets.length, 1);
});

import {
  computeCascadeCardPose,
  getIsoCardHeight,
  ISO_CARD_ASPECT_RATIO,
  resolvePhotoOverlayMode,
  resolveWalletGradient,
  WALLET_CARD_DESIGNS,
} from './walletDeck';

test('computeCascadeCardPose reproduces collapsed, staggered mid-swipe, and expanded stack geometry', () => {
  // Collapsed (p = 0) matches resting stack exactly and hides header strips
  const c0 = computeCascadeCardPose(0, 4, 0, 48);
  const c1 = computeCascadeCardPose(1, 4, 0, 48);
  const c2 = computeCascadeCardPose(2, 4, 0, 48);
  const c3 = computeCascadeCardPose(3, 4, 0, 48);
  assert.equal(c0.y, 26);
  assert.equal(c1.y, 19);
  assert.equal(c2.y, 12);
  assert.equal(c3.opacity, 0);
  assert.equal(c1.headerStripOpacity, 0);

  // Mid-swipe step 1 (p = 0.28): card behind active (depth 1) opens strip while deeper cards wait tucked
  const s1_0 = computeCascadeCardPose(0, 4, 0.28, 48);
  const s1_1 = computeCascadeCardPose(1, 4, 0.28, 48);
  const s1_2 = computeCascadeCardPose(2, 4, 0.28, 48);
  assert.ok(s1_0.y - s1_1.y > 25); // depth 1 strip opens wide
  assert.ok(s1_1.y - s1_2.y < 14); // depth 2 still mostly tucked behind depth 1
  assert.ok(s1_1.headerStripOpacity > 0.5);
  assert.equal(s1_0.headerStripOpacity, 0);

  // Mid-swipe step 2 (p = 0.62): depth 2 fans out above depth 1, depth 3 starts appearing
  const s2_1 = computeCascadeCardPose(1, 4, 0.62, 48);
  const s2_2 = computeCascadeCardPose(2, 4, 0.62, 48);
  const s2_3 = computeCascadeCardPose(3, 4, 0.62, 48);
  assert.ok(s2_1.y - s2_2.y > 36);
  assert.ok(s2_3.opacity > 0.2);

  // Fully expanded (p = 1): all 4 cards evenly spaced by 48px, deepest at top (0), active at bottom (144)
  const e3 = computeCascadeCardPose(3, 4, 1, 48);
  const e2 = computeCascadeCardPose(2, 4, 1, 48);
  const e1 = computeCascadeCardPose(1, 4, 1, 48);
  const e0 = computeCascadeCardPose(0, 4, 1, 48);
  assert.equal(e3.y, 0);
  assert.equal(e2.y, 48);
  assert.equal(e1.y, 96);
  assert.equal(e0.y, 144);
  assert.equal(e3.scale, 1);
  assert.equal(e3.opacity, 1);
  assert.equal(e3.headerStripOpacity, 1);
  assert.equal(e0.headerStripOpacity, 0);
});

test('ISO CR-80 card ratio matches physical bank card dimensions (85.60 x 53.98mm)', () => {
  assert.ok(Math.abs(ISO_CARD_ASPECT_RATIO - 1.5858) < 0.001);
  assert.equal(getIsoCardHeight(350), 221);
  assert.equal(getIsoCardHeight(320), 202);
});

test('card design presets include default, Indonesian banks, digital banks, e-wallets, and custom (Bebas)', () => {
  const ids = WALLET_CARD_DESIGNS.map((d) => d.id);
  assert.deepEqual(ids, [
    'default',
    'mandiri',
    'bca',
    'blu',
    'bri',
    'bni',
    'bsi',
    'cimb',
    'jago',
    'seabank',
    'jenius',
    'krom',
    'aladin',
    'superbank',
    'neobank',
    'allobank',
    'hibank',
    'bankraya',
    'gopay',
    'ovo',
    'dana',
    'shopeepay',
    'linkaja',
    'astrapay',
    'isaku',
    'custom',
  ]);

  const customGrad = resolveWalletGradient({
    themeGradient: 'linear-gradient(135deg, #000, #111)',
    cardDesign: 'custom',
    cardCustom: { colorStart: '#123456', colorEnd: '#654321' },
  });
  assert.equal(customGrad, 'linear-gradient(135deg, #123456 0%, #654321 100%)');

  const defaultGoldGrad = resolveWalletGradient({
    themeGradient: 'linear-gradient(135deg, #F3DF8E 0%, #D9AC3E 52%, #8F681E 100%)',
    cardDesign: 'default',
    cardCustom: { cardTemplateId: 'default-saku' },
  });
  assert.equal(
    defaultGoldGrad,
    'linear-gradient(135deg, #F3DF8E 0%, #D9AC3E 52%, #8F681E 100%)'
  );

  const updated = applyWalletUpdate(SAMPLE_WALLETS, SAMPLE_TXS, 'bca', {
    name: 'BRI BritAma',
    shortName: 'BRI',
    type: 'bank',
    balance: 5000000,
    themeId: 'cobalt',
    cardNumberLast4: '5511',
    cardDesign: 'bri',
    cardCustom: { showChip: true, showContactless: true, networkBadge: 'GPN' },
  });
  assert.equal(updated.wallets[1].cardDesign, 'bri');
  assert.equal(updated.wallets[1].cardCustom?.networkBadge, 'GPN');
  assert.equal(updated.wallets[1].textColor, 'light');
});

test('resolvePhotoOverlayMode defaults to balance-only when custom photo is attached', () => {
  assert.equal(resolvePhotoOverlayMode(undefined), 'full');
  assert.equal(resolvePhotoOverlayMode({ customImage: 'data:image/png;base64,abc' }), 'balance-only');
  assert.equal(
    resolvePhotoOverlayMode({ customImage: 'data:image/png;base64,abc', photoOverlayMode: 'photo-only' }),
    'photo-only'
  );
  assert.equal(
    resolvePhotoOverlayMode({ customImage: 'data:image/png;base64,abc', photoOverlayMode: 'full' }),
    'full'
  );
});

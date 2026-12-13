import type {
  Transaction,
  Wallet,
  WalletCardBadge,
  WalletCardCustomization,
  WalletCardDesignId,
  WalletCardPattern,
  WalletPhotoOverlayMode,
  WalletType,
} from '../types/finance';
import { getCardTemplateById } from './cardTemplates';
import { clampBillingDay } from './creditCard';

/** ISO/IEC 7810 ID-1 (CR-80) physical bank card dimensions: 85.60mm x 53.98mm */
export const ISO_CARD_WIDTH_MM = 85.6;
export const ISO_CARD_HEIGHT_MM = 53.98;
export const ISO_CARD_ASPECT_RATIO = ISO_CARD_WIDTH_MM / ISO_CARD_HEIGHT_MM;

export function getIsoCardHeight(widthPx: number): number {
  if (!Number.isFinite(widthPx) || widthPx <= 0) return 221;
  return Math.round(widthPx * (ISO_CARD_HEIGHT_MM / ISO_CARD_WIDTH_MM));
}

export interface WalletCardDesignPreset {
  id: WalletCardDesignId;
  category: 'general' | 'bank' | 'digital_bank' | 'ewallet';
  label: string;
  brandTitle: string;
  subtitle: string;
  cardGradient: string;
  textColor: 'light' | 'dark';
  accentColor: string;
  defaultPattern: WalletCardPattern;
  defaultBadge: WalletCardBadge;
  showChip: boolean;
  showContactless: boolean;
}

export const WALLET_CARD_DESIGNS: WalletCardDesignPreset[] = [
  {
    id: 'default',
    category: 'general',
    label: 'Default',
    brandTitle: 'Saku',
    subtitle: 'Polos standar',
    cardGradient: 'linear-gradient(135deg, #22C55E 0%, #16A34A 65%, #14532D 100%)',
    textColor: 'dark',
    accentColor: '#22C55E',
    defaultPattern: 'none',
    defaultBadge: 'none',
    showChip: false,
    showContactless: false,
  },
  {
    id: 'mandiri',
    category: 'bank',
    label: 'Mandiri',
    brandTitle: 'mandiri',
    subtitle: 'Debit Gold / Livin',
    cardGradient: 'linear-gradient(135deg, #F5E293 0%, #D9AC3E 52%, #8F681E 100%)',
    textColor: 'dark',
    accentColor: '#EAB308',
    defaultPattern: 'waves',
    defaultBadge: 'GPN',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'bca',
    category: 'bank',
    label: 'BCA',
    brandTitle: 'BCA',
    subtitle: 'Tahapan / Xpresi',
    cardGradient: 'linear-gradient(135deg, #1E5CE6 0%, #0E3496 66%, #071E5E 100%)',
    textColor: 'light',
    accentColor: '#2563EB',
    defaultPattern: 'waves',
    defaultBadge: 'Mastercard',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'blu',
    category: 'digital_bank',
    label: 'blu',
    brandTitle: 'blu',
    subtitle: 'blu by BCA Digital',
    cardGradient: 'linear-gradient(135deg, #00C2E0 0%, #008DB3 58%, #074F6E 100%)',
    textColor: 'light',
    accentColor: '#06B6D4',
    defaultPattern: 'mesh',
    defaultBadge: 'Mastercard',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'bri',
    category: 'bank',
    label: 'BRI',
    brandTitle: 'BRI',
    subtitle: 'BRImo BritAma',
    cardGradient: 'linear-gradient(135deg, #0066B3 0%, #004380 58%, #00274D 100%)',
    textColor: 'light',
    accentColor: '#0284C7',
    defaultPattern: 'waves',
    defaultBadge: 'GPN',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'bni',
    category: 'bank',
    label: 'BNI',
    brandTitle: 'BNI',
    subtitle: 'Taplus / Wondr',
    cardGradient: 'linear-gradient(135deg, #007582 0%, #00505A 60%, #003138 100%)',
    textColor: 'light',
    accentColor: '#0D9488',
    defaultPattern: 'stripes',
    defaultBadge: 'GPN',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'bsi',
    category: 'bank',
    label: 'BSI',
    brandTitle: 'BSI',
    subtitle: 'Bank Syariah Indonesia',
    cardGradient: 'linear-gradient(135deg, #00A39D 0%, #007A78 58%, #004B4B 100%)',
    textColor: 'light',
    accentColor: '#14B8A6',
    defaultPattern: 'waves',
    defaultBadge: 'GPN',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'cimb',
    category: 'bank',
    label: 'CIMB',
    brandTitle: 'CIMB Niaga',
    subtitle: 'OCTO Savers',
    cardGradient: 'linear-gradient(135deg, #DC2626 0%, #991B1B 60%, #450A0A 100%)',
    textColor: 'light',
    accentColor: '#EF4444',
    defaultPattern: 'stripes',
    defaultBadge: 'Mastercard',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'jago',
    category: 'digital_bank',
    label: 'Jago',
    brandTitle: 'jago',
    subtitle: 'Bank Jago',
    cardGradient: 'linear-gradient(135deg, #FFD600 0%, #FFC300 58%, #EAA900 100%)',
    textColor: 'dark',
    accentColor: '#FACC15',
    defaultPattern: 'mesh',
    defaultBadge: 'VISA',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'seabank',
    category: 'digital_bank',
    label: 'SeaBank',
    brandTitle: 'SeaBank',
    subtitle: 'Bank Digital SeaBank',
    cardGradient: 'linear-gradient(135deg, #FF7700 0%, #FF5B00 56%, #D64100 100%)',
    textColor: 'light',
    accentColor: '#FF6600',
    defaultPattern: 'mesh',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'jenius',
    category: 'bank',
    label: 'Jenius',
    brandTitle: 'Jenius',
    subtitle: 'm-Card / x-Card',
    cardGradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 55%, #1E3A8A 100%)',
    textColor: 'light',
    accentColor: '#0EA5E9',
    defaultPattern: 'dots',
    defaultBadge: 'VISA',
    showChip: true,
    showContactless: true,
  },
  {
    id: 'krom',
    category: 'digital_bank',
    label: 'Krom Bank',
    brandTitle: 'Krom',
    subtitle: 'Krom Bank Digital',
    cardGradient: 'linear-gradient(135deg, #163C32 0%, #0D2821 56%, #061511 100%)',
    textColor: 'light',
    accentColor: '#D2FC2B',
    defaultPattern: 'mesh',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'aladin',
    category: 'digital_bank',
    label: 'Aladin',
    brandTitle: 'Aladin',
    subtitle: 'Bank Aladin Syariah',
    cardGradient: 'linear-gradient(135deg, #FFFFFF 0%, #F4F7FF 68%, #E6EEFF 100%)',
    textColor: 'dark',
    accentColor: '#163CE0',
    defaultPattern: 'waves',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'superbank',
    category: 'digital_bank',
    label: 'Superbank',
    brandTitle: 'superbank',
    subtitle: 'Superbank Digital',
    cardGradient: 'linear-gradient(135deg, #E8FF1A 0%, #D4F000 58%, #B2CF00 100%)',
    textColor: 'dark',
    accentColor: '#D4F000',
    defaultPattern: 'stripes',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'neobank',
    category: 'digital_bank',
    label: 'Neo Bank',
    brandTitle: 'neobank',
    subtitle: 'Bank Neo Commerce',
    cardGradient: 'linear-gradient(135deg, #FFE033 0%, #FFB800 58%, #E58E00 100%)',
    textColor: 'dark',
    accentColor: '#FFB800',
    defaultPattern: 'dots',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'allobank',
    category: 'digital_bank',
    label: 'Allo Bank',
    brandTitle: 'allo bank',
    subtitle: 'Allo Bank Digital',
    cardGradient: 'linear-gradient(135deg, #FF3B6B 0%, #C81E6A 58%, #5B104E 100%)',
    textColor: 'light',
    accentColor: '#FF3B6B',
    defaultPattern: 'waves',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'hibank',
    category: 'digital_bank',
    label: 'hibank',
    brandTitle: 'hibank',
    subtitle: 'hibank Digital',
    cardGradient: 'linear-gradient(135deg, #008A64 0%, #005C42 60%, #003425 100%)',
    textColor: 'light',
    accentColor: '#10B981',
    defaultPattern: 'waves',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'bankraya',
    category: 'digital_bank',
    label: 'Bank Raya',
    brandTitle: 'RAYA',
    subtitle: 'Bank Raya Indonesia',
    cardGradient: 'linear-gradient(135deg, #0066CC 0%, #004799 58%, #00295C 100%)',
    textColor: 'light',
    accentColor: '#38BDF8',
    defaultPattern: 'stripes',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'gopay',
    category: 'ewallet',
    label: 'GoPay',
    brandTitle: 'GoPay',
    subtitle: 'E-WALLET',
    cardGradient: 'linear-gradient(135deg, #00AED6 0%, #0085B2 58%, #004E6B 100%)',
    textColor: 'light',
    accentColor: '#00AED6',
    defaultPattern: 'dots',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'ovo',
    category: 'ewallet',
    label: 'OVO',
    brandTitle: 'OVO',
    subtitle: 'OVO Cash',
    cardGradient: 'linear-gradient(135deg, #6232C8 0%, #4C249C 58%, #2E1065 100%)',
    textColor: 'light',
    accentColor: '#7C3AED',
    defaultPattern: 'mesh',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'dana',
    category: 'ewallet',
    label: 'DANA',
    brandTitle: 'DANA',
    subtitle: 'Dompet Digital DANA',
    cardGradient: 'linear-gradient(135deg, #27A5F7 0%, #108EE9 56%, #075985 100%)',
    textColor: 'light',
    accentColor: '#108EE9',
    defaultPattern: 'waves',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'shopeepay',
    category: 'ewallet',
    label: 'ShopeePay',
    brandTitle: 'ShopeePay',
    subtitle: 'Dompet ShopeePay',
    cardGradient: 'linear-gradient(135deg, #FB6A3D 0%, #EE4D2D 58%, #B2220B 100%)',
    textColor: 'light',
    accentColor: '#EE4D2D',
    defaultPattern: 'stripes',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'linkaja',
    category: 'ewallet',
    label: 'LinkAja',
    brandTitle: 'LinkAja',
    subtitle: 'Dompet LinkAja',
    cardGradient: 'linear-gradient(135deg, #EE272E 0%, #CE141C 58%, #8F0A10 100%)',
    textColor: 'light',
    accentColor: '#E11D48',
    defaultPattern: 'dots',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'astrapay',
    category: 'ewallet',
    label: 'AstraPay',
    brandTitle: 'AstraPay',
    subtitle: 'Dompet AstraPay',
    cardGradient: 'linear-gradient(135deg, #0074D9 0%, #004E9E 60%, #002F63 100%)',
    textColor: 'light',
    accentColor: '#0284C7',
    defaultPattern: 'waves',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'isaku',
    category: 'ewallet',
    label: 'i.saku',
    brandTitle: 'i.saku',
    subtitle: 'Dompet i.saku',
    cardGradient: 'linear-gradient(135deg, #0082CA 0%, #00589C 60%, #003463 100%)',
    textColor: 'light',
    accentColor: '#0EA5E9',
    defaultPattern: 'dots',
    defaultBadge: 'QRIS',
    showChip: false,
    showContactless: true,
  },
  {
    id: 'custom',
    category: 'general',
    label: 'Bebas',
    brandTitle: 'KUSTOM',
    subtitle: 'Desain sendiri',
    cardGradient: 'linear-gradient(135deg, #272B20 0%, #14170F 65%, #090B07 100%)',
    textColor: 'light',
    accentColor: '#D2FC2B',
    defaultPattern: 'mesh',
    defaultBadge: 'VISA',
    showChip: true,
    showContactless: true,
  },
];

export function getWalletCardDesignPreset(designId?: WalletCardDesignId): WalletCardDesignPreset {
  return WALLET_CARD_DESIGNS.find((d) => d.id === designId) ?? WALLET_CARD_DESIGNS[0];
}

export function resolvePhotoOverlayMode(
  cardCustom?: WalletCardCustomization
): WalletPhotoOverlayMode {
  if (!cardCustom?.customImage) return 'full';
  return cardCustom.photoOverlayMode ?? 'balance-only';
}

export function resolveWalletGradient(input: {
  themeGradient: string;
  cardDesign?: WalletCardDesignId;
  cardCustom?: WalletCardCustomization;
}): string {
  const design = input.cardDesign ?? 'default';
  if (design === 'custom' && input.cardCustom?.cardTemplateId && input.cardCustom.cardTemplateId !== 'custom-bebas') {
    const tpl = getCardTemplateById(input.cardCustom.cardTemplateId);
    if (tpl) return tpl.cardGradient;
  }
  if (design === 'custom') {
    const start = input.cardCustom?.colorStart || '#1F2937';
    const end = input.cardCustom?.colorEnd || '#0F172A';
    return `linear-gradient(135deg, ${start} 0%, ${end} 100%)`;
  }
  if (
    input.cardCustom?.cardTemplateId &&
    input.cardCustom.cardTemplateId !== 'default-saku' &&
    input.cardCustom.cardTemplateId !== 'custom-bebas'
  ) {
    const tpl = getCardTemplateById(input.cardCustom.cardTemplateId);
    if (tpl && tpl.baseDesign === design) return tpl.cardGradient;
  }
  if (design !== 'default') {
    return getWalletCardDesignPreset(design).cardGradient;
  }
  return input.themeGradient;
}

export interface WalletThemePreset {
  id: string;
  label: string;
  accentColor: string;
  cardGradient: string;
  textColor: 'light' | 'dark';
  defaultEmoji: string;
}

export const WALLET_THEMES: WalletThemePreset[] = [
  {
    id: 'gold',
    label: 'Emas',
    accentColor: '#EAB308',
    cardGradient: 'linear-gradient(135deg, #F3DF8E 0%, #D9AC3E 52%, #8F681E 100%)',
    textColor: 'dark',
    defaultEmoji: 'bank',
  },
  {
    id: 'cobalt',
    label: 'Biru',
    accentColor: '#22C55E',
    cardGradient: 'linear-gradient(135deg, #1E5CE6 0%, #0E3496 68%, #071E5E 100%)',
    textColor: 'light',
    defaultEmoji: 'card',
  },
  {
    id: 'cyan',
    label: 'Sian',
    accentColor: '#06B6D4',
    cardGradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 60%, #0369A1 100%)',
    textColor: 'light',
    defaultEmoji: 'gem',
  },
  {
    id: 'sunset',
    label: 'Oranye',
    accentColor: '#F97316',
    cardGradient: 'linear-gradient(135deg, #FB923C 0%, #EA580C 60%, #9A3412 100%)',
    textColor: 'light',
    defaultEmoji: 'waves',
  },
  {
    id: 'emerald',
    label: 'Zamrud',
    accentColor: '#10B981',
    cardGradient: 'linear-gradient(135deg, #34D399 0%, #059669 65%, #065F46 100%)',
    textColor: 'light',
    defaultEmoji: 'phone',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    accentColor: '#D2FC2B',
    cardGradient: 'linear-gradient(135deg, #2B3222 0%, #171B12 58%, #0C0E09 100%)',
    textColor: 'light',
    defaultEmoji: 'cash',
  },
];

export interface WalletFormInput {
  name: string;
  shortName: string;
  type: WalletType;
  balance: number;
  themeId: string;
  cardNumberLast4?: string;
  emoji?: string;
  cardDesign?: WalletCardDesignId;
  cardCustom?: WalletCardCustomization;
  textColorOverride?: 'light' | 'dark';
  creditLimit?: number;
  statementDay?: number;
  dueDay?: number;
}

/**
 * Resolves swipe direction from horizontal drag offset and velocity.
 * Swiping left (negative X) advances to the next wallet (+1).
 * Swiping right (positive X) returns to the previous wallet (-1).
 */
export function resolveSwipeDirection(offsetX: number, velocityX: number): -1 | 0 | 1 {
  if (offsetX < -32 || velocityX < -210) {
    return 1;
  }
  if (offsetX > 32 || velocityX > 210) {
    return -1;
  }
  return 0;
}

/**
 * Resolves vertical drag/swipe on the wallet deck.
 * Dragging downward expands all wallets ('expand'); dragging upward collapses ('collapse').
 */
export function resolveVerticalDeckGesture(
  offsetY: number,
  velocityY: number
): 'expand' | 'collapse' | 'none' {
  if (offsetY > 36 || velocityY > 240) {
    return 'expand';
  }
  if (offsetY < -36 || velocityY < -240) {
    return 'collapse';
  }
  return 'none';
}

/**
 * Cycles through wallet IDs in ring order (+1 next, -1 previous).
 */
export function cycleDeckWalletId(
  wallets: Wallet[],
  currentWalletId: string,
  direction: -1 | 1
): string {
  if (wallets.length === 0) return '';
  if (wallets.length === 1) return wallets[0].id;

  const currentIdx = wallets.findIndex((w) => w.id === currentWalletId);
  const safeIdx = currentIdx === -1 ? 0 : currentIdx;
  const nextIdx = (safeIdx + direction + wallets.length) % wallets.length;
  return wallets[nextIdx].id;
}

/**
 * Resolves horizontal pull-left gesture on the Home screen peeking wallet stack.
 * Pulling left past threshold or flicking left opens the Wallets view.
 */
export function resolveHeroMiniStackAction(offsetX: number, velocityX: number): 'open' | 'none' {
  if (offsetX < -34 || velocityX < -220) {
    return 'open';
  }
  return 'none';
}

/**
 * Orders wallets back-to-front so the active wallet is at the last index (front)
 * and the next wallet in sequence sits immediately behind it.
 */
export function getStackedWallets(wallets: Wallet[], selectedWalletId: string): Wallet[] {
  if (wallets.length <= 1) return wallets;

  const activeIdx = wallets.findIndex((w) => w.id === selectedWalletId);
  const safeIdx = activeIdx === -1 ? 0 : activeIdx;

  const backToFront: Wallet[] = [];
  for (let step = wallets.length - 1; step >= 1; step--) {
    const idx = (safeIdx + step) % wallets.length;
    backToFront.push(wallets[idx]);
  }
  backToFront.push(wallets[safeIdx]);
  return backToFront;
}

/**
 * Returns up to `maxCards` wallets (back-to-front) for the Home screen peeking stack,
 * matching the top cards of the Wallets deck for seamless shared-element transitions.
 */
export function getHeroPeekWallets(
  wallets: Wallet[],
  selectedWalletId: string,
  maxCards = 3
): Wallet[] {
  if (wallets.length === 0 || maxCards <= 0) return [];
  return getStackedWallets(wallets, selectedWalletId).slice(-maxCards);
}

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TransitionCardGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: number;
  scale: number;
  miniIconOpacity: number;
  fullContentOpacity: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/**
 * Resolves whether an interactive push transition between Home (0) and Wallets (1)
 * should commit to Wallets or snap back to Home based on progress and swipe velocity.
 */
export function resolveHomePushAction(
  progress: number,
  velocityX: number,
  currentTab: 'home' | 'wallets'
): 'home' | 'wallets' {
  if (currentTab === 'home') {
    if (progress > 0.22 || velocityX < -260) {
      return 'wallets';
    }
    return 'home';
  }
  if (progress < 0.78 || velocityX > 260) {
    return 'home';
  }
  return 'wallets';
}

/**
 * Computes exact interpolated card frame (position, size, radius, scale, opacities)
 * for morphing stacked wallet cards between Home's peeking mini stack (progress = 0)
 * and WalletsView's full stacked deck (progress = 1).
 */
export function computeWalletTransitionCard(
  depthFromFront: number,
  progress: number,
  peekFrontRect: RectBox,
  deckFrontRect: RectBox
): TransitionCardGeometry {
  const p = clamp01(progress);
  const safeDepth = Math.max(0, depthFromFront);

  const frontX = lerp(peekFrontRect.x, deckFrontRect.x, p);
  const frontY = lerp(peekFrontRect.y, deckFrontRect.y, p);
  const frontW = lerp(peekFrontRect.width, deckFrontRect.width, p);
  const frontH = lerp(peekFrontRect.height, deckFrontRect.height, p);

  const peekOffsetX = -safeDepth * 9;
  const peekOffsetY = safeDepth * 4;
  const peekWDelta = -safeDepth * 2;
  const peekHDelta = -safeDepth * 8;

  const deckPose = getStackedCardRestingPose(safeDepth);
  const deckOffsetY = deckPose.y - 26;

  return {
    x: frontX + lerp(peekOffsetX, 0, p),
    y: frontY + lerp(peekOffsetY, deckOffsetY, p),
    width: frontW + lerp(peekWDelta, 0, p),
    height: frontH + lerp(peekHDelta, 0, p),
    borderRadius: lerp(16, 20, p),
    scale: lerp(1, deckPose.scale, p),
    miniIconOpacity: safeDepth === 0 ? clamp01(1 - p * 4) : 0,
    fullContentOpacity: p >= 1 ? 1 : clamp01((p - 0.25) / 0.43),
  };
}

/**
 * Computes resting Y offset and scale for each card depth in the stacked wallet deck.
 * depthFromFront = 0 is the active front card.
 */
export function getStackedCardRestingPose(depthFromFront: number): {
  y: number;
  scale: number;
} {
  const safeDepth = Math.max(0, depthFromFront);
  return {
    y: Math.max(0, 26 - safeDepth * 7),
    scale: Number(Math.max(0.84, 1 - safeDepth * 0.032).toFixed(3)),
  };
}

export interface CascadeCardPose {
  y: number;
  scale: number;
  opacity: number;
  headerStripOpacity: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function getCascadeGapOpen(gapDepth: number, totalWallets: number, progress: number): number {
  const p = clamp01(progress);
  if (totalWallets <= 1 || gapDepth < 1 || gapDepth >= totalWallets) return 0;
  if (totalWallets === 2) {
    return smoothstep(0, 1, p);
  }
  const span = 0.54;
  const step = (1 - span) / (totalWallets - 2);
  const start = (gapDepth - 1) * step;
  const end = start + span;
  return smoothstep(start, end, p);
}

/**
 * Computes staggered sequential vertical cascade pose for each card in the deck.
 * As expandProgress goes 0 -> 1:
 *  - depth 1 (directly behind active card) fans upward/exposes its compact strip FIRST,
 *    pushing depth 0 downward, while deeper cards wait tucked behind.
 *  - depth 2 opens next, depth 3 next, until all cards form an evenly spaced vertical stack
 *    with the active front card (depth 0) unobstructed at the bottom.
 */
export function computeCascadeCardPose(
  depthFromFront: number,
  totalWallets: number,
  expandProgress: number,
  stripHeight = 48
): CascadeCardPose {
  const safeTotal = Math.max(1, totalWallets);
  const safeDepth = Math.max(0, Math.min(safeTotal - 1, depthFromFront));

  if (safeTotal === 1) {
    return {
      y: 26,
      scale: 1,
      opacity: 1,
      headerStripOpacity: 0,
    };
  }

  const p = clamp01(expandProgress);
  const deepestPose = getStackedCardRestingPose(safeTotal - 1);
  const topAnchorY = lerp(deepestPose.y, 0, smoothstep(0, 1, p));

  let y = topAnchorY;
  for (let k = safeTotal - 1; k > safeDepth; k--) {
    const collapsedUpperY = getStackedCardRestingPose(k).y;
    const collapsedLowerY = getStackedCardRestingPose(k - 1).y;
    const collapsedGap = Math.max(0, collapsedLowerY - collapsedUpperY);
    const gapOpen = getCascadeGapOpen(k, safeTotal, p);
    y += lerp(collapsedGap, stripHeight, gapOpen);
  }

  const resting = getStackedCardRestingPose(safeDepth);
  const ownGapOpen = safeDepth === 0 ? 1 : getCascadeGapOpen(safeDepth, safeTotal, p);
  const scale = safeDepth === 0 ? 1 : lerp(resting.scale, 1, ownGapOpen);
  const opacity = safeDepth <= 2 ? 1 : clamp01(ownGapOpen * 2.2);
  const headerStripOpacity =
    safeDepth === 0 ? 0 : clamp01((ownGapOpen - 0.16) / 0.42);

  return {
    y: Number(y.toFixed(2)),
    scale: Number(scale.toFixed(4)),
    opacity: Number(opacity.toFixed(3)),
    headerStripOpacity: Number(headerStripOpacity.toFixed(3)),
  };
}

export function findWalletThemeByGradient(gradient: string): WalletThemePreset {
  return WALLET_THEMES.find((t) => t.cardGradient === gradient) ?? WALLET_THEMES[0];
}

export function createWalletRecord(input: WalletFormInput, id: string): Wallet {
  const theme = WALLET_THEMES.find((t) => t.id === input.themeId) ?? WALLET_THEMES[0];
  const cardDesign = input.cardDesign ?? 'default';
  const designPreset = getWalletCardDesignPreset(cardDesign);
  const templatePreset = getCardTemplateById(input.cardCustom?.cardTemplateId);
  const cleanName = input.name.trim();
  const cleanShort = input.shortName.trim() || cleanName.split(/\s+/)[0] || cleanName;
  const cleanLast4 = (input.cardNumberLast4 ?? '').replace(/\D/g, '').slice(-4);
  const resolvedGradient = resolveWalletGradient({
    themeGradient: theme.cardGradient,
    cardDesign,
    cardCustom: input.cardCustom,
  });
  const resolvedTextColor =
    input.textColorOverride ??
    templatePreset?.textColor ??
    (cardDesign === 'default' || cardDesign === 'custom' ? theme.textColor : designPreset.textColor);
  const resolvedAccent =
    templatePreset && templatePreset.id !== 'custom-bebas' && templatePreset.id !== 'default-saku'
      ? templatePreset.accentColor
      : cardDesign === 'custom'
        ? (input.cardCustom?.colorStart || theme.accentColor)
        : cardDesign === 'default'
          ? theme.accentColor
          : designPreset.accentColor;

  return {
    id,
    name: cleanName,
    shortName: cleanShort,
    type: input.type,
    balance: Math.max(0, Math.round(input.balance)),
    accentColor: resolvedAccent,
    cardGradient: resolvedGradient,
    textColor: resolvedTextColor,
    cardNumberLast4: cleanLast4 || undefined,
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: input.emoji?.trim() || theme.defaultEmoji,
    cardDesign,
    cardCustom: input.cardCustom,
    ...(input.type === 'credit'
      ? {
          creditLimit: Math.max(0, Math.round(input.creditLimit ?? 0)),
          statementDay: clampBillingDay(input.statementDay, 20),
          dueDay: clampBillingDay(input.dueDay, 5),
        }
      : {}),
  };
}

export function applyWalletUpdate(
  wallets: Wallet[],
  transactions: Transaction[],
  walletId: string,
  input: WalletFormInput
): { wallets: Wallet[]; transactions: Transaction[] } {
  const theme = WALLET_THEMES.find((t) => t.id === input.themeId) ?? WALLET_THEMES[0];
  const cardDesign = input.cardDesign ?? 'default';
  const designPreset = getWalletCardDesignPreset(cardDesign);
  const templatePreset = getCardTemplateById(input.cardCustom?.cardTemplateId);
  const cleanName = input.name.trim();
  const cleanShort = input.shortName.trim() || cleanName.split(/\s+/)[0] || cleanName;
  const cleanLast4 = (input.cardNumberLast4 ?? '').replace(/\D/g, '').slice(-4);
  const resolvedGradient = resolveWalletGradient({
    themeGradient: theme.cardGradient,
    cardDesign,
    cardCustom: input.cardCustom,
  });
  const resolvedTextColor =
    input.textColorOverride ??
    templatePreset?.textColor ??
    (cardDesign === 'default' || cardDesign === 'custom' ? theme.textColor : designPreset.textColor);
  const resolvedAccent =
    templatePreset && templatePreset.id !== 'custom-bebas' && templatePreset.id !== 'default-saku'
      ? templatePreset.accentColor
      : cardDesign === 'custom'
        ? (input.cardCustom?.colorStart || theme.accentColor)
        : cardDesign === 'default'
          ? theme.accentColor
          : designPreset.accentColor;

  const nextWallets = wallets.map((w) => {
    if (w.id !== walletId) return w;
    return {
      ...w,
      name: cleanName,
      shortName: cleanShort,
      type: input.type,
      balance: Math.max(0, Math.round(input.balance)),
      accentColor: resolvedAccent,
      cardGradient: resolvedGradient,
      textColor: resolvedTextColor,
      cardNumberLast4: cleanLast4 || undefined,
      emoji: input.emoji?.trim() || w.emoji,
      cardDesign,
      cardCustom: input.cardCustom,
      creditLimit:
        input.type === 'credit'
          ? Math.max(0, Math.round(input.creditLimit ?? w.creditLimit ?? 0))
          : undefined,
      statementDay:
        input.type === 'credit'
          ? clampBillingDay(input.statementDay ?? w.statementDay, 20)
          : undefined,
      dueDay:
        input.type === 'credit'
          ? clampBillingDay(input.dueDay ?? w.dueDay, 5)
          : undefined,
    };
  });

  const nextTransactions = transactions.map((tx) => {
    let updated = tx;
    if (tx.walletId === walletId) {
      updated = {
        ...updated,
        walletName: cleanShort,
        walletColor: resolvedAccent,
      };
    }
    if (tx.toWalletId === walletId) {
      updated = {
        ...updated,
        toWalletName: cleanShort,
      };
    }
    return updated;
  });

  return { wallets: nextWallets, transactions: nextTransactions };
}

export function removeWalletAndSyncTransactions(
  wallets: Wallet[],
  transactions: Transaction[],
  walletId: string,
  selectedWalletId: string
): { wallets: Wallet[]; transactions: Transaction[]; nextSelectedWalletId: string } {
  if (wallets.length <= 1) {
    return { wallets, transactions, nextSelectedWalletId: selectedWalletId };
  }

  const nextWallets = wallets.filter((w) => w.id !== walletId);
  const nextTransactions = transactions.filter(
    (tx) => tx.walletId !== walletId && tx.toWalletId !== walletId
  );
  const nextSelectedWalletId =
    selectedWalletId === walletId ? (nextWallets[0]?.id ?? '') : selectedWalletId;

  return {
    wallets: nextWallets,
    transactions: nextTransactions,
    nextSelectedWalletId,
  };
}

export type SakuIconKey =
  | 'food'
  | 'coffee'
  | 'car'
  | 'train'
  | 'bike'
  | 'fuel'
  | 'bills'
  | 'cart'
  | 'bag'
  | 'film'
  | 'tv'
  | 'music'
  | 'salary'
  | 'sparkles'
  | 'coins'
  | 'cash'
  | 'transfer'
  | 'tag'
  | 'gift'
  | 'pill'
  | 'box'
  | 'bank'
  | 'card'
  | 'gem'
  | 'waves'
  | 'phone'
  | 'wallet'
  | 'repeat'
  | 'zap'
  | 'wifi'
  | 'home'
  | 'shield'
  | 'dumbbell'
  | 'target'
  | 'plane'
  | 'laptop'
  | 'grad'
  | 'heart'
  | 'ring'
  | 'gold'
  | 'trend'
  | 'watch'
  | 'handshake'
  | 'chart'
  | 'compass'
  | 'calendar'
  | 'split'
  | 'bot'
  | 'plus'
  | 'flame'
  | 'user';

export const VALID_ICON_KEYS = new Set<string>([
  'food',
  'coffee',
  'car',
  'train',
  'bike',
  'fuel',
  'bills',
  'cart',
  'bag',
  'film',
  'tv',
  'music',
  'salary',
  'sparkles',
  'coins',
  'cash',
  'transfer',
  'tag',
  'gift',
  'pill',
  'box',
  'bank',
  'card',
  'gem',
  'waves',
  'phone',
  'wallet',
  'repeat',
  'zap',
  'wifi',
  'home',
  'shield',
  'dumbbell',
  'target',
  'plane',
  'laptop',
  'grad',
  'heart',
  'ring',
  'gold',
  'trend',
  'watch',
  'handshake',
  'chart',
  'compass',
  'calendar',
  'split',
  'bot',
  'plus',
  'flame',
  'user',
]);

/**
 * Maps legacy keyboard emojis (from existing Firestore/localStorage docs)
 * to semantic vector icon keys cleanly.
 */
const LEGACY_EMOJI_MAP: Record<string, SakuIconKey> = {
  '🍔': 'food',
  '🍜': 'food',
  '🍽': 'split',
  '☕': 'coffee',
  '🚗': 'car',
  '🚆': 'train',
  '🛵': 'bike',
  '⛽': 'fuel',
  '🧾': 'bills',
  '📄': 'bills',
  '🛒': 'cart',
  '🛍': 'bag',
  '🎬': 'film',
  '📺': 'tv',
  '🎮': 'film',
  '🎵': 'music',
  '💼': 'salary',
  '✨': 'sparkles',
  '🪙': 'coins',
  '💵': 'cash',
  '💸': 'cash',
  '⇄': 'transfer',
  '🏷': 'tag',
  '🎁': 'gift',
  '💊': 'pill',
  '🩺': 'shield',
  '🏥': 'heart',
  '📦': 'box',
  '🏛': 'bank',
  '🏦': 'bank',
  '💳': 'card',
  '💎': 'gem',
  '🌊': 'waves',
  '📱': 'phone',
  '💙': 'wallet',
  '🔁': 'repeat',
  '⚡': 'zap',
  '🔌': 'zap',
  '📶': 'wifi',
  '🌐': 'wifi',
  '🏠': 'home',
  '🛡': 'shield',
  '🏋': 'dumbbell',
  '🎯': 'target',
  '✈': 'plane',
  '💻': 'laptop',
  '🎓': 'grad',
  '💍': 'ring',
  '🥇': 'gold',
  '📈': 'trend',
  '⌚': 'watch',
  '🎒': 'bag',
  '🤝': 'handshake',
  '📊': 'chart',
  '🧭': 'compass',
  '📅': 'calendar',
  '🤖': 'bot',
  '➕': 'plus',
  '🔥': 'flame',
  '👤': 'user',
};

function stripEmojiVariation(raw: string): string {
  return raw.replace(/\uFE0F/g, '').trim();
}

export function normalizeIconKey(
  raw: string | undefined | null,
  fallback: SakuIconKey = 'tag'
): SakuIconKey {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (VALID_ICON_KEYS.has(trimmed)) {
    return trimmed as SakuIconKey;
  }
  const normalizedEmoji = stripEmojiVariation(trimmed);
  if (normalizedEmoji in LEGACY_EMOJI_MAP) {
    return LEGACY_EMOJI_MAP[normalizedEmoji];
  }
  return fallback;
}

export const ICON_KEY_LABELS: Record<SakuIconKey, string> = {
  food: 'Makanan',
  coffee: 'Kopi',
  car: 'Mobil',
  train: 'Transportasi',
  bike: 'Motor',
  fuel: 'BBM',
  bills: 'Tagihan',
  cart: 'Belanja',
  bag: 'Tas & Koleksi',
  film: 'Hiburan',
  tv: 'Streaming',
  music: 'Musik',
  salary: 'Gaji & Kerja',
  sparkles: 'Kreatif',
  coins: 'Kripto & Koin',
  cash: 'Uang Tunai',
  transfer: 'Transfer',
  tag: 'Label',
  gift: 'Hadiah',
  pill: 'Kesehatan',
  box: 'Paket',
  bank: 'Bank',
  card: 'Kartu',
  gem: 'Aset',
  waves: 'Digital',
  phone: 'Ponsel',
  wallet: 'Dompet',
  repeat: 'Rutin',
  zap: 'Listrik',
  wifi: 'Internet',
  home: 'Rumah & Kos',
  shield: 'Proteksi',
  dumbbell: 'Gym',
  target: 'Target',
  plane: 'Liburan',
  laptop: 'Gadget',
  grad: 'Pendidikan',
  heart: 'Kesehatan',
  ring: 'Pernikahan',
  gold: 'Emas',
  trend: 'Investasi',
  watch: 'Jam & Aksesori',
  handshake: 'Hutang & Piutang',
  chart: 'Laporan',
  compass: 'Anggaran',
  calendar: 'Kalender',
  split: 'Patungan',
  bot: 'Kira AI',
  plus: 'Tambah',
  flame: 'Streak',
  user: 'Profil',
};

export const WALLET_ICON_KEYS: readonly SakuIconKey[] = [
  'bank',
  'card',
  'gem',
  'waves',
  'phone',
  'cash',
];

export const RECURRING_ICON_KEYS: readonly SakuIconKey[] = [
  'repeat',
  'home',
  'wifi',
  'zap',
  'music',
  'film',
  'salary',
  'card',
  'shield',
  'car',
  'phone',
  'dumbbell',
];

export const TARGET_ICON_KEYS: readonly SakuIconKey[] = [
  'target',
  'shield',
  'plane',
  'laptop',
  'home',
  'car',
  'grad',
  'ring',
  'phone',
  'heart',
];

export const ASSET_ICON_KEYS: readonly SakuIconKey[] = [
  'gold',
  'trend',
  'bank',
  'home',
  'bike',
  'coins',
  'gem',
  'laptop',
  'watch',
  'bag',
];

export const SHORTCUT_ICON_KEYS: readonly SakuIconKey[] = [
  'coffee',
  'food',
  'fuel',
  'bike',
  'cart',
  'bills',
  'pill',
  'salary',
];

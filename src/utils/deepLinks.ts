export type SakuDeepLinkAction =
  | { type: 'add_transaction' }
  | { type: 'open_emoney' }
  | { type: 'open_kira' }
  | { type: 'navigate'; tab: 'home' | 'wallets' | 'analytics' | 'more'; moreSection?: 'budgeting' | 'subscriptions' | 'settings' };

export function parseSakuDeepLink(rawUrl: string | null | undefined): SakuDeepLinkAction | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let pathToken = '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.replace(/^\/+/, '').toLowerCase();
    pathToken = host || path;
  } catch {
    const clean = trimmed.replace(/^saku:\/\//i, '').replace(/^\/+/, '').toLowerCase();
    pathToken = clean.split(/[?#]/)[0] || '';
  }

  switch (pathToken) {
    case 'add':
    case 'catat':
    case 'transaction':
      return { type: 'add_transaction' };
    case 'emoney':
    case 'nfc':
      return { type: 'open_emoney' };
    case 'kira':
    case 'ai':
      return { type: 'open_kira' };
    case 'subscriptions':
    case 'bills':
    case 'rutin':
      return { type: 'navigate', tab: 'more', moreSection: 'subscriptions' };
    case 'budgeting':
    case 'budget':
      return { type: 'navigate', tab: 'more', moreSection: 'budgeting' };
    case 'settings':
      return { type: 'navigate', tab: 'more', moreSection: 'settings' };
    case 'wallets':
      return { type: 'navigate', tab: 'wallets' };
    case 'analytics':
      return { type: 'navigate', tab: 'analytics' };
    case 'home':
      return { type: 'navigate', tab: 'home' };
    default:
      return null;
  }
}

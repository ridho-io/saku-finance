import type { HomeShortcut, HomeShortcutAction, TransactionType } from '../types/finance';

export interface CustomShortcutInput {
  label: string;
  emoji: string;
  action?: HomeShortcutAction;
  type?: TransactionType;
  amount?: number;
  categoryId?: string;
  walletId?: string;
}

export function createCustomShortcut(input: CustomShortcutInput, id: string): HomeShortcut {
  const cleanLabel = input.label.trim().slice(0, 20);
  const action = input.action ?? 'transaction_preset';

  if (action !== 'transaction_preset') {
    return {
      id,
      label: cleanLabel,
      emoji: input.emoji || 'zap',
      action,
      isCustom: true,
    };
  }

  const rawAmount = input.amount ?? 0;
  const cleanAmount = Number.isFinite(rawAmount) && rawAmount > 0 ? Math.round(rawAmount) : undefined;

  return {
    id,
    label: cleanLabel,
    emoji: input.emoji || 'zap',
    action: 'transaction_preset',
    preset: {
      type: input.type ?? 'expense',
      amount: cleanAmount,
      categoryId: input.categoryId ?? 'food',
      walletId: input.walletId,
      title: cleanLabel,
    },
    isCustom: true,
  };
}

export function removeShortcutById(shortcuts: HomeShortcut[], shortcutId: string): HomeShortcut[] {
  if (shortcuts.length <= 1) return shortcuts;
  return shortcuts.filter((s) => s.id !== shortcutId);
}

export function formatShortcutSublabel(shortcut: HomeShortcut): string {
  const amount = shortcut.preset?.amount;
  if (!amount || amount <= 0) {
    switch (shortcut.action) {
      case 'open_income':
        return 'Catat';
      case 'open_analytics':
        return 'Laporan';
      case 'open_wallets':
        return 'Kartu';
      case 'open_budgeting':
        return 'Budget';
      case 'open_subscriptions':
        return 'Rutin';
      case 'open_targets':
        return 'Target';
      case 'open_debts':
        return 'Hutang';
      case 'open_split_bill':
        return 'Patungan';
      case 'open_emoney':
        return 'NFC';
      case 'open_savvy':
        return 'Tanya AI';
      case 'open_ai_input':
        return 'Suara/Struk';
      default:
        return '';
    }
  }

  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    return `${Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')}jt`;
  }
  if (amount >= 1_000) {
    const rb = Math.round(amount / 1_000);
    return `${rb}rb`;
  }
  return `Rp ${amount}`;
}

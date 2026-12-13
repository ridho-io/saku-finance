import type { Category, Transaction, TransactionType, Wallet } from '../types/finance';
import { getLocalNowDateTimeISO } from './datePicker';
import { normalizeDateTimeISO } from './financeModules';

export interface TransactionInputPayload {
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  dateISO?: string;
  note?: string;
  includeInReport?: boolean;
}

/**
 * Applies (+1) or reverses (-1) a transaction's effect on wallet balances & monthly totals.
 */
export function applyTransactionToWallets(
  wallets: Wallet[],
  tx: Transaction,
  direction: 1 | -1
): Wallet[] {
  const delta = tx.amount * direction;

  return wallets.map((w) => {
    const isCredit = w.type === 'credit';

    if (tx.type === 'transfer') {
      if (w.id === tx.walletId) {
        return {
          ...w,
          balance: isCredit ? w.balance + delta : w.balance - delta,
          monthlyOut: Math.max(0, w.monthlyOut + delta),
        };
      }
      if (w.id === tx.toWalletId) {
        return {
          ...w,
          balance: isCredit ? w.balance - delta : w.balance + delta,
          monthlyIn: Math.max(0, w.monthlyIn + delta),
        };
      }
      return w;
    }

    if (w.id !== tx.walletId) return w;

    if (tx.type === 'expense') {
      return {
        ...w,
        balance: isCredit ? w.balance + delta : w.balance - delta,
        monthlyOut: Math.max(0, w.monthlyOut + delta),
      };
    }

    return {
      ...w,
      balance: isCredit ? w.balance - delta : w.balance + delta,
      monthlyIn: Math.max(0, w.monthlyIn + delta),
    };
  });
}

export function buildTransactionRecord(
  input: TransactionInputPayload,
  wallets: Wallet[],
  categories: Category[],
  id: string,
  fallbackISO = getLocalNowDateTimeISO()
): Transaction | null {
  const cleanAmount = Math.round(input.amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return null;

  const sourceWallet = wallets.find((w) => w.id === input.walletId);
  if (!sourceWallet) return null;

  const dateISO = normalizeDateTimeISO(input.dateISO, fallbackISO);

  if (input.type === 'transfer') {
    const targetWallet = wallets.find((w) => w.id === input.toWalletId);
    if (!targetWallet || targetWallet.id === sourceWallet.id) return null;

    return {
      id,
      title: input.title.trim() || `Transfer ke ${targetWallet.shortName}`,
      amount: cleanAmount,
      type: 'transfer',
      categoryId: 'transfer',
      categoryLabel: 'Transfer',
      categoryEmoji: 'transfer',
      walletId: sourceWallet.id,
      walletName: sourceWallet.shortName,
      walletColor: sourceWallet.accentColor,
      toWalletId: targetWallet.id,
      toWalletName: targetWallet.shortName,
      dateISO,
      note: input.note?.trim() || undefined,
      includeInReport: false,
    };
  }

  if (input.categoryId === 'uncategorized') {
    return {
      id,
      title: input.title.trim() || 'Tanpa kategori',
      amount: cleanAmount,
      type: input.type,
      categoryId: 'uncategorized',
      categoryLabel: 'Tanpa kategori',
      categoryEmoji: 'tag',
      walletId: sourceWallet.id,
      walletName: sourceWallet.shortName,
      walletColor: sourceWallet.accentColor,
      dateISO,
      note: input.note?.trim() || undefined,
      includeInReport: input.includeInReport ?? true,
    };
  }

  const cat =
    categories.find((c) => c.id === input.categoryId && c.type === input.type) ??
    categories.find((c) => c.type === input.type);

  if (!cat) return null;

  return {
    id,
    title: input.title.trim() || cat.label,
    amount: cleanAmount,
    type: input.type,
    categoryId: cat.id,
    categoryLabel: cat.label,
    categoryEmoji: cat.emoji,
    walletId: sourceWallet.id,
    walletName: sourceWallet.shortName,
    walletColor: sourceWallet.accentColor,
    dateISO,
    note: input.note?.trim() || undefined,
    includeInReport: input.includeInReport ?? true,
  };
}

export function applyTransactionCreate(
  wallets: Wallet[],
  transactions: Transaction[],
  categories: Category[],
  input: TransactionInputPayload,
  id: string,
  fallbackISO = getLocalNowDateTimeISO()
): { wallets: Wallet[]; transactions: Transaction[]; created: Transaction | null } {
  const created = buildTransactionRecord(input, wallets, categories, id, fallbackISO);
  if (!created) {
    return { wallets, transactions, created: null };
  }
  const nextWallets = applyTransactionToWallets(wallets, created, 1);
  return {
    wallets: nextWallets,
    transactions: [created, ...transactions],
    created,
  };
}

export function applyTransactionEdit(
  wallets: Wallet[],
  transactions: Transaction[],
  categories: Category[],
  txId: string,
  input: TransactionInputPayload
): { wallets: Wallet[]; transactions: Transaction[]; updated: Transaction | null } {
  const existing = transactions.find((t) => t.id === txId);
  if (!existing) {
    return { wallets, transactions, updated: null };
  }

  const walletsAfterRevert = applyTransactionToWallets(wallets, existing, -1);
  const updated = buildTransactionRecord(
    input,
    walletsAfterRevert,
    categories,
    existing.id,
    existing.dateISO
  );

  if (!updated) {
    return { wallets, transactions, updated: null };
  }

  const nextWallets = applyTransactionToWallets(walletsAfterRevert, updated, 1);
  const nextTransactions = transactions.map((t) => (t.id === txId ? updated : t));

  return {
    wallets: nextWallets,
    transactions: nextTransactions,
    updated,
  };
}

export function removeTransactionRecord(
  wallets: Wallet[],
  transactions: Transaction[],
  txId: string
): { wallets: Wallet[]; transactions: Transaction[]; removed: Transaction | null; removedIndex: number } {
  const idx = transactions.findIndex((t) => t.id === txId);
  if (idx === -1) {
    return { wallets, transactions, removed: null, removedIndex: -1 };
  }
  const target = transactions[idx];
  const nextWallets = applyTransactionToWallets(wallets, target, -1);
  const nextTransactions = transactions.filter((t) => t.id !== txId);

  return {
    wallets: nextWallets,
    transactions: nextTransactions,
    removed: target,
    removedIndex: idx,
  };
}

export function restoreDeletedTransaction(
  wallets: Wallet[],
  transactions: Transaction[],
  tx: Transaction,
  index = 0
): { wallets: Wallet[]; transactions: Transaction[] } {
  if (transactions.some((t) => t.id === tx.id)) {
    return { wallets, transactions };
  }
  const nextWallets = applyTransactionToWallets(wallets, tx, 1);
  const clampedIdx = Math.max(0, Math.min(index, transactions.length));
  const nextTransactions = [...transactions];
  nextTransactions.splice(clampedIdx, 0, tx);

  return {
    wallets: nextWallets,
    transactions: nextTransactions,
  };
}

export function validateProfileInput(
  name: string,
  email: string
): { ok: boolean; error?: string } {
  if (!name.trim()) {
    return { ok: false, error: 'Nama lengkap tidak boleh kosong.' };
  }
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return { ok: false, error: 'Masukkan alamat email yang valid.' };
  }
  return { ok: true };
}

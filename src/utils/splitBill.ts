import type { NewDebtInput } from '../hooks/usePrototypeFinance';
import { formatIDR } from './formatters';

export type SplitMode = 'equal' | 'custom';
export type SplitPayer = 'self' | 'friend';
export type SplitTaxMode = 'percent' | 'amount';

export interface SplitParticipantInput {
  id: string;
  name: string;
  isSelf: boolean;
  customAmount: number;
}

export interface SplitBillCalculationInput {
  mode: SplitMode;
  subtotal: number;
  taxMode: SplitTaxMode;
  taxValue: number;
  shippingFee: number;
  discount: number;
  participants: SplitParticipantInput[];
}

export interface SplitParticipantShare {
  id: string;
  name: string;
  isSelf: boolean;
  baseAmount: number;
  extraAmount: number;
  share: number;
}

export interface SplitBillCalculationResult {
  mode: SplitMode;
  baseSubtotal: number;
  taxAmount: number;
  shippingFee: number;
  discount: number;
  grandTotal: number;
  shares: SplitParticipantShare[];
  selfShare: number;
  friendsTotalShare: number;
}

export interface SplitBillCommitPayload {
  title: string;
  payer: SplitPayer;
  payerFriendId?: string;
  payerFriendName?: string;
  dueDateLabel: string;
  walletId: string;
  recordWalletExpense: boolean;
  categoryId: string;
  calculation: SplitBillCalculationResult;
}

function toCleanPositiveInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value);
}

/**
 * Distributes an integer `totalAmount` across `weights` using largest-remainder
 * apportionment so the returned shares always sum strictly to `totalAmount`.
 */
function allocateByWeights(totalAmount: number, weights: number[]): number[] {
  const count = weights.length;
  if (count === 0) return [];
  const cleanTotal = Math.max(0, Math.round(totalAmount));
  if (cleanTotal === 0) return weights.map(() => 0);

  const totalWeight = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (totalWeight <= 0) {
    const base = Math.floor(cleanTotal / count);
    const rem = cleanTotal % count;
    return weights.map((_, idx) => base + (idx < rem ? 1 : 0));
  }

  const exactParts = weights.map((w) => (Math.max(0, w) / totalWeight) * cleanTotal);
  const floors = exactParts.map((val) => Math.floor(val));
  const assigned = floors.reduce((sum, val) => sum + val, 0);
  let remainder = cleanTotal - assigned;

  const rankedIndices = exactParts
    .map((val, idx) => ({ idx, frac: val - floors[idx], weight: weights[idx] }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.frac - a.frac || a.idx - b.idx);

  let cursor = 0;
  while (remainder > 0 && rankedIndices.length > 0) {
    const targetIdx = rankedIndices[cursor % rankedIndices.length].idx;
    floors[targetIdx] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return floors;
}

export function calculateSplitBill(
  input: SplitBillCalculationInput
): SplitBillCalculationResult {
  const participants = input.participants.filter((p) => p.name.trim().length > 0 || p.isSelf);

  const cleanSubtotal = toCleanPositiveInt(input.subtotal);
  const cleanCustomAmounts = participants.map((p) => toCleanPositiveInt(p.customAmount));
  const customItemsSum = cleanCustomAmounts.reduce((sum, val) => sum + val, 0);

  const baseSubtotal = input.mode === 'custom' ? customItemsSum : cleanSubtotal;

  const rawTax = Number.isFinite(input.taxValue) && input.taxValue > 0 ? input.taxValue : 0;
  const taxAmount =
    input.taxMode === 'percent'
      ? Math.round((baseSubtotal * rawTax) / 100)
      : toCleanPositiveInt(rawTax);

  const shippingFee = toCleanPositiveInt(input.shippingFee);
  const discount = toCleanPositiveInt(input.discount);
  const grandTotal = Math.max(0, baseSubtotal + taxAmount + shippingFee - discount);

  let allocatedShares: number[];
  let baseAmounts: number[];

  if (participants.length === 0) {
    return {
      mode: input.mode,
      baseSubtotal,
      taxAmount,
      shippingFee,
      discount,
      grandTotal,
      shares: [],
      selfShare: 0,
      friendsTotalShare: 0,
    };
  }

  if (input.mode === 'equal') {
    baseAmounts = allocateByWeights(
      baseSubtotal,
      participants.map(() => 1)
    );
    allocatedShares = allocateByWeights(
      grandTotal,
      participants.map(() => 1)
    );
  } else {
    baseAmounts = cleanCustomAmounts;
    if (customItemsSum > 0) {
      allocatedShares = allocateByWeights(grandTotal, cleanCustomAmounts);
    } else {
      allocatedShares = allocateByWeights(
        grandTotal,
        participants.map(() => 1)
      );
    }
  }

  const shares: SplitParticipantShare[] = participants.map((p, idx) => {
    const share = allocatedShares[idx] ?? 0;
    const baseAmount = baseAmounts[idx] ?? 0;
    return {
      id: p.id,
      name: p.name.trim() || (p.isSelf ? 'Saya' : `Teman ${idx + 1}`),
      isSelf: p.isSelf,
      baseAmount,
      extraAmount: share - baseAmount,
      share,
    };
  });

  const selfShare = shares
    .filter((s) => s.isSelf)
    .reduce((sum, s) => sum + s.share, 0);
  const friendsTotalShare = shares
    .filter((s) => !s.isSelf)
    .reduce((sum, s) => sum + s.share, 0);

  return {
    mode: input.mode,
    baseSubtotal,
    taxAmount,
    shippingFee,
    discount,
    grandTotal,
    shares,
    selfShare,
    friendsTotalShare,
  };
}

export function buildDebtRecordsFromSplit(
  calculation: SplitBillCalculationResult,
  params: {
    title: string;
    payer: SplitPayer;
    payerFriendId?: string;
    payerFriendName?: string;
    dueDateLabel?: string;
  }
): NewDebtInput[] {
  const cleanTitle = params.title.trim() || 'Patungan';
  const dueDateLabel = params.dueDateLabel?.trim() || 'Segera';
  const note = `Patungan: ${cleanTitle}`;

  if (params.payer === 'self') {
    return calculation.shares
      .filter((s) => !s.isSelf && s.share > 0 && s.name.trim().length > 0)
      .map((friend) => ({
        person: friend.name.trim(),
        kind: 'piutang' as const,
        amount: friend.share,
        dueDateLabel,
        note,
      }));
  }

  if (calculation.selfShare <= 0) return [];

  const matchedFriend = params.payerFriendId
    ? calculation.shares.find((s) => !s.isSelf && s.id === params.payerFriendId)
    : undefined;
  const fallbackFriend = calculation.shares.find((s) => !s.isSelf && s.name.trim().length > 0);
  const friendName =
    matchedFriend?.name.trim() ||
    params.payerFriendName?.trim() ||
    fallbackFriend?.name.trim() ||
    '';

  if (!friendName) return [];

  return [
    {
      person: friendName,
      kind: 'hutang',
      amount: calculation.selfShare,
      dueDateLabel,
      note,
    },
  ];
}

export function buildSplitBillShareText(
  calculation: SplitBillCalculationResult,
  params: {
    title: string;
    payer: SplitPayer;
    payerFriendId?: string;
    payerFriendName?: string;
  }
): string {
  const cleanTitle = params.title.trim() || 'Patungan Bareng';
  const matchedFriend = params.payerFriendId
    ? calculation.shares.find((s) => !s.isSelf && s.id === params.payerFriendId)
    : undefined;
  const payerName =
    params.payer === 'self'
      ? 'Saya'
      : matchedFriend?.name ||
        params.payerFriendName?.trim() ||
        calculation.shares.find((s) => !s.isSelf)?.name ||
        'Teman';

  const lines: string[] = [
    `Patungan: ${cleanTitle}`,
    `Total tagihan: ${formatIDR(calculation.grandTotal)}`,
  ];

  const hasExtras =
    calculation.taxAmount > 0 || calculation.shippingFee > 0 || calculation.discount > 0;
  if (hasExtras) {
    lines.push(`Subtotal: ${formatIDR(calculation.baseSubtotal)}`);
    if (calculation.taxAmount > 0) {
      lines.push(`Pajak/Servis: +${formatIDR(calculation.taxAmount)}`);
    }
    if (calculation.shippingFee > 0) {
      lines.push(`Ongkir/Biaya lain: +${formatIDR(calculation.shippingFee)}`);
    }
    if (calculation.discount > 0) {
      lines.push(`Diskon: -${formatIDR(calculation.discount)}`);
    }
  }

  lines.push(`Dibayar dulu oleh: ${payerName}`);
  lines.push('');
  lines.push('Rincian bagian:');
  for (const item of calculation.shares) {
    lines.push(`- ${item.name}: ${formatIDR(item.share)}`);
  }
  lines.push('');
  lines.push('Dicatat dengan Saku');

  return lines.join('\n');
}

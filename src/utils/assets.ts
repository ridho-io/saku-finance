import type { AssetCategory, AssetItem } from '../types/finance';

export interface AssetCategoryMeta {
  id: AssetCategory;
  label: string;
  emoji: string;
  color: string;
}

export const ASSET_CATEGORIES: AssetCategoryMeta[] = [
  { id: 'gold', label: 'Emas & Logam Mulia', emoji: 'gold', color: '#F59E0B' },
  { id: 'investment', label: 'Saham & Reksa Dana', emoji: 'trend', color: '#22C55E' },
  { id: 'deposit', label: 'Deposito & SBN', emoji: 'bank', color: '#38BDF8' },
  { id: 'property', label: 'Properti & Tanah', emoji: 'home', color: '#A855F7' },
  { id: 'vehicle', label: 'Kendaraan', emoji: 'bike', color: '#F97316' },
  { id: 'crypto', label: 'Aset Kripto', emoji: 'coins', color: '#EAB308' },
  { id: 'collectible', label: 'Barang & Koleksi', emoji: 'bag', color: '#EC4899' },
];

export function getAssetCategoryMeta(category: AssetCategory): AssetCategoryMeta {
  return (
    ASSET_CATEGORIES.find((c) => c.id === category) ?? {
      id: 'investment',
      label: 'Investasi',
      emoji: 'gem',
      color: '#22C55E',
    }
  );
}

export interface AssetItemStats {
  gainAmount: number;
  gainPercent: number;
  isGain: boolean;
}

export function computeAssetItemStats(item: Pick<AssetItem, 'purchaseValue' | 'currentValue'>): AssetItemStats {
  const purchase = Math.max(0, Math.round(item.purchaseValue));
  const current = Math.max(0, Math.round(item.currentValue));
  const gainAmount = current - purchase;
  const gainPercent =
    purchase > 0 ? Math.round((gainAmount / purchase) * 1000) / 10 : 0;

  return {
    gainAmount,
    gainPercent,
    isGain: gainAmount >= 0,
  };
}

export interface AssetCategoryBreakdownItem {
  category: AssetCategory;
  label: string;
  emoji: string;
  color: string;
  totalValue: number;
  count: number;
  sharePercent: number;
}

export interface AssetPortfolioSummary {
  assetCount: number;
  totalCurrentValue: number;
  totalPurchaseValue: number;
  totalGainAmount: number;
  totalGainPercent: number;
  categoryBreakdown: AssetCategoryBreakdownItem[];
}

export function computeAssetPortfolioSummary(assets: AssetItem[]): AssetPortfolioSummary {
  let totalCurrentValue = 0;
  let totalPurchaseValue = 0;
  const grouped = new Map<AssetCategory, { total: number; count: number }>();

  for (const asset of assets) {
    const current = Math.max(0, Math.round(asset.currentValue));
    const purchase = Math.max(0, Math.round(asset.purchaseValue));
    totalCurrentValue += current;
    totalPurchaseValue += purchase;

    const prev = grouped.get(asset.category);
    if (prev) {
      prev.total += current;
      prev.count += 1;
    } else {
      grouped.set(asset.category, { total: current, count: 1 });
    }
  }

  const totalGainAmount = totalCurrentValue - totalPurchaseValue;
  const totalGainPercent =
    totalPurchaseValue > 0
      ? Math.round((totalGainAmount / totalPurchaseValue) * 1000) / 10
      : 0;

  const categoryBreakdown: AssetCategoryBreakdownItem[] = Array.from(grouped.entries())
    .map(([category, info]) => {
      const meta = getAssetCategoryMeta(category);
      const sharePercent =
        totalCurrentValue > 0 ? Math.round((info.total / totalCurrentValue) * 100) : 0;
      return {
        category,
        label: meta.label,
        emoji: meta.emoji,
        color: meta.color,
        totalValue: info.total,
        count: info.count,
        sharePercent,
      };
    })
    .sort((a, b) => b.totalValue - a.totalValue);

  return {
    assetCount: assets.length,
    totalCurrentValue,
    totalPurchaseValue,
    totalGainAmount,
    totalGainPercent,
    categoryBreakdown,
  };
}

export function computeTotalNetWorth(
  walletBalance: number,
  totalAssetsValue: number,
  totalDebt = 0
): number {
  return Math.round(walletBalance + totalAssetsValue - Math.max(0, totalDebt));
}

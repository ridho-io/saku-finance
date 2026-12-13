import { Pencil, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { NewAssetInput } from '../../hooks/usePrototypeFinance';
import type {
  AppThemeMode,
  AssetCategory,
  AssetItem,
  HomeShortcut,
  HomeShortcutAction,
} from '../../types/finance';
import {
  ASSET_CATEGORIES,
  computeAssetItemStats,
  computeAssetPortfolioSummary,
  computeTotalNetWorth,
  getAssetCategoryMeta,
} from '../../utils/assets';
import { getLocalTodayDateKey } from '../../utils/datePicker';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { ASSET_ICON_KEYS, ICON_KEY_LABELS } from '../../utils/iconRegistry';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';
import { BottomSelectModal, BottomSelectTrigger } from '../shared/BottomSelectModal';
import { BalanceText } from '../shared/BalanceText';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';
import { SubScreenSheetModal, SubViewFrame } from './MoreFeatureFrame';

interface AssetsViewProps {
  assets: AssetItem[];
  walletTotalBalance: number;
  totalDebt: number;
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  isBalanceHidden?: boolean;
  onBack: () => void;
  onAddAsset: (input: NewAssetInput) => void;
  onUpdateAsset: (assetId: string, patch: Partial<NewAssetInput>) => void;
  onDeleteAsset: (assetId: string) => void;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
}

export function AssetsView({
  assets,
  walletTotalBalance,
  totalDebt,
  shortcuts,
  theme = 'dark',
  isBalanceHidden = false,
  onBack,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onTogglePin,
}: AssetsViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [filterCat, setFilterCat] = useState<'all' | AssetCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AssetItem | null>(null);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('gold');
  const [emoji, setEmoji] = useState('gold');
  const [purchaseText, setPurchaseText] = useState('');
  const [currentText, setCurrentText] = useState('');
  const [quantityLabel, setQuantityLabel] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const portfolio = useMemo(() => computeAssetPortfolioSummary(assets), [assets]);
  const netWorth = useMemo(
    () => computeTotalNetWorth(walletTotalBalance, portfolio.totalCurrentValue, totalDebt),
    [walletTotalBalance, portfolio.totalCurrentValue, totalDebt]
  );

  const filteredAssets = useMemo(
    () => (filterCat === 'all' ? assets : assets.filter((a) => a.category === filterCat)),
    [assets, filterCat]
  );

  const mask = (v: string) => (isBalanceHidden ? 'Rp ••••••' : v);

  const openCreateModal = () => {
    setEditingAsset(null);
    setName('');
    setCategory('gold');
    setEmoji('gold');
    setPurchaseText('');
    setCurrentText('');
    setQuantityLabel('');
    setNote('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (asset: AssetItem) => {
    setEditingAsset(asset);
    setName(asset.name);
    setCategory(asset.category);
    setEmoji(asset.emoji);
    setPurchaseText(String(Math.round(asset.purchaseValue)));
    setCurrentText(String(Math.round(asset.currentValue)));
    setQuantityLabel(asset.quantityLabel ?? '');
    setNote(asset.note ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const currentValue = Number(currentText.replace(/\D/g, '')) || 0;
    const purchaseValue = Number(purchaseText.replace(/\D/g, '')) || currentValue;

    if (!cleanName) {
      triggerHaptic('warning');
      setFormError('Masukkan nama aset terlebih dahulu.');
      return;
    }
    if (currentValue <= 0) {
      triggerHaptic('warning');
      setFormError('Masukkan nilai aset saat ini lebih dari Rp 0.');
      return;
    }

    const payload: NewAssetInput = {
      name: cleanName,
      category,
      emoji,
      purchaseValue,
      currentValue,
      quantityLabel: quantityLabel.trim() || undefined,
      note: note.trim() || undefined,
      acquiredDateISO: editingAsset?.acquiredDateISO ?? getLocalTodayDateKey(),
    };

    if (editingAsset) {
      onUpdateAsset(editingAsset.id, payload);
    } else {
      onAddAsset(payload);
    }
    setModalOpen(false);
  };

  const selectedCatMeta = getAssetCategoryMeta(category);

  const cardClass = surface.isDarkSheet
    ? 'border-white/[0.08] bg-[#181C12] text-white'
    : 'border-neutral-200/80 bg-white text-neutral-900 shadow-2xs';

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  return (
    <SubViewFrame
      title="Aset & Kekayaan"
      pinAction="open_assets"
      pinLabel="Aset"
      pinEmoji="gem"
      shortcuts={shortcuts}
      theme={theme}
      onBack={onBack}
      onTogglePin={onTogglePin}
      onHeaderAdd={openCreateModal}
      headerAddLabel="Tambah aset baru"
      headerAddTestId="assets-add-btn"
      hero={
        <div
          className={`relative overflow-hidden rounded-[26px] border p-4 sm:p-5 ${
            surface.isLight
              ? 'border-neutral-200/80 bg-white text-neutral-900 shadow-sm'
              : 'border-white/10 bg-[#151910] text-white'
          }`}
        >
          <SubtleCardMotif variant={0} isLight={surface.isLight} />
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <p className={`text-xs font-semibold ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                Total Kekayaan Bersih
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                  portfolio.totalGainAmount >= 0
                    ? surface.isLight
                      ? 'bg-[#ECFCCB] text-[#3F6212]'
                      : 'bg-saku-lime/15 text-saku-lime'
                    : 'bg-red-500/15 text-[#F26D6D]'
                }`}
              >
                {portfolio.totalGainAmount >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                <span>
                  {portfolio.totalGainPercent >= 0 ? '+' : ''}
                  {portfolio.totalGainPercent}% Aset
                </span>
              </span>
            </div>

            <p
              data-testid="assets-net-worth"
              className="mt-1.5 font-display text-[28px] font-extrabold tracking-tight tabular-nums"
            >
              {isBalanceHidden ? 'Rp ••••••' : <BalanceText amount={netWorth} />}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
              <div
                className={`rounded-2xl px-2.5 sm:px-3 py-2 ${
                  surface.isLight ? 'bg-[#F5F6F3]' : 'bg-white/[0.06]'
                }`}
              >
                <p className={`text-[10px] font-medium ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                  Total Aset
                </p>
                <p
                  data-testid="assets-total-value"
                  className="mt-0.5 truncate text-[11px] sm:text-xs font-extrabold tracking-tight tabular-nums"
                >
                  {mask(formatIDR(portfolio.totalCurrentValue))}
                </p>
              </div>
              <div
                className={`rounded-2xl px-2.5 sm:px-3 py-2 ${
                  surface.isLight ? 'bg-[#F5F6F3]' : 'bg-white/[0.06]'
                }`}
              >
                <p className={`text-[10px] font-medium ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                  Saldo Dompet
                </p>
                <p className="mt-0.5 truncate text-[11px] sm:text-xs font-extrabold tracking-tight tabular-nums">
                  {mask(formatIDR(walletTotalBalance))}
                </p>
              </div>
              <div
                className={`rounded-2xl px-2.5 sm:px-3 py-2 ${
                  surface.isLight ? 'bg-[#F5F6F3]' : 'bg-white/[0.06]'
                }`}
              >
                <p className={`text-[10px] font-medium ${surface.isLight ? 'text-neutral-500' : 'text-[#9EA496]'}`}>
                  Kewajiban
                </p>
                <p className="mt-0.5 truncate text-[11px] sm:text-xs font-extrabold tracking-tight text-[#F26D6D] tabular-nums">
                  {mask(formatIDR(totalDebt))}
                </p>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Category Distribution Strip */}
        {portfolio.categoryBreakdown.length > 0 && (
          <div className={`rounded-[22px] border p-3.5 ${cardClass}`}>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className={`text-xs font-bold ${surface.primaryText}`}>Alokasi Portofolio Aset</p>
              <span className={`text-[11px] font-semibold tabular-nums ${surface.secondaryText}`}>
                {portfolio.assetCount} item
              </span>
            </div>
            <div
              className={`flex h-2.5 w-full overflow-hidden rounded-full ${
                surface.isDarkSheet ? 'bg-white/10' : 'bg-black/10'
              }`}
            >
              {portfolio.categoryBreakdown.map((seg) => (
                <div
                  key={seg.category}
                  style={{ width: `${Math.max(4, seg.sharePercent)}%`, backgroundColor: seg.color }}
                  title={`${seg.label} (${seg.sharePercent}%)`}
                />
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
              {portfolio.categoryBreakdown.map((seg) => (
                <div key={seg.category} className="flex items-center gap-1.5 text-[11px]">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className={`inline-flex items-center gap-1 ${surface.secondaryText}`}>
                    <AppIcon icon={seg.emoji} className="h-3.5 w-3.5 shrink-0" />
                    <span>{seg.label}</span>
                  </span>
                  <span className={`font-bold tabular-nums ${surface.primaryText}`}>
                    {seg.sharePercent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
              filterCat === 'all' ? surface.pillActive : surface.pillInactive
            }`}
          >
            Semua ({assets.length})
          </button>
          {ASSET_CATEGORIES.filter((cat) => assets.some((a) => a.category === cat.id)).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilterCat(cat.id)}
              className={`inline-flex items-center gap-1.5 min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
                filterCat === cat.id ? surface.pillActive : surface.pillInactive
              }`}
            >
              <AppIcon icon={cat.emoji} className="h-3.5 w-3.5 shrink-0" />
              <span>{cat.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Asset List */}
        {filteredAssets.length === 0 ? (
          <div className={`rounded-[24px] border p-6 text-center ${cardClass}`}>
            <p className={`text-sm font-bold ${surface.primaryText}`}>Belum ada aset tercatat</p>
            <p className={`mt-1 text-xs ${surface.secondaryText}`}>
              Catat emas, reksa dana, deposito, properti, atau kendaraanmu di sini.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-saku-lime px-5 text-xs font-extrabold text-[var(--saku-accent-fg)]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Tambah Aset Pertama</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredAssets.map((asset) => {
              const catMeta = getAssetCategoryMeta(asset.category);
              const stats = computeAssetItemStats(asset);
              return (
                <div
                  key={asset.id}
                  data-testid={`asset-card-${asset.id}`}
                  className={`rounded-[22px] border p-4 ${cardClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                          surface.isDarkSheet ? 'bg-white/[0.08] text-white' : 'bg-[#F3F4F0] text-neutral-800'
                        }`}
                      >
                        <AppIcon icon={asset.emoji} fallback="gem" className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-extrabold ${surface.primaryText}`}>
                          {asset.name}
                        </p>
                        <p className={`truncate text-xs ${surface.secondaryText}`}>
                          {catMeta.label}
                          {asset.quantityLabel ? ` · ${asset.quantityLabel}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className={`text-sm font-extrabold tabular-nums ${surface.primaryText}`}>
                        {mask(formatIDR(asset.currentValue))}
                      </p>
                      <p
                        className={`text-[11px] font-bold tabular-nums ${
                          stats.isGain ? 'text-[#16A34A]' : 'text-[#F26D6D]'
                        }`}
                      >
                        {isBalanceHidden
                          ? '••••'
                          : `${stats.gainAmount >= 0 ? '+' : ''}${formatIDR(stats.gainAmount)} (${
                              stats.gainPercent >= 0 ? '+' : ''
                            }${stats.gainPercent}%)`}
                      </p>
                    </div>
                  </div>

                  {asset.note && (
                    <p className={`mt-2 text-xs ${surface.secondaryText}`}>{asset.note}</p>
                  )}

                  <div
                    className={`mt-3 flex items-center justify-between gap-2 border-t pt-2.5 ${
                      surface.isDarkSheet ? 'border-white/[0.08]' : 'border-neutral-100'
                    }`}
                  >
                    <span className={`text-[11px] tabular-nums ${surface.secondaryText}`}>
                      Modal: {mask(formatIDR(asset.purchaseValue))}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(asset)}
                        aria-label={`Ubah nilai ${asset.name}`}
                        className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors ${
                          surface.isDarkSheet
                            ? 'bg-white/10 text-white hover:bg-white/15'
                            : 'bg-neutral-100 text-neutral-900 hover:bg-neutral-200'
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Update Nilai</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteAsset(asset.id)}
                        aria-label={`Hapus aset ${asset.name}`}
                        className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                          surface.isDarkSheet
                            ? 'text-white/50 hover:bg-red-500/15 hover:text-[#F26D6D]'
                            : 'text-neutral-400 hover:bg-red-50 hover:text-red-600'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Asset Modal */}
      <SubScreenSheetModal
        isOpen={modalOpen}
        title={editingAsset ? 'Perbarui Nilai Aset' : 'Tambah Aset Baru'}
        theme={theme}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4 pb-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {ASSET_ICON_KEYS.map((iconKey) => (
              <button
                key={iconKey}
                type="button"
                onClick={() => setEmoji(iconKey)}
                aria-label={`Pilih ikon ${ICON_KEY_LABELS[iconKey]}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  emoji === iconKey
                    ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                    : surface.isDarkSheet
                      ? 'bg-white/[0.08] text-white/80'
                      : 'bg-[#F3F4F0] text-neutral-700'
                }`}
              >
                <AppIcon icon={iconKey} className="h-5 w-5" />
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="asset-name-input" className={`mb-1 block text-xs font-semibold ${surface.secondaryText}`}>
              Nama Aset
            </label>
            <input
              id="asset-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFormError('');
              }}
              placeholder="Mis. Emas Antam 10 gr / Saham BBCA"
              className={`h-11 w-full rounded-xl border px-3 text-sm focus:outline-none ${inputClass}`}
            />
          </div>

          <div>
            <label htmlFor="asset-category-trigger" className={`mb-1 block text-xs font-semibold ${surface.secondaryText}`}>
              Kategori Aset
            </label>
            <BottomSelectTrigger
              id="asset-category-trigger"
              testId="asset-category-select"
              ariaLabel="Pilih kategori aset"
              icon={selectedCatMeta.emoji}
              label={selectedCatMeta.label}
              theme={surface.isDarkSheet ? 'dark' : 'light'}
              onClick={() => setCategoryPickerOpen(true)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="asset-purchase-input" className={`mb-1 block text-xs font-semibold ${surface.secondaryText}`}>
                Nilai Beli / Modal (Rp)
              </label>
              <input
                id="asset-purchase-input"
                type="text"
                inputMode="numeric"
                value={purchaseText}
                onChange={(e) => setPurchaseText(e.target.value.replace(/\D/g, ''))}
                placeholder="Mis. 5000000"
                className={`h-11 w-full rounded-xl border px-3 text-sm tabular-nums focus:outline-none ${inputClass}`}
              />
            </div>

            <div>
              <label htmlFor="asset-current-input" className={`mb-1 block text-xs font-semibold ${surface.secondaryText}`}>
                Nilai Sekarang (Rp)
              </label>
              <input
                id="asset-current-input"
                type="text"
                inputMode="numeric"
                value={currentText}
                onChange={(e) => {
                  setCurrentText(e.target.value.replace(/\D/g, ''));
                  setFormError('');
                }}
                placeholder="Mis. 5650000"
                className={`h-11 w-full rounded-xl border px-3 text-sm tabular-nums focus:outline-none ${inputClass}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="asset-qty-input" className={`mb-1 block text-xs font-semibold ${surface.secondaryText}`}>
                Satuan / Unit (opsional)
              </label>
              <input
                id="asset-qty-input"
                type="text"
                value={quantityLabel}
                onChange={(e) => setQuantityLabel(e.target.value)}
                placeholder="Mis. 10 gr / 5 lot"
                className={`h-11 w-full rounded-xl border px-3 text-sm focus:outline-none ${inputClass}`}
              />
            </div>

            <div>
              <label htmlFor="asset-note-input" className={`mb-1 block text-xs font-semibold ${surface.secondaryText}`}>
                Catatan (opsional)
              </label>
              <input
                id="asset-note-input"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Simpan di..."
                className={`h-11 w-full rounded-xl border px-3 text-sm focus:outline-none ${inputClass}`}
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-[#F26D6D]">
              {formError}
            </p>
          )}

          <button
            type="submit"
            data-testid="asset-save-btn"
            className="flex h-12 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98]"
          >
            {editingAsset ? 'Simpan Perubahan' : 'Simpan Aset'}
          </button>
        </form>
      </SubScreenSheetModal>

      <BottomSelectModal
        isOpen={modalOpen && categoryPickerOpen}
        title="Pilih Kategori Aset"
        subtitle="Kelompokkan aset untuk analisis kekayaan bersih"
        selectedValue={category}
        theme={surface.isDarkSheet ? 'dark' : 'light'}
        testId="asset-category-picker-modal"
        options={ASSET_CATEGORIES.map((c) => ({
          value: c.id,
          label: c.label,
          icon: c.emoji,
        }))}
        onSelect={(val) => {
          const cat = val as AssetCategory;
          setCategory(cat);
          setEmoji(getAssetCategoryMeta(cat).emoji);
        }}
        onClose={() => setCategoryPickerOpen(false)}
      />
    </SubViewFrame>
  );
}

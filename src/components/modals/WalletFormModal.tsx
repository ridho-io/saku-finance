import { Crop, ImagePlus, Images, Palette, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useMountOnOpen } from '../../hooks/useMountOnOpen';
import type {
  Wallet,
  WalletCardBadge,
  WalletCardCustomization,
  WalletCardDesignId,
  WalletCardPattern,
  WalletPhotoOverlayMode,
  WalletType,
} from '../../types/finance';
import {
  getCardTemplateById,
  WALLET_CARD_TEMPLATES,
  type WalletCardTemplate,
} from '../../utils/cardTemplates';
import {
  findWalletThemeByGradient,
  getWalletCardDesignPreset,
  resolveWalletGradient,
  WALLET_THEMES,
  type WalletFormInput,
} from '../../utils/walletDeck';
import { triggerHaptic } from '../../utils/haptics';
import { ICON_KEY_LABELS, WALLET_ICON_KEYS } from '../../utils/iconRegistry';
import { AppIcon } from '../shared/AppIcon';
import { CardTemplateThumbnail, WalletCardSurface } from '../wallets/WalletCardSurface';

const CardDesignPickerModal = lazy(() =>
  import('./CardDesignPickerModal').then((m) => ({ default: m.CardDesignPickerModal }))
);
const CardPhotoCropModal = lazy(() =>
  import('./CardPhotoCropModal').then((m) => ({ default: m.CardPhotoCropModal }))
);

interface WalletFormModalProps {
  isOpen: boolean;
  editingWallet: Wallet | null;
  initialTab?: 'info' | 'design';
  canDelete: boolean;
  onClose: () => void;
  onSave: (input: WalletFormInput, editingId?: string) => void;
  onDelete: (walletId: string) => void;
}

const WALLET_TYPE_OPTIONS: Array<{ id: WalletType; label: string }> = [
  { id: 'bank', label: 'Bank' },
  { id: 'ewallet', label: 'E-Wallet' },
  { id: 'cash', label: 'Tunai' },
  { id: 'card', label: 'Kartu' },
  { id: 'credit', label: 'Kredit' },
];

const PATTERN_OPTIONS: Array<{ id: WalletCardPattern; label: string }> = [
  { id: 'none', label: 'Polos' },
  { id: 'waves', label: 'Ombak' },
  { id: 'stripes', label: 'Garis' },
  { id: 'dots', label: 'Titik' },
  { id: 'mesh', label: 'Mesh' },
];

const BADGE_OPTIONS: Array<{ id: WalletCardBadge; label: string }> = [
  { id: 'none', label: 'Kosong' },
  { id: 'GPN', label: 'GPN' },
  { id: 'VISA', label: 'VISA' },
  { id: 'Mastercard', label: 'MC' },
  { id: 'QRIS', label: 'QRIS' },
  { id: 'AMEX', label: 'AMEX' },
  { id: 'JCB', label: 'JCB' },
];

const CUSTOM_GRADIENT_SWATCHES: Array<{ start: string; end: string; text: 'light' | 'dark' }> = [
  { start: '#1F2937', end: '#0B1120', text: 'light' },
  { start: '#14532D', end: '#052E16', text: 'light' },
  { start: '#7C2D12', end: '#431407', text: 'light' },
  { start: '#4C1D95', end: '#1E1B4B', text: 'light' },
  { start: '#831843', end: '#4A044E', text: 'light' },
  { start: '#FDE68A', end: '#D97706', text: 'dark' },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca gambar'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export function WalletFormModal({
  isOpen,
  editingWallet,
  initialTab = 'info',
  canDelete,
  onClose,
  onSave,
  onDelete,
}: WalletFormModalProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'design'>(initialTab);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [balanceText, setBalanceText] = useState('0');
  const [creditLimitText, setCreditLimitText] = useState('10000000');
  const [statementDayText, setStatementDayText] = useState('20');
  const [dueDayText, setDueDayText] = useState('5');
  const [themeId, setThemeId] = useState(WALLET_THEMES[0].id);
  const [emoji, setEmoji] = useState(WALLET_THEMES[0].defaultEmoji);
  const [cardDesign, setCardDesign] = useState<WalletCardDesignId>('default');
  const [cardCustom, setCardCustom] = useState<WalletCardCustomization>({
    colorStart: '#1F2937',
    colorEnd: '#0B1120',
    pattern: 'mesh',
    showChip: true,
    showContactless: true,
    networkBadge: 'VISA',
  });
  const [textColorOverride, setTextColorOverride] = useState<'light' | 'dark'>('light');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [designPickerOpen, setDesignPickerOpen] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropSourceImage, setCropSourceImage] = useState<string | null>(null);
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mountDesignPicker = useMountOnOpen(designPickerOpen);
  const mountCropModal = useMountOnOpen(cropModalOpen);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setErrorMsg('');
    setConfirmDelete(false);
    setDesignPickerOpen(false);
    setCropModalOpen(false);
    setCropSourceImage(null);
    if (editingWallet) {
      const matchedTheme = findWalletThemeByGradient(editingWallet.cardGradient);
      const design = editingWallet.cardDesign ?? 'default';
      const preset = getWalletCardDesignPreset(design);
      const defaultTplId =
        editingWallet.cardCustom?.cardTemplateId ??
        (design === 'default' ? 'default-saku' : design === 'custom' ? 'custom-bebas' : undefined);
      setName(editingWallet.name);
      setType(editingWallet.type);
      setBalanceText(String(editingWallet.balance));
      setCreditLimitText(
        editingWallet.creditLimit !== undefined ? String(editingWallet.creditLimit) : '10000000'
      );
      setStatementDayText(
        editingWallet.statementDay !== undefined ? String(editingWallet.statementDay) : '20'
      );
      setDueDayText(editingWallet.dueDay !== undefined ? String(editingWallet.dueDay) : '5');
      setThemeId(matchedTheme.id);
      setEmoji(editingWallet.emoji);
      setCardDesign(design);
      setTextColorOverride(editingWallet.textColor);
      setOriginalPhotoUrl(editingWallet.cardCustom?.customImage ?? null);
      setCardCustom({
        cardTemplateId: defaultTplId,
        colorStart: editingWallet.cardCustom?.colorStart ?? '#1F2937',
        colorEnd: editingWallet.cardCustom?.colorEnd ?? '#0B1120',
        pattern: editingWallet.cardCustom?.pattern ?? preset.defaultPattern,
        showChip: editingWallet.cardCustom?.showChip ?? preset.showChip,
        showContactless: editingWallet.cardCustom?.showContactless ?? preset.showContactless,
        networkBadge: editingWallet.cardCustom?.networkBadge ?? preset.defaultBadge,
        customImage: editingWallet.cardCustom?.customImage,
        imageOverlayOpacity: editingWallet.cardCustom?.imageOverlayOpacity ?? 0.24,
        photoOverlayMode: editingWallet.cardCustom?.photoOverlayMode ?? 'balance-only',
      });
    } else {
      setName('');
      setType('bank');
      setBalanceText('0');
      setCreditLimitText('10000000');
      setStatementDayText('20');
      setDueDayText('5');
      setThemeId('cobalt');
      setEmoji('card');
      setCardDesign('default');
      setTextColorOverride('light');
      setOriginalPhotoUrl(null);
      setCardCustom({
        cardTemplateId: 'default-saku',
        colorStart: '#1F2937',
        colorEnd: '#0B1120',
        pattern: 'mesh',
        showChip: true,
        showContactless: true,
        networkBadge: 'VISA',
        imageOverlayOpacity: 0.24,
        photoOverlayMode: 'balance-only',
      });
    }
  }, [isOpen, editingWallet, initialTab]);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen || cropModalOpen || designPickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, cropModalOpen, designPickerOpen, onClose]);

  const activeTheme = WALLET_THEMES.find((t) => t.id === themeId) ?? WALLET_THEMES[0];
  const parsedBalance = balanceText.trim() === '' ? 0 : Number(balanceText.replace(/\D/g, ''));
  const parsedCreditLimit =
    creditLimitText.trim() === '' ? 0 : Number(creditLimitText.replace(/\D/g, ''));
  const parsedStatementDay = Number(statementDayText.replace(/\D/g, ''));
  const parsedDueDay = Number(dueDayText.replace(/\D/g, ''));

  const isHexLight = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 155;
  };

  const handleSelectTemplate = (tpl: WalletCardTemplate) => {
    setCardDesign(tpl.baseDesign);
    if (tpl.id === 'default-saku') {
      setTextColorOverride(activeTheme.textColor);
      setCardCustom((prev) => ({
        ...prev,
        cardTemplateId: 'default-saku',
        customImage: undefined,
        pattern: 'none',
        showChip: false,
        showContactless: false,
        networkBadge: 'none',
      }));
    } else if (tpl.id === 'custom-bebas') {
      const startHex = cardCustom.colorStart || '#1F2937';
      setTextColorOverride(isHexLight(startHex) ? 'dark' : 'light');
      setCardCustom((prev) => ({
        ...prev,
        cardTemplateId: 'custom-bebas',
        colorStart: prev.colorStart || '#1F2937',
        colorEnd: prev.colorEnd || '#0B1120',
        pattern: prev.pattern === 'none' ? 'mesh' : prev.pattern || 'mesh',
        showChip: true,
        showContactless: true,
        networkBadge: prev.networkBadge === 'none' ? 'VISA' : prev.networkBadge || 'VISA',
      }));
    } else {
      setTextColorOverride(tpl.textColor);
      setCardCustom((prev) => ({
        ...prev,
        cardTemplateId: tpl.id,
        customImage: undefined,
        pattern: tpl.pattern,
        showChip: tpl.showChip,
        showContactless: tpl.showContactless,
        networkBadge: tpl.networkBadge,
      }));
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setOriginalPhotoUrl(dataUrl);
      setCropSourceImage(dataUrl);
      setCropModalOpen(true);
      setErrorMsg('');
    } catch {
      setErrorMsg('Gagal memuat gambar latar kartu.');
    }
  };

  const handleOpenExistingPhotoEditor = () => {
    const src = originalPhotoUrl || cardCustom.customImage;
    if (!src) return;
    setCropSourceImage(src);
    setCropModalOpen(true);
  };

  const activeTemplateId =
    cardCustom.cardTemplateId ??
    (cardDesign === 'default' ? 'default-saku' : cardDesign === 'custom' ? 'custom-bebas' : undefined);
  const activeTemplate = useMemo(
    () => getCardTemplateById(activeTemplateId),
    [activeTemplateId]
  );
  const hasActiveOfficialArtwork = Boolean(!cardCustom.customImage && activeTemplate?.imageUrl);

  const previewWallet: Wallet = useMemo(() => {
    const resolvedGradient = resolveWalletGradient({
      themeGradient: activeTheme.cardGradient,
      cardDesign,
      cardCustom,
    });
    const resolvedTextColor =
      cardDesign === 'default' ? activeTheme.textColor : textColorOverride;

    return {
      id: editingWallet?.id ?? 'preview',
      name: name.trim() || 'Nama Dompet Baru',
      shortName: name.trim() || 'Dompet',
      type,
      balance: Number.isFinite(parsedBalance) ? parsedBalance : 0,
      accentColor: activeTheme.accentColor,
      cardGradient: resolvedGradient,
      textColor: resolvedTextColor,
      monthlyIn: editingWallet?.monthlyIn ?? 0,
      monthlyOut: editingWallet?.monthlyOut ?? 0,
      emoji,
      cardDesign,
      cardCustom,
      ...(type === 'credit'
        ? {
            creditLimit: Number.isFinite(parsedCreditLimit) ? parsedCreditLimit : 0,
            statementDay:
              Number.isFinite(parsedStatementDay) && parsedStatementDay >= 1 && parsedStatementDay <= 31
                ? parsedStatementDay
                : 20,
            dueDay:
              Number.isFinite(parsedDueDay) && parsedDueDay >= 1 && parsedDueDay <= 31
                ? parsedDueDay
                : 5,
          }
        : {}),
    };
  }, [
    activeTheme,
    cardCustom,
    cardDesign,
    editingWallet,
    emoji,
    name,
    parsedBalance,
    parsedCreditLimit,
    parsedDueDay,
    parsedStatementDay,
    textColorOverride,
    type,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      triggerHaptic('warning');
      setActiveTab('info');
      setErrorMsg('Nama dompet wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      triggerHaptic('warning');
      setActiveTab('info');
      setErrorMsg(
        type === 'credit'
          ? 'Masukkan nominal tagihan berjalan yang valid.'
          : 'Masukkan nominal saldo yang valid.'
      );
      return;
    }
    if (type === 'credit') {
      if (!Number.isFinite(parsedCreditLimit) || parsedCreditLimit < 0) {
        triggerHaptic('warning');
        setActiveTab('info');
        setErrorMsg('Masukkan nominal limit kartu kredit yang valid.');
        return;
      }
      if (!Number.isInteger(parsedStatementDay) || parsedStatementDay < 1 || parsedStatementDay > 31) {
        triggerHaptic('warning');
        setActiveTab('info');
        setErrorMsg('Tanggal cetak tagihan harus antara 1 sampai 31.');
        return;
      }
      if (!Number.isInteger(parsedDueDay) || parsedDueDay < 1 || parsedDueDay > 31) {
        triggerHaptic('warning');
        setActiveTab('info');
        setErrorMsg('Tanggal jatuh tempo harus antara 1 sampai 31.');
        return;
      }
    }

    onSave(
      {
        name: name.trim(),
        shortName: name.trim(),
        type,
        balance: parsedBalance,
        themeId,
        cardNumberLast4: '',
        emoji,
        cardDesign,
        cardCustom,
        textColorOverride: cardDesign === 'default' ? activeTheme.textColor : textColorOverride,
        ...(type === 'credit'
          ? {
              creditLimit: parsedCreditLimit,
              statementDay: parsedStatementDay,
              dueDay: parsedDueDay,
            }
          : {}),
      },
      editingWallet?.id
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-form-title"
          data-testid="wallet-form-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            className="relative z-10 flex h-[100dvh] sm:h-[90dvh] sm:max-h-[820px] w-full max-w-md flex-col overflow-hidden rounded-none sm:rounded-[30px] border-0 sm:border sm:border-white/10 bg-[#14170F] text-white shadow-2xl pt-safe"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-2.5 pb-1.5 shrink-0">
              <div>
                <h2 id="wallet-form-title" className="text-base font-bold tracking-tight">
                  {editingWallet ? 'Ubah dompet & kartu' : 'Tambah dompet'}
                </h2>
                <p className="text-[11px] text-white/55">
                  Rasio kartu asli 85,6 × 53,98 mm
                </p>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup form dompet"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Live ISO CR-80 Card Preview (sized so footer fits on 1 line & bottom scroll stays spacious) */}
            <div className="px-5 pb-2 shrink-0">
              <div
                data-testid="wallet-form-card-preview"
                className="mx-auto w-full max-w-[272px] sm:max-w-[290px] aspect-[85.6/53.98] overflow-hidden rounded-[18px] shadow-[0_12px_28px_rgba(0,0,0,0.45)] ring-1 ring-inset ring-white/20"
              >
                <WalletCardSurface wallet={previewWallet} compact />
              </div>
            </div>

            {/* White Bottom Form Body */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-t-[26px] bg-white text-neutral-900"
            >
              {/* Tabs: Desain Kartu | Info & Saldo */}
              <div className="px-5 pt-2.5 pb-1.5 shrink-0">
                <div className="grid grid-cols-2 gap-1 rounded-full bg-neutral-100 p-1">
                  <button
                    type="button"
                    data-testid="wallet-form-tab-design"
                    onClick={() => setActiveTab('design')}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors ${
                      activeTab === 'design'
                        ? 'bg-[#0E1109] text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>Desain kartu</span>
                  </button>
                  <button
                    type="button"
                    data-testid="wallet-form-tab-info"
                    onClick={() => setActiveTab('info')}
                    className={`flex h-9 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      activeTab === 'info'
                        ? 'bg-[#0E1109] text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <span>Info &amp; Saldo</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Tab Content */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 py-2.5 pb-6 space-y-4">
                {activeTab === 'design' ? (
                  <>
                    {/* Gambar kartu section matching Screenshot_20261205-161417 */}
                    <div className="space-y-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadImage}
                        data-testid="card-photo-file-input"
                        className="hidden"
                      />

                      <span className="block text-sm font-semibold text-neutral-800">
                        Gambar kartu
                      </span>

                      {cardCustom.customImage ? (
                        <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-neutral-700">
                              Foto latar kustom aktif
                            </span>
                            <button
                              type="button"
                              data-testid="open-card-design-picker-btn"
                              onClick={() => {
                                triggerHaptic('tap');
                                setDesignPickerOpen(true);
                              }}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white border border-neutral-200 px-3 text-[11px] font-bold text-neutral-800 hover:bg-neutral-100"
                            >
                              <Images className="h-3.5 w-3.5" />
                              <span>Pilih desain</span>
                            </button>
                          </div>

                          <div>
                            <span className="block text-xs font-semibold text-neutral-600 mb-1.5">
                              Tampilan di atas foto
                            </span>
                            <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-200/70 p-1">
                              {(
                                [
                                  { id: 'balance-only', label: 'Hanya Saldo' },
                                  { id: 'photo-only', label: 'Foto Murni' },
                                  { id: 'full', label: 'Lengkap' },
                                ] as Array<{ id: WalletPhotoOverlayMode; label: string }>
                              ).map((mode) => {
                                const active =
                                  (cardCustom.photoOverlayMode ?? 'balance-only') === mode.id;
                                return (
                                  <button
                                    key={mode.id}
                                    type="button"
                                    data-testid={`wallet-photo-mode-${mode.id}`}
                                    onClick={() =>
                                      setCardCustom((prev) => ({
                                        ...prev,
                                        photoOverlayMode: mode.id,
                                      }))
                                    }
                                    className={`h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                                      active
                                        ? 'bg-neutral-900 text-white'
                                        : 'text-neutral-600 hover:text-neutral-900'
                                    }`}
                                  >
                                    {mode.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={handleOpenExistingPhotoEditor}
                              data-testid="card-photo-edit-btn"
                              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-bold text-neutral-800 hover:bg-neutral-100"
                            >
                              <Crop className="h-3.5 w-3.5" />
                              <span>Atur Foto</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-bold text-neutral-800 hover:bg-neutral-100"
                            >
                              <ImagePlus className="h-3.5 w-3.5" />
                              <span>Ganti</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOriginalPhotoUrl(null);
                                setCardCustom((prev) => ({
                                  ...prev,
                                  customImage: undefined,
                                  pattern: 'mesh',
                                }));
                              }}
                              data-testid="card-photo-remove-btn"
                              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-600 hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>

                          {(cardCustom.photoOverlayMode ?? 'balance-only') !== 'photo-only' && (
                            <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-200/70 p-1">
                              <button
                                type="button"
                                onClick={() => setTextColorOverride('light')}
                                className={`h-8 rounded-lg text-[11px] font-semibold ${
                                  textColorOverride === 'light'
                                    ? 'bg-neutral-900 text-white'
                                    : 'text-neutral-600'
                                }`}
                              >
                                Teks Putih
                              </button>
                              <button
                                type="button"
                                onClick={() => setTextColorOverride('dark')}
                                className={`h-8 rounded-lg text-[11px] font-semibold ${
                                  textColorOverride === 'dark'
                                    ? 'bg-neutral-900 text-white'
                                    : 'text-neutral-600'
                                }`}
                              >
                                Teks Hitam
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            data-testid="card-photo-upload-btn"
                            aria-label="Unggah gambar kartu custom"
                            className="flex h-14 w-24 items-center justify-center rounded-2xl border border-neutral-200 bg-white text-neutral-800 shadow-2xs transition-all hover:bg-neutral-50 active:scale-[0.98]"
                          >
                            <Upload className="h-5 w-5" />
                          </button>

                          <p className="text-xs leading-relaxed text-neutral-500">
                            Rasio kartu bank asli (1,586 : 1). Minimal 632 &times; 398 px, disimpan
                            1260 &times; 794 px.
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              data-testid="open-card-design-picker-btn"
                              onClick={() => {
                                triggerHaptic('tap');
                                setDesignPickerOpen(true);
                              }}
                              className="inline-flex h-10 items-center gap-2 rounded-full bg-neutral-100 px-4 text-xs font-bold text-neutral-900 transition-colors hover:bg-neutral-200 active:scale-[0.98]"
                            >
                              <Images className="h-4 w-4 text-neutral-800" />
                              <span>Pilih desain</span>
                            </button>

                            <span className="text-[11px] font-semibold text-neutral-500">
                              {WALLET_CARD_TEMPLATES.length}+ template resmi
                            </span>
                          </div>

                          <p className="text-xs leading-relaxed text-neutral-500">
                            Foto memenuhi kartu. Geser dan zoom saat memotong.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Active Official / E-Wallet Template Summary */}
                    {activeTemplate &&
                      activeTemplate.id !== 'default-saku' &&
                      activeTemplate.id !== 'custom-bebas' &&
                      !cardCustom.customImage && (
                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-16 shrink-0">
                              <CardTemplateThumbnail template={activeTemplate} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-neutral-900">
                                {activeTemplate.label}
                              </p>
                              <p className="truncate text-[11px] text-neutral-500">
                                {activeTemplate.tierLabel || activeTemplate.subtitle || 'Desain kartu'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid="card-template-reset-btn"
                            onClick={() => {
                              const def = getCardTemplateById('default-saku');
                              if (def) handleSelectTemplate(def);
                            }}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 text-[11px] font-bold text-neutral-700 hover:bg-neutral-100"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Default</span>
                          </button>
                        </div>
                      )}

                    {/* Default theme color swatches */}
                    {cardDesign === 'default' && !cardCustom.customImage && (
                      <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/80 px-3.5 py-3">
                        <span className="block text-xs font-semibold text-neutral-600 mb-2">
                          Warna kartu default
                        </span>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {WALLET_THEMES.map((t) => {
                            const active = t.id === themeId;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                data-testid={`default-color-${t.id}`}
                                onClick={() => {
                                  setThemeId(t.id);
                                  setTextColorOverride(t.textColor);
                                }}
                                aria-label={`Warna ${t.label}`}
                                aria-pressed={active}
                                style={{ background: t.cardGradient }}
                                className={`h-8 w-8 rounded-full transition-transform ${
                                  active
                                    ? 'scale-110 ring-2 ring-neutral-900 ring-offset-2'
                                    : 'opacity-85 hover:opacity-100'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Custom ('Bebas') Studio Controls */}
                    {cardDesign === 'custom' &&
                      activeTemplateId === 'custom-bebas' &&
                      !cardCustom.customImage && (
                        <div className="space-y-3.5 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-3.5">
                          <div>
                            <span className="block text-xs font-semibold text-neutral-600 mb-2">
                              Warna bebas
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              {CUSTOM_GRADIENT_SWATCHES.map((swatch, idx) => {
                                const selected =
                                  cardCustom.colorStart === swatch.start &&
                                  cardCustom.colorEnd === swatch.end;
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      setCardCustom((prev) => ({
                                        ...prev,
                                        colorStart: swatch.start,
                                        colorEnd: swatch.end,
                                      }));
                                      setTextColorOverride(swatch.text);
                                    }}
                                    aria-label={`Kombinasi warna ${idx + 1}`}
                                    style={{
                                      background: `linear-gradient(135deg, ${swatch.start}, ${swatch.end})`,
                                    }}
                                    className={`h-8 w-8 rounded-full ${
                                      selected ? 'ring-2 ring-neutral-900 ring-offset-2' : ''
                                    }`}
                                  />
                                );
                              })}
                            </div>

                            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                              <label className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium">
                                <span>Warna 1</span>
                                <input
                                  type="color"
                                  value={cardCustom.colorStart || '#1F2937'}
                                  onChange={(e) =>
                                    setCardCustom((prev) => ({
                                      ...prev,
                                      colorStart: e.target.value,
                                    }))
                                  }
                                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                                />
                              </label>
                              <label className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium">
                                <span>Warna 2</span>
                                <input
                                  type="color"
                                  value={cardCustom.colorEnd || '#0B1120'}
                                  onChange={(e) =>
                                    setCardCustom((prev) => ({
                                      ...prev,
                                      colorEnd: e.target.value,
                                    }))
                                  }
                                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                                />
                              </label>
                            </div>
                          </div>

                          <div>
                            <span className="block text-xs font-semibold text-neutral-600 mb-1.5">
                              Pola kartu
                            </span>
                            <div className="grid grid-cols-5 gap-1 rounded-xl bg-neutral-200/70 p-1">
                              {PATTERN_OPTIONS.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  data-testid={`custom-pattern-${p.id}`}
                                  onClick={() =>
                                    setCardCustom((prev) => ({ ...prev, pattern: p.id }))
                                  }
                                  className={`h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                                    (cardCustom.pattern ?? 'mesh') === p.id
                                      ? 'bg-neutral-900 text-white'
                                      : 'text-neutral-600 hover:text-neutral-900'
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-200/70 p-1">
                            <button
                              type="button"
                              onClick={() => setTextColorOverride('light')}
                              className={`h-8 rounded-lg text-[11px] font-semibold ${
                                textColorOverride === 'light'
                                  ? 'bg-neutral-900 text-white'
                                  : 'text-neutral-600'
                              }`}
                            >
                              Teks Putih
                            </button>
                            <button
                              type="button"
                              onClick={() => setTextColorOverride('dark')}
                              className={`h-8 rounded-lg text-[11px] font-semibold ${
                                textColorOverride === 'dark'
                                  ? 'bg-neutral-900 text-white'
                                  : 'text-neutral-600'
                              }`}
                            >
                              Teks Hitam
                            </button>
                          </div>
                        </div>
                      )}

                    {/* Chip, Contactless, & Network Badge (only for synthetic/custom gradient cards, not official card images) */}
                    {cardDesign !== 'default' &&
                      !hasActiveOfficialArtwork &&
                      (!cardCustom.customImage ||
                        cardDesign !== 'custom' ||
                        cardCustom.photoOverlayMode === 'full') && (
                        <div className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(cardCustom.showChip)}
                                onChange={(e) =>
                                  setCardCustom((prev) => ({ ...prev, showChip: e.target.checked }))
                                }
                                className="h-4 w-4 rounded accent-neutral-900"
                              />
                              <span>Tampilkan Chip EMV</span>
                            </label>
                            <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(cardCustom.showContactless)}
                                onChange={(e) =>
                                  setCardCustom((prev) => ({
                                    ...prev,
                                    showContactless: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 rounded accent-neutral-900"
                              />
                              <span>Ikon NFC</span>
                            </label>
                          </div>

                          <div>
                            <span className="block text-xs font-semibold text-neutral-500 mb-1.5">
                              Lencana jaringan kartu
                            </span>
                            <div className="flex flex-wrap gap-1 rounded-xl bg-neutral-100 p-1">
                              {BADGE_OPTIONS.map((b) => (
                                <button
                                  key={b.id}
                                  type="button"
                                  data-testid={`card-badge-${b.id}`}
                                  onClick={() =>
                                    setCardCustom((prev) => ({ ...prev, networkBadge: b.id }))
                                  }
                                  className={`h-8 flex-1 min-w-[46px] rounded-lg px-2 text-[11px] font-bold transition-colors ${
                                    (cardCustom.networkBadge ?? 'none') === b.id
                                      ? 'bg-neutral-900 text-white'
                                      : 'text-neutral-600 hover:text-neutral-900'
                                  }`}
                                >
                                  {b.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                  </>
                ) : (
                  <>
                    {/* Type Segmented Selector */}
                    <div>
                      <span className="block text-xs font-semibold text-neutral-500 mb-1.5">
                        Jenis dompet
                      </span>
                      <div className="grid grid-cols-5 gap-1 rounded-xl bg-neutral-100 p-1">
                        {WALLET_TYPE_OPTIONS.map((opt) => {
                          const active = type === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`wallet-type-opt-${opt.id}`}
                              onClick={() => {
                                setType(opt.id);
                                if (errorMsg) setErrorMsg('');
                              }}
                              className={`h-9 rounded-lg px-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                active
                                  ? 'bg-neutral-900 text-white shadow-2xs'
                                  : 'text-neutral-600 hover:text-neutral-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Wallet Name */}
                    <div>
                      <label
                        htmlFor="wallet-name-input"
                        className="block text-xs font-semibold text-neutral-500 mb-1"
                      >
                        {type === 'credit' ? 'Nama kartu kredit' : 'Nama dompet'}
                      </label>
                      <input
                        id="wallet-name-input"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder={
                          type === 'credit'
                            ? 'Mis. BCA Everyday Card / Jenius CC'
                            : 'Mis. Mandiri Debit Gold'
                        }
                        className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Balance / Current CC Bill */}
                    <div>
                      <label
                        htmlFor="wallet-balance-input"
                        className="block text-xs font-semibold text-neutral-500 mb-1"
                      >
                        {type === 'credit' ? 'Tagihan berjalan saat ini (Rp)' : 'Saldo dompet (Rp)'}
                      </label>
                      <input
                        id="wallet-balance-input"
                        type="text"
                        inputMode="numeric"
                        value={balanceText}
                        onChange={(e) => {
                          setBalanceText(e.target.value.replace(/\D/g, ''));
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder="0"
                        className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm font-bold tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none"
                      />
                      {type === 'credit' && (
                        <p className="mt-1 text-[11px] font-medium text-neutral-500">
                          Isi 0 jika kartu belum memiliki tagihan terpakai. Pengeluaran akan menambah tagihan dan mengurangi sisa limit.
                        </p>
                      )}
                    </div>

                    {type === 'credit' && (
                      <div className="space-y-3 rounded-2xl border border-neutral-200/90 bg-neutral-50/80 p-3.5">
                        <div>
                          <label
                            htmlFor="wallet-credit-limit-input"
                            className="block text-xs font-semibold text-neutral-600 mb-1"
                          >
                            Limit kartu kredit (Rp)
                          </label>
                          <input
                            id="wallet-credit-limit-input"
                            data-testid="wallet-credit-limit-input"
                            type="text"
                            inputMode="numeric"
                            value={creditLimitText}
                            onChange={(e) => {
                              setCreditLimitText(e.target.value.replace(/\D/g, ''));
                              if (errorMsg) setErrorMsg('');
                            }}
                            placeholder="10000000"
                            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-bold tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor="wallet-statement-day-input"
                              className="block text-xs font-semibold text-neutral-600 mb-1"
                            >
                              Tgl cetak (1–31)
                            </label>
                            <input
                              id="wallet-statement-day-input"
                              data-testid="wallet-statement-day-input"
                              type="text"
                              inputMode="numeric"
                              maxLength={2}
                              value={statementDayText}
                              onChange={(e) => {
                                setStatementDayText(e.target.value.replace(/\D/g, '').slice(0, 2));
                                if (errorMsg) setErrorMsg('');
                              }}
                              placeholder="20"
                              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-bold tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="wallet-due-day-input"
                              className="block text-xs font-semibold text-neutral-600 mb-1"
                            >
                              Jatuh tempo (1–31)
                            </label>
                            <input
                              id="wallet-due-day-input"
                              data-testid="wallet-due-day-input"
                              type="text"
                              inputMode="numeric"
                              maxLength={2}
                              value={dueDayText}
                              onChange={(e) => {
                                setDueDayText(e.target.value.replace(/\D/g, '').slice(0, 2));
                                if (errorMsg) setErrorMsg('');
                              }}
                              placeholder="5"
                              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-bold tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Emoji */}
                    <div>
                      <span className="block text-xs font-semibold text-neutral-500 mb-1.5">
                        Ikon
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {WALLET_ICON_KEYS.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setEmoji(item)}
                            aria-label={`Ikon ${ICON_KEY_LABELS[item] ?? item}`}
                            aria-pressed={emoji === item}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                              emoji === item
                                ? 'bg-neutral-900 text-saku-lime ring-1 ring-neutral-900'
                                : 'bg-neutral-100/80 text-neutral-700 hover:bg-neutral-200/80'
                            }`}
                          >
                            <AppIcon icon={item} className="h-4.5 w-4.5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Sticky Bottom Actions (compact single row to maximize scroll area) */}
              <div className="shrink-0 border-t border-neutral-100 bg-white px-5 pt-2.5 pb-3 pb-safe space-y-2">
                {errorMsg && (
                  <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                    {errorMsg}
                  </p>
                )}

                {editingWallet && canDelete && confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="h-12 flex-1 rounded-full bg-neutral-100 text-xs font-bold text-neutral-700 hover:bg-neutral-200"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingWallet.id);
                        onClose();
                      }}
                      className="h-12 flex-1 rounded-full bg-[#DC2626] text-xs font-bold text-white hover:bg-red-700"
                    >
                      Ya, Hapus Dompet
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    {editingWallet && canDelete && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label="Hapus dompet"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-50 text-[#DC2626] transition-colors hover:bg-red-100 active:scale-95"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    )}

                    <button
                      type="submit"
                      data-testid="wallet-form-submit"
                      className="flex h-12 flex-1 items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-colors hover:bg-saku-lime-hover active:scale-[0.99]"
                    >
                      {editingWallet ? 'Simpan Perubahan' : 'Tambah Dompet'}
                    </button>
                  </div>
                )}
              </div>
            </form>
          </motion.div>

          <Suspense fallback={null}>
            {mountDesignPicker && (
              <CardDesignPickerModal
                isOpen={designPickerOpen}
                walletName={name}
                walletShortName=""
                selectedTemplateId={cardCustom.customImage ? undefined : activeTemplateId}
                onSelectTemplate={handleSelectTemplate}
                onClose={() => setDesignPickerOpen(false)}
              />
            )}

            {mountCropModal && (
              <CardPhotoCropModal
                isOpen={cropModalOpen}
                imageSrc={cropSourceImage}
                initialOverlayOpacity={cardCustom.imageOverlayOpacity ?? 0.24}
                initialTextColor={textColorOverride}
                initialPhotoOverlayMode={cardCustom.photoOverlayMode ?? 'balance-only'}
                onCancel={() => setCropModalOpen(false)}
                onApply={({ croppedDataUrl, overlayOpacity, textColor, photoOverlayMode }) => {
                  setCardDesign('custom');
                  setTextColorOverride(textColor);
                  setCardCustom((prev) => ({
                    ...prev,
                    cardTemplateId: 'custom-bebas',
                    pattern: 'none',
                    showChip: false,
                    showContactless: false,
                    networkBadge: 'none',
                    customImage: croppedDataUrl,
                    imageOverlayOpacity: overlayOpacity,
                    photoOverlayMode,
                  }));
                  setCropModalOpen(false);
                }}
              />
            )}
          </Suspense>
        </div>
      )}
    </AnimatePresence>
  );
}

import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BANK_INSTITUTIONS,
  DIGITAL_BANK_INSTITUTIONS,
  findRecommendedTemplatesForWallet,
  searchCardTemplates,
  type WalletCardTemplate,
} from '../../utils/cardTemplates';
import { triggerHaptic } from '../../utils/haptics';
import { CardTemplateThumbnail } from '../wallets/WalletCardSurface';

interface CardDesignPickerModalProps {
  isOpen: boolean;
  walletName: string;
  walletShortName: string;
  selectedTemplateId?: string;
  onSelectTemplate: (template: WalletCardTemplate) => void;
  onClose: () => void;
}

export function CardDesignPickerModal({
  isOpen,
  walletName,
  walletShortName,
  selectedTemplateId,
  onSelectTemplate,
  onClose,
}: CardDesignPickerModalProps) {
  const [designFilter, setDesignFilter] = useState<'all' | 'bank' | 'digital_bank' | 'ewallet' | 'general'>('all');
  const [institutionFilter, setInstitutionFilter] = useState<string>('all');
  const [templateQuery, setTemplateQuery] = useState('');
  const galleryScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (galleryScrollRef.current) {
      galleryScrollRef.current.scrollTop = 0;
    }
  }, [designFilter, institutionFilter]);

  useEffect(() => {
    if (!isOpen) return;
    setDesignFilter('all');
    setInstitutionFilter('all');
    setTemplateQuery('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, onClose]);

  const recommendedTemplates = useMemo(() => {
    if (templateQuery.trim() || designFilter !== 'all' || institutionFilter !== 'all') return [];
    return findRecommendedTemplatesForWallet(walletName, walletShortName);
  }, [walletName, walletShortName, templateQuery, designFilter, institutionFilter]);

  const filteredTemplates = useMemo(
    () => searchCardTemplates(templateQuery, designFilter, institutionFilter),
    [templateQuery, designFilter, institutionFilter]
  );

  const matchLabel = walletName.trim() || walletShortName.trim();

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-design-picker-title"
          data-testid="card-design-picker-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              triggerHaptic('dismiss');
              onClose();
            }}
            className="fixed inset-0 bg-black/80"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            className="relative z-10 flex h-full max-h-full sm:h-[90dvh] sm:max-h-[840px] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] sm:rounded-[30px] bg-white text-neutral-900 shadow-2xl"
          >
            {/* Mobile drag handle pill */}
            <div className="flex justify-center pt-2.5 pb-1 shrink-0 sm:hidden">
              <span className="h-1 w-10 rounded-full bg-neutral-300" aria-hidden="true" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-2 pb-3 shrink-0">
              <h2
                id="card-design-picker-title"
                className="text-xl font-extrabold tracking-tight text-neutral-900"
              >
                Desain kartu
              </h2>
              <button
                type="button"
                data-testid="card-design-picker-close"
                onClick={() => {
                  triggerHaptic('dismiss');
                  onClose();
                }}
                aria-label="Tutup pilihan desain kartu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Sticky Search + Category + Bank Quick Filters */}
            <div className="shrink-0 border-b border-neutral-100 px-5 pb-3 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={templateQuery}
                  onChange={(e) => setTemplateQuery(e.target.value)}
                  data-testid="card-template-search"
                  placeholder="Cari bank, bank digital, atau e-wallet..."
                  className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 pl-9 pr-4 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'bank', label: 'Bank Resmi' },
                    { id: 'digital_bank', label: 'Bank Digital' },
                    { id: 'ewallet', label: 'E-Wallet & PayLater' },
                    { id: 'general', label: 'Polos & Foto' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`card-filter-${cat.id}`}
                    onClick={() => {
                      setDesignFilter(cat.id);
                      setInstitutionFilter('all');
                    }}
                    className={`h-8 shrink-0 rounded-full px-3 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      designFilter === cat.id
                        ? 'bg-neutral-900 text-white'
                        : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {(designFilter === 'all' || designFilter === 'bank') && !templateQuery.trim() && (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    data-testid="card-inst-all"
                    onClick={() => setInstitutionFilter('all')}
                    className={`h-7 shrink-0 rounded-full border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      institutionFilter === 'all'
                        ? 'border-neutral-900 bg-neutral-900/10 text-neutral-900'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Semua Bank
                  </button>
                  {BANK_INSTITUTIONS.map((inst) => (
                    <button
                      key={inst}
                      type="button"
                      data-testid={`card-inst-${inst.toLowerCase()}`}
                      onClick={() => {
                        setDesignFilter('bank');
                        setInstitutionFilter((prev) => (prev === inst ? 'all' : inst));
                      }}
                      className={`h-7 shrink-0 rounded-full border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        institutionFilter === inst
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {inst}
                    </button>
                  ))}
                </div>
              )}

              {designFilter === 'digital_bank' && !templateQuery.trim() && (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    data-testid="card-digital-inst-all"
                    onClick={() => setInstitutionFilter('all')}
                    className={`h-7 shrink-0 rounded-full border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      institutionFilter === 'all'
                        ? 'border-neutral-900 bg-neutral-900/10 text-neutral-900'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Semua Digital
                  </button>
                  {DIGITAL_BANK_INSTITUTIONS.map((inst) => (
                    <button
                      key={inst}
                      type="button"
                      data-testid={`card-digital-inst-${inst.toLowerCase().replace(/\s+/g, '-')}`}
                      onClick={() => {
                        setInstitutionFilter((prev) => (prev === inst ? 'all' : inst));
                      }}
                      className={`h-7 shrink-0 rounded-full border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        institutionFilter === inst
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {inst}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Full-Screen Scrollable Gallery */}
            <div
              ref={galleryScrollRef}
              className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-safe space-y-6"
            >
              {recommendedTemplates.length > 0 && (
                <div>
                  <h3 className="mb-3 text-base font-extrabold tracking-tight text-neutral-900">
                    Cocok dengan &ldquo;{matchLabel}&rdquo;
                  </h3>
                  <div className="grid grid-cols-2 gap-x-3.5 gap-y-4">
                    {recommendedTemplates.map((tpl) => {
                      const active = selectedTemplateId === tpl.id;
                      return (
                        <button
                          key={`rec-${tpl.id}`}
                          type="button"
                          data-testid={`card-recommended-option-${tpl.id}`}
                          onClick={() => {
                            triggerHaptic('tap');
                            onSelectTemplate(tpl);
                            onClose();
                          }}
                          className="flex flex-col items-start gap-1.5 text-left active:scale-[0.98] transition-transform"
                        >
                          <CardTemplateThumbnail template={tpl} selected={active} />
                          <div className="w-full min-w-0">
                            <span className="block truncate text-xs font-semibold text-neutral-800">
                              {tpl.label}
                            </span>
                            {tpl.tierLabel && (
                              <span className="block truncate text-[10px] font-medium text-neutral-500">
                                {tpl.tierLabel}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold tracking-tight text-neutral-900">
                    {templateQuery.trim()
                      ? `Hasil pencarian (${filteredTemplates.length})`
                      : institutionFilter !== 'all'
                        ? designFilter === 'digital_bank'
                          ? `Bank Digital ${institutionFilter}`
                          : `Kartu resmi ${institutionFilter}`
                        : recommendedTemplates.length > 0
                          ? 'Semua pilihan desain'
                          : 'Pilihan desain kartu'}
                  </h3>
                  <span className="text-[11px] font-semibold text-neutral-500">
                    {filteredTemplates.length} desain
                  </span>
                </div>

                {filteredTemplates.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-8 text-center">
                    <p className="text-xs font-bold text-neutral-700">
                      Tidak ditemukan desain untuk &ldquo;{templateQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateQuery('');
                        setDesignFilter('all');
                        setInstitutionFilter('all');
                      }}
                      className="mt-2.5 text-xs font-extrabold text-neutral-900 underline"
                    >
                      Tampilkan semua desain
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-x-3.5 gap-y-4">
                    {filteredTemplates.map((tpl) => {
                      const active = selectedTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          data-testid={`card-template-option-${tpl.id}`}
                          onClick={() => {
                            triggerHaptic('tap');
                            onSelectTemplate(tpl);
                            onClose();
                          }}
                          className="flex flex-col items-start gap-1.5 text-left active:scale-[0.98] transition-transform"
                        >
                          <CardTemplateThumbnail template={tpl} selected={active} />
                          <div className="w-full min-w-0">
                            <span className="block truncate text-xs font-semibold text-neutral-800">
                              {tpl.label}
                            </span>
                            {tpl.tierLabel && (
                              <span className="block truncate text-[10px] font-medium text-neutral-500">
                                {tpl.tierLabel}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

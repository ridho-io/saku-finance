import {
  Check,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { WalletPhotoOverlayMode } from '../../types/finance';
import {
  clampCardPhotoOffset,
  computeBaseCoverScale,
  renderCroppedCardPhoto,
  rotateClockwise,
  type CardPhotoCropState,
} from '../../utils/cardPhotoCrop';
import { BalanceText } from '../shared/BalanceText';

interface CardPhotoCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  initialOverlayOpacity?: number;
  initialTextColor?: 'light' | 'dark';
  initialPhotoOverlayMode?: WalletPhotoOverlayMode;
  onCancel: () => void;
  onApply: (result: {
    croppedDataUrl: string;
    overlayOpacity: number;
    textColor: 'light' | 'dark';
    photoOverlayMode: WalletPhotoOverlayMode;
  }) => void;
}

const OVERLAY_MODES: Array<{ id: WalletPhotoOverlayMode; label: string }> = [
  { id: 'balance-only', label: 'Hanya Saldo' },
  { id: 'photo-only', label: 'Foto Murni' },
  { id: 'full', label: 'Lengkap' },
];

export function CardPhotoCropModal({
  isOpen,
  imageSrc,
  initialOverlayOpacity = 0.24,
  initialTextColor = 'light',
  initialPhotoOverlayMode = 'balance-only',
  onCancel,
  onApply,
}: CardPhotoCropModalProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const [imgSize, setImgSize] = useState<{ width: number; height: number }>({
    width: 1000,
    height: 630,
  });
  const [frameSize, setFrameSize] = useState<{ width: number; height: number }>({
    width: 340,
    height: 214,
  });
  const [crop, setCrop] = useState<CardPhotoCropState>({
    offsetX: 0,
    offsetY: 0,
    zoom: 1,
    rotation: 0,
  });
  const [overlayOpacity, setOverlayOpacity] = useState<number>(initialOverlayOpacity);
  const [textColor, setTextColor] = useState<'light' | 'dark'>(initialTextColor);
  const [photoOverlayMode, setPhotoOverlayMode] =
    useState<WalletPhotoOverlayMode>(initialPhotoOverlayMode);

  useEffect(() => {
    if (!isOpen) return;
    setCrop({ offsetX: 0, offsetY: 0, zoom: 1, rotation: 0 });
    setOverlayOpacity(initialOverlayOpacity);
    setTextColor(initialTextColor);
    setPhotoOverlayMode(initialPhotoOverlayMode);
  }, [isOpen, imageSrc, initialOverlayOpacity, initialTextColor, initialPhotoOverlayMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onCancel]);

  useEffect(() => {
    if (!isOpen) return;
    const measureFrame = () => {
      const rect = frameRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        setFrameSize({ width: rect.width, height: rect.height });
      }
    };
    measureFrame();
    window.addEventListener('resize', measureFrame);
    return () => window.removeEventListener('resize', measureFrame);
  }, [isOpen]);

  const baseScale = computeBaseCoverScale(
    imgSize.width,
    imgSize.height,
    frameSize.width,
    frameSize.height,
    crop.rotation
  );
  const totalScale = baseScale * crop.zoom;

  const updateZoom = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom.toFixed(2))));
    setCrop((prev) => {
      const clampedOffset = clampCardPhotoOffset({
        offsetX: prev.offsetX,
        offsetY: prev.offsetY,
        imgWidth: imgSize.width,
        imgHeight: imgSize.height,
        frameWidth: frameSize.width,
        frameHeight: frameSize.height,
        zoom: clampedZoom,
        rotation: prev.rotation,
      });
      return {
        ...prev,
        zoom: clampedZoom,
        offsetX: clampedOffset.offsetX,
        offsetY: clampedOffset.offsetY,
      };
    });
  };

  const handleRotate = () => {
    setCrop((prev) => {
      const nextRot = rotateClockwise(prev.rotation);
      const clampedOffset = clampCardPhotoOffset({
        offsetX: prev.offsetX,
        offsetY: prev.offsetY,
        imgWidth: imgSize.width,
        imgHeight: imgSize.height,
        frameWidth: frameSize.width,
        frameHeight: frameSize.height,
        zoom: prev.zoom,
        rotation: nextRot,
      });
      return {
        ...prev,
        rotation: nextRot,
        offsetX: clampedOffset.offsetX,
        offsetY: clampedOffset.offsetY,
      };
    });
  };

  const handleReset = () => {
    setCrop({ offsetX: 0, offsetY: 0, zoom: 1, rotation: 0 });
    setOverlayOpacity(photoOverlayMode === 'photo-only' ? 0 : 0.24);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: crop.offsetX,
      startOffsetY: crop.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.pointerX;
    const dy = e.clientY - start.pointerY;
    const nextOffset = clampCardPhotoOffset({
      offsetX: start.startOffsetX + dx,
      offsetY: start.startOffsetY + dy,
      imgWidth: imgSize.width,
      imgHeight: imgSize.height,
      frameWidth: frameSize.width,
      frameHeight: frameSize.height,
      zoom: crop.zoom,
      rotation: crop.rotation,
    });
    setCrop((prev) => ({
      ...prev,
      offsetX: nextOffset.offsetX,
      offsetY: nextOffset.offsetY,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
  };

  const handleConfirm = () => {
    if (!imgRef.current || !imageSrc) return;
    const rect = frameRef.current?.getBoundingClientRect();
    const fw = rect && rect.width > 0 ? rect.width : frameSize.width;
    const fh = rect && rect.height > 0 ? rect.height : frameSize.height;
    const croppedDataUrl = renderCroppedCardPhoto(imgRef.current, fw, fh, crop);
    onApply({ croppedDataUrl, overlayOpacity, textColor, photoOverlayMode });
  };

  const modal = (
    <AnimatePresence>
      {isOpen && imageSrc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-photo-crop-title"
          data-testid="card-photo-crop-modal"
          className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#0C0F08] text-white pt-safe pb-safe"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between px-5 pt-3 pb-2 shrink-0">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Batal atur foto"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="px-2 text-center">
              <h2 id="card-photo-crop-title" className="text-sm font-bold tracking-tight">
                Sesuaikan Foto Kartu
              </h2>
              <p className="text-[11px] text-white/55 whitespace-nowrap">
                Geser, zoom &amp; putar agar pas rasio kartu
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset posisi foto"
              data-testid="card-photo-reset-btn"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
            {/* Interactive ISO Card Crop Stage */}
            <div className="flex flex-1 flex-col items-center justify-center px-5 py-2 min-h-[240px]">
              <div
                ref={frameRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                data-testid="card-photo-crop-stage"
                className="relative w-full max-w-[360px] aspect-[85.6/53.98] overflow-hidden rounded-[22px] bg-black ring-2 ring-saku-lime/70 shadow-[0_20px_50px_rgba(0,0,0,0.65)] touch-none cursor-grab active:cursor-grabbing select-none"
              >
                <img
                  ref={imgRef}
                  src={imageSrc}
                  alt="Pratinjau foto latar kartu"
                  draggable={false}
                  onLoad={(e) => {
                    const target = e.currentTarget;
                    if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                      setImgSize({
                        width: target.naturalWidth,
                        height: target.naturalHeight,
                      });
                    }
                    const rect = frameRef.current?.getBoundingClientRect();
                    if (rect && rect.width > 0 && rect.height > 0) {
                      setFrameSize({ width: rect.width, height: rect.height });
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: imgSize.width,
                    height: imgSize.height,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transformOrigin: 'center center',
                    transform: `translate(calc(-50% + ${crop.offsetX}px), calc(-50% + ${crop.offsetY}px)) scale(${totalScale}) rotate(${crop.rotation}deg)`,
                  }}
                />

                {/* Live Scrim Preview */}
                {photoOverlayMode === 'balance-only' ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                    style={{
                      background:
                        textColor === 'dark'
                          ? `linear-gradient(to top, rgba(255,255,255,${Math.min(0.85, overlayOpacity + 0.25)}), transparent)`
                          : `linear-gradient(to top, rgba(0,0,0,${Math.min(0.85, overlayOpacity + 0.3)}), transparent)`,
                    }}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundColor:
                        textColor === 'dark'
                          ? `rgba(255,255,255,${overlayOpacity})`
                          : `rgba(0,0,0,${overlayOpacity})`,
                    }}
                  />
                )}

                {/* Rule of Thirds Crop Grid */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                >
                  <span className="border-r border-b border-white/15" />
                  <span className="border-r border-b border-white/15" />
                  <span className="border-b border-white/15" />
                  <span className="border-r border-b border-white/15" />
                  <span className="border-r border-b border-white/15" />
                  <span className="border-b border-white/15" />
                  <span className="border-r border-white/15" />
                  <span className="border-r border-white/15" />
                  <span />
                </div>

                {/* Live Preview matching selected overlay mode */}
                {photoOverlayMode === 'balance-only' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none relative z-10 flex h-full items-end p-4"
                  >
                    <div
                      className={`rounded-2xl px-3.5 py-2 backdrop-blur-md shadow-sm ${
                        textColor === 'dark'
                          ? 'bg-white/80 text-[#14170F]'
                          : 'bg-black/55 text-white ring-1 ring-white/15'
                      }`}
                    >
                      <p className="text-[22px] font-bold tracking-tight tabular-nums leading-none">
                        <BalanceText amount={6450000} decimalsClassName="text-[13px] opacity-70" />
                      </p>
                    </div>
                  </div>
                )}

                {photoOverlayMode === 'full' && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none relative z-10 flex h-full flex-col justify-between p-5 ${
                      textColor === 'dark' ? 'text-[#14170F]/90' : 'text-white/90'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Dompet Saya</span>
                      <span>VISA</span>
                    </div>
                    <div>
                      <p className="text-[28px] font-bold tracking-tight tabular-nums leading-none">
                        <BalanceText amount={6450000} decimalsClassName="text-[15px] opacity-75" />
                      </p>
                    </div>
                    <div className="flex justify-between border-t border-current/15 pt-2 text-[11px] font-semibold">
                      <span>Masuk +Rp 8.500.000</span>
                      <span>Keluar -Rp 1.420.000</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 3-Mode Overlay Switcher */}
              <div className="mt-3 w-full max-w-[360px]">
                <div
                  className="grid grid-cols-3 gap-1 rounded-full bg-white/10 p-1"
                  role="radiogroup"
                  aria-label="Mode tampilan teks di atas foto"
                >
                  {OVERLAY_MODES.map((m) => {
                    const active = photoOverlayMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`crop-overlay-mode-${m.id}`}
                        onClick={() => setPhotoOverlayMode(m.id)}
                        className={`h-8 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                            : 'text-white/75 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-center text-[11px] text-white/55">
                  {photoOverlayMode === 'balance-only'
                    ? 'Hanya saldo di kiri bawah agar logo kartu asli tidak tertutup.'
                    : photoOverlayMode === 'photo-only'
                      ? 'Tampilan foto bersih tanpa teks tambahan di atas kartu.'
                      : 'Tampilkan nama, chip, saldo & ringkasan lengkap.'}
                </p>
              </div>
            </div>

            {/* Controls Sheet */}
            <div className="mx-auto w-full max-w-md shrink-0 space-y-3.5 rounded-t-[28px] border-t border-white/10 bg-[#171B11] px-5 pt-4 pb-5">
            {/* Zoom Slider */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-white/75">Perbesar</span>
                <span className="font-mono font-bold text-saku-lime tabular-nums">
                  {crop.zoom.toFixed(1)}×
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => updateZoom(crop.zoom - 0.15)}
                  aria-label="Perkecil foto"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.05"
                  value={crop.zoom}
                  onChange={(e) => updateZoom(Number(e.target.value))}
                  aria-label="Zoom foto"
                  data-testid="card-photo-zoom-slider"
                  className="h-1.5 flex-1 cursor-pointer accent-saku-lime"
                />
                <button
                  type="button"
                  onClick={() => updateZoom(crop.zoom + 0.15)}
                  aria-label="Perbesar foto"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Background Contrast / Overlay Slider */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white/75">
                  <Sun className="h-3.5 w-3.5 text-saku-lime" />
                  <span>Redupkan latar</span>
                </span>
                <span className="font-mono font-bold text-white/80 tabular-nums">
                  {Math.round(overlayOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="0.72"
                step="0.04"
                value={overlayOpacity}
                onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                aria-label="Redupkan latar foto"
                data-testid="card-photo-overlay-slider"
                className="h-1.5 w-full cursor-pointer accent-saku-lime"
              />
            </div>

            {/* Rotate & Text Contrast Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRotate}
                data-testid="card-photo-rotate-btn"
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/15"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Putar 90°</span>
              </button>

              {photoOverlayMode !== 'photo-only' && (
                <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setTextColor('light')}
                    className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                      textColor === 'light'
                        ? 'bg-white text-neutral-900'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    Teks Putih
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextColor('dark')}
                    className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                      textColor === 'dark'
                        ? 'bg-white text-neutral-900'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    Teks Hitam
                  </button>
                </div>
              )}
            </div>

            {/* Apply Button */}
            <button
              type="button"
              onClick={handleConfirm}
              data-testid="card-photo-apply-btn"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform active:scale-[0.99] hover:bg-saku-lime-hover"
            >
              <Check className="h-4.5 w-4.5 stroke-[2.5]" />
              <span>Gunakan Foto Ini</span>
            </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}

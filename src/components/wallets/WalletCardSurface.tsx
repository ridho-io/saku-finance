import { memo, useId } from 'react';
import { motion, useTransform, type MotionValue } from 'motion/react';
import type {
  AppSettings,
  Wallet,
  WalletCardBadge,
  WalletCardDesignId,
  WalletCardPattern,
  WalletType,
} from '../../types/finance';
import {
  getCardTemplateById,
  type CardArtworkStyle,
  type WalletCardTemplate,
} from '../../utils/cardTemplates';
import { computeCreditCardMetrics } from '../../utils/creditCard';
import { formatIDR } from '../../utils/formatters';
import { getTranslations } from '../../utils/i18n';
import { getWalletCardDesignPreset, resolvePhotoOverlayMode } from '../../utils/walletDeck';
import { AppIcon } from '../shared/AppIcon';
import { BalanceText } from '../shared/BalanceText';

const WALLET_TYPE_LABEL: Record<WalletType, string> = {
  bank: 'Bank',
  ewallet: 'E-Wallet',
  cash: 'Tunai',
  card: 'Kartu',
  credit: 'Kartu Kredit',
};

interface WalletCardSurfaceProps {
  wallet: Wallet;
  isBalanceHidden?: boolean;
  showCardDetails?: boolean;
  language?: AppSettings['language'];
  mask?: (v: string) => string;
  showFooter?: boolean;
  activeBadge?: string;
  compact?: boolean;
  contentOpacity?: MotionValue<number>;
  hideBackground?: boolean;
}

function EmvChipSvg({ isLightCard, mini = false }: { isLightCard: boolean; mini?: boolean }) {
  const fill = isLightCard ? '#D4B04C' : '#E2C56D';
  const stroke = isLightCard ? '#876B1E' : '#9B7B26';
  return (
    <svg
      width={mini ? 20 : 34}
      height={mini ? 15 : 25}
      viewBox="0 0 34 25"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-2xs"
    >
      <rect x="0.5" y="0.5" width="33" height="24" rx="4.5" fill={fill} stroke={stroke} />
      <path d="M11.5 1V24M22.5 1V24M1 9H11.5M22.5 9H33M1 16H11.5M22.5 16H33" stroke={stroke} strokeWidth="0.9" />
      <rect x="12.5" y="7.5" width="9" height="10" rx="2" stroke={stroke} strokeWidth="0.9" />
    </svg>
  );
}

function ContactlessSvg({ className, mini = false }: { className?: string; mini?: boolean }) {
  return (
    <svg
      width={mini ? 12 : 18}
      height={mini ? 12 : 18}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8.5 16.5C10.2 14.2 10.2 9.8 8.5 7.5M12 18.5C14.6 15 14.6 9 12 5.5M15.5 20.5C19 15.8 19 8.2 15.5 3.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CardNetworkEmblem({
  badge,
  isDarkText,
  mini = false,
}: {
  badge: WalletCardBadge;
  isDarkText: boolean;
  mini?: boolean;
}) {
  if (badge === 'none') return null;

  if (badge === 'Mastercard') {
    const circleCls = mini ? 'h-3 w-3' : 'h-4 w-4';
    return (
      <span className="inline-flex items-center" aria-label="Mastercard">
        <span className={`${circleCls} rounded-full bg-[#EB001B]/95`} />
        <span className={`-ml-1.5 ${circleCls} rounded-full bg-[#F79E1B]/95`} />
      </span>
    );
  }

  if (badge === 'VISA') {
    return (
      <span
        className={`font-black italic tracking-tight ${mini ? 'text-[10px]' : 'text-[13px]'} ${
          isDarkText ? 'text-[#14170F]' : 'text-white'
        }`}
      >
        VISA
      </span>
    );
  }

  if (badge === 'GPN') {
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-black tracking-tight ${
          mini ? 'text-[7px]' : 'text-[9px]'
        } bg-[#DC2626] text-white shadow-2xs`}
      >
        GPN
      </span>
    );
  }

  return (
    <span
      className={`rounded-md border px-1.5 py-0.5 font-extrabold tracking-wider uppercase ${
        mini ? 'text-[7px]' : 'text-[10px]'
      } ${
        isDarkText
          ? 'border-[#14170F]/25 bg-[#14170F]/8 text-[#14170F]'
          : 'border-white/30 bg-white/12 text-white'
      }`}
    >
      {badge}
    </span>
  );
}

function EwalletBrandGlyph({
  templateId,
  design,
  size = 18,
}: {
  templateId?: string;
  design?: WalletCardDesignId;
  size?: number;
}) {
  const key = templateId || design || '';

  if (key === 'akulaku-paylater') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="white" fillOpacity="0.18" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" />
        <path d="M12 5.2L6.6 18.2H9.6L10.7 15.3H14.9L16 18.2H18.9L13.5 5.2H12ZM11.5 13L12.8 9.4L14.1 13H11.5Z" fill="white" />
      </svg>
    );
  }

  if (key === 'indodana-paylater') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="white" fillOpacity="0.18" stroke="white" strokeOpacity="0.38" strokeWidth="1.2" />
        <circle cx="8.2" cy="8.2" r="2.1" fill="#FACC15" />
        <rect x="6.7" y="11.4" width="3" height="6.8" rx="1.4" fill="white" />
        <path d="M11.6 11.4H14.5C16.7 11.4 18.1 12.8 18.1 14.8C18.1 16.8 16.7 18.2 14.5 18.2H11.6V11.4ZM14.4 15.9C15.2 15.9 15.7 15.5 15.7 14.8C15.7 14.1 15.2 13.7 14.4 13.7H13.9V15.9H14.4Z" fill="white" />
      </svg>
    );
  }

  if (key.startsWith('gopay') || design === 'gopay') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="white" fillOpacity="0.96" />
        <path d="M6.4 10.6C6.4 8.2 8.4 6.4 12 6.4C15.6 6.4 17.6 8.2 17.6 10.6V14.8C17.6 16.5 16.3 17.6 14.6 17.6H9.4C7.7 17.6 6.4 16.5 6.4 14.8V10.6Z" fill="#0089AC" />
        <circle cx="12" cy="12" r="2.2" fill="white" />
      </svg>
    );
  }

  if (key === 'ovo-cash' || design === 'ovo') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="white" fillOpacity="0.16" stroke="white" strokeOpacity="0.38" strokeWidth="1.2" />
        <circle cx="12" cy="12" r="5.6" stroke="white" strokeWidth="2.6" />
        <circle cx="12" cy="12" r="2" fill="#DDD6FE" />
      </svg>
    );
  }

  if (key === 'dana-wallet' || design === 'dana') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="12" r="10.2" fill="white" fillOpacity="0.96" />
        <path d="M6.4 10.2C8.4 8.9 10.6 9.1 12.1 10.1C13.6 11.1 15.6 11.3 17.6 10.1V13.9C15.6 15.1 13.6 14.9 12.1 13.9C10.6 12.9 8.4 12.7 6.4 14V10.2Z" fill="#108EE9" />
      </svg>
    );
  }

  if (key === 'shopeepay-wallet' || key === 'spaylater-wallet' || design === 'shopeepay') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="white" fillOpacity="0.96" />
        <path d="M9.4 7.8C9.4 6.4 10.6 5.4 12 5.4C13.4 5.4 14.6 6.4 14.6 7.8" stroke="#EE4D2D" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="6.5" y="7.8" width="11" height="10.5" rx="2.4" fill="#EE4D2D" />
        <path d="M13.9 10.9C13.2 10.5 11 10.4 10.7 11.4C10.4 12.5 14 12.4 13.8 14C13.6 15.4 11.2 15.4 10.1 14.8" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (key === 'linkaja-wallet' || design === 'linkaja') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="white" fillOpacity="0.96" />
        <path d="M8.5 7.4V15.4H14.5" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="15.8" cy="9.2" r="2.2" fill="#DC2626" />
      </svg>
    );
  }

  if (key === 'sakuku-bca') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="white" fillOpacity="0.2" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" />
        <path d="M14.8 8.6C13.5 7.8 10.3 7.8 9.9 9.5C9.5 11.3 15.1 11.1 14.8 13.7C14.5 15.7 10.8 15.9 9.1 14.8" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (key === 'astrapay-wallet' || design === 'astrapay') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="white" fillOpacity="0.2" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" />
        <path d="M12 5.8L17.4 17.6H14.6L13.5 15H10.5L9.4 17.6H6.6L12 5.8ZM12 9.9L11.1 12.8H12.9L12 9.9Z" fill="white" />
      </svg>
    );
  }

  if (key === 'isaku-wallet' || design === 'isaku') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="12" r="10" fill="white" fillOpacity="0.22" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" />
        <circle cx="12" cy="7.5" r="1.7" fill="#FACC15" />
        <rect x="10.6" y="10.5" width="2.8" height="6.8" rx="1.4" fill="white" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="2" y="4.5" width="20" height="15" rx="4" fill="white" fillOpacity="0.22" stroke="white" strokeOpacity="0.45" strokeWidth="1.2" />
      <rect x="14.5" y="10" width="6" height="4" rx="1.5" fill="white" fillOpacity="0.85" />
    </svg>
  );
}

function SilkyWaveArtwork({
  templateId,
  design,
}: {
  templateId?: string;
  design?: WalletCardDesignId;
}) {
  const uid = useId().replace(/:/g, '');
  const ribbonGradA = `silkA-${uid}`;
  const ribbonGradB = `silkB-${uid}`;
  const glowTop = `glowTop-${uid}`;
  const glowBot = `glowBot-${uid}`;
  const key = templateId || design || '';

  return (
    <svg
      viewBox="0 0 350 220"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={ribbonGradA} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={ribbonGradB} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id={glowTop} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={glowBot} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient SVG radial glows (no CSS blur layers that punch holes in modals) */}
      <ellipse cx="292" cy="24" rx="120" ry="85" fill={`url(#${glowTop})`} />
      <ellipse cx="48" cy="204" rx="115" ry="75" fill={`url(#${glowBot})`} />

      {/* Silky diagonal sweeping translucent waves */}
      <path
        d="M-25 182 C75 112, 165 154, 248 92 C302 52, 336 16, 372 -12 L372 232 L-25 232 Z"
        fill={`url(#${ribbonGradA})`}
      />
      <path
        d="M35 232 C125 156, 205 184, 290 112 C328 80, 352 46, 372 22 L372 232 Z"
        fill={`url(#${ribbonGradB})`}
      />
      <path
        d="M-20 144 C78 78, 178 128, 272 56 C318 22, 345 -6, 370 -20"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="1.6"
      />
      <path
        d="M15 228 C108 148, 206 168, 296 92 C332 62, 355 32, 372 10"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />

      {/* Bottom-right subtle vector brand watermark */}
      <g transform="translate(274, 146)" opacity="0.16" fill="#FFFFFF">
        {key === 'akulaku-paylater' ? (
          <path d="M26 4L6 52H17L21 41H37L41 52H52L32 4H26ZM24 33L29 19L34 33H24Z" />
        ) : key === 'indodana-paylater' ? (
          <g>
            <circle cx="15" cy="14" r="6" />
            <rect x="10" y="24" width="10" height="24" rx="4" />
            <path d="M26 24H37C45 24 50 29 50 36C50 43 45 48 37 48H26V24ZM36 40C39 40 41 38 41 36C41 34 39 32 36 32H34V40H36Z" />
          </g>
        ) : key.startsWith('gopay') || design === 'gopay' ? (
          <g>
            <rect x="6" y="8" width="44" height="38" rx="14" />
            <circle cx="28" cy="27" r="9" fill="#000000" fillOpacity="0.35" />
          </g>
        ) : key === 'ovo-cash' || design === 'ovo' ? (
          <g fill="none" stroke="#FFFFFF">
            <circle cx="28" cy="28" r="19" strokeWidth="8" />
            <circle cx="28" cy="28" r="6" fill="#FFFFFF" stroke="none" />
          </g>
        ) : key === 'dana-wallet' || design === 'dana' ? (
          <g>
            <circle cx="28" cy="28" r="24" fill="none" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M12 24C18 19 25 20 30 23C35 26 40 27 45 23V35C40 39 35 38 30 35C25 32 18 31 12 36V24Z" />
          </g>
        ) : key === 'shopeepay-wallet' || key === 'spaylater-wallet' || design === 'shopeepay' ? (
          <g>
            <path d="M18 17C18 11 22 7 28 7C34 7 38 11 38 17" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
            <rect x="9" y="17" width="38" height="33" rx="7" />
          </g>
        ) : key === 'linkaja-wallet' || design === 'linkaja' ? (
          <g>
            <path d="M15 10V42H38" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="42" cy="14" r="6.5" />
          </g>
        ) : (
          <g>
            <rect x="6" y="10" width="46" height="34" rx="10" />
            <circle cx="38" cy="27" r="5" fill="#000000" fillOpacity="0.35" />
          </g>
        )}
      </g>
    </svg>
  );
}

function ArtworkByStyle({
  style,
  design,
  pattern,
  isDarkText,
  templateId,
}: {
  style?: CardArtworkStyle;
  design: WalletCardDesignId;
  pattern: WalletCardPattern;
  isDarkText: boolean;
  templateId?: string;
}) {
  const strokeCls = isDarkText ? 'text-[#14170F]' : 'text-white';
  const resolvedStyle = style && style !== 'plain' && style !== 'ewallet-sleek' && style !== 'generic-bank'
    ? style
    : design;

  if (
    style === 'silky-wave' ||
    style === 'ewallet-sleek' ||
    style === 'akulaku' ||
    style === 'indodana' ||
    resolvedStyle === 'gopay' ||
    resolvedStyle === 'ovo' ||
    resolvedStyle === 'dana' ||
    resolvedStyle === 'shopeepay' ||
    resolvedStyle === 'linkaja' ||
    resolvedStyle === 'astrapay' ||
    resolvedStyle === 'isaku'
  ) {
    return <SilkyWaveArtwork templateId={templateId} design={design} />;
  }

  if (resolvedStyle === 'seabank') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <circle cx="305" cy="115" r="145" fill="#FF9A3C" fillOpacity="0.22" />
        <circle cx="305" cy="115" r="105" fill="#FFB366" fillOpacity="0.2" />
        <circle cx="305" cy="115" r="64" fill="#FFFFFF" fillOpacity="0.14" />
      </svg>
    );
  }

  if (resolvedStyle === 'jago') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <circle cx="295" cy="38" r="10" fill="#14170F" fillOpacity="0.14" />
        <circle cx="318" cy="38" r="10" fill="#14170F" fillOpacity="0.14" />
        <circle cx="341" cy="38" r="10" fill="#14170F" fillOpacity="0.14" />
        <path d="M210 220 C235 140, 295 100, 365 88 L365 220 Z" fill="#14170F" fillOpacity="0.08" />
      </svg>
    );
  }

  if (resolvedStyle === 'aladin') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path
          d="M250 -10 C235 45, 265 92, 240 142 C228 168, 255 198, 295 225 L360 225 L360 -10 Z"
          fill="#1238C6"
        />
        <path
          d="M244 -10 C228 45, 258 92, 232 142 C220 168, 247 198, 287 225"
          stroke="#14170F"
          strokeOpacity="0.3"
          strokeWidth="2.2"
          fill="none"
        />
        <circle cx="318" cy="55" r="24" fill="#38BDF8" fillOpacity="0.28" />
      </svg>
    );
  }

  if (resolvedStyle === 'krom') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path d="M210 -10 L360 155 L360 -10 Z" fill="#D2FC2B" fillOpacity="0.16" />
        <path d="M165 -10 L360 205" stroke="#D2FC2B" strokeOpacity="0.28" strokeWidth="4" />
        <circle cx="52" cy="195" r="76" fill="#22C55E" fillOpacity="0.12" />
      </svg>
    );
  }

  if (resolvedStyle === 'superbank') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path d="M245 -10 L360 -10 L360 120 Z" fill="#111827" fillOpacity="0.12" />
        <circle cx="310" cy="175" r="56" fill="#111827" fillOpacity="0.09" />
      </svg>
    );
  }

  if (resolvedStyle === 'neobank') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <circle cx="305" cy="52" r="88" fill="#FF6B00" fillOpacity="0.18" />
        <circle cx="265" cy="165" r="64" fill="#FFFFFF" fillOpacity="0.22" />
      </svg>
    );
  }

  if (resolvedStyle === 'allobank') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path d="M170 225 C220 130, 275 80, 365 40 L365 225 Z" fill="#FFFFFF" fillOpacity="0.14" />
        <circle cx="295" cy="48" r="58" fill="#FDE047" fillOpacity="0.16" />
      </svg>
    );
  }

  if (resolvedStyle === 'hibank' || resolvedStyle === 'bankraya') {
    return (
      <svg viewBox="0 0 350 220" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path d="M220 -10 L360 -10 L360 155 Z" fill="#FFFFFF" fillOpacity="0.14" />
        <path d="M-20 180 Q 140 110 365 135 L365 230 L-20 230 Z" fill="#000000" fillOpacity="0.12" />
      </svg>
    );
  }



  if (design === 'mandiri') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M205 -20 C245 45, 310 75, 370 95 L370 -20 Z"
          fill="#FACC15"
          fillOpacity="0.22"
        />
        <path
          d="M-20 185 C80 120, 210 155, 370 55 L370 230 L-20 230 Z"
          fill="#FFFFFF"
          fillOpacity="0.11"
        />
      </svg>
    );
  }

  if (design === 'bri') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle cx="305" cy="40" r="105" fill="#F37021" fillOpacity="0.24" />
        <path
          d="M-20 175 C95 105, 225 145, 365 40 L365 230 L-20 230 Z"
          fill="#001D3D"
          fillOpacity="0.28"
        />
      </svg>
    );
  }

  if (design === 'bca') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M140 -20 C205 60, 275 85, 365 65 L365 -20 Z"
          fill="#60A5FA"
          fillOpacity="0.18"
        />
        <circle cx="315" cy="180" r="78" fill="#FFFFFF" fillOpacity="0.08" />
      </svg>
    );
  }

  if (design === 'bni') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path d="M250 -10 L365 -10 L365 140 Z" fill="#F15A22" fillOpacity="0.32" />
        <circle cx="40" cy="195" r="90" fill="#FFFFFF" fillOpacity="0.06" />
      </svg>
    );
  }

  if (design === 'blu' || resolvedStyle === 'blu') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle cx="305" cy="35" r="95" fill="#A5F3FC" fillOpacity="0.24" />
        <circle cx="65" cy="195" r="85" fill="#083344" fillOpacity="0.22" />
        <path
          d="M-15 160 Q 115 100 220 155 T 370 115"
          stroke="#FFFFFF"
          strokeOpacity="0.18"
          strokeWidth="12"
          fill="none"
        />
      </svg>
    );
  }

  if (design === 'bsi' || design === 'cimb' || design === 'jenius') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle cx="300" cy="40" r="95" fill="#FFFFFF" fillOpacity="0.12" />
        <path
          d="M-15 175 Q 110 115 215 170 T 370 120 L370 230 L-15 230 Z"
          fill="#000000"
          fillOpacity="0.12"
        />
      </svg>
    );
  }

  if (pattern === 'waves') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${strokeCls}`}
      >
        <path
          d="M-20 155 Q 90 100 190 155 T 370 120"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="16"
          fill="none"
        />
        <path
          d="M-20 190 Q 90 135 190 190 T 370 155"
          stroke="currentColor"
          strokeOpacity="0.09"
          strokeWidth="10"
          fill="none"
        />
      </svg>
    );
  }

  if (pattern === 'stripes') {
    return (
      <svg
        viewBox="0 0 350 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${strokeCls}`}
      >
        <path d="M210 -20 L315 240" stroke="currentColor" strokeOpacity="0.11" strokeWidth="22" />
        <path d="M255 -20 L360 240" stroke="currentColor" strokeOpacity="0.07" strokeWidth="14" />
      </svg>
    );
  }

  if (pattern === 'dots') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(${
            isDarkText ? 'rgba(20,23,15,0.45)' : 'rgba(255,255,255,0.55)'
          } 1.2px, transparent 1.2px)`,
          backgroundSize: '14px 14px',
        }}
      />
    );
  }

  if (pattern === 'mesh') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 88% 12%, rgba(255,255,255,0.18) 0%, transparent 48%), radial-gradient(circle at 18% 92%, rgba(0,0,0,0.22) 0%, transparent 45%)',
        }}
      />
    );
  }

  return null;
}

function BrandWordmark({
  design,
  template,
  wallet,
  isDarkText,
}: {
  design: WalletCardDesignId;
  template?: WalletCardTemplate;
  wallet: Wallet;
  isDarkText: boolean;
}) {
  const sameAsBrand = (brand: string) =>
    wallet.name.trim().toLowerCase() === brand.trim().toLowerCase();

  if (design === 'aladin') {
    const brand = template?.brandWordmark || 'Aladin';
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[17px] font-black tracking-tight text-[#1238C6]">
          {brand}
        </span>
        {!sameAsBrand(brand) && (
          <>
            <span className="h-3.5 w-[1.5px] bg-[#1238C6]/25" aria-hidden="true" />
            <span className="truncate text-xs font-semibold text-[#14170F]/80">
              {wallet.name}
            </span>
          </>
        )}
      </div>
    );
  }

  if (design === 'jago') {
    const brand = template?.brandWordmark || 'jago';
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[17px] font-black tracking-tight lowercase text-[#14170F]">
          {brand}
        </span>
        {!sameAsBrand(brand) && (
          <>
            <span className="h-3.5 w-[1.5px] bg-[#14170F]/25" aria-hidden="true" />
            <span className="truncate text-xs font-semibold text-[#14170F]/80">
              {wallet.name}
            </span>
          </>
        )}
      </div>
    );
  }

  if (design === 'seabank') {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-white text-[11px] font-black text-white">
          S
        </span>
        <span className="text-[15px] font-extrabold tracking-tight text-white">
          SeaBank
        </span>
        {!sameAsBrand('SeaBank') && (
          <>
            <span className="h-3.5 w-[1.5px] bg-white/30" aria-hidden="true" />
            <span className="truncate text-xs font-medium text-white/85">
              {wallet.name}
            </span>
          </>
        )}
      </div>
    );
  }

  if (
    template?.category === 'ewallet' ||
    design === 'gopay' ||
    design === 'ovo' ||
    design === 'dana' ||
    design === 'shopeepay' ||
    design === 'linkaja'
  ) {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <EwalletBrandGlyph templateId={template?.id} design={design} size={20} />
        <span className="truncate text-[15px] font-extrabold tracking-tight text-white">
          {wallet.name}
        </span>
      </div>
    );
  }

  if (template && template.id !== 'default-saku' && template.id !== 'custom-bebas') {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`rounded-md px-1.5 py-0.5 text-[11px] font-black tracking-tight shrink-0 ${
            isDarkText
              ? 'bg-[#14170F]/12 text-[#14170F]'
              : 'bg-white/18 text-white'
          }`}
        >
          {template.brandWordmark}
        </span>
        {!sameAsBrand(template.brandWordmark) && (
          <span
            className={`truncate text-xs font-semibold ${
              isDarkText ? 'text-[#14170F]/80' : 'text-white/85'
            }`}
          >
            {wallet.name}
          </span>
        )}
      </div>
    );
  }

  if (design === 'mandiri') {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[15px] font-extrabold lowercase tracking-tight text-[#003D79]">
          mandiri
        </span>
        <span className="h-3.5 w-[1.5px] bg-[#003D79]/25" aria-hidden="true" />
        <span className={`truncate text-xs font-semibold ${isDarkText ? 'text-[#14170F]/80' : 'text-white/85'}`}>
          {wallet.name}
        </span>
      </div>
    );
  }

  if (design === 'bri') {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="rounded-md bg-white/95 px-1.5 py-0.5 text-[11px] font-black tracking-tight text-[#00529C]">
          BRI
        </span>
        <span className="truncate text-xs font-semibold text-white/90">
          {wallet.name}
        </span>
      </div>
    );
  }

  if (design === 'bca') {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[15px] font-black italic tracking-tight text-white">
          BCA
        </span>
        <span className="h-3.5 w-[1.5px] bg-white/30" aria-hidden="true" />
        <span className="truncate text-xs font-semibold text-white/85">
          {wallet.name}
        </span>
      </div>
    );
  }

  if (design !== 'default' && design !== 'custom') {
    const preset = getWalletCardDesignPreset(design);
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`rounded-md px-1.5 py-0.5 text-[11px] font-black tracking-tight ${
            isDarkText ? 'bg-[#14170F] text-white' : 'bg-white/95 text-[#0F172A]'
          }`}
        >
          {preset.brandTitle}
        </span>
        <span className={`truncate text-xs font-semibold ${isDarkText ? 'text-[#14170F]/85' : 'text-white/90'}`}>
          {wallet.name}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 min-w-0">
      <AppIcon icon={wallet.emoji} fallback="card" className="h-4 w-4 shrink-0" />
      <span className="truncate text-[14px] font-bold tracking-tight">
        {wallet.name}
      </span>
    </div>
  );
}

/**
 * Compact ISO CR-80 visual card preview thumbnail used in the 2-column "Desain kartu" picker
 * (matching Screenshot_20261204-215608).
 */
export const CardTemplateThumbnail = memo(function CardTemplateThumbnail({
  template,
  selected = false,
}: {
  template: WalletCardTemplate;
  selected?: boolean;
}) {
  const isDarkText = template.textColor === 'dark';

  if (template.imageUrl) {
    return (
      <div
        style={template.isPortrait ? { background: template.cardGradient } : undefined}
        className={`relative aspect-[85.6/53.98] w-full overflow-hidden rounded-[12px] text-left transition-shadow ${
          template.isPortrait ? '' : 'bg-neutral-100'
        } ${
          selected
            ? 'ring-2 ring-[#0E1109] ring-offset-2 shadow-md'
            : 'ring-1 ring-inset ring-black/15 shadow-xs'
        }`}
      >
        {template.isPortrait ? (
          <>
            <img
              src={template.imageUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-xs opacity-60"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/25" />
            <img
              src={template.imageUrl}
              alt={template.label}
              loading="lazy"
              decoding="async"
              className="relative z-10 mx-auto h-full w-auto py-1 object-contain drop-shadow-md"
            />
          </>
        ) : (
          <img
            src={template.imageUrl}
            alt={template.label}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover scale-[1.035]"
          />
        )}
      </div>
    );
  }

  const isSilkyEwallet =
    template.category === 'ewallet' ||
    template.artworkStyle === 'silky-wave' ||
    template.artworkStyle === 'akulaku' ||
    template.artworkStyle === 'indodana';

  return (
    <div
      style={{ background: template.cardGradient }}
      className={`relative aspect-[85.6/53.98] w-full overflow-hidden rounded-[12px] p-2.5 text-left transition-all ${
        selected
          ? 'ring-2 ring-[#0E1109] ring-offset-2 shadow-md'
          : 'ring-1 ring-inset ring-black/15 shadow-xs'
      } ${isDarkText ? 'text-[#14170F]' : 'text-white'}`}
    >
      <ArtworkByStyle
        style={template.artworkStyle}
        design={template.baseDesign}
        pattern={template.pattern}
        isDarkText={isDarkText}
        templateId={template.id}
      />

      {isSilkyEwallet ? (
        <div className="relative z-10 flex h-full flex-col justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <EwalletBrandGlyph templateId={template.id} design={template.baseDesign} size={18} />
            <span className="truncate text-[11px] font-extrabold tracking-tight text-white drop-shadow-2xs">
              {template.brandWordmark}
            </span>
          </div>

          <div className="flex items-end justify-between gap-1">
            <span className="text-[8px] font-semibold tracking-wide text-white/80 truncate">
              {template.subtitle || 'Dompet Digital'}
            </span>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-1">
            <span
              className={`truncate font-black tracking-tight opacity-95 ${
                template.baseDesign === 'aladin'
                  ? 'text-[12px] text-[#1238C6]'
                  : template.baseDesign === 'jago'
                    ? 'text-[12px] lowercase text-[#14170F]'
                    : 'text-[11px]'
              }`}
            >
              {template.brandWordmark}
            </span>
            {template.subtitle && template.category !== 'digital_bank' && (
              <span className="truncate max-w-[48%] text-right text-[8px] font-bold opacity-80">
                {template.subtitle}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-1">
            {template.showChip ? <EmvChipSvg isLightCard={isDarkText} mini /> : <span />}
            {template.showContactless && (
              <ContactlessSvg mini className={isDarkText ? 'text-[#14170F]/70' : 'text-white/80'} />
            )}
          </div>

          <div className="flex items-end justify-between gap-1">
            <span className="text-[8px] font-semibold tracking-wide opacity-75 truncate">
              {template.tierLabel ||
                (template.category === 'digital_bank'
                  ? 'Bank Digital'
                  : template.category === 'general'
                    ? 'Saku'
                    : 'Kartu')}
            </span>
            <CardNetworkEmblem badge={template.networkBadge} isDarkText={isDarkText} mini />
          </div>
        </div>
      )}
    </div>
  );
});

export function peekCardUsesLightIcons(wallet: Wallet): boolean {
  const design: WalletCardDesignId = wallet.cardDesign ?? 'default';
  const template = getCardTemplateById(wallet.cardCustom?.cardTemplateId);
  const customImage = design === 'custom' ? wallet.cardCustom?.customImage : undefined;
  const officialImage = !customImage ? template?.imageUrl : undefined;
  if (customImage || officialImage) return true;
  return wallet.textColor !== 'dark';
}

/**
 * Renders the visual card surface (official bank artwork, uploaded photo, or Saku synthetic pattern)
 * inside the slim vertical Home screen peeking wallet stack and during transition morphs.
 */
export function WalletPeekCardSurface({ wallet }: { wallet: Wallet }) {
  const design: WalletCardDesignId = wallet.cardDesign ?? 'default';
  const template = getCardTemplateById(wallet.cardCustom?.cardTemplateId);
  const preset = getWalletCardDesignPreset(design);
  const isDefaultDesign = design === 'default';
  const customImage = design === 'custom' ? wallet.cardCustom?.customImage : undefined;
  const officialImage = !customImage ? template?.imageUrl : undefined;
  const isDarkText = officialImage || customImage ? false : wallet.textColor === 'dark';
  const pattern = wallet.cardCustom?.pattern ?? template?.pattern ?? preset.defaultPattern;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background: officialImage && !template?.isPortrait ? '#14170F' : wallet.cardGradient,
      }}
    >
      {officialImage && (
        <>
          <img
            src={officialImage}
            alt=""
            loading="eager"
            decoding="sync"
            className={`absolute inset-0 h-full w-full object-cover ${
              template?.isPortrait ? 'object-center scale-[1.04]' : 'object-[22%_center] scale-[1.06]'
            }`}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.16) 50%, rgba(0,0,0,0.36) 100%)',
            }}
          />
        </>
      )}

      {customImage && (
        <>
          <img
            src={customImage}
            alt=""
            loading="eager"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.18) 50%, rgba(0,0,0,0.38) 100%)',
            }}
          />
        </>
      )}

      {isDefaultDesign && !customImage && !officialImage && (
        <svg
          viewBox="0 0 80 200"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {[
            'M-10 170 C18 115, 42 75, 90 42',
            'M-10 192 C24 135, 48 95, 92 64',
            'M4 205 C32 155, 55 118, 92 88',
          ].map((d, i) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={isDarkText ? '#14170F' : '#FFFFFF'}
              strokeOpacity={(isDarkText ? 0.14 : 0.18) - i * 0.03}
              strokeWidth={i === 1 ? '1.1' : '0.85'}
            />
          ))}
        </svg>
      )}

      {!isDefaultDesign && !customImage && !officialImage && (
        <ArtworkByStyle
          style={template?.artworkStyle}
          design={design}
          pattern={pattern}
          isDarkText={isDarkText}
          templateId={template?.id}
        />
      )}

      {!officialImage && !customImage && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 85% 8%, rgba(255,255,255,0.16) 0%, transparent 45%)',
          }}
        />
      )}
    </div>
  );
}

/**
 * Continuous card background & artwork renderer used inside TransitionOverlayCard.
 * Keeps card artwork at full opacity across the entire Home <-> Wallets morph (never fading
 * out to a blank card), while smoothly panning crop position and crossfading scrims.
 */
export function WalletTransitionBackdrop({
  wallet,
  progress,
}: {
  wallet: Wallet;
  progress: MotionValue<number>;
}) {
  const design: WalletCardDesignId = wallet.cardDesign ?? 'default';
  const template = getCardTemplateById(wallet.cardCustom?.cardTemplateId);
  const preset = getWalletCardDesignPreset(design);
  const isDefaultDesign = design === 'default';
  const customImage = design === 'custom' ? wallet.cardCustom?.customImage : undefined;
  const officialImage = !customImage ? template?.imageUrl : undefined;
  const hasOfficialArtwork = Boolean(officialImage);
  const isDarkText = hasOfficialArtwork ? false : wallet.textColor === 'dark';
  const pattern = wallet.cardCustom?.pattern ?? template?.pattern ?? preset.defaultPattern;
  const customOverlayOpacity = wallet.cardCustom?.imageOverlayOpacity ?? 0.24;
  const photoOverlayMode = customImage
    ? resolvePhotoOverlayMode(wallet.cardCustom)
    : 'full';

  const peekScrimOpacity = useTransform(progress, [0.06, 0.42], [1, 0]);
  const fullScrimOpacity = useTransform(progress, [0.16, 0.56], [0, 1]);
  const customFullOverlayOpacity = useTransform(fullScrimOpacity, (v) => v * customOverlayOpacity);
  const landscapePosition = useTransform(progress, [0, 0.85], ['22% 50%', '50% 50%']);
  const landscapeScale = useTransform(progress, [0, 1], [1.04, 1]);
  const portraitPeekOpacity = useTransform(progress, [0.28, 0.66], [1, 0]);
  const portraitCardOpacity = useTransform(progress, [0.22, 0.62], [0, 1]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background: hasOfficialArtwork && !template?.isPortrait ? '#14170F' : wallet.cardGradient,
      }}
    >
      {officialImage && (
        <>
          {template?.isPortrait ? (
            <>
              <img
                src={officialImage}
                alt=""
                loading="eager"
                decoding="sync"
                className="absolute inset-0 h-full w-full scale-125 object-cover blur-xl opacity-80"
              />
              <div className="absolute inset-0 bg-black/28" />
              <motion.img
                src={officialImage}
                alt=""
                loading="eager"
                decoding="sync"
                style={{ opacity: portraitPeekOpacity }}
                className="absolute inset-0 h-full w-full object-cover object-center scale-[1.04]"
              />
              <motion.img
                src={officialImage}
                alt=""
                loading="eager"
                decoding="sync"
                style={{ opacity: portraitCardOpacity }}
                className="absolute inset-y-2 left-1/2 -translate-x-1/2 h-[calc(100%-16px)] w-auto rounded-[10px] object-contain shadow-lg"
              />
            </>
          ) : (
            <motion.img
              src={officialImage}
              alt=""
              loading="eager"
              decoding="sync"
              style={{
                objectPosition: landscapePosition,
                scale: landscapeScale,
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          <motion.div
            style={{
              opacity: peekScrimOpacity,
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.16) 50%, rgba(0,0,0,0.36) 100%)',
            }}
            className="absolute inset-0"
          />

          <motion.div
            style={{
              opacity: fullScrimOpacity,
              background:
                'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.04) 40%, rgba(0,0,0,0.44) 68%, rgba(0,0,0,0.78) 100%)',
            }}
            className="absolute inset-0"
          />
        </>
      )}

      {customImage && (
        <>
          <img
            src={customImage}
            alt=""
            loading="eager"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <motion.div
            style={{
              opacity: peekScrimOpacity,
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.18) 50%, rgba(0,0,0,0.38) 100%)',
            }}
            className="absolute inset-0"
          />
          {photoOverlayMode === 'balance-only' ? (
            <motion.div
              className="absolute inset-x-0 bottom-0 h-24"
              style={{
                opacity: fullScrimOpacity,
                background: isDarkText
                  ? `linear-gradient(to top, rgba(255,255,255,${Math.min(0.55, customOverlayOpacity + 0.1)}), transparent)`
                  : `linear-gradient(to top, rgba(0,0,0,${Math.min(0.42, customOverlayOpacity + 0.1)}), transparent)`,
              }}
            />
          ) : (
            <motion.div
              className={`absolute inset-0 ${isDarkText ? 'bg-white' : 'bg-black'}`}
              style={{
                opacity: customFullOverlayOpacity,
              }}
            />
          )}
        </>
      )}

      {isDefaultDesign && !customImage && !hasOfficialArtwork && (
        <svg
          viewBox="0 0 350 220"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {[
            'M135 224 C172 132, 244 68, 358 36',
            'M166 224 C202 140, 266 84, 358 54',
            'M198 224 C230 150, 288 100, 358 74',
            'M230 224 C258 162, 308 118, 358 96',
          ].map((d, i) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={isDarkText ? '#14170F' : '#FFFFFF'}
              strokeOpacity={(isDarkText ? 0.1 : 0.14) - i * 0.02}
              strokeWidth={i === 1 ? '1' : '0.8'}
            />
          ))}
        </svg>
      )}

      {!isDefaultDesign && !customImage && !hasOfficialArtwork && (
        <ArtworkByStyle
          style={template?.artworkStyle}
          design={design}
          pattern={pattern}
          isDarkText={isDarkText}
          templateId={template?.id}
        />
      )}

      {!hasOfficialArtwork && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 86% 10%, rgba(255,255,255,0.14) 0%, transparent 48%)',
          }}
        />
      )}
    </div>
  );
}

export const WalletCardSurface = memo(function WalletCardSurface({
  wallet,
  isBalanceHidden = false,
  showCardDetails = true,
  language = 'Indonesia',
  mask = () => 'Rp •••••••',
  showFooter = true,
  activeBadge,
  compact = false,
  contentOpacity,
  hideBackground = false,
}: WalletCardSurfaceProps) {
  const t = getTranslations(language);
  const design: WalletCardDesignId = wallet.cardDesign ?? 'default';
  const template = getCardTemplateById(wallet.cardCustom?.cardTemplateId);
  const preset = getWalletCardDesignPreset(design);
  const isDefaultDesign = design === 'default';
  const customImage =
    design === 'custom' ? wallet.cardCustom?.customImage : undefined;
  const officialImage = !customImage ? template?.imageUrl : undefined;
  const hasOfficialArtwork = Boolean(officialImage);
  const isDarkText = hasOfficialArtwork ? false : wallet.textColor === 'dark';
  const textCls = isDarkText ? 'text-[#14170F]' : 'text-white';
  const subCls = isDarkText ? 'text-[#14170F]/68' : 'text-white/80';
  const dividerCls = isDarkText ? 'border-[#14170F]/12' : 'border-white/15';

  const showChip =
    wallet.cardCustom?.showChip ?? template?.showChip ?? preset.showChip;
  const showContactless =
    wallet.cardCustom?.showContactless ?? template?.showContactless ?? preset.showContactless;
  const networkBadge =
    wallet.cardCustom?.networkBadge ?? template?.networkBadge ?? preset.defaultBadge;
  const pattern =
    wallet.cardCustom?.pattern ?? template?.pattern ?? preset.defaultPattern;
  const customOverlayOpacity = wallet.cardCustom?.imageOverlayOpacity ?? 0.24;
  const photoOverlayMode = customImage
    ? resolvePhotoOverlayMode(wallet.cardCustom)
    : 'full';

  return (
    <div
      data-photo-overlay-mode={customImage ? photoOverlayMode : undefined}
      data-official-card={hasOfficialArtwork ? template?.id : undefined}
      className={`relative h-full w-full overflow-hidden text-left ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } ${textCls}`}
      style={{
        background: hideBackground
          ? 'transparent'
          : hasOfficialArtwork && !template?.isPortrait
            ? '#14170F'
            : wallet.cardGradient,
      }}
    >
      {/* Official Real Bank Card Artwork */}
      {!hideBackground && officialImage && (
        <>
          {template?.isPortrait ? (
            <>
              <img
                src={officialImage}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="sync"
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-xl opacity-80"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/30" />
              <img
                src={officialImage}
                alt={template.label}
                loading="eager"
                decoding="sync"
                className="pointer-events-none absolute inset-y-2 left-1/2 -translate-x-1/2 h-[calc(100%-16px)] w-auto rounded-[10px] object-contain shadow-lg"
              />
            </>
          ) : (
            <img
              src={officialImage}
              alt={template?.label ?? ''}
              aria-hidden="true"
              loading="eager"
              decoding="sync"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}
          {/* Crisp bottom scrim so balance & in/out stay readable even on bright card corners while upper card logos stay untouched */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.04) 40%, rgba(0,0,0,0.44) 68%, rgba(0,0,0,0.78) 100%)',
            }}
          />
        </>
      )}

      {/* Optional Custom Background Image for 'Bebas' design */}
      {!hideBackground && customImage && (
        <>
          <img
            src={customImage}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          {photoOverlayMode === 'balance-only' ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
              style={{
                background: isDarkText
                  ? `linear-gradient(to top, rgba(255,255,255,${Math.min(0.55, customOverlayOpacity + 0.1)}), transparent)`
                  : `linear-gradient(to top, rgba(0,0,0,${Math.min(0.42, customOverlayOpacity + 0.1)}), transparent)`,
              }}
            />
          ) : (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                isDarkText ? 'bg-white' : 'bg-black'
              }`}
              style={{ opacity: customOverlayOpacity }}
            />
          )}
        </>
      )}

      {/* Ultra-subtle contour lines for Default Saku cards (keeps card clean & non-flat) */}
      {!hideBackground && isDefaultDesign && !customImage && !hasOfficialArtwork && (
        <svg
          viewBox="0 0 350 220"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {[
            'M135 224 C172 132, 244 68, 358 36',
            'M166 224 C202 140, 266 84, 358 54',
            'M198 224 C230 150, 288 100, 358 74',
            'M230 224 C258 162, 308 118, 358 96',
          ].map((d, i) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={isDarkText ? '#14170F' : '#FFFFFF'}
              strokeOpacity={(isDarkText ? 0.1 : 0.14) - i * 0.02}
              strokeWidth={i === 1 ? '1' : '0.8'}
            />
          ))}
        </svg>
      )}

      {/* Brand/Pattern Artwork Layer (never drawn over uploaded or official card artwork) */}
      {!hideBackground && !isDefaultDesign && !customImage && !hasOfficialArtwork && (
        <ArtworkByStyle
          style={template?.artworkStyle}
          design={design}
          pattern={pattern}
          isDarkText={isDarkText}
          templateId={template?.id}
        />
      )}

      {/* Soft top sheen for realistic surface finish on synthetic cards */}
      {!hideBackground && !hasOfficialArtwork && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 86% 10%, rgba(255,255,255,0.14) 0%, transparent 48%)',
          }}
        />
      )}

      <motion.div
        style={contentOpacity ? { opacity: contentOpacity } : undefined}
        className="relative z-10 h-full"
      >
        {(() => {
          const isCredit = wallet.type === 'credit';
          const ccMetrics = isCredit ? computeCreditCardMetrics(wallet) : null;
          const ccBarColor =
            ccMetrics?.utilizationStatus === 'over'
              ? 'bg-[#EF4444]'
              : ccMetrics?.utilizationStatus === 'warning'
                ? 'bg-[#F59E0B]'
                : 'bg-[#B9F32B]';
          const renderCardFooter = (variant: 'official' | 'surface') => {
            if (!showFooter) return null;
            const borderClass = variant === 'official' ? 'border-white/25 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]' : dividerCls;
            const labelTone = variant === 'official' ? 'text-white/85' : subCls;

            if (isCredit && ccMetrics) {
              return (
                <div className={variant === 'official' ? 'space-y-1.5' : 'mt-auto space-y-1.5'}>
                  {ccMetrics.creditLimit > 0 && !isBalanceHidden && (
                    <div
                      className={`h-1 w-full overflow-hidden rounded-full ${
                        variant === 'official'
                          ? 'bg-white/20'
                          : isDarkText
                            ? 'bg-black/10'
                            : 'bg-white/15'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all ${ccBarColor}`}
                        style={{ width: `${Math.min(100, ccMetrics.utilizationPct)}%` }}
                      />
                    </div>
                  )}
                  <div
                    data-testid={`wallet-card-footer-${wallet.id}`}
                    className={`flex items-center justify-between gap-2 border-t ${borderClass} ${
                      compact ? 'pt-1.5 text-[10px]' : 'pt-2 text-[11px] sm:text-xs'
                    } tabular-nums whitespace-nowrap`}
                  >
                    <div className="flex items-baseline gap-1 min-w-0 truncate">
                      <span className={`font-medium ${labelTone}`}>
                        {ccMetrics.overLimitAmount > 0 ? t.wallets.overLimitLabel : t.wallets.availableLimitLabel}
                      </span>
                      <span className="font-bold truncate">
                        {isBalanceHidden
                          ? '•••'
                          : ccMetrics.creditLimit > 0
                            ? formatIDR(
                                ccMetrics.overLimitAmount > 0
                                  ? ccMetrics.overLimitAmount
                                  : ccMetrics.availableLimit
                              )
                            : '—'}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1 shrink-0">
                      <span className={`font-medium ${labelTone}`}>
                        {t.wallets.statementDayLabel} {ccMetrics.statementDay} · {t.wallets.dueDayLabel} {ccMetrics.dueDay}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                data-testid={`wallet-card-footer-${wallet.id}`}
                className={`${variant === 'official' ? '' : 'mt-auto '}flex items-center justify-between gap-2 border-t ${borderClass} ${
                  compact ? 'pt-1.5 text-[10px] sm:text-[11px]' : 'pt-2.5 text-xs'
                } tabular-nums whitespace-nowrap`}
              >
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className={`font-medium ${labelTone}`}>{t.wallets.inLabel}</span>
                  <span className="font-bold">
                    {isBalanceHidden ? '•••' : `+${formatIDR(wallet.monthlyIn)}`}
                  </span>
                </div>
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className={`font-medium ${labelTone}`}>{t.wallets.outLabel}</span>
                  <span className="font-bold">
                    {isBalanceHidden ? '•••' : `-${formatIDR(wallet.monthlyOut)}`}
                  </span>
                </div>
              </div>
            );
          };

          if (customImage && photoOverlayMode === 'photo-only') {
            return (
              /* PURE PHOTO MODE: 0 visual collision with card artwork */
              <div className="sr-only">
                <span>{wallet.name}</span>
                <p data-testid={`wallet-card-balance-${wallet.id}`}>
                  {isBalanceHidden ? mask('') : formatIDR(wallet.balance)}
                </p>
              </div>
            );
          }

          if (customImage && photoOverlayMode === 'balance-only') {
            return (
              /* BALANCE-ONLY MODE: clean bottom-left pill leaving card logos 100% clear */
              <div className="relative z-10 flex h-full flex-col justify-end">
                <div className="flex items-end justify-between gap-2">
                  <div
                    className={`rounded-2xl backdrop-blur-md shadow-sm ${
                      compact ? 'px-3 py-1.5' : 'px-3.5 py-2'
                    } ${
                      isDarkText
                        ? 'bg-white/75 text-[#14170F] ring-1 ring-black/10'
                        : 'bg-black/32 text-white ring-1 ring-white/18'
                    }`}
                  >
                    {isCredit && (
                      <p className="mb-0.5 text-[9px] font-bold uppercase tracking-wider opacity-75">
                        {t.wallets.billLabel}
                      </p>
                    )}
                    <p
                      data-testid={`wallet-card-balance-${wallet.id}`}
                      className={`leading-none font-bold tracking-[-0.03em] tabular-nums whitespace-nowrap ${
                        compact ? 'text-[22px]' : 'text-[26px] sm:text-[28px]'
                      }`}
                    >
                      {isBalanceHidden ? (
                        mask('')
                      ) : (
                        <BalanceText
                          amount={wallet.balance}
                          decimalsClassName={`font-semibold opacity-70 ${
                            compact ? 'text-[12px]' : 'text-[14px] sm:text-[15px]'
                          }`}
                        />
                      )}
                    </p>
                  </div>
                </div>
              </div>
            );
          }

          if (hasOfficialArtwork) {
            return (
              /* OFFICIAL REAL BANK ARTWORK OVERLAY: keeps upper bank logo & chip 100% clear; crisp label + balance + footer over subtle scrim */
              <div className="relative z-10 flex h-full flex-col justify-end">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate font-bold tracking-tight text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] ${
                        compact ? 'text-[11px]' : 'text-[13px]'
                      }`}
                    >
                      {wallet.name}
                    </span>

                    {activeBadge ? (
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                        {activeBadge}
                      </span>
                    ) : isCredit ? (
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                        {t.wallets.billLabel}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <p
                      data-testid={`wallet-card-balance-${wallet.id}`}
                      className={`leading-none font-bold tracking-[-0.03em] tabular-nums whitespace-nowrap text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] ${
                        compact ? 'text-[22px]' : 'text-[31px] sm:text-[34px]'
                      }`}
                    >
                      {isBalanceHidden ? (
                        mask('')
                      ) : (
                        <BalanceText
                          amount={wallet.balance}
                          decimalsClassName={`font-semibold text-white/80 ${
                            compact ? 'text-[12px]' : 'text-[16px] sm:text-[18px]'
                          }`}
                        />
                      )}
                    </p>
                  </div>

                  {renderCardFooter('official')}
                </div>
              </div>
            );
          }

          if (isDefaultDesign) {
            return (
              /* DEFAULT PLAIN SAKU DESIGN */
              <div className="relative z-10 flex h-full flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AppIcon icon={wallet.emoji} fallback="card" className="h-4.5 w-4.5 shrink-0" />
                    <span className="truncate text-[15px] font-bold tracking-tight">
                      {wallet.name}
                    </span>
                  </div>

                  <div className={`flex items-center gap-1.5 shrink-0 text-xs font-semibold ${subCls}`}>
                    <span>{WALLET_TYPE_LABEL[wallet.type]}</span>
                  </div>
                </div>

                <div className="my-auto flex items-baseline justify-between gap-3 py-1">
                  <div>
                    {isCredit && !compact && (
                      <p className={`mb-0.5 text-[10px] font-bold uppercase tracking-wider ${subCls}`}>
                        {t.wallets.billLabel}
                      </p>
                    )}
                    <p
                      data-testid={`wallet-card-balance-${wallet.id}`}
                      className={`leading-none font-bold tracking-[-0.03em] tabular-nums whitespace-nowrap ${
                        compact ? 'text-[24px]' : 'text-[35px] sm:text-[38px]'
                      }`}
                    >
                      {isBalanceHidden ? (
                        mask('')
                      ) : (
                        <BalanceText
                          amount={wallet.balance}
                          decimalsClassName={`font-semibold ${subCls} ${
                            compact ? 'text-[13px]' : 'text-[18px] sm:text-[20px]'
                          }`}
                        />
                      )}
                    </p>
                  </div>

                  {activeBadge ? (
                    <span className={`text-[11px] font-bold uppercase tracking-wide shrink-0 ${subCls}`}>
                      {activeBadge}
                    </span>
                  ) : isCredit && ccMetrics && ccMetrics.creditLimit > 0 ? (
                    <span className={`text-[11px] font-bold uppercase tracking-wide shrink-0 ${subCls}`}>
                      {ccMetrics.utilizationPct}% limit
                    </span>
                  ) : null}
                </div>

                {renderCardFooter('surface')}
              </div>
            );
          }

          return (
            /* E-WALLET / CUSTOM ('Bebas') CARD DESIGN */
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <BrandWordmark design={design} template={template} wallet={wallet} isDarkText={isDarkText} />
                  <div className="flex items-center gap-2 shrink-0">
                    {showContactless && (
                      <ContactlessSvg className={subCls} />
                    )}
                    <CardNetworkEmblem badge={networkBadge} isDarkText={isDarkText} />
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {showCardDetails && showChip && <EmvChipSvg isLightCard={isDarkText} />}
                    <span className={`truncate text-xs font-semibold tabular-nums ${subCls}`}>
                      {!showCardDetails
                        ? '•••• ••••'
                        : wallet.cardNumberLast4
                          ? `•••• ${wallet.cardNumberLast4}`
                          : template?.category === 'ewallet' && template.brandWordmark
                            ? wallet.name.toLowerCase().includes(template.brandWordmark.toLowerCase())
                              ? template.tierLabel || template.subtitle || WALLET_TYPE_LABEL[wallet.type]
                              : `${template.brandWordmark} · ${template.subtitle || WALLET_TYPE_LABEL[wallet.type]}`
                            : template?.subtitle || WALLET_TYPE_LABEL[wallet.type]}
                    </span>
                  </div>

                  {activeBadge ? (
                    <span className={`text-[11px] font-bold uppercase tracking-wide shrink-0 ${subCls}`}>
                      {activeBadge}
                    </span>
                  ) : isCredit ? (
                    <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${subCls}`}>
                      {t.wallets.billLabel}
                    </span>
                  ) : null}
                </div>

                <div className={compact ? 'mt-2' : 'mt-3'}>
                  <p
                    data-testid={`wallet-card-balance-${wallet.id}`}
                    className={`leading-none font-bold tracking-[-0.03em] tabular-nums whitespace-nowrap ${
                      compact ? 'text-[24px]' : 'text-[33px] sm:text-[36px]'
                    }`}
                  >
                    {isBalanceHidden ? (
                      mask('')
                    ) : (
                      <BalanceText
                        amount={wallet.balance}
                        decimalsClassName={`font-semibold ${subCls} ${
                          compact ? 'text-[13px]' : 'text-[17px] sm:text-[19px]'
                        }`}
                      />
                    )}
                  </p>
                </div>
              </div>

              {renderCardFooter('surface')}
            </div>
          );
        })()}
      </motion.div>
    </div>
  );
});


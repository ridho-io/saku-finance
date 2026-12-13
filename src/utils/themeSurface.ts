import type { AppThemeMode } from '../types/finance';

export interface ThemeSurfaceTokens {
  isLight: boolean;
  isDarkSheet: boolean;
  appCanvas: string;
  topTitleText: string;
  topMutedText: string;
  topAccentText: string;
  headerButton: string;
  sheet: string;
  sheetEmbedded: string;
  card: string;
  cardInteractive: string;
  divider: string;
  primaryText: string;
  secondaryText: string;
  mutedText: string;
  iconCircle: string;
  pillTrack: string;
  pillInactive: string;
  pillActive: string;
  accentTextOnSurface: string;
}

export function getThemeSurfaceTokens(theme: AppThemeMode = 'dark'): ThemeSurfaceTokens {
  if (theme === 'light') {
    return {
      isLight: true,
      isDarkSheet: false,
      appCanvas: 'bg-[#F4F5F2] text-neutral-900',
      topTitleText: 'text-neutral-900',
      topMutedText: 'text-neutral-500',
      topAccentText: 'text-[var(--saku-accent-light-ink)]',
      headerButton: 'bg-neutral-200/80 text-neutral-900 hover:bg-neutral-200',
      sheet:
        'bg-white text-neutral-900 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.05]',
      sheetEmbedded: 'bg-white text-neutral-900',
      card: 'bg-white text-neutral-900 shadow-xs ring-1 ring-black/[0.06]',
      cardInteractive: 'bg-white text-neutral-900 shadow-xs ring-1 ring-black/[0.06] hover:bg-neutral-50',
      divider: 'divide-neutral-100 border-neutral-100',
      primaryText: 'text-neutral-900',
      secondaryText: 'text-neutral-600',
      mutedText: 'text-neutral-400',
      iconCircle: 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200',
      pillTrack: 'bg-neutral-100',
      pillInactive: 'bg-[#F4F5F2] text-neutral-600 hover:bg-neutral-200/80 hover:text-neutral-900',
      pillActive: 'bg-[#0E1109] text-white',
      accentTextOnSurface: 'text-[var(--saku-accent-light-ink)]',
    };
  }

  if (theme === 'dark') {
    return {
      isLight: false,
      isDarkSheet: true,
      appCanvas: 'bg-[#0E1109] text-white',
      topTitleText: 'text-white',
      topMutedText: 'text-white/70',
      topAccentText: 'text-saku-lime',
      headerButton: 'bg-white/[0.08] text-white hover:bg-white/[0.14]',
      sheet:
        'bg-[#171A12] text-white shadow-[0_-10px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/[0.08]',
      sheetEmbedded: 'bg-[#171A12] text-white',
      card: 'bg-[#1D2017] text-white ring-1 ring-white/[0.08]',
      cardInteractive: 'bg-[#1D2017] text-white ring-1 ring-white/[0.08] hover:bg-[#24281D]',
      divider: 'divide-white/[0.07] border-white/[0.07]',
      primaryText: 'text-white',
      secondaryText: 'text-[#A4AA9C]',
      mutedText: 'text-[#7C8375]',
      iconCircle: 'bg-white/[0.08] text-white hover:bg-white/[0.14]',
      pillTrack: 'bg-white/[0.06]',
      pillInactive: 'bg-white/[0.07] text-[#A4AA9C] hover:bg-white/[0.12] hover:text-white',
      pillActive: 'bg-saku-lime text-[var(--saku-accent-fg)]',
      accentTextOnSurface: 'text-saku-lime',
    };
  }

  // Default / 'duotone': Deep dark olive header + crisp white bottom sheet
  return {
    isLight: false,
    isDarkSheet: false,
    appCanvas: 'bg-[#0E1109] text-white',
    topTitleText: 'text-white',
    topMutedText: 'text-white/70',
    topAccentText: 'text-saku-lime',
    headerButton: 'bg-white/[0.08] text-white hover:bg-white/[0.14]',
    sheet:
      'bg-white text-neutral-900 shadow-[0_-10px_40px_rgba(0,0,0,0.28)] ring-1 ring-black/[0.04]',
    sheetEmbedded: 'bg-white text-neutral-900',
    card: 'bg-[#1D2017] text-white ring-1 ring-white/[0.08]',
    cardInteractive: 'bg-[#1D2017] text-white ring-1 ring-white/[0.08] hover:bg-[#24281D]',
    divider: 'divide-neutral-100 border-neutral-100',
    primaryText: 'text-neutral-900',
    secondaryText: 'text-neutral-500',
    mutedText: 'text-neutral-400',
    iconCircle: 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200',
    pillTrack: 'bg-neutral-100',
    pillInactive: 'bg-[#F4F5F2] text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900',
    pillActive: 'bg-[#0E1109] text-white',
    accentTextOnSurface: 'text-[var(--saku-accent-light-ink)]',
  };
}

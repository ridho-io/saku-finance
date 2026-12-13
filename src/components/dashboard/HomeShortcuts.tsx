import {
  ArrowDownLeft,
  Bot,
  CalendarDays,
  Gauge,
  Gem,
  Handshake,
  Nfc,
  PieChart,
  Plus,
  Repeat,
  Sparkles,
  Target,
  Users,
  Wallet as WalletIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AppSettings, AppThemeMode, HomeShortcut } from '../../types/finance';
import { getTranslations } from '../../utils/i18n';
import { formatShortcutSublabel } from '../../utils/shortcuts';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';

interface HomeShortcutsProps {
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  onTriggerShortcut: (shortcut: HomeShortcut) => void;
  onOpenManager: () => void;
}

function ShortcutGlyph({ shortcut }: { shortcut: HomeShortcut }) {
  if (shortcut.action === 'open_income') {
    return <ArrowDownLeft className="h-5 w-5 text-saku-lime stroke-[2.2]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_ai_input') {
    return <Sparkles className="h-5 w-5 text-saku-lime stroke-[2.2]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_analytics') {
    return <PieChart className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_wallets') {
    return <WalletIcon className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_budgeting') {
    return <Gauge className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_subscriptions') {
    return <Repeat className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_targets') {
    return <Target className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_debts') {
    return <Handshake className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_assets') {
    return <Gem className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_calendar') {
    return <CalendarDays className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_split_bill') {
    return <Users className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_emoney') {
    return <Nfc className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  if (shortcut.action === 'open_savvy') {
    return <Bot className="h-5 w-5 text-saku-lime stroke-[2.1]" aria-hidden="true" />;
  }
  return (
    <AppIcon icon={shortcut.emoji} fallback="zap" className="h-5 w-5 text-saku-lime" strokeWidth={2.1} />
  );
}

export function HomeShortcuts({
  shortcuts,
  theme = 'duotone',
  language = 'Indonesia',
  onTriggerShortcut,
  onOpenManager,
}: HomeShortcutsProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isLight = surface.isLight;
  const t = getTranslations(language).home;

  return (
    <section aria-label={t.shortcuts} className="pb-3">
      <div className="flex items-center justify-between px-5 pb-1.5">
        <h2 className={`text-xs font-semibold tracking-wide ${surface.topMutedText}`}>
          {t.shortcuts}
        </h2>
        <button
          type="button"
          onClick={onOpenManager}
          aria-label={language === 'English' ? 'Edit shortcuts' : 'Atur pintasan'}
          className={`min-h-[40px] px-2.5 -mr-2.5 -my-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-saku-lime ${
            isLight
              ? 'text-[var(--saku-accent-light-ink)] hover:bg-neutral-200/70'
              : 'text-saku-lime hover:bg-white/[0.06]'
          }`}
        >
          {t.manage}
        </button>
      </div>

      <div
        data-testid="home-shortcuts-strip"
        className="no-scrollbar flex items-start gap-2.5 overflow-x-auto px-5 pb-0.5 lg:flex-wrap"
      >
        {shortcuts.map((shortcut) => {
          const sublabel = formatShortcutSublabel(shortcut);

          return (
            <motion.button
              key={shortcut.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onTriggerShortcut(shortcut)}
              data-testid={`shortcut-${shortcut.id}`}
              aria-label={
                sublabel ? `${shortcut.label}, ${sublabel}` : shortcut.label
              }
              className="group flex min-w-[64px] max-w-[72px] shrink-0 flex-col items-center gap-1.5 rounded-2xl py-1 text-center focus-visible:outline-2 focus-visible:outline-saku-lime"
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-[18px] transition-colors ${
                  isLight
                    ? 'bg-[#14170F] ring-1 ring-black/10 group-hover:bg-[#1E2317]'
                    : 'bg-[#1D2017] ring-1 ring-white/[0.06] group-hover:bg-[#262B1E]'
                }`}
              >
                <ShortcutGlyph shortcut={shortcut} />
              </span>
              <span
                className={`w-full truncate text-[11px] font-semibold leading-tight ${
                  isLight ? 'text-neutral-900' : 'text-white/95'
                }`}
              >
                {shortcut.label}
              </span>
              {sublabel && (
                <span
                  className={`-mt-1 text-[10px] font-medium tabular-nums leading-none whitespace-nowrap ${surface.topMutedText}`}
                >
                  {sublabel}
                </span>
              )}
            </motion.button>
          );
        })}

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onOpenManager}
          aria-label={language === 'English' ? 'Add new shortcut' : 'Tambah pintasan baru'}
          className="group flex min-w-[64px] shrink-0 flex-col items-center gap-1.5 rounded-2xl py-1 text-center focus-visible:outline-2 focus-visible:outline-saku-lime"
        >
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-[18px] border border-dashed transition-colors ${
              isLight
                ? 'border-neutral-300 bg-white/80 text-neutral-500 group-hover:border-neutral-900 group-hover:text-neutral-900'
                : 'border-white/25 bg-white/[0.04] text-[#9EA496] group-hover:border-saku-lime/60 group-hover:text-white'
            }`}
          >
            <Plus className="h-5 w-5" />
          </span>
          <span
            className={`text-[11px] font-semibold leading-tight whitespace-nowrap ${
              isLight
                ? 'text-neutral-500 group-hover:text-neutral-900'
                : 'text-[#9EA496] group-hover:text-white'
            }`}
          >
            {t.newShortcut}
          </span>
        </motion.button>
      </div>
    </section>
  );
}

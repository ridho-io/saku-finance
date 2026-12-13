import { Home, LayoutGrid, PieChart, Plus, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { memo } from 'react';
import type { AppSettings, AppThemeMode, NavbarStyle, NavTab } from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import { getTranslations } from '../../utils/i18n';
import { getLiquidGlassStyleTokens, parseLiquidGlassConfig } from '../../utils/preferences';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface FloatingNavProps {
  activeTab: NavTab;
  navbarStyle?: NavbarStyle;
  glassStyle?: string;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  onChangeTab: (tab: NavTab) => void;
  onOpenAdd: () => void;
}

export const FloatingNav = memo(function FloatingNav({
  activeTab,
  navbarStyle = 'default',
  glassStyle,
  theme = 'duotone',
  language = 'Indonesia',
  onChangeTab,
  onOpenAdd,
}: FloatingNavProps) {
  const t = getTranslations(language).nav;
  const surface = getThemeSurfaceTokens(theme);
  const isDarkSheet = surface.isDarkSheet;

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'wallets', label: t.wallets, icon: Wallet },
    { id: 'analytics', label: t.analytics, icon: PieChart },
    { id: 'more', label: t.more, icon: LayoutGrid },
  ];

  const isGlass = navbarStyle === 'glass';
  const glassCfg = parseLiquidGlassConfig(glassStyle);
  const glassTokens = getLiquidGlassStyleTokens(glassCfg, isDarkSheet);

  const renderTabButton = (item: { id: NavTab; label: string; icon: typeof Home }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;

    const activeTextClass = isGlass
      ? isDarkSheet
        ? 'text-white'
        : 'text-[#0E1109]'
      : 'text-[#0E1109]';

    const inactiveTextClass = isGlass
      ? isDarkSheet
        ? 'text-white/75 hover:text-white'
        : 'text-[#14180E]/80 hover:text-[#0E1109]'
      : 'text-[#969D8F] hover:text-white';

    return (
      <button
        key={item.id}
        type="button"
        data-testid={`nav-tab-${item.id}`}
        onClick={() => {
          if (!isActive) triggerHaptic('tap');
          onChangeTab(item.id);
        }}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-saku-lime ${
          isGlass
            ? 'h-12 min-w-[58px] sm:min-w-[66px] px-2 flex-col items-center justify-center gap-0.5'
            : 'h-12 w-[56px] sm:w-[64px] items-center justify-center'
        } ${isActive ? activeTextClass : inactiveTextClass}`}
      >
        {isActive && (
          <motion.span
            layoutId="floating-nav-pill"
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            style={
              isGlass
                ? {
                    background: glassTokens.activePillBackground,
                    boxShadow: glassTokens.activePillShadow,
                  }
                : undefined
            }
            className={`absolute inset-0 rounded-full ${
              isGlass
                ? isDarkSheet
                  ? 'ring-1 ring-white/40'
                  : 'ring-1 ring-white/95'
                : 'bg-white shadow-sm'
            }`}
          />
        )}
        <Icon
          className={`relative z-10 ${
            isGlass ? 'h-[19px] w-[19px] stroke-[2.2]' : 'h-[21px] w-[21px] stroke-[2.1]'
          }`}
        />
        {isGlass && (
          <span className="relative z-10 max-w-[58px] truncate text-[10px] font-bold leading-none tracking-[-0.01em] whitespace-nowrap">
            {item.label}
          </span>
        )}
      </button>
    );
  };

  const navInlineStyle = isGlass
    ? {
        background: glassTokens.navBackground,
        borderColor: glassTokens.navBorderColor,
        boxShadow: glassTokens.navBoxShadow,
        backdropFilter: glassTokens.backdropFilter,
        WebkitBackdropFilter: glassTokens.backdropFilter,
      }
    : undefined;

  const navContainerClasses = isGlass
    ? 'border'
    : 'border border-white/10 bg-[#12150D]/[0.97] shadow-[0_14px_40px_rgba(0,0,0,0.45)]';

  const orbInlineStyle = isGlass
    ? {
        borderColor: glassTokens.orbBorderColor,
        boxShadow: glassTokens.orbBoxShadow,
      }
    : undefined;

  const detachedAddClasses = isGlass
    ? isDarkSheet
      ? 'bg-saku-lime text-[var(--saku-accent-fg)] border hover:bg-saku-lime-hover'
      : 'bg-saku-lime text-[var(--saku-accent-fg)] border ring-1 ring-white/80 hover:bg-saku-lime-hover'
    : 'bg-saku-lime text-[var(--saku-accent-fg)] border border-black/15 shadow-[0_14px_36px_rgba(0,0,0,0.38)] hover:bg-saku-lime-hover';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-safe">
      <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3">
        {/* Main 4-Tab Pill */}
        <nav
          aria-label={language === 'English' ? 'Main navigation' : 'Navigasi utama'}
          data-testid="nav-main-pill"
          data-navbar-style={isGlass ? 'glass' : navbarStyle}
          style={navInlineStyle}
          className={`saku-radius-keep flex items-center rounded-full p-1.5 transition-colors transform-gpu ${
            isGlass ? 'gap-0.5 sm:gap-1' : 'gap-1'
          } ${navContainerClasses}`}
        >
          {navItems.map(renderTabButton)}
        </nav>

        {/* Detached Right Quick-Add Orb */}
        <motion.button
          type="button"
          data-testid="nav-add-btn"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            triggerHaptic('tap');
            onOpenAdd();
          }}
          aria-label={t.addTx}
          style={orbInlineStyle}
          className={`saku-radius-keep relative flex h-[56px] w-[56px] sm:h-[58px] sm:w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-full transition-colors transform-gpu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saku-lime ${detachedAddClasses}`}
        >
          {isGlass && glassTokens.showSheen && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.52),transparent_62%)]"
            />
          )}
          <Plus className="relative z-10 h-6 w-6 stroke-[2.6]" />
        </motion.button>
      </div>
    </div>
  );
});

import React from 'react';
import { Bookmark, ChevronRight, X } from 'lucide-react';
import type { PortalLayoutMode } from './PortalReadingBar';

export type PortalButtonGroupTone =
  | 'terracotta'
  | 'amber'
  | 'olive'
  | 'plum'
  | 'fundamental'
  | 'finance'
  | 'attention'
  | 'growth'
  | 'silver'
  | 'core'
  | 'flow'
  | 'results'
  | 'management';

interface PortalAccordionSectionProps {
  id: string;
  indexLabel?: string;
  title: string;
  summary?: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  badge?: number | string;
  badgeTone?: 'default' | 'alert' | 'success';
  variant?: 'admin' | 'developer';
  groupTone?: PortalButtonGroupTone;
  layoutMode?: PortalLayoutMode;
  highlighted?: boolean;
  dimmed?: boolean;
  matchHint?: string;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  children: React.ReactNode;
}

/**
 * Calm, minimalist, symmetrical collapsible section for Admin and Developer Portals.
 * - Collapsed: Clean single-elevation hairline tile with semantic chromatic left stripe, unclipped title, and optional bookmark flag.
 * - Highlighted (Global Search): Subtle gold ring + matched topic cue.
 * - Opened: Full-width workspace with a sleek, low-height header and borderless close/bookmark controls.
 */
export const PortalAccordionSection: React.FC<PortalAccordionSectionProps> = ({
  id,
  indexLabel,
  title,
  summary,
  icon,
  isOpen,
  onToggle,
  badge,
  badgeTone = 'default',
  variant = 'admin',
  groupTone = 'management',
  highlighted = false,
  dimmed = false,
  matchHint,
  isBookmarked = false,
  onToggleBookmark,
  children,
}) => {
  const isDev = variant === 'developer';
  const hasBadge =
    badge !== undefined &&
    badge !== '' &&
    (typeof badge !== 'number' || badge > 0);

  const openBadgeClass = isDev
    ? 'text-[#F0B41E]'
    : 'text-[#FAF6EA]/85';

  const collapsedBadgeClass = (() => {
    if (badgeTone === 'alert') {
      return 'text-[#B84A27] font-extrabold';
    }
    if (badgeTone === 'success') {
      return 'text-[#3E482A] font-bold';
    }
    return 'text-[#6B4D3E] font-semibold';
  })();

  const collapsedToneStyles = (() => {
    if (highlighted) {
      return {
        button: 'bg-[#FFF9E8] border-[#F0B41E] border-l-[3px] border-l-[#D99B16] text-[#2D1C15]',
        index: 'text-[#9A6700] font-bold',
        icon: 'text-[#9A6700]',
        chevron: 'text-[#9A6700]/65',
      };
    }
    // 1. Terracota (Laranja-avermelhado editorial) — Operação / Sistema & Ar
    if (groupTone === 'terracotta' || groupTone === 'attention') {
      return {
        button:
          'bg-[#FDF3EE] border-[#B84A27]/24 border-l-[3px] border-l-[#B84A27] hover:bg-[#F9E6DD] hover:border-[#B84A27]/45 text-[#2D1C15]',
        index: 'text-[#9E3B1C] font-bold',
        icon: 'text-[#B84A27]',
        chevron: 'text-[#9E3B1C]/55 group-hover:text-[#7E2D13]',
      };
    }
    // 2. Âmbar / Ouro Queimado editorial — Fluxo & Caixa / Negócio & Marca
    if (
      groupTone === 'amber' ||
      groupTone === 'fundamental' ||
      groupTone === 'core'
    ) {
      return {
        button:
          'bg-[#FDF8E8] border-[#B7791F]/28 border-l-[3px] border-l-[#B7791F] hover:bg-[#F9EECA] hover:border-[#B7791F]/48 text-[#2D1C15]',
        index: 'text-[#8F5D14] font-bold',
        icon: 'text-[#B7791F]',
        chevron: 'text-[#8F5D14]/55 group-hover:text-[#6E450B]',
      };
    }
    // 3. Verde-Oliva editorial — Loja & Equipe / Cofre & Base
    if (
      groupTone === 'olive' ||
      groupTone === 'finance' ||
      groupTone === 'flow' ||
      groupTone === 'results'
    ) {
      return {
        button:
          'bg-[#F1F6EF] border-[#3E482A]/24 border-l-[3px] border-l-[#3E482A] hover:bg-[#E4EFE1] hover:border-[#3E482A]/45 text-[#2D1C15]',
        index: 'text-[#3E482A] font-bold',
        icon: 'text-[#3E482A]',
        chevron: 'text-[#3E482A]/55 group-hover:text-[#2B331C]',
      };
    }
    // 4. Violeta Ameixa editorial — Oficina & Marca / Oficina & Kits
    if (groupTone === 'plum' || groupTone === 'growth') {
      return {
        button:
          'bg-[#F6F1FA] border-[#6B3FA0]/24 border-l-[3px] border-l-[#6B3FA0] hover:bg-[#ECE2F6] hover:border-[#6B3FA0]/45 text-[#2D1C15]',
        index: 'text-[#5A328B] font-bold',
        icon: 'text-[#6B3FA0]',
        chevron: 'text-[#5A328B]/55 group-hover:text-[#44236C]',
      };
    }
    if (groupTone === 'silver') {
      return {
        button:
          'bg-[#EEF0F3] border-[#6E7781]/28 hover:bg-[#E4E7EC] hover:border-[#57606A]/45 text-[#2D1C15]',
        index: 'text-[#57606A] font-bold',
        icon: 'text-[#525B65]',
        chevron: 'text-[#57606A]/55 group-hover:text-[#3B434D]',
      };
    }
    return {
      button:
        'bg-[#FFFFFF] border-[#2D1C15]/12 hover:border-[#3E482A]/35 hover:bg-[#FAF6EA]/85 text-[#2D1C15]',
      index: 'text-[#6B4D3E]/65 group-hover:text-[#3E482A] font-semibold',
      icon: 'text-[#2D1C15]/80 group-hover:text-[#2D1C15]',
      chevron: 'text-[#6B4D3E]/45 group-hover:text-[#3E482A]',
    };
  })();

  if (!isOpen) {
    return (
      <section
        id={id}
        data-search-highlighted={highlighted ? 'true' : 'false'}
        className={`scroll-mt-4 min-w-0 max-w-full font-brand-sans transition-opacity ${
          dimmed ? 'opacity-30' : 'opacity-100'
        }`}
      >
        <div
          className={`group w-full min-h-[44px] rounded-[4px] border flex items-stretch justify-between transition-colors ${collapsedToneStyles.button}`}
        >
          <button
            type="button"
            aria-expanded={false}
            aria-controls={`${id}-panel`}
            onClick={onToggle}
            className="flex-1 min-w-0 px-3 py-2 text-left flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {indexLabel && (
                <span
                  aria-hidden="true"
                  className={`font-price tabular-nums text-[10.5px] w-4 text-left shrink-0 transition-colors ${collapsedToneStyles.index}`}
                >
                  {indexLabel}
                </span>
              )}
              <span className={`shrink-0 transition-colors ${collapsedToneStyles.icon}`}>
                {icon}
              </span>

              <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <h2 className="text-[12px] font-semibold tracking-[0.015em] leading-snug text-[#2D1C15] break-words">
                  {title}
                </h2>
                {highlighted && matchHint && matchHint.toLowerCase() !== title.toLowerCase() && (
                  <span className="text-[10.5px] font-medium text-[#3E482A] leading-snug">
                    · {matchHint}
                  </span>
                )}
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 shrink-0">
              {hasBadge && (
                <span
                  className={`font-price tabular-nums text-[11px] whitespace-nowrap ${collapsedBadgeClass}`}
                >
                  {badgeTone === 'alert' ? `● ${badge}` : badge}
                </span>
              )}
              <ChevronRight
                className={`w-3.5 h-3.5 transition-colors shrink-0 ${
                  collapsedToneStyles.chevron ?? 'text-[#6B4D3E]/45 group-hover:text-[#3E482A]'
                }`}
              />
            </span>
          </button>

          {onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? `Desafixar ${title}` : `Fixar ${title} nos atalhos`}
              title={isBookmarked ? 'Fixado nos atalhos — toque para remover' : 'Fixar nos atalhos rápidos'}
              className={`w-9 shrink-0 flex items-center justify-center transition-colors ${
                isBookmarked
                  ? 'text-[#B57B0E]'
                  : 'text-[#6B4D3E]/35 hover:text-[#3E482A]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      id={id}
      className={`scroll-mt-14 w-full min-w-0 max-w-full rounded-xl border overflow-x-clip transition-colors font-brand-sans bg-[#FFFFFF] ${
        isDev
          ? 'border-[#2D1C15]/25'
          : 'border-[#2D1C15]/14'
      }`}
    >
      <div
        className={`w-full min-h-[42px] px-3 sm:px-4 py-1.5 rounded-t-[11px] flex items-center justify-between gap-2.5 ${
          isDev ? 'bg-[#2D1C15] text-[#FAF6EA]' : 'bg-[#3E482A] text-[#FAF6EA]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
          <span className="shrink-0 text-[#F0B41E]">{icon}</span>
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              {indexLabel && (
                <span className="font-price tabular-nums text-[11px] font-semibold text-[#F0B41E]/85 shrink-0">
                  {indexLabel}
                </span>
              )}
              <h2
                className={`text-xs sm:text-[13px] font-bold uppercase tracking-wider leading-snug ${
                  isDev ? 'text-[#F0B41E]' : 'text-[#FAF6EA]'
                }`}
              >
                {title}
              </h2>
              {hasBadge && (
                <span
                  className={`font-price tabular-nums text-[11px] font-semibold whitespace-nowrap shrink-0 ${openBadgeClass}`}
                >
                  · {badge}
                </span>
              )}
            </div>
            {summary && (
              <p className="text-[11px] leading-snug text-[#FAF6EA]/80 hidden sm:block">
                {summary}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? `Desafixar ${title}` : `Fixar ${title} nos atalhos`}
              title={isBookmarked ? 'Fixado nos atalhos' : 'Fixar nos atalhos'}
              className={`min-h-[32px] px-2 bg-transparent flex items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                isBookmarked
                  ? 'text-[#F0B41E]'
                  : 'text-[#FAF6EA]/70 hover:text-[#F0B41E]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5 shrink-0"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
              <span className="hidden md:inline">{isBookmarked ? 'Fixado' : 'Fixar'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-label={`Fechar ${title}`}
            title="Fechar seção"
            className="min-h-[32px] px-2 bg-transparent hover:text-[#F0B41E] text-[#FAF6EA] flex items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wider shrink-0 transition-colors"
          >
            <X className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Fechar</span>
          </button>
        </div>
      </div>

      <div
        id={`${id}-panel`}
        className="p-2 sm:p-4 bg-[#FBF7F0]/45 rounded-b-[11px] min-w-0 max-w-full"
      >
        {children}
      </div>
    </section>
  );
};

import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronRight, CornerDownLeft, Search, X } from 'lucide-react';
import {
  AccordionIntentIndexItem,
  AccordionIntentMatch,
  SmartSearchDetailedResult,
  SmartSearchEntry,
  analyzeQueryIntents,
  computeAccordionIntentMatches,
  searchSmartEntriesDetailed,
} from '../../utils/smartSearchEngine';

export type PortalAccordionSearchIndexItem = AccordionIntentIndexItem;
export type PortalAccordionMatch = AccordionIntentMatch;

export function computePortalAccordionMatches(
  query: string,
  index: PortalAccordionSearchIndexItem[]
): Map<string, PortalAccordionMatch> {
  return computeAccordionIntentMatches(query, index);
}

interface PortalGlobalSearchBarProps {
  query: string;
  onChangeQuery: (next: string) => void;
  matches: Map<string, PortalAccordionMatch>;
  onOpenTopMatch: (id: string) => void;
  /** Full-portal searchable entries (tools, Safety & Vida, Gastronomia, Manuals, Errors, Products, Supplies, Vault) */
  deepEntries?: SmartSearchEntry[];
  onOpenDeepSearch?: () => void;
  placeholder?: string;
  variant?: 'admin' | 'developer';
  /** Right-aligned compact utility slot (e.g. vertical three-dots `⋮` accessibility menu) */
  rightSlot?: React.ReactNode;
  /** When true, displays an instant floating list of matching sections so users can switch topics without closing or scrolling */
  isSectionOpen?: boolean;
  /** Keeps the search + `⋮` bar pinned at the top of the viewport without scrolling */
  sticky?: boolean;
}

export const PortalGlobalSearchBar: React.FC<PortalGlobalSearchBarProps> = ({
  query,
  onChangeQuery,
  matches,
  onOpenTopMatch,
  deepEntries,
  onOpenDeepSearch,
  placeholder = 'Buscar seção, tópico ou subseção...',
  variant = 'admin',
  rightSlot,
  isSectionOpen = false,
  sticky = true,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasQuery = query.trim().length > 0;
  const isDev = variant === 'developer';

  const sortedMatches = useMemo<PortalAccordionMatch[]>(() => {
    return Array.from(matches.values()).sort((a, b) => b.score - a.score);
  }, [matches]);

  const deepMatches = useMemo<SmartSearchDetailedResult[]>(() => {
    if (!hasQuery || !deepEntries || deepEntries.length === 0) return [];
    return searchSmartEntriesDetailed(deepEntries, query, 12);
  }, [hasQuery, deepEntries, query]);

  const topMatch = sortedMatches[0] || null;
  const topDeepMatch = deepMatches[0] || null;
  const queryIntent = useMemo(() => analyzeQueryIntents(query), [query]);

  // Show instant unified tray whenever the user types so sections, tools, manuals,
  // Safety & Vida (Primeiros Socorros), Gastronomia, Errors, and live items are ALWAYS immediately reachable
  const showInstantTray = hasQuery;

  const handleSelectDeepEntry = (entry: SmartSearchEntry) => {
    onChangeQuery('');
    entry.onSelect();
  };

  // Global '/' keyboard shortcut to focus search immediately on desktop counter terminals
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && hasQuery) {
      e.preventDefault();
      onChangeQuery('');
      return;
    }
    if (e.key === 'Enter') {
      if (topDeepMatch && (!topMatch || topDeepMatch.score >= topMatch.score)) {
        e.preventDefault();
        handleSelectDeepEntry(topDeepMatch.entry);
      } else if (topMatch) {
        e.preventDefault();
        onOpenTopMatch(topMatch.id);
      } else if (topDeepMatch) {
        e.preventDefault();
        handleSelectDeepEntry(topDeepMatch.entry);
      }
    }
  };

  const primaryQuickLabel =
    topDeepMatch && (!topMatch || topDeepMatch.score >= topMatch.score)
      ? topDeepMatch.entry.title
      : topMatch?.title || null;

  const triggerPrimaryQuickOpen = () => {
    if (topDeepMatch && (!topMatch || topDeepMatch.score >= topMatch.score)) {
      handleSelectDeepEntry(topDeepMatch.entry);
    } else if (topMatch) {
      onOpenTopMatch(topMatch.id);
    } else if (topDeepMatch) {
      handleSelectDeepEntry(topDeepMatch.entry);
    }
  };

  const hasAnyResults = sortedMatches.length > 0 || deepMatches.length > 0;

  return (
    <div
      role="search"
      data-portal-toolbar="true"
      data-portal-search-bar={sticky ? 'true' : undefined}
      aria-label={
        isDev
          ? 'Busca global do painel do desenvolvedor'
          : 'Busca global do painel administrativo'
      }
      className={`${
        sticky
          ? 'sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-xs rounded-lg border border-[#2D1C15]/12 px-2.5 py-0.5'
          : 'border-b border-[#2D1C15]/12 pb-1'
      } font-brand-sans relative`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <div className="relative flex-1 min-w-0 flex items-center">
          <Search
            className={`w-3.5 h-3.5 shrink-0 pointer-events-none ${
              isDev ? 'text-[#2D1C15]' : 'text-[#3E482A]'
            }`}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onChangeQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-keyshortcuts="/"
            className="w-full min-h-[38px] bg-transparent border-0 pl-2 pr-9 text-xs sm:text-[13px] text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
          />
          {hasQuery ? (
            <button
              type="button"
              onClick={() => onChangeQuery('')}
              aria-label="Limpar busca global"
              title="Limpar busca"
              className="absolute right-0 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              title="Pressione / para pesquisar rapidamente"
              className="hidden sm:inline-flex items-center justify-center absolute right-1 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#6B4D3E]/65 border border-[#2D1C15]/14 rounded-[3px] pointer-events-none select-none"
            >
              /
            </kbd>
          )}
        </div>

        {/* Inline Match CTA when panoramic (section closed) */}
        {hasQuery && !isSectionOpen && primaryQuickLabel && (
          <div className="hidden sm:flex items-center gap-1.5 shrink-0 text-xs">
            <button
              type="button"
              onClick={triggerPrimaryQuickOpen}
              className="min-h-[32px] px-2.5 rounded-[3px] bg-[#F0B41E]/22 hover:bg-[#F0B41E]/35 text-[#2D1C15] text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span className="truncate max-w-[240px]">
                Abrir <strong className="uppercase">{primaryQuickLabel}</strong>
              </span>
              <CornerDownLeft className="w-3 h-3 shrink-0" />
            </button>
          </div>
        )}

        {/* Right slot: single clean vertical three-dots `⋮` accessibility menu */}
        {rightSlot && (
          <div className="shrink-0 flex items-center border-l border-[#2D1C15]/10 pl-1">
            {rightSlot}
          </div>
        )}
      </div>

      {/* Instant Unified Full-Portal Search Results Tray */}
      {showInstantTray && (
        <div className="mt-1.5 pt-1.5 pb-1.5 border-t border-[#2D1C15]/10 space-y-2 text-xs">
          {queryIntent.topIntent && queryIntent.meaningfulTokens.length >= 2 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#3E482A] font-semibold px-0.5">
              <span>
                Finalidade reconhecida: <strong>{queryIntent.topIntent.label}</strong>
              </span>
              <span className="font-mono tabular-nums text-[10px] text-[#6B4D3E]">
                {queryIntent.topIntent.matchedCount}/{queryIntent.meaningfulTokens.length} palavras
              </span>
            </div>
          )}

          {hasAnyResults ? (
            <div className="space-y-2">
              {/* Section & Quick-Tool Shortcuts */}
              {sortedMatches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {sortedMatches.slice(0, 6).map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenTopMatch(m.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-[4px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        idx === 0 && !topDeepMatch
                          ? 'bg-[#3E482A] text-[#FAF6EA] hover:bg-[#2F3720]'
                          : 'bg-[#F8F2EA] border border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
                      }`}
                    >
                      <span className="truncate max-w-[230px]">{m.title}</span>
                      {m.totalTokens >= 2 && m.matchedTokens >= 2 ? (
                        <span className="opacity-75 font-mono font-semibold text-[10px] tabular-nums">
                          · {m.matchedTokens}/{m.totalTokens}
                        </span>
                      ) : (
                        m.matchedLabel.toLowerCase() !== m.title.toLowerCase() && (
                          <span className="opacity-70 font-normal truncate max-w-[140px]">
                            · {m.matchedLabel}
                          </span>
                        )
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Direct Deep Results (Lessons, Safety, Manuals, Errors, Tools, Catalog, Vault) */}
              {deepMatches.length > 0 && (
                <div className="divide-y divide-[#2D1C15]/8 border border-[#2D1C15]/10 rounded-[6px] bg-[#FBF7F0]/70 overflow-hidden">
                  {deepMatches.slice(0, 6).map((res) => (
                    <button
                      key={res.entry.id}
                      type="button"
                      onClick={() => handleSelectDeepEntry(res.entry)}
                      className="w-full min-h-[42px] px-3 py-1.5 text-left hover:bg-[#EFE7DC]/70 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-[#2D1C15] truncate">
                            {res.entry.title}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#3E482A] shrink-0">
                            · {res.entry.category}
                          </span>
                        </div>
                        {res.entry.subtitle && (
                          <p className="text-[11px] text-[#6B4D3E] truncate">
                            {res.entry.subtitle}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {onOpenDeepSearch && deepMatches.length > 6 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onOpenDeepSearch}
                    className="min-h-[32px] px-1 bg-transparent text-[#3E482A] hover:text-[#2D1C15] font-semibold text-[11px] transition-colors"
                  >
                    Ver todos os resultados ({deepMatches.length}+)
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[#6B4D3E] font-medium">
                Nenhum resultado encontrado para &ldquo;{query.trim()}&rdquo; neste painel
              </span>
              {onOpenDeepSearch && (
                <button
                  type="button"
                  onClick={onOpenDeepSearch}
                  className="min-h-[34px] px-2 bg-transparent text-[#3E482A] hover:text-[#2D1C15] font-semibold text-[11px] transition-colors shrink-0"
                >
                  Busca Avançada
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

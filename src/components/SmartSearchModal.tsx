import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  Clock,
  Compass,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  SearchScope,
  SmartSearchEntry,
  SmartSearchQuickChip,
  analyzeQueryIntents,
  clearRecentSearches,
  loadRecentSearches,
  saveRecentSearch,
  searchSmartEntriesDetailed,
} from '../utils/smartSearchEngine';
import { lockBodyScroll } from '../utils/bodyScrollLock';

export interface SmartSearchPredictiveSuggestion {
  id: string;
  term: string;
  sublabel?: string;
  count?: number;
  kind: 'reorder' | 'dish' | 'portion' | 'term';
  query?: string;
  onSelect?: () => void;
}

function normalizePredictiveText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface SmartSearchModalProps {
  isOpen: boolean;
  scope: SearchScope;
  title: string;
  subtitle: string;
  placeholder: string;
  entries: SmartSearchEntry[];
  quickChips: SmartSearchQuickChip[];
  predictiveSuggestions?: SmartSearchPredictiveSuggestion[];
  emptyHint?: string;
  initialQuery?: string;
  onClose: () => void;
}

export const SmartSearchModal: React.FC<SmartSearchModalProps> = ({
  isOpen,
  scope,
  title,
  subtitle,
  placeholder,
  entries,
  quickChips,
  predictiveSuggestions = [],
  emptyHint,
  initialQuery = '',
  onClose,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentQueries, setRecentQueries] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery(initialQuery || '');
    setActiveIndex(0);
    setRecentQueries(loadRecentSearches(scope));
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen, scope, initialQuery]);

  // Body scroll lock + ESC close
  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const queryIntent = useMemo(() => analyzeQueryIntents(query), [query]);

  const detailedResults = useMemo(
    () => searchSmartEntriesDetailed(entries, query, 24),
    [entries, query]
  );

  const results = useMemo(
    () => detailedResults.map((r) => r.entry),
    [detailedResults]
  );

  const matchingPredictive = useMemo(() => {
    if (predictiveSuggestions.length === 0) return [];
    const norm = normalizePredictiveText(query);
    if (!norm) return predictiveSuggestions.slice(0, 6);
    return predictiveSuggestions
      .filter((item) => {
        const hay = normalizePredictiveText(`${item.term} ${item.sublabel || ''}`);
        return hay.includes(norm);
      })
      .slice(0, 4);
  }, [predictiveSuggestions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  const handleSelectEntry = (entry: SmartSearchEntry) => {
    if (query.trim().length >= 2) {
      setRecentQueries(saveRecentSearch(scope, query));
    }
    onClose();
    entry.onSelect();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      const target = results[activeIndex];
      if (target) {
        event.preventDefault();
        handleSelectEntry(target);
      }
    }
  };

  const hasQuery = query.trim().length > 0;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-search-modal-title"
      className="fixed inset-0 z-[140] bg-[#2D1C15]/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] mt-2 sm:mt-0 bg-[#FBF7F0] border border-[#2D1C15]/18 rounded-xl shadow-[0_24px_60px_rgba(45,28,21,0.34)] flex flex-col overflow-hidden font-brand-sans text-[#2D1C15]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FAF6EA] text-[#2D1C15] px-4 sm:px-5 pt-3.5 pb-2 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Search className="w-5 h-5 text-[#3E482A] shrink-0" />
            <div className="min-w-0">
              <h2
                id="smart-search-modal-title"
                className="font-brand-impact text-lg sm:text-xl tracking-wide uppercase leading-tight truncate text-[#2D1C15]"
              >
                {title}
              </h2>
              <p className="text-xs text-[#6B4D3E] truncate">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar pesquisa"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#2D1C15] hover:text-[#3E482A] flex items-center justify-center shrink-0 transition-colors active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="bg-[#FAF6EA] px-4 sm:px-5 pb-3 pt-1 shrink-0">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[#6B4D3E] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              aria-label={placeholder}
              className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/16 focus:border-[#3E482A] focus:outline-none text-sm sm:text-base font-medium text-[#2D1C15] placeholder:text-[#6B4D3E]/70 transition-colors"
            />
            {hasQuery && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Limpar busca"
                className="absolute right-1 min-h-[44px] min-w-[44px] rounded-md text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#EFE7DC] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {hasQuery && (
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-semibold text-[#6B4D3E]">
              <span>
                {results.length === 0
                  ? 'Nenhuma correspondência encontrada para esta combinação.'
                  : `${results.length} resultado${results.length > 1 ? 's' : ''} por relevância — toque para abrir direto.`}
              </span>
              {queryIntent.topIntent && queryIntent.meaningfulTokens.length >= 2 && (
                <span className="text-[#3E482A] font-bold">
                  Finalidade: {queryIntent.topIntent.label} ({queryIntent.topIntent.matchedCount}/
                  {queryIntent.meaningfulTokens.length} palavras)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {!hasQuery ? (
            <>
              {/* Predictive Order-History Suggestions (Fast Reorder) */}
              {matchingPredictive.length > 0 && (
                <section className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Pedir de Novo · Baseado no Seu Histórico</span>
                  </p>
                  <div className="space-y-1.5">
                    {matchingPredictive.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.onSelect) {
                            onClose();
                            item.onSelect();
                          } else if (item.query) {
                            setQuery(item.query);
                            inputRef.current?.focus();
                          }
                        }}
                        className={`w-full min-h-[48px] px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2.5 transition-colors ${
                          item.kind === 'reorder'
                            ? 'bg-[#EEF3EB] border-[#3E482A]/35 hover:bg-[#E4ECD8]'
                            : 'bg-[#FFFFFF] border-[#2D1C15]/14 hover:bg-[#FAF6EA]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                            {item.term}
                          </p>
                          {item.sublabel && (
                            <p className="text-[11px] text-[#6B4D3E] truncate">
                              {item.sublabel}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {typeof item.count === 'number' && item.count > 1 && (
                            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/15 text-[10px] font-price font-bold text-[#3E482A]">
                              {item.count}×
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-[#3E482A] stroke-[2.2]" />
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Quick Chips */}
              <section className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Atalhos Rápidos</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {quickChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        if (chip.onSelect) {
                          onClose();
                          chip.onSelect();
                        } else if (chip.query) {
                          setQuery(chip.query);
                          inputRef.current?.focus();
                        }
                      }}
                      className="w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EEF3EB] border border-[#2D1C15]/16 hover:border-[#3E482A]/45 text-xs sm:text-sm font-bold text-[#2D1C15] transition-colors flex items-center justify-center text-center leading-tight"
                    >
                      <span className="line-clamp-2">{chip.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Recent Searches */}
              {recentQueries.length > 0 && (
                <section className="space-y-2 pt-3 border-t border-[#2D1C15]/10">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>Buscas Recentes</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentSearches(scope);
                        setRecentQueries([]);
                      }}
                      className="min-h-[44px] px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Limpar</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {recentQueries.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          inputRef.current?.focus();
                        }}
                        className="w-full min-w-0 min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-xs font-semibold text-[#2D1C15] transition-colors flex items-center justify-center text-center truncate"
                      >
                        <span className="truncate">{term}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {emptyHint && (
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 text-xs text-[#6B4D3E] leading-relaxed">
                  {emptyHint}
                </div>
              )}
            </>
          ) : results.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center space-y-3">
              <p className="text-sm font-bold text-[#2D1C15]">
                Não encontramos resultados para &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="text-xs text-[#6B4D3E] max-w-md mx-auto leading-relaxed">
                Tente digitar apenas uma palavra-chave mais curta (sem precisar de acento) ou escolha um dos atalhos abaixo.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {quickChips.slice(0, 6).map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      if (chip.onSelect) {
                        onClose();
                        chip.onSelect();
                      } else if (chip.query) {
                        setQuery(chip.query);
                        inputRef.current?.focus();
                      }
                    }}
                    className="w-full min-w-0 min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#FAF6EA] hover:bg-[#EEF3EB] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15] flex items-center justify-center text-center leading-tight"
                  >
                    <span className="line-clamp-2">{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {matchingPredictive.length > 0 && (
                <div className="space-y-1.5 pb-2 border-b border-[#2D1C15]/10">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>Do seu histórico</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchingPredictive.map((item) => (
                      <button
                        key={`match-${item.id}`}
                        type="button"
                        onClick={() => {
                          if (item.onSelect) {
                            onClose();
                            item.onSelect();
                          } else if (item.query) {
                            setQuery(item.query);
                            inputRef.current?.focus();
                          }
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#EEF3EB] hover:bg-[#E1EAD8] border border-[#3E482A]/35 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span className="truncate max-w-[220px]">{item.term}</span>
                        {typeof item.count === 'number' && item.count > 1 && (
                          <span className="text-[10px] font-price text-[#3E482A]">
                            ({item.count}×)
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-2" role="listbox" aria-label="Resultados da pesquisa">
              {detailedResults.map((matchItem, index) => {
                const entry = matchItem.entry;
                const isActive = index === activeIndex;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelectEntry(entry)}
                    className={`w-full min-h-[60px] p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      isActive
                        ? 'bg-[#EEF3EB] border-[#3E482A]/55 shadow-xs'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FAF6EA]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {entry.thumbnailUrl && (
                        <div className="w-14 h-12 shrink-0 bg-[#FAF6EA] border border-[#2D1C15]/12 overflow-hidden rounded-none">
                          <img
                            src={entry.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover rounded-none"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                            {entry.category}
                          </span>
                          {entry.pathLabel && (
                            <span className="text-[10px] font-semibold text-[#6B4D3E] truncate">
                              · {entry.pathLabel}
                            </span>
                          )}
                          {matchItem.totalTokens >= 2 && matchItem.matchedTokens >= 2 && (
                            <span className="text-[10px] font-mono font-bold text-[#3E482A] tabular-nums">
                              · {matchItem.matchedTokens}/{matchItem.totalTokens} palavras
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-[#2D1C15] leading-snug line-clamp-1">
                          {entry.title}
                        </p>
                        {entry.subtitle && (
                          <p className="text-xs text-[#6B4D3E] leading-snug line-clamp-2">
                            {entry.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {entry.badgeText && (
                        <span
                          className={`px-2 py-1 rounded-[3px] text-[11px] font-price font-extrabold whitespace-nowrap border ${
                            entry.badgeTone === 'gold'
                              ? 'bg-[#FBF0CE] border-[#F0B41E] text-[#2D1C15]'
                              : entry.badgeTone === 'olive'
                                ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                                : 'bg-[#FAF6EA] border-[#2D1C15]/15 text-[#2D1C15]'
                          }`}
                        >
                          {entry.badgeText}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#3E482A] stroke-[2.2] shrink-0" />
                    </div>
                  </button>
                );
              })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#FFFFFF] border-t border-[#2D1C15]/10 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-[#6B4D3E] shrink-0">
          <span>Funciona sem internet · Busca sem necessidade de acentos</span>
          <span className="hidden sm:inline font-mono font-semibold text-[#2D1C15]">
            ESC para fechar
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};

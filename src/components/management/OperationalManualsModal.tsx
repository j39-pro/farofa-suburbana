import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileDown,
  GraduationCap,
  Printer,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  OPERATIONAL_MANUALS,
  OperationalManualAudience,
  formatOperationalManualMarkdown,
} from '../../data/operationalManuals';
import {
  ExportFontSize,
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import { useStudyDensity } from '../../hooks/useStudyDensity';
import { VisualAccessibilityMenu } from './PortalReadingBar';
import { AdminIllustratedGuideA4 } from './AdminIllustratedGuideA4';
import { NarrationControl } from '../NarrationControl';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface OperationalManualsModalProps {
  isOpen: boolean;
  initialAudience?: OperationalManualAudience;
  initialSearchQuery?: string;
  onClose: () => void;
  onOpenAcademy?: (module: 'higienizacao' | 'impressora') => void;
  onOpenSafety?: () => void;
}

type ManualFontScale = 'standard' | 'large' | 'extra_large';

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export const OperationalManualsModal: React.FC<OperationalManualsModalProps> = ({
  isOpen,
  initialAudience = 'administrador',
  initialSearchQuery = '',
  onClose,
  onOpenAcademy,
  onOpenSafety,
}) => {
  const [activeAudience, setActiveAudience] =
    useState<OperationalManualAudience>(initialAudience);
  const [viewMode, setViewMode] = useState<'ilustrativo' | 'manual'>('manual');
  const [fontScale, setFontScale] = useState<ManualFontScale>('standard');
  const { isCompact, toggleDensity } = useStudyDensity();
  const [readingFocusMode, setReadingFocusMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('farofa_manual_bookmarks_v1');
      const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      const clean: Record<string, boolean> = {};
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => {
          if (v === true) clean[k] = true;
        });
      }
      return clean;
    } catch {
      return {};
    }
  });
  const [openTopics, setOpenTopics] = useState<Record<string, boolean>>({});
  const [copiedManual, setCopiedManual] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const toggleManualBookmark = (topicKey: string) => {
    setBookmarks((prev) => {
      const next = { ...prev };
      if (next[topicKey]) {
        delete next[topicKey];
      } else {
        next[topicKey] = true;
      }
      try {
        window.localStorage.setItem('farofa_manual_bookmarks_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  useEffect(() => {
    if (isOpen) {
      setActiveAudience(initialAudience);
      setViewMode('manual');
      setSearchQuery(initialSearchQuery);
      setOnlyBookmarks(false);
      setReadingFocusMode(false);
      setShowScrollTop(false);
      window.requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: 0 });
      });
    }
  }, [isOpen, initialAudience, initialSearchQuery]);

  const activeGuide = useMemo(
    () =>
      OPERATIONAL_MANUALS.find((g) => g.id === activeAudience) || OPERATIONAL_MANUALS[0],
    [activeAudience]
  );

  // Focus-first: open only the first topic of the first chapter whenever switching audience
  useEffect(() => {
    const firstSec = activeGuide.sections[0];
    const firstItem = firstSec?.items[0];
    if (firstSec && firstItem) {
      setOpenTopics({ [`${activeGuide.id}:${firstSec.id}:${firstItem.label}`]: true });
    } else {
      setOpenTopics({});
    }
    setShowScrollTop(false);
    window.requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: 0 });
    });
  }, [activeGuide]);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery.trim()), [searchQuery]);
  const isSearchActive = normalizedQuery.length > 0;
  const isFilteringActive = isSearchActive || onlyBookmarks;

  const activeGuideBookmarkCount = useMemo(() => {
    let count = 0;
    activeGuide.sections.forEach((sec) => {
      sec.items.forEach((it) => {
        if (bookmarks[`${activeGuide.id}:${sec.id}:${it.label}`]) count += 1;
      });
    });
    return count;
  }, [activeGuide, bookmarks]);

  const { filteredSections, matchCount } = useMemo(() => {
    const next = activeGuide.sections
      .map((sec) => {
        const secDirect =
          isSearchActive &&
          normalizeSearch(`${sec.number} ${sec.title} ${sec.summary}`).includes(
            normalizedQuery
          );
        const items = sec.items.filter((it) => {
          const topicKey = `${activeGuide.id}:${sec.id}:${it.label}`;
          if (onlyBookmarks && !bookmarks[topicKey]) return false;
          if (!isSearchActive) return true;
          return (
            secDirect ||
            normalizeSearch(`${it.label} ${it.description}`).includes(normalizedQuery)
          );
        });
        if (items.length === 0) return null;
        return { ...sec, items };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);

    return {
      filteredSections: next,
      matchCount: next.reduce((acc, s) => acc + s.items.length, 0),
    };
  }, [activeGuide, isSearchActive, normalizedQuery, onlyBookmarks, bookmarks]);

  if (!isOpen || typeof document === 'undefined') return null;

  const bodyTextClass =
    fontScale === 'extra_large'
      ? 'text-[18px] sm:text-[19px] leading-[1.68]'
      : fontScale === 'large'
        ? 'text-[16px] sm:text-[17px] leading-[1.64]'
        : 'text-[14px] sm:text-[15px] leading-[1.6]';

  const topicTitleClass =
    fontScale === 'extra_large'
      ? 'text-[18px] sm:text-[19px]'
      : fontScale === 'large'
        ? 'text-[16px] sm:text-[17px]'
        : 'text-[14.5px] sm:text-[15.5px]';

  const handleCopyManual = async () => {
    try {
      const md = formatOperationalManualMarkdown(activeGuide.id);
      await navigator.clipboard.writeText(md);
      setCopiedManual(true);
      window.setTimeout(() => setCopiedManual(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadOfflineHtml = () => {
    downloadScandinavianOfflineHtml({
      fileName: 'manuais_operacao_farofa_suburbana',
      title: 'Manuais Completos de Operação — Farofa Suburbana',
      subtitle: 'Guias práticos para Administrador, Balcão, Cozinha, Motociclista e Cliente.',
      markdown: formatOperationalManualMarkdown(),
      fontSize: fontScale as ExportFontSize,
    });
  };

  const handleDownloadWord = () => {
    downloadScandinavianWordDoc({
      fileName: 'manuais_operacao_farofa_suburbana',
      title: 'Manuais Completos de Operação — Farofa Suburbana',
      subtitle: 'Guias práticos para Administrador, Balcão, Cozinha, Motociclista e Cliente.',
      markdown: formatOperationalManualMarkdown(),
      fontSize: fontScale as ExportFontSize,
    });
  };

  const handlePrintPdf = () => {
    printScandinavianPdf({
      title: `Manual de Operação — ${activeGuide.tabLabel}`,
      subtitle: activeGuide.subtitle,
      markdown: formatOperationalManualMarkdown(activeGuide.id),
      fontSize: fontScale as ExportFontSize,
    });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="operational-manuals-title"
      className="fixed inset-0 z-[122] bg-[#2D1C15]/68 backdrop-blur-xs flex items-center justify-center p-0 sm:p-2"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[100vw] sm:max-w-[98vw] xl:max-w-[1440px] h-[100dvh] sm:h-[96dvh] flex flex-col bg-[#FFFFFF] border-0 sm:border border-[#2D1C15]/15 rounded-none sm:rounded-xl shadow-[0_24px_60px_rgba(45,28,21,0.22)] overflow-hidden text-[#2D1C15] font-brand-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim Single-Row Header */}
        <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/12 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/20 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#3E482A]" />
            </div>
            <h2
              id="operational-manuals-title"
              className="text-sm sm:text-lg font-bold tracking-tight text-[#2D1C15] truncate"
            >
              Manuais · {viewMode === 'ilustrativo' ? 'Guia Ilustrativo (A4)' : activeGuide.tabLabel}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              title="Baixar todos os manuais para leitura offline sem manter o app aberto"
              className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-all shrink-0"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Baixar Offline</span>
            </button>

            <VisualAccessibilityMenu
              readingScale={fontScale}
              onChangeScale={setFontScale}
              focusMode={readingFocusMode}
              onToggleFocusMode={() => setReadingFocusMode((prev) => !prev)}
              compactMode={isCompact}
              onToggleCompactMode={toggleDensity}
              triggerAriaLabel="Opções de acessibilidade visual dos manuais"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar manuais"
              className="min-h-[44px] min-w-[44px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Always-Visible Fixed Search Bar (Text Manuals) */}
        {viewMode === 'manual' && (
          <div className="bg-[#FAF6EA] border-b border-[#2D1C15]/12 px-3 sm:px-6 py-1.5 shrink-0">
            <div className="max-w-6xl mx-auto relative flex items-center bg-[#FFFFFF] border border-[#2D1C15]/16 focus-within:border-[#3E482A] rounded-[4px] px-3 min-h-[42px]">
              <Search className="w-4 h-4 text-[#3E482A] shrink-0 mr-2" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar no manual (ex: Pix, pausar, troco, estoque, imprimir)..."
                aria-label="Buscar assunto nos manuais de operação"
                className="w-full bg-transparent text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none py-1.5"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca do manual"
                  className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Wide Calm Reading Canvas */}
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const nextShow = e.currentTarget.scrollTop > 520;
            if (nextShow !== showScrollTop) setShowScrollTop(nextShow);
          }}
          className={`flex-1 overflow-y-auto bg-[#FFFFFF] ${
            isCompact ? 'px-3 sm:px-5 lg:px-7 py-2.5 sm:py-3.5' : 'px-4 sm:px-8 lg:px-10 py-3.5 sm:py-5'
          }`}
        >
          <div className={`max-w-6xl mx-auto ${isCompact ? 'space-y-2.5' : 'space-y-4'}`}>
            {!readingFocusMode && (
              <div
                className={`bg-[#FBF7F0]/75 border border-[#2D1C15]/10 rounded-xl ${
                  isCompact ? 'p-3 space-y-3' : 'p-3.5 sm:p-5 space-y-4'
                }`}
              >
                {/* Audience & Illustrated Guide Editorial Underline Tabs */}
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                    Perfil do Manual
                  </p>
                  <div
                    role="tablist"
                    aria-label="Selecionar perfil do manual"
                    className="flex flex-wrap items-stretch gap-x-1 gap-y-1.5 border-b border-[#2D1C15]/12 pb-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'ilustrativo'}
                      onClick={() => {
                        setViewMode('ilustrativo');
                        scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`min-h-[40px] px-3 py-1.5 rounded-t-[6px] text-xs sm:text-[13px] font-semibold transition-colors border-b-2 -mb-[9px] ${
                        viewMode === 'ilustrativo'
                          ? 'border-[#3E482A] text-[#3E482A] bg-[#EEF3EB]/70'
                          : 'border-transparent text-[#5C4438] hover:text-[#2D1C15] hover:bg-[#EFE7DC]/55'
                      }`}
                    >
                      Guia Ilustrativo (A4)
                    </button>
                    {OPERATIONAL_MANUALS.map((guide) => {
                      const selected = viewMode === 'manual' && guide.id === activeGuide.id;
                      return (
                        <button
                          key={guide.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => {
                            setViewMode('manual');
                            setActiveAudience(guide.id);
                            scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`min-h-[40px] px-3 py-1.5 rounded-t-[6px] text-xs sm:text-[13px] font-semibold transition-colors border-b-2 -mb-[9px] ${
                            selected
                              ? 'border-[#3E482A] text-[#3E482A] bg-[#EEF3EB]/70'
                              : 'border-transparent text-[#5C4438] hover:text-[#2D1C15] hover:bg-[#EFE7DC]/55'
                          }`}
                        >
                          {guide.tabLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {viewMode === 'manual' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                        Capítulos{' '}
                        <span className="font-price tabular-nums text-[#3E482A]">
                          ({filteredSections.length})
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setOnlyBookmarks((prev) => !prev)}
                          aria-pressed={onlyBookmarks}
                          className={`min-h-[36px] inline-flex items-center gap-1.5 font-semibold transition-colors ${
                            onlyBookmarks
                              ? 'text-[#2D1C15] underline decoration-[#3E482A] decoration-2 underline-offset-4'
                              : 'text-[#4F362B] hover:text-[#2D1C15]'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 shrink-0 ${
                              onlyBookmarks
                                ? 'text-[#3E482A] fill-[#3E482A]'
                                : 'text-[#3E482A]'
                            }`}
                          />
                          <span>
                            Salvos
                            {activeGuideBookmarkCount > 0
                              ? ` (${activeGuideBookmarkCount})`
                              : ''}
                          </span>
                        </button>

                        {isFilteringActive ? (
                          <span className="font-semibold text-[#3E482A] tabular-nums">
                            {matchCount} {matchCount === 1 ? 'assunto' : 'assuntos'}
                          </span>
                        ) : (
                          <>
                            <span aria-hidden="true" className="text-[#2D1C15]/20">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const next: Record<string, boolean> = {};
                                activeGuide.sections.forEach((sec) => {
                                  sec.items.forEach((it) => {
                                    next[`${activeGuide.id}:${sec.id}:${it.label}`] = true;
                                  });
                                });
                                setOpenTopics(next);
                              }}
                              className="min-h-[36px] font-semibold text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                            >
                              Abrir todos
                            </button>
                            <span aria-hidden="true" className="text-[#2D1C15]/20">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => setOpenTopics({})}
                              className="min-h-[36px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                            >
                              Recolher todos
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Multi-line readable chapter index + related guides */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {filteredSections.map((section) => (
                        <button
                          key={`toc-${section.id}`}
                          type="button"
                          onClick={() => {
                            const firstItem = section.items[0];
                            if (firstItem) {
                              setOpenTopics((prev) => ({
                                ...prev,
                                [`${activeGuide.id}:${section.id}:${firstItem.label}`]: true,
                              }));
                            }
                            window.requestAnimationFrame(() => {
                              const target = scrollRef.current?.querySelector<HTMLElement>(
                                `#manual-${section.id}`
                              );
                              target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            });
                          }}
                          className="w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[6px] bg-[#FFFFFF] hover:bg-[#EFE7DC]/60 border border-[#2D1C15]/12 text-xs sm:text-[13px] font-semibold text-[#2D1C15] transition-colors flex items-start gap-2.5 text-left leading-snug"
                        >
                          <span className="font-mono text-xs font-bold text-[#3E482A] tabular-nums shrink-0 mt-0.5">
                            {section.number}
                          </span>
                          <span className="flex-1 break-words">{section.title}</span>
                        </button>
                      ))}

                      {onOpenAcademy && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAcademy('higienizacao');
                          }}
                          className="w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[6px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/25 text-xs font-bold uppercase tracking-wider text-[#3E482A] flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <GraduationCap className="w-4 h-4 shrink-0" />
                          <span>Gastronomia</span>
                        </button>
                      )}

                      {onOpenSafety && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenSafety();
                          }}
                          className="w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[6px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/25 text-xs font-bold uppercase tracking-wider text-[#3E482A] flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>Segurança</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {viewMode === 'ilustrativo' ? (
              <AdminIllustratedGuideA4 scrollContainerRef={scrollRef} />
            ) : (
              <>
            {/* Compact Guide Title */}
            <div className="pb-2.5 border-b border-[#2D1C15]/12 space-y-1">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2D1C15] leading-tight">
                {activeGuide.title}
              </h3>
              <p className={`text-[#6B4D3E] ${bodyTextClass}`}>{activeGuide.subtitle}</p>
            </div>

            {/* Sections & Wide 2-Column Topics Grid */}
            {filteredSections.length === 0 ? (
              <div className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-6 text-center space-y-2.5">
                <p className="text-base font-bold text-[#2D1C15]">
                  {onlyBookmarks && !isSearchActive
                    ? 'Nenhum assunto salvo com a bandeirinha neste manual.'
                    : `Nenhum assunto encontrado para "${searchQuery.trim()}".`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {onlyBookmarks && (
                    <button
                      type="button"
                      onClick={() => setOnlyBookmarks(false)}
                      className="min-h-[44px] px-4 rounded-md bg-[#3E482A] text-[#FAF6EA] text-sm font-semibold"
                    >
                      Ver todos os assuntos
                    </button>
                  )}
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[44px] px-4 rounded-md bg-[#3E482A] text-[#FAF6EA] text-sm font-semibold"
                    >
                      Limpar busca
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#2D1C15]/12">
                {filteredSections.map((section) => (
                  <section
                    key={section.id}
                    id={`manual-${section.id}`}
                    className="py-4 first:pt-1 scroll-mt-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#3E482A] tabular-nums shrink-0">
                        {section.number}
                      </span>
                      <h4 className="text-lg sm:text-xl font-bold tracking-tight text-[#2D1C15] leading-snug">
                        {section.title}
                      </h4>
                      <span className="text-xs sm:text-sm text-[#6B4D3E]">
                        — {section.summary}
                      </span>
                    </div>

                    <div
                      className={`grid items-start ${
                        isCompact
                          ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2'
                          : 'grid-cols-1 lg:grid-cols-2 gap-2.5'
                      }`}
                    >
                      {section.items.map((item) => {
                        const topicKey = `${activeGuide.id}:${section.id}:${item.label}`;
                        const isExpanded =
                          isFilteringActive || Boolean(openTopics[topicKey]);
                        const isBookmarked = Boolean(bookmarks[topicKey]);
                        return (
                          <div
                            key={topicKey}
                            className={`rounded-lg border transition-colors ${
                              isExpanded
                                ? 'bg-[#FBF7F0] border-[#3E482A]/35'
                                : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FBF7F0]'
                            }`}
                          >
                            <div className="flex items-center gap-1 pr-2">
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() =>
                                  setOpenTopics((prev) => ({
                                    ...prev,
                                    [topicKey]: !prev[topicKey],
                                  }))
                                }
                                className="flex-1 min-w-0 min-h-[46px] pl-3.5 sm:pl-4 pr-1 py-2.5 text-left flex items-center justify-between gap-2"
                              >
                                <span
                                  className={`font-semibold text-[#2D1C15] leading-snug ${topicTitleClass}`}
                                >
                                  {item.label}
                                </span>
                                <span className="w-7 h-7 flex items-center justify-center shrink-0 text-[#3E482A]">
                                  {isExpanded ? (
                                    <ChevronUp className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleManualBookmark(topicKey)}
                                aria-pressed={isBookmarked}
                                aria-label={
                                  isBookmarked
                                    ? `Remover ${item.label} dos salvos`
                                    : `Salvar ${item.label}`
                                }
                                title={isBookmarked ? 'Salvo' : 'Salvar assunto'}
                                className={`w-9 h-9 flex items-center justify-center shrink-0 transition-colors ${
                                  isBookmarked
                                    ? 'text-[#3E482A]'
                                    : 'text-[#6B4D3E]/55 hover:text-[#3E482A]'
                                }`}
                              >
                                <Bookmark
                                  className={`w-4 h-4 ${
                                    isBookmarked ? 'fill-[#3E482A] text-[#3E482A]' : ''
                                  }`}
                                />
                              </button>
                            </div>
                            {isExpanded && (
                              <div className="px-3.5 sm:px-4 pb-2.5 pt-2 border-t border-[#2D1C15]/8 space-y-2">
                                <p className={`text-[#4F362B] ${bodyTextClass}`}>
                                  {item.description}
                                </p>
                                <div className="flex items-center justify-between gap-2">
                                  <NarrationControl
                                    channel="manuais"
                                    narrationId={`manual:${topicKey}`}
                                    title={item.label}
                                    label="Ouvir guia"
                                    text={`${item.label}. ${item.description}`}
                                  />
                                  {!isFilteringActive && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenTopics((prev) => ({
                                          ...prev,
                                          [topicKey]: false,
                                        }))
                                      }
                                      aria-label={`Recolher ${item.label}`}
                                      className="min-h-[38px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 text-xs font-semibold transition-colors ml-auto"
                                    >
                                      <ChevronUp className="w-4 h-4" />
                                      <span>Recolher</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* Symmetrical Inline Offline Download, Word, PDF & Copy Footer */}
            <div className="pt-3 border-t border-[#2D1C15]/12 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleDownloadOfflineHtml}
                className="btn-quiet-primary w-full min-h-[44px] px-3 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Offline (.html)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadWord}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Imprimir / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyManual()}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                {copiedManual ? (
                  <>
                    <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span>Copiar guia</span>
                  </>
                )}
              </button>
            </div>
              </>
            )}
          </div>
        </div>

        {showScrollTop && (
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Voltar ao topo do manual"
            className="absolute bottom-4 right-4 z-20 min-h-[44px] px-3.5 rounded-[3px] bg-[#2D1C15] hover:bg-[#3E482A] text-[#FAF6EA] border border-[#FAF6EA]/20 shadow-[0_6px_18px_rgba(45,28,21,0.28)] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Topo</span>
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};

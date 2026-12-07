import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowUp,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  FileDown,
  Leaf,
  PhoneCall,
  Printer,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import {
  BRAZIL_EMERGENCY_NUMBERS,
  SAFETY_MANUAL_MODULES,
  SafetyModuleId,
  formatSafetyManualMarkdown,
} from '../../data/safetyAndHealingManual';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  ExportFontSize,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import { useStudyDensity } from '../../hooks/useStudyDensity';
import { VisualAccessibilityMenu } from './PortalReadingBar';
import {
  buildWisdomWhatsappHref,
  shareWisdomMessage,
  WisdomSharePayload,
} from '../../utils/shareWisdomMessage';
import { NarrationControl } from '../NarrationControl';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface SafetyAndHealingManualModalProps {
  isOpen: boolean;
  initialModule?: SafetyModuleId;
  initialSearchQuery?: string;
  onClose: () => void;
}

type FontScale = 'standard' | 'large' | 'extra_large';

type AncestralTopicFilter =
  | 'todos'
  | 'pedra_fundamental'
  | 'pilares'
  | 'cronicas'
  | 'virus_feridas'
  | 'orgaos'
  | 'sentidos_pele'
  | 'mente_espiritual'
  | 'elementos'
  | 'jejum'
  | 'paciencia_verbo'
  | 'sinais_corpo';

const ANCESTRAL_TOPIC_OPTIONS: {
  id: AncestralTopicFilter;
  label: string;
  chapterIds: string[];
}[] = [
  { id: 'todos', label: 'Todos os Temas', chapterIds: [] },
  { id: 'pedra_fundamental', label: 'Pedra Fundamental', chapterIds: ['anc-cap-0'] },
  { id: 'pilares', label: 'Pilares da Vida', chapterIds: ['anc-cap-1'] },
  { id: 'cronicas', label: 'Condições Crônicas', chapterIds: ['anc-cap-2'] },
  { id: 'virus_feridas', label: 'Vírus & Feridas', chapterIds: ['anc-cap-3'] },
  { id: 'orgaos', label: 'Cada Órgão', chapterIds: ['anc-cap-4'] },
  { id: 'sentidos_pele', label: 'Visão, Sentidos & Pele', chapterIds: ['anc-cap-5'] },
  { id: 'mente_espiritual', label: 'Mente & Espiritual', chapterIds: ['anc-cap-6'] },
  { id: 'elementos', label: 'Água, Fogo, Ar & Terra', chapterIds: ['anc-cap-7'] },
  { id: 'jejum', label: 'Jejum & Desjejum', chapterIds: ['anc-cap-8'] },
  { id: 'paciencia_verbo', label: 'Paciência, Palavra & Som', chapterIds: ['anc-cap-9'] },
  { id: 'sinais_corpo', label: 'Sinais do Corpo', chapterIds: ['anc-cap-10'] },
];

const SAFETY_BOOKMARKS_STORAGE_KEY = 'farofa_safety_bookmarks_v1';

function loadSafetyBookmarks(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(SAFETY_BOOKMARKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, boolean> = {};
    Object.entries(parsed).forEach(([key, val]) => {
      if (val === true) clean[key] = true;
    });
    return clean;
  } catch {
    return {};
  }
}

function saveSafetyBookmarks(bookmarks: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(SAFETY_BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
  } catch {
    // ignore quota / private mode errors
  }
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export const SafetyAndHealingManualModal: React.FC<SafetyAndHealingManualModalProps> = ({
  isOpen,
  initialModule = 'socorros',
  initialSearchQuery = '',
  onClose,
}) => {
  const [activeModuleId, setActiveModuleId] = useState<SafetyModuleId>(initialModule);
  const [fontScale, setFontScale] = useState<FontScale>('standard');
  const { isCompact, toggleDensity } = useStudyDensity();
  const [readingFocusMode, setReadingFocusMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);
  const [ancestralTopic, setAncestralTopic] = useState<AncestralTopicFilter>('todos');
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>(() =>
    typeof window !== 'undefined' ? loadSafetyBookmarks() : {}
  );
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>({});
  const [openLessons, setOpenLessons] = useState<Record<string, boolean>>({});
  const [copiedModule, setCopiedModule] = useState(false);
  const [sharedLessonState, setSharedLessonState] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const handleShareSafetyLesson = async (
    lessonId: string,
    payload: WisdomSharePayload
  ) => {
    const result = await shareWisdomMessage(payload);
    if (result === 'shared' || result === 'copied') {
      setSharedLessonState({
        id: lessonId,
        label: result === 'shared' ? 'Enviado' : 'Copiado',
      });
      window.setTimeout(() => {
        setSharedLessonState((prev) => (prev?.id === lessonId ? null : prev));
      }, 2400);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveModuleId(initialModule);
      setSearchQuery(initialSearchQuery);
      setOnlyBookmarks(false);
      setAncestralTopic('todos');
      setReadingFocusMode(false);
      setShowScrollTop(false);
      window.requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: 0 });
      });
    }
  }, [isOpen, initialModule, initialSearchQuery]);

  // Focus-first: only 1st chapter & 1st lesson open per module
  useEffect(() => {
    const mod =
      SAFETY_MANUAL_MODULES.find((m) => m.id === activeModuleId) ||
      SAFETY_MANUAL_MODULES[0];
    const firstChapter = mod.chapters[0];
    if (!firstChapter) {
      setOpenChapters({});
      setOpenLessons({});
      return;
    }
    setOpenChapters({ [firstChapter.id]: true });
    const firstLesson = firstChapter.lessons[0];
    setOpenLessons(firstLesson ? { [firstLesson.id]: true } : {});
    setAncestralTopic('todos');
    setShowScrollTop(false);
  }, [activeModuleId]);

  // Body scroll lock + ESC close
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

  const activeModule = useMemo(
    () =>
      SAFETY_MANUAL_MODULES.find((m) => m.id === activeModuleId) ||
      SAFETY_MANUAL_MODULES[0],
    [activeModuleId]
  );

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery.trim()), [searchQuery]);
  const isSearchActive = normalizedQuery.length > 0;

  const moduleMatchCounts = useMemo(() => {
    const counts: Record<SafetyModuleId, number> = {
      socorros: 0,
      alergias: 0,
      ancestral: 0,
      farmacia: 0,
    };
    if (!isSearchActive) return counts;

    SAFETY_MANUAL_MODULES.forEach((mod) => {
      let total = 0;
      mod.chapters.forEach((chap) => {
        const chapMatches = normalizeSearch(
          `${chap.number} ${chap.title} ${chap.subtitle}`
        ).includes(normalizedQuery);
        chap.lessons.forEach((lesson) => {
          const text = normalizeSearch(
            [
              lesson.title,
              lesson.summary,
              lesson.naturalWisdom || '',
              lesson.ancestralRoots || '',
              lesson.caution || '',
              lesson.biblicalRef?.verse || '',
              lesson.biblicalRef?.quote || '',
              lesson.biblicalRef?.application || '',
              lesson.universalPrinciple?.tradition || '',
              lesson.universalPrinciple?.insight || '',
              lesson.universalPrinciple?.practice || '',
              ...(lesson.immediateProtocol || []),
              ...(lesson.steps || []),
              ...(lesson.neverDo || []),
            ].join(' ')
          );
          if (chapMatches || text.includes(normalizedQuery)) {
            total += 1;
          }
        });
      });
      counts[mod.id] = total;
    });

    return counts;
  }, [isSearchActive, normalizedQuery]);

  const activeModuleBookmarkCount = useMemo(() => {
    let count = 0;
    activeModule.chapters.forEach((chap) => {
      chap.lessons.forEach((lesson) => {
        if (bookmarks[lesson.id]) count += 1;
      });
    });
    return count;
  }, [activeModule, bookmarks]);

  const { filteredChapters, visibleLessonCount } = useMemo(() => {
    const topicSpec =
      activeModule.id === 'ancestral' && ancestralTopic !== 'todos'
        ? ANCESTRAL_TOPIC_OPTIONS.find((opt) => opt.id === ancestralTopic)
        : null;

    const baseChapters = topicSpec
      ? activeModule.chapters.filter((chap) => topicSpec.chapterIds.includes(chap.id))
      : activeModule.chapters;

    const nextChapters = baseChapters
      .map((chap) => {
        const chapDirect =
          isSearchActive &&
          normalizeSearch(`${chap.number} ${chap.title} ${chap.subtitle}`).includes(
            normalizedQuery
          );
        const matchedLessons = chap.lessons.filter((lesson) => {
          if (onlyBookmarks && !bookmarks[lesson.id]) return false;
          if (!isSearchActive || chapDirect) return true;
          const haystack = normalizeSearch(
            [
              lesson.title,
              lesson.summary,
              lesson.naturalWisdom || '',
              lesson.ancestralRoots || '',
              lesson.caution || '',
              lesson.biblicalRef?.verse || '',
              lesson.biblicalRef?.quote || '',
              lesson.biblicalRef?.application || '',
              lesson.universalPrinciple?.tradition || '',
              lesson.universalPrinciple?.insight || '',
              lesson.universalPrinciple?.practice || '',
              ...(lesson.immediateProtocol || []),
              ...(lesson.steps || []),
              ...(lesson.neverDo || []),
            ].join(' ')
          );
          return haystack.includes(normalizedQuery);
        });
        if (matchedLessons.length === 0) return null;
        return {
          ...chap,
          lessons: matchedLessons,
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    return {
      filteredChapters: nextChapters,
      visibleLessonCount: nextChapters.reduce((acc, c) => acc + c.lessons.length, 0),
    };
  }, [activeModule, ancestralTopic, isSearchActive, normalizedQuery, onlyBookmarks, bookmarks]);

  if (!isOpen || typeof document === 'undefined') return null;

  const isFilteringActive = isSearchActive || onlyBookmarks;

  const toggleBookmark = (lessonId: string) => {
    setBookmarks((prev) => {
      const next = { ...prev };
      if (next[lessonId]) {
        delete next[lessonId];
      } else {
        next[lessonId] = true;
      }
      saveSafetyBookmarks(next);
      return next;
    });
  };

  const bodyTextClass =
    fontScale === 'extra_large'
      ? 'text-[18px] sm:text-[19px] leading-[1.68]'
      : fontScale === 'large'
        ? 'text-[16px] sm:text-[17px] leading-[1.64]'
        : 'text-[14px] sm:text-[15px] leading-[1.6]';

  const headingTextClass =
    fontScale === 'extra_large'
      ? 'text-[19px] sm:text-[21px]'
      : fontScale === 'large'
        ? 'text-[17px] sm:text-[18px]'
        : 'text-[15px] sm:text-[16px]';

  const exportFontSize: ExportFontSize = fontScale;

  const handleExpandAll = () => {
    const nextChaps: Record<string, boolean> = {};
    const nextLessons: Record<string, boolean> = {};
    filteredChapters.forEach((chap) => {
      nextChaps[chap.id] = true;
      chap.lessons.forEach((lesson) => {
        nextLessons[lesson.id] = true;
      });
    });
    setOpenChapters(nextChaps);
    setOpenLessons(nextLessons);
  };

  const handleCollapseAll = () => {
    setOpenChapters({});
    setOpenLessons({});
  };

  const handleCopyCurrent = async () => {
    try {
      await navigator.clipboard.writeText(formatSafetyManualMarkdown(activeModuleId));
      setCopiedModule(true);
      window.setTimeout(() => setCopiedModule(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportWord = () => {
    downloadScandinavianWordDoc({
      fileName: 'MANUAL_SEGURANCA_VIDA_FAROFA_SUBURBANA.doc',
      title: 'Manual de Segurança, Primeiros Socorros & Sabedoria Natural',
      subtitle:
        'Primeiros Socorros, Alergias & Restrições, Cura Natural Ancestral, Mente, Espiritualidade Natural e Farmácia Viva',
      markdown: formatSafetyManualMarkdown(),
      fontSize: exportFontSize,
    });
  };

  const handleExportOfflineHtml = () => {
    downloadScandinavianOfflineHtml({
      fileName: 'manual_seguranca_vida_sabedoria_farofa_suburbana',
      title: 'Manual de Segurança, Primeiros Socorros & Sabedoria Natural',
      subtitle:
        'Primeiros Socorros, Alergias & Restrições, Cura Natural Ancestral, Mente, Espiritualidade Natural e Farmácia Viva',
      markdown: formatSafetyManualMarkdown(),
      fontSize: exportFontSize,
    });
  };

  const handlePrintPdf = () => {
    printScandinavianPdf({
      title: `${activeModule.title} — Farofa Suburbana`,
      subtitle: activeModule.subtitle,
      markdown: formatSafetyManualMarkdown(activeModuleId),
      fontSize: exportFontSize,
    });
  };

  const toggleChapter = (chapId: string, firstLessonId?: string) => {
    const willOpen = !openChapters[chapId];
    setOpenChapters((prev) => ({ ...prev, [chapId]: willOpen }));
    if (willOpen && firstLessonId) {
      setOpenLessons((prev) => ({ ...prev, [firstLessonId]: true }));
    }
  };

  const toggleLesson = (id: string) => {
    setOpenLessons((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getModuleIcon = (id: SafetyModuleId) => {
    if (id === 'socorros') return <ShieldCheck className="w-4 h-4 shrink-0" />;
    if (id === 'alergias') return <ShieldAlert className="w-4 h-4 shrink-0" />;
    if (id === 'ancestral') return <Sun className="w-4 h-4 shrink-0" />;
    return <Leaf className="w-4 h-4 shrink-0" />;
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-manual-title"
      className="fixed inset-0 z-[125] bg-[#2D1C15]/68 backdrop-blur-xs flex items-center justify-center p-0 sm:p-2"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-[100vw] sm:max-w-[98vw] xl:max-w-[1440px] h-[100dvh] sm:h-[96dvh] bg-[#FFFFFF] border-0 sm:border border-[#2D1C15]/15 rounded-none sm:rounded-xl flex flex-col overflow-hidden font-brand-sans shadow-[0_24px_60px_rgba(45,28,21,0.28)] text-[#2D1C15]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim Single-Row Header */}
        <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/12 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#3E482A]" />
            </div>
            <h2
              id="safety-manual-title"
              className="text-sm sm:text-lg font-bold tracking-tight text-[#2D1C15] truncate"
            >
              Segurança & Vida · {activeModule.shortLabel}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExportOfflineHtml}
              title="Baixar manual completo para leitura offline sem manter o app aberto"
              className="min-h-[44px] px-3 rounded-[4px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-all shrink-0"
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
              triggerAriaLabel="Opções de acessibilidade visual do Manual de Segurança"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Manual de Segurança"
              className="min-h-[44px] min-w-[44px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Always-Visible Fixed Search Bar (Zero Scroll) */}
        <div className="bg-[#FAF6EA] border-b border-[#2D1C15]/12 px-3 sm:px-6 py-1.5 shrink-0">
          <div className="max-w-6xl mx-auto relative flex items-center bg-[#FFFFFF] border border-[#2D1C15]/16 focus-within:border-[#3E482A] rounded-[4px] px-3 min-h-[42px]">
            <Search className="w-4 h-4 text-[#3E482A] shrink-0 mr-2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por água, fogo, ar, respiração, terra, éter, mente, vírus, órgãos, visão, pele..."
              aria-label="Buscar assunto no Manual de Segurança e Vida"
              className="w-full bg-transparent text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none py-1.5"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Full-Height Wide Reading Canvas */}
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
            {/* Clear 3-Tier Editorial Navigation: Módulo -> Tema -> Capítulos */}
            {!readingFocusMode && (
              <div
                className={`bg-[#FBF7F0]/75 border border-[#2D1C15]/10 rounded-xl ${
                  isCompact ? 'p-3 space-y-3' : 'p-3.5 sm:p-5 space-y-4'
                }`}
              >
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                    Seções do Manual
                  </p>
                  <div
                    role="tablist"
                    aria-label="Seções de Segurança e Vida"
                    className="flex flex-wrap items-stretch gap-x-1 gap-y-1.5 border-b border-[#2D1C15]/12 pb-2"
                  >
                    {SAFETY_MANUAL_MODULES.map((mod) => {
                      const active = mod.id === activeModuleId;
                      const matchCount = moduleMatchCounts[mod.id];
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setActiveModuleId(mod.id);
                            scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`min-h-[40px] px-3 py-1.5 rounded-t-[6px] text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-colors border-b-2 -mb-[9px] ${
                            active
                              ? 'border-[#3E482A] text-[#3E482A] bg-[#EEF3EB]/70'
                              : 'border-transparent text-[#5C4438] hover:text-[#2D1C15] hover:bg-[#EFE7DC]/55'
                          }`}
                        >
                          {getModuleIcon(mod.id)}
                          <span>{mod.shortLabel}</span>
                          {isSearchActive && matchCount > 0 && (
                            <span
                              className={`font-price tabular-nums text-[11px] font-bold ${
                                active ? 'text-[#3E482A]' : 'text-[#6B4D3E]'
                              }`}
                            >
                              ({matchCount})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tier 2: Tema / Sintoma em Cura Natural */}
                {activeModule.id === 'ancestral' && (
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                      Tema e Sintoma
                    </p>
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5"
                      role="group"
                      aria-label="Filtrar por tema ou sintoma em Cura Natural"
                    >
                      {ANCESTRAL_TOPIC_OPTIONS.map((opt) => {
                        const active = ancestralTopic === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setAncestralTopic(opt.id);
                              if (opt.id !== 'todos') {
                                const matching = activeModule.chapters.filter((c) =>
                                  opt.chapterIds.includes(c.id)
                                );
                                if (matching[0]) {
                                  setOpenChapters({ [matching[0].id]: true });
                                  if (matching[0].lessons[0]) {
                                    setOpenLessons({ [matching[0].lessons[0].id]: true });
                                  }
                                }
                              }
                            }}
                            className={`w-full min-h-[40px] px-2.5 py-1.5 rounded-[6px] border text-xs font-semibold flex items-center justify-center text-center leading-snug transition-colors ${
                              active
                                ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                : 'bg-[#FFFFFF] hover:bg-[#EFE7DC]/70 text-[#4F362B] border-[#2D1C15]/12'
                            }`}
                          >
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tier 3: Sumário de Capítulos + Ações Discretas */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                      Capítulos{' '}
                      <span className="font-price tabular-nums text-[#3E482A]">
                        ({filteredChapters.length})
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
                          Favoritas
                          {activeModuleBookmarkCount > 0
                            ? ` (${activeModuleBookmarkCount})`
                            : ''}
                        </span>
                      </button>

                      {isFilteringActive ? (
                        <span className="font-semibold text-[#3E482A] tabular-nums">
                          {visibleLessonCount}{' '}
                          {visibleLessonCount === 1 ? 'tópico' : 'tópicos'}
                        </span>
                      ) : (
                        <>
                          <span aria-hidden="true" className="text-[#2D1C15]/20">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={handleExpandAll}
                            className="min-h-[36px] font-semibold text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                          >
                            Abrir todos
                          </button>
                          <span aria-hidden="true" className="text-[#2D1C15]/20">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={handleCollapseAll}
                            className="min-h-[36px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                          >
                            Recolher todos
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {filteredChapters.map((chap) => {
                      const isChapOpen = Boolean(openChapters[chap.id]);
                      return (
                        <button
                          key={`safety-jump-${chap.id}`}
                          type="button"
                          onClick={() => {
                            setOpenChapters({ [chap.id]: true });
                            if (chap.lessons[0]) {
                              setOpenLessons({ [chap.lessons[0].id]: true });
                            }
                            window.requestAnimationFrame(() => {
                              const el = scrollRef.current?.querySelector<HTMLElement>(
                                `#safety-${chap.id}`
                              );
                              el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            });
                          }}
                          className={`w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[6px] border text-xs sm:text-[13px] font-semibold transition-colors flex items-start gap-2.5 text-left leading-snug ${
                            isChapOpen
                              ? 'bg-[#EEF3EB] text-[#2D1C15] border-[#3E482A]/45 border-l-[3px] border-l-[#3E482A]'
                              : 'bg-[#FFFFFF] hover:bg-[#EFE7DC]/60 border-[#2D1C15]/12 text-[#2D1C15]'
                          }`}
                        >
                          <span
                            className={`font-mono text-xs font-bold tabular-nums shrink-0 mt-0.5 ${
                              isChapOpen ? 'text-[#3E482A]' : 'text-[#6B4D3E]/75'
                            }`}
                          >
                            {chap.number}
                          </span>
                          <span className="flex-1 break-words">{chap.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Compact Emergency Bar (Primeiros Socorros) */}
            {activeModule.id === 'socorros' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {BRAZIL_EMERGENCY_NUMBERS.map((item) => (
                  <div
                    key={item.code}
                    className="bg-[#FEF2F2]/75 border border-red-300/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-red-800 flex items-center gap-1">
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.service}</span>
                      </p>
                      <p className="text-[11px] text-[#4F362B] truncate">{item.whenToCall}</p>
                    </div>
                    <span className="font-price font-extrabold text-sm sm:text-base text-[#2D1C15] shrink-0">
                      {item.code}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Compact Module Header */}
            <div className="pb-2.5 border-b border-[#2D1C15]/12 space-y-1">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2D1C15] leading-tight">
                {activeModule.title}
              </h3>
              <p className={`text-[#6B4D3E] ${bodyTextClass}`}>{activeModule.subtitle}</p>
              <p className="text-xs sm:text-sm text-[#3E482A] font-medium leading-snug pt-0.5">
                {activeModule.foundationNote}
              </p>
            </div>

            {/* Chapters & Wide 2-Column Calm Lessons */}
            {filteredChapters.length === 0 ? (
              <div className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-xl p-6 text-center space-y-2.5">
                <p className="text-sm sm:text-base font-bold text-[#2D1C15]">
                  {onlyBookmarks && !isSearchActive
                    ? 'Você ainda não favoritou nenhum tópico neste módulo.'
                    : `Nenhum assunto encontrado para "${searchQuery.trim()}".`}
                </p>
                {onlyBookmarks && !isSearchActive && (
                  <p className="text-xs sm:text-sm text-[#6B4D3E]">
                    Toque no ícone de marcador ao lado do título de qualquer tópico para salvá-lo aqui.
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {onlyBookmarks && (
                    <button
                      type="button"
                      onClick={() => setOnlyBookmarks(false)}
                      className="min-h-[44px] px-4 rounded-md bg-[#3E482A] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider"
                    >
                      Ver Todos os Tópicos
                    </button>
                  )}
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[44px] px-4 rounded-md bg-[#3E482A] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider"
                    >
                      Limpar Busca
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className={isCompact ? 'space-y-2' : 'space-y-3'}>
                {filteredChapters.map((chap) => {
                  const isChapOpen = isFilteringActive || Boolean(openChapters[chap.id]);
                  return (
                    <section
                      key={chap.id}
                      id={`safety-${chap.id}`}
                      className={`rounded-xl border transition-colors scroll-mt-4 overflow-hidden ${
                        isChapOpen
                          ? 'bg-[#FFFFFF] border-[#3E482A]/35 shadow-[0_2px_10px_rgba(45,28,21,0.04)]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FBF7F0]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleChapter(chap.id, chap.lessons[0]?.id)}
                        aria-expanded={isChapOpen}
                        className="w-full min-h-[54px] px-4 sm:px-5 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-mono text-sm font-bold text-[#3E482A] tabular-nums shrink-0">
                              {chap.number}
                            </span>
                            <h4 className="text-lg sm:text-xl font-bold tracking-tight text-[#2D1C15] leading-snug">
                              {chap.title}
                            </h4>
                          </div>
                          <p className="text-xs sm:text-sm text-[#6B4D3E] leading-snug">
                            {chap.subtitle}
                          </p>
                        </div>
                        <span className="w-8 h-8 flex items-center justify-center shrink-0 text-[#3E482A]">
                          {isChapOpen ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </span>
                      </button>

                      {isChapOpen && (
                        <div className="px-3.5 sm:px-5 pb-4 pt-2.5 border-t border-[#2D1C15]/10 space-y-2.5">
                          {chap.lessons.map((lesson) => {
                            const isLessonOpen =
                              isFilteringActive || Boolean(openLessons[lesson.id]);
                            const isBookmarked = Boolean(bookmarks[lesson.id]);
                            const hasNaturalPair = Boolean(
                              lesson.naturalWisdom && lesson.ancestralRoots
                            );
                            const hasActionItems = Boolean(
                              (lesson.immediateProtocol && lesson.immediateProtocol.length > 0) ||
                                (lesson.steps && lesson.steps.length > 0)
                            );
                            const hasNeverDo = Boolean(
                              lesson.neverDo && lesson.neverDo.length > 0
                            );
                            const hasActionAndNeverPair = hasActionItems && hasNeverDo;
                            const hasPrincipleBlock = Boolean(
                              lesson.biblicalRef || lesson.universalPrinciple
                            );
                            const hasBottomPair = Boolean(lesson.caution && hasPrincipleBlock);

                            return (
                              <article
                                key={lesson.id}
                                className={`rounded-xl border transition-colors ${
                                  isLessonOpen
                                    ? 'bg-[#FBF7F0] border-[#3E482A]/35'
                                    : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FBF7F0]'
                                }`}
                              >
                                <div className="flex items-center gap-1 pr-2 sm:pr-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleLesson(lesson.id)}
                                    aria-expanded={isLessonOpen}
                                    className="flex-1 min-w-0 min-h-[50px] pl-4 sm:pl-5 pr-2 py-3 text-left flex items-center justify-between gap-3"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <h5
                                        className={`font-bold text-[#2D1C15] leading-snug ${headingTextClass}`}
                                      >
                                        {lesson.title}
                                      </h5>
                                      {!isLessonOpen && (
                                        <p className="text-xs sm:text-sm text-[#6B4D3E] line-clamp-2 leading-snug">
                                          {lesson.summary}
                                        </p>
                                      )}
                                    </div>
                                    <span
                                      className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                                        isLessonOpen
                                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                                          : 'bg-[#F8F2EA] text-[#3E482A]'
                                      }`}
                                    >
                                      {isLessonOpen ? (
                                        <ChevronUp className="w-4 h-4" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4" />
                                      )}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleShareSafetyLesson(lesson.id, {
                                        moduleTitle: activeModule.title,
                                        chapterTitle: chap.title,
                                        lessonTitle: lesson.title,
                                        summary: lesson.summary,
                                        keyInsight:
                                          lesson.naturalWisdom ||
                                          lesson.steps?.[0] ||
                                          lesson.immediateProtocol?.[0],
                                        verse: lesson.biblicalRef?.verse,
                                        quote: lesson.biblicalRef?.quote,
                                        application: lesson.biblicalRef?.application,
                                      })
                                    }
                                    aria-label={`Compartilhar mensagem de luz: ${lesson.title}`}
                                    title="Compartilhar mensagem de luz"
                                    className="min-h-[44px] min-w-[44px] rounded-md hover:bg-[#EFE7DC] flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15] shrink-0 transition-colors"
                                  >
                                    {sharedLessonState?.id === lesson.id ? (
                                      <Check className="w-4 h-4 text-[#3E482A]" />
                                    ) : (
                                      <Share2 className="w-4 h-4" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleBookmark(lesson.id)}
                                    aria-label={
                                      isBookmarked
                                        ? `Remover ${lesson.title} das favoritas`
                                        : `Favoritar ${lesson.title}`
                                    }
                                    aria-pressed={isBookmarked}
                                    title={
                                      isBookmarked
                                        ? 'Remover das favoritas'
                                        : 'Salvar nas favoritas'
                                    }
                                    className="min-h-[44px] min-w-[44px] rounded-md hover:bg-[#EFE7DC] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] shrink-0 transition-colors"
                                  >
                                    <Bookmark
                                      className={`w-4 h-4 ${
                                        isBookmarked
                                          ? 'text-[#3E482A] fill-[#F0B41E]'
                                          : 'text-[#6B4D3E]/75'
                                      }`}
                                    />
                                  </button>
                                </div>

                                {isLessonOpen && (
                                  <div
                                    className={`px-4 sm:px-5 pb-4 pt-3 border-t border-[#2D1C15]/10 space-y-3 ${bodyTextClass} text-[#2D1C15]`}
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <p className="text-[#4F362B] font-medium flex-1">
                                        {lesson.summary}
                                      </p>
                                      <NarrationControl
                                        channel="estudos"
                                        narrationId={`safety:${lesson.id}`}
                                        title={lesson.title}
                                        label="Ouvir orientação"
                                        className="shrink-0"
                                        text={[
                                          lesson.title,
                                          lesson.summary,
                                          lesson.immediateProtocol &&
                                          lesson.immediateProtocol.length > 0
                                            ? `Protocolo imediato: ${lesson.immediateProtocol.join('. ')}`
                                            : '',
                                          lesson.steps && lesson.steps.length > 0
                                            ? `Aplicação prática: ${lesson.steps.join('. ')}`
                                            : '',
                                          lesson.neverDo && lesson.neverDo.length > 0
                                            ? `O que nunca fazer: ${lesson.neverDo.join('. ')}`
                                            : '',
                                          lesson.naturalWisdom || '',
                                          lesson.ancestralRoots || '',
                                          lesson.caution ? `Cuidado: ${lesson.caution}` : '',
                                          lesson.biblicalRef
                                            ? `${lesson.biblicalRef.verse}. ${lesson.biblicalRef.quote}. ${lesson.biblicalRef.application}`
                                            : '',
                                        ]
                                          .filter(Boolean)
                                          .join('. ')}
                                      />
                                    </div>

                                    {/* Row 1: Action Protocol / Practical Steps + Never Do */}
                                    {(hasActionItems || hasNeverDo) && (
                                      <div
                                        className={`grid grid-cols-1 gap-3 ${
                                          hasActionAndNeverPair ? 'lg:grid-cols-2' : ''
                                        }`}
                                      >
                                        {hasActionItems && (
                                          <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg p-3.5 sm:p-4 space-y-2">
                                            {lesson.immediateProtocol &&
                                              lesson.immediateProtocol.length > 0 && (
                                                <div className="space-y-1.5">
                                                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A]">
                                                    Protocolo Imediato (Passo a Passo)
                                                  </p>
                                                  <ol className="list-decimal pl-5 space-y-1 text-[#2D1C15]">
                                                    {lesson.immediateProtocol.map((step, i) => (
                                                      <li key={i}>{step}</li>
                                                    ))}
                                                  </ol>
                                                </div>
                                              )}
                                            {lesson.steps && lesson.steps.length > 0 && (
                                              <div className="space-y-1.5">
                                                <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A]">
                                                  Aplicação Prática
                                                </p>
                                                <ul className="list-disc pl-5 space-y-1 text-[#2D1C15]">
                                                  {lesson.steps.map((step, i) => (
                                                    <li key={i}>{step}</li>
                                                  ))}
                                                </ul>
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {hasNeverDo && lesson.neverDo && (
                                          <div className="bg-[#FEF2F2] border border-red-300/80 rounded-lg p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-red-800 flex items-center gap-1.5">
                                              <AlertTriangle className="w-4 h-4 shrink-0" />
                                              <span>O que NUNCA Fazer / Contraindicações</span>
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1 text-red-950">
                                              {lesson.neverDo.map((item, i) => (
                                                <li key={i}>{item}</li>
                                              ))}
                                            </ul>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Row 2: Natural Wisdom + Ancestral Roots */}
                                    {(lesson.naturalWisdom || lesson.ancestralRoots) && (
                                      <div
                                        className={`grid grid-cols-1 gap-3 ${
                                          hasNaturalPair ? 'lg:grid-cols-2' : ''
                                        }`}
                                      >
                                        {lesson.naturalWisdom && (
                                          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                                              <Leaf className="w-4 h-4 shrink-0" />
                                              <span>Sabedoria Natural & Viva</span>
                                            </p>
                                            <p className="text-[#2D1C15] whitespace-pre-line">
                                              {lesson.naturalWisdom}
                                            </p>
                                          </div>
                                        )}

                                        {lesson.ancestralRoots && (
                                          <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                                              Raízes Ancestrais & Culturas Universais
                                            </p>
                                            <p className="text-[#2D1C15] whitespace-pre-line">
                                              {lesson.ancestralRoots}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Row 3: Caution + Principle (Universal or Biblical) */}
                                    {(lesson.caution || hasPrincipleBlock) && (
                                      <div
                                        className={`grid grid-cols-1 gap-3 ${
                                          hasBottomPair ? 'lg:grid-cols-2' : ''
                                        }`}
                                      >
                                        {lesson.caution && (
                                          <div className="bg-[#FBF0CE]/70 border border-[#F0B41E] rounded-lg p-3.5 sm:p-4 text-[#2D1C15] space-y-1">
                                            <p className="text-xs font-extrabold uppercase tracking-wider">
                                              Atenção & Discernimento
                                            </p>
                                            <p>{lesson.caution}</p>
                                          </div>
                                        )}

                                        {lesson.universalPrinciple && (
                                          <div className="bg-[#EEF3EB]/70 border border-[#3E482A]/25 border-l-4 border-l-[#3E482A] rounded-r-lg p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                                              <Compass className="w-4 h-4 text-[#3E482A] shrink-0" />
                                              <span>
                                                Sabedoria Espiritual Natural ·{' '}
                                                {lesson.universalPrinciple.tradition}
                                              </span>
                                            </p>
                                            <p className="italic text-[#4F362B]">
                                              &ldquo;{lesson.universalPrinciple.insight}&rdquo;
                                            </p>
                                            <p className="text-xs sm:text-sm text-[#2D1C15] font-medium">
                                              {lesson.universalPrinciple.practice}
                                            </p>
                                          </div>
                                        )}

                                        {lesson.biblicalRef && (
                                          <div className="bg-[#FFFDF7] border border-[#2D1C15]/14 border-l-4 border-l-[#F0B41E] rounded-r-lg p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                                              <BookOpen className="w-4 h-4 text-[#3E482A] shrink-0" />
                                              <span>
                                                Palavra & Princípio · {lesson.biblicalRef.verse}
                                              </span>
                                            </p>
                                            <p className="italic text-[#4F362B]">
                                              &ldquo;{lesson.biblicalRef.quote}&rdquo;
                                            </p>
                                            <p className="text-xs sm:text-sm text-[#2D1C15] font-medium">
                                              {lesson.biblicalRef.application}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Symmetrical Share Light Bar */}
                                    <div className="pt-2 border-t border-[#2D1C15]/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleShareSafetyLesson(lesson.id, {
                                            moduleTitle: activeModule.title,
                                            chapterTitle: chap.title,
                                            lessonTitle: lesson.title,
                                            summary: lesson.summary,
                                            keyInsight:
                                              lesson.naturalWisdom ||
                                              lesson.steps?.[0] ||
                                              lesson.immediateProtocol?.[0],
                                            verse: lesson.biblicalRef?.verse,
                                            quote: lesson.biblicalRef?.quote,
                                            application: lesson.biblicalRef?.application,
                                          })
                                        }
                                        className="w-full min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                                      >
                                        {sharedLessonState?.id === lesson.id ? (
                                          <>
                                            <Check className="w-4 h-4 text-[#F0B41E] shrink-0" />
                                            <span>{sharedLessonState.label} · Mensagem de Luz</span>
                                          </>
                                        ) : (
                                          <>
                                            <Share2 className="w-4 h-4 text-[#F0B41E] shrink-0" />
                                            <span>Compartilhar Mensagem de Luz</span>
                                          </>
                                        )}
                                      </button>
                                      <a
                                        href={buildWisdomWhatsappHref({
                                          moduleTitle: activeModule.title,
                                          chapterTitle: chap.title,
                                          lessonTitle: lesson.title,
                                          summary: lesson.summary,
                                          keyInsight:
                                            lesson.naturalWisdom ||
                                            lesson.steps?.[0] ||
                                            lesson.immediateProtocol?.[0],
                                          verse: lesson.biblicalRef?.verse,
                                          quote: lesson.biblicalRef?.quote,
                                          application: lesson.biblicalRef?.application,
                                        })}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                                      >
                                        <Share2 className="w-4 h-4 text-[#3E482A] shrink-0" />
                                        <span>Enviar no WhatsApp</span>
                                      </a>
                                    </div>

                                    {!isFilteringActive && (
                                      <div className="pt-1 flex items-center justify-end">
                                        <button
                                          type="button"
                                          onClick={() => toggleLesson(lesson.id)}
                                          aria-label={`Recolher ${lesson.title}`}
                                          className="min-h-[40px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                                        >
                                          <ChevronUp className="w-4 h-4" />
                                          <span>Recolher</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </article>
                            );
                          })}

                          {!isFilteringActive && (
                            <div className="pt-1.5 flex items-center justify-end border-t border-[#2D1C15]/10">
                              <button
                                type="button"
                                onClick={() => toggleChapter(chap.id)}
                                aria-label={`Recolher capítulo ${chap.title}`}
                                className="min-h-[40px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                              >
                                <ChevronUp className="w-4 h-4" />
                                <span>Recolher capítulo {chap.number}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            {/* Symmetrical Inline Offline HTML, Word, PDF & Copy Export Footer */}
            <div className="pt-3 border-t border-[#2D1C15]/12 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleExportOfflineHtml}
                className="btn-quiet-primary w-full min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Offline (.html)</span>
              </button>

              <button
                type="button"
                onClick={handleExportWord}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FFFFFF] hover:bg-[#F5EDE3] border border-[#2D1C15]/16 text-[#2D1C15] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FFFFFF] hover:bg-[#F5EDE3] border border-[#2D1C15]/16 text-[#2D1C15] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Imprimir / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyCurrent()}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                {copiedModule ? (
                  <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                )}
                <span>{copiedModule ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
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

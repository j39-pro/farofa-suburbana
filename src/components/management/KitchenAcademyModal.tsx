import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowUp,
  Bookmark,
  BookOpen,
  Calculator,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  FileDown,
  GraduationCap,
  Leaf,
  Lightbulb,
  Printer,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import {
  AcademyModuleId,
  KITCHEN_ACADEMY_MODULES,
  NATURAL_HYGIENE_POP_CHECKLIST,
  formatKitchenAcademyMarkdown,
} from '../../data/kitchenAcademyCourse';
import {
  ExportFontSize,
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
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

interface KitchenAcademyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialModule?: AcademyModuleId;
  initialSearchQuery?: string;
  onOpenProfitSimulator?: (topicTitle: string) => void;
}

type AcademyFontScale = 'standard' | 'large' | 'extra_large';

type GastronomyRegionFilter =
  | 'todos'
  | 'base'
  | 'brasil'
  | 'mundo_leste_med'
  | 'hebraica_etiope'
  | 'raizes_mundo';

const GASTRONOMY_REGION_OPTIONS: {
  id: GastronomyRegionFilter;
  label: string;
  description: string;
  chapterNumbers: string[];
}[] = [
  { id: 'todos', label: 'Todas', description: 'Todas as culturas gastronômicas', chapterNumbers: [] },
  {
    id: 'base',
    label: 'Base & Marmita',
    description: 'Fundamentos, cortes, temperos e preparo diário',
    chapterNumbers: ['01', '02', '03', '04'],
  },
  {
    id: 'brasil',
    label: 'Brasil Regional',
    description: 'Cozinhas regionais brasileiras',
    chapterNumbers: ['05'],
  },
  {
    id: 'mundo_leste_med',
    label: 'Oriente & Itália',
    description: 'Árabe, Índia, Japão & Itália',
    chapterNumbers: ['06'],
  },
  {
    id: 'hebraica_etiope',
    label: 'Hebraica & Etíope',
    description: 'Hebraica, Judaica & Etíope',
    chapterNumbers: ['07'],
  },
  {
    id: 'raizes_mundo',
    label: 'Raízes do Mundo',
    description: 'Indígena, Africana, Grega, Nórdica & Sulista',
    chapterNumbers: ['08'],
  },
];

const HYGIENE_POP_STORAGE_KEY = 'farofa_hygiene_pop_checklist_v1';
const BOOKMARKS_STORAGE_KEY = 'farofa_academy_bookmarks_v1';

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function loadTodayPopChecklist(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(HYGIENE_POP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { date?: string; checks?: Record<string, boolean> };
    if (parsed.date === getTodayKey() && parsed.checks && typeof parsed.checks === 'object') {
      return parsed.checks;
    }
    return {};
  } catch {
    return {};
  }
}

function saveTodayPopChecklist(checks: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(
      HYGIENE_POP_STORAGE_KEY,
      JSON.stringify({ date: getTodayKey(), checks })
    );
  } catch {
    // Ignore storage quota / private mode
  }
}

function loadBookmarks(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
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

function saveBookmarks(bookmarks: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
  } catch {
    // Ignore storage quota / private mode
  }
}

const PHASE_LABELS: Record<'abertura' | 'producao' | 'fechamento', string> = {
  abertura: 'Abertura do Turno',
  producao: 'Durante a Produção (Pico)',
  fechamento: 'Fechamento & Sanitização',
};

export const KitchenAcademyModal: React.FC<KitchenAcademyModalProps> = ({
  isOpen,
  onClose,
  initialModule = 'higienizacao',
  initialSearchQuery = '',
  onOpenProfitSimulator,
}) => {
  const isStandalonePrinterGuide = initialModule === 'impressora';

  const visibleModules = useMemo(
    () =>
      isStandalonePrinterGuide
        ? KITCHEN_ACADEMY_MODULES.filter((mod) => mod.id === 'impressora')
        : KITCHEN_ACADEMY_MODULES.filter((mod) => mod.id !== 'impressora'),
    [isStandalonePrinterGuide]
  );

  const getFirstOpenState = (modId: AcademyModuleId) => {
    const mod =
      KITCHEN_ACADEMY_MODULES.find((m) => m.id === modId) || KITCHEN_ACADEMY_MODULES[0];
    const firstChap = mod.chapters[0];
    const firstLesson = firstChap?.lessons[0];
    return {
      chapters: firstChap ? { [firstChap.id]: true } : {},
      lessons: firstLesson ? { [firstLesson.id]: true } : {},
    };
  };

  const [activeModuleId, setActiveModuleId] = useState<AcademyModuleId>(initialModule);
  const [fontScale, setFontScale] = useState<AcademyFontScale>('standard');
  const { isCompact, toggleDensity } = useStudyDensity();
  const [readingFocusMode, setReadingFocusMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);
  const [gastronomyRegion, setGastronomyRegion] = useState<GastronomyRegionFilter>('todos');
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>(() =>
    typeof window !== 'undefined' ? loadBookmarks() : {}
  );
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>(
    () => getFirstOpenState(initialModule).chapters
  );
  const [openLessons, setOpenLessons] = useState<Record<string, boolean>>(
    () => getFirstOpenState(initialModule).lessons
  );
  const [popChecks, setPopChecks] = useState<Record<string, boolean>>(() =>
    typeof window !== 'undefined' ? loadTodayPopChecklist() : {}
  );
  const [copiedModule, setCopiedModule] = useState(false);
  const [sharedLessonState, setSharedLessonState] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const handleShareAcademyLesson = async (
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
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveModuleId(initialModule);
      setSearchQuery(initialSearchQuery);
      setGastronomyRegion('todos');
      setOnlyBookmarks(false);
      setShowScrollTop(false);
      const next = getFirstOpenState(initialModule);
      setOpenChapters(next.chapters);
      setOpenLessons(next.lessons);
      scrollRef.current?.scrollTo({ top: 0 });
    }
  }, [isOpen, initialModule, initialSearchQuery]);

  useEffect(() => {
    const next = getFirstOpenState(activeModuleId);
    setOpenChapters(next.chapters);
    setOpenLessons(next.lessons);
    setGastronomyRegion('todos');
    setShowScrollTop(false);
  }, [activeModuleId]);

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

  const moduleMatchCounts = useMemo(() => {
    const counts: Record<AcademyModuleId, number> = {
      higienizacao: 0,
      cozinha: 0,
      gastronomia: 0,
      impressora: 0,
      financeiro: 0,
      plantacao: 0,
    };
    if (!isSearchActive) return counts;

    visibleModules.forEach((mod) => {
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
              lesson.naturalMethod || '',
              lesson.standardProtocol || '',
              lesson.proTip || '',
              lesson.safetyNote || '',
              lesson.biblicalRef?.reference || '',
              lesson.biblicalRef?.verse || '',
              lesson.biblicalRef?.context || '',
              ...(lesson.steps || []),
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
  }, [isSearchActive, normalizedQuery, visibleModules]);

  const activeModule = useMemo(
    () =>
      visibleModules.find((mod) => mod.id === activeModuleId) ||
      visibleModules[0] ||
      KITCHEN_ACADEMY_MODULES[0],
    [activeModuleId, visibleModules]
  );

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
    const regionSpec =
      activeModule.id === 'gastronomia' && gastronomyRegion !== 'todos'
        ? GASTRONOMY_REGION_OPTIONS.find((opt) => opt.id === gastronomyRegion)
        : null;

    const baseChapters = regionSpec
      ? activeModule.chapters.filter((chap) =>
          regionSpec.chapterNumbers.includes(chap.number)
        )
      : activeModule.chapters;

    const nextChapters = baseChapters
      .map((chap) => {
        const chapDirectMatch =
          isSearchActive &&
          normalizeSearch(`${chap.number} ${chap.title} ${chap.subtitle}`).includes(
            normalizedQuery
          );

        const matchingLessons = chap.lessons.filter((lesson) => {
          if (onlyBookmarks && !bookmarks[lesson.id]) return false;
          if (!isSearchActive || chapDirectMatch) return true;
          const haystack = normalizeSearch(
            [
              lesson.title,
              lesson.summary,
              lesson.naturalMethod || '',
              lesson.standardProtocol || '',
              lesson.proTip || '',
              lesson.safetyNote || '',
              lesson.biblicalRef?.reference || '',
              lesson.biblicalRef?.verse || '',
              lesson.biblicalRef?.context || '',
              ...(lesson.steps || []),
            ].join(' ')
          );
          return haystack.includes(normalizedQuery);
        });

        if (matchingLessons.length === 0) return null;
        return {
          ...chap,
          lessons: matchingLessons,
        };
      })
      .filter((chap): chap is NonNullable<typeof chap> => chap !== null);

    return {
      filteredChapters: nextChapters,
      visibleLessonCount: nextChapters.reduce((acc, chap) => acc + chap.lessons.length, 0),
    };
  }, [activeModule, gastronomyRegion, isSearchActive, normalizedQuery, onlyBookmarks, bookmarks]);

  const popCompletedCount = useMemo(
    () => NATURAL_HYGIENE_POP_CHECKLIST.filter((item) => Boolean(popChecks[item.id])).length,
    [popChecks]
  );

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
      saveBookmarks(next);
      return next;
    });
  };

  const togglePopItem = (id: string) => {
    setPopChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveTodayPopChecklist(next);
      return next;
    });
  };

  const handleResetPopChecklist = () => {
    setPopChecks({});
    saveTodayPopChecklist({});
  };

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

  const handleCopyMarkdown = async () => {
    try {
      const md = formatKitchenAcademyMarkdown(activeModule.id);
      await navigator.clipboard.writeText(md);
      setCopiedModule(true);
      window.setTimeout(() => setCopiedModule(false), 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleExportPdf = () => {
    const md = formatKitchenAcademyMarkdown(activeModule.id);
    printScandinavianPdf({
      title: activeModule.title,
      subtitle: activeModule.subtitle,
      markdown: md,
      fontSize: fontScale as ExportFontSize,
    });
  };

  const handleExportWord = () => {
    if (isStandalonePrinterGuide) {
      const md = formatKitchenAcademyMarkdown('impressora');
      downloadScandinavianWordDoc({
        fileName: 'guia_impressora_80mm_farofa_suburbana',
        title: 'Guia Impressora Térmica 80mm — Farofa Suburbana',
        subtitle:
          'Compra inteligente, celular Android x notebook, instalação passo a passo e solução rápida.',
        markdown: md,
        fontSize: fontScale as ExportFontSize,
      });
      return;
    }

    const md = visibleModules
      .map((mod) => formatKitchenAcademyMarkdown(mod.id))
      .join('\n\n---\n\n');
    downloadScandinavianWordDoc({
      fileName: 'gastronomia_sabedoria_farofa_suburbana',
      title: 'Gastronomia & Sabedoria — Higienização, Cozinha, Nutrição, Finanças & Plantação',
      subtitle:
        'Curso completo com Higienização Natural + POP, Dicas de Cozinha, Culinária do Brasil & Mundo, Sabedoria Financeira e Guia de Plantação.',
      markdown: md,
      fontSize: fontScale as ExportFontSize,
    });
  };

  const handleExportOfflineHtml = () => {
    if (isStandalonePrinterGuide) {
      const md = formatKitchenAcademyMarkdown('impressora');
      downloadScandinavianOfflineHtml({
        fileName: 'guia_impressora_80mm_farofa_suburbana',
        title: 'Guia Impressora Térmica 80mm — Farofa Suburbana',
        subtitle:
          'Compra inteligente, celular Android x notebook, instalação passo a passo e solução rápida.',
        markdown: md,
        fontSize: fontScale as ExportFontSize,
      });
      return;
    }

    const md = visibleModules
      .map((mod) => formatKitchenAcademyMarkdown(mod.id))
      .join('\n\n---\n\n');
    downloadScandinavianOfflineHtml({
      fileName: 'gastronomia_sabedoria_farofa_suburbana',
      title: 'Gastronomia & Sabedoria — Higienização, Cozinha, Nutrição, Finanças & Plantação',
      subtitle:
        'Curso completo com Higienização Natural + POP, Dicas de Cozinha, Culinária do Brasil & Mundo, Sabedoria Financeira e Guia de Plantação.',
      markdown: md,
      fontSize: fontScale as ExportFontSize,
    });
  };

  const bodyTextClass =
    fontScale === 'extra_large'
      ? 'text-[18px] sm:text-[19px] leading-[1.68]'
      : fontScale === 'large'
        ? 'text-[16px] sm:text-[17px] leading-[1.64]'
        : 'text-[14px] sm:text-[15px] leading-[1.6]';

  const lessonTitleClass =
    fontScale === 'extra_large'
      ? 'text-[19px] sm:text-[21px]'
      : fontScale === 'large'
        ? 'text-[17px] sm:text-[18px]'
        : 'text-[15px] sm:text-[16px]';

  return createPortal(
    <div
      className="fixed inset-0 z-[72] bg-[#2D1C15]/65 backdrop-blur-xs flex items-center justify-center p-0 sm:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kitchen-academy-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[100vw] sm:max-w-[98vw] xl:max-w-[1440px] h-[100dvh] sm:h-[96dvh] flex flex-col bg-[#FFFFFF] border-0 sm:border border-[#2D1C15]/15 rounded-none sm:rounded-xl shadow-[0_24px_60px_rgba(45,28,21,0.22)] overflow-hidden text-[#2D1C15] font-brand-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim Single-Row Header */}
        <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/12 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 flex items-center justify-center shrink-0">
              {isStandalonePrinterGuide ? (
                <Printer className="w-5 h-5 text-[#3E482A]" />
              ) : (
                <GraduationCap className="w-5 h-5 text-[#3E482A]" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="kitchen-academy-title"
                className="text-sm sm:text-lg font-bold tracking-tight text-[#2D1C15] truncate"
              >
                {isStandalonePrinterGuide
                  ? 'Impressora 80mm · Guia Prático'
                  : `Gastronomia · ${activeModule.tabLabel}`}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExportOfflineHtml}
              title={
                isStandalonePrinterGuide
                  ? 'Baixar guia 80mm completo para leitura offline'
                  : 'Baixar curso completo para leitura offline sem precisar do app aberto'
              }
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
              triggerAriaLabel="Opções de acessibilidade visual da Gastronomia"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Academia da Cozinha"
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
              placeholder={
                isStandalonePrinterGuide
                  ? 'Buscar no guia 80mm (ex: bluetooth, bobina, USB, RawBT, papel em branco)...'
                  : 'Buscar aula, prato, cultura ou princípio (ex: vinagre, árabe, etíope, plantação, salário)...'
              }
              aria-label={
                isStandalonePrinterGuide
                  ? 'Buscar no Guia da Impressora 80mm'
                  : 'Buscar tema em Gastronomia'
              }
              className="w-full bg-transparent text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none py-1.5"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca da academia"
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
            {/* Clear 3-Tier Editorial Navigation: Trilha -> Cultura -> Capítulos */}
            {!readingFocusMode && (
              <div
                className={`bg-[#FBF7F0]/75 border border-[#2D1C15]/10 rounded-xl ${
                  isCompact ? 'p-3 space-y-3' : 'p-3.5 sm:p-5 space-y-4'
                }`}
              >
                {/* Tier 1: Trilha Principal (Underline editorial tabs, zero orphan tiles, zero clipped text) */}
                {!isStandalonePrinterGuide && (
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                      Trilhas de Estudo
                    </p>
                    <div
                      role="tablist"
                      aria-label="Módulos de Gastronomia e Sabedoria"
                      className="flex flex-wrap items-stretch gap-x-1 gap-y-1.5 border-b border-[#2D1C15]/12 pb-2"
                    >
                      {visibleModules.map((mod) => {
                        const selected = mod.id === activeModule.id;
                        const matchCount = moduleMatchCounts[mod.id];
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => {
                              setActiveModuleId(mod.id);
                              scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className={`min-h-[40px] px-3 py-1.5 rounded-t-[6px] text-xs sm:text-[13px] font-semibold transition-colors inline-flex items-center gap-1.5 border-b-2 -mb-[9px] ${
                              selected
                                ? 'border-[#3E482A] text-[#3E482A] bg-[#EEF3EB]/70'
                                : 'border-transparent text-[#5C4438] hover:text-[#2D1C15] hover:bg-[#EFE7DC]/55'
                            }`}
                          >
                            <span>{mod.tabLabel}</span>
                            {isSearchActive && matchCount > 0 && (
                              <span
                                className={`font-price tabular-nums text-[11px] font-bold ${
                                  selected ? 'text-[#3E482A]' : 'text-[#6B4D3E]'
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
                )}

                {/* Tier 2: Subcategoria / Cultura (somente em Gastronomia, rótulos concisos sem corte) */}
                {activeModule.id === 'gastronomia' && (
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B4D3E]/80">
                      Cultura e Origem
                    </p>
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5"
                      role="group"
                      aria-label="Filtrar por região ou cultura gastronômica"
                    >
                      {GASTRONOMY_REGION_OPTIONS.map((opt) => {
                        const active = gastronomyRegion === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={opt.description}
                            aria-pressed={active}
                            onClick={() => {
                              setGastronomyRegion(opt.id);
                              if (opt.id !== 'todos') {
                                const matching = activeModule.chapters.filter((c) =>
                                  opt.chapterNumbers.includes(c.number)
                                );
                                if (matching[0]) {
                                  setOpenChapters({ [matching[0].id]: true });
                                  if (matching[0].lessons[0]) {
                                    setOpenLessons({ [matching[0].lessons[0].id]: true });
                                  }
                                }
                              }
                            }}
                            className={`w-full min-h-[40px] px-2.5 py-1.5 rounded-[6px] text-xs font-semibold flex items-center justify-center text-center leading-snug transition-colors border ${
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

                {/* Tier 3: Sumário de Capítulos + Ações Discretas (sem cápsulas nem corte de texto) */}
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
                          {visibleLessonCount === 1 ? 'aula' : 'aulas'}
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
                            Abrir todas
                          </button>
                          <span aria-hidden="true" className="text-[#2D1C15]/20">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={handleCollapseAll}
                            className="min-h-[36px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                          >
                            Recolher todas
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Panoramic Chapter Jump Cards (Multi-line readable titles, zero truncation) */}
                  <div
                    className={`grid gap-2 ${
                      isCompact
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {filteredChapters.map((chap) => {
                      const isChapOpen = Boolean(openChapters[chap.id]);
                      return (
                        <button
                          key={`jump-${chap.id}`}
                          type="button"
                          onClick={() => {
                            setOpenChapters({ [chap.id]: true });
                            if (chap.lessons[0]) {
                              setOpenLessons({ [chap.lessons[0].id]: true });
                            }
                            window.requestAnimationFrame(() => {
                              const el = scrollRef.current?.querySelector<HTMLElement>(
                                `#academy-${chap.id}`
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
                    {activeModule.id === 'higienizacao' && !isFilteringActive && (
                      <button
                        type="button"
                        onClick={() => {
                          const el = scrollRef.current?.querySelector<HTMLElement>(
                            '#academy-pop-checklist'
                          );
                          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[6px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/30 text-xs sm:text-[13px] font-semibold text-[#3E482A] transition-colors flex items-start gap-2 text-left leading-snug"
                      >
                        <ClipboardCheck className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Checklist POP ({popCompletedCount}/
                          {NATURAL_HYGIENE_POP_CHECKLIST.length})
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Compact Module Title + Subtitle */}
            <div className="space-y-1 pb-2.5 border-b border-[#2D1C15]/12">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2D1C15] leading-tight">
                {activeModule.title}
              </h3>
              <p className={`text-[#6B4D3E] ${bodyTextClass}`}>{activeModule.subtitle}</p>
            </div>

            {/* Chapters & Collapsible Lessons */}
            {filteredChapters.length === 0 ? (
              <div className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-7 text-center space-y-3">
                <p className="text-base font-bold text-[#2D1C15]">
                  {onlyBookmarks && !isSearchActive
                    ? 'Você ainda não favoritou nenhuma aula neste módulo.'
                    : `Nenhuma aula encontrada para "${searchQuery.trim()}" neste módulo.`}
                </p>
                <p className="text-sm text-[#6B4D3E]">
                  {onlyBookmarks && !isSearchActive
                    ? 'Toque no ícone de marcador ao lado do título de qualquer aula para salvá-la aqui.'
                    : 'Veja os contadores verdes nas outras abas acima ou limpe a busca.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {onlyBookmarks && (
                    <button
                      type="button"
                      onClick={() => setOnlyBookmarks(false)}
                      className="min-h-[44px] px-4 rounded-md bg-[#3E482A] text-[#FAF6EA] text-sm font-semibold"
                    >
                      Ver todas as aulas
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
              <div className={isCompact ? 'space-y-2' : 'space-y-3'}>
                {filteredChapters.map((chap) => {
                  const isChapterOpen = isFilteringActive || Boolean(openChapters[chap.id]);
                  return (
                    <section
                      key={chap.id}
                      id={`academy-${chap.id}`}
                      className={`rounded-xl border transition-colors scroll-mt-4 overflow-hidden ${
                        isChapterOpen
                          ? 'bg-[#FFFFFF] border-[#3E482A]/35 shadow-[0_2px_10px_rgba(45,28,21,0.04)]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FBF7F0]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isChapterOpen}
                        onClick={() => {
                          const willOpen = !openChapters[chap.id];
                          setOpenChapters((prev) => ({
                            ...prev,
                            [chap.id]: willOpen,
                          }));
                          if (willOpen && chap.lessons[0]) {
                            setOpenLessons((prev) => ({
                              ...prev,
                              [chap.lessons[0].id]: true,
                            }));
                          }
                        }}
                        className="w-full min-h-[58px] px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <span className="font-mono text-sm font-bold text-[#3E482A] tabular-nums shrink-0">
                              {chap.number}
                            </span>
                            <h4 className="text-lg sm:text-xl font-bold tracking-tight text-[#2D1C15] leading-snug">
                              {chap.title}
                            </h4>
                            <span className="text-xs font-medium text-[#6B4D3E]/85 tabular-nums">
                              · {chap.lessons.length}{' '}
                              {chap.lessons.length === 1 ? 'tópico' : 'tópicos'}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#6B4D3E] max-w-[96ch] leading-snug">
                            {chap.subtitle}
                          </p>
                        </div>
                        <span className="w-8 h-8 flex items-center justify-center shrink-0 text-[#3E482A]">
                          {isChapterOpen ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </span>
                      </button>

                      {isChapterOpen && (
                        <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#2D1C15]/10 space-y-3">
                          {chap.lessons.map((lesson) => {
                            const isExpanded =
                              isFilteringActive || Boolean(openLessons[lesson.id]);
                            const isBookmarked = Boolean(bookmarks[lesson.id]);
                            const hasBothMethods = Boolean(
                              lesson.naturalMethod && lesson.standardProtocol
                            );
                            return (
                              <div
                                key={lesson.id}
                                className={`rounded-xl border transition-colors ${
                                  isExpanded
                                    ? 'bg-[#FBF7F0] border-[#3E482A]/35'
                                    : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FBF7F0]'
                                }`}
                              >
                                <div className="flex items-center gap-1 pr-2 sm:pr-3">
                                  <button
                                    type="button"
                                    aria-expanded={isExpanded}
                                    onClick={() =>
                                      setOpenLessons((prev) => ({
                                        ...prev,
                                        [lesson.id]: !prev[lesson.id],
                                      }))
                                    }
                                    className="flex-1 min-w-0 min-h-[54px] pl-4 sm:pl-6 pr-2 py-3.5 text-left flex items-center justify-between gap-3"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <span
                                        className={`block font-bold text-[#2D1C15] leading-snug ${lessonTitleClass}`}
                                      >
                                        {lesson.title}
                                      </span>
                                      {!isExpanded && (
                                        <span className="block text-xs sm:text-sm text-[#6B4D3E] line-clamp-2">
                                          {lesson.summary}
                                        </span>
                                      )}
                                    </div>
                                    <span className="w-8 h-8 flex items-center justify-center shrink-0 text-[#3E482A]">
                                      {isExpanded ? (
                                        <ChevronUp className="w-4 h-4" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4" />
                                      )}
                                    </span>
                                  </button>

                                  {activeModule.id !== 'impressora' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleShareAcademyLesson(lesson.id, {
                                          moduleTitle: activeModule.title,
                                          chapterTitle: chap.title,
                                          lessonTitle: lesson.title,
                                          summary: lesson.summary,
                                          keyInsight:
                                            lesson.naturalMethod ||
                                            lesson.proTip ||
                                            lesson.steps?.[0],
                                        })
                                      }
                                      aria-label={`Compartilhar conhecimento: ${lesson.title}`}
                                      title="Compartilhar mensagem de luz"
                                      className="min-h-[44px] min-w-[44px] rounded-md hover:bg-[#EFE7DC] flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15] shrink-0 transition-colors"
                                    >
                                      {sharedLessonState?.id === lesson.id ? (
                                        <Check className="w-4 h-4 text-[#3E482A]" />
                                      ) : (
                                        <Share2 className="w-4 h-4" />
                                      )}
                                    </button>
                                  )}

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

                                {isExpanded && (
                                  <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-[#2D1C15]/10 space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                      <p className={`text-[#4F362B] font-medium flex-1 ${bodyTextClass}`}>
                                        {lesson.summary}
                                      </p>
                                      <NarrationControl
                                        channel="estudos"
                                        narrationId={`academy:${lesson.id}`}
                                        title={lesson.title}
                                        label="Ouvir aula"
                                        className="shrink-0"
                                        text={[
                                          lesson.title,
                                          lesson.summary,
                                          lesson.naturalMethod || '',
                                          lesson.standardProtocol || '',
                                          lesson.steps && lesson.steps.length > 0
                                            ? `Passo a passo: ${lesson.steps.join('. ')}`
                                            : '',
                                          lesson.proTip ? `Dica de ouro: ${lesson.proTip}` : '',
                                          lesson.safetyNote ? `Atenção: ${lesson.safetyNote}` : '',
                                          lesson.biblicalRef
                                            ? `${lesson.biblicalRef.reference}. ${lesson.biblicalRef.verse}. ${lesson.biblicalRef.context || ''}`
                                            : '',
                                        ]
                                          .filter(Boolean)
                                          .join('. ')}
                                      />
                                    </div>

                                    {(lesson.naturalMethod || lesson.standardProtocol) && (
                                      <div
                                        className={`grid grid-cols-1 gap-3 ${
                                          hasBothMethods ? 'lg:grid-cols-2' : ''
                                        }`}
                                      >
                                        {lesson.naturalMethod && (
                                          <div className="rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                                              <Leaf className="w-4 h-4 shrink-0" />
                                              <span>
                                                {activeModule.id === 'financeiro'
                                                  ? 'Fundamento & Estratégia'
                                                  : activeModule.id === 'impressora'
                                                    ? 'Análise Prática & Comparativo'
                                                    : activeModule.id === 'plantacao'
                                                      ? 'Energia, Solo Vivo & Cultivo Natural'
                                                      : 'Método Natural Prioritário'}
                                              </span>
                                            </p>
                                            <p
                                              className={`text-[#2D1C15] whitespace-pre-line ${bodyTextClass}`}
                                            >
                                              {lesson.naturalMethod}
                                            </p>
                                          </div>
                                        )}

                                        {lesson.standardProtocol && (
                                          <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                                              <ShieldCheck className="w-4 h-4 text-[#3E482A] shrink-0" />
                                              <span>
                                                {activeModule.id === 'financeiro'
                                                  ? 'Protocolo Financeiro & Controle'
                                                  : activeModule.id === 'impressora'
                                                    ? 'Protocolo Técnico & Blindagem'
                                                    : activeModule.id === 'plantacao'
                                                      ? 'Protocolo da Semente à Colheita'
                                                      : 'Protocolo Padrão (POP)'}
                                              </span>
                                            </p>
                                            <p
                                              className={`text-[#4F362B] whitespace-pre-line ${bodyTextClass}`}
                                            >
                                              {lesson.standardProtocol}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {lesson.steps && lesson.steps.length > 0 && (
                                      <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/12 p-3.5 sm:p-4 space-y-2">
                                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                                          Passo a Passo na Prática
                                        </p>
                                        <ol className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                                          {lesson.steps.map((step, idx) => (
                                            <li
                                              key={`${lesson.id}-step-${idx}`}
                                              className={`flex items-start gap-2.5 text-[#2D1C15] ${bodyTextClass}`}
                                            >
                                              <span className="mt-0.5 min-w-[26px] h-[26px] rounded bg-[#EEF3EB] text-[#3E482A] font-price text-xs font-bold flex items-center justify-center shrink-0">
                                                {idx + 1}
                                              </span>
                                              <span className="flex-1 min-w-0">{step}</span>
                                            </li>
                                          ))}
                                        </ol>
                                      </div>
                                    )}

                                    {(lesson.proTip || lesson.safetyNote) && (
                                      <div
                                        className={`grid grid-cols-1 gap-3 ${
                                          lesson.proTip && lesson.safetyNote
                                            ? 'lg:grid-cols-2'
                                            : ''
                                        }`}
                                      >
                                        {lesson.proTip && (
                                          <div className="rounded-lg bg-[#FAF6EA] border border-[#F0B41E]/55 p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                                              <Lightbulb className="w-4 h-4 text-[#B45309] shrink-0" />
                                              <span>Dica de Ouro</span>
                                            </p>
                                            <p
                                              className={`text-[#2D1C15] whitespace-pre-line ${bodyTextClass}`}
                                            >
                                              {lesson.proTip}
                                            </p>
                                          </div>
                                        )}

                                        {lesson.safetyNote && (
                                          <div className="rounded-lg bg-red-50/80 border border-red-300 p-3.5 sm:p-4 space-y-1.5">
                                            <p className="text-xs font-extrabold uppercase tracking-wider text-red-800 flex items-center gap-1.5">
                                              <AlertTriangle className="w-4 h-4 shrink-0" />
                                              <span>
                                                {activeModule.id === 'financeiro'
                                                  ? 'Atenção & Risco Financeiro'
                                                  : activeModule.id === 'impressora'
                                                    ? 'Atenção & Conservação'
                                                    : activeModule.id === 'plantacao'
                                                      ? 'Atenção & Manejo da Horta'
                                                      : 'Atenção & Segurança Alimentar'}
                                              </span>
                                            </p>
                                            <p
                                              className={`text-red-950 whitespace-pre-line ${bodyTextClass}`}
                                            >
                                              {lesson.safetyNote}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {activeModule.id !== 'impressora' && (
                                      <div className="pt-2 border-t border-[#2D1C15]/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleShareAcademyLesson(lesson.id, {
                                              moduleTitle: activeModule.title,
                                              chapterTitle: chap.title,
                                              lessonTitle: lesson.title,
                                              summary: lesson.summary,
                                              keyInsight:
                                                lesson.naturalMethod ||
                                                lesson.proTip ||
                                                lesson.steps?.[0],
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
                                              <span>Compartilhar Conhecimento</span>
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
                                              lesson.naturalMethod ||
                                              lesson.proTip ||
                                              lesson.steps?.[0],
                                          })}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="w-full min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                                        >
                                          <Share2 className="w-4 h-4 text-[#3E482A] shrink-0" />
                                          <span>Enviar no WhatsApp</span>
                                        </a>
                                      </div>
                                    )}

                                    {lesson.biblicalRef && (
                                      <div className="rounded-lg bg-[#FFFDF7] border border-[#2D1C15]/14 border-l-4 border-l-[#F0B41E] p-3.5 sm:p-4 space-y-1.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                                            <BookOpen className="w-4 h-4 text-[#3E482A] shrink-0" />
                                            <span>
                                              Referência Bíblica · {lesson.biblicalRef.reference}
                                            </span>
                                          </p>
                                        </div>
                                        <blockquote
                                          className={`italic font-medium text-[#2D1C15] pl-3 border-l-2 border-[#3E482A]/35 ${bodyTextClass}`}
                                        >
                                          {lesson.biblicalRef.verse}
                                        </blockquote>
                                        <p className={`text-[#4F362B] ${bodyTextClass}`}>
                                          <strong className="text-[#3E482A]">
                                            Contexto & Aplicação:
                                          </strong>{' '}
                                          {lesson.biblicalRef.context}
                                        </p>
                                      </div>
                                    )}

                                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                                      <div>
                                        {activeModule.id === 'gastronomia' &&
                                          onOpenProfitSimulator && (
                                            <button
                                              type="button"
                                              onClick={() => onOpenProfitSimulator(lesson.title)}
                                              className="min-h-[44px] px-3 rounded-[3px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/25 text-[#3E482A] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-colors"
                                            >
                                              <Calculator className="w-4 h-4 shrink-0" />
                                              <span>Simular custo/lucro</span>
                                            </button>
                                          )}
                                      </div>

                                      {!isFilteringActive && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setOpenLessons((prev) => ({
                                              ...prev,
                                              [lesson.id]: false,
                                            }))
                                          }
                                          aria-label={`Recolher ${lesson.title}`}
                                          className="min-h-[40px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 text-xs font-semibold transition-colors"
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

                          {!isFilteringActive && (
                            <div className="pt-1.5 flex items-center justify-end border-t border-[#2D1C15]/10">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenChapters((prev) => ({
                                    ...prev,
                                    [chap.id]: false,
                                  }))
                                }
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

            {/* Interactive Daily Natural Hygiene POP Checklist (Module 1) */}
            {activeModule.id === 'higienizacao' && !isFilteringActive && (
              <section
                id="academy-pop-checklist"
                className="scroll-mt-4 rounded-xl bg-[#FBF7F0] border border-[#3E482A]/30 p-4 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2D1C15]/10 pb-3">
                  <div>
                    <h4 className="text-lg sm:text-xl font-bold text-[#2D1C15] flex items-center gap-2">
                      <ClipboardCheck className="w-5 h-5 text-[#3E482A]" />
                      <span>Checklist Diário · Protocolo Padrão de Higienização Natural</span>
                    </h4>
                    <p className="text-xs sm:text-sm text-[#6B4D3E] mt-0.5">
                      Salvo automaticamente para o turno de hoje ({popCompletedCount} de{' '}
                      {NATURAL_HYGIENE_POP_CHECKLIST.length} etapas concluídas).
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetPopChecklist}
                    className="min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-xs font-semibold uppercase tracking-wider text-[#2D1C15] inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Zerar Turno</span>
                  </button>
                </div>

                {(['abertura', 'producao', 'fechamento'] as const).map((phase) => {
                  const phaseItems = NATURAL_HYGIENE_POP_CHECKLIST.filter(
                    (it) => it.phase === phase
                  );
                  return (
                    <div key={phase} className="space-y-2">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A]">
                        {PHASE_LABELS[phase]}
                      </p>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                        {phaseItems.map((item) => {
                          const checked = Boolean(popChecks[item.id]);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="checkbox"
                              aria-checked={checked}
                              onClick={() => togglePopItem(item.id)}
                              className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-lg border text-left flex items-start gap-3 transition-colors ${
                                checked
                                  ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#4F362B]'
                                  : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FAF6EA] text-[#2D1C15]'
                              }`}
                            >
                              {checked ? (
                                <CheckSquare className="w-5 h-5 text-[#3E482A] shrink-0 mt-0.5" />
                              ) : (
                                <Square className="w-5 h-5 text-[#6B4D3E] shrink-0 mt-0.5" />
                              )}
                              <span className="flex-1 min-w-0 space-y-1">
                                <span
                                  className={`block ${bodyTextClass} ${
                                    checked ? 'line-through text-[#6B4D3E]' : 'text-[#2D1C15]'
                                  }`}
                                >
                                  {item.label}
                                </span>
                                <span className="block text-[11px] font-semibold text-[#3E482A]/85">
                                  {item.methodTag}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Symmetrical Inline Export & Print Strip */}
            <div className="pt-4 border-t border-[#2D1C15]/12 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleExportOfflineHtml}
                className="btn-quiet-primary w-full min-h-[44px] px-3 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Offline (.html)</span>
              </button>

              <button
                type="button"
                onClick={handleExportWord}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Imprimir / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyMarkdown()}
                className="w-full min-h-[44px] px-3 rounded-[4px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                {copiedModule ? (
                  <>
                    <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {showScrollTop && (
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Voltar ao topo do módulo"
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

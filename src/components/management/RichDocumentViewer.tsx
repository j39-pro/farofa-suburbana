import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  Eye,
  FileDown,
  List,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  ExportFontSize,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import { VisualAccessibilityMenu } from './PortalReadingBar';
import { NarrationControl } from '../NarrationControl';

interface RichDocumentViewerProps {
  markdown: string;
  allowRawToggle?: boolean;
  emptyMessage?: string;
  documentTitle?: string;
  documentSubtitle?: string;
  fileBaseName?: string;
  enableExports?: boolean;
}

interface TocEntry {
  id: string;
  label: string;
  chapterNumber?: string;
  subtopicCount: number;
}

type FontScaleOption = 'standard' | 'large' | 'extra_large';

type DocBlock =
  | { type: 'h1'; text: string }
  | { type: 'h2'; id: string; text: string; chapterNumber?: string; cleanTitle: string }
  | { type: 'h3'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: { text: string; checked?: boolean }[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'code'; language: string; content: string }
  | { type: 'divider' };

interface SubtopicSection {
  id: string;
  title: string;
  blocks: DocBlock[];
}

interface ChapterSection {
  id: string;
  chapterNumber?: string;
  title: string;
  introBlocks: DocBlock[];
  subtopics: SubtopicSection[];
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function extractBlockSearchText(block: DocBlock): string {
  switch (block.type) {
    case 'h1':
    case 'h3':
    case 'paragraph':
      return block.text;
    case 'h2':
      return `${block.text} ${block.cleanTitle}`;
    case 'blockquote':
      return block.lines.join(' ');
    case 'ul':
      return block.items.map((item) => item.text).join(' ');
    case 'ol':
      return block.items.join(' ');
    case 'table':
      return [...block.headers, ...block.rows.flat()].join(' ');
    case 'code':
      return block.content;
    case 'divider':
      return '';
  }
}

function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildChapterSpeechText(chapter: ChapterSection): string {
  const parts: string[] = [stripMarkdownForSpeech(chapter.title)];
  const appendBlock = (block: DocBlock) => {
    if (block.type === 'code' || block.type === 'divider') return;
    const raw = extractBlockSearchText(block);
    const clean = stripMarkdownForSpeech(raw);
    if (clean) parts.push(clean);
  };
  chapter.introBlocks.forEach(appendBlock);
  chapter.subtopics.forEach((sub) => {
    const cleanTitle = stripMarkdownForSpeech(sub.title);
    if (cleanTitle) parts.push(cleanTitle);
    sub.blocks.forEach(appendBlock);
  });
  return parts.join('. ');
}

function slugifyHeading(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `doc-sec-${index}-${base || 'secao'}`;
}

function splitChapterPrefix(raw: string): { chapterNumber?: string; cleanTitle: string } {
  const trimmed = raw.trim();
  const numMatch = trimmed.match(/^(\d{1,2})\.\s+(.+)$/);
  if (numMatch) {
    return {
      chapterNumber: numMatch[1].padStart(2, '0'),
      cleanTitle: numMatch[2].trim(),
    };
  }
  const partMatch = trimmed.match(/^(PARTE\s+[A-Z0-9]+)\s*[—–-]\s*(.+)$/i);
  if (partMatch) {
    return {
      chapterNumber: partMatch[1].toUpperCase(),
      cleanTitle: partMatch[2].trim(),
    };
  }
  return { cleanTitle: trimmed };
}

function parseTableRow(line: string): string[] {
  const cleaned = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return cleaned.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(trimmed);
}

function parseMarkdownToBlocks(markdown: string): DocBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: DocBlock[] = [];

  let i = 0;
  let headingCounter = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({
        type: 'code',
        language,
        content: codeLines.join('\n').trimEnd(),
      });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'divider' });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h1', text: trimmed.slice(2).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      const text = trimmed.slice(3).trim();
      headingCounter += 1;
      const id = slugifyHeading(text, headingCounter);
      const { chapterNumber, cleanTitle } = splitChapterPrefix(text);
      blocks.push({ type: 'h2', id, text, chapterNumber, cleanTitle });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const clean = lines[i].trim().replace(/^>\s?/, '').trim();
        if (clean) quoteLines.push(clean);
        i += 1;
      }
      if (quoteLines.length > 0) {
        blocks.push({ type: 'blockquote', lines: quoteLines });
      }
      continue;
    }

    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        !lines[i].trim().startsWith('#')
      ) {
        const rowCells = parseTableRow(lines[i]);
        if (rowCells.some((cell) => cell.length > 0)) {
          rows.push(rowCells);
        }
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: { text: string; checked?: boolean }[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^[-*]\s+/, '');
        const checkMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
        if (checkMatch) {
          items.push({
            checked: checkMatch[1].toLowerCase() === 'x',
            text: checkMatch[2].trim(),
          });
        } else {
          items.push({ text: content });
        }
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes('|') &&
        i + 1 < lines.length &&
        isTableSeparatorLine(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

function organizeIntoChapters(blocks: DocBlock[]): {
  preamble: DocBlock[];
  chapters: ChapterSection[];
  toc: TocEntry[];
} {
  const preamble: DocBlock[] = [];
  const chapters: ChapterSection[] = [];
  let currentChapter: ChapterSection | null = null;
  let currentSubtopic: SubtopicSection | null = null;
  let subCounter = 0;

  for (const block of blocks) {
    if (block.type === 'h2') {
      currentChapter = {
        id: block.id,
        chapterNumber: block.chapterNumber,
        title: block.cleanTitle,
        introBlocks: [],
        subtopics: [],
      };
      currentSubtopic = null;
      chapters.push(currentChapter);
      continue;
    }

    if (block.type === 'h3' && currentChapter) {
      subCounter += 1;
      currentSubtopic = {
        id: `${currentChapter.id}-sub-${subCounter}`,
        title: block.text,
        blocks: [],
      };
      currentChapter.subtopics.push(currentSubtopic);
      continue;
    }

    if (!currentChapter) {
      preamble.push(block);
    } else if (currentSubtopic) {
      currentSubtopic.blocks.push(block);
    } else {
      currentChapter.introBlocks.push(block);
    }
  }

  const toc: TocEntry[] = chapters.map((ch) => ({
    id: ch.id,
    label: ch.title,
    chapterNumber: ch.chapterNumber,
    subtopicCount: ch.subtopics.length,
  }));

  return { preamble, chapters, toc };
}

function renderInlineText(text: string): React.ReactNode {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    keyIdx += 1;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${keyIdx}`} className="font-semibold text-[#1C1917]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`c-${keyIdx}`}
          className="font-mono text-[0.88em] bg-[#F2EFE8] text-[#1C1917] px-1.5 py-0.5 rounded-[3px] border border-[#E5E0D5] break-all"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`i-${keyIdx}`} className="italic text-[#44403C]">
          {token.slice(1, -1)}
        </em>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : text;
}

export const RichDocumentViewer: React.FC<RichDocumentViewerProps> = ({
  markdown,
  allowRawToggle = false,
  emptyMessage = 'Documento indisponível no momento.',
  documentTitle,
  documentSubtitle,
  fileBaseName,
  enableExports = false,
}) => {
  const [fontScale, setFontScale] = useState<FontScaleOption>('standard');
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>({});
  const [openSubtopics, setOpenSubtopics] = useState<Record<string, boolean>>({});
  const [docSearch, setDocSearch] = useState('');
  const [showTocPanel, setShowTocPanel] = useState(true);
  const [expandedCanvas, setExpandedCanvas] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const viewerRootRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!expandedCanvas || viewMode !== 'formatted') {
      setShowScrollTop(false);
      return;
    }
    const handleWindowScroll = () => {
      const rootEl = viewerRootRef.current;
      if (!rootEl) {
        setShowScrollTop(window.scrollY > 520);
        return;
      }
      const rect = rootEl.getBoundingClientRect();
      // Show when user has scrolled > 520px past the top of the document viewer and viewer is still visible
      setShowScrollTop(rect.top < -520 && rect.bottom > 180);
    };
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    handleWindowScroll();
    return () => window.removeEventListener('scroll', handleWindowScroll);
  }, [expandedCanvas, viewMode]);

  const blocks = useMemo(() => parseMarkdownToBlocks(markdown || ''), [markdown]);
  const { preamble, chapters, toc } = useMemo(
    () => organizeIntoChapters(blocks),
    [blocks]
  );

  // Focus-first default: keep only the 1st chapter & 1st subtopic open; all others stay closed until clicked
  useEffect(() => {
    const firstChapter = chapters[0];
    if (!firstChapter) {
      setOpenChapters({});
      setOpenSubtopics({});
      return;
    }
    setOpenChapters({ [firstChapter.id]: true });
    const firstSub = firstChapter.subtopics[0];
    setOpenSubtopics(firstSub ? { [firstSub.id]: true } : {});
  }, [chapters]);

  const normalizedQuery = useMemo(() => normalizeSearchText(docSearch.trim()), [docSearch]);
  const isSearchActive = normalizedQuery.length > 0;

  const { filteredChapters, filteredToc, matchingSubtopicCount } = useMemo(() => {
    if (!isSearchActive) {
      return {
        filteredChapters: chapters,
        filteredToc: toc,
        matchingSubtopicCount: chapters.reduce((acc, ch) => acc + ch.subtopics.length, 0),
      };
    }

    const nextChapters: ChapterSection[] = [];
    let subMatches = 0;

    chapters.forEach((chapter) => {
      const chapterHeadText = normalizeSearchText(
        `${chapter.chapterNumber || ''} ${chapter.title} ${chapter.introBlocks
          .map(extractBlockSearchText)
          .join(' ')}`
      );
      const chapterDirectMatch = chapterHeadText.includes(normalizedQuery);

      const matchedSubtopics = chapter.subtopics.filter((sub) => {
        const subText = normalizeSearchText(
          `${sub.title} ${sub.blocks.map(extractBlockSearchText).join(' ')}`
        );
        return subText.includes(normalizedQuery);
      });

      if (chapterDirectMatch || matchedSubtopics.length > 0) {
        const visibleSubtopics =
          matchedSubtopics.length > 0 ? matchedSubtopics : chapter.subtopics;
        subMatches += visibleSubtopics.length;
        nextChapters.push({
          ...chapter,
          subtopics: visibleSubtopics,
        });
      }
    });

    const nextToc: TocEntry[] = nextChapters.map((ch) => ({
      id: ch.id,
      label: ch.title,
      chapterNumber: ch.chapterNumber,
      subtopicCount: ch.subtopics.length,
    }));

    return {
      filteredChapters: nextChapters,
      filteredToc: nextToc,
      matchingSubtopicCount: subMatches,
    };
  }, [chapters, toc, isSearchActive, normalizedQuery]);

  const resolvedTitle = useMemo(() => {
    if (documentTitle) return documentTitle;
    const firstH1 = blocks.find((b) => b.type === 'h1');
    if (firstH1 && firstH1.type === 'h1') return firstH1.text;
    return 'Documento Farofa Suburbana';
  }, [blocks, documentTitle]);

  const bookmarkStorageKey = useMemo(() => {
    const slug = (fileBaseName || resolvedTitle || 'doc')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 48);
    return `farofa_doc_bookmarks_v1_${slug}`;
  }, [fileBaseName, resolvedTitle]);

  const [bookmarkedChapterIds, setBookmarkedChapterIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(bookmarkStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [onlyBookmarkedChapters, setOnlyBookmarkedChapters] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(bookmarkStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setBookmarkedChapterIds(
        Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
      );
    } catch {
      setBookmarkedChapterIds([]);
    }
    setOnlyBookmarkedChapters(false);
  }, [bookmarkStorageKey]);

  const toggleChapterBookmark = (chapterId: string) => {
    setBookmarkedChapterIds((prev) => {
      const next = prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId];
      try {
        localStorage.setItem(bookmarkStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const visibleChapters = useMemo(() => {
    if (!onlyBookmarkedChapters) return filteredChapters;
    return filteredChapters.filter((ch) => bookmarkedChapterIds.includes(ch.id));
  }, [filteredChapters, onlyBookmarkedChapters, bookmarkedChapterIds]);

  const visibleToc = useMemo(() => {
    if (!onlyBookmarkedChapters) return filteredToc;
    return filteredToc.filter((entry) => bookmarkedChapterIds.includes(entry.id));
  }, [filteredToc, onlyBookmarkedChapters, bookmarkedChapterIds]);

  const handleJumpToChapter = (chapterId: string) => {
    setOpenChapters((prev) => ({ ...prev, [chapterId]: true }));
    window.requestAnimationFrame(() => {
      const container = scrollContainerRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(`#${chapterId}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleExpandAll = () => {
    const nextChapters: Record<string, boolean> = {};
    const nextSubs: Record<string, boolean> = {};
    chapters.forEach((ch) => {
      nextChapters[ch.id] = true;
      ch.subtopics.forEach((sub) => {
        nextSubs[sub.id] = true;
      });
    });
    setOpenChapters(nextChapters);
    setOpenSubtopics(nextSubs);
  };

  const handleCollapseAll = () => {
    setOpenChapters({});
    setOpenSubtopics({});
  };

  const toggleChecklistItem = (key: string, defaultChecked: boolean) => {
    setCheckedMap((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? defaultChecked),
    }));
  };

  const handleExportPdf = () => {
    if (!markdown.trim()) return;
    printScandinavianPdf({
      title: resolvedTitle,
      subtitle: documentSubtitle,
      markdown,
      fontSize: fontScale as ExportFontSize,
    });
  };

  const resolveExportFileBaseName = () =>
    fileBaseName ||
    resolvedTitle
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') ||
    'documento_j9';

  const handleExportWord = () => {
    if (!markdown.trim()) return;
    downloadScandinavianWordDoc({
      fileName: resolveExportFileBaseName(),
      title: resolvedTitle,
      subtitle: documentSubtitle,
      markdown,
      fontSize: fontScale as ExportFontSize,
    });
  };

  const handleExportOfflineHtml = () => {
    if (!markdown.trim()) return;
    downloadScandinavianOfflineHtml({
      fileName: resolveExportFileBaseName(),
      title: resolvedTitle,
      subtitle: documentSubtitle,
      markdown,
      fontSize: fontScale as ExportFontSize,
    });
  };

  if (!markdown.trim()) {
    return (
      <div className="bg-[#FCFBF8] border border-[#E7E5E4] rounded-lg p-10 text-center text-base text-[#57534E]">
        {emptyMessage}
      </div>
    );
  }

  const bodySizeClass =
    fontScale === 'extra_large'
      ? 'text-[21px] sm:text-[22px] leading-[1.82]'
      : fontScale === 'large'
        ? 'text-[18px] sm:text-[19px] leading-[1.82]'
        : 'text-[16px] leading-[1.78]';

  const tableCellClass =
    fontScale === 'extra_large'
      ? 'text-[18px] leading-[1.65]'
      : fontScale === 'large'
        ? 'text-[16px] leading-[1.62]'
        : 'text-[14.5px] leading-[1.58]';

  const h1SizeClass =
    fontScale === 'extra_large'
      ? 'text-3xl sm:text-[34px]'
      : fontScale === 'large'
        ? 'text-2xl sm:text-[30px]'
        : 'text-2xl sm:text-[26px]';

  const h2SizeClass =
    fontScale === 'extra_large'
      ? 'text-xl sm:text-[24px]'
      : fontScale === 'large'
        ? 'text-lg sm:text-[21px]'
        : 'text-lg sm:text-[19px]';

  const h3SizeClass =
    fontScale === 'extra_large'
      ? 'text-lg sm:text-[20px]'
      : fontScale === 'large'
        ? 'text-[17px] sm:text-[18px]'
        : 'text-[15.5px] sm:text-[16.5px]';

  const renderDocBlock = (block: DocBlock, keyPrefix: string) => {
    if (block.type === 'h1') {
      return (
        <h1
          key={keyPrefix}
          className={`${h1SizeClass} font-bold tracking-tight text-[#1C1917] leading-[1.24] pb-4 border-b border-[#DDD8CC] text-balance`}
        >
          {renderInlineText(block.text)}
        </h1>
      );
    }

    if (block.type === 'h3') {
      return (
        <h3
          key={keyPrefix}
          className={`${h3SizeClass} font-semibold text-[#3E482A] pt-3 leading-snug`}
        >
          {renderInlineText(block.text)}
        </h3>
      );
    }

    if (block.type === 'divider') {
      return <hr key={keyPrefix} className="border-t border-[#E7E5E4] my-6" />;
    }

    if (block.type === 'blockquote') {
      return (
        <div
          key={keyPrefix}
          className="bg-[#F4F2EC] border border-[#E2DFD7] rounded-md px-5 py-4 space-y-2"
        >
          {block.lines.map((line, lIdx) => (
            <p key={`${keyPrefix}-q-${lIdx}`} className={`${bodySizeClass} text-[#292524]`}>
              {renderInlineText(line)}
            </p>
          ))}
        </div>
      );
    }

    if (block.type === 'paragraph') {
      return (
        <p key={keyPrefix} className={`${bodySizeClass} text-[#292524]`}>
          {renderInlineText(block.text)}
        </p>
      );
    }

    if (block.type === 'ul') {
      const isChecklist = block.items.some((item) => typeof item.checked === 'boolean');
      if (isChecklist) {
        return (
          <ul key={keyPrefix} className="space-y-2.5 pl-0">
            {block.items.map((item, itemIdx) => {
              const key = `${keyPrefix}-chk-${itemIdx}`;
              const isChecked = checkedMap[key] ?? Boolean(item.checked);
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => toggleChecklistItem(key, Boolean(item.checked))}
                    aria-pressed={isChecked}
                    className={`w-full text-left min-h-[48px] px-4 py-3 rounded-md border transition-colors flex items-start gap-3.5 ${
                      isChecked
                        ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#292524]'
                        : 'bg-[#FFFFFF] border-[#E5E0D5] hover:bg-[#F6F4EE] text-[#1C1917]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1 w-5 h-5 rounded-[3px] border shrink-0 flex items-center justify-center text-xs font-bold ${
                        isChecked
                          ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#A8A29E] text-transparent'
                      }`}
                    >
                      {isChecked ? '✓' : ''}
                    </span>
                    <span
                      className={`flex-1 min-w-0 ${bodySizeClass} ${
                        isChecked ? 'line-through text-[#57534E]' : 'text-[#1C1917]'
                      }`}
                    >
                      {renderInlineText(item.text)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        );
      }

      return (
        <ul key={keyPrefix} className="space-y-3 pl-1">
          {block.items.map((item, itemIdx) => (
            <li
              key={`${keyPrefix}-ul-${itemIdx}`}
              className={`${bodySizeClass} text-[#292524] flex items-start gap-3.5`}
            >
              <span
                aria-hidden="true"
                className="mt-[0.68em] w-1.5 h-1.5 rounded-full bg-[#3E482A] shrink-0"
              />
              <span className="flex-1 min-w-0">{renderInlineText(item.text)}</span>
            </li>
          ))}
        </ul>
      );
    }

    if (block.type === 'ol') {
      return (
        <ol key={keyPrefix} className="space-y-3.5 pl-0">
          {block.items.map((item, itemIdx) => (
            <li
              key={`${keyPrefix}-ol-${itemIdx}`}
              className={`${bodySizeClass} text-[#292524] flex items-start gap-3.5`}
            >
              <span className="mt-1 min-w-[28px] h-[28px] rounded bg-[#EEF3EB] text-[#3E482A] font-mono text-sm font-semibold tabular-nums flex items-center justify-center shrink-0">
                {itemIdx + 1}
              </span>
              <span className="flex-1 min-w-0">{renderInlineText(item)}</span>
            </li>
          ))}
        </ol>
      );
    }

    if (block.type === 'table') {
      return (
        <div
          key={keyPrefix}
          className="overflow-x-auto rounded-md border border-[#E2DFD7] my-4 bg-[#FFFFFF]"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F2EC] border-b border-[#DDD8CC]">
                {block.headers.map((header, hIdx) => (
                  <th
                    key={`${keyPrefix}-th-${hIdx}`}
                    className={`px-4 py-3 font-semibold text-[#1C1917] align-top ${tableCellClass}`}
                  >
                    {renderInlineText(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8DF]">
              {block.rows.map((row, rIdx) => (
                <tr
                  key={`${keyPrefix}-tr-${rIdx}`}
                  className="hover:bg-[#FAF8F3] transition-colors"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={`${keyPrefix}-td-${rIdx}-${cIdx}`}
                      className={`px-4 py-3.5 align-top text-[#292524] ${tableCellClass}`}
                    >
                      {renderInlineText(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.type === 'code') {
      return (
        <div
          key={keyPrefix}
          className="rounded-md bg-[#F4F2EC] border border-[#E2DFD7] text-[#1C1917] overflow-hidden my-4"
        >
          <pre className="p-4 sm:p-5 overflow-x-auto font-mono text-[13.5px] leading-[1.65] text-[#1C1917]">
            {block.content}
          </pre>
        </div>
      );
    }

    return null;
  };

  const handleScrollToTop = () => {
    if (!expandedCanvas && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (viewerRootRef.current) {
      viewerRootRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      ref={viewerRootRef}
      className="relative bg-[#FCFBF8] border border-[#E5E0D5] rounded-lg overflow-hidden"
    >
      {/* Calm Scandinavian Reading Bar */}
      <div className="bg-[#F6F4EE] border-b border-[#E5E0D5] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-[#44403C] truncate">
            {documentTitle || 'Leitura do Documento'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enableExports && (
            <>
              <button
                type="button"
                onClick={handleExportOfflineHtml}
                className="min-h-[44px] px-3.5 rounded-md bg-[#3E482A] hover:bg-[#323B22] text-[#FAF6EA] text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Leitura Offline (.html)</span>
              </button>
              <button
                type="button"
                onClick={handleExportWord}
                className="min-h-[44px] px-3.5 rounded-md bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#CFCAC0] text-[#1C1917] text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Word (.doc)</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="min-h-[44px] px-3.5 rounded-md bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#CFCAC0] text-[#1C1917] text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>PDF</span>
              </button>
            </>
          )}

          {toc.length > 0 && viewMode === 'formatted' && (
            <button
              type="button"
              onClick={() => setShowTocPanel((prev) => !prev)}
              className="min-h-[44px] px-3 rounded-md bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#CFCAC0] text-[#1C1917] text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <List className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>{showTocPanel ? 'Ocultar Sumário' : 'Mostrar Sumário'}</span>
            </button>
          )}

          <VisualAccessibilityMenu
            readingScale={fontScale}
            onChangeScale={setFontScale}
            focusMode={viewMode === 'formatted' ? expandedCanvas : undefined}
            onToggleFocusMode={
              viewMode === 'formatted'
                ? () => setExpandedCanvas((prev) => !prev)
                : undefined
            }
            triggerAriaLabel="Opções de acessibilidade visual do documento"
          />

          {allowRawToggle && (
            <div className="inline-flex items-center bg-[#FFFFFF] border border-[#DDD8CC] rounded-md p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('formatted')}
                className={`min-h-[44px] px-3 rounded text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  viewMode === 'formatted'
                    ? 'bg-[#1C1917] text-[#FCFBF8]'
                    : 'text-[#292524] hover:bg-[#F4F1EA]'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>Leitura Calma</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('raw')}
                className={`min-h-[44px] px-3 rounded text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  viewMode === 'raw'
                    ? 'bg-[#1C1917] text-[#FCFBF8]'
                    : 'text-[#292524] hover:bg-[#F4F1EA]'
                }`}
              >
                <Code2 className="w-4 h-4" />
                <span>Texto Puro</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Panoramic Scandinavian Index + Instant Search + Expand/Collapse Controls */}
      {viewMode === 'formatted' && toc.length > 0 && showTocPanel && (
        <nav
          aria-label="Sumário e busca do documento"
          className="bg-[#FAF8F3] border-b border-[#E5E0D5] px-4 sm:px-6 py-3 space-y-2.5"
        >
          {/* Instant Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 flex items-center bg-[#FFFFFF] border border-[#DDD8CC] focus-within:border-[#3E482A] rounded-md px-3 min-h-[44px]">
              <Search className="w-4 h-4 text-[#3E482A] shrink-0 mr-2" />
              <input
                type="search"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Buscar termo no guia (ex: Pix, token, senha, Firestore, backup, taxa)..."
                aria-label="Buscar assunto no guia técnico"
                className="w-full bg-transparent text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none py-1.5"
              />
              {docSearch && (
                <button
                  type="button"
                  onClick={() => setDocSearch('')}
                  aria-label="Limpar busca"
                  className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#57534E] hover:text-[#1C1917]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {isSearchActive ? (
              <span className="inline-flex items-center px-3 min-h-[44px] rounded-md bg-[#EEF3EB] border border-[#3E482A]/25 text-xs font-semibold text-[#3E482A] whitespace-nowrap">
                {filteredChapters.length}{' '}
                {filteredChapters.length === 1 ? 'capítulo' : 'capítulos'} ·{' '}
                {matchingSubtopicCount}{' '}
                {matchingSubtopicCount === 1 ? 'assunto' : 'assuntos'}
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() => setOnlyBookmarkedChapters((prev) => !prev)}
                  className={`min-h-[34px] inline-flex items-center gap-1 font-semibold transition-colors ${
                    onlyBookmarkedChapters
                      ? 'text-[#B57B0E]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <Bookmark
                    className="w-3.5 h-3.5"
                    fill={onlyBookmarkedChapters || bookmarkedChapterIds.length > 0 ? 'currentColor' : 'none'}
                  />
                  <span>Salvos ({bookmarkedChapterIds.length})</span>
                </button>
                <span className="text-[#D6D3D1]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleExpandAll}
                  className="min-h-[34px] font-semibold text-[#3E482A] hover:underline underline-offset-4 transition-colors"
                >
                  Abrir todos
                </button>
                <span className="text-[#D6D3D1]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleCollapseAll}
                  className="min-h-[34px] font-semibold text-[#57534E] hover:text-[#1C1917] transition-colors"
                >
                  Recolher todos
                </button>
              </div>
            )}
          </div>

          {visibleToc.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {visibleToc.map((entry) => {
                const isChapterOpen = isSearchActive || Boolean(openChapters[entry.id]);
                const isEntryBookmarked = bookmarkedChapterIds.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleJumpToChapter(entry.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-md border text-left text-[14px] font-medium transition-colors flex items-baseline justify-between gap-2 ${
                      isChapterOpen
                        ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#1C1917]'
                        : 'bg-[#FFFFFF] hover:bg-[#F2EFE8] border-[#E7E5E4] text-[#1C1917]'
                    }`}
                  >
                    <span className="flex items-baseline gap-2.5 min-w-0">
                      {entry.chapterNumber && (
                        <span className="font-mono text-xs font-semibold text-[#3E482A] tabular-nums shrink-0">
                          {entry.chapterNumber}
                        </span>
                      )}
                      <span className="leading-snug">{entry.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      {isEntryBookmarked && (
                        <Bookmark className="w-3 h-3 text-[#B57B0E]" fill="currentColor" aria-hidden="true" />
                      )}
                      {entry.subtopicCount > 0 && (
                        <span className="text-[11px] font-mono text-[#57534E] shrink-0">
                          {entry.subtopicCount} {entry.subtopicCount === 1 ? 'assunto' : 'assuntos'}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>
      )}

      {/* Main Document Canvas */}
      {viewMode === 'raw' ? (
        <div className="p-5 sm:p-8 bg-[#1C1917]">
          <pre
            className={`whitespace-pre-wrap break-words font-mono text-[#F5F5F4] select-text max-h-[72dvh] overflow-y-auto pr-2 ${
              fontScale === 'extra_large'
                ? 'text-[17px] leading-[1.75]'
                : fontScale === 'large'
                  ? 'text-[15px] leading-[1.7]'
                  : 'text-[13.5px] leading-[1.65]'
            }`}
          >
            {markdown}
          </pre>
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            if (!expandedCanvas) {
              const nextShow = e.currentTarget.scrollTop > 520;
              if (nextShow !== showScrollTop) setShowScrollTop(nextShow);
            }
          }}
          className={`${
            expandedCanvas ? '' : 'max-h-[82dvh] overflow-y-auto'
          } px-4 sm:px-6 lg:px-8 py-4 sm:py-5 bg-[#FCFBF8]`}
        >
          <article className="max-w-6xl mx-auto space-y-3.5">
            {/* Preamble (H1 + intro quote/meta) */}
            {preamble.length > 0 && (
              <div className="space-y-3">
                {preamble.map((block, idx) => renderDocBlock(block, `pre-${idx}`))}
              </div>
            )}

            {/* Collapsible Chapters & Clickable Subtopic Lists */}
            {visibleChapters.length > 0 ? (
              <div className="space-y-3">
                {visibleChapters.map((chapter) => {
                  const isChapterOpen = isSearchActive || Boolean(openChapters[chapter.id]);
                  const hasSubtopics = chapter.subtopics.length > 0;
                  const isChapterBookmarked = bookmarkedChapterIds.includes(chapter.id);

                  return (
                    <section
                      key={chapter.id}
                      id={chapter.id}
                      className={`rounded-lg border transition-colors scroll-mt-4 overflow-hidden ${
                        isChapterOpen
                          ? 'bg-[#FFFFFF] border-[#3E482A]/35 shadow-[0_2px_10px_rgba(28,25,23,0.04)]'
                          : 'bg-[#FFFFFF] border-[#E5E0D5] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      {/* Chapter Accordion Header + Sibling Bookmark */}
                      <div className="flex items-stretch justify-between gap-1">
                        <button
                          type="button"
                          aria-expanded={isChapterOpen}
                          onClick={() =>
                            setOpenChapters((prev) => ({
                              ...prev,
                              [chapter.id]: !prev[chapter.id],
                            }))
                          }
                          className="flex-1 min-w-0 min-h-[56px] px-4 sm:px-6 py-4 text-left flex items-center justify-between gap-3"
                        >
                          <div className="flex items-baseline gap-3 min-w-0">
                            {chapter.chapterNumber && (
                              <span className="font-mono text-xs sm:text-sm font-bold tracking-widest text-[#3E482A] tabular-nums shrink-0">
                                {chapter.chapterNumber}
                              </span>
                            )}
                            <div className="min-w-0">
                              <h2
                                className={`${h2SizeClass} font-bold tracking-tight text-[#1C1917] leading-snug text-balance`}
                              >
                                {renderInlineText(chapter.title)}
                              </h2>
                              {hasSubtopics && !isChapterOpen && (
                                <p className="text-xs text-[#57534E] mt-0.5">
                                  {chapter.subtopics.length}{' '}
                                  {chapter.subtopics.length === 1
                                    ? 'assunto neste capítulo — toque para ver'
                                    : 'assuntos neste capítulo — toque para ver a lista'}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-[#57534E] shrink-0 transition-colors">
                            {isChapterOpen ? (
                              <ChevronUp className="w-5 h-5 text-[#3E482A]" />
                            ) : (
                              <ChevronDown className="w-5 h-5" />
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleChapterBookmark(chapter.id)}
                          aria-pressed={isChapterBookmarked}
                          aria-label={isChapterBookmarked ? `Remover marcador de ${chapter.title}` : `Marcar capítulo ${chapter.title}`}
                          title={isChapterBookmarked ? 'Capítulo salvo nos marcadores' : 'Marcar capítulo para consulta rápida'}
                          className={`w-11 shrink-0 flex items-center justify-center bg-transparent transition-colors ${
                            isChapterBookmarked
                              ? 'text-[#B57B0E]'
                              : 'text-[#57534E]/45 hover:text-[#3E482A]'
                          }`}
                        >
                          <Bookmark
                            className="w-4 h-4"
                            fill={isChapterBookmarked ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>

                      {/* Chapter Content */}
                      {isChapterOpen && (
                        <div className="px-4 sm:px-6 pb-5 pt-2 border-t border-[#ECE8DF] space-y-4">
                          <div className="flex justify-end">
                            <NarrationControl
                              channel="manuais"
                              narrationId={`doc:${bookmarkStorageKey}:${chapter.id}`}
                              title={chapter.title}
                              label="Ouvir capítulo"
                              text={buildChapterSpeechText(chapter)}
                            />
                          </div>
                          {/* Intro blocks of chapter */}
                          {chapter.introBlocks.length > 0 && (
                            <div className="space-y-4">
                              {chapter.introBlocks.map((block, bIdx) =>
                                renderDocBlock(block, `${chapter.id}-intro-${bIdx}`)
                              )}
                            </div>
                          )}

                          {/* Clickable Subtopics List (###) */}
                          {hasSubtopics && (
                            <div className="space-y-2.5 pt-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                                  Assuntos deste capítulo ({chapter.subtopics.length})
                                </p>
                                {!isSearchActive && (
                                  <div className="flex items-center gap-2.5 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenSubtopics((prev) => {
                                          const next = { ...prev };
                                          chapter.subtopics.forEach((s) => {
                                            next[s.id] = true;
                                          });
                                          return next;
                                        });
                                      }}
                                      className="min-h-[34px] font-semibold text-[#3E482A] hover:underline underline-offset-4"
                                    >
                                      Abrir assuntos
                                    </button>
                                    <span className="text-[#D6D3D1]" aria-hidden="true">·</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenSubtopics((prev) => {
                                          const next = { ...prev };
                                          chapter.subtopics.forEach((s) => {
                                            next[s.id] = false;
                                          });
                                          return next;
                                        });
                                      }}
                                      className="min-h-[34px] font-semibold text-[#57534E] hover:text-[#1C1917]"
                                    >
                                      Recolher assuntos
                                    </button>
                                  </div>
                                )}
                              </div>

                              {chapter.subtopics.map((sub) => {
                                const isSubOpen = isSearchActive || Boolean(openSubtopics[sub.id]);
                                return (
                                  <div
                                    key={sub.id}
                                    className={`rounded-md border transition-colors ${
                                      isSubOpen
                                        ? 'bg-[#FCFBF8] border-[#3E482A]/35'
                                        : 'bg-[#FAF8F3] border-[#E5E0D5] hover:bg-[#F4F2EC]'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      aria-expanded={isSubOpen}
                                      onClick={() =>
                                        setOpenSubtopics((prev) => ({
                                          ...prev,
                                          [sub.id]: !prev[sub.id],
                                        }))
                                      }
                                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between gap-3"
                                    >
                                      <h3
                                        className={`${h3SizeClass} font-semibold text-[#1C1917] leading-snug`}
                                      >
                                        {renderInlineText(sub.title)}
                                      </h3>
                                      <span className="text-[#57534E] shrink-0 transition-colors">
                                        {isSubOpen ? (
                                          <ChevronUp className="w-4 h-4 text-[#3E482A]" />
                                        ) : (
                                          <ChevronDown className="w-4 h-4" />
                                        )}
                                      </span>
                                    </button>
                                    {isSubOpen && (
                                      <div className="px-4 pb-4 pt-2 border-t border-[#ECE8DF] space-y-4">
                                        {sub.blocks.map((block, sbIdx) =>
                                          renderDocBlock(block, `${sub.id}-b-${sbIdx}`)
                                        )}
                                        {!isSearchActive && (
                                          <div className="pt-1 flex justify-end">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setOpenSubtopics((prev) => ({
                                                  ...prev,
                                                  [sub.id]: false,
                                                }))
                                              }
                                              aria-label={`Recolher ${sub.title}`}
                                              className="min-h-[34px] px-1 bg-transparent text-[#57534E] hover:text-[#1C1917] inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider transition-colors"
                                            >
                                              <ChevronUp className="w-3.5 h-3.5" />
                                              <span>Recolher</span>
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {!isSearchActive && (
                            <div className="pt-1.5 flex justify-end border-t border-[#ECE8DF]">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenChapters((prev) => ({
                                    ...prev,
                                    [chapter.id]: false,
                                  }))
                                }
                                aria-label={`Recolher capítulo ${chapter.title}`}
                                className="min-h-[34px] px-1 bg-transparent text-[#57534E] hover:text-[#1C1917] inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider transition-colors"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                                <span>
                                  Recolher Capítulo
                                  {chapter.chapterNumber ? ` ${chapter.chapterNumber}` : ''}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : isSearchActive ? (
              <div className="bg-[#FFFFFF] border border-[#E5E0D5] rounded-lg p-8 text-center space-y-3">
                <p className="text-base font-semibold text-[#1C1917]">
                  Nenhum assunto encontrado para &ldquo;{docSearch.trim()}&rdquo;.
                </p>
                <p className="text-sm text-[#57534E]">
                  Tente outra palavra-chave (ex: Pix, token, senha, taxa, backup ou Firestore).
                </p>
                <button
                  type="button"
                  onClick={() => setDocSearch('')}
                  className="min-h-[44px] px-4 rounded-md bg-[#3E482A] hover:bg-[#323B22] text-[#FAF6EA] text-sm font-semibold transition-colors"
                >
                  Limpar busca
                </button>
              </div>
            ) : null}
          </article>
        </div>
      )}

      {showScrollTop && viewMode === 'formatted' && (
        <button
          type="button"
          onClick={handleScrollToTop}
          aria-label="Voltar ao topo do documento"
          className={`${
            expandedCanvas ? 'fixed bottom-5 right-5 z-40' : 'absolute bottom-4 right-4 z-20'
          } min-h-[44px] px-3.5 rounded-[3px] bg-[#2D1C15] hover:bg-[#3E482A] text-[#FAF6EA] border border-[#FAF6EA]/20 shadow-[0_6px_18px_rgba(45,28,21,0.28)] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors`}
        >
          <ArrowUp className="w-4 h-4" />
          <span>Topo</span>
        </button>
      )}
    </div>
  );
};

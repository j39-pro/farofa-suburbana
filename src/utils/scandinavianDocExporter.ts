/**
 * Calm Scandinavian Minimalist Document Exporter
 * Converts structured Markdown documents (Technical Dossier, Handover Checklist,
 * SaaS Contract, Operational Manuals) into ultra-legible A4 Print/PDF and
 * Microsoft Word (.doc) documents with generous whitespace, clear typographic
 * hierarchy, and large-print support for effortless reading.
 *
 * Strictly avoids window.open() — uses an isolated hidden iframe for printing
 * and a Blob object URL for Word (.doc) downloads.
 */

export type ExportFontSize = 'standard' | 'large' | 'extra_large';

export interface ScandinavianExportOptions {
  title: string;
  subtitle?: string;
  authorLine?: string;
  versionLabel?: string;
  footerNote?: string;
  markdown: string;
  fontSize?: ExportFontSize;
}

export interface ScandinavianWordExportOptions extends ScandinavianExportOptions {
  fileName: string;
}

interface ParsedTable {
  headers: string[];
  rows: string[][];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineHtml(text: string): string {
  const escaped = escapeHtml(text);
  // Bold (**text**), inline code (`code`), and italic (*text*)
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/(^|[\s(])\*([^*]+)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>');
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  return /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(line.trim());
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

function markdownToScandinavianBodyHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      htmlParts.push(
        `<pre class="code-block">${escapeHtml(codeLines.join('\n').trimEnd())}</pre>`
      );
      continue;
    }

    // Horizontal divider
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      htmlParts.push('<hr class="section-rule" />');
      i += 1;
      continue;
    }

    // H1 (Document title)
    if (trimmed.startsWith('# ')) {
      htmlParts.push(`<h1 class="doc-h1">${formatInlineHtml(trimmed.slice(2).trim())}</h1>`);
      i += 1;
      continue;
    }

    // H2 (Chapter heading)
    if (trimmed.startsWith('## ')) {
      const rawTitle = trimmed.slice(3).trim();
      const { chapterNumber, cleanTitle } = splitChapterPrefix(rawTitle);
      const chapterHtml = chapterNumber
        ? `<span class="chapter-index">${escapeHtml(chapterNumber)}</span>`
        : '';
      htmlParts.push(
        `<div class="chapter-header">${chapterHtml}<h2 class="doc-h2">${formatInlineHtml(cleanTitle)}</h2></div>`
      );
      i += 1;
      continue;
    }

    // H3 (Subsection heading)
    if (trimmed.startsWith('### ')) {
      htmlParts.push(`<h3 class="doc-h3">${formatInlineHtml(trimmed.slice(4).trim())}</h3>`);
      i += 1;
      continue;
    }

    // Blockquote / Calm callout
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const clean = lines[i].trim().replace(/^>\s?/, '').trim();
        if (clean) quoteLines.push(clean);
        i += 1;
      }
      if (quoteLines.length > 0) {
        const inner = quoteLines
          .map((q) => `<p class="callout-p">${formatInlineHtml(q)}</p>`)
          .join('');
        htmlParts.push(`<div class="callout-box">${inner}</div>`);
      }
      continue;
    }

    // Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const table: ParsedTable = {
        headers: parseTableRow(trimmed),
        rows: [],
      };
      i += 2;
      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        !lines[i].trim().startsWith('#')
      ) {
        const rowCells = parseTableRow(lines[i]);
        if (rowCells.some((c) => c.length > 0)) {
          table.rows.push(rowCells);
        }
        i += 1;
      }

      const theadHtml = table.headers
        .map((h) => `<th>${formatInlineHtml(h)}</th>`)
        .join('');
      const tbodyHtml = table.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${formatInlineHtml(cell)}</td>`).join('')}</tr>`
        )
        .join('');

      htmlParts.push(
        `<table class="scandi-table"><thead><tr>${theadHtml}</tr></thead><tbody>${tbodyHtml}</tbody></table>`
      );
      continue;
    }

    // Unordered list or Checklist
    if (/^[-*]\s+/.test(trimmed)) {
      const itemsHtml: string[] = [];
      let isChecklist = false;
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^[-*]\s+/, '');
        const checkMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
        if (checkMatch) {
          isChecklist = true;
          const isChecked = checkMatch[1].toLowerCase() === 'x';
          const boxChar = isChecked ? '&#9745;' : '&#9744;';
          itemsHtml.push(
            `<li class="check-item"><span class="check-box">${boxChar}</span><span class="check-text">${formatInlineHtml(checkMatch[2])}</span></li>`
          );
        } else {
          itemsHtml.push(`<li>${formatInlineHtml(content)}</li>`);
        }
        i += 1;
      }
      htmlParts.push(
        `<ul class="${isChecklist ? 'scandi-checklist' : 'scandi-list'}">${itemsHtml.join('')}</ul>`
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const itemsHtml: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^\d+\.\s+/, '');
        itemsHtml.push(`<li>${formatInlineHtml(content)}</li>`);
        i += 1;
      }
      htmlParts.push(`<ol class="scandi-ol">${itemsHtml.join('')}</ol>`);
      continue;
    }

    // Paragraph (join soft-wrapped lines)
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
      htmlParts.push(`<p class="doc-p">${formatInlineHtml(paraLines.join(' '))}</p>`);
    }
  }

  return htmlParts.join('\n');
}

function buildScandinavianDocumentHtml(
  options: ScandinavianExportOptions,
  target: 'pdf' | 'word' | 'offline_html'
): string {
  const fontSize: ExportFontSize = options.fontSize || 'large';
  const basePt = fontSize === 'extra_large' ? '14pt' : fontSize === 'large' ? '12.5pt' : '11pt';
  const h1Pt = fontSize === 'extra_large' ? '23pt' : fontSize === 'large' ? '20pt' : '18pt';
  const h2Pt = fontSize === 'extra_large' ? '17pt' : fontSize === 'large' ? '15pt' : '13.5pt';
  const h3Pt = fontSize === 'extra_large' ? '14.5pt' : fontSize === 'large' ? '13pt' : '12pt';
  const tablePt = fontSize === 'extra_large' ? '12.5pt' : fontSize === 'large' ? '11pt' : '10pt';

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const authorLine = options.authorLine || 'J9 tek — Design & Soluções · Julio Miceli';
  const versionLabel = options.versionLabel || 'Versão 6.4.0-j9';
  const footerNote = options.footerNote || 'Material de leitura offline · Farofa Suburbana';
  const bodyHtml = markdownToScandinavianBodyHtml(options.markdown);

  const htmlOpen =
    target === 'word'
      ? `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="pt-BR">`
      : `<html lang="pt-BR">`;

  const wordXmlHead =
    target === 'word'
      ? `<!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->`
      : '';

  const offlineViewportMeta =
    target === 'offline_html'
      ? '<meta name="viewport" content="width=device-width, initial-scale=1" />'
      : '';

  const offlineReaderCss =
    target === 'offline_html'
      ? `
    body {
      background-color: #F4F1EA;
      padding: 16px 12px 48px 12px;
    }
    .offline-toolbar {
      max-width: 780px;
      margin: 0 auto 14px auto;
      padding: 10px 14px;
      background-color: #FFFFFF;
      border: 1px solid #DFD9CE;
      border-radius: 10px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
      color: #57534E;
    }
    .offline-print-btn {
      appearance: none;
      border: 0;
      border-radius: 6px;
      background-color: #3E482A;
      color: #FAF6EA;
      font-weight: 600;
      font-size: 13px;
      padding: 9px 14px;
      cursor: pointer;
    }
    .offline-print-btn:hover {
      background-color: #2F3820;
    }
    .doc-shell {
      max-width: 780px;
      background-color: #FFFFFF;
      border: 1px solid #E5DFD3;
      border-radius: 12px;
      padding: 28px 22px;
      box-shadow: 0 8px 28px rgba(45, 28, 21, 0.06);
    }
    @media (min-width: 640px) {
      .doc-shell {
        padding: 40px 44px;
      }
    }
    @media print {
      body {
        background-color: #FFFFFF;
        padding: 0;
      }
      .offline-toolbar {
        display: none !important;
      }
      .doc-shell {
        max-width: 100%;
        border: none;
        border-radius: 0;
        box-shadow: none;
        padding: 0;
      }
    }`
      : '';

  return `<!DOCTYPE html>
${htmlOpen}
<head>
  <meta charset="utf-8" />
  ${offlineViewportMeta}
  <title>${escapeHtml(options.title)}</title>
  ${wordXmlHead}
  <style>
    @page {
      size: A4 portrait;
      margin: 22mm 20mm 22mm 20mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: ${target === 'pdf' ? '0' : '16pt'};
      background-color: #FFFFFF;
      color: #1C1917;
      font-family: "Plus Jakarta Sans", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
      font-size: ${basePt};
      line-height: 1.72;
      -webkit-font-smoothing: antialiased;
    }
    .doc-shell {
      max-width: 680px;
      margin: 0 auto;
    }
    ${offlineReaderCss}
    .doc-cover {
      padding-bottom: 18pt;
      margin-bottom: 22pt;
      border-bottom: 1px solid #D6D3CD;
    }
    .doc-kicker {
      font-size: 9.5pt;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #57534E;
      margin: 0 0 8pt 0;
    }
    .doc-cover-title {
      font-size: ${h1Pt};
      font-weight: 700;
      line-height: 1.24;
      color: #1C1917;
      margin: 0 0 8pt 0;
    }
    .doc-cover-subtitle {
      font-size: ${basePt};
      color: #44403C;
      margin: 0 0 12pt 0;
      line-height: 1.55;
    }
    .doc-meta {
      font-size: 9.5pt;
      color: #57534E;
      margin: 0;
    }
    .doc-h1 {
      font-size: ${h1Pt};
      font-weight: 700;
      color: #1C1917;
      line-height: 1.28;
      margin: 26pt 0 12pt 0;
      padding-bottom: 8pt;
      border-bottom: 1px solid #E7E5E4;
      page-break-after: avoid;
    }
    .chapter-header {
      margin: 28pt 0 12pt 0;
      padding-top: 14pt;
      border-top: 1px solid #E7E5E4;
      page-break-after: avoid;
    }
    .chapter-index {
      display: block;
      font-size: 9.5pt;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #3E482A;
      margin-bottom: 3pt;
    }
    .doc-h2 {
      font-size: ${h2Pt};
      font-weight: 700;
      color: #1C1917;
      line-height: 1.3;
      margin: 0;
      page-break-after: avoid;
    }
    .doc-h3 {
      font-size: ${h3Pt};
      font-weight: 600;
      color: #3E482A;
      line-height: 1.35;
      margin: 18pt 0 8pt 0;
      page-break-after: avoid;
    }
    .doc-p {
      margin: 0 0 11pt 0;
      color: #292524;
    }
    .callout-box {
      background-color: #F6F5F1;
      border: 1px solid #E2DFD7;
      border-radius: 4px;
      padding: 12pt 14pt;
      margin: 14pt 0 16pt 0;
      page-break-inside: avoid;
    }
    .callout-p {
      margin: 0 0 6pt 0;
      color: #292524;
    }
    .callout-p:last-child {
      margin-bottom: 0;
    }
    .scandi-list, .scandi-ol {
      margin: 8pt 0 14pt 0;
      padding-left: 18pt;
    }
    .scandi-list li, .scandi-ol li {
      margin-bottom: 7pt;
      color: #292524;
    }
    .scandi-checklist {
      list-style: none;
      padding-left: 0;
      margin: 10pt 0 16pt 0;
    }
    .check-item {
      margin-bottom: 9pt;
      padding: 6pt 10pt;
      background-color: #FAF9F6;
      border: 1px solid #E7E5E4;
      border-radius: 3px;
      page-break-inside: avoid;
    }
    .check-box {
      font-size: 14pt;
      color: #3E482A;
      margin-right: 8pt;
      vertical-align: middle;
    }
    .check-text {
      color: #1C1917;
      vertical-align: middle;
    }
    .scandi-table {
      width: 100%;
      border-collapse: collapse;
      margin: 14pt 0 18pt 0;
      font-size: ${tablePt};
      line-height: 1.5;
    }
    .scandi-table thead th {
      text-align: left;
      background-color: #F4F2EC;
      color: #1C1917;
      font-weight: 700;
      padding: 8pt 10pt;
      border-top: 1px solid #CFCBC2;
      border-bottom: 1px solid #CFCBC2;
    }
    .scandi-table tbody td {
      padding: 8pt 10pt;
      border-bottom: 1px solid #E7E5E4;
      color: #292524;
      vertical-align: top;
    }
    .scandi-table tr {
      page-break-inside: avoid;
    }
    .inline-code {
      font-family: "Consolas", "Courier New", monospace;
      font-size: 0.9em;
      background-color: #F4F2EC;
      color: #1C1917;
      padding: 1pt 4pt;
      border-radius: 2px;
    }
    .code-block {
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9.5pt;
      line-height: 1.55;
      background-color: #F6F5F1;
      color: #1C1917;
      border: 1px solid #E2DFD7;
      padding: 10pt 12pt;
      margin: 12pt 0 16pt 0;
      white-space: pre-wrap;
      word-break: break-word;
      page-break-inside: avoid;
    }
    .section-rule {
      border: none;
      border-top: 1px solid #E2DFD7;
      margin: 22pt 0;
    }
    .doc-footer {
      margin-top: 28pt;
      padding-top: 12pt;
      border-top: 1px solid #D6D3CD;
      font-size: 9pt;
      color: #57534E;
      text-align: center;
    }
    strong {
      color: #1C1917;
      font-weight: 700;
    }
  </style>
</head>
<body>
  ${
    target === 'offline_html'
      ? `<div class="offline-toolbar">
    <span><strong>Leitura Offline</strong> &middot; Abra quando quiser no celular ou PC, sem manter o app aberto.</span>
    <button type="button" class="offline-print-btn" onclick="window.print()">Imprimir / Salvar PDF</button>
  </div>`
      : ''
  }
  <div class="doc-shell">
    <header class="doc-cover">
      <p class="doc-kicker">${escapeHtml(authorLine)} &middot; ${escapeHtml(versionLabel)}</p>
      <h1 class="doc-cover-title">${escapeHtml(options.title)}</h1>
      ${
        options.subtitle
          ? `<p class="doc-cover-subtitle">${escapeHtml(options.subtitle)}</p>`
          : ''
      }
      <p class="doc-meta">Farofa Suburbana &middot; Emitido em ${escapeHtml(generatedDate)}</p>
    </header>

    <main>
      ${bodyHtml}
    </main>

    <footer class="doc-footer">
      ${escapeHtml(authorLine)} &middot; ${escapeHtml(footerNote)} &middot; ${escapeHtml(generatedDate)}
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Opens the browser's native Print / Save as PDF dialog using an isolated hidden iframe
 * (never uses window.open). Formatted in Calm Scandinavian Minimalist A4 typography.
 */
export function printScandinavianPdf(options: ScandinavianExportOptions): void {
  if (typeof document === 'undefined') return;

  const html = buildScandinavianDocumentHtml(options, 'pdf');
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';

  document.body.appendChild(iframe);

  const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!frameDoc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 600);
  };

  iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });

  // Give layout engine a brief tick to settle typography before calling print()
  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      cleanup();
    }
  }, 220);

  // Safety cleanup fallback in case afterprint does not fire
  window.setTimeout(cleanup, 60_000);
}

/**
 * Downloads a clean, editable Microsoft Word (.doc) document styled in Calm Scandinavian
 * Minimalism. Opens cleanly in Microsoft Word, Google Docs, and LibreOffice Writer.
 */
export function downloadScandinavianWordDoc(options: ScandinavianWordExportOptions): void {
  if (typeof document === 'undefined') return;

  const safeBaseName = options.fileName.replace(/\.(doc|docx|md|pdf|html)$/i, '');
  const html = buildScandinavianDocumentHtml(options, 'word');
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBaseName}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Downloads a standalone, calm Scandinavian HTML reader file (.html) that opens
 * offline in any smartphone or PC browser without keeping the app open.
 */
export function downloadScandinavianOfflineHtml(options: ScandinavianWordExportOptions): void {
  if (typeof document === 'undefined') return;

  const safeBaseName = options.fileName.replace(/\.(doc|docx|md|pdf|html)$/i, '');
  const html = buildScandinavianDocumentHtml(options, 'offline_html');
  const blob = new Blob([html], {
    type: 'text/html;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBaseName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

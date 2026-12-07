export type PortableListSource = 'insumos' | 'notas' | 'caixa' | 'fotos' | 'texto';

export interface PortablePhotoExportItem {
  title: string;
  subtitle?: string;
  metaRight?: string;
  imageSrc: string;
  fileName?: string;
}

export interface PortableDocSection {
  heading: string;
  subHeading?: string;
  lines: string[];
}

export interface SavedPortableList {
  id: string;
  title: string;
  source: PortableListSource;
  createdAtLabel: string;
  plainText: string;
  whatsAppText: string;
  itemIds?: string[];
  csvHeaders?: string[];
  csvRows?: string[][];
}

export const SAVED_PORTABLE_LISTS_KEY = 'fs_saved_portable_lists_v1';
export const QUICK_NOTES_STORAGE_KEY = 'fs_cashier_notepad_v1';
export const QUICK_NOTES_UPDATED_EVENT = 'fs-quick-notes-updated';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugifyFilename(title: string, fallback = 'lista'): string {
  const cleaned = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadTxtFile(title: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, `${slugifyFilename(title)}.txt`);
}

export function downloadCsvFile(
  title: string,
  headers: string[],
  rows: string[][]
): void {
  const escapeCell = (cell: string) => {
    const str = String(cell ?? '');
    if (/[;"\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCell).join(';'),
    ...rows.map((row) => row.map(escapeCell).join(';')),
  ];
  // UTF-8 BOM ensures Excel (Windows/Mac) & Google Sheets preserve Portuguese accents
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  triggerBlobDownload(blob, `${slugifyFilename(title)}.csv`);
}

export function downloadDocFile(options: {
  title: string;
  subtitle?: string;
  plainText: string;
  tableHeaders?: string[];
  tableRows?: string[][];
}): void {
  const { title, subtitle, plainText, tableHeaders, tableRows } = options;
  const dateLabel = new Date().toLocaleString('pt-BR');

  const bodyHtml =
    tableHeaders && tableRows && tableRows.length > 0
      ? `<table>
          <thead>
            <tr>${tableHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${tableRows
              .map(
                (row) =>
                  `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<div class="content">${plainText
          .split('\n')
          .map((line) =>
            line.trim()
              ? `<p>${escapeHtml(line)}</p>`
              : `<p class="spacer">&nbsp;</p>`
          )
          .join('')}</div>`;

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns:v="urn:schemas-microsoft-com:vml"
      lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; color: #2D1C15; font-size: 11pt; line-height: 1.45; margin: 24pt; }
    h1 { font-size: 16pt; margin: 0 0 4pt 0; color: #2D1C15; }
    .meta { font-size: 9.5pt; color: #6B4D3E; margin: 0 0 14pt 0; border-bottom: 1pt solid #D9CFC2; padding-bottom: 8pt; }
    table { width: 100%; border-collapse: collapse; margin-top: 8pt; font-size: 10pt; }
    th { background: #FAF6EA; color: #2D1C15; font-weight: bold; text-align: left; padding: 6pt; border: 1pt solid #D9CFC2; }
    td { padding: 5pt 6pt; border: 1pt solid #E5DDD2; vertical-align: top; }
    p { margin: 0 0 4pt 0; }
    .spacer { margin: 0 0 6pt 0; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p class="meta">${escapeHtml(subtitle ? `${subtitle} · ` : '')}Gerado em ${escapeHtml(dateLabel)}</p>
  ${bodyHtml}
</body>
</html>`;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/msword;charset=utf-8',
  });
  triggerBlobDownload(blob, `${slugifyFilename(title)}.doc`);
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.replace(/\r/g, '');
  if (!clean.trim()) return [''];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        // Hard-wrap very long tokens
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a crisp, Scandinavian-styled PNG image card (for receipts, lists, notes,
 * or a 2-column visual photo catalog) 100% locally via Canvas (R$ 0 cost).
 */
export async function downloadPortableCardPng(options: {
  title: string;
  subtitle?: string;
  plainText: string;
  photoItems?: PortablePhotoExportItem[];
}): Promise<boolean> {
  const { title, subtitle, plainText, photoItems } = options;
  const width = 1080;
  const padX = 56;
  const cardX = padX;
  const cardW = width - padX * 2;
  const innerPad = 44;
  const contentW = cardW - innerPad * 2;
  const dateLabel = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const hasPhotos = Boolean(photoItems && photoItems.length > 0);
  const visiblePhotos = hasPhotos ? photoItems!.slice(0, 12) : [];

  // Pre-measure text lines if text card
  type StyledLine = {
    text: string;
    kind: 'spacer' | 'heading' | 'sub' | 'body';
  };
  const styledLines: StyledLine[] = [];

  if (!hasPhotos) {
    const rawLines = plainText.replace(/\r/g, '').split('\n');
    for (const raw of rawLines) {
      const trimmed = raw.trim();
      if (!trimmed) {
        styledLines.push({ text: '', kind: 'spacer' });
        continue;
      }
      const isHeading =
        (trimmed.startsWith('*') && trimmed.endsWith('*') && trimmed.length > 2) ||
        /^[-=]{3,}$/.test(trimmed) ||
        (trimmed === trimmed.toUpperCase() && trimmed.length <= 44 && /[A-ZÀ-Ú]/.test(trimmed));
      const cleanLine = trimmed.replace(/^\*(.+)\*$/, '$1').replace(/^_(.+)_$/, '$1');
      const isSub = trimmed.startsWith('_') && trimmed.endsWith('_') && trimmed.length > 2;

      ctx.font = isHeading
        ? '700 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        : isSub
          ? '600 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
          : '500 25px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

      const wrapped = wrapCanvasText(ctx, cleanLine, contentW);
      for (const wLine of wrapped) {
        styledLines.push({
          text: wLine,
          kind: isHeading ? 'heading' : isSub ? 'sub' : 'body',
        });
      }
    }
  }

  // Compute total height
  const headerH = subtitle ? 168 : 138;
  const footerH = 74;
  let bodyH = 40;

  // Photo grid metrics
  const cols = 2;
  const gridGap = 24;
  const tileW = (contentW - gridGap) / cols;
  const tileImgH = 260;
  const tileTextH = 88;
  const tileH = tileImgH + tileTextH;

  if (hasPhotos) {
    const rows = Math.ceil(visiblePhotos.length / cols);
    bodyH = innerPad + rows * tileH + Math.max(0, rows - 1) * gridGap + innerPad;
  } else {
    bodyH = innerPad;
    for (const line of styledLines) {
      if (line.kind === 'spacer') bodyH += 16;
      else if (line.kind === 'heading') bodyH += 42;
      else if (line.kind === 'sub') bodyH += 36;
      else bodyH += 36;
    }
    bodyH += innerPad;
  }

  const totalH = Math.min(8400, Math.max(520, padX + headerH + bodyH + footerH + padX));
  canvas.width = width;
  canvas.height = totalH;

  // Background
  ctx.fillStyle = '#FAF6EA';
  ctx.fillRect(0, 0, width, totalH);

  // Main Card Container
  const cardH = totalH - padX * 2;
  ctx.save();
  drawRoundedRect(ctx, cardX, padX, cardW, cardH, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(45, 28, 21, 0.14)';
  ctx.stroke();
  ctx.clip();

  // Header Banner (Espresso + Gold accent bar)
  ctx.fillStyle = '#2D1C15';
  ctx.fillRect(cardX, padX, cardW, headerH);
  ctx.fillStyle = '#F0B41E';
  ctx.fillRect(cardX, padX + headerH - 6, cardW, 6);

  // Header Title
  ctx.fillStyle = '#FAF6EA';
  ctx.font = '800 34px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const titleLines = wrapCanvasText(ctx, title || 'Registro', contentW).slice(0, 2);
  let titleY = padX + 60;
  for (const tLine of titleLines) {
    ctx.fillText(tLine, cardX + innerPad, titleY);
    titleY += 42;
  }

  if (subtitle) {
    ctx.fillStyle = '#F0B41E';
    ctx.font = '600 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(subtitle.slice(0, 88), cardX + innerPad, padX + headerH - 28);
  }

  // Body
  if (hasPhotos) {
    const loadedImgs = await Promise.all(
      visiblePhotos.map((item) => loadCanvasImage(item.imageSrc))
    );
    const startY = padX + headerH + innerPad;

    visiblePhotos.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const tx = cardX + innerPad + col * (tileW + gridGap);
      const ty = startY + row * (tileH + gridGap);

      ctx.save();
      drawRoundedRect(ctx, tx, ty, tileW, tileH, 16);
      ctx.fillStyle = '#FAF6EA';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(45, 28, 21, 0.14)';
      ctx.stroke();
      ctx.clip();

      const img = loadedImgs[idx];
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        // Cover crop inside tileImgH
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const boxRatio = tileW / tileImgH;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (imgRatio > boxRatio) {
          sw = img.naturalHeight * boxRatio;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / boxRatio;
          sy = (img.naturalHeight - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, tx, ty, tileW, tileImgH);
      } else {
        ctx.fillStyle = '#EFE7DA';
        ctx.fillRect(tx, ty, tileW, tileImgH);
      }

      // Tile footer
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(tx, ty + tileImgH, tileW, tileTextH);

      ctx.fillStyle = '#2D1C15';
      ctx.font = '700 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const itemTitle = wrapCanvasText(ctx, item.title, tileW - 28)[0] || item.title;
      ctx.fillText(itemTitle, tx + 14, ty + tileImgH + 34);

      ctx.fillStyle = '#3E482A';
      ctx.font = '700 20px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const metaLine = [item.subtitle, item.metaRight].filter(Boolean).join(' · ');
      const metaText = wrapCanvasText(ctx, metaLine, tileW - 28)[0] || '';
      ctx.fillText(metaText, tx + 14, ty + tileImgH + 66);

      ctx.restore();
    });
  } else {
    let cursorY = padX + headerH + innerPad + 24;
    const maxCursorY = totalH - padX - footerH - 16;

    for (const line of styledLines) {
      if (cursorY > maxCursorY) break;
      if (line.kind === 'spacer') {
        cursorY += 16;
        continue;
      }
      if (line.kind === 'heading') {
        ctx.fillStyle = '#3E482A';
        ctx.font = '700 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(line.text, cardX + innerPad, cursorY);
        cursorY += 42;
      } else if (line.kind === 'sub') {
        ctx.fillStyle = '#6B4D3E';
        ctx.font = '600 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(line.text, cardX + innerPad, cursorY);
        cursorY += 36;
      } else {
        ctx.fillStyle = '#2D1C15';
        ctx.font = '500 25px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(line.text, cardX + innerPad, cursorY);
        cursorY += 36;
      }
    }
  }

  // Footer strip
  const footerY = totalH - padX - footerH;
  ctx.fillStyle = '#FAF6EA';
  ctx.fillRect(cardX, footerY, cardW, footerH);
  ctx.strokeStyle = 'rgba(45, 28, 21, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX, footerY);
  ctx.lineTo(cardX + cardW, footerY);
  ctx.stroke();

  ctx.fillStyle = '#6B4D3E';
  ctx.font = '600 20px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`Gerado em ${dateLabel}`, cardX + innerPad, footerY + 45);

  if (hasPhotos && photoItems!.length > 12) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#3E482A';
    ctx.fillText(
      `+${photoItems!.length - 12} fotos na seleção`,
      cardX + cardW - innerPad,
      footerY + 45
    );
    ctx.textAlign = 'left';
  }

  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), 'image/png', 0.94)
  );
  if (!blob) return false;

  const filename = `${slugifyFilename(title, 'imagem')}.png`;

  // Try native mobile file share if available (falls back smoothly to instant download)
  try {
    const file = new File([blob], filename, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };
    if (
      typeof nav.share === 'function' &&
      typeof nav.canShare === 'function' &&
      nav.canShare({ files: [file] })
    ) {
      await nav.share({
        title: title || 'Registro',
        files: [file],
      });
      return true;
    }
  } catch {
    // User cancelled share sheet or platform disallowed; fall back to direct PNG download
  }

  triggerBlobDownload(blob, filename);
  return true;
}

/**
 * Downloads multiple selected photo assets cleanly with slight spacing so browsers
 * don't throttle sequential downloads.
 */
export async function downloadPhotoFilesBatch(
  photos: PortablePhotoExportItem[]
): Promise<number> {
  let count = 0;
  for (const photo of photos) {
    const link = document.createElement('a');
    link.href = photo.imageSrc;
    link.download = photo.fileName || `${slugifyFilename(photo.title, 'foto')}.jpg`;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    count += 1;
    await new Promise((resolve) => window.setTimeout(resolve, 260));
  }
  return count;
}

/**
 * Splits long text cleanly by line boundaries so every part fits comfortably
 * inside WhatsApp's URL length limit without cutting words or items in half.
 */
export function splitWhatsAppParts(text: string, maxChars = 1550): string[] {
  const normalized = text.trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const lines = normalized.split('\n');
  const rawParts: string[] = [];
  let current = '';

  for (const line of lines) {
    if (line.length > maxChars) {
      if (current.trim()) {
        rawParts.push(current.trim());
        current = '';
      }
      for (let i = 0; i < line.length; i += maxChars) {
        rawParts.push(line.slice(i, i + maxChars));
      }
      continue;
    }

    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length > maxChars && current.trim()) {
      rawParts.push(current.trim());
      current = line;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    rawParts.push(current.trim());
  }

  if (rawParts.length <= 1) return rawParts;
  return rawParts.map(
    (part, idx) => `*(Parte ${idx + 1}/${rawParts.length})*\n${part}`
  );
}

export function openWhatsAppMessage(text: string): void {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedPortableLists(): SavedPortableList[] {
  try {
    const raw = localStorage.getItem(SAVED_PORTABLE_LISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePortableList(
  entry: Omit<SavedPortableList, 'id' | 'createdAtLabel'>
): SavedPortableList {
  const existing = loadSavedPortableLists();
  const created: SavedPortableList = {
    ...entry,
    id: `plist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAtLabel: new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
  try {
    localStorage.setItem(
      SAVED_PORTABLE_LISTS_KEY,
      JSON.stringify([created, ...existing].slice(0, 40))
    );
  } catch {
    // ignore storage quota errors
  }
  return created;
}

export function deleteSavedPortableList(id: string): SavedPortableList[] {
  const next = loadSavedPortableLists().filter((item) => item.id !== id);
  try {
    localStorage.setItem(SAVED_PORTABLE_LISTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function appendToQuickNotes(
  items: { category: 'caixa' | 'compras' | 'cliente' | 'ideia'; text: string }[]
): number {
  const valid = items.filter((item) => item.text.trim().length > 0);
  if (valid.length === 0) return 0;

  let current: Array<{
    id: string;
    category: 'caixa' | 'compras' | 'cliente' | 'ideia';
    text: string;
    done: boolean;
    updatedAtLabel: string;
  }> = [];

  try {
    const raw = localStorage.getItem(QUICK_NOTES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) current = parsed;
    }
  } catch {
    current = [];
  }

  const nowLabel = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const additions = valid.map((item, idx) => ({
    id: `note_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    category: item.category,
    text: item.text.trim(),
    done: false,
    updatedAtLabel: nowLabel,
  }));

  try {
    localStorage.setItem(
      QUICK_NOTES_STORAGE_KEY,
      JSON.stringify([...additions, ...current].slice(0, 150))
    );
    window.dispatchEvent(new CustomEvent(QUICK_NOTES_UPDATED_EVENT));
  } catch {
    return 0;
  }

  return additions.length;
}

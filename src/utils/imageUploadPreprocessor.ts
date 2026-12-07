import { MobileAspectRatioKey, getMobileAspectPreset } from './imageCropUtils';
import {
  buildOptimizedImageCacheKey,
  computeBlobHash,
  getCachedOptimizedImage,
  putCachedOptimizedImage,
} from './optimizedImageCacheDb';

export const MANAGER_UPLOAD_MAX_WIDTH_PX = 1200;
const MAX_INPUT_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FIRESTORE_DATA_URL_CHARS = 400_000;

export interface AspectRatioValidationResult {
  isValid: boolean;
  severity: 'ok' | 'warning';
  actualRatio: number;
  actualRatioLabel: string;
  expectedLabel: string;
  message: string;
  suggestCropper: boolean;
}

export interface PreprocessedUploadResult {
  dataUrl: string;
  originalWidth: number;
  originalHeight: number;
  processedWidth: number;
  processedHeight: number;
  originalBytes: number;
  processedBytes: number;
  savingsPercent: number;
  wasResized: boolean;
  mimeType: string;
  aspectValidation: AspectRatioValidationResult;
  /** SHA-256 hash of the original file bytes used as IndexedDB cache key */
  sourceHash?: string;
  /** True when retrieved directly from local IndexedDB cache without Canvas reprocessing */
  fromCache?: boolean;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo de imagem.'));
      }
    };
    reader.onerror = () =>
      reject(new Error('Falha ao carregar o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('O arquivo selecionado não é uma imagem válida.'));
    img.src = src;
  });
}

function formatRatioLabel(width: number, height: number): string {
  if (!width || !height) return '—';
  const ratio = width / height;
  const known: { label: string; value: number }[] = [
    { label: '9:16', value: 9 / 16 },
    { label: '3:4', value: 3 / 4 },
    { label: '1:1', value: 1 },
    { label: '4:3', value: 4 / 3 },
    { label: '16:9', value: 16 / 9 },
  ];
  for (const k of known) {
    if (Math.abs(ratio - k.value) <= 0.08) {
      return k.label;
    }
  }
  return `${ratio.toFixed(2)}:1`;
}

/**
 * Validates whether an uploaded image meets minimum resolution and expected
 * aspect ratio bounds for mobile storefront cards before saving to Firestore.
 */
export function validateMobileAspectRatio(
  width: number,
  height: number,
  expectedKey: MobileAspectRatioKey = '4:3'
): AspectRatioValidationResult {
  const preset = getMobileAspectPreset(expectedKey);
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const actualRatio = safeW / safeH;
  const actualRatioLabel = formatRatioLabel(safeW, safeH);
  const deviation = Math.abs(actualRatio - preset.aspect) / preset.aspect;

  const tooSmall = safeW < 320 || safeH < 240;
  const tooTallForCard = expectedKey === '4:3' && actualRatio < 0.85;
  const tooWideForCard = expectedKey === '4:3' && actualRatio > 1.85;
  const outsideExpectedRatio = deviation > 0.22;

  if (tooSmall) {
    return {
      isValid: false,
      severity: 'warning',
      actualRatio,
      actualRatioLabel,
      expectedLabel: preset.shortLabel,
      message: `Resolução baixa (${safeW}×${safeH}px). Recomenda-se foto maior ou ajuste no recortador (${preset.shortLabel}).`,
      suggestCropper: true,
    };
  }

  if (tooTallForCard || tooWideForCard || outsideExpectedRatio) {
    const orientationHint =
      actualRatio < preset.aspect
        ? 'muito vertical para o card do cardápio'
        : 'muito larga para o card mobile';
    return {
      isValid: false,
      severity: 'warning',
      actualRatio,
      actualRatioLabel,
      expectedLabel: preset.shortLabel,
      message: `Proporção ${actualRatioLabel} (${safeW}×${safeH}px) ${orientationHint} (ideal ${preset.shortLabel}). Use o Recortador antes de salvar.`,
      suggestCropper: true,
    };
  }

  return {
    isValid: true,
    severity: 'ok',
    actualRatio,
    actualRatioLabel,
    expectedLabel: preset.shortLabel,
    message: `Proporção ${actualRatioLabel} compatível com o cardápio mobile (${preset.shortLabel}).`,
    suggestCropper: false,
  };
}

function yieldMainThread(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout: 60 });
    } else {
      globalThis.setTimeout(resolve, 0);
    }
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Falha ao converter imagem otimizada.'));
    };
    reader.onerror = () => reject(new Error('Falha na leitura do blob WebP.'));
    reader.readAsDataURL(blob);
  });
}

async function encodeSurfaceToDataUrl(
  source: CanvasImageSource,
  width: number,
  height: number,
  quality: number
): Promise<{ dataUrl: string; mimeType: string }> {
  await yieldMainThread();

  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      const offscreen = new OffscreenCanvas(width, height);
      const offCtx = offscreen.getContext('2d');
      if (offCtx) {
        offCtx.imageSmoothingEnabled = true;
        offCtx.imageSmoothingQuality = 'high';
        offCtx.fillStyle = '#FFFFFF';
        offCtx.fillRect(0, 0, width, height);
        offCtx.drawImage(source, 0, 0, width, height);
        let blob: Blob;
        try {
          blob = await offscreen.convertToBlob({ type: 'image/webp', quality });
        } catch {
          blob = await offscreen.convertToBlob({ type: 'image/jpeg', quality });
        }
        const dataUrl = await blobToDataUrl(blob);
        const mimeType = dataUrl.startsWith('data:image/webp')
          ? 'image/webp'
          : 'image/jpeg';
        return { dataUrl, mimeType };
      }
    } catch {
      // Fall through cleanly to HTMLCanvasElement
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte à API Canvas 2D para pré-processamento.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);

  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  const mimeType = dataUrl.startsWith('data:image/webp')
    ? 'image/webp'
    : 'image/jpeg';
  return { dataUrl, mimeType };
}

/**
 * Canvas-based image preprocessor executed automatically on manager upload:
 * - Checks IndexedDB local cache first using SHA-256 hash of the original file
 * - Decodes via createImageBitmap when available (keeps main thread responsive on low-end mobile)
 * - Caps width at 1200px (without upscaling smaller photos) preserving aspect ratio
 * - Encodes WebP via OffscreenCanvas (JPEG/Canvas fallback) respecting Firestore payload limits
 * - Saves optimized output into IndexedDB cache to avoid redundant work when navigating
 * - Validates mobile aspect ratio and reports optimization savings
 */
export async function preprocessManagerUploadImage(
  file: File,
  options?: {
    maxWidthPx?: number;
    expectedAspect?: MobileAspectRatioKey;
    quality?: number;
    bypassCache?: boolean;
  }
): Promise<PreprocessedUploadResult> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error('A imagem excede o limite máximo de 20 MB.');
  }

  const maxWidthPx = Math.max(320, options?.maxWidthPx ?? MANAGER_UPLOAD_MAX_WIDTH_PX);
  const expectedAspect = options?.expectedAspect ?? '4:3';
  const initialQuality = options?.quality ?? 0.86;
  const variantSignature = `auto_webp|w=${maxWidthPx}|q=${Math.round(initialQuality * 100)}`;

  // 1. Local IndexedDB Cache lookup by original image SHA-256 hash
  let sourceHash: string | undefined;
  try {
    sourceHash = await computeBlobHash(file);
    if (!options?.bypassCache) {
      const cacheKey = buildOptimizedImageCacheKey(sourceHash, variantSignature);
      const cached = await getCachedOptimizedImage(cacheKey);
      if (cached) {
        return {
          dataUrl: cached.dataUrl,
          originalWidth: cached.originalWidth,
          originalHeight: cached.originalHeight,
          processedWidth: cached.width,
          processedHeight: cached.height,
          originalBytes: cached.originalBytes || file.size,
          processedBytes: cached.processedBytes,
          savingsPercent: cached.savingsPercent,
          wasResized: cached.wasResized,
          mimeType: cached.mimeType,
          aspectValidation: validateMobileAspectRatio(
            cached.width,
            cached.height,
            expectedAspect
          ),
          sourceHash,
          fromCache: true,
        };
      }
    }
  } catch {
    // Never fail upload if IndexedDB is unavailable in private browsing
  }

  let bitmap: ImageBitmap | null = null;
  let imgEl: HTMLImageElement | null = null;
  let originalWidth = 0;
  let originalHeight = 0;

  if (typeof createImageBitmap === 'function') {
    try {
      bitmap = await createImageBitmap(file);
      originalWidth = bitmap.width;
      originalHeight = bitmap.height;
    } catch {
      bitmap = null;
    }
  }

  if (!bitmap) {
    const rawDataUrl = await readFileAsDataUrl(file);
    imgEl = await loadImageElement(rawDataUrl);
    originalWidth = imgEl.naturalWidth || imgEl.width;
    originalHeight = imgEl.naturalHeight || imgEl.height;
  }

  if (!originalWidth || !originalHeight) {
    bitmap?.close();
    throw new Error('Dimensões inválidas na imagem enviada.');
  }

  const drawSource: CanvasImageSource = bitmap || (imgEl as HTMLImageElement);
  const wasResized = originalWidth > maxWidthPx;
  const scale = wasResized ? maxWidthPx / originalWidth : 1;
  let processedWidth = Math.max(1, Math.round(originalWidth * scale));
  let processedHeight = Math.max(1, Math.round(originalHeight * scale));

  let encoded = await encodeSurfaceToDataUrl(
    drawSource,
    processedWidth,
    processedHeight,
    initialQuality
  );
  let dataUrl = encoded.dataUrl;
  let mimeType = encoded.mimeType;

  let currentQuality = initialQuality - 0.08;
  while (
    dataUrl.length > MAX_FIRESTORE_DATA_URL_CHARS &&
    currentQuality >= 0.45
  ) {
    encoded = await encodeSurfaceToDataUrl(
      drawSource,
      processedWidth,
      processedHeight,
      currentQuality
    );
    dataUrl = encoded.dataUrl;
    mimeType = encoded.mimeType;
    currentQuality -= 0.08;
  }

  // Final defensive downscale if an extremely dense photo still exceeds Firestore limit
  if (dataUrl.length > MAX_FIRESTORE_DATA_URL_CHARS) {
    const fallbackScale = 900 / Math.max(processedWidth, processedHeight);
    if (fallbackScale < 1) {
      const fbW = Math.max(1, Math.round(processedWidth * fallbackScale));
      const fbH = Math.max(1, Math.round(processedHeight * fallbackScale));
      encoded = await encodeSurfaceToDataUrl(drawSource, fbW, fbH, 0.72);
      dataUrl = encoded.dataUrl;
      mimeType = encoded.mimeType;
      processedWidth = fbW;
      processedHeight = fbH;
    }
  }

  bitmap?.close();

  const originalBytes = file.size;
  const processedBytes = Math.max(1, Math.round((dataUrl.length * 3) / 4));
  const savingsPercent =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - processedBytes) / originalBytes) * 100))
      : 0;

  // Store optimized variant in IndexedDB cache keyed by original file hash
  if (sourceHash) {
    void putCachedOptimizedImage({
      cacheKey: buildOptimizedImageCacheKey(sourceHash, variantSignature),
      originalHash: sourceHash,
      variantSignature,
      dataUrl,
      width: processedWidth,
      height: processedHeight,
      originalWidth,
      originalHeight,
      originalBytes,
      processedBytes,
      savingsPercent,
      wasResized,
      mimeType,
    });
  }

  const aspectValidation = validateMobileAspectRatio(
    processedWidth,
    processedHeight,
    expectedAspect
  );

  return {
    dataUrl,
    originalWidth,
    originalHeight,
    processedWidth,
    processedHeight,
    originalBytes,
    processedBytes,
    savingsPercent,
    wasResized,
    mimeType,
    aspectValidation,
    sourceHash,
    fromCache: false,
  };
}

/**
 * Formats a Firestore Timestamp, Date, numeric ms, or ISO string into pt-BR
 * short date + time for image audit trail display.
 */
export function formatImageAuditTimestamp(value: unknown): string {
  if (!value) return '';
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    date = new Date(value);
  } else if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) date = new Date(parsed);
  } else if (typeof value === 'object' && value !== null) {
    const rec = value as { toDate?: () => Date; seconds?: number };
    if (typeof rec.toDate === 'function') {
      date = rec.toDate();
    } else if (typeof rec.seconds === 'number') {
      date = new Date(rec.seconds * 1000);
    }
  }
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

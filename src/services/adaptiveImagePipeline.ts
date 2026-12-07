/**
 * Adaptive Screen-Width Image Pipeline (Canvas Resize + WebP/JPEG Compression)
 *
 * Computes optimal image dimensions from the user's actual viewport width,
 * devicePixelRatio (capped for mobile RAM safety), active economy mode, and
 * intelligent Auto-Fit aspect-ratio preservation toggle, then resizes images
 * via HTML5 Canvas before rendering.
 */

export type AdaptiveImageSlot = 'thumbnail' | 'card' | 'hero' | 'lightbox';

export interface AdaptiveImageBudget {
  viewportWidth: number;
  dpr: number;
  targetWidthPx: number;
  quality: number;
  economyMode: 'normal' | 'eco' | 'ultra';
  format: 'webp' | 'jpeg';
  autoFit: boolean;
}

export interface AdaptiveImageResult {
  src: string;
  wasResized: boolean;
  naturalWidth?: number;
  naturalHeight?: number;
  renderedWidth?: number;
  renderedHeight?: number;
  approxKb?: number;
  originalApproxKb?: number;
  format?: 'webp' | 'jpeg';
  autoFitApplied?: boolean;
}

export interface AdaptiveResizeOptions {
  overrideViewportWidth?: number;
  /**
   * When true (default), preserves the natural aspect ratio intelligently.
   * When false, resizes directly to targetAspect (or targetHeightPx) without aspect preservation.
   */
  autoFit?: boolean;
  /** Target aspect ratio (width / height) used when `autoFit` is disabled or for exact viewport fitting */
  targetAspect?: number;
  /** Force canvas re-encoding even when naturalWidth <= targetWidthPx (useful for live ResizePreview) */
  forceReencode?: boolean;
}

const MAX_CACHE_ENTRIES = 64;
const adaptiveCache = new Map<string, AdaptiveImageResult>();
const inFlightJobs = new Map<string, Promise<AdaptiveImageResult>>();

let cachedWebpSupport: boolean | null = null;

function supportsCanvasWebp(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 2;
    testCanvas.height = 2;
    cachedWebpSupport = testCanvas
      .toDataURL('image/webp')
      .startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

function readEconomyMode(): 'normal' | 'eco' | 'ultra' {
  if (typeof document === 'undefined') return 'normal';
  const attr = document.documentElement.getAttribute('data-economy');
  if (attr === 'ultra') return 'ultra';
  if (attr === 'eco') return 'eco';
  return 'normal';
}

/**
 * Calculates the ideal rendered pixel width and compression quality for an image slot
 * based on the current viewport width (e.g. 320px / 375px / 412px / desktop).
 */
export function computeAdaptiveImageBudget(
  slot: AdaptiveImageSlot = 'card',
  overrideViewportWidth?: number,
  autoFit = true
): AdaptiveImageBudget {
  const viewportWidth =
    typeof overrideViewportWidth === 'number' && overrideViewportWidth > 0
      ? Math.round(overrideViewportWidth)
      : typeof window !== 'undefined' && window.innerWidth > 0
        ? Math.round(window.innerWidth)
        : 390;

  const economyMode = readEconomyMode();
  const rawDpr =
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : 1;
  // Cap DPR to prevent low-RAM phones from decoding giant 3x bitmaps unnecessarily
  const dpr =
    economyMode === 'normal'
      ? Math.min(2, Math.max(1, rawDpr))
      : 1;

  // Determine CSS display fraction of viewport per slot
  let cssWidthEstimate: number;
  switch (slot) {
    case 'thumbnail':
      cssWidthEstimate = Math.min(140, Math.round(viewportWidth * 0.28));
      break;
    case 'hero':
      cssWidthEstimate = Math.min(720, viewportWidth);
      break;
    case 'lightbox':
      cssWidthEstimate = Math.min(960, viewportWidth);
      break;
    case 'card':
    default:
      cssWidthEstimate =
        viewportWidth <= 480
          ? Math.round(viewportWidth * 0.88)
          : Math.min(460, Math.round(viewportWidth * 0.52));
      break;
  }

  // Bucket width in 80px increments to maximize cache hit ratio across minor resizes
  const rawTarget = Math.round(cssWidthEstimate * dpr);
  const bucketedTarget = Math.max(
    160,
    Math.min(1080, Math.ceil(rawTarget / 80) * 80)
  );

  const quality =
    economyMode === 'ultra'
      ? 0.58
      : economyMode === 'eco'
        ? 0.68
        : slot === 'lightbox'
          ? 0.84
          : 0.78;

  return {
    viewportWidth,
    dpr,
    targetWidthPx: bucketedTarget,
    quality,
    economyMode,
    format: supportsCanvasWebp() ? 'webp' : 'jpeg',
    autoFit,
  };
}

function setBoundedCache(key: string, value: AdaptiveImageResult): void {
  if (adaptiveCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = adaptiveCache.keys().next().value;
    if (oldestKey !== undefined) {
      adaptiveCache.delete(oldestKey);
    }
  }
  adaptiveCache.set(key, value);
}

function canAttemptCanvasResize(src: string): boolean {
  if (!src || typeof window === 'undefined') return false;
  if (src.startsWith('data:image/svg')) return false;
  if (src.startsWith('data:image/') || src.startsWith('blob:')) return true;
  if (src.startsWith('/')) return true;
  try {
    const parsed = new URL(src, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

function loadBitmapImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Falha ao decodificar imagem para redimensionamento adaptativo.'));
    img.src = src;
  });
}

function estimateOriginalKb(src: string, naturalW: number, naturalH: number): number {
  if (src.startsWith('data:image/')) {
    return Math.max(1, Math.round((src.length * 0.75) / 1024));
  }
  // Heuristic baseline for raster assets when Content-Length isn't exposed locally
  return Math.max(8, Math.round((naturalW * naturalH * 0.35) / 1024));
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    if (
      typeof window !== 'undefined' &&
      typeof (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback === 'function'
    ) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        () => resolve(),
        { timeout: 120 }
      );
      return;
    }
    window.setTimeout(resolve, 0);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Falha ao converter imagem otimizada.'));
    };
    reader.onerror = () => reject(new Error('Erro ao ler blob otimizado.'));
    reader.readAsDataURL(blob);
  });
}

async function encodeResizedSource(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): Promise<string> {
  await yieldToMainThread();

  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      const offscreen = new OffscreenCanvas(targetW, targetH);
      const offCtx = offscreen.getContext('2d');
      if (offCtx) {
        offCtx.imageSmoothingEnabled = true;
        offCtx.imageSmoothingQuality = 'high';
        if (typeof createImageBitmap === 'function') {
          const bitmap = await createImageBitmap(img, {
            resizeWidth: targetW,
            resizeHeight: targetH,
            resizeQuality: 'high',
          });
          offCtx.drawImage(bitmap, 0, 0, targetW, targetH);
          bitmap.close();
        } else {
          offCtx.drawImage(img, 0, 0, targetW, targetH);
        }
        const blob = await offscreen.convertToBlob({ type: mime, quality });
        return await blobToDataUrl(blob);
      }
    } catch {
      // Fallback gracefully to HTMLCanvasElement below
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL(mime, quality);
}

/**
 * Resizes and compresses an image source via OffscreenCanvas / HTML5 Canvas to match
 * the user's screen width without overloading the main thread on low-end devices.
 * Honors `autoFit` (intelligent aspect-ratio preservation) and WebP optimization.
 */
export async function optimizeImageForViewport(
  src: string,
  slot: AdaptiveImageSlot = 'card',
  overrideOrOptions?: number | AdaptiveResizeOptions
): Promise<AdaptiveImageResult> {
  if (!canAttemptCanvasResize(src)) {
    return { src, wasResized: false };
  }

  const opts: AdaptiveResizeOptions =
    typeof overrideOrOptions === 'number'
      ? { overrideViewportWidth: overrideOrOptions }
      : overrideOrOptions || {};

  const autoFit = opts.autoFit !== false;
  const targetAspect =
    typeof opts.targetAspect === 'number' && opts.targetAspect > 0
      ? opts.targetAspect
      : 4 / 3;

  const budget = computeAdaptiveImageBudget(slot, opts.overrideViewportWidth, autoFit);
  const cacheKey = `${src.slice(0, 140)}::${src.length}::${budget.targetWidthPx}::${budget.quality}::${autoFit ? 'af1' : 'af0'}::${targetAspect.toFixed(2)}::${opts.forceReencode ? 'f1' : 'f0'}`;

  const cached = adaptiveCache.get(cacheKey);
  if (cached) return cached;

  const pending = inFlightJobs.get(cacheKey);
  if (pending) return pending;

  const job = (async (): Promise<AdaptiveImageResult> => {
    try {
      const img = await loadBitmapImage(src);
      const naturalW = img.naturalWidth || img.width;
      const naturalH = img.naturalHeight || img.height;

      if (!naturalW || !naturalH) {
        return { src, wasResized: false };
      }

      const originalApproxKb = estimateOriginalKb(src, naturalW, naturalH);

      // Skip re-encoding if image is already close to or smaller than our adaptive budget (unless forced or autoFit disabled)
      if (!opts.forceReencode && autoFit && naturalW <= Math.round(budget.targetWidthPx * 1.12)) {
        const passthrough: AdaptiveImageResult = {
          src,
          wasResized: false,
          naturalWidth: naturalW,
          naturalHeight: naturalH,
          renderedWidth: naturalW,
          renderedHeight: naturalH,
          approxKb: originalApproxKb,
          originalApproxKb,
          format: budget.format,
          autoFitApplied: true,
        };
        setBoundedCache(cacheKey, passthrough);
        return passthrough;
      }

      const outW = Math.max(80, budget.targetWidthPx);
      const mime: 'image/webp' | 'image/jpeg' =
        budget.format === 'webp' ? 'image/webp' : 'image/jpeg';

      if (autoFit) {
        const scale = Math.min(1, outW / naturalW);
        const fittedW = Math.max(80, Math.round(naturalW * scale));
        const outH = Math.max(80, Math.round(naturalH * scale));
        const dataUrl = await encodeResizedSource(
          img,
          fittedW,
          outH,
          mime,
          budget.quality
        );
        const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));

        if (!opts.forceReencode && src.startsWith('data:image/') && dataUrl.length >= src.length) {
          const keepOrig: AdaptiveImageResult = {
            src,
            wasResized: false,
            naturalWidth: naturalW,
            naturalHeight: naturalH,
            renderedWidth: naturalW,
            renderedHeight: naturalH,
            approxKb: originalApproxKb,
            originalApproxKb,
            format: budget.format,
            autoFitApplied: true,
          };
          setBoundedCache(cacheKey, keepOrig);
          return keepOrig;
        }

        const resized: AdaptiveImageResult = {
          src: dataUrl,
          wasResized: true,
          naturalWidth: naturalW,
          naturalHeight: naturalH,
          renderedWidth: fittedW,
          renderedHeight: outH,
          approxKb,
          originalApproxKb,
          format: budget.format,
          autoFitApplied: true,
        };
        setBoundedCache(cacheKey, resized);
        return resized;
      } else {
        const outH = Math.max(80, Math.round(outW / targetAspect));
        const dataUrl = await encodeResizedSource(
          img,
          outW,
          outH,
          mime,
          budget.quality
        );
        const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));

        const resized: AdaptiveImageResult = {
          src: dataUrl,
          wasResized: true,
          naturalWidth: naturalW,
          naturalHeight: naturalH,
          renderedWidth: outW,
          renderedHeight: outH,
          approxKb,
          originalApproxKb,
          format: budget.format,
          autoFitApplied: false,
        };
        setBoundedCache(cacheKey, resized);
        return resized;
      }
    } catch {
      return { src, wasResized: false };
    } finally {
      inFlightJobs.delete(cacheKey);
    }
  })();

  inFlightJobs.set(cacheKey, job);
  return job;
}

export function clearAdaptiveImageCache(): void {
  adaptiveCache.clear();
}

import { formatByteSize } from './imageCompressionService';
import {
  BackdropTemplateId,
  drawBackdropOnCanvas,
} from '../utils/backdropTemplates';

export type DishPhotoEnhancePreset = 'vitrine' | 'claro' | 'original';

export interface EnhancedDishPhotoResult {
  dataUrl: string;
  width: number;
  height: number;
  bytes: number;
  sizeLabel: string;
  preset: DishPhotoEnhancePreset;
  autoBrightnessLiftPct: number;
}

const TARGET_SIZE = 800;
const FALLBACK_SIZE = 640;
const MAX_SAFE_BYTES = 135_000;
const MAX_SAFE_DATA_URL_LENGTH = 360_000;

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64Len = dataUrl.length - (commaIdx + 1);
  return Math.round((base64Len * 3) / 4);
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

async function decodeToSquareCanvas(
  source: File | Blob | HTMLCanvasElement,
  size: number
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Navegador não suporta processamento de imagem em Canvas.');
  }

  if (source instanceof HTMLCanvasElement) {
    const sw = source.width;
    const sh = source.height;
    const side = Math.min(sw, sh);
    const sx = Math.floor((sw - side) / 2);
    const sy = Math.floor((sh - side) / 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
    return canvas;
  }

  // Prefer createImageBitmap (respects EXIF orientation natively in modern mobile browsers)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(source);
      const sw = bitmap.width;
      const sh = bitmap.height;
      const side = Math.min(sw, sh);
      const sx = Math.floor((sw - side) / 2);
      const sy = Math.floor((sh - side) / 2);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
      bitmap.close();
      return canvas;
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler a foto selecionada.'));
      el.src = objectUrl;
    });
    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    const side = Math.min(sw, sh);
    const sx = Math.floor((sw - side) / 2);
    const sy = Math.floor((sh - side) / 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    return canvas;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Measures average perceived luminance inside the central 60% food region so
 * dark kitchen counter shots receive an automatic gentle exposure lift.
 */
function measureCenterLuminance(data: Uint8ClampedArray, size: number): number {
  const start = Math.floor(size * 0.2);
  const end = Math.floor(size * 0.8);
  let sum = 0;
  let count = 0;
  // Stride by 4px for instant <2ms analysis on low-end phones
  for (let y = start; y < end; y += 4) {
    for (let x = start; x < end; x += 4) {
      const idx = (y * size + x) * 4;
      sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      count += 1;
    }
  }
  return count > 0 ? sum / count : 128;
}

/**
 * Applies a subtle 3x3 unsharp mask to bring out food textures (gravy sheen,
 * crispy fries, herbs, vinagrete) without introducing digital noise.
 */
function applyGentleSharpen(
  data: Uint8ClampedArray,
  size: number,
  amount: number
): void {
  if (amount <= 0) return;
  const copy = new Uint8ClampedArray(data);
  const rowStride = size * 4;

  for (let y = 1; y < size - 1; y += 1) {
    const rowOffset = y * rowStride;
    for (let x = 1; x < size - 1; x += 1) {
      const i = rowOffset + x * 4;
      for (let c = 0; c < 3; c += 1) {
        const center = copy[i + c];
        const neighbors =
          (copy[i - 4 + c] +
            copy[i + 4 + c] +
            copy[i - rowStride + c] +
            copy[i + rowStride + c]) *
          0.25;
        const sharpened = center + (center - neighbors) * amount;
        data[i + c] = clampByte(sharpened);
      }
    }
  }
}

function applyStorefrontTonePipeline(
  canvas: HTMLCanvasElement,
  preset: DishPhotoEnhancePreset
): number {
  if (preset === 'original') return 0;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0;

  const size = canvas.width;
  const imageData = ctx.getImageData(0, 0, size, size);
  const data = imageData.data;

  const avgLum = measureCenterLuminance(data, size);
  // Target warm editorial luminance (~138 for vitrine, ~150 for claro)
  const targetLum = preset === 'claro' ? 150 : 138;
  const rawLift = avgLum < targetLum ? (targetLum - avgLum) * 0.42 : 0;
  const maxLift = preset === 'claro' ? 34 : 22;
  const brightnessOffset = Math.min(maxLift, Math.max(0, rawLift));
  const autoLiftPct = Math.round((brightnessOffset / 255) * 100);

  // Editorial warm daylight balance matching Farofa Suburbana's storefront cards
  const contrast = preset === 'claro' ? 1.06 : 1.08;
  const saturation = preset === 'claro' ? 1.09 : 1.13;
  const rGain = preset === 'claro' ? 1.035 : 1.042;
  const gGain = preset === 'claro' ? 1.02 : 1.016;
  const bGain = preset === 'claro' ? 0.99 : 0.968;

  for (let i = 0; i < data.length; i += 4) {
    // 1. Soft shadow lift (stronger in shadows, protects bright styrofoam highlights)
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (brightnessOffset > 0) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const highlightGuard = 1 - Math.pow(lum, 2.2) * 0.72;
      const delta = brightnessOffset * highlightGuard;
      r += delta;
      g += delta;
      b += delta;
    }

    // 2. Warm editorial daylight tint
    r *= rGain;
    g *= gGain;
    b *= bGain;

    // 3. Balanced contrast around mid-gray
    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;

    // 4. Natural food saturation boost
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * saturation;
    g = gray + (g - gray) * saturation;
    b = gray + (b - gray) * saturation;

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }

  // 5. Crisp micro-detail sharpening
  applyGentleSharpen(data, size, preset === 'claro' ? 0.2 : 0.24);

  ctx.putImageData(imageData, 0, 0);
  return autoLiftPct;
}

function encodeCanvasCompact(canvas: HTMLCanvasElement): string {
  const tryEncode = (c: HTMLCanvasElement, mime: string, q: number): string => {
    try {
      const out = c.toDataURL(mime, q);
      if (mime === 'image/webp' && !out.startsWith('data:image/webp')) {
        return '';
      }
      return out;
    } catch {
      return '';
    }
  };

  // Prefer crisp WebP ~70-100 KB
  for (const q of [0.84, 0.76, 0.68]) {
    const webp = tryEncode(canvas, 'image/webp', q);
    if (
      webp &&
      estimateDataUrlBytes(webp) <= MAX_SAFE_BYTES &&
      webp.length <= MAX_SAFE_DATA_URL_LENGTH
    ) {
      return webp;
    }
  }

  // Fallback: downscale to 640x640 WebP or JPEG
  const smaller = document.createElement('canvas');
  smaller.width = FALLBACK_SIZE;
  smaller.height = FALLBACK_SIZE;
  const sCtx = smaller.getContext('2d');
  if (sCtx) {
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(canvas, 0, 0, FALLBACK_SIZE, FALLBACK_SIZE);
    const webpSmall = tryEncode(smaller, 'image/webp', 0.74);
    if (webpSmall && webpSmall.length <= MAX_SAFE_DATA_URL_LENGTH) {
      return webpSmall;
    }
    const jpegSmall = tryEncode(smaller, 'image/jpeg', 0.74);
    if (jpegSmall && jpegSmall.length <= MAX_SAFE_DATA_URL_LENGTH) {
      return jpegSmall;
    }
  }

  return canvas.toDataURL('image/jpeg', 0.72);
}

export interface DishPhotoOrientationTransform {
  /** Quarter turns in degrees: 0, 90, 180, 270 */
  rotate90: number;
  /** Fine straightening angle in degrees: -15 to +15 */
  fineAngle: number;
  /** Horizontal mirror flip */
  flipX: boolean;
  /** Manual zoom multiplier: 1.0 to 2.2 */
  zoom: number;
  /** Horizontal pan offset as percentage of frame width (-35 to +35) */
  offsetX: number;
  /** Vertical pan offset as percentage of frame height (-35 to +35) */
  offsetY: number;
  /** Optional brand tablecloth/texture backdrop framing (null = full-bleed photo) */
  backdropId?: BackdropTemplateId | null;
  /** Optional subtle editorial selective-focus vignette around dish center */
  focusVignette?: boolean;
}

export const DEFAULT_ORIENTATION_TRANSFORM: DishPhotoOrientationTransform = {
  rotate90: 0,
  fineAngle: 0,
  flipX: false,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  backdropId: null,
  focusVignette: false,
};

export function isDefaultOrientationTransform(
  t: DishPhotoOrientationTransform
): boolean {
  return (
    ((t.rotate90 % 360) + 360) % 360 === 0 &&
    Math.abs(t.fineAngle) < 0.05 &&
    !t.flipX &&
    Math.abs(t.zoom - 1) < 0.005 &&
    Math.abs(t.offsetX) < 0.05 &&
    Math.abs(t.offsetY) < 0.05 &&
    !t.backdropId &&
    !t.focusVignette
  );
}

/**
 * Minimum uniform scale needed so rotating a square image by `fineAngleDeg`
 * never exposes empty corners.
 */
export function getFineAngleCoverScale(fineAngleDeg: number): number {
  const rad = (Math.abs(fineAngleDeg) * Math.PI) / 180;
  return Math.cos(rad) + Math.sin(rad);
}

/**
 * Applies rotation, fine horizon straightening, mirror flip, zoom, and pan
 * to an already-enhanced 1:1 dataUrl and re-encodes as compact WebP.
 */
export async function applyOrientationTransformToDataUrl(
  sourceDataUrl: string,
  transform: DishPhotoOrientationTransform
): Promise<{ dataUrl: string; bytes: number; sizeLabel: string }> {
  if (isDefaultOrientationTransform(transform)) {
    const bytes = estimateDataUrlBytes(sourceDataUrl);
    return {
      dataUrl: sourceDataUrl,
      bytes,
      sizeLabel: formatByteSize(bytes),
    };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () =>
      reject(new Error('Não foi possível aplicar a orientação na foto.'));
    el.src = sourceDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador não suporta processamento em Canvas.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const hasBackdrop = Boolean(transform.backdropId);
  const pad = hasBackdrop ? Math.round(TARGET_SIZE * 0.085) : 0;
  const innerSize = TARGET_SIZE - pad * 2;
  const radius = hasBackdrop ? 28 : 0;

  if (transform.backdropId) {
    drawBackdropOnCanvas(ctx, TARGET_SIZE, TARGET_SIZE, transform.backdropId);
    // Soft elevated shadow under dish card
    ctx.save();
    ctx.shadowColor = 'rgba(45, 28, 21, 0.28)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(pad - 4, pad - 4, innerSize + 8, innerSize + 8, radius + 3);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#1D1512';
    ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
  }

  const coverScale = getFineAngleCoverScale(transform.fineAngle);
  const effectiveScale = Math.max(1, transform.zoom) * coverScale;
  const totalRad = ((transform.rotate90 + transform.fineAngle) * Math.PI) / 180;
  const panPxX = (transform.offsetX / 100) * innerSize;
  const panPxY = (transform.offsetY / 100) * innerSize;

  ctx.save();
  if (hasBackdrop) {
    ctx.beginPath();
    ctx.roundRect(pad, pad, innerSize, innerSize, radius);
    ctx.clip();
  }
  ctx.translate(TARGET_SIZE / 2 + panPxX, TARGET_SIZE / 2 + panPxY);
  ctx.scale(
    effectiveScale * (transform.flipX ? -1 : 1),
    effectiveScale
  );
  ctx.rotate(totalRad);
  ctx.drawImage(
    img,
    -innerSize / 2,
    -innerSize / 2,
    innerSize,
    innerSize
  );
  ctx.restore();

  // Optional editorial selective-focus vignette emphasizing center protein
  if (transform.focusVignette) {
    ctx.save();
    if (hasBackdrop) {
      ctx.beginPath();
      ctx.roundRect(pad, pad, innerSize, innerSize, radius);
      ctx.clip();
    }
    const vig = ctx.createRadialGradient(
      TARGET_SIZE / 2,
      TARGET_SIZE / 2,
      innerSize * 0.28,
      TARGET_SIZE / 2,
      TARGET_SIZE / 2,
      innerSize * 0.68
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.7, 'rgba(29,21,18,0.08)');
    vig.addColorStop(1, 'rgba(29,21,18,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(pad, pad, innerSize, innerSize);
    ctx.restore();
  }

  const dataUrl = encodeCanvasCompact(canvas);
  const bytes = estimateDataUrlBytes(dataUrl);
  return {
    dataUrl,
    bytes,
    sizeLabel: formatByteSize(bytes),
  };
}

/**
 * 100% client-side, zero-API-cost storefront dish photo standardizer:
 * - Centered 1:1 square crop (800x800) matching every dish card
 * - Smart auto-exposure lift for dim kitchen counters
 * - Warm sunlit editorial color & crisp texture sharpening
 * - Compact WebP encoding (~70-100 KB) safe for Firestore storage
 */
export async function enhanceDishPhotoToStorefrontStandard(
  source: File | Blob | HTMLCanvasElement,
  preset: DishPhotoEnhancePreset = 'vitrine'
): Promise<EnhancedDishPhotoResult> {
  const canvas = await decodeToSquareCanvas(source, TARGET_SIZE);
  const autoBrightnessLiftPct = applyStorefrontTonePipeline(canvas, preset);
  const dataUrl = encodeCanvasCompact(canvas);
  const bytes = estimateDataUrlBytes(dataUrl);

  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    bytes,
    sizeLabel: formatByteSize(bytes),
    preset,
    autoBrightnessLiftPct,
  };
}

import imageCompression, { Options as CompressionOptions } from 'browser-image-compression';

export type AdminImagePreset = 'dish' | 'logo' | 'option';

export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  mimeType: string;
  summaryLabel: string;
}

export interface CompressAdminImageOptions {
  preset?: AdminImagePreset;
  maxWidthOrHeight?: number;
  maxSizeMB?: number;
  initialQuality?: number;
}

const MAX_INPUT_BYTES = 20 * 1024 * 1024; // 20 MB defensive ceiling
const MAX_SAFE_DATA_URL_LENGTH = 390_000; // Fits safely inside Firestore 1 MB document limit

const PRESET_CONFIG: Record<
  AdminImagePreset,
  { maxWidthOrHeight: number; maxSizeMB: number; initialQuality: number }
> = {
  dish: {
    maxWidthOrHeight: 640,
    maxSizeMB: 0.08,
    initialQuality: 0.75,
  },
  logo: {
    maxWidthOrHeight: 512,
    maxSizeMB: 0.095,
    initialQuality: 0.84,
  },
  option: {
    maxWidthOrHeight: 480,
    maxSizeMB: 0.06,
    initialQuality: 0.75,
  },
};

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function runCompressionWithFallback(
  file: File,
  options: CompressionOptions
): Promise<File> {
  try {
    return await imageCompression(file, {
      ...options,
      useWebWorker: true,
    });
  } catch {
    // Graceful fallback for restricted sandboxes/browsers where Web Workers are blocked
    return await imageCompression(file, {
      ...options,
      useWebWorker: false,
    });
  }
}

/**
 * Resizes and compresses administrator-uploaded images using `browser-image-compression`
 * (with automatic EXIF orientation correction, WebP encoding, and off-main-thread Web Worker)
 * so the storefront remains fast on 3G/4G connections and stays within Firestore document limits.
 */
export async function compressAdminImage(
  file: File,
  options: CompressAdminImageOptions = {}
): Promise<CompressedImageResult> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('A imagem excede o limite máximo de 20 MB.');
  }

  const preset = PRESET_CONFIG[options.preset ?? 'dish'];
  const maxWidthOrHeight = options.maxWidthOrHeight ?? preset.maxWidthOrHeight;
  const maxSizeMB = options.maxSizeMB ?? preset.maxSizeMB;
  const initialQuality = options.initialQuality ?? preset.initialQuality;

  let compressedFile = await runCompressionWithFallback(file, {
    maxSizeMB,
    maxWidthOrHeight,
    initialQuality,
    fileType: 'image/webp',
    alwaysKeepResolution: false,
  });

  let dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);

  // Secondary safety pass in JPEG if browser lacks WebP encoding or payload is still too large
  if (dataUrl.length > MAX_SAFE_DATA_URL_LENGTH) {
    compressedFile = await runCompressionWithFallback(file, {
      maxSizeMB: Math.min(maxSizeMB, 0.065),
      maxWidthOrHeight: Math.min(maxWidthOrHeight, 540),
      initialQuality: 0.68,
      fileType: 'image/jpeg',
      alwaysKeepResolution: false,
    });
    dataUrl = await imageCompression.getDataUrlFromFile(compressedFile);
  }

  const originalBytes = file.size;
  const compressedBytes = compressedFile.size;
  const savingsPercent =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100))
      : 0;

  const summaryLabel =
    savingsPercent > 0
      ? `${formatByteSize(originalBytes)} → ${formatByteSize(compressedBytes)} (-${savingsPercent}%)`
      : formatByteSize(compressedBytes);

  return {
    dataUrl,
    originalBytes,
    compressedBytes,
    savingsPercent,
    mimeType: compressedFile.type || 'image/webp',
    summaryLabel,
  };
}

/**
 * Backwards-compatible helper returning only the compressed Data URL.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 640,
  quality = 0.76
): Promise<string> {
  const result = await compressAdminImage(file, {
    maxWidthOrHeight: maxWidth,
    initialQuality: quality,
  });
  return result.dataUrl;
}

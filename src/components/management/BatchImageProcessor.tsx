import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Cropper, { Area, Point } from 'react-easy-crop';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Crop,
  Database,
  Download,
  FileArchive,
  FolderUp,
  Layers,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MobileAspectRatioKey,
  PixelCropArea,
  getMobileAspectPreset,
  renderCroppedImageDataUrl,
} from '../../utils/imageCropUtils';
import {
  AspectRatioValidationResult,
  MANAGER_UPLOAD_MAX_WIDTH_PX,
  preprocessManagerUploadImage,
  validateMobileAspectRatio,
} from '../../utils/imageUploadPreprocessor';
import {
  OptimizedImageCacheStats,
  buildOptimizedImageCacheKey,
  clearOptimizedImageCache,
  computeImageSourceHash,
  getCachedOptimizedImage,
  getOptimizedImageCacheStats,
  putCachedOptimizedImage,
} from '../../utils/optimizedImageCacheDb';
import { OriginalVsOptimizedPreview } from './OriginalVsOptimizedPreview';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

export type BatchPipelineMode = 'auto_webp_1200' | 'fixed_ratio_crop';
export type BatchOutputFormat = 'webp' | 'jpeg' | 'png';

const BATCH_FIXED_RATIOS: MobileAspectRatioKey[] = ['1:1', '4:3', '9:16'];

export interface BatchPresetSource {
  id: string;
  label: string;
  src: string;
}

export interface BatchMenuApplyEntry {
  dishId: string;
  dataUrl: string;
  width: number;
  height: number;
  approxKb: number;
}

interface BatchQueueItem {
  id: string;
  baseName: string;
  originalSrc: string;
  isObjectUrl: boolean;
  originalWidth: number;
  originalHeight: number;
  originalKb: number;
  /** Automatic Canvas pipeline (WebP · max 1200px · aspect validation) output */
  autoOptimizedDataUrl?: string;
  autoOptimizedWidth?: number;
  autoOptimizedHeight?: number;
  autoOptimizedKb?: number;
  autoSavingsPercent?: number;
  aspectValidation?: AspectRatioValidationResult;
  /** SHA-256 hash of original image bytes for IndexedDB cache lookup */
  sourceHash?: string;
  /** True when the initial WebP optimization was served from IndexedDB cache */
  autoFromCache?: boolean;
  /** Optional individual focal crop via react-easy-crop (1:1, 4:3, 9:16) */
  focalCropPixels: PixelCropArea | null;
  cropPoint: Point;
  zoom: number;
  rotation: number;
  /** Optional link to an existing Firestore dish ID for direct catalog update */
  linkedDishId?: string;
  processedDataUrl?: string;
  processedWidth?: number;
  processedHeight?: number;
  processedKb?: number;
  error?: string;
}

export interface BatchImageProcessorProps {
  presetImages?: BatchPresetSource[];
  defaultPrefix?: string;
  /** Optional Firestore batch saver linking optimized WebP outputs directly to menu dishes */
  onApplyBatchToMenu?: (entries: BatchMenuApplyEntry[]) => Promise<number>;
}

function loadImageBitmap(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Não foi possível decodificar uma das imagens enviadas.'));
    img.src = src;
  });
}

function sanitizeFileSlug(rawName: string): string {
  const withoutExt = rawName.replace(/\.[^/.]+$/, '');
  const normalized = withoutExt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'imagem';
}

function findMatchingDishId(
  slug: string,
  presets: BatchPresetSource[]
): string | undefined {
  if (!slug || presets.length === 0) return undefined;
  const exact = presets.find(
    (p) => sanitizeFileSlug(p.label) === slug || sanitizeFileSlug(p.id) === slug
  );
  if (exact) return exact.id;
  const partial = presets.find((p) => {
    const labelSlug = sanitizeFileSlug(p.label);
    return labelSlug.length >= 4 && (slug.includes(labelSlug) || labelSlug.includes(slug));
  });
  return partial?.id;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch?.[1] || 'image/webp';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function renderCanvasPipelineOutput(options: {
  item: BatchQueueItem;
  pipelineMode: BatchPipelineMode;
  targetRatio: MobileAspectRatioKey;
  maxWidthPx: number;
  format: BatchOutputFormat;
  quality: number;
}): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  approxKb: number;
  aspectValidation: AspectRatioValidationResult;
  fromCache: boolean;
}> {
  const {
    item,
    pipelineMode,
    targetRatio,
    maxWidthPx,
    format,
    quality,
  } = options;
  const preset = getMobileAspectPreset(targetRatio);
  const cappedW = Math.max(320, Math.min(MANAGER_UPLOAD_MAX_WIDTH_PX, Math.round(maxWidthPx)));
  const fixedH = Math.max(240, Math.round(cappedW / preset.aspect));
  const qRounded = Math.round(quality * 100);
  const cropSig = item.focalCropPixels
    ? `crop:${Math.round(item.focalCropPixels.x)},${Math.round(item.focalCropPixels.y)},${Math.round(item.focalCropPixels.width)},${Math.round(item.focalCropPixels.height)},r${item.rotation}`
    : 'nocrop';
  const variantSignature = `batch:${pipelineMode}:${targetRatio}:w${cappedW}:${format}:q${qRounded}:${cropSig}`;

  // 1. Check IndexedDB cache first (keyed by original image SHA-256 hash + pipeline signature)
  const sourceHash = item.sourceHash || (await computeImageSourceHash(item.originalSrc));
  const cacheKey = buildOptimizedImageCacheKey(sourceHash, variantSignature);
  const cached = await getCachedOptimizedImage(cacheKey);
  if (cached && cached.dataUrl) {
    return {
      dataUrl: cached.dataUrl,
      width: cached.width,
      height: cached.height,
      approxKb: Math.max(1, Math.round(cached.processedBytes / 1024)),
      aspectValidation: validateMobileAspectRatio(cached.width, cached.height, targetRatio),
      fromCache: true,
    };
  }

  // 2. Manual focal crop via react-easy-crop always takes precedence
  if (item.focalCropPixels) {
    const cropped = await renderCroppedImageDataUrl({
      imageSrc: item.originalSrc,
      croppedAreaPixels: item.focalCropPixels,
      targetWidth: cappedW,
      targetHeight: fixedH,
      rotation: item.rotation,
      mode: 'firestore',
      format,
      quality,
    });
    const processedBytes = Math.round(cropped.dataUrl.length * 0.75);
    void putCachedOptimizedImage({
      cacheKey,
      originalHash: sourceHash,
      variantSignature,
      dataUrl: cropped.dataUrl,
      width: cropped.width,
      height: cropped.height,
      originalWidth: item.originalWidth,
      originalHeight: item.originalHeight,
      originalBytes: item.originalKb * 1024,
      processedBytes,
      savingsPercent:
        item.originalKb > 0
          ? Math.max(0, Math.round(((item.originalKb - cropped.approxKb) / item.originalKb) * 100))
          : 0,
      wasResized: cropped.width < item.originalWidth,
      mimeType: format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg',
    });
    return {
      ...cropped,
      aspectValidation: validateMobileAspectRatio(cropped.width, cropped.height, targetRatio),
      fromCache: false,
    };
  }

  // 3. Automatic Canvas Pipeline reuse if already pre-optimized with same settings
  if (
    pipelineMode === 'auto_webp_1200' &&
    format === 'webp' &&
    item.autoOptimizedDataUrl &&
    item.autoOptimizedWidth &&
    item.autoOptimizedHeight
  ) {
    return {
      dataUrl: item.autoOptimizedDataUrl,
      width: item.autoOptimizedWidth,
      height: item.autoOptimizedHeight,
      approxKb:
        item.autoOptimizedKb ||
        Math.max(1, Math.round((item.autoOptimizedDataUrl.length * 0.75) / 1024)),
      aspectValidation: validateMobileAspectRatio(
        item.autoOptimizedWidth,
        item.autoOptimizedHeight,
        targetRatio
      ),
      fromCache: Boolean(item.autoFromCache),
    };
  }

  const img = await loadImageBitmap(item.originalSrc);
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) {
    throw new Error(`Dimensões inválidas para "${item.baseName}".`);
  }

  let outW = cappedW;
  let outH = fixedH;

  if (pipelineMode === 'auto_webp_1200') {
    const scale = natW > cappedW ? cappedW / natW : 1;
    outW = Math.max(1, Math.round(natW * scale));
    outH = Math.max(1, Math.round(natH * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte à API Canvas 2D.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (pipelineMode === 'fixed_ratio_crop') {
    const targetAspect = outW / outH;
    const natAspect = natW / natH;
    let sx = 0;
    let sy = 0;
    let sw = natW;
    let sh = natH;
    if (natAspect > targetAspect) {
      sw = Math.round(natH * targetAspect);
      sx = Math.round((natW - sw) / 2);
    } else {
      sh = Math.round(natW / targetAspect);
      sy = Math.round((natH - sh) / 2);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  } else {
    ctx.drawImage(img, 0, 0, natW, natH, 0, 0, outW, outH);
  }

  const mime =
    format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
  const MAX_FIRESTORE_DATA_URL_CHARS = 400_000;
  let dataUrl = canvas.toDataURL(mime, quality);
  if (format === 'webp' && !dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  // Enforce safe Firestore payload ceiling (<= 400k chars) via automatic quality stepdown
  if (format !== 'png' && dataUrl.length > MAX_FIRESTORE_DATA_URL_CHARS) {
    const activeMime = dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
    const qualitySteps = [0.78, 0.72, 0.65, 0.58, 0.5];
    for (const q of qualitySteps) {
      if (q >= quality) continue;
      const candidate = canvas.toDataURL(activeMime, q);
      dataUrl = candidate;
      if (dataUrl.length <= MAX_FIRESTORE_DATA_URL_CHARS) break;
    }
  }

  const processedBytes = Math.round(dataUrl.length * 0.75);
  const approxKb = Math.max(1, Math.round(processedBytes / 1024));

  // Persist into IndexedDB local cache keyed by SHA-256 hash of original image
  void putCachedOptimizedImage({
    cacheKey,
    originalHash: sourceHash,
    variantSignature,
    dataUrl,
    width: outW,
    height: outH,
    originalWidth: natW,
    originalHeight: natH,
    originalBytes: item.originalKb * 1024,
    processedBytes,
    savingsPercent:
      item.originalKb > 0
        ? Math.max(0, Math.round(((item.originalKb - approxKb) / item.originalKb) * 100))
        : 0,
    wasResized: outW < natW,
    mimeType: dataUrl.startsWith('data:image/webp')
      ? 'image/webp'
      : dataUrl.startsWith('data:image/png')
        ? 'image/png'
        : 'image/jpeg',
  });

  return {
    dataUrl,
    width: outW,
    height: outH,
    approxKb,
    aspectValidation: validateMobileAspectRatio(outW, outH, targetRatio),
    fromCache: false,
  };
}

/**
 * Batch Image Upload & Canvas Pipeline Processor:
 * - Automatically runs WebP conversion, 1200px max-width resizing, and aspect-ratio validation
 *   using the official `preprocessManagerUploadImage` Canvas pipeline upon file upload.
 * - Flags out-of-ratio images with 1-tap `react-easy-crop` focal crop modal (1:1, 4:3, 9:16).
 * - Embeds live Side-by-Side (Original vs. Otimizada) inspection before saving to Firestore or ZIP.
 */
export const BatchImageProcessor: React.FC<BatchImageProcessorProps> = ({
  presetImages = [],
  defaultPrefix = 'farofa-cardapio',
  onApplyBatchToMenu,
}) => {
  const [queue, setQueue] = useState<BatchQueueItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pipelineMode, setPipelineMode] = useState<BatchPipelineMode>('auto_webp_1200');
  const [targetRatio, setTargetRatio] = useState<MobileAspectRatioKey>('4:3');
  const [outputFormat, setOutputFormat] = useState<BatchOutputFormat>('webp');
  const [qualityPct, setQualityPct] = useState<number>(86);
  const [filePrefix, setFilePrefix] = useState<string>(defaultPrefix);

  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [isIngesting, setIsIngesting] = useState<boolean>(false);
  const [isProcessingBatch, setIsProcessingBatch] = useState<boolean>(false);
  const [isSavingFirestore, setIsSavingFirestore] = useState<boolean>(false);
  const [processedCount, setProcessedCount] = useState<number>(0);
  const [zipDownloadUrl, setZipDownloadUrl] = useState<string | null>(null);
  const [zipFileName, setZipFileName] = useState<string>('');
  const [zipSizeKb, setZipSizeKb] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Side-by-side live Original vs. Otimizada preview for active item
  const [activePreviewUrl, setActivePreviewUrl] = useState<string>('');
  const [activePreviewFromCache, setActivePreviewFromCache] = useState<boolean>(false);
  const [activePreviewMeta, setActivePreviewMeta] = useState<{
    width: number;
    height: number;
    approxKb: number;
    aspectValidation: AspectRatioValidationResult;
  } | null>(null);
  const [cacheStats, setCacheStats] = useState<OptimizedImageCacheStats>({
    count: 0,
    totalKb: 0,
    supported: true,
  });

  // Per-item focal crop modal (react-easy-crop)
  const [focalModalItemId, setFocalModalItemId] = useState<string | null>(null);
  const [modalRatio, setModalRatio] = useState<MobileAspectRatioKey>('4:3');
  const [modalCrop, setModalCrop] = useState<Point>({ x: 0, y: 0 });
  const [modalZoom, setModalZoom] = useState<number>(1);
  const [modalRotation, setModalRotation] = useState<number>(0);
  const [modalCropPixels, setModalCropPixels] = useState<PixelCropArea | null>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const zipUrlRef = useRef<string | null>(null);

  const refreshCacheStats = useCallback(async () => {
    const stats = await getOptimizedImageCacheStats();
    setCacheStats(stats);
  }, []);

  useEffect(() => {
    void refreshCacheStats();
  }, [refreshCacheStats]);

  const activePreset = getMobileAspectPreset(targetRatio);
  const modalPreset = getMobileAspectPreset(modalRatio);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
      if (zipUrlRef.current) {
        URL.revokeObjectURL(zipUrlRef.current);
      }
    };
  }, []);

  const invalidateZipResult = useCallback(() => {
    if (zipUrlRef.current) {
      URL.revokeObjectURL(zipUrlRef.current);
      zipUrlRef.current = null;
    }
    setZipDownloadUrl(null);
    setZipFileName('');
    setZipSizeKb(0);
  }, []);

  const selectedItem = useMemo(
    () => queue.find((item) => item.id === selectedItemId) || queue[0] || null,
    [queue, selectedItemId]
  );

  const focalModalItem = useMemo(
    () => queue.find((item) => item.id === focalModalItemId) || null,
    [queue, focalModalItemId]
  );

  const warningCount = useMemo(
    () =>
      queue.filter((item) => {
        if (item.focalCropPixels) return false;
        const val = validateMobileAspectRatio(
          item.autoOptimizedWidth || item.originalWidth,
          item.autoOptimizedHeight || item.originalHeight,
          targetRatio
        );
        return val.severity === 'warning';
      }).length,
    [queue, targetRatio]
  );

  const linkedCount = useMemo(
    () => queue.filter((item) => Boolean(item.linkedDishId)).length,
    [queue]
  );

  // Lock body scroll & close focal modal with ESC
  useEffect(() => {
    if (!focalModalItem) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocalModalItemId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [focalModalItem]);

  // Live Side-by-Side (Original vs. Otimizada) preview for the currently selected item
  useEffect(() => {
    if (!selectedItem) {
      setActivePreviewUrl('');
      setActivePreviewMeta(null);
      setActivePreviewFromCache(false);
      return;
    }
    let cancelled = false;
    void renderCanvasPipelineOutput({
      item: selectedItem,
      pipelineMode,
      targetRatio,
      maxWidthPx: MANAGER_UPLOAD_MAX_WIDTH_PX,
      format: outputFormat,
      quality: qualityPct / 100,
    })
      .then((res) => {
        if (!cancelled) {
          setActivePreviewUrl(res.dataUrl);
          setActivePreviewFromCache(res.fromCache);
          setActivePreviewMeta({
            width: res.width,
            height: res.height,
            approxKb: res.approxKb,
            aspectValidation: res.aspectValidation,
          });
          void refreshCacheStats();
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActivePreviewUrl('');
          setActivePreviewMeta(null);
          setActivePreviewFromCache(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedItem,
    pipelineMode,
    targetRatio,
    outputFormat,
    qualityPct,
    refreshCacheStats,
  ]);

  // Upload multiple files & AUTOMATICALLY run the 1200px WebP + Aspect Validation Canvas pipeline
  const enqueueFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      setFeedback({
        type: 'err',
        text: 'Selecione arquivos de imagem válidos (JPG, PNG ou WebP).',
      });
      return;
    }

    invalidateZipResult();
    setFeedback(null);
    setIsIngesting(true);

    const newItems: BatchQueueItem[] = [];
    let failedCount = 0;

    try {
      for (const file of files) {
        const objectUrl = URL.createObjectURL(file);
        objectUrlsRef.current.add(objectUrl);
        try {
          const pre = await preprocessManagerUploadImage(file, {
            maxWidthPx: MANAGER_UPLOAD_MAX_WIDTH_PX,
            expectedAspect: targetRatio,
            quality: qualityPct / 100,
          });
          const slug = sanitizeFileSlug(file.name);
          newItems.push({
            id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            baseName: slug,
            originalSrc: objectUrl,
            isObjectUrl: true,
            originalWidth: pre.originalWidth,
            originalHeight: pre.originalHeight,
            originalKb: Math.max(1, Math.round(pre.originalBytes / 1024)),
            autoOptimizedDataUrl: pre.dataUrl,
            autoOptimizedWidth: pre.processedWidth,
            autoOptimizedHeight: pre.processedHeight,
            autoOptimizedKb: Math.max(1, Math.round(pre.processedBytes / 1024)),
            autoSavingsPercent: pre.savingsPercent,
            aspectValidation: pre.aspectValidation,
            sourceHash: pre.sourceHash,
            autoFromCache: Boolean(pre.fromCache),
            focalCropPixels: null,
            cropPoint: { x: 0, y: 0 },
            zoom: 1,
            rotation: 0,
            linkedDishId: findMatchingDishId(slug, presetImages),
          });
        } catch {
          URL.revokeObjectURL(objectUrl);
          objectUrlsRef.current.delete(objectUrl);
          failedCount += 1;
        }
      }

      if (newItems.length > 0) {
        setQueue((prev) => {
          const next = [...prev, ...newItems];
          if (!selectedItemId) {
            setSelectedItemId(newItems[0].id);
          }
          return next;
        });
        const warned = newItems.filter(
          (i) => i.aspectValidation?.severity === 'warning'
        ).length;
        setFeedback({
          type: 'ok',
          text: `${newItems.length} ${newItems.length === 1 ? 'foto convertida' : 'fotos convertidas'} automaticamente para WebP (máx. ${MANAGER_UPLOAD_MAX_WIDTH_PX}px)${
            warned > 0
              ? ` · ${warned} com alerta de proporção para recorte.`
              : ' · todas dentro da proporção ideal.'
          }${failedCount > 0 ? ` (${failedCount} ignorada(s))` : ''}`,
        });
      } else if (failedCount > 0) {
        setFeedback({
          type: 'err',
          text: 'Não foi possível pré-processar as imagens enviadas. Verifique formato e tamanho (máx. 20 MB).',
        });
      }
    } finally {
      setIsIngesting(false);
    }
  };

  const handleLoadStorePresets = async () => {
    if (presetImages.length === 0) return;
    invalidateZipResult();
    setFeedback(null);
    setIsIngesting(true);
    const loaded: BatchQueueItem[] = [];
    try {
      for (const preset of presetImages) {
        try {
          const img = await loadImageBitmap(preset.src);
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const approxKb = preset.src.startsWith('data:image/')
            ? Math.max(1, Math.round((preset.src.length * 0.75) / 1024))
            : Math.max(12, Math.round((w * h * 0.35) / 1024));
          const val = validateMobileAspectRatio(w, h, targetRatio);
          const sourceHash = await computeImageSourceHash(preset.src);
          loaded.push({
            id: `preset-${preset.id}-${Date.now().toString(36)}`,
            baseName: sanitizeFileSlug(preset.label || preset.id),
            originalSrc: preset.src,
            isObjectUrl: false,
            originalWidth: w,
            originalHeight: h,
            originalKb: approxKb,
            aspectValidation: val,
            sourceHash,
            focalCropPixels: null,
            cropPoint: { x: 0, y: 0 },
            zoom: 1,
            rotation: 0,
            linkedDishId: preset.id,
          });
        } catch {
          // Skip unavailable asset
        }
      }
      if (loaded.length > 0) {
        setQueue((prev) => [...prev, ...loaded]);
        setSelectedItemId((curr) => curr || loaded[0].id);
        setFeedback({
          type: 'ok',
          text: `${loaded.length} pratos do cardápio carregados para otimização em lote.`,
        });
      }
    } finally {
      setIsIngesting(false);
    }
  };

  const handleRemoveItem = (itemId: string) => {
    invalidateZipResult();
    setQueue((prev) => {
      const target = prev.find((i) => i.id === itemId);
      if (target?.isObjectUrl) {
        URL.revokeObjectURL(target.originalSrc);
        objectUrlsRef.current.delete(target.originalSrc);
      }
      const remaining = prev.filter((i) => i.id !== itemId);
      if (selectedItemId === itemId) {
        setSelectedItemId(remaining[0]?.id || null);
      }
      return remaining;
    });
  };

  const handleClearQueue = () => {
    invalidateZipResult();
    queue.forEach((item) => {
      if (item.isObjectUrl) {
        URL.revokeObjectURL(item.originalSrc);
        objectUrlsRef.current.delete(item.originalSrc);
      }
    });
    setQueue([]);
    setSelectedItemId(null);
    setFeedback(null);
  };

  const openFocalModalForItem = (item: BatchQueueItem) => {
    setModalRatio(targetRatio);
    setModalCrop(item.cropPoint);
    setModalZoom(item.zoom);
    setModalRotation(item.rotation);
    setModalCropPixels(item.focalCropPixels);
    setFocalModalItemId(item.id);
  };

  const handleModalCropComplete = useCallback((_area: Area, pixels: Area) => {
    setModalCropPixels({
      x: pixels.x,
      y: pixels.y,
      width: pixels.width,
      height: pixels.height,
    });
  }, []);

  const handleSaveFocalForItem = () => {
    if (!focalModalItem || !modalCropPixels) return;
    invalidateZipResult();
    setTargetRatio(modalRatio);
    setQueue((prev) =>
      prev.map((item) =>
        item.id === focalModalItem.id
          ? {
              ...item,
              focalCropPixels: modalCropPixels,
              cropPoint: modalCrop,
              zoom: modalZoom,
              rotation: modalRotation,
              processedDataUrl: undefined,
            }
          : item
      )
    );
    setSelectedItemId(focalModalItem.id);
    setFocalModalItemId(null);
    setFeedback({
      type: 'ok',
      text: `Recorte focal (${modalRatio}) aplicado em "${focalModalItem.baseName}".`,
    });
  };

  const handleProcessBatchAndBuildZip = async () => {
    if (queue.length === 0) {
      setFeedback({ type: 'err', text: 'Envie ao menos 1 imagem para iniciar o lote.' });
      return;
    }

    invalidateZipResult();
    setIsProcessingBatch(true);
    setProcessedCount(0);
    setFeedback(null);

    try {
      const zip = new JSZip();
      const prefix = sanitizeFileSlug(filePrefix || 'farofa-cardapio');
      const ext = outputFormat === 'png' ? 'png' : outputFormat === 'webp' ? 'webp' : 'jpg';
      const updatedQueue: BatchQueueItem[] = [];
      let totalOriginalKb = 0;
      let totalProcessedKb = 0;
      let successCount = 0;

      for (let idx = 0; idx < queue.length; idx += 1) {
        const item = queue[idx];
        totalOriginalKb += item.originalKb;
        try {
          const rendered = await renderCanvasPipelineOutput({
            item,
            pipelineMode,
            targetRatio,
            maxWidthPx: MANAGER_UPLOAD_MAX_WIDTH_PX,
            format: outputFormat,
            quality: qualityPct / 100,
          });
          const blob = dataUrlToBlob(rendered.dataUrl);
          const indexPad = String(idx + 1).padStart(2, '0');
          const entryName = `${prefix}-${indexPad}-${item.baseName}-${rendered.width}x${rendered.height}.${ext}`;
          zip.file(entryName, blob);
          totalProcessedKb += rendered.approxKb;
          successCount += 1;

          updatedQueue.push({
            ...item,
            processedDataUrl: rendered.dataUrl,
            processedWidth: rendered.width,
            processedHeight: rendered.height,
            processedKb: rendered.approxKb,
            aspectValidation: rendered.aspectValidation,
            error: undefined,
          });
        } catch (err) {
          updatedQueue.push({
            ...item,
            error: err instanceof Error ? err.message : 'Falha ao processar imagem.',
          });
        }
        setProcessedCount(idx + 1);
      }

      setQueue(updatedQueue);

      if (successCount === 0) {
        setFeedback({ type: 'err', text: 'Nenhuma imagem pôde ser processada neste lote.' });
        return;
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const nextZipUrl = URL.createObjectURL(zipBlob);
      zipUrlRef.current = nextZipUrl;

      const generatedFileName = `${prefix}-${MANAGER_UPLOAD_MAX_WIDTH_PX}px-${ext}-${successCount}fotos.zip`;
      setZipDownloadUrl(nextZipUrl);
      setZipFileName(generatedFileName);
      setZipSizeKb(Math.max(1, Math.round(zipBlob.size / 1024)));

      const savingsPct =
        totalOriginalKb > 0
          ? Math.max(0, Math.round(((totalOriginalKb - totalProcessedKb) / totalOriginalKb) * 100))
          : 0;
      setFeedback({
        type: 'ok',
        text: `Lote concluído: ${successCount} ${successCount === 1 ? 'foto' : 'fotos'} em ${outputFormat.toUpperCase()} (${totalOriginalKb} KB → ${totalProcessedKb} KB${savingsPct > 0 ? `, -${savingsPct}%` : ''}). Pacote ZIP pronto!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao compactar imagens em arquivo ZIP.',
      });
    } finally {
      setIsProcessingBatch(false);
    }
  };

  const handleSaveLinkedToFirestore = async () => {
    if (!onApplyBatchToMenu) return;
    const targets = queue.filter((item) => Boolean(item.linkedDishId));
    if (targets.length === 0) {
      setFeedback({
        type: 'err',
        text: 'Vincule ao menos 1 foto a um prato do cardápio antes de salvar no Firestore.',
      });
      return;
    }

    setIsSavingFirestore(true);
    setFeedback(null);
    try {
      const entries: BatchMenuApplyEntry[] = [];
      for (const item of targets) {
        const rendered = await renderCanvasPipelineOutput({
          item,
          pipelineMode,
          targetRatio,
          maxWidthPx: MANAGER_UPLOAD_MAX_WIDTH_PX,
          format: 'webp',
          quality: qualityPct / 100,
        });
        entries.push({
          dishId: item.linkedDishId as string,
          dataUrl: rendered.dataUrl,
          width: rendered.width,
          height: rendered.height,
          approxKb: rendered.approxKb,
        });
      }
      const savedCount = await onApplyBatchToMenu(entries);
      setFeedback({
        type: 'ok',
        text: `${savedCount} ${savedCount === 1 ? 'prato atualizado' : 'pratos atualizados'} diretamente no Firestore em WebP (máx. ${MANAGER_UPLOAD_MAX_WIDTH_PX}px)!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar lote de fotos no Firestore.',
      });
    } finally {
      setIsSavingFirestore(false);
    }
  };

  const handleSaveSelectedItemToFirestore = async () => {
    if (!onApplyBatchToMenu || !selectedItem?.linkedDishId) return;
    setIsSavingFirestore(true);
    setFeedback(null);
    try {
      const rendered = await renderCanvasPipelineOutput({
        item: selectedItem,
        pipelineMode,
        targetRatio,
        maxWidthPx: MANAGER_UPLOAD_MAX_WIDTH_PX,
        format: 'webp',
        quality: qualityPct / 100,
      });
      const savedCount = await onApplyBatchToMenu([
        {
          dishId: selectedItem.linkedDishId,
          dataUrl: rendered.dataUrl,
          width: rendered.width,
          height: rendered.height,
          approxKb: rendered.approxKb,
        },
      ]);
      if (savedCount > 0) {
        const dishLabel =
          presetImages.find((p) => p.id === selectedItem.linkedDishId)?.label ||
          selectedItem.baseName;
        setFeedback({
          type: 'ok',
          text: `Foto de "${dishLabel}" verificada (Original vs. Otimizada · ${rendered.width}×${rendered.height}px · ~${rendered.approxKb} KB WebP) e salva no Firestore!`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar a foto selecionada no Firestore.',
      });
    } finally {
      setIsSavingFirestore(false);
    }
  };

  const activeSavingsPct =
    selectedItem && activePreviewMeta && selectedItem.originalKb > 0
      ? Math.max(
          0,
          Math.round(
            ((selectedItem.originalKb - activePreviewMeta.approxKb) / selectedItem.originalKb) * 100
          )
        )
      : null;

  return (
    <div className="space-y-4 font-brand-sans">
      {/* 1. Multi-Upload Dropzone (Auto Canvas WebP 1200px Pipeline) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (e.dataTransfer.files?.length) {
            void enqueueFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-xl border-2 border-dashed p-4 transition-colors ${
          isDragOver
            ? 'bg-[#EEF3EB] border-[#3E482A]'
            : 'bg-[#FAF6EA] border-[#2D1C15]/20'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-[#F0B41E]" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                Upload em Lote · Pipeline Canvas (WebP · {MANAGER_UPLOAD_MAX_WIDTH_PX}px · Validação de Proporção)
              </h4>
              <p className="text-[11px] text-[#6B4D3E]">
                Converte automaticamente para <strong>WebP</strong>, redimensiona para até <strong>{MANAGER_UPLOAD_MAX_WIDTH_PX}px</strong> de largura, valida a proporção ({targetRatio}) e permite salvar direto no Firestore ou baixar em <strong>.zip</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="min-h-[44px] px-3.5 py-2 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-[#F0B41E] shrink-0" aria-hidden="true" />
              <span>{isIngesting ? 'Convertendo...' : 'Enviar Múltiplas Fotos'}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={isIngesting}
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void enqueueFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
            </label>

            {presetImages.length > 0 && (
              <button
                type="button"
                disabled={isIngesting}
                onClick={() => void handleLoadStorePresets()}
                className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <FolderUp className="w-4 h-4 text-[#3E482A] shrink-0" aria-hidden="true" />
                <span>Carregar Pratos ({presetImages.length})</span>
              </button>
            )}

            {queue.length > 0 && (
              <button
                type="button"
                onClick={handleClearQueue}
                className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] hover:bg-red-50 border border-[#2D1C15]/15 text-[#6B4D3E] hover:text-red-700 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Limpar ({queue.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Shared Canvas Pipeline Settings */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-[#3E482A]" aria-hidden="true" />
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Regras do Pipeline Canvas em Lote
            </h4>
          </div>
          <span className="font-mono tabular-nums text-[11px] font-bold text-[#3E482A]">
            Máx. {MANAGER_UPLOAD_MAX_WIDTH_PX}px · {outputFormat.toUpperCase()} ({qualityPct}%) · Padrão {targetRatio}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {/* Pipeline Mode */}
          <div className="space-y-1">
            <label
              htmlFor="batch-pipeline-mode"
              className="font-bold text-[#6B4D3E] uppercase text-[10px] tracking-wider block"
            >
              Modo Canvas
            </label>
            <select
              id="batch-pipeline-mode"
              value={pipelineMode}
              onChange={(e) => {
                setPipelineMode(e.target.value as BatchPipelineMode);
                invalidateZipResult();
              }}
              className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/18 font-semibold text-[#2D1C15]"
            >
              <option value="auto_webp_1200">
                Automático 1200px (Preservar proporção + validar)
              </option>
              <option value="fixed_ratio_crop">
                Recorte Automático Fixo ({targetRatio} · 1200px)
              </option>
            </select>
          </div>

          {/* Expected Aspect Validation Ratio (1:1 · 4:3 · 9:16) */}
          <div className="space-y-1">
            <span className="font-bold text-[#6B4D3E] uppercase text-[10px] tracking-wider block">
              Proporção Alvo / Validação
            </span>
            <div className="grid grid-cols-3 gap-1">
              {BATCH_FIXED_RATIOS.map((rk) => (
                <button
                  key={rk}
                  type="button"
                  onClick={() => {
                    setTargetRatio(rk);
                    invalidateZipResult();
                  }}
                  className={`min-h-[44px] rounded-[3px] border text-xs font-bold transition-colors ${
                    targetRatio === rk
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FAF6EA] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                  }`}
                >
                  {rk}
                </button>
              ))}
            </div>
          </div>

          {/* Output Format (defaults to WebP) */}
          <div className="space-y-1">
            <span className="font-bold text-[#6B4D3E] uppercase text-[10px] tracking-wider block">
              Formato (ZIP)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(['webp', 'jpeg', 'png'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => {
                    setOutputFormat(fmt);
                    invalidateZipResult();
                  }}
                  className={`min-h-[44px] rounded-[3px] border text-xs font-bold uppercase transition-colors ${
                    outputFormat === fmt
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FAF6EA] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Quality + Prefix */}
          <div className="space-y-1">
            <label
              htmlFor="batch-quality-range"
              className="font-bold text-[#6B4D3E] uppercase text-[10px] tracking-wider flex justify-between"
            >
              <span>Qualidade WebP</span>
              <span className="font-mono text-[#2D1C15]">{qualityPct}%</span>
            </label>
            <div className="min-h-[44px] px-2.5 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/15 flex items-center">
              <input
                id="batch-quality-range"
                type="range"
                min={55}
                max={95}
                step={2}
                disabled={outputFormat === 'png'}
                value={qualityPct}
                onChange={(e) => {
                  setQualityPct(Number(e.target.value));
                  invalidateZipResult();
                }}
                className="w-full accent-[#3E482A] cursor-pointer disabled:opacity-45"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#6B4D3E]">
          <span>
            Alvo {activePreset.shortLabel}: até {MANAGER_UPLOAD_MAX_WIDTH_PX}px de largura · conversão WebP automática + cache local IndexedDB por hash SHA-256.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {cacheStats.supported && (
              <div className="inline-flex items-center gap-2 bg-[#FAF6EA] border border-[#2D1C15]/14 rounded-[3px] px-2.5 py-1">
                <span className="font-mono tabular-nums text-[11px] font-semibold text-[#3E482A]">
                  Cache IndexedDB: {cacheStats.count}{' '}
                  {cacheStats.count === 1 ? 'foto' : 'fotos'} ({cacheStats.totalKb} KB)
                </span>
                {cacheStats.count > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await clearOptimizedImageCache();
                      await refreshCacheStats();
                      setActivePreviewFromCache(false);
                      setFeedback({
                        type: 'ok',
                        text: 'Cache local IndexedDB limpo com sucesso.',
                      });
                    }}
                    className="text-[10.5px] font-bold uppercase text-[#6B4D3E] hover:text-red-700 underline underline-offset-2"
                  >
                    Limpar Cache
                  </button>
                )}
              </div>
            )}
            <label className="inline-flex items-center gap-1.5">
              <span className="font-bold">Prefixo ZIP:</span>
              <input
                type="text"
                value={filePrefix}
                onChange={(e) => {
                  setFilePrefix(e.target.value);
                  invalidateZipResult();
                }}
                aria-label="Prefixo dos arquivos do pacote ZIP"
                className="min-h-[36px] w-36 px-2 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-semibold text-[#2D1C15]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* 3. Batch Queue with Aspect Ratio Validation & Dish Linking */}
      {queue.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                Fila do Lote (<span className="font-mono">{queue.length}</span>{' '}
                {queue.length === 1 ? 'foto' : 'fotos'})
              </h4>
              <p className="text-[11px] text-[#6B4D3E]">
                {warningCount > 0 ? (
                  <span className="text-[#9A6E00] font-semibold">
                    {warningCount} {warningCount === 1 ? 'foto fora' : 'fotos fora'} da proporção {targetRatio} — use Recortar para ajustar o ponto focal.
                  </span>
                ) : (
                  <span className="text-[#3E482A] font-semibold">
                    Todas as fotos validadas para o padrão {targetRatio}.
                  </span>
                )}
              </p>
            </div>
            {isProcessingBatch && (
              <span className="text-xs font-mono font-bold text-[#3E482A]">
                Processando {processedCount} de {queue.length}...
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {queue.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const liveValidation = item.focalCropPixels
                ? { isValid: true, severity: 'ok' as const, actualRatioLabel: targetRatio }
                : validateMobileAspectRatio(
                    item.autoOptimizedWidth || item.originalWidth,
                    item.autoOptimizedHeight || item.originalHeight,
                    targetRatio
                  );
              const needsCrop = liveValidation.severity === 'warning';

              return (
                <div
                  key={item.id}
                  className={`border rounded-lg p-2.5 space-y-2 transition-colors ${
                    isSelected
                      ? 'bg-[#FAF6EA] border-[#3E482A] ring-1 ring-[#3E482A]/25'
                      : needsCrop
                        ? 'bg-[#FFFDF5] border-[#F0B41E]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/14'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    className="w-full text-left flex items-center gap-2.5 min-h-[44px]"
                  >
                    <img
                      src={item.processedDataUrl || item.autoOptimizedDataUrl || item.originalSrc}
                      alt={item.baseName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-11 object-cover border border-[#2D1C15]/15 rounded-none shrink-0 bg-[#F8F2EA]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#2D1C15] truncate">{item.baseName}</p>
                      <p className="text-[10px] font-mono tabular-nums text-[#6B4D3E] truncate">
                        Orig: {item.originalWidth}×{item.originalHeight} · ~{item.originalKb} KB
                      </p>
                      {item.autoOptimizedWidth && item.autoOptimizedHeight ? (
                        <p className="text-[10px] font-mono tabular-nums font-bold text-[#3E482A] truncate">
                          WebP: {item.autoOptimizedWidth}×{item.autoOptimizedHeight} · ~
                          {item.autoOptimizedKb} KB
                          {typeof item.autoSavingsPercent === 'number' &&
                          item.autoSavingsPercent > 0
                            ? ` (-${item.autoSavingsPercent}%)`
                            : ''}
                        </p>
                      ) : null}
                      {item.focalCropPixels ? (
                        <p className="text-[10px] font-bold text-[#3E482A] truncate">
                          Recorte focal ({targetRatio}) pronto ✓
                        </p>
                      ) : needsCrop ? (
                        <p className="text-[10px] font-bold text-[#9A6E00] inline-flex items-center gap-1 truncate">
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            Proporção {liveValidation.actualRatioLabel} (ideal {targetRatio})
                          </span>
                        </p>
                      ) : (
                        <p className="text-[10px] font-semibold text-[#3E482A] inline-flex items-center gap-1 truncate">
                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Proporção {liveValidation.actualRatioLabel} OK</span>
                        </p>
                      )}
                      {item.error && (
                        <p className="text-[10px] font-bold text-red-700 truncate">{item.error}</p>
                      )}
                    </div>
                  </button>

                  {/* Optional Firestore Dish Linking */}
                  {onApplyBatchToMenu && presetImages.length > 0 && (
                    <select
                      value={item.linkedDishId || ''}
                      aria-label={`Vincular ${item.baseName} a um prato do cardápio`}
                      onChange={(e) => {
                        const nextDishId = e.target.value || undefined;
                        setQueue((prev) =>
                          prev.map((q) =>
                            q.id === item.id ? { ...q, linkedDishId: nextDishId } : q
                          )
                        );
                      }}
                      className="w-full min-h-[38px] px-2 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/15 text-[11px] font-semibold text-[#2D1C15]"
                    >
                      <option value="">Apenas exportar no ZIP</option>
                      {presetImages.map((dish) => (
                        <option key={dish.id} value={dish.id}>
                          Prato: {dish.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#2D1C15]/10">
                    <button
                      type="button"
                      onClick={() => openFocalModalForItem(item)}
                      className={`min-h-[40px] px-2 rounded-[3px] border text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                        needsCrop
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E] hover:bg-[#3E2A20]'
                          : 'bg-[#F8F2EA] hover:bg-[#EFE7DC] border-[#2D1C15]/15 text-[#2D1C15]'
                      }`}
                    >
                      <Crop className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{needsCrop ? 'Recortar' : 'Ajustar Foco'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remover ${item.baseName} do lote`}
                      className="min-h-[40px] px-2 rounded-[3px] bg-[#FFFFFF] hover:bg-red-50 border border-[#2D1C15]/15 text-[#6B4D3E] hover:text-red-700 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Remover</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Side-by-Side Original vs. Otimizada Preview for Selected Item BEFORE Confirming */}
      {selectedItem && (
        <OriginalVsOptimizedPreview
          originalSrc={selectedItem.originalSrc}
          optimizedSrc={activePreviewUrl}
          originalMeta={{
            width: selectedItem.originalWidth,
            height: selectedItem.originalHeight,
            bytesOrKbLabel: `~${selectedItem.originalKb} KB`,
          }}
          optimizedMeta={
            activePreviewMeta
              ? {
                  width: activePreviewMeta.width,
                  height: activePreviewMeta.height,
                  bytesOrKbLabel: `~${activePreviewMeta.approxKb} KB`,
                  formatLabel: outputFormat.toUpperCase(),
                }
              : null
          }
          savingsPercent={activeSavingsPct}
          aspectValidation={activePreviewMeta?.aspectValidation || selectedItem.aspectValidation || null}
          fromCache={activePreviewFromCache}
          title={`Qualidade Visual · Original vs. Otimizada · ${selectedItem.baseName}`}
          onOpenCropper={() => openFocalModalForItem(selectedItem)}
          onConfirmSave={
            onApplyBatchToMenu && selectedItem.linkedDishId
              ? () => void handleSaveSelectedItemToFirestore()
              : undefined
          }
          confirmLabel={
            selectedItem.linkedDishId
              ? `Salvar "${presetImages.find((p) => p.id === selectedItem.linkedDishId)?.label || selectedItem.baseName}" no Firestore`
              : 'Confirmar Qualidade e Salvar no Firestore'
          }
          isSaving={isSavingFirestore}
          confirmDisabled={isProcessingBatch}
        />
      )}

      {/* 5. Batch Action Bar: Direct Firestore Save + ZIP Generation */}
      {queue.length > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {onApplyBatchToMenu && (
            <button
              type="button"
              disabled={isSavingFirestore || isProcessingBatch || linkedCount === 0}
              onClick={() => void handleSaveLinkedToFirestore()}
              className="min-h-[46px] px-4 py-2 rounded-[3px] bg-[#2D1C15] hover:bg-[#3E2A20] text-[#F0B41E] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-45 transition-colors"
            >
              <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isSavingFirestore
                  ? 'Salvando no Firestore...'
                  : `Salvar ${linkedCount} ${linkedCount === 1 ? 'Prato' : 'Pratos'} no Firestore`}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={isProcessingBatch || isSavingFirestore}
            onClick={() => void handleProcessBatchAndBuildZip()}
            className="btn-quiet-primary min-h-[46px] px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-45"
          >
            <FileArchive className="w-4 h-4 text-[#F0B41E] shrink-0" aria-hidden="true" />
            <span>
              {isProcessingBatch
                ? `Processando (${processedCount}/${queue.length})...`
                : `Processar & Gerar ZIP (${queue.length} ${queue.length === 1 ? 'foto' : 'fotos'})`}
            </span>
          </button>
        </div>
      )}

      {/* Feedback + ZIP Download Link */}
      {feedback && (
        <p
          role="status"
          className={`text-xs font-semibold px-3.5 py-2.5 rounded-lg border ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {zipDownloadUrl && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/35 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <FileArchive className="w-5 h-5 text-[#3E482A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#3E482A]" aria-hidden="true" />
                <span>Pacote ZIP Gerado com Sucesso</span>
              </p>
              <p className="text-[11px] font-mono text-[#3E482A] mt-0.5">
                {zipFileName} · {zipSizeKb} KB
              </p>
            </div>
          </div>

          <a
            href={zipDownloadUrl}
            download={zipFileName}
            className="btn-quiet-primary min-h-[46px] px-4 py-2.5 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Download className="w-4 h-4 text-[#F0B41E] shrink-0" aria-hidden="true" />
            <span>Baixar Arquivo ZIP ({zipSizeKb} KB)</span>
          </a>
        </div>
      )}

      {/* Per-Item Focal Point Crop Modal (react-easy-crop · 1:1, 4:3, 9:16 via Portal) */}
      {focalModalItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="batch-focal-crop-title"
            className="fixed inset-0 z-[120] bg-[#2D1C15]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFocalModalItemId(null);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#FBF7F0] border border-[#2D1C15]/20 rounded-xl shadow-2xl overflow-hidden my-auto font-brand-sans"
            >
              <div className="bg-[#2D1C15] text-[#FAF6EA] px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Crop className="w-4 h-4 text-[#F0B41E] shrink-0" aria-hidden="true" />
                  <h3
                    id="batch-focal-crop-title"
                    className="font-brand-impact text-base tracking-wide uppercase truncate"
                  >
                    Recorte Focal ({modalRatio}) · {focalModalItem.baseName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFocalModalItemId(null)}
                  aria-label="Fechar ajuste focal"
                  className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA]/10 hover:bg-[#FAF6EA]/20 flex items-center justify-center"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                {/* Fixed Ratios inside Focal Modal */}
                <div className="grid grid-cols-3 gap-1.5">
                  {BATCH_FIXED_RATIOS.map((rk) => (
                    <button
                      key={rk}
                      type="button"
                      onClick={() => {
                        setModalRatio(rk);
                        setModalCrop({ x: 0, y: 0 });
                      }}
                      className={`min-h-[44px] rounded-[3px] border text-xs font-bold transition-colors ${
                        modalRatio === rk
                          ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                      }`}
                    >
                      {rk}
                    </button>
                  ))}
                </div>

                <div className="relative w-full h-[300px] sm:h-[340px] bg-[#2D1C15] overflow-hidden border border-[#2D1C15]/20">
                  <Cropper
                    image={focalModalItem.originalSrc}
                    crop={modalCrop}
                    zoom={modalZoom}
                    rotation={modalRotation}
                    aspect={modalPreset.aspect}
                    showGrid
                    onCropChange={setModalCrop}
                    onZoomChange={setModalZoom}
                    onRotationChange={setModalRotation}
                    onCropComplete={handleModalCropComplete}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Diminuir zoom"
                    onClick={() => setModalZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                    className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 flex items-center justify-center text-[#2D1C15]"
                  >
                    <ZoomOut className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={modalZoom}
                    aria-label="Zoom do ponto focal"
                    onChange={(e) => setModalZoom(Number(e.target.value))}
                    className="flex-1 accent-[#3E482A]"
                  />
                  <button
                    type="button"
                    aria-label="Aumentar zoom"
                    onClick={() => setModalZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                    className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 flex items-center justify-center text-[#2D1C15]"
                  >
                    <ZoomIn className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalRotation((r) => (r + 90) % 360)}
                    className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-bold uppercase text-[#2D1C15] inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCw className="w-4 h-4 text-[#3E482A]" aria-hidden="true" />
                    <span>Girar 90°</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalCrop({ x: 0, y: 0 });
                      setModalZoom(1);
                      setModalRotation(0);
                    }}
                    className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-bold uppercase text-[#2D1C15] inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4 text-[#6B4D3E]" aria-hidden="true" />
                    <span>Centralizar</span>
                  </button>
                  <button
                    type="button"
                    disabled={!modalCropPixels}
                    onClick={handleSaveFocalForItem}
                    className="btn-quiet-primary min-h-[44px] px-3 text-xs uppercase inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
                  >
                    <Check className="w-4 h-4 text-[#F0B41E]" aria-hidden="true" />
                    <span>Aplicar Recorte</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default BatchImageProcessor;

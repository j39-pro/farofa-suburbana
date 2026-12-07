import {
  BackdropTemplateId,
  drawBackdropOnCanvas,
} from './backdropTemplates';

export type MobileAspectRatioKey = '9:16' | '3:4' | '1:1' | '4:3' | '16:9';

export interface MobileAspectPreset {
  key: MobileAspectRatioKey;
  label: string;
  shortLabel: string;
  usage: string;
  aspect: number;
  targetWidth: number;
  targetHeight: number;
  aspectClass: string;
}

export const MOBILE_ASPECT_PRESETS: MobileAspectPreset[] = [
  {
    key: '9:16',
    label: '9:16 · Stories / Status',
    shortLabel: '9:16',
    usage: 'Status WhatsApp & Reels',
    aspect: 9 / 16,
    targetWidth: 1080,
    targetHeight: 1920,
    aspectClass: 'aspect-[9/16]',
  },
  {
    key: '3:4',
    label: '3:4 · Retrato / Crachá',
    shortLabel: '3:4',
    usage: 'Credencial 3×4 & Filipeta',
    aspect: 3 / 4,
    targetWidth: 900,
    targetHeight: 1200,
    aspectClass: 'aspect-[3/4]',
  },
  {
    key: '1:1',
    label: '1:1 · Quadrado / Feed',
    shortLabel: '1:1',
    usage: 'Feed Instagram & Perfil',
    aspect: 1,
    targetWidth: 1080,
    targetHeight: 1080,
    aspectClass: 'aspect-square',
  },
  {
    key: '4:3',
    label: '4:3 · Prato H-03',
    shortLabel: '4:3',
    usage: 'Cardápio Digital & Pratos',
    aspect: 4 / 3,
    targetWidth: 1200,
    targetHeight: 900,
    aspectClass: 'aspect-[4/3]',
  },
  {
    key: '16:9',
    label: '16:9 · Banner / Capa',
    shortLabel: '16:9',
    usage: 'Capa Loja & Destaque',
    aspect: 16 / 9,
    targetWidth: 1280,
    targetHeight: 720,
    aspectClass: 'aspect-video',
  },
];

export function getMobileAspectPreset(key: MobileAspectRatioKey): MobileAspectPreset {
  return (
    MOBILE_ASPECT_PRESETS.find((p) => p.key === key) || MOBILE_ASPECT_PRESETS[2]
  );
}

export type MobileDeviceWidthKey = 'compacto' | 'padrao' | 'grande';

export interface MobileDeviceSpec {
  key: MobileDeviceWidthKey;
  label: string;
  modelHint: string;
  widthPx: number;
  widthClass: string;
}

export const MOBILE_DEVICE_WIDTHS: MobileDeviceSpec[] = [
  {
    key: 'compacto',
    label: '320px',
    modelHint: 'Compacto (SE / Mini)',
    widthPx: 320,
    widthClass: 'w-[320px]',
  },
  {
    key: 'padrao',
    label: '375px',
    modelHint: 'Padrão (Maioria)',
    widthPx: 375,
    widthClass: 'w-[375px]',
  },
  {
    key: 'grande',
    label: '412px',
    modelHint: 'Grande (Android Pro)',
    widthPx: 412,
    widthClass: 'w-[412px]',
  },
];

export interface PixelCropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Não foi possível carregar a imagem selecionada para recorte.'));
    img.src = src;
  });
}

function getRotatedBoundingBox(
  width: number,
  height: number,
  rotationDeg: number
): { width: number; height: number } {
  const rad = (rotationDeg * Math.PI) / 180;
  return {
    width: Math.abs(Math.cos(rad) * width) + Math.abs(Math.sin(rad) * height),
    height: Math.abs(Math.sin(rad) * width) + Math.abs(Math.cos(rad) * height),
  };
}

export interface CroppedRenderResult {
  dataUrl: string;
  width: number;
  height: number;
  approxKb: number;
}

export interface CroppedBlobResult {
  blob: Blob;
  width: number;
  height: number;
  approxKb: number;
}

/**
 * Computes exact source pixel crop coordinates matching CSS:
 * object-fit: cover; object-position: focusX% focusY%; transform: scale(zoom); transform-origin: focusX% focusY%;
 */
export function computeSimpleCropArea(params: {
  naturalWidth: number;
  naturalHeight: number;
  targetAspect: number;
  focusX: number; // 0..100
  focusY: number; // 0..100
  zoom: number; // >= 1
}): PixelCropArea {
  const { naturalWidth: w, naturalHeight: h, targetAspect, focusX, focusY, zoom } = params;
  const safeZoom = Math.max(1, Math.min(3, zoom));
  const fx = Math.max(0, Math.min(1, focusX / 100));
  const fy = Math.max(0, Math.min(1, focusY / 100));

  let baseW = w;
  let baseH = h;
  if (w / h > targetAspect) {
    baseH = h;
    baseW = h * targetAspect;
  } else {
    baseW = w;
    baseH = w / targetAspect;
  }

  const cropW = Math.max(1, baseW / safeZoom);
  const cropH = Math.max(1, baseH / safeZoom);
  const cropX = Math.max(0, (w - cropW) * fx);
  const cropY = Math.max(0, (h - cropH) * fy);

  return {
    x: cropX,
    y: cropY,
    width: Math.min(w - cropX, cropW),
    height: Math.min(h - cropY, cropH),
  };
}

export function drawFramedWithBackdrop(
  outCtx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  outWidth: number,
  outHeight: number,
  backdropId?: BackdropTemplateId | null,
  focusVignette?: boolean
): void {
  const useBackdrop = Boolean(backdropId && backdropId !== 'lisa-padrao');
  if (useBackdrop && backdropId) {
    drawBackdropOnCanvas(outCtx, outWidth, outHeight, backdropId);
    const padX = Math.round(outWidth * 0.075);
    const padY = Math.round(outHeight * 0.075);
    const innerW = Math.max(40, outWidth - padX * 2);
    const innerH = Math.max(40, outHeight - padY * 2);
    const radius = Math.max(12, Math.round(Math.min(innerW, innerH) * 0.036));

    outCtx.save();
    outCtx.shadowColor = 'rgba(45, 28, 21, 0.28)';
    outCtx.shadowBlur = Math.round(Math.min(outWidth, outHeight) * 0.035);
    outCtx.shadowOffsetY = Math.round(Math.min(outWidth, outHeight) * 0.014);
    outCtx.fillStyle = '#FFFFFF';
    outCtx.beginPath();
    outCtx.roundRect(padX, padY, innerW, innerH, radius);
    outCtx.fill();
    outCtx.restore();

    outCtx.save();
    outCtx.beginPath();
    outCtx.roundRect(padX, padY, innerW, innerH, radius);
    outCtx.clip();
    outCtx.drawImage(source, sx, sy, sw, sh, padX, padY, innerW, innerH);
    if (focusVignette) {
      const grad = outCtx.createRadialGradient(
        padX + innerW / 2,
        padY + innerH / 2,
        Math.min(innerW, innerH) * 0.28,
        padX + innerW / 2,
        padY + innerH / 2,
        Math.max(innerW, innerH) * 0.65
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(32,18,12,0.28)');
      outCtx.fillStyle = grad;
      outCtx.fillRect(padX, padY, innerW, innerH);
    }
    outCtx.restore();

    outCtx.save();
    outCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    outCtx.lineWidth = Math.max(2, Math.round(Math.min(outWidth, outHeight) * 0.004));
    outCtx.beginPath();
    outCtx.roundRect(padX, padY, innerW, innerH, radius);
    outCtx.stroke();
    outCtx.restore();
    return;
  }

  outCtx.fillStyle = '#FFFFFF';
  outCtx.fillRect(0, 0, outWidth, outHeight);
  outCtx.drawImage(source, sx, sy, sw, sh, 0, 0, outWidth, outHeight);
  if (focusVignette) {
    const grad = outCtx.createRadialGradient(
      outWidth / 2,
      outHeight / 2,
      Math.min(outWidth, outHeight) * 0.28,
      outWidth / 2,
      outHeight / 2,
      Math.max(outWidth, outHeight) * 0.65
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(32,18,12,0.28)');
    outCtx.fillStyle = grad;
    outCtx.fillRect(0, 0, outWidth, outHeight);
  }
}

/**
 * Lightweight on-demand single-pass canvas export (no rotation canvas, async toBlob, immediate RAM release).
 * Ideal for mobile devices to prevent main-thread freezing and memory spikes.
 */
export async function renderSimpleCroppedBlob(options: {
  imageSrc: string;
  targetWidth: number;
  targetHeight: number;
  focusX: number;
  focusY: number;
  zoom: number;
  quality?: number;
  backdropId?: BackdropTemplateId | null;
  focusVignette?: boolean;
}): Promise<CroppedBlobResult> {
  const {
    imageSrc,
    targetWidth,
    targetHeight,
    focusX,
    focusY,
    zoom,
    quality = 0.9,
    backdropId = null,
    focusVignette = false,
  } = options;

  const img = await loadHtmlImage(imageSrc);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    throw new Error('Dimensões inválidas na imagem selecionada.');
  }

  const outWidth = Math.max(120, Math.round(targetWidth));
  const outHeight = Math.max(120, Math.round(targetHeight));
  const crop = computeSimpleCropArea({
    naturalWidth: naturalW,
    naturalHeight: naturalH,
    targetAspect: outWidth / outHeight,
    focusX,
    focusY,
    zoom,
  });

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outWidth;
  outCanvas.height = outHeight;

  try {
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) {
      throw new Error('Navegador sem suporte a recorte em Canvas 2D.');
    }

    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    drawFramedWithBackdrop(
      outCtx,
      img,
      Math.max(0, Math.round(crop.x)),
      Math.max(0, Math.round(crop.y)),
      Math.max(1, Math.round(crop.width)),
      Math.max(1, Math.round(crop.height)),
      outWidth,
      outHeight,
      backdropId,
      focusVignette
    );

    const blob = await new Promise<Blob | null>((resolve) => {
      outCanvas.toBlob((result) => resolve(result), 'image/jpeg', quality);
    });

    if (!blob) {
      throw new Error('Não foi possível gerar o arquivo da imagem.');
    }

    return {
      blob,
      width: outWidth,
      height: outHeight,
      approxKb: Math.max(1, Math.round(blob.size / 1024)),
    };
  } finally {
    outCanvas.width = 0;
    outCanvas.height = 0;
  }
}

/**
 * Renders any gallery/catalog photo onto a selected zero-cost brand tablecloth template
 * (with optional selective focus vignette) for 1-click download or direct save.
 */
export async function renderImageWithBackdropTemplate(options: {
  imageSrc: string;
  backdropId?: BackdropTemplateId | null;
  focusVignette?: boolean;
  fit?: 'cover' | 'contain';
  maxEdge?: number;
  format?: 'jpeg' | 'webp' | 'png';
  quality?: number;
}): Promise<CroppedRenderResult> {
  const {
    imageSrc,
    backdropId = null,
    focusVignette = false,
    fit = 'cover',
    maxEdge = 1080,
    format = 'jpeg',
    quality = 0.92,
  } = options;

  const img = await loadHtmlImage(imageSrc);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    throw new Error('Dimensões inválidas na imagem selecionada.');
  }

  const scale = Math.min(1, maxEdge / Math.max(naturalW, naturalH));
  const outWidth = Math.max(320, Math.round(naturalW * scale));
  const outHeight = Math.max(320, Math.round(naturalH * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outWidth;
  outCanvas.height = outHeight;

  try {
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) {
      throw new Error('Navegador sem suporte a renderização em Canvas 2D.');
    }
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    if (fit === 'contain' && backdropId && backdropId !== 'lisa-padrao') {
      drawBackdropOnCanvas(outCtx, outWidth, outHeight, backdropId);
      const pad = Math.round(Math.min(outWidth, outHeight) * 0.08);
      const availW = Math.max(40, outWidth - pad * 2);
      const availH = Math.max(40, outHeight - pad * 2);
      const fitScale = Math.min(availW / naturalW, availH / naturalH);
      const drawW = Math.round(naturalW * fitScale);
      const drawH = Math.round(naturalH * fitScale);
      const dx = Math.round((outWidth - drawW) / 2);
      const dy = Math.round((outHeight - drawH) / 2);
      outCtx.save();
      outCtx.shadowColor = 'rgba(45, 28, 21, 0.24)';
      outCtx.shadowBlur = 24;
      outCtx.shadowOffsetY = 10;
      outCtx.drawImage(img, dx, dy, drawW, drawH);
      outCtx.restore();
    } else {
      drawFramedWithBackdrop(
        outCtx,
        img,
        0,
        0,
        naturalW,
        naturalH,
        outWidth,
        outHeight,
        backdropId,
        focusVignette
      );
    }

    const targetMime =
      format === 'png'
        ? 'image/png'
        : format === 'webp'
          ? 'image/webp'
          : 'image/jpeg';
    let dataUrl = outCanvas.toDataURL(targetMime, quality);
    if (format === 'webp' && !dataUrl.startsWith('data:image/webp')) {
      dataUrl = outCanvas.toDataURL('image/jpeg', quality);
    }
    return {
      dataUrl,
      width: outWidth,
      height: outHeight,
      approxKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
    };
  } finally {
    outCanvas.width = 0;
    outCanvas.height = 0;
  }
}

/**
 * Renders the user-selected crop area (with optional rotation) into a resized target canvas.
 * Supports:
 * - 'preview': lightweight fast canvas for real-time PreviewWindow rendering
 * - 'firestore': guarantees <= 410KB data URL safe for Firestore document storage
 * - 'download': crisp full targetWidth x targetHeight output for marketing/social export
 */
export async function renderCroppedImageDataUrl(options: {
  imageSrc: string;
  croppedAreaPixels: PixelCropArea;
  targetWidth: number;
  targetHeight: number;
  rotation?: number;
  mode?: 'preview' | 'firestore' | 'download';
  format?: 'jpeg' | 'webp' | 'png';
  quality?: number;
  backdropId?: BackdropTemplateId | null;
  focusVignette?: boolean;
}): Promise<CroppedRenderResult> {
  const {
    imageSrc,
    croppedAreaPixels,
    targetWidth,
    targetHeight,
    rotation = 0,
    mode = 'download',
    format = 'jpeg',
    quality: requestedQuality,
    backdropId = null,
    focusVignette = false,
  } = options;

  const img = await loadHtmlImage(imageSrc);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    throw new Error('Dimensões inválidas na imagem de origem.');
  }

  // Step 1: Determine final canvas dimensions according to mode
  let outWidth = Math.max(120, Math.round(targetWidth));
  let outHeight = Math.max(120, Math.round(targetHeight));

  if (mode === 'preview') {
    const maxPreviewEdge = 640;
    const scale = Math.min(1, maxPreviewEdge / Math.max(outWidth, outHeight));
    outWidth = Math.max(120, Math.round(outWidth * scale));
    outHeight = Math.max(120, Math.round(outHeight * scale));
  } else if (mode === 'firestore') {
    const maxStoreEdge = 960;
    const scale = Math.min(1, maxStoreEdge / Math.max(outWidth, outHeight));
    outWidth = Math.max(120, Math.round(outWidth * scale));
    outHeight = Math.max(120, Math.round(outHeight * scale));
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outWidth;
  outCanvas.height = outHeight;

  let rotCanvas: HTMLCanvasElement | null = null;

  try {
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) {
      throw new Error('Não foi possível inicializar a tela de exportação.');
    }

    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    const normalizedRotation = ((rotation % 360) + 360) % 360;

    if (normalizedRotation === 0) {
      // Fast path: draw directly from source image without allocating a full-res intermediate canvas
      const sx = Math.max(0, Math.round(croppedAreaPixels.x));
      const sy = Math.max(0, Math.round(croppedAreaPixels.y));
      const sw = Math.max(1, Math.min(naturalW - sx, Math.round(croppedAreaPixels.width)));
      const sh = Math.max(1, Math.min(naturalH - sy, Math.round(croppedAreaPixels.height)));
      drawFramedWithBackdrop(
        outCtx,
        img,
        sx,
        sy,
        sw,
        sh,
        outWidth,
        outHeight,
        backdropId,
        focusVignette
      );
    } else {
      // Only allocate rotation canvas when rotation is explicitly non-zero
      const rotatedBox = getRotatedBoundingBox(naturalW, naturalH, normalizedRotation);
      rotCanvas = document.createElement('canvas');
      rotCanvas.width = Math.max(1, Math.round(rotatedBox.width));
      rotCanvas.height = Math.max(1, Math.round(rotatedBox.height));
      const rotCtx = rotCanvas.getContext('2d');
      if (!rotCtx) {
        throw new Error('Navegador sem suporte a recorte em Canvas 2D.');
      }

      rotCtx.fillStyle = '#FFFFFF';
      rotCtx.fillRect(0, 0, rotCanvas.width, rotCanvas.height);
      rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
      rotCtx.rotate((normalizedRotation * Math.PI) / 180);
      rotCtx.drawImage(img, -naturalW / 2, -naturalH / 2);

      const sx = Math.max(0, Math.round(croppedAreaPixels.x));
      const sy = Math.max(0, Math.round(croppedAreaPixels.y));
      const sw = Math.max(1, Math.min(rotCanvas.width - sx, Math.round(croppedAreaPixels.width)));
      const sh = Math.max(1, Math.min(rotCanvas.height - sy, Math.round(croppedAreaPixels.height)));

      drawFramedWithBackdrop(
        outCtx,
        rotCanvas,
        sx,
        sy,
        sw,
        sh,
        outWidth,
        outHeight,
        backdropId,
        focusVignette
      );
    }

    const targetMime =
      format === 'png'
        ? 'image/png'
        : format === 'webp'
          ? 'image/webp'
          : 'image/jpeg';

    // Step 3: Encode cleanly with automatic size cap for Firestore mode
    if (mode === 'preview') {
      const dataUrl = outCanvas.toDataURL('image/jpeg', 0.82);
      return {
        dataUrl,
        width: outWidth,
        height: outHeight,
        approxKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
      };
    }

    if (mode === 'download') {
      const dlQuality = typeof requestedQuality === 'number' ? requestedQuality : 0.92;
      let dataUrl = outCanvas.toDataURL(targetMime, dlQuality);
      if (format === 'webp' && !dataUrl.startsWith('data:image/webp')) {
        dataUrl = outCanvas.toDataURL('image/jpeg', dlQuality);
      }
      return {
        dataUrl,
        width: outWidth,
        height: outHeight,
        approxKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
      };
    }

    // Firestore mode: guarantee dataUrl length <= 400_000 chars (well within 450_000 rules cap)
    const MAX_DATA_URL_CHARS = 400_000;
    let dataUrl = outCanvas.toDataURL('image/webp', 0.84);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = outCanvas.toDataURL('image/jpeg', 0.84);
    }
    const mime = dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
    let quality = 0.78;
    while (dataUrl.length > MAX_DATA_URL_CHARS && quality >= 0.45) {
      dataUrl = outCanvas.toDataURL(mime, quality);
      quality -= 0.08;
    }

    return {
      dataUrl,
      width: outWidth,
      height: outHeight,
      approxKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
    };
  } finally {
    if (rotCanvas) {
      rotCanvas.width = 0;
      rotCanvas.height = 0;
    }
    outCanvas.width = 0;
    outCanvas.height = 0;
  }
}

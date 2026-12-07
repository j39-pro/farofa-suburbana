import React, { useCallback, useEffect, useRef, useState } from 'react';
import Cropper, { Area, Point } from 'react-easy-crop';
import {
  Camera,
  Crop,
  Download,
  RotateCcw,
  RotateCw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MobileAspectPreset,
  MobileAspectRatioKey,
  PixelCropArea,
  getMobileAspectPreset,
  renderCroppedImageDataUrl,
} from '../../utils/imageCropUtils';
import {
  MANAGER_UPLOAD_MAX_WIDTH_PX,
  validateMobileAspectRatio,
} from '../../utils/imageUploadPreprocessor';
import { OriginalVsOptimizedPreview } from './OriginalVsOptimizedPreview';

const DISH_FIXED_RATIOS: MobileAspectRatioKey[] = ['1:1', '4:3', '9:16'];

export interface AdminDishImageCropperProps {
  initialImageSrc?: string;
  dishName?: string;
  dishPresets?: { id: string; label: string; src: string }[];
  onSaveToFirestore: (
    optimizedDataUrl: string,
    meta: {
      preset: MobileAspectPreset;
      width: number;
      height: number;
      approxKb: number;
    }
  ) => Promise<void> | void;
  saveLabel?: string;
}

/**
 * Dedicated Admin Panel Dish Image Cropper built with `react-easy-crop`.
 * - Fixed framing presets: 1:1 (Vitrine/Avatar), 4:3 (Cardápio Mobile), 9:16 (Stories/Capa).
 * - Automatically outputs optimized WebP capped at 1200px width via Canvas.
 * - Embeds Original vs. Otimizada side-by-side quality verification before saving to Firestore.
 */
export const AdminDishImageCropper: React.FC<AdminDishImageCropperProps> = ({
  initialImageSrc = '',
  dishName = 'Prato do Cardápio',
  dishPresets = [],
  onSaveToFirestore,
  saveLabel,
}) => {
  const [imageSrc, setImageSrc] = useState<string>(initialImageSrc);
  const [originalBytes, setOriginalBytes] = useState<number | null>(null);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);
  const [ratioKey, setRatioKey] = useState<MobileAspectRatioKey>('4:3');
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [croppedPixels, setCroppedPixels] = useState<PixelCropArea | null>(null);
  const [focalPct, setFocalPct] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const [optimizedUrl, setOptimizedUrl] = useState<string>('');
  const [optimizedMeta, setOptimizedMeta] = useState<{
    width: number;
    height: number;
    approxKb: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const objectUrlRef = useRef<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  const activePreset = getMobileAspectPreset(ratioKey);
  const targetWidth = Math.min(MANAGER_UPLOAD_MAX_WIDTH_PX, activePreset.targetWidth);
  const targetHeight = Math.round(targetWidth / activePreset.aspect);

  useEffect(() => {
    if (initialImageSrc) {
      setImageSrc(initialImageSrc);
      setOriginalBytes(null);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
    }
  }, [initialImageSrc]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!imageSrc) {
      setNaturalDims(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setNaturalDims({ w: img.naturalWidth || img.width, h: img.naturalHeight || img.height });
      }
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  const handleCropComplete = useCallback((areaPct: Area, areaPixels: Area) => {
    setFocalPct({
      x: Math.round(areaPct.x + areaPct.width / 2),
      y: Math.round(areaPct.y + areaPct.height / 2),
    });
    setCroppedPixels({
      x: areaPixels.x,
      y: areaPixels.y,
      width: areaPixels.width,
      height: areaPixels.height,
    });
  }, []);

  // Debounced Canvas WebP optimization (max 1200px width) for live Original vs. Otimizada comparison
  useEffect(() => {
    if (!imageSrc || !croppedPixels) {
      setOptimizedUrl('');
      setOptimizedMeta(null);
      return;
    }
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    let cancelled = false;
    debounceRef.current = window.setTimeout(() => {
      void renderCroppedImageDataUrl({
        imageSrc,
        croppedAreaPixels: croppedPixels,
        targetWidth,
        targetHeight,
        rotation,
        mode: 'preview',
        format: 'webp',
        quality: 0.78,
      })
        .then((res) => {
          if (!cancelled) {
            setOptimizedUrl(res.dataUrl);
            setOptimizedMeta({
              width: res.width,
              height: res.height,
              approxKb: res.approxKb,
            });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setOptimizedUrl('');
            setOptimizedMeta(null);
          }
        });
    }, 420);

    return () => {
      cancelled = true;
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, [imageSrc, croppedPixels, targetWidth, targetHeight, rotation]);

  const handlePickFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Envie uma imagem válida (JPG, PNG ou WebP).' });
      return;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setImageSrc(url);
    setOriginalBytes(file.size);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFeedback(null);
  };

  const handleSaveConfirmed = async () => {
    if (!imageSrc || !croppedPixels) return;
    setSaving(true);
    setFeedback(null);
    try {
      const rendered = await renderCroppedImageDataUrl({
        imageSrc,
        croppedAreaPixels: croppedPixels,
        targetWidth,
        targetHeight,
        rotation,
        mode: 'firestore',
        format: 'webp',
        quality: 0.86,
      });
      await onSaveToFirestore(rendered.dataUrl, {
        preset: activePreset,
        width: rendered.width,
        height: rendered.height,
        approxKb: rendered.approxKb,
      });
      setFeedback({
        type: 'ok',
        text: `Foto de "${dishName}" salva no Firestore (${rendered.width}×${rendered.height}px · WebP · ~${rendered.approxKb} KB).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar foto otimizada no Firestore.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadWebp = () => {
    if (!optimizedUrl) return;
    const link = document.createElement('a');
    link.href = optimizedUrl;
    const slug = dishName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    link.download = `${slug || 'prato'}-${ratioKey.replace(':', 'x')}.webp`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const originalKbEstimate =
    originalBytes !== null
      ? Math.max(1, Math.round(originalBytes / 1024))
      : naturalDims
        ? Math.max(12, Math.round((naturalDims.w * naturalDims.h * 0.35) / 1024))
        : null;

  const savingsPct =
    originalKbEstimate && optimizedMeta && originalKbEstimate > 0
      ? Math.max(
          0,
          Math.round(((originalKbEstimate - optimizedMeta.approxKb) / originalKbEstimate) * 100)
        )
      : null;

  const aspectValidation = optimizedMeta
    ? validateMobileAspectRatio(optimizedMeta.width, optimizedMeta.height, ratioKey)
    : null;

  return (
    <div className="space-y-4 font-brand-sans">
      {/* Top Action Bar: Upload / Camera / Fixed Ratios (1:1 · 4:3 · 9:16) */}
      <div className="bg-[#FAF6EA] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-4 h-4 text-[#3E482A] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
                Recorte Visual de Pratos · {dishName}
              </h4>
              <p className="text-[11px] text-[#6B4D3E]">
                Proporções fixas 1:1, 4:3 e 9:16 · WebP automático máx. {MANAGER_UPLOAD_MAX_WIDTH_PX}px · Foco{' '}
                <span className="font-mono tabular-nums text-[#2D1C15]">
                  {focalPct.x}%, {focalPct.y}%
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-[#F0B41E]" aria-hidden="true" />
              <span>Enviar Foto</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  handlePickFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <label className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
              <Camera className="w-3.5 h-3.5 text-[#3E482A]" aria-hidden="true" />
              <span>Câmera</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  handlePickFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {optimizedUrl && (
              <button
                type="button"
                onClick={handleDownloadWebp}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#3E482A]" aria-hidden="true" />
                <span>Baixar WebP</span>
              </button>
            )}
          </div>
        </div>

        {/* Fixed Aspect Ratio Selector: 1:1, 4:3, 9:16 */}
        <div
          role="radiogroup"
          aria-label="Selecionar proporção fixa de recorte"
          className="grid grid-cols-3 gap-2"
        >
          {DISH_FIXED_RATIOS.map((rk) => {
            const preset = getMobileAspectPreset(rk);
            const active = ratioKey === rk;
            const outW = Math.min(MANAGER_UPLOAD_MAX_WIDTH_PX, preset.targetWidth);
            const outH = Math.round(outW / preset.aspect);
            return (
              <button
                key={rk}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setRatioKey(rk);
                  setCrop({ x: 0, y: 0 });
                }}
                className={`min-h-[48px] px-3 py-2 rounded-[3px] border text-left transition-colors ${
                  active
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                }`}
              >
                <span className="block text-xs font-extrabold">{preset.shortLabel}</span>
                <span
                  className={`block text-[10.5px] font-mono tabular-nums ${
                    active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {outW}×{outH}px · {preset.usage}
                </span>
              </button>
            );
          })}
        </div>

        {/* Optional Quick Dish Photo Presets */}
        {dishPresets.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {dishPresets.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setImageSrc(item.src);
                  setOriginalBytes(null);
                  setCrop({ x: 0, y: 0 });
                  setZoom(1);
                  setRotation(0);
                }}
                className={`min-h-[40px] px-2.5 rounded-[3px] border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  imageSrc === item.src
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive react-easy-crop Surface */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3 space-y-3">
        <div className="relative w-full h-[300px] sm:h-[360px] bg-[#2D1C15] overflow-hidden border border-[#2D1C15]/20">
          {imageSrc ? (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={activePreset.aspect}
              showGrid
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={handleCropComplete}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#FAF6EA]/75">
              Envie ou selecione uma foto para iniciar o recorte.
            </div>
          )}
        </div>

        {/* Zoom + Rotate + Reset Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] flex items-center gap-2">
            <button
              type="button"
              aria-label="Diminuir zoom"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/15 flex items-center justify-center text-[#2D1C15]"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              aria-label="Nível de zoom do recorte"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#3E482A] cursor-pointer"
            />
            <button
              type="button"
              aria-label="Aumentar zoom"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/15 flex items-center justify-center text-[#2D1C15]"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
          >
            <RotateCw className="w-4 h-4 text-[#3E482A]" aria-hidden="true" />
            <span>Girar 90°</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCrop({ x: 0, y: 0 });
              setZoom(1);
              setRotation(0);
            }}
            className="min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4 text-[#6B4D3E]" aria-hidden="true" />
            <span>Centralizar</span>
          </button>
        </div>
      </div>

      {/* Live Side-by-Side Comparison (Original vs. Otimizada) BEFORE Saving to Firestore */}
      {imageSrc && (
        <OriginalVsOptimizedPreview
          originalSrc={imageSrc}
          optimizedSrc={optimizedUrl}
          originalMeta={
            naturalDims
              ? {
                  width: naturalDims.w,
                  height: naturalDims.h,
                  bytesOrKbLabel: originalKbEstimate ? `~${originalKbEstimate} KB` : '',
                }
              : null
          }
          optimizedMeta={
            optimizedMeta
              ? {
                  width: optimizedMeta.width,
                  height: optimizedMeta.height,
                  bytesOrKbLabel: `~${optimizedMeta.approxKb} KB`,
                  formatLabel: 'WebP',
                }
              : null
          }
          savingsPercent={savingsPct}
          aspectValidation={aspectValidation}
          title={`Qualidade Visual · Original vs. Otimizada (${ratioKey})`}
          onConfirmSave={() => void handleSaveConfirmed()}
          confirmLabel={saveLabel || `Salvar Foto em "${dishName}" (Firestore)`}
          isSaving={saving}
          confirmDisabled={!optimizedUrl}
        />
      )}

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
    </div>
  );
};

export default AdminDishImageCropper;

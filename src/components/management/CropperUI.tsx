import React, { useCallback, useEffect, useRef, useState } from 'react';
import Cropper, { Area, Point } from 'react-easy-crop';
import {
  Camera,
  Check,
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
import { computeAdaptiveImageBudget } from '../../services/adaptiveImagePipeline';
import { PreviewWindow, SimulatedMobilePlatform } from './PreviewWindow';
import { ResizePreview } from './ResizePreview';

const DEFAULT_ADMIN_RATIOS: MobileAspectRatioKey[] = ['1:1', '4:3', '9:16'];

export interface CropperUIProps {
  initialImageSrc?: string;
  initialAspectRatio?: MobileAspectRatioKey;
  allowedRatios?: MobileAspectRatioKey[];
  presetImages?: { id: string; label: string; src: string; priceLabel?: string }[];
  captionTitle?: string;
  captionSubtitle?: string;
  priceLabel?: string;
  confirmLabel?: string;
  onConfirmCropped?: (dataUrl: string, preset: MobileAspectPreset) => void;
  showDownloadButton?: boolean;
  showMobilePreview?: boolean;
  defaultPlatform?: SimulatedMobilePlatform;
  fileNamePrefix?: string;
}

/**
 * Admin & Developer CropperUI powered by `react-easy-crop`.
 * Supports 1:1, 4:3, and 9:16 mobile framing presets (plus optional 3:4 for credentials),
 * adaptive Canvas resizing, and real-time iOS/Android PreviewWindow validation.
 */
export const CropperUI: React.FC<CropperUIProps> = ({
  initialImageSrc = '',
  initialAspectRatio = '4:3',
  allowedRatios = DEFAULT_ADMIN_RATIOS,
  presetImages,
  captionTitle = 'Prato da Vitrine · Farofa Suburbana',
  captionSubtitle = 'Apresentação real na embalagem padrão',
  priceLabel = 'R$ 26,00',
  confirmLabel = 'Aplicar Enquadramento',
  onConfirmCropped,
  showDownloadButton = true,
  showMobilePreview = true,
  defaultPlatform = 'ios',
  fileNamePrefix = 'farofa-prato',
}) => {
  const effectiveRatios: MobileAspectRatioKey[] =
    allowedRatios.length > 0 ? allowedRatios : DEFAULT_ADMIN_RATIOS;

  const [imageSrc, setImageSrc] = useState<string>(initialImageSrc);
  const [selectedRatio, setSelectedRatio] = useState<MobileAspectRatioKey>(
    effectiveRatios.includes(initialAspectRatio)
      ? initialAspectRatio
      : effectiveRatios[0]
  );
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<PixelCropArea | null>(null);
  const [focalCenterPct, setFocalCenterPct] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [exportFormat, setExportFormat] = useState<'webp' | 'jpeg' | 'png'>('jpeg');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewMeta, setPreviewMeta] = useState<{
    width: number;
    height: number;
    approxKb: number;
  } | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [autoFit, setAutoFit] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const objectUrlRef = useRef<string | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const aspectPreset = getMobileAspectPreset(selectedRatio);
  const activePresetItem = presetImages?.find((p) => p.src === imageSrc);

  useEffect(() => {
    if (initialImageSrc) {
      setImageSrc(initialImageSrc);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
    }
  }, [initialImageSrc]);

  useEffect(() => {
    if (effectiveRatios.includes(initialAspectRatio)) {
      setSelectedRatio(initialAspectRatio);
    }
  }, [initialAspectRatio, effectiveRatios]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (previewTimerRef.current !== null) {
        window.clearTimeout(previewTimerRef.current);
      }
    };
  }, []);

  const handleCropComplete = useCallback((croppedArea: Area, croppedPixels: Area) => {
    setFocalCenterPct({
      x: Math.round(croppedArea.x + croppedArea.width / 2),
      y: Math.round(croppedArea.y + croppedArea.height / 2),
    });
    setCroppedAreaPixels({
      x: croppedPixels.x,
      y: croppedPixels.y,
      width: croppedPixels.width,
      height: croppedPixels.height,
    });
  }, []);

  useEffect(() => {
    if (!showMobilePreview || !imageSrc || !croppedAreaPixels) {
      setPreviewDataUrl(null);
      setPreviewMeta(null);
      return;
    }

    let cancelled = false;
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
    }

    previewTimerRef.current = window.setTimeout(() => {
      setIsRenderingPreview(true);
      void renderCroppedImageDataUrl({
        imageSrc,
        croppedAreaPixels,
        targetWidth: aspectPreset.targetWidth,
        targetHeight: aspectPreset.targetHeight,
        rotation,
        mode: 'preview',
      })
        .then((res) => {
          if (!cancelled) {
            setPreviewDataUrl(res.dataUrl);
            setPreviewMeta({
              width: res.width,
              height: res.height,
              approxKb: res.approxKb,
            });
          }
        })
        .catch(() => {
          // Keep last valid preview if image is still decoding
        })
        .finally(() => {
          if (!cancelled) setIsRenderingPreview(false);
        });
    }, 420);

    return () => {
      cancelled = true;
      if (previewTimerRef.current !== null) {
        window.clearTimeout(previewTimerRef.current);
      }
    };
  }, [
    showMobilePreview,
    imageSrc,
    croppedAreaPixels,
    aspectPreset.targetWidth,
    aspectPreset.targetHeight,
    rotation,
  ]);

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Envie um arquivo de imagem válido (JPG, PNG ou WebP).' });
      return;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setImageSrc(nextUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFeedback(null);
  };

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFeedback(null);
  };

  const handleConfirm = async () => {
    if (!onConfirmCropped || !imageSrc || !croppedAreaPixels) {
      setFeedback({ type: 'err', text: 'Ajuste o enquadramento antes de confirmar.' });
      return;
    }
    setIsExporting(true);
    setFeedback(null);
    try {
      const adaptiveBudget = computeAdaptiveImageBudget('card');
      const adaptiveWidth = Math.min(aspectPreset.targetWidth, Math.max(640, adaptiveBudget.targetWidthPx));
      const adaptiveHeight = Math.round(adaptiveWidth / aspectPreset.aspect);
      const rendered = await renderCroppedImageDataUrl({
        imageSrc,
        croppedAreaPixels,
        targetWidth: adaptiveWidth,
        targetHeight: adaptiveHeight,
        rotation,
        mode: 'firestore',
      });
      onConfirmCropped(rendered.dataUrl, aspectPreset);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível aplicar o recorte.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = async () => {
    if (!imageSrc || !croppedAreaPixels) {
      setFeedback({ type: 'err', text: 'Selecione uma imagem antes de exportar.' });
      return;
    }
    setIsExporting(true);
    setFeedback(null);
    try {
      const rendered = await renderCroppedImageDataUrl({
        imageSrc,
        croppedAreaPixels,
        targetWidth: aspectPreset.targetWidth,
        targetHeight: aspectPreset.targetHeight,
        rotation,
        mode: 'download',
        format: exportFormat,
        quality: 0.92,
      });
      const ratioSlug = aspectPreset.key.replace(':', 'x');
      const ext = exportFormat === 'png' ? 'png' : exportFormat === 'webp' ? 'webp' : 'jpg';
      const link = document.createElement('a');
      link.href = rendered.dataUrl;
      link.download = `${fileNamePrefix}-${ratioSlug}-${rendered.width}x${rendered.height}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setFeedback({
        type: 'ok',
        text: `Foto exportada em ${rendered.width}×${rendered.height}px (${exportFormat.toUpperCase()} · ${rendered.approxKb} KB).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao exportar imagem recortada.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Upload + Camera + Optional Dish Presets Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="min-h-[44px] px-3.5 py-2 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[#F0B41E] shrink-0" />
            <span>Carregar Foto</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                handleFileChange(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <label className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <Camera className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Câmera</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                handleFileChange(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {presetImages && presetImages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Pratos da loja:
            </span>
            {presetImages.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setImageSrc(item.src);
                  setCrop({ x: 0, y: 0 });
                  setZoom(1);
                  setRotation(0);
                  setFeedback(null);
                }}
                className={`min-h-[44px] px-2.5 py-1 rounded-[3px] border text-[11px] font-semibold transition-colors ${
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

      {/* Aspect Ratio Selector (1:1 · 4:3 · 9:16) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Crop className="w-4 h-4 text-[#3E482A] shrink-0" />
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Proporção Mobile
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={autoFit}
              onClick={() => setAutoFit((prev) => !prev)}
              className="min-h-[40px] px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] inline-flex items-center gap-2 text-[11px] font-bold text-[#2D1C15] transition-colors"
            >
              <span>Auto-Fit</span>
              <span
                aria-hidden="true"
                className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                  autoFit ? 'bg-[#3E482A] justify-end' : 'bg-[#2D1C15]/25 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-[#FFFFFF] block" />
              </span>
            </button>
            <span className="text-[11px] font-mono tabular-nums font-bold text-[#3E482A]">
              {aspectPreset.targetWidth}×{aspectPreset.targetHeight}px
              {previewMeta ? ` · ~${previewMeta.approxKb} KB` : ''}
            </span>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Selecionar proporção de enquadramento"
          className={`grid gap-2 ${
            effectiveRatios.length === 2
              ? 'grid-cols-2'
              : effectiveRatios.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {effectiveRatios.map((ratioKey) => {
            const preset = getMobileAspectPreset(ratioKey);
            const isSelected = selectedRatio === ratioKey;
            return (
              <button
                key={ratioKey}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setSelectedRatio(ratioKey);
                  setCrop({ x: 0, y: 0 });
                }}
                className={`w-full min-h-[48px] px-3 py-2 rounded-[3px] border text-left transition-colors flex flex-col justify-center ${
                  isSelected
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                }`}
              >
                <span className="text-xs font-extrabold tracking-wide leading-tight truncate">
                  {preset.shortLabel}
                </span>
                <span
                  className={`text-[10px] leading-tight truncate mt-0.5 ${
                    isSelected ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {preset.usage}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Cropper Canvas + Live PreviewWindow */}
      <div
        className={`grid grid-cols-1 ${
          showMobilePreview ? 'xl:grid-cols-2' : ''
        } gap-4 items-start`}
      >
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Enquadramento Focal (Arraste &amp; Zoom)
            </p>
            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#6B4D3E]">
              <span className="px-1.5 py-0.5 rounded-[2px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A] font-bold">
                Foco {focalCenterPct.x}%, {focalCenterPct.y}%
              </span>
              <span>
                {zoom.toFixed(1)}× · {rotation}°
              </span>
            </div>
          </div>

          <div className="relative w-full h-[300px] sm:h-[360px] bg-[#2D1C15] overflow-hidden border border-[#2D1C15]/20">
            {imageSrc ? (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                aspect={aspectPreset.aspect}
                showGrid
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onRotationChange={setRotation}
                onCropComplete={handleCropComplete}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#FAF6EA]/85 gap-2">
                <Upload className="w-8 h-8 text-[#F0B41E]" />
                <p className="text-sm font-bold">Escolha uma foto para enquadrar</p>
                <p className="text-xs text-[#FAF6EA]/70 max-w-xs">
                  Use &quot;Carregar Foto&quot; ou &quot;Câmera&quot; acima para ajustar o corte em 1:1, 4:3 ou 9:16.
                </p>
              </div>
            )}
          </div>

          {/* Zoom + Rotate + Reset Controls */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Diminuir zoom"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center hover:bg-[#EFE7DC]"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                aria-label="Nível de zoom da foto"
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 accent-[#3E482A] h-2 cursor-pointer"
              />
              <button
                type="button"
                aria-label="Aumentar zoom"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center hover:bg-[#EFE7DC]"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCw className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Girar 90°</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                <span>Resetar</span>
              </button>
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className={`text-xs font-semibold px-3 py-2 rounded-lg border ${
                feedback.type === 'ok'
                  ? 'bg-[#EEF3EB] border-[#3E482A]/25 text-[#3E482A]'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              {feedback.text}
            </p>
          )}

          {showDownloadButton && (
            <div className="flex items-center justify-between gap-2 bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg px-2.5 py-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Formato de Exportação
              </span>
              <div className="inline-flex border border-[#2D1C15]/15 rounded-[3px] overflow-hidden">
                {(['jpeg', 'webp', 'png'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`min-h-[36px] px-2.5 text-[11px] font-bold uppercase transition-colors ${
                      exportFormat === fmt
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] text-[#2D1C15] hover:bg-[#F8F2EA]'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div
            className={`grid gap-2 ${
              onConfirmCropped && showDownloadButton ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {onConfirmCropped && (
              <button
                type="button"
                disabled={isExporting || !imageSrc || !croppedAreaPixels}
                onClick={() => void handleConfirm()}
                className="w-full min-h-[46px] px-4 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-55 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Check className="w-4 h-4 text-[#F0B41E] shrink-0" />
                <span>{isExporting ? 'Aplicando...' : confirmLabel}</span>
              </button>
            )}
            {showDownloadButton && (
              <button
                type="button"
                disabled={isExporting || !imageSrc || !croppedAreaPixels}
                onClick={() => void handleDownload()}
                className={`w-full min-h-[46px] px-4 rounded-[3px] disabled:opacity-55 text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors ${
                  onConfirmCropped
                    ? 'bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/20 text-[#2D1C15]'
                    : 'bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA]'
                }`}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {isExporting
                    ? 'Gerando...'
                    : `Baixar ${exportFormat.toUpperCase()} (${aspectPreset.targetWidth}×${aspectPreset.targetHeight})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {showMobilePreview && (
          <PreviewWindow
            previewDataUrl={previewDataUrl}
            aspectPreset={aspectPreset}
            captionTitle={activePresetItem?.label || captionTitle}
            captionSubtitle={captionSubtitle}
            priceLabel={activePresetItem?.priceLabel || priceLabel}
            isRendering={isRenderingPreview}
            defaultPlatform={defaultPlatform}
          />
        )}
      </div>

      {showMobilePreview && imageSrc && (
        <ResizePreview
          originalSrc={imageSrc}
          croppedSrc={previewDataUrl}
          autoFit={autoFit}
          targetAspect={aspectPreset.aspect}
          preservationSummary={`Ponto focal preservado em (${focalCenterPct.x}%, ${focalCenterPct.y}%) · ${aspectPreset.shortLabel}`}
          onConfirmResize={onConfirmCropped ? () => void handleConfirm() : undefined}
          confirmLabel={confirmLabel}
          confirmDisabled={isExporting || !imageSrc || !croppedAreaPixels}
          isConfirming={isExporting}
        />
      )}
    </div>
  );
};

export default CropperUI;

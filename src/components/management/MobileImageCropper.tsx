import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  RotateCcw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MobileAspectPreset,
  MobileAspectRatioKey,
  computeSimpleCropArea,
  getMobileAspectPreset,
  renderCroppedImageDataUrl,
  renderSimpleCroppedBlob,
} from '../../utils/imageCropUtils';
import { AspectRatioSelector } from './AspectRatioSelector';

export interface MobileImageCropperProps {
  initialImageSrc?: string;
  initialAspectRatio?: MobileAspectRatioKey;
  allowedRatios?: MobileAspectRatioKey[];
  presetImages?: { id: string; label: string; src: string }[];
  captionTitle?: string;
  captionSubtitle?: string;
  confirmLabel?: string;
  onConfirmCropped?: (dataUrl: string, preset: MobileAspectPreset) => void;
  showDownloadButton?: boolean;
  fileNamePrefix?: string;
}

type FocusPresetKey = 'center' | 'top' | 'bottom' | 'left' | 'right';

const FOCUS_PRESETS: { key: FocusPresetKey; label: string; x: number; y: number }[] = [
  { key: 'center', label: 'Centro', x: 50, y: 50 },
  { key: 'top', label: 'Topo', x: 50, y: 0 },
  { key: 'bottom', label: 'Base', x: 50, y: 100 },
  { key: 'left', label: 'Esquerda', x: 0, y: 50 },
  { key: 'right', label: 'Direita', x: 100, y: 50 },
];

export const MobileImageCropper: React.FC<MobileImageCropperProps> = ({
  initialImageSrc = '',
  initialAspectRatio = '4:3',
  allowedRatios,
  presetImages,
  confirmLabel = 'Usar Imagem Recortada',
  onConfirmCropped,
  showDownloadButton = true,
  fileNamePrefix = 'farofa-mobile-recorte',
}) => {
  const [imageSrc, setImageSrc] = useState<string>(initialImageSrc);
  const [selectedRatio, setSelectedRatio] = useState<MobileAspectRatioKey>(initialAspectRatio);
  const [focusKey, setFocusKey] = useState<FocusPresetKey>('center');
  const [zoom, setZoom] = useState<number>(1);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const objectUrlRef = useRef<string | null>(null);

  const aspectPreset = getMobileAspectPreset(selectedRatio);
  const activeFocus =
    FOCUS_PRESETS.find((preset) => preset.key === focusKey) || FOCUS_PRESETS[0];

  useEffect(() => {
    if (initialImageSrc) {
      setImageSrc(initialImageSrc);
      setFocusKey('center');
      setZoom(1);
    }
  }, [initialImageSrc]);

  useEffect(() => {
    setSelectedRatio(initialAspectRatio);
  }, [initialAspectRatio]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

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
    setNaturalSize(null);
    setFocusKey('center');
    setZoom(1);
    setFeedback(null);
  };

  const handleReset = () => {
    setFocusKey('center');
    setZoom(1);
    setFeedback(null);
  };

  const handleDownload = async () => {
    if (!imageSrc) {
      setFeedback({ type: 'err', text: 'Escolha uma foto antes de baixar.' });
      return;
    }
    setIsExporting(true);
    setFeedback(null);
    try {
      const rendered = await renderSimpleCroppedBlob({
        imageSrc,
        targetWidth: aspectPreset.targetWidth,
        targetHeight: aspectPreset.targetHeight,
        focusX: activeFocus.x,
        focusY: activeFocus.y,
        zoom,
      });

      const blobUrl = URL.createObjectURL(rendered.blob);
      const ratioSlug = aspectPreset.key.replace(':', 'x');
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${fileNamePrefix}-${ratioSlug}-${rendered.width}x${rendered.height}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);

      setFeedback({
        type: 'ok',
        text: `Foto salva em ${rendered.width}×${rendered.height}px (${rendered.approxKb} KB)!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível salvar a imagem.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirm = async () => {
    if (!onConfirmCropped || !imageSrc) {
      setFeedback({ type: 'err', text: 'Escolha uma foto antes de confirmar.' });
      return;
    }
    setIsExporting(true);
    setFeedback(null);
    try {
      const natW = naturalSize?.w || aspectPreset.targetWidth;
      const natH = naturalSize?.h || aspectPreset.targetHeight;
      const cropPixels = computeSimpleCropArea({
        naturalWidth: natW,
        naturalHeight: natH,
        targetAspect: aspectPreset.aspect,
        focusX: activeFocus.x,
        focusY: activeFocus.y,
        zoom,
      });
      const rendered = await renderCroppedImageDataUrl({
        imageSrc,
        croppedAreaPixels: cropPixels,
        targetWidth: aspectPreset.targetWidth,
        targetHeight: aspectPreset.targetHeight,
        rotation: 0,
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

  // Comfortable responsive width cap per aspect ratio so tall ratios (9:16, 3:4) never stretch excessively
  const previewMaxWidthClass =
    selectedRatio === '9:16'
      ? 'max-w-[240px]'
      : selectedRatio === '3:4'
        ? 'max-w-[300px]'
        : selectedRatio === '1:1'
          ? 'max-w-[340px]'
          : 'max-w-[460px]';

  return (
    <div className="space-y-4">
      {/* Step 1: Upload or Pick Store Art */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="min-h-[44px] px-3.5 py-2 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[#F0B41E] shrink-0" />
            <span>Enviar Foto do Celular / PC</span>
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
        </div>

        {presetImages && presetImages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Ou usar arte da loja:
            </span>
            {presetImages.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setImageSrc(item.src);
                  setNaturalSize(null);
                  setFocusKey('center');
                  setZoom(1);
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

      {/* Step 2: Aspect Ratio Selector */}
      <AspectRatioSelector
        selectedRatio={selectedRatio}
        allowedRatios={allowedRatios}
        onSelectRatio={(preset) => {
          setSelectedRatio(preset.key);
          setFeedback(null);
        }}
      />

      {/* Step 3: Ultra-lightweight CSS-only Preview + Simple Controls */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 sm:p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
            Prévia &amp; Enquadramento Simples
          </p>
          <span className="text-[11px] font-mono text-[#6B4D3E]">
            {aspectPreset.shortLabel} · Foco {activeFocus.label} · Zoom {zoom.toFixed(1)}×
          </span>
        </div>

        {/* Pure CSS preview frame — zero real-time canvas rendering */}
        <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-3 sm:p-4 flex items-center justify-center">
          <div
            className={`w-full ${previewMaxWidthClass} ${aspectPreset.aspectClass} overflow-hidden border border-[#2D1C15]/20 relative bg-[#2D1C15]`}
          >
            {imageSrc ? (
              <img
                src={imageSrc}
                alt="Prévia da foto enquadrada"
                decoding="async"
                onLoad={(e) => {
                  const el = e.currentTarget;
                  if (el.naturalWidth && el.naturalHeight) {
                    setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                  }
                }}
                style={{
                  objectPosition: `${activeFocus.x}% ${activeFocus.y}%`,
                  transformOrigin: `${activeFocus.x}% ${activeFocus.y}%`,
                  transform: zoom === 1 ? undefined : `scale(${zoom})`,
                }}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center text-[#FAF6EA]/85 gap-2">
                <Upload className="w-7 h-7 text-[#F0B41E]" />
                <p className="text-sm font-bold">Nenhuma foto selecionada</p>
                <p className="text-xs text-[#FAF6EA]/75 max-w-xs">
                  Toque em &quot;Enviar Foto do Celular / PC&quot; acima para enquadrar sem travar.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Simple Focus Position Buttons (Zero drag-loop lag) */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Posição do Enquadramento
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {FOCUS_PRESETS.map((preset) => {
              const isSelected = preset.key === focusKey;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setFocusKey(preset.key)}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-[3px] border text-xs font-bold uppercase tracking-wider transition-colors ${
                    isSelected
                      ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                      : 'bg-[#FAF6EA] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE7DC]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Simple Lightweight Zoom + Reset */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Zoom Leve
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] px-2.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
              <span>Resetar</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Diminuir zoom"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
              className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center hover:bg-[#EFE7DC]"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={1}
              max={2}
              step={0.05}
              value={zoom}
              aria-label="Ajustar zoom da imagem"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#3E482A] h-2 cursor-pointer"
            />
            <button
              type="button"
              aria-label="Aumentar zoom"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
              className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center hover:bg-[#EFE7DC]"
            >
              <ZoomIn className="w-4 h-4" />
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

        {/* Action Buttons (Canvas runs ONLY when clicked) */}
        <div
          className={`grid gap-2 ${
            onConfirmCropped && showDownloadButton ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {onConfirmCropped && (
            <button
              type="button"
              disabled={isExporting || !imageSrc}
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
              disabled={isExporting || !imageSrc}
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
                  ? 'Salvando...'
                  : `Baixar Foto (${aspectPreset.targetWidth}×${aspectPreset.targetHeight})`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MobileImageCropper;

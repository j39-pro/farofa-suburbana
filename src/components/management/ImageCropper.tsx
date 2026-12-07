import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crop,
  Download,
  Move,
  RotateCcw,
  RotateCw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MobileAspectPreset,
  MobileAspectRatioKey,
  getMobileAspectPreset,
} from '../../utils/imageCropUtils';
import { computeAdaptiveImageBudget } from '../../services/adaptiveImagePipeline';
import { ResizePreview } from './ResizePreview';

const DEFAULT_RATIOS: MobileAspectRatioKey[] = ['1:1', '4:3', '3:4', '9:16'];
const STAGE_WIDTH = 440;
const STAGE_HEIGHT = 320;

export interface ImageCropperProps {
  initialImageSrc?: string;
  initialAspectRatio?: MobileAspectRatioKey;
  allowedRatios?: MobileAspectRatioKey[];
  presetImages?: { id: string; label: string; src: string; priceLabel?: string }[];
  confirmLabel?: string;
  fileNamePrefix?: string;
  onSaveCropped?: (
    dataUrl: string,
    meta: {
      preset: MobileAspectPreset;
      autoFit: boolean;
      width: number;
      height: number;
      approxKb: number;
    }
  ) => void;
  showResizePreview?: boolean;
  showDownloadButton?: boolean;
}

interface OffsetPoint {
  x: number;
  y: number;
}

/**
 * Canvas-Based ImageCropper with:
 * - Interactive HTML5 Canvas drag/pan, zoom, and 90° rotation
 * - Mobile aspect-ratio selection (1:1, 4:3, 3:4, 9:16)
 * - Auto-Fit toggle switch (intelligent aspect-ratio preservation ON/OFF)
 * - Real-time side-by-side ResizePreview tailored to the user's current viewport
 */
export const ImageCropper: React.FC<ImageCropperProps> = ({
  initialImageSrc = '',
  initialAspectRatio = '4:3',
  allowedRatios = DEFAULT_RATIOS,
  presetImages,
  confirmLabel = 'Salvar Imagem Recortada',
  fileNamePrefix = 'farofa-prato',
  onSaveCropped,
  showResizePreview = true,
  showDownloadButton = true,
}) => {
  const effectiveRatios = allowedRatios.length > 0 ? allowedRatios : DEFAULT_RATIOS;

  const [imageSrc, setImageSrc] = useState<string>(initialImageSrc);
  const [selectedRatio, setSelectedRatio] = useState<MobileAspectRatioKey>(
    effectiveRatios.includes(initialAspectRatio) ? initialAspectRatio : effectiveRatios[0]
  );
  const [autoFit, setAutoFit] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [offset, setOffset] = useState<OffsetPoint>({ x: 0, y: 0 });
  const [liveCroppedUrl, setLiveCroppedUrl] = useState<string | null>(null);
  const [liveMeta, setLiveMeta] = useState<{
    width: number;
    height: number;
    approxKb: number;
  } | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const aspectPreset = getMobileAspectPreset(selectedRatio);

  // Sync external initialImageSrc changes
  useEffect(() => {
    if (initialImageSrc) {
      setImageSrc(initialImageSrc);
      setOffset({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
    }
  }, [initialImageSrc]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (previewTimerRef.current !== null) window.clearTimeout(previewTimerRef.current);
    };
  }, []);

  // Load bitmap image whenever imageSrc changes
  useEffect(() => {
    if (!imageSrc) {
      setLoadedImage(null);
      setLiveCroppedUrl(null);
      setLiveMeta(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setLoadedImage(img);
        setFeedback(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImage(null);
        setFeedback({ type: 'err', text: 'Não foi possível carregar a imagem selecionada.' });
      }
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  // Calculate the centered crop frame rectangle inside the interactive Canvas stage
  const getCropFrameRect = useCallback(() => {
    const pad = 20;
    const maxW = STAGE_WIDTH - pad * 2;
    const maxH = STAGE_HEIGHT - pad * 2;
    let frameW = maxW;
    let frameH = frameW / aspectPreset.aspect;
    if (frameH > maxH) {
      frameH = maxH;
      frameW = frameH * aspectPreset.aspect;
    }
    const frameX = (STAGE_WIDTH - frameW) / 2;
    const frameY = (STAGE_HEIGHT - frameH) / 2;
    return { frameX, frameY, frameW, frameH };
  }, [aspectPreset.aspect]);

  // Draw the interactive Canvas stage (photo + darkened outer mask + crisp rule-of-thirds frame)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.fillStyle = '#2D1C15';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    const { frameX, frameY, frameW, frameH } = getCropFrameRect();

    if (loadedImage) {
      const natW = loadedImage.naturalWidth || loadedImage.width;
      const natH = loadedImage.naturalHeight || loadedImage.height;
      const isSwapped = rotation % 180 !== 0;
      const effW = isSwapped ? natH : natW;
      const effH = isSwapped ? natW : natH;

      const baseScale = autoFit
        ? Math.max(frameW / effW, frameH / effH)
        : Math.min(frameW / effW, frameH / effH);

      const drawScale = baseScale * zoom;

      ctx.save();
      ctx.translate(STAGE_WIDTH / 2 + offset.x, STAGE_HEIGHT / 2 + offset.y);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (autoFit) {
        ctx.drawImage(
          loadedImage,
          (-natW * drawScale) / 2,
          (-natH * drawScale) / 2,
          natW * drawScale,
          natH * drawScale
        );
      } else {
        // Direct stretch-fit preview when Auto-Fit is OFF
        ctx.drawImage(
          loadedImage,
          (-frameW * zoom) / 2,
          (-frameH * zoom) / 2,
          frameW * zoom,
          frameH * zoom
        );
      }
      ctx.restore();
    }

    // Dim area outside the crop frame
    ctx.save();
    ctx.fillStyle = 'rgba(45, 28, 21, 0.56)';
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.rect(frameX, frameY, frameW, frameH);
    ctx.fill('evenodd');
    ctx.restore();

    // Rule-of-thirds grid inside frame
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 246, 234, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i += 1) {
      const gx = frameX + (frameW * i) / 3;
      const gy = frameY + (frameH * i) / 3;
      ctx.beginPath();
      ctx.moveTo(gx, frameY);
      ctx.lineTo(gx, frameY + frameH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(frameX, gy);
      ctx.lineTo(frameX + frameW, gy);
      ctx.stroke();
    }

    // Crisp crop border
    ctx.strokeStyle = '#F0B41E';
    ctx.lineWidth = 2;
    ctx.strokeRect(frameX, frameY, frameW, frameH);
    ctx.restore();
  }, [loadedImage, zoom, rotation, offset, autoFit, getCropFrameRect]);

  // Render exact cropped output via an offscreen HTML5 Canvas
  const renderOutputCanvas = useCallback(
    (mode: 'preview' | 'save' | 'download') => {
      if (!loadedImage) return null;

      const { frameX, frameY, frameW, frameH } = getCropFrameRect();
      const natW = loadedImage.naturalWidth || loadedImage.width;
      const natH = loadedImage.naturalHeight || loadedImage.height;
      const isSwapped = rotation % 180 !== 0;
      const effW = isSwapped ? natH : natW;
      const effH = isSwapped ? natW : natH;

      const budget = computeAdaptiveImageBudget('card', undefined, autoFit);
      const outW =
        mode === 'download'
          ? aspectPreset.targetWidth
          : mode === 'save'
            ? Math.min(aspectPreset.targetWidth, Math.max(640, budget.targetWidthPx))
            : Math.min(540, aspectPreset.targetWidth);
      const outH = Math.max(80, Math.round(outW / aspectPreset.aspect));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#FBF7F0';
      ctx.fillRect(0, 0, outW, outH);

      const scaleToOut = outW / frameW;
      const baseScale = autoFit
        ? Math.max(frameW / effW, frameH / effH)
        : Math.min(frameW / effW, frameH / effH);
      const drawScale = baseScale * zoom;

      ctx.save();
      ctx.translate(
        (STAGE_WIDTH / 2 + offset.x - frameX) * scaleToOut,
        (STAGE_HEIGHT / 2 + offset.y - frameY) * scaleToOut
      );
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (autoFit) {
        ctx.drawImage(
          loadedImage,
          (-natW * drawScale * scaleToOut) / 2,
          (-natH * drawScale * scaleToOut) / 2,
          natW * drawScale * scaleToOut,
          natH * drawScale * scaleToOut
        );
      } else {
        ctx.drawImage(
          loadedImage,
          (-outW * zoom) / 2,
          (-outH * zoom) / 2,
          outW * zoom,
          outH * zoom
        );
      }
      ctx.restore();

      const quality = mode === 'download' ? 0.9 : mode === 'save' ? 0.8 : 0.72;
      const mime = budget.format === 'webp' && mode !== 'download' ? 'image/webp' : 'image/jpeg';
      let dataUrl = outCanvas.toDataURL(mime, quality);

      // Keep Firestore payload safely below 420 KB when saving
      if (mode === 'save' && dataUrl.length > 420_000) {
        dataUrl = outCanvas.toDataURL('image/jpeg', 0.68);
      }

      const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
      return { dataUrl, width: outW, height: outH, approxKb };
    },
    [loadedImage, getCropFrameRect, rotation, autoFit, aspectPreset, zoom, offset]
  );

  // Debounced live cropped preview output for ResizePreview
  useEffect(() => {
    if (!loadedImage) {
      setLiveCroppedUrl(null);
      setLiveMeta(null);
      return;
    }
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
    }
    previewTimerRef.current = window.setTimeout(() => {
      const rendered = renderOutputCanvas('preview');
      if (rendered) {
        setLiveCroppedUrl(rendered.dataUrl);
        setLiveMeta({
          width: rendered.width,
          height: rendered.height,
          approxKb: rendered.approxKb,
        });
      }
    }, 80);

    return () => {
      if (previewTimerRef.current !== null) {
        window.clearTimeout(previewTimerRef.current);
      }
    };
  }, [loadedImage, renderOutputCanvas]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragStartRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ratioX = STAGE_WIDTH / Math.max(1, rect.width);
    const ratioY = STAGE_HEIGHT / Math.max(1, rect.height);
    const dx = (e.clientX - dragStartRef.current.pointerX) * ratioX;
    const dy = (e.clientY - dragStartRef.current.pointerY) * ratioY;
    setOffset({
      x: Math.max(-280, Math.min(280, dragStartRef.current.startX + dx)),
      y: Math.max(-280, Math.min(280, dragStartRef.current.startY + dy)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Envie uma foto válida (JPG, PNG ou WebP).' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'A foto excede o limite de 15 MB.' });
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setImageSrc(nextUrl);
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFeedback(null);
  };

  const handleReset = () => {
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFeedback(null);
  };

  const handleSave = () => {
    if (!onSaveCropped || !loadedImage) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const rendered = renderOutputCanvas('save');
      if (!rendered) {
        setFeedback({ type: 'err', text: 'Não foi possível gerar o recorte no Canvas.' });
        return;
      }
      onSaveCropped(rendered.dataUrl, {
        preset: aspectPreset,
        autoFit,
        width: rendered.width,
        height: rendered.height,
        approxKb: rendered.approxKb,
      });
      setFeedback({
        type: 'ok',
        text: `Imagem salva em ${rendered.width}×${rendered.height}px (~${rendered.approxKb} KB).`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Erro ao exportar recorte.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = () => {
    if (!loadedImage) return;
    const rendered = renderOutputCanvas('download');
    if (!rendered) {
      setFeedback({ type: 'err', text: 'Selecione uma imagem antes de baixar.' });
      return;
    }
    const slug = aspectPreset.key.replace(':', 'x');
    const link = document.createElement('a');
    link.href = rendered.dataUrl;
    link.download = `${fileNamePrefix}-${slug}-${rendered.width}x${rendered.height}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setFeedback({
      type: 'ok',
      text: `Download concluído (${rendered.width}×${rendered.height}px · ~${rendered.approxKb} KB).`,
    });
  };

  return (
    <div className="space-y-3.5 font-brand-sans">
      {/* Top Upload + Camera + Auto-Fit Toggle Switch */}
      <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="min-h-[44px] px-3.5 py-2 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[#F0B41E] shrink-0" />
            <span>Enviar Foto</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                handleFilePick(e.target.files?.[0]);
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
                handleFilePick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Auto-Fit Intelligent Aspect-Ratio Preservation Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={autoFit}
          onClick={() => setAutoFit((prev) => !prev)}
          className="min-h-[44px] px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] flex items-center justify-between gap-3 text-left transition-colors"
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#2D1C15] leading-tight">
              Auto-Fit ({autoFit ? 'Ligado' : 'Desligado'})
            </p>
            <p className="text-[10px] text-[#6B4D3E] leading-tight truncate">
              {autoFit
                ? 'Preserva proporção inteligente sem esticar'
                : 'Preenchimento livre nas dimensões alvo'}
            </p>
          </div>
          <span
            aria-hidden="true"
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              autoFit ? 'bg-[#3E482A] justify-end' : 'bg-[#2D1C15]/25 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-[#FFFFFF] shadow-sm block" />
          </span>
        </button>
      </div>

      {/* Optional Store Dish Presets */}
      {presetImages && presetImages.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mr-1">
            Pratos:
          </span>
          {presetImages.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setImageSrc(item.src);
                setOffset({ x: 0, y: 0 });
                setZoom(1);
                setRotation(0);
              }}
              className={`min-h-[40px] px-2.5 rounded-[3px] border text-[11px] font-semibold transition-colors ${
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

      {/* Aspect Ratio Selector */}
      <div
        role="radiogroup"
        aria-label="Selecionar proporção do recorte Canvas"
        className={`grid gap-2 ${
          effectiveRatios.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {effectiveRatios.map((ratioKey) => {
          const preset = getMobileAspectPreset(ratioKey);
          const selected = selectedRatio === ratioKey;
          return (
            <button
              key={ratioKey}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                setSelectedRatio(ratioKey);
                setOffset({ x: 0, y: 0 });
              }}
              className={`min-h-[44px] px-3 py-1.5 rounded-[3px] border text-left transition-colors flex flex-col justify-center ${
                selected
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
              }`}
            >
              <span className="text-xs font-extrabold leading-tight truncate">
                {preset.shortLabel}
              </span>
              <span
                className={`text-[10px] leading-tight truncate ${
                  selected ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                }`}
              >
                {preset.usage}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Canvas Crop Stage */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold uppercase tracking-wider text-[#2D1C15] inline-flex items-center gap-1.5">
            <Crop className="w-4 h-4 text-[#3E482A]" />
            <span>Recorte Canvas Interativo</span>
          </span>
          <span className="font-mono tabular-nums text-[11px] text-[#6B4D3E] inline-flex items-center gap-1">
            <Move className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>
              Arraste · {zoom.toFixed(2)}× · {rotation}°
              {liveMeta ? ` · ~${liveMeta.approxKb} KB` : ''}
            </span>
          </span>
        </div>

        <div className="w-full flex justify-center bg-[#2D1C15] border border-[#2D1C15]/20 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={STAGE_WIDTH}
            height={STAGE_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            aria-label="Área de recorte interativo da imagem no Canvas"
            className="w-full max-w-[440px] h-auto touch-none cursor-grab active:cursor-grabbing block"
          />
        </div>

        {/* Zoom + Rotate + Reset */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Diminuir zoom"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center hover:bg-[#EFE7DC]"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={0.6}
              max={3}
              step={0.05}
              value={zoom}
              aria-label="Zoom do recorte Canvas"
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
              className="min-h-[44px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
            >
              <RotateCw className="w-4 h-4 text-[#3E482A]" />
              <span>Girar 90°</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-[#6B4D3E]" />
              <span>Centralizar</span>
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

        {/* Save / Download Actions */}
        <div
          className={`grid gap-2 ${
            onSaveCropped && showDownloadButton ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {onSaveCropped && (
            <button
              type="button"
              disabled={isSaving || !loadedImage}
              onClick={handleSave}
              className="btn-quiet-primary min-h-[46px] px-4 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4 text-[#F0B41E]" />
              <span>{isSaving ? 'Salvando...' : confirmLabel}</span>
            </button>
          )}
          {showDownloadButton && (
            <button
              type="button"
              disabled={!loadedImage}
              onClick={handleDownload}
              className={`min-h-[46px] px-4 rounded-[3px] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors ${
                onSaveCropped
                  ? 'bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/20 text-[#2D1C15]'
                  : 'bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA]'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>
                Baixar ({aspectPreset.targetWidth}×{aspectPreset.targetHeight})
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Real-time Side-by-Side ResizePreview */}
      {showResizePreview && (
        <ResizePreview
          originalSrc={imageSrc}
          croppedSrc={liveCroppedUrl}
          autoFit={autoFit}
          targetAspect={aspectPreset.aspect}
          preservationSummary={
            autoFit
              ? 'Auto-Fit ativo: proporção preservada antes de confirmar'
              : 'Recorte direto no quadro alvo'
          }
          onConfirmResize={onSaveCropped ? handleSave : undefined}
          confirmLabel={confirmLabel}
          confirmDisabled={!loadedImage}
          isConfirming={isSaving}
        />
      )}
    </div>
  );
};

export default ImageCropper;

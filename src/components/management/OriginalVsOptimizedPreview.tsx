import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Columns2,
  Crop,
  Eye,
  Gauge,
  Grid3X3,
  HardDrive,
  SlidersHorizontal,
  ZoomIn,
} from 'lucide-react';
import { AspectRatioValidationResult } from '../../utils/imageUploadPreprocessor';
import { SsimComparisonResult, computeImageSsim } from '../../utils/imageSsim';

export interface ImageCompareSideMeta {
  width: number;
  height: number;
  bytesOrKbLabel: string;
  formatLabel?: string;
}

export interface OriginalVsOptimizedPreviewProps {
  originalSrc: string;
  optimizedSrc: string;
  originalMeta?: ImageCompareSideMeta | null;
  optimizedMeta?: ImageCompareSideMeta | null;
  savingsPercent?: number | null;
  aspectValidation?: AspectRatioValidationResult | null;
  /** True when the optimized image was served directly from IndexedDB local cache */
  fromCache?: boolean;
  title?: string;
  /** Optional trigger to open the fixed-ratio react-easy-crop editor */
  onOpenCropper?: () => void;
  /** Optional explicit Firestore save confirmation action */
  onConfirmSave?: () => void;
  confirmLabel?: string;
  isSaving?: boolean;
  confirmDisabled?: boolean;
}

type CompareViewMode = 'side_by_side' | 'curtain';

function ratioLabelFromDims(w: number, h: number): string {
  if (!w || !h) return '--';
  const r = w / h;
  if (Math.abs(r - 1) <= 0.05) return '1:1';
  if (Math.abs(r - 4 / 3) <= 0.06) return '4:3';
  if (Math.abs(r - 3 / 4) <= 0.06) return '3:4';
  if (Math.abs(r - 16 / 9) <= 0.08) return '16:9';
  if (Math.abs(r - 9 / 16) <= 0.05) return '9:16';
  return `${r.toFixed(2)}:1`;
}

/**
 * Side-by-side & interactive curtain visual quality inspector (Original vs. Otimizada)
 * for the Admin Panel. Includes a live Structural Similarity Index (SSIM) meter so
 * managers can quantify structural preservation vs. degradation before saving to Firestore.
 */
export const OriginalVsOptimizedPreview: React.FC<OriginalVsOptimizedPreviewProps> = ({
  originalSrc,
  optimizedSrc,
  originalMeta,
  optimizedMeta,
  savingsPercent = null,
  aspectValidation = null,
  fromCache = false,
  title = 'Comparação de Qualidade · Original vs. Otimizada',
  onOpenCropper,
  onConfirmSave,
  confirmLabel = 'Confirmar Qualidade e Salvar no Firestore',
  isSaving = false,
  confirmDisabled = false,
}) => {
  const [viewMode, setViewMode] = useState<CompareViewMode>('side_by_side');
  const [curtainPct, setCurtainPct] = useState<number>(50);
  const [zoom2x, setZoom2x] = useState<boolean>(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [showGuides, setShowGuides] = useState(false);
  const [qualityApproved, setQualityApproved] = useState(false);
  const [measuredOriginal, setMeasuredOriginal] = useState<{ w: number; h: number } | null>(null);
  const [measuredOptimized, setMeasuredOptimized] = useState<{ w: number; h: number } | null>(null);
  const [ssimResult, setSsimResult] = useState<SsimComparisonResult | null>(null);
  const [computingSsim, setComputingSsim] = useState<boolean>(false);

  useEffect(() => {
    setQualityApproved(false);
  }, [originalSrc, optimizedSrc]);

  // Compute real luminance SSIM whenever original & optimized images change
  useEffect(() => {
    if (!originalSrc || !optimizedSrc) {
      setSsimResult(null);
      setComputingSsim(false);
      return;
    }
    let cancelled = false;
    setComputingSsim(true);
    const timer = window.setTimeout(() => {
      void computeImageSsim(originalSrc, optimizedSrc)
        .then((res) => {
          if (!cancelled) {
            setSsimResult(res);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setComputingSsim(false);
          }
        });
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [originalSrc, optimizedSrc]);

  useEffect(() => {
    if (!originalSrc || originalMeta) {
      setMeasuredOriginal(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setMeasuredOriginal({
          w: img.naturalWidth || img.width,
          h: img.naturalHeight || img.height,
        });
      }
    };
    img.src = originalSrc;
    return () => {
      cancelled = true;
    };
  }, [originalSrc, originalMeta]);

  useEffect(() => {
    if (!optimizedSrc || optimizedMeta) {
      setMeasuredOptimized(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setMeasuredOptimized({
          w: img.naturalWidth || img.width,
          h: img.naturalHeight || img.height,
        });
      }
    };
    img.src = optimizedSrc;
    return () => {
      cancelled = true;
    };
  }, [optimizedSrc, optimizedMeta]);

  const origW = originalMeta?.width ?? measuredOriginal?.w ?? 0;
  const origH = originalMeta?.height ?? measuredOriginal?.h ?? 0;
  const optW = optimizedMeta?.width ?? measuredOptimized?.w ?? 0;
  const optH = optimizedMeta?.height ?? measuredOptimized?.h ?? 0;

  const handleZoomPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoom2x) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const zoomClassName = zoom2x
    ? 'scale-[2] transition-transform duration-100'
    : 'scale-100 transition-transform duration-150';

  const ssimBarColor =
    !ssimResult
      ? 'bg-[#3E482A]'
      : ssimResult.tier === 'excelente' || ssimResult.tier === 'muito_boa'
        ? 'bg-[#3E482A]'
        : ssimResult.tier === 'aceitavel'
          ? 'bg-[#D97706]'
          : 'bg-[#DC2626]';

  const ssimTextTone =
    !ssimResult
      ? 'text-[#3E482A]'
      : ssimResult.tier === 'excelente' || ssimResult.tier === 'muito_boa'
        ? 'text-[#3E482A]'
        : ssimResult.tier === 'aceitavel'
          ? 'text-[#9A6E00]'
          : 'text-[#B91C1C]';

  return (
    <section
      aria-label="Visualização lado a lado Original versus Otimizada"
      className="bg-[#FAF6EA] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3 font-brand-sans"
    >
      {/* Header & Inspection Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2.5">
        <div className="min-w-0 flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#3E482A] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
              {title}
            </h4>
            <p className="text-[11px] text-[#6B4D3E]">
              Compare nitidez, índice SSIM e peso WebP antes de gravar no Firestore.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Segmented Mode Switcher: Lado a Lado vs Cortina */}
          <div
            role="tablist"
            aria-label="Modo de comparação visual"
            className="inline-flex border border-[#2D1C15]/18 rounded-[3px] overflow-hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'side_by_side'}
              onClick={() => setViewMode('side_by_side')}
              className={`min-h-[44px] px-2.5 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'side_by_side'
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] text-[#2D1C15] hover:bg-[#F8F2EA]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Lado a Lado</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'curtain'}
              onClick={() => {
                setViewMode('curtain');
                setZoom2x(false);
              }}
              className={`min-h-[44px] px-2.5 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border-l border-[#2D1C15]/15 transition-colors ${
                viewMode === 'curtain'
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] text-[#2D1C15] hover:bg-[#F8F2EA]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cortina</span>
            </button>
          </div>

          {viewMode === 'side_by_side' && (
            <button
              type="button"
              aria-pressed={zoom2x}
              onClick={() => {
                setZoom2x((prev) => !prev);
                setZoomOrigin({ x: 50, y: 50 });
              }}
              className={`min-h-[44px] px-2.5 rounded-[3px] border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                zoom2x
                  ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
              }`}
            >
              <ZoomIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{zoom2x ? 'Zoom 2× Ativo' : 'Zoom 2×'}</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={showGuides}
            onClick={() => setShowGuides((prev) => !prev)}
            className={`min-h-[44px] px-2.5 rounded-[3px] border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              showGuides
                ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Guias</span>
          </button>

          {onOpenCropper && (
            <button
              type="button"
              onClick={onOpenCropper}
              className="min-h-[44px] px-2.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#3E482A]/35 text-[#3E482A] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Crop className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Recortar</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode 1: Side-by-Side Pure Food Photography Frames */}
      {viewMode === 'side_by_side' ? (
        <div className="space-y-1.5">
          {zoom2x && (
            <p className="text-[11px] text-[#3E482A] font-semibold">
              Passe o mouse (ou toque) sobre qualquer foto para inspecionar a nitidez sincronizada em 2×.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Original Panel */}
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                  Original
                </span>
                <span className="font-mono tabular-nums text-[#6B4D3E]">
                  {origW && origH ? `${origW}×${origH}px · ${ratioLabelFromDims(origW, origH)}` : 'Carregando...'}
                  {originalMeta?.bytesOrKbLabel ? ` · ${originalMeta.bytesOrKbLabel}` : ''}
                </span>
              </div>

              <div
                onMouseMove={handleZoomPointerMove}
                className={`relative w-full h-52 sm:h-60 bg-[#F8F2EA] border border-[#2D1C15]/10 overflow-hidden flex items-center justify-center ${
                  zoom2x ? 'cursor-crosshair' : ''
                }`}
              >
                {originalSrc ? (
                  <img
                    src={originalSrc}
                    alt="Imagem original enviada pelo gestor"
                    referrerPolicy="no-referrer"
                    style={
                      zoom2x
                        ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                        : undefined
                    }
                    className={`w-full h-full object-contain rounded-none ${zoomClassName}`}
                  />
                ) : (
                  <span className="text-xs text-[#6B4D3E]">Sem imagem original</span>
                )}
                {showGuides && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                    <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-[#F0B41E]/85" />
                    <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-[#F0B41E]/85" />
                    <div className="absolute inset-y-0 left-1/3 border-l border-dashed border-[#F0B41E]/85" />
                    <div className="absolute inset-y-0 left-2/3 border-l border-dashed border-[#F0B41E]/85" />
                  </div>
                )}
              </div>
            </div>

            {/* Optimized WebP Panel */}
            <div className="bg-[#FFFFFF] border border-[#3E482A]/30 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-extrabold uppercase tracking-wider text-[#3E482A]">
                  Otimizada ({optimizedMeta?.formatLabel || 'WebP'})
                </span>
                <span className="font-mono tabular-nums font-bold text-[#3E482A]">
                  {optW && optH ? `${optW}×${optH}px · ${ratioLabelFromDims(optW, optH)}` : 'Processando...'}
                  {optimizedMeta?.bytesOrKbLabel ? ` · ${optimizedMeta.bytesOrKbLabel}` : ''}
                </span>
              </div>

              <div
                onMouseMove={handleZoomPointerMove}
                className={`relative w-full h-52 sm:h-60 bg-[#F8F2EA] border border-[#3E482A]/20 overflow-hidden flex items-center justify-center ${
                  zoom2x ? 'cursor-crosshair' : ''
                }`}
              >
                {optimizedSrc ? (
                  <img
                    src={optimizedSrc}
                    alt="Versão otimizada pronta para o cardápio"
                    referrerPolicy="no-referrer"
                    style={
                      zoom2x
                        ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                        : undefined
                    }
                    className={`w-full h-full object-contain rounded-none ${zoomClassName}`}
                  />
                ) : (
                  <span className="text-xs text-[#6B4D3E]">Gerando versão otimizada...</span>
                )}
                {showGuides && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                    <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-[#F0B41E]/85" />
                    <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-[#F0B41E]/85" />
                    <div className="absolute inset-y-0 left-1/3 border-l border-dashed border-[#F0B41E]/85" />
                    <div className="absolute inset-y-0 left-2/3 border-l border-dashed border-[#F0B41E]/85" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mode 2: Interactive Split-Curtain Comparator */
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/15 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-mono tabular-nums text-[#6B4D3E]">
              <strong className="font-sans uppercase text-[#2D1C15]">Esquerda: Original</strong>{' '}
              ({origW && origH ? `${origW}×${origH}px` : '--'}
              {originalMeta?.bytesOrKbLabel ? ` · ${originalMeta.bytesOrKbLabel}` : ''})
            </span>
            <span className="font-mono tabular-nums text-[#3E482A] font-bold">
              <strong className="font-sans uppercase">
                Direita: Otimizada ({optimizedMeta?.formatLabel || 'WebP'})
              </strong>{' '}
              ({optW && optH ? `${optW}×${optH}px` : '--'}
              {optimizedMeta?.bytesOrKbLabel ? ` · ${optimizedMeta.bytesOrKbLabel}` : ''})
            </span>
          </div>

          <div className="relative w-full h-64 sm:h-80 bg-[#F8F2EA] border border-[#2D1C15]/12 overflow-hidden select-none">
            {optimizedSrc ? (
              <img
                src={optimizedSrc}
                alt="Versão otimizada WebP"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-contain rounded-none"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[#6B4D3E]">
                Gerando versão otimizada...
              </div>
            )}

            {originalSrc && (
              <div
                aria-hidden="true"
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - curtainPct}% 0 0)` }}
              >
                <img
                  src={originalSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-none"
                />
              </div>
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#2D1C15]"
              style={{ left: `${curtainPct}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-[3px] bg-[#2D1C15] text-[#F0B41E] border border-[#FAF6EA] flex items-center justify-center shadow-sm">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </div>
            </div>

            {showGuides && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-[#F0B41E]/85" />
                <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-[#F0B41E]/85" />
                <div className="absolute inset-y-0 left-1/3 border-l border-dashed border-[#F0B41E]/85" />
                <div className="absolute inset-y-0 left-2/3 border-l border-dashed border-[#F0B41E]/85" />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="compare-curtain-slider"
              className="text-[11px] font-bold text-[#6B4D3E] shrink-0"
            >
              Arraste a cortina ({curtainPct}%):
            </label>
            <input
              id="compare-curtain-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={curtainPct}
              onChange={(e) => setCurtainPct(Number(e.target.value))}
              className="w-full accent-[#3E482A] cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Simple SSIM (Structural Similarity Index) Fidelity Meter */}
      <div
        aria-label="Medidor de fidelidade estrutural SSIM"
        className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2D1C15]">
            <Gauge className="w-4 h-4 text-[#3E482A] shrink-0" aria-hidden="true" />
            <span>Medidor de Fidelidade Visual (SSIM)</span>
          </div>

          {computingSsim ? (
            <span className="text-[11px] font-mono tabular-nums text-[#6B4D3E]">
              Calculando fidelidade...
            </span>
          ) : ssimResult ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
              <span className={`font-bold ${ssimTextTone}`}>{ssimResult.tierLabel}</span>
              <span aria-hidden="true" className="text-[#6B4D3E]">
                ·
              </span>
              <span className="font-mono tabular-nums font-bold text-[#2D1C15]">
                SSIM {ssimResult.ssim.toFixed(3)} ({ssimResult.fidelityPercent.toFixed(1).replace('.', ',')}%)
              </span>
              <span aria-hidden="true" className="text-[#6B4D3E]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#6B4D3E]">
                Degradação {ssimResult.degradationPercent.toFixed(1).replace('.', ',')}%
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-[#6B4D3E]">
              Aguardando ambas as fotos para medição
            </span>
          )}
        </div>

        <div
          role="progressbar"
          aria-label="Índice SSIM de preservação visual"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={ssimResult ? Math.round(ssimResult.fidelityPercent) : 0}
          className="w-full h-2 bg-[#EFE7DC] rounded-full overflow-hidden"
        >
          <div
            className={`h-full transition-all duration-300 ${ssimBarColor}`}
            style={{
              width: `${ssimResult ? Math.max(4, Math.min(100, ssimResult.fidelityPercent)) : 0}%`,
            }}
          />
        </div>

        <p className="text-[11px] text-[#4F362B] leading-relaxed">
          {ssimResult
            ? ssimResult.plainExplanation
            : 'O índice SSIM compara luz, contraste e textura entre a foto original e a versão convertida (quanto mais próximo de 100%, menor a perda de qualidade).'}
        </p>
      </div>

      {/* Unboxed Clean Summary, Cache Hit Status & Aspect Validation */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4D3E] pt-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {typeof savingsPercent === 'number' && savingsPercent > 0 && (
            <span className="font-mono tabular-nums font-bold text-[#3E482A]">
              Economia: -{savingsPercent}% de peso
            </span>
          )}
          {fromCache && (
            <>
              {typeof savingsPercent === 'number' && savingsPercent > 0 && (
                <span aria-hidden="true">·</span>
              )}
              <span className="inline-flex items-center gap-1 font-semibold text-[#3E482A]">
                <HardDrive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Recuperada do cache local (IndexedDB) sem reprocessar</span>
              </span>
            </>
          )}
          {aspectValidation && (
            <>
              {(fromCache || (typeof savingsPercent === 'number' && savingsPercent > 0)) && (
                <span aria-hidden="true">·</span>
              )}
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  aspectValidation.severity === 'warning'
                    ? 'text-[#9A6E00]'
                    : 'text-[#3E482A]'
                }`}
              >
                {aspectValidation.severity === 'warning' ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{aspectValidation.message}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Explicit Quality Verification & Firestore Save Gate (when callback provided) */}
      {onConfirmSave && (
        <div className="pt-2 border-t border-[#2D1C15]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <label className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-[#2D1C15] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={qualityApproved}
              onChange={(e) => setQualityApproved(e.target.checked)}
              className="w-4 h-4 accent-[#3E482A] shrink-0"
            />
            <span>Conferi a qualidade visual e o índice SSIM antes de salvar</span>
          </label>

          <button
            type="button"
            disabled={confirmDisabled || isSaving || !optimizedSrc || !qualityApproved}
            onClick={onConfirmSave}
            className="btn-quiet-primary min-h-[44px] px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-45 shrink-0"
          >
            <CheckCircle2 className="w-4 h-4 text-[#F0B41E] shrink-0" aria-hidden="true" />
            <span>{isSaving ? 'Salvando no Firestore...' : confirmLabel}</span>
          </button>
        </div>
      )}
    </section>
  );
};

export default OriginalVsOptimizedPreview;

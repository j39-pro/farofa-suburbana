import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Grid3X3, MonitorSmartphone, SlidersHorizontal } from 'lucide-react';
import {
  AdaptiveImageResult,
  AdaptiveImageSlot,
  computeAdaptiveImageBudget,
  optimizeImageForViewport,
} from '../../services/adaptiveImagePipeline';

export interface CustomResizedPreviewMeta {
  width: number;
  height: number;
  approxKb: number;
  formatLabel?: string;
}

export interface ResizePreviewProps {
  /** Original (source) image URL or data URL */
  originalSrc: string;
  /** Optional cropped data URL to feed into the live viewport resizer */
  croppedSrc?: string | null;
  /** Optional exact resized output URL (skips viewport auto-resizer when provided, ideal for batch preview) */
  customResizedSrc?: string | null;
  /** Optional metadata for customResizedSrc */
  customResizedMeta?: CustomResizedPreviewMeta | null;
  /** Intelligent aspect-ratio preservation toggle */
  autoFit: boolean;
  /** Target aspect ratio (width/height) used when Auto-Fit is OFF */
  targetAspect?: number;
  /** Slot preset for adaptive width budgeting */
  slot?: AdaptiveImageSlot;
  /** Optional caption shown in the header */
  title?: string;
  /** Optional explicit verification & confirm action right inside the side-by-side preview */
  onConfirmResize?: () => void;
  confirmLabel?: string;
  confirmDisabled?: boolean;
  isConfirming?: boolean;
  /** Optional label describing preservation status */
  preservationSummary?: string;
}

function formatRatioText(w: number, h: number): string {
  if (!w || !h) return '--';
  const ratio = w / h;
  if (Math.abs(ratio - 1) < 0.04) return '1:1';
  if (Math.abs(ratio - 4 / 3) < 0.05) return '4:3';
  if (Math.abs(ratio - 3 / 4) < 0.05) return '3:4';
  if (Math.abs(ratio - 16 / 9) < 0.06) return '16:9';
  if (Math.abs(ratio - 9 / 16) < 0.04) return '9:16';
  return `${ratio.toFixed(2)}:1`;
}

/**
 * Real-time side-by-side comparison of the Original image and the
 * Resized/Cropped version, with toggleable rule-of-thirds & safe-zone guides
 * so operators verify design element preservation before confirming the resize.
 */
export const ResizePreview: React.FC<ResizePreviewProps> = ({
  originalSrc,
  croppedSrc,
  customResizedSrc,
  customResizedMeta,
  autoFit,
  targetAspect = 4 / 3,
  slot = 'card',
  title = 'Comparação Lado a Lado · Original × Redimensionada',
  onConfirmResize,
  confirmLabel = 'Confirmar Redimensionamento',
  confirmDisabled = false,
  isConfirming = false,
  preservationSummary,
}) => {
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 390
  );
  const [originalDims, setOriginalDims] = useState<{
    width: number;
    height: number;
    approxKb: number;
  } | null>(null);
  const [resizedResult, setResizedResult] = useState<AdaptiveImageResult | null>(null);
  const [processing, setProcessing] = useState<boolean>(false);
  const [showPreservationGuides, setShowPreservationGuides] = useState<boolean>(true);
  const [verifiedChecked, setVerifiedChecked] = useState<boolean>(false);

  // Listen to real viewport resize events so ResizePreview reflects live screen width
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const handleResize = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        setViewportWidth(window.innerWidth || 390);
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Reset verification check when source changes
  useEffect(() => {
    setVerifiedChecked(false);
  }, [originalSrc, croppedSrc, customResizedSrc]);

  // Measure original image natural geometry
  useEffect(() => {
    if (!originalSrc) {
      setOriginalDims(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      const approxKb = originalSrc.startsWith('data:image/')
        ? Math.max(1, Math.round((originalSrc.length * 0.75) / 1024))
        : Math.max(8, Math.round((nw * nh * 0.35) / 1024));
      setOriginalDims({ width: nw, height: nh, approxKb });
    };
    img.src = originalSrc;
    return () => {
      cancelled = true;
    };
  }, [originalSrc]);

  // Run live adaptive canvas resize tailored to current device viewport & Auto-Fit setting (unless customResizedSrc provided)
  const resizeSource = croppedSrc || originalSrc;
  useEffect(() => {
    if (customResizedSrc) {
      setProcessing(false);
      setResizedResult(null);
      return;
    }
    if (!resizeSource) {
      setResizedResult(null);
      return;
    }
    let cancelled = false;
    setProcessing(true);
    void optimizeImageForViewport(resizeSource, slot, {
      overrideViewportWidth: viewportWidth,
      autoFit,
      targetAspect,
      forceReencode: true,
    })
      .then((res) => {
        if (!cancelled) {
          setResizedResult(res);
        }
      })
      .finally(() => {
        if (!cancelled) setProcessing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customResizedSrc, resizeSource, slot, viewportWidth, autoFit, targetAspect]);

  const budget = computeAdaptiveImageBudget(slot, viewportWidth, autoFit);
  const displayResizedSrc = customResizedSrc || resizedResult?.src || '';
  const resizedWidth = customResizedMeta?.width ?? resizedResult?.renderedWidth ?? null;
  const resizedHeight = customResizedMeta?.height ?? resizedResult?.renderedHeight ?? null;
  const resizedKb = customResizedMeta?.approxKb ?? resizedResult?.approxKb ?? null;

  const savedPct =
    originalDims &&
    typeof resizedKb === 'number' &&
    originalDims.approxKb > 0
      ? Math.round(((originalDims.approxKb - resizedKb) / originalDims.approxKb) * 100)
      : null;

  const originalRatioText = originalDims
    ? formatRatioText(originalDims.width, originalDims.height)
    : '--';
  const resizedRatioText =
    resizedWidth && resizedHeight ? formatRatioText(resizedWidth, resizedHeight) : '--';

  const aspectDeltaPct =
    originalDims && resizedWidth && resizedHeight
      ? Math.round(
          (Math.abs(
            originalDims.width / originalDims.height - resizedWidth / resizedHeight
          ) /
            (originalDims.width / originalDims.height)) *
            100
        )
      : null;

  return (
    <section
      aria-label="Comparação lado a lado entre imagem original e versão redimensionada"
      className="bg-[#FAF6EA] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-3 font-brand-sans"
    >
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <MonitorSmartphone className="w-4 h-4 text-[#3E482A] shrink-0" />
          <div className="min-w-0">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
              {title}
            </h4>
            <p className="text-[11px] text-[#6B4D3E] truncate">
              {customResizedMeta ? (
                <>
                  Saída alvo{' '}
                  <strong className="font-mono tabular-nums text-[#3E482A]">
                    {customResizedMeta.width}×{customResizedMeta.height}px
                    {customResizedMeta.formatLabel ? ` (${customResizedMeta.formatLabel})` : ''}
                  </strong>
                  {' · '}
                  {preservationSummary ||
                    (autoFit
                      ? 'Auto-Fit Ativo (Proporção Preservada)'
                      : 'Enquadramento Focal Aplicado')}
                </>
              ) : (
                <>
                  Viewport atual{' '}
                  <strong className="font-mono tabular-nums text-[#2D1C15]">
                    {viewportWidth}px
                  </strong>
                  {' · '}Alvo Canvas{' '}
                  <strong className="font-mono tabular-nums text-[#3E482A]">
                    {budget.targetWidthPx}px ({budget.format.toUpperCase()})
                  </strong>
                  {' · '}
                  {autoFit
                    ? 'Auto-Fit Ativo (Proporção Preservada)'
                    : 'Auto-Fit Desligado (Preenchimento Direto)'}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-pressed={showPreservationGuides}
            onClick={() => setShowPreservationGuides((prev) => !prev)}
            className={`min-h-[36px] px-2.5 py-1 rounded-[3px] border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
              showPreservationGuides
                ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
            <span>Guias de Preservação</span>
          </button>

          {savedPct !== null && (
            <span
              className={`text-[11px] font-mono tabular-nums font-bold px-2 py-1 rounded-[2px] border shrink-0 ${
                savedPct > 0
                  ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#6B4D3E]'
              }`}
            >
              {savedPct > 0 ? `-${savedPct}% peso` : 'Otimizado'}
            </span>
          )}
        </div>
      </div>

      {/* Side-by-Side Comparison Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Left: Original Image */}
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 p-2.5 space-y-2 flex flex-col">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold uppercase tracking-wider text-[#2D1C15]">
              1. Original
            </span>
            <span className="font-mono tabular-nums text-[#6B4D3E]">
              {originalDims
                ? `${originalDims.width}×${originalDims.height}px (${originalRatioText}) · ~${originalDims.approxKb} KB`
                : 'Aguardando foto'}
            </span>
          </div>

          <div className="relative w-full aspect-[4/3] bg-[#F8F2EA] border border-[#2D1C15]/12 flex items-center justify-center overflow-hidden">
            {originalSrc ? (
              <>
                <img
                  src={originalSrc}
                  alt="Imagem original enviada antes do redimensionamento"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-none"
                />
                {showPreservationGuides && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 border border-dashed border-[#F0B41E]/75"
                  >
                    <div className="absolute inset-[10%] border border-dashed border-[#FFFFFF]/80 shadow-[inset_0_0_0_1px_rgba(45,28,21,0.35)]" />
                    <div className="absolute inset-y-0 left-1/3 w-px bg-[#FFFFFF]/45" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-[#FFFFFF]/45" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-[#FFFFFF]/45" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-[#FFFFFF]/45" />
                  </div>
                )}
              </>
            ) : (
              <span className="text-xs text-[#6B4D3E] px-3 text-center">
                Envie ou escolha uma imagem para comparar.
              </span>
            )}
          </div>

          <p className="text-[10px] text-[#6B4D3E] truncate">
            Arquivo de entrada · confira bordas e ponto focal antes de aplicar
          </p>
        </div>

        {/* Right: Resized / Cropped Version */}
        <div className="bg-[#FFFFFF] border border-[#3E482A]/30 p-2.5 space-y-2 flex flex-col">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>
                2. Redimensionada{' '}
                {customResizedMeta ? '' : `(${viewportWidth}px)`}
              </span>
            </span>
            <span className="font-mono tabular-nums font-bold text-[#3E482A]">
              {processing
                ? 'Processando...'
                : resizedWidth && resizedHeight
                  ? `${resizedWidth}×${resizedHeight}px (${resizedRatioText}) · ~${resizedKb ?? 0} KB`
                  : 'Pronto'}
            </span>
          </div>

          <div className="relative w-full aspect-[4/3] bg-[#F8F2EA] border border-[#2D1C15]/12 flex items-center justify-center overflow-hidden">
            {displayResizedSrc ? (
              <>
                <img
                  src={displayResizedSrc}
                  alt="Versão redimensionada e enquadrada para validação lado a lado"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full rounded-none ${
                    autoFit || customResizedSrc ? 'object-contain' : 'object-fill'
                  }`}
                />
                {showPreservationGuides && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 border border-dashed border-[#3E482A]/60"
                  >
                    <div className="absolute inset-[10%] border border-dashed border-[#F0B41E]/85 shadow-[inset_0_0_0_1px_rgba(45,28,21,0.3)]" />
                    <div className="absolute inset-y-0 left-1/3 w-px bg-[#FAF6EA]/45" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-[#FAF6EA]/45" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-[#FAF6EA]/45" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-[#FAF6EA]/45" />
                  </div>
                )}
              </>
            ) : (
              <span className="text-xs text-[#6B4D3E] px-3 text-center">
                A prévia redimensionada aparecerá automaticamente aqui.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
            <p className="text-[#3E482A] font-medium truncate">
              {autoFit
                ? 'Auto-Fit: proporção preservada sem distorcer o prato'
                : 'Enquadramento direto no quadro de destino'}
            </p>
            {aspectDeltaPct !== null && (
              <span className="font-mono tabular-nums font-bold text-[#6B4D3E] shrink-0">
                {aspectDeltaPct <= 3
                  ? 'Geometria fiel'
                  : `Ajuste proporção ${aspectDeltaPct}%`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Preservation Verification & Optional Direct Confirmation Bar */}
      {onConfirmResize && displayResizedSrc && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D1C15] cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={verifiedChecked}
              onChange={(e) => setVerifiedChecked(e.target.checked)}
              className="w-4 h-4 accent-[#3E482A] shrink-0"
            />
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>
                Confirmo que verifiquei os elementos principais na comparação lado a lado
              </span>
            </span>
          </label>

          <button
            type="button"
            disabled={confirmDisabled || isConfirming || !verifiedChecked}
            onClick={onConfirmResize}
            className="btn-quiet-primary min-h-[44px] px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-45 shrink-0"
          >
            <CheckCircle2 className="w-4 h-4 text-[#F0B41E] shrink-0" />
            <span>{isConfirming ? 'Confirmando...' : confirmLabel}</span>
          </button>
        </div>
      )}
    </section>
  );
};

export default ResizePreview;

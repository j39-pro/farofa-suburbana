import React, { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool, Undo2 } from 'lucide-react';

export interface CanvasAssinaturaProps {
  initialDataUrl?: string;
  holderName?: string;
  onSaveSignature: (dataUrl: string) => void;
  onClearSignature?: () => void;
}

const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 200;
const MAX_UNDO_STEPS = 40;

function canvasHasInk(ctx: CanvasRenderingContext2D): boolean {
  const { data } = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 0) return true;
  }
  return false;
}

/**
 * Componente CanvasAssinatura (HTML5 Canvas + Pointer Events)
 * Permite que o portador da credencial escreva sua assinatura manualmente
 * na tela (dedo, caneta stylus ou mouse), desfazer traços anteriores,
 * e gerar uma imagem PNG transparente para salvar na credencial no Firestore.
 */
export const CanvasAssinatura: React.FC<CanvasAssinaturaProps> = ({
  initialDataUrl,
  holderName,
  onSaveSignature,
  onClearSignature,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [hasStroke, setHasStroke] = useState(Boolean(initialDataUrl));
  const [canUndo, setCanUndo] = useState(false);
  const [applied, setApplied] = useState(Boolean(initialDataUrl));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    historyRef.current = [];
    setCanUndo(false);
    if (!initialDataUrl) {
      setHasStroke(false);
      setApplied(false);
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      setHasStroke(true);
      setApplied(true);
    };
    img.src = initialDataUrl;
  }, [initialDataUrl]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / Math.max(1, rect.width);
    const scaleY = CANVAS_HEIGHT / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Save canvas bitmap prior to drawing the new stroke so "Desfazer" removes only the last stroke
    const snapshot = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    historyRef.current.push(snapshot);
    if (historyRef.current.length > MAX_UNDO_STEPS) {
      historyRef.current.shift();
    }
    setCanUndo(historyRef.current.length > 0);

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    setApplied(false);
    const pt = getCanvasPoint(e);
    lastPointRef.current = pt;

    ctx.fillStyle = '#1B1410';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current || pt;

    ctx.strokeStyle = '#1B1410';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
    setHasStroke(true);
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const previous = historyRef.current.pop();
    if (!previous) return;

    ctx.putImageData(previous, 0, 0);
    setCanUndo(historyRef.current.length > 0);
    const stillHasInk = canvasHasInk(ctx);
    setHasStroke(stillHasInk);
    setApplied(false);
    if (!stillHasInk) {
      onClearSignature?.();
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    historyRef.current = [];
    setCanUndo(false);
    setHasStroke(false);
    setApplied(false);
    onClearSignature?.();
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSaveSignature(dataUrl);
    setApplied(true);
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/18 rounded-lg p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] min-w-0">
          <PenTool className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span className="truncate">
            {holderName
              ? `Assinatura manual de ${holderName}`
              : 'Assine com o dedo ou mouse no quadro abaixo'}
          </span>
        </div>
        {applied && (
          <span className="text-[10px] font-bold uppercase text-[#3E482A] bg-[#EEF3EB] px-2 py-0.5 rounded-[2px] shrink-0">
            Vinculada ✓
          </span>
        )}
      </div>

      <div className="relative bg-[#FBF7F0] border-2 border-dashed border-[#2D1C15]/25 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={finishStroke}
          aria-label="Quadro de assinatura manuscrita do portador da credencial"
          className="w-full h-[132px] block touch-none cursor-crosshair select-none"
        />
        <div className="pointer-events-none absolute left-5 right-5 bottom-5 border-b border-[#2D1C15]/25" />
        {!hasStroke && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#6B4D3E]/65 select-none">
            Desenhe sua assinatura aqui
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={!canUndo}
          onClick={handleUndo}
          title="Desfazer risco anterior"
          className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] disabled:opacity-45 border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Undo2 className="w-4 h-4 text-[#6B4D3E] shrink-0" />
          <span className="truncate">Desfazer</span>
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Eraser className="w-4 h-4 text-[#6B4D3E] shrink-0" />
          <span className="truncate">Limpar</span>
        </button>
        <button
          type="button"
          disabled={!hasStroke}
          onClick={handleConfirm}
          className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-50 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Check className="w-4 h-4 text-[#F0B41E] shrink-0" />
          <span className="truncate">Aplicar</span>
        </button>
      </div>
    </div>
  );
};

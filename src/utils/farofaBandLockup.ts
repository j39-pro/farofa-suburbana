/**
 * Assinatura oficial em duas faixas do uniforme Farofa Suburbana:
 * - Faixa superior: Amarelo Mostarda (#E5A817) com "FAROFA" grande em Marrom Café (#2D1C15)
 * - Faixa inferior: Marrom Café (#2D1C15) com "SUBURBANA" grande em Creme Marfim (#FAF6EA)
 * Tipografia serifada pesada em caixa alta (Merriweather 900), fiel às camisas oficiais.
 */

export const FAROFA_SHIRT_COLORS = {
  mustard: '#E5A817',
  coffee: '#2D1C15',
  cream: '#FAF6EA',
} as const;

export function splitFarofaBrandLines(storeName?: string): [string, string] {
  const cleaned = (storeName || 'Farofa Suburbana').trim().replace(/\s+/g, ' ').toUpperCase();
  const parts = cleaned.split(' ');
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join(' ')];
  }
  return ['FAROFA', 'SUBURBANA'];
}

let shirtFontsLoaded = false;

export async function preloadFarofaShirtFont(): Promise<void> {
  if (shirtFontsLoaded) return;
  try {
    if (typeof document !== 'undefined' && document.fonts) {
      await Promise.all([
        document.fonts.load('900 96px "Merriweather"'),
        document.fonts.load('700 72px "Merriweather"'),
        document.fonts.load('800 96px "Fraunces"'),
      ]);
      await document.fonts.ready;
      shirtFontsLoaded = true;
    }
  } catch {
    // Segue com fallback serifado de sistema caso o navegador bloqueie preload
  }
}

export interface FarofaTwoBandOptions {
  x: number;
  y: number;
  width: number;
  bandHeight: number;
  topText?: string;
  bottomText?: string;
  align?: 'center' | 'left';
  variant?: 'classic' | 'inverted';
  radius?: number;
  outerBorder?: string;
  outerBorderWidth?: number;
  shadow?: boolean;
  paddingX?: number;
  letterSpacingRatio?: number;
  fontScale?: number;
}

function measureTrackedText(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
  if (!text) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i += 1) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += tracking;
  }
  return total;
}

function fillTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'center' | 'left',
): void {
  const totalWidth = measureTrackedText(ctx, text, tracking);
  let cursor = align === 'center' ? x - totalWidth / 2 : x;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + tracking;
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function drawFarofaTwoBandWordmark(
  ctx: CanvasRenderingContext2D,
  opts: FarofaTwoBandOptions,
): number {
  const {
    x,
    y,
    width,
    bandHeight,
    topText = 'FAROFA',
    bottomText = 'SUBURBANA',
    align = 'center',
    variant = 'classic',
    radius = 0,
    outerBorder,
    outerBorderWidth = 2,
    shadow = false,
    paddingX = Math.max(12, Math.round(bandHeight * 0.3)),
    letterSpacingRatio = 0.055,
    fontScale = 0.72,
  } = opts;

  const totalHeight = bandHeight * 2;
  const topBg = variant === 'classic' ? FAROFA_SHIRT_COLORS.mustard : FAROFA_SHIRT_COLORS.coffee;
  const topFg = variant === 'classic' ? FAROFA_SHIRT_COLORS.coffee : FAROFA_SHIRT_COLORS.cream;
  const bottomBg = variant === 'classic' ? FAROFA_SHIRT_COLORS.coffee : FAROFA_SHIRT_COLORS.mustard;
  const bottomFg = variant === 'classic' ? FAROFA_SHIRT_COLORS.cream : FAROFA_SHIRT_COLORS.coffee;

  const topStr = topText.trim().toUpperCase();
  const bottomStr = bottomText.trim().toUpperCase();

  ctx.save();

  if (shadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(20, 12, 8, 0.34)';
    ctx.shadowBlur = Math.max(14, bandHeight * 0.28);
    ctx.shadowOffsetY = Math.max(4, bandHeight * 0.08);
    ctx.fillStyle = bottomBg;
    if (radius > 0) {
      drawRoundedRectPath(ctx, x, y, width, totalHeight, radius);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, width, totalHeight);
    }
    ctx.restore();
  }

  ctx.save();
  if (radius > 0) {
    drawRoundedRectPath(ctx, x, y, width, totalHeight, radius);
    ctx.clip();
  }

  // Faixa superior (Amarelo Mostarda na assinatura clássica)
  ctx.fillStyle = topBg;
  ctx.fillRect(x, y, width, bandHeight);

  // Faixa inferior (Marrom Café na assinatura clássica)
  ctx.fillStyle = bottomBg;
  ctx.fillRect(x, y + bandHeight, width, bandHeight);

  const maxTextWidth = Math.max(40, width - paddingX * 2);

  const drawBandLabel = (text: string, bandY: number, color: string) => {
    let fontSize = Math.round(bandHeight * fontScale);
    const minFontSize = Math.max(12, Math.round(bandHeight * 0.32));

    while (fontSize > minFontSize) {
      ctx.font = `900 ${fontSize}px "Merriweather", "Fraunces", Georgia, serif`;
      const tracking = Math.round(fontSize * letterSpacingRatio);
      if (measureTrackedText(ctx, text, tracking) <= maxTextWidth) {
        break;
      }
      fontSize -= 1;
    }

    ctx.font = `900 ${fontSize}px "Merriweather", "Fraunces", Georgia, serif`;
    const tracking = Math.round(fontSize * letterSpacingRatio);
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';

    const textX = align === 'center' ? x + width / 2 : x + paddingX;
    // Pequeno ajuste óptico vertical para maiúsculas da Merriweather ficarem perfeitamente centradas na faixa
    const textY = bandY + bandHeight / 2 + Math.round(fontSize * 0.045);

    fillTrackedText(ctx, text, textX, textY, tracking, align);
  };

  drawBandLabel(topStr, y, topFg);
  drawBandLabel(bottomStr, y + bandHeight, bottomFg);

  ctx.restore();

  if (outerBorder) {
    ctx.strokeStyle = outerBorder;
    ctx.lineWidth = outerBorderWidth;
    if (radius > 0) {
      drawRoundedRectPath(
        ctx,
        x + outerBorderWidth / 2,
        y + outerBorderWidth / 2,
        width - outerBorderWidth,
        totalHeight - outerBorderWidth,
        Math.max(0, radius - outerBorderWidth / 2),
      );
      ctx.stroke();
    } else {
      ctx.strokeRect(
        x + outerBorderWidth / 2,
        y + outerBorderWidth / 2,
        width - outerBorderWidth,
        totalHeight - outerBorderWidth,
      );
    }
  }

  ctx.restore();
  return totalHeight;
}

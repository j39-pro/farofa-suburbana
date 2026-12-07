import type React from 'react';

export type BackdropTemplateId =
  | 'lisa-padrao'
  | 'vichy-mostarda'
  | 'vichy-oliva'
  | 'vichy-cafe'
  | 'vichy-terracota'
  | 'vichy-cantina'
  | 'lisa-mostarda'
  | 'lisa-oliva'
  | 'lisa-cafe'
  | 'lisa-terracota'
  | 'madeira-clara'
  | 'azulejo-suburbio';

export type BackdropCategory = 'quadriculada' | 'lisa' | 'textura';

export interface BackdropTemplate {
  id: BackdropTemplateId;
  label: string;
  shortLabel: string;
  category: BackdropCategory;
  hint: string;
  baseColor: string;
  stripeColor: string;
  accentColor: string;
  isDefault?: boolean;
}

/**
 * 12 templates ultra-leves (0 KB de imagem externa, 100% CSS/Canvas, custo R$ 0)
 * nas paletas oficiais da marca Farofa Suburbana:
 * - 5 Toalhas Quadriculadas Caipira (Vichy)
 * - 5 Toalhas Lisas Editoriais
 * - 2 Texturas Clássicas (Madeira Clara & Azulejo Suburbano)
 */
export const BACKDROP_TEMPLATES: BackdropTemplate[] = [
  {
    id: 'lisa-padrao',
    label: 'Padrão Oficial (Linho Creme)',
    shortLabel: 'Padrão Oficial',
    category: 'lisa',
    hint: 'Visual oficial leve e neutro do app',
    baseColor: '#FAF6EA',
    stripeColor: '#EFE6D5',
    accentColor: '#3E482A',
    isDefault: true,
  },
  {
    id: 'vichy-mostarda',
    label: 'Toalha Caipira · Mostarda Solar',
    shortLabel: 'Caipira Mostarda',
    category: 'quadriculada',
    hint: 'Xadrez amarelo vibrante estilo almoço de família',
    baseColor: '#FFFDF5',
    stripeColor: '#F5C430',
    accentColor: '#D99808',
  },
  {
    id: 'vichy-oliva',
    label: 'Toalha Caipira · Verde Oliva',
    shortLabel: 'Caipira Oliva',
    category: 'quadriculada',
    hint: 'Xadrez verde oliva da marca, destaca carnes e molhos',
    baseColor: '#FAF6EA',
    stripeColor: '#4E5B35',
    accentColor: '#3E482A',
  },
  {
    id: 'vichy-cafe',
    label: 'Toalha Caipira · Café Expresso',
    shortLabel: 'Caipira Café',
    category: 'quadriculada',
    hint: 'Xadrez marrom clássico, destaca arroz e fritas',
    baseColor: '#FAF4EB',
    stripeColor: '#6D4C3D',
    accentColor: '#4F362B',
  },
  {
    id: 'vichy-terracota',
    label: 'Toalha Caipira · Terracota',
    shortLabel: 'Caipira Terracota',
    category: 'quadriculada',
    hint: 'Xadrez barro quente, cara de panela e feijoada',
    baseColor: '#FDF6EE',
    stripeColor: '#B86A3D',
    accentColor: '#8C5230',
  },
  {
    id: 'vichy-cantina',
    label: 'Toalha Caipira · Cantina',
    shortLabel: 'Caipira Cantina',
    category: 'quadriculada',
    hint: 'Xadrez vermelho clássico de domingo e parmegiana',
    baseColor: '#FFF9F4',
    stripeColor: '#C44536',
    accentColor: '#9E2B25',
  },
  {
    id: 'lisa-mostarda',
    label: 'Toalha Lisa · Mostarda Suave',
    shortLabel: 'Lisa Mostarda',
    category: 'lisa',
    hint: 'Fundo liso quente inspirado no amarelo da marca',
    baseColor: '#FBF0CC',
    stripeColor: '#F0B41E',
    accentColor: '#B47B00',
  },
  {
    id: 'lisa-oliva',
    label: 'Toalha Lisa · Oliva Claro',
    shortLabel: 'Lisa Oliva',
    category: 'lisa',
    hint: 'Fundo liso verde suave calmo e editorial',
    baseColor: '#E9EFE1',
    stripeColor: '#5B6A3E',
    accentColor: '#3E482A',
  },
  {
    id: 'lisa-cafe',
    label: 'Toalha Lisa · Linho Café',
    shortLabel: 'Lisa Café',
    category: 'lisa',
    hint: 'Fundo liso linho amadeirado acolhedor',
    baseColor: '#EFE4D6',
    stripeColor: '#8A6A55',
    accentColor: '#4F362B',
  },
  {
    id: 'lisa-terracota',
    label: 'Toalha Lisa · Terracota Suave',
    shortLabel: 'Lisa Terracota',
    category: 'lisa',
    hint: 'Fundo liso quente em tom barro suave',
    baseColor: '#F6E5D8',
    stripeColor: '#B66B44',
    accentColor: '#8C5230',
  },
  {
    id: 'madeira-clara',
    label: 'Mesa · Madeira Rústica Clara',
    shortLabel: 'Madeira Clara',
    category: 'textura',
    hint: 'Veios sutis de madeira natural sem pesar',
    baseColor: '#EAD7BE',
    stripeColor: '#D6B892',
    accentColor: '#8C6239',
  },
  {
    id: 'azulejo-suburbio',
    label: 'Textura · Azulejo Retrô',
    shortLabel: 'Azulejo Retrô',
    category: 'textura',
    hint: 'Geometria leve de azulejo clássico carioca',
    baseColor: '#FBF8F1',
    stripeColor: '#C5B08B',
    accentColor: '#3E482A',
  },
];

export const DEFAULT_BACKDROP_TEMPLATE_ID: BackdropTemplateId = 'lisa-padrao';

export function isValidBackdropTemplateId(value?: string | null): value is BackdropTemplateId {
  return BACKDROP_TEMPLATES.some((t) => t.id === value);
}

export function resolveBackdropTemplate(id?: string | null): BackdropTemplate {
  return (
    BACKDROP_TEMPLATES.find((t) => t.id === id) || BACKDROP_TEMPLATES[0]
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Gera estilos CSS puros (< 1 KB, sem imagens, renderização instantânea por GPU)
 * para uso tanto na vitrine do app quanto em miniaturas/prévias de templates.
 * `intensity`: 'storefront' (sutil p/ leitura fácil) ou 'photo' (vibrante p/ fotos e cards).
 */
export function getBackdropCssStyle(
  templateId?: string | null,
  intensity: 'storefront' | 'photo' | 'swatch' = 'storefront'
): React.CSSProperties | undefined {
  const tpl = resolveBackdropTemplate(templateId);

  // Default keeps existing CSS classes untouched on storefront
  if (tpl.id === 'lisa-padrao' && intensity === 'storefront') {
    return undefined;
  }

  const cellSize =
    intensity === 'swatch' ? 14 : intensity === 'photo' ? 38 : 44;

  if (tpl.category === 'quadriculada') {
    const stripeAlpha =
      intensity === 'storefront' ? 0.22 : intensity === 'photo' ? 0.44 : 0.48;
    const rgba = hexToRgba(tpl.stripeColor, stripeAlpha);
    return {
      backgroundColor: tpl.baseColor,
      backgroundImage: `
        linear-gradient(90deg, ${rgba} 50%, transparent 50%),
        linear-gradient(0deg, ${rgba} 50%, transparent 50%)
      `,
      backgroundSize: `${cellSize}px ${cellSize}px`,
    };
  }

  if (tpl.id === 'madeira-clara') {
    const grainA = hexToRgba(
      tpl.stripeColor,
      intensity === 'storefront' ? 0.28 : 0.45
    );
    const grainB = hexToRgba(
      tpl.accentColor,
      intensity === 'storefront' ? 0.08 : 0.14
    );
    return {
      backgroundColor: tpl.baseColor,
      backgroundImage: `
        repeating-linear-gradient(
          90deg,
          transparent 0px,
          transparent 18px,
          ${grainA} 18px,
          ${grainA} 21px,
          transparent 21px,
          transparent 48px,
          ${grainB} 48px,
          ${grainB} 50px
        ),
        linear-gradient(180deg, rgba(255,255,255,0.22), rgba(45,28,21,0.06))
      `,
    };
  }

  if (tpl.id === 'azulejo-suburbio') {
    const lineA = hexToRgba(
      tpl.accentColor,
      intensity === 'storefront' ? 0.1 : 0.2
    );
    const diamond = hexToRgba(
      tpl.stripeColor,
      intensity === 'storefront' ? 0.16 : 0.3
    );
    const tile = intensity === 'swatch' ? 16 : 36;
    return {
      backgroundColor: tpl.baseColor,
      backgroundImage: `
        linear-gradient(45deg, ${diamond} 25%, transparent 25%, transparent 75%, ${diamond} 75%),
        linear-gradient(-45deg, ${lineA} 25%, transparent 25%, transparent 75%, ${lineA} 75%)
      `,
      backgroundSize: `${tile}px ${tile}px`,
      backgroundPosition: `0 0, ${tile / 2}px ${tile / 2}px`,
    };
  }

  // Solid linen tablecloth with ultra-subtle fabric weave
  const weaveAlpha = intensity === 'storefront' ? 0.05 : 0.09;
  const weave = hexToRgba(tpl.accentColor, weaveAlpha);
  return {
    backgroundColor: tpl.baseColor,
    backgroundImage: `
      repeating-linear-gradient(0deg, ${weave} 0px, ${weave} 1px, transparent 1px, transparent 6px),
      repeating-linear-gradient(90deg, ${weave} 0px, ${weave} 1px, transparent 1px, transparent 6px)
    `,
  };
}

/**
 * Desenha o mesmo template de fundo diretamente no Canvas 2D (0 ms, custo R$ 0)
 * para emoldurar e padronizar fotos de pratos exportadas na Câmera Guiada.
 */
export function drawBackdropOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  templateId: BackdropTemplateId
): void {
  const tpl = resolveBackdropTemplate(templateId);

  ctx.save();
  ctx.fillStyle = tpl.baseColor;
  ctx.fillRect(0, 0, width, height);

  if (tpl.category === 'quadriculada') {
    const step = Math.round(width / 10); // 10 columns -> balanced vichy check
    const half = Math.round(step / 2);
    ctx.fillStyle = hexToRgba(tpl.stripeColor, 0.42);
    for (let x = 0; x < width; x += step) {
      ctx.fillRect(x, 0, half, height);
    }
    for (let y = 0; y < height; y += step) {
      ctx.fillRect(0, y, width, half);
    }
  } else if (tpl.id === 'madeira-clara') {
    const plank = Math.round(width / 8);
    for (let x = 0; x < width; x += plank) {
      ctx.fillStyle = hexToRgba(tpl.stripeColor, (x / plank) % 2 === 0 ? 0.35 : 0.18);
      ctx.fillRect(x, 0, plank - 2, height);
      ctx.fillStyle = hexToRgba(tpl.accentColor, 0.16);
      ctx.fillRect(x + plank - 2, 0, 2, height);
    }
  } else if (tpl.id === 'azulejo-suburbio') {
    const tile = Math.round(width / 10);
    ctx.strokeStyle = hexToRgba(tpl.accentColor, 0.22);
    ctx.lineWidth = 2;
    ctx.fillStyle = hexToRgba(tpl.stripeColor, 0.22);
    for (let y = 0; y < height; y += tile) {
      for (let x = 0; x < width; x += tile) {
        ctx.strokeRect(x, y, tile, tile);
        ctx.beginPath();
        ctx.moveTo(x + tile / 2, y + 6);
        ctx.lineTo(x + tile - 6, y + tile / 2);
        ctx.lineTo(x + tile / 2, y + tile - 6);
        ctx.lineTo(x + 6, y + tile / 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    // Subtle woven linen texture
    ctx.strokeStyle = hexToRgba(tpl.accentColor, 0.07);
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }
  }

  // Soft warm ambient vignette to give studio table depth
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.25,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(45,28,21,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

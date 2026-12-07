import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { StoreSettings } from '../../types/order';
import {
  BRAND_SEAL_LOGO_URL,
  DISH_OPTIONS,
  formatBRL,
  resolveBrandLogoUrl,
} from '../../data/catalog';
import { BRAND_JUICE_CUPS } from './JuiceCupsCollectionPanel';
import {
  drawFarofaTwoBandWordmark,
  preloadFarofaShirtFont,
  splitFarofaBrandLines,
} from '../../utils/farofaBandLockup';

export interface OfferEditableMediaAsset {
  id: string;
  title: string;
  imageSrc: string;
  category?: string;
}

export interface OfferBuilderInitialDraft {
  title?: string;
  imageSrc?: string;
  eyebrow?: string;
  badgeText?: string;
  format?: PosterFormatKey;
  layoutMode?: PhotoLayoutMode;
  nonce?: number;
}

interface DailyOfferPosterBuilderProps {
  storeSettings: StoreSettings;
  marketingAssets?: OfferEditableMediaAsset[];
  initialDraft?: OfferBuilderInitialDraft | null;
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

type PaletteHierarchyKey = 'mostarda' | 'oliva' | 'escuro' | 'creme' | 'escandinavo';
export type PosterFormatKey = 'status' | 'feed' | 'capa';
export type PhotoLayoutMode = 'framed' | 'fullbleed';
type MediaLibraryTab = 'pratos' | 'publicidade' | 'copos';

interface PaletteTheme {
  key: PaletteHierarchyKey;
  label: string;
  hint: string;
  topBg: string;
  bottomBg: string;
  diagonal: boolean;
  eyebrowColor: string;
  titleColor: string;
  badgeBg: string;
  badgeText: string;
  footerBg: string;
  footerText: string;
  footerAccent: string;
  frameColor: string;
  swatchA: string;
  swatchB: string;
}

interface CustomColorsState {
  topBg: string;
  bottomBg: string;
  diagonal: boolean;
  eyebrowColor: string;
  titleColor: string;
  badgeBg: string;
  badgeText: string;
  footerBg: string;
  footerText: string;
  footerAccent: string;
  frameColor: string;
}

interface ElementVisibilityState {
  showLogo: boolean;
  showFrame: boolean;
  showFooter: boolean;
  showBadge: boolean;
  showHeaderCopy: boolean;
}

const PALETTE_THEMES: PaletteTheme[] = [
  {
    key: 'mostarda',
    label: 'Mostarda + Café',
    hint: 'Impacto',
    topBg: '#F0B41E',
    bottomBg: '#F0B41E',
    diagonal: false,
    eyebrowColor: '#2D1C15',
    titleColor: '#2D1C15',
    badgeBg: '#2D1C15',
    badgeText: '#FAF6EA',
    footerBg: '#2D1C15',
    footerText: '#FAF6EA',
    footerAccent: '#F0B41E',
    frameColor: '#FFFFFF',
    swatchA: '#F0B41E',
    swatchB: '#2D1C15',
  },
  {
    key: 'oliva',
    label: 'Oliva + Creme',
    hint: 'Diagonal',
    topBg: '#3E482A',
    bottomBg: '#FAF6EA',
    diagonal: true,
    eyebrowColor: '#FAF6EA',
    titleColor: '#F0B41E',
    badgeBg: '#FAF6EA',
    badgeText: '#2D1C15',
    footerBg: '#FAF6EA',
    footerText: '#2D1C15',
    footerAccent: '#3E482A',
    frameColor: '#FFFFFF',
    swatchA: '#3E482A',
    swatchB: '#FAF6EA',
  },
  {
    key: 'escuro',
    label: 'Café + Mostarda',
    hint: 'Oferta Forte',
    topBg: '#2D1C15',
    bottomBg: '#2D1C15',
    diagonal: false,
    eyebrowColor: '#FAF6EA',
    titleColor: '#F0B41E',
    badgeBg: '#FAF6EA',
    badgeText: '#2D1C15',
    footerBg: '#FAF6EA',
    footerText: '#2D1C15',
    footerAccent: '#3E482A',
    frameColor: '#FFFFFF',
    swatchA: '#2D1C15',
    swatchB: '#F0B41E',
  },
  {
    key: 'creme',
    label: 'Creme + Oliva',
    hint: 'Caseira',
    topBg: '#FAF6EA',
    bottomBg: '#F3E9D2',
    diagonal: true,
    eyebrowColor: '#3E482A',
    titleColor: '#2D1C15',
    badgeBg: '#3E482A',
    badgeText: '#FAF6EA',
    footerBg: '#2D1C15',
    footerText: '#FAF6EA',
    footerAccent: '#F0B41E',
    frameColor: '#FFFFFF',
    swatchA: '#FAF6EA',
    swatchB: '#3E482A',
  },
  {
    key: 'escandinavo',
    label: 'Linho + Carvão',
    hint: 'Minimalista',
    topBg: '#FAF8F4',
    bottomBg: '#EFEAE0',
    diagonal: false,
    eyebrowColor: '#6B4D3E',
    titleColor: '#1C1917',
    badgeBg: '#3E482A',
    badgeText: '#FAF8F4',
    footerBg: '#1C1917',
    footerText: '#FAF8F4',
    footerAccent: '#D9A738',
    frameColor: '#FFFFFF',
    swatchA: '#FAF8F4',
    swatchB: '#1C1917',
  },
];

const QUICK_SWATCHES = [
  '#FAF6EA',
  '#FFFFFF',
  '#F0B41E',
  '#3E482A',
  '#2D1C15',
  '#1C1917',
  '#6B4D3E',
  '#8C2D19',
];

const FORMAT_SPECS: Record<
  PosterFormatKey,
  { label: string; ratioLabel: string; width: number; height: number; previewClass: string }
> = {
  status: {
    label: 'Status / Stories',
    ratioLabel: '9:16',
    width: 1080,
    height: 1920,
    previewClass: 'aspect-[9/16] max-w-[276px]',
  },
  feed: {
    label: 'Feed / Panfleto',
    ratioLabel: '1:1',
    width: 1080,
    height: 1080,
    previewClass: 'aspect-square max-w-[336px]',
  },
  capa: {
    label: 'Capa / Banner',
    ratioLabel: '16:9',
    width: 1280,
    height: 720,
    previewClass: 'aspect-video max-w-[460px]',
  },
};

const HOOK_SUGGESTIONS = [
  'SAINDO AGORA DA CHAPA',
  'HOJE PEDE ESSE PRATO',
  'RESOLVA SEU ALMOÇO AGORA',
  'DIRETO DO FOGÃO PRA VOCÊ',
  'ESCOLHA CERTEIRA DO DIA',
  'SEM FILA · DIRETO NO APP',
  'PRATO DO DIA NO PONTO',
  'INTERVALO BEM RESOLVIDO',
  'FARTURA E TEMPERO FRESCO',
  'CHEGOU A HORA DE COMER BEM',
];

const SELECTABLE_DISHES = DISH_OPTIONS.filter((d) => !d.isSpecial && d.image);

function themeToColors(theme: PaletteTheme): CustomColorsState {
  return {
    topBg: theme.topBg,
    bottomBg: theme.bottomBg,
    diagonal: theme.diagonal,
    eyebrowColor: theme.eyebrowColor,
    titleColor: theme.titleColor,
    badgeBg: theme.badgeBg,
    badgeText: theme.badgeText,
    footerBg: theme.footerBg,
    footerText: theme.footerText,
    footerAccent: theme.footerAccent,
    frameColor: theme.frameColor,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem para exportação.'));
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

async function renderOfferPosterBlob(params: {
  format: PosterFormatKey;
  layoutMode: PhotoLayoutMode;
  scrimOpacity: number;
  colors: CustomColorsState;
  elements: ElementVisibilityState;
  eyebrow: string;
  headline: string;
  badgeText: string;
  brandFooterTitle: string;
  footerLine: string;
  dishImageSrc: string;
  logoSrc: string;
}): Promise<{ blob: Blob; fileName: string }> {
  const {
    format,
    layoutMode,
    scrimOpacity,
    colors,
    elements,
    eyebrow,
    headline,
    badgeText,
    brandFooterTitle,
    footerLine,
    dishImageSrc,
    logoSrc,
  } = params;
  const spec = FORMAT_SPECS[format];
  const { width, height } = spec;

  const [dishImg, logoImg] = await Promise.all([
    loadImage(dishImageSrc),
    elements.showLogo ? loadImage(logoSrc).catch(() => null) : Promise.resolve(null),
    preloadFarofaShirtFont(),
  ]);

  const [brandTop, brandBottom] = splitFarofaBrandLines(brandFooterTitle || 'FAROFA SUBURBANA');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Navegador sem suporte a geração local em Canvas.');

    // 1. Background layer
    ctx.fillStyle = colors.topBg;
    ctx.fillRect(0, 0, width, height);

    if (layoutMode === 'fullbleed') {
      drawCover(ctx, dishImg, 0, 0, width, height);
      if (scrimOpacity > 0) {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, `rgba(28, 25, 23, ${(scrimOpacity * 0.85).toFixed(2)})`);
        grad.addColorStop(0.45, `rgba(28, 25, 23, ${(scrimOpacity * 0.2).toFixed(2)})`);
        grad.addColorStop(1, `rgba(28, 25, 23, ${(scrimOpacity * 0.75).toFixed(2)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    } else if (colors.diagonal) {
      ctx.fillStyle = colors.bottomBg;
      ctx.beginPath();
      if (format === 'capa') {
        ctx.moveTo(width * 0.44, 0);
        ctx.lineTo(width, 0);
        ctx.lineTo(width, height);
        ctx.lineTo(width * 0.34, height);
      } else {
        ctx.moveTo(0, height * 0.44);
        ctx.lineTo(width, height * 0.62);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
      }
      ctx.closePath();
      ctx.fill();
    }

    const footerH = elements.showFooter
      ? format === 'capa'
        ? 104
        : format === 'status'
          ? 230
          : 174
      : 0;

    // Assinatura oficial em duas faixas do uniforme Farofa Suburbana no topo da arte
    const topBandSingleH = format === 'capa' ? 42 : format === 'status' ? 74 : 56;
    const topBandTotalH = elements.showFooter
      ? drawFarofaTwoBandWordmark(ctx, {
          x: 0,
          y: 0,
          width,
          bandHeight: topBandSingleH,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 0,
          shadow: true,
        })
      : 0;

    if (format === 'capa') {
      const leftPad = 64;
      const textMaxW = layoutMode === 'fullbleed' ? width * 0.65 : width * 0.44;
      let curY = topBandTotalH + 62;

      if (elements.showHeaderCopy) {
        ctx.textAlign = 'left';
        if (eyebrow.trim()) {
          ctx.fillStyle = colors.eyebrowColor;
          ctx.font = '800 30px sans-serif';
          ctx.fillText(eyebrow.toUpperCase().slice(0, 34), leftPad, curY);
          curY += 72;
        }
        if (headline.trim()) {
          ctx.fillStyle = colors.titleColor;
          ctx.font = '900 58px Georgia, serif';
          const titleLines = wrapLines(ctx, headline.toUpperCase(), textMaxW, 2);
          for (const line of titleLines) {
            ctx.fillText(line, leftPad, curY);
            curY += 66;
          }
        }
      }

      if (elements.showBadge && badgeText.trim()) {
        ctx.font = '900 36px sans-serif';
        const txt = badgeText.trim().toUpperCase();
        const bw = Math.min(textMaxW, ctx.measureText(txt).width + 52);
        const bh = 66;
        const by = curY + 10;
        ctx.fillStyle = colors.badgeBg;
        ctx.fillRect(leftPad, by, bw, bh);
        ctx.fillStyle = colors.badgeText;
        ctx.textAlign = 'left';
        ctx.fillText(txt, leftPad + 26, by + 45);
      }

      if (layoutMode === 'framed') {
        const photoX = width * 0.52;
        const photoY = topBandTotalH + 28;
        const photoW = width * 0.43;
        const photoH = height - footerH - photoY - 34;
        if (elements.showFrame) {
          ctx.save();
          ctx.shadowColor = 'rgba(45,28,21,0.24)';
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = colors.frameColor;
          ctx.fillRect(photoX - 10, photoY - 10, photoW + 20, photoH + 20);
          ctx.restore();
        }
        drawCover(ctx, dishImg, photoX, photoY, photoW, photoH);
      }

      if (elements.showFooter) {
        const footerY = height - footerH;
        ctx.fillStyle = colors.footerBg;
        ctx.fillRect(0, footerY, width, footerH);
        ctx.fillStyle = colors.footerAccent;
        ctx.fillRect(0, footerY, width, 5);

        let tx = 52;
        if (logoImg) {
          ctx.drawImage(logoImg, 44, footerY - 26, 126, 126);
          tx = 196;
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = colors.footerText;
        ctx.font = '800 28px sans-serif';
        ctx.fillText(
          (brandFooterTitle || storeSettingsNameFallback(brandFooterTitle)).toUpperCase().slice(0, 48),
          tx,
          footerY + 50
        );
        ctx.fillStyle = colors.footerAccent;
        ctx.font = '700 24px sans-serif';
        ctx.fillText(footerLine.toUpperCase().slice(0, 60), tx, footerY + 86);
      }
    } else {
      const isStatus = format === 'status';
      const padX = 72;
      const maxTextW = width - padX * 2;
      let y = topBandTotalH + (isStatus ? 92 : 68);

      if (elements.showHeaderCopy) {
        ctx.textAlign = 'center';
        if (eyebrow.trim()) {
          ctx.fillStyle = colors.eyebrowColor;
          ctx.font = isStatus ? '800 38px sans-serif' : '800 30px sans-serif';
          ctx.fillText(eyebrow.toUpperCase().slice(0, 34), width / 2, y);
          y += isStatus ? 82 : 60;
        }
        if (headline.trim()) {
          ctx.fillStyle = colors.titleColor;
          ctx.font = isStatus ? '900 72px Georgia, serif' : '900 50px Georgia, serif';
          const lines = wrapLines(ctx, headline.toUpperCase(), maxTextW, 2);
          for (const line of lines) {
            ctx.fillText(line, width / 2, y);
            y += isStatus ? 82 : 58;
          }
        }
      }

      if (elements.showBadge && badgeText.trim()) {
        ctx.textAlign = 'center';
        ctx.font = isStatus ? '900 48px sans-serif' : '900 36px sans-serif';
        const txt = badgeText.trim().toUpperCase();
        const bw = Math.min(maxTextW, ctx.measureText(txt).width + 68);
        const bh = isStatus ? 88 : 64;
        const bx = (width - bw) / 2;
        const by = y - (isStatus ? 18 : 10);
        ctx.fillStyle = colors.badgeBg;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = colors.badgeText;
        ctx.fillText(txt, width / 2, by + (isStatus ? 60 : 45));
        y = by + bh + (isStatus ? 40 : 24);
      } else {
        y += isStatus ? 22 : 12;
      }

      if (layoutMode === 'framed') {
        const photoMarginX = isStatus ? 82 : 114;
        const photoW = width - photoMarginX * 2;
        const availH = height - footerH - y - (isStatus ? 56 : 36);
        const photoH = Math.max(240, Math.min(availH, isStatus ? 920 : 500));
        const photoY = y + Math.max(0, (availH - photoH) / 2);

        if (elements.showFrame) {
          ctx.save();
          ctx.shadowColor = 'rgba(45,28,21,0.28)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 12;
          ctx.fillStyle = colors.frameColor;
          ctx.fillRect(photoMarginX - 12, photoY - 12, photoW + 24, photoH + 24);
          ctx.restore();
        }
        drawCover(ctx, dishImg, photoMarginX, photoY, photoW, photoH);
      }

      if (elements.showFooter) {
        const footerY = height - footerH;
        ctx.fillStyle = colors.footerBg;
        ctx.fillRect(0, footerY, width, footerH);
        ctx.fillStyle = colors.footerAccent;
        ctx.fillRect(0, footerY, width, 6);

        let tx = isStatus ? 64 : 52;
        if (logoImg) {
          const logoSize = isStatus ? 184 : 134;
          const logoX = isStatus ? 56 : 48;
          const logoY = footerY + (footerH - logoSize) / 2;
          ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
          tx = logoX + logoSize + 32;
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = colors.footerText;
        ctx.font = isStatus ? '900 36px sans-serif' : '900 28px sans-serif';
        ctx.fillText(
          (brandFooterTitle || 'FAROFA SUBURBANA').toUpperCase().slice(0, 32),
          tx,
          footerY + (isStatus ? 102 : 76)
        );

        ctx.fillStyle = colors.footerAccent;
        ctx.font = isStatus ? '800 30px sans-serif' : '800 24px sans-serif';
        ctx.fillText(
          footerLine.toUpperCase().slice(0, 38),
          tx,
          footerY + (isStatus ? 148 : 112)
        );

        ctx.fillStyle = colors.footerText;
        ctx.font = isStatus ? '600 22px sans-serif' : '600 19px sans-serif';
        ctx.fillText('PEÇA DIRETO NO APP · ENTREGA E RETIRADA', tx, footerY + (isStatus ? 190 : 146));
      }
    }

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((res) => resolve(res), 'image/jpeg', 0.93);
    });
    if (!blob) throw new Error('Falha ao gerar arquivo JPEG da arte.');

    const slug = (headline || 'arte')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 28);

    return {
      blob,
      fileName: `farofa-oferta-${format}-${slug || 'arte'}.jpg`,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function storeSettingsNameFallback(name: string): string {
  return name.trim() || 'FAROFA SUBURBANA';
}

export const DailyOfferPosterBuilder: React.FC<DailyOfferPosterBuilderProps> = ({
  storeSettings,
  marketingAssets = [],
  initialDraft = null,
  onFeedback,
}) => {
  const initialDish = SELECTABLE_DISHES[1] || SELECTABLE_DISHES[0];
  const [paletteKey, setPaletteKey] = useState<PaletteHierarchyKey>('mostarda');
  const [colors, setColors] = useState<CustomColorsState>(() => themeToColors(PALETTE_THEMES[0]));
  const [elements, setElements] = useState<ElementVisibilityState>({
    showLogo: true,
    showFrame: true,
    showFooter: true,
    showBadge: true,
    showHeaderCopy: true,
  });
  const [formatKey, setFormatKey] = useState<PosterFormatKey>('status');
  const [layoutMode, setLayoutMode] = useState<PhotoLayoutMode>('framed');
  const [scrimOpacity, setScrimOpacity] = useState<number>(0.42);
  const [mediaTab, setMediaTab] = useState<MediaLibraryTab>('pratos');
  const [selectedMediaId, setSelectedMediaId] = useState<string>(initialDish?.id || '');
  const [dishImageSrc, setDishImageSrc] = useState<string>(initialDish?.image || '');
  const [eyebrow, setEyebrow] = useState<string>('SAINDO AGORA DA CHAPA');
  const [headline, setHeadline] = useState<string>(initialDish?.name || 'BIFE À PARMEGIANA');
  const [badgeText, setBadgeText] = useState<string>(
    initialDish ? formatBRL(initialDish.price) : 'R$ 27,99'
  );
  const [brandFooterTitle, setBrandFooterTitle] = useState<string>(
    storeSettings.storeName || 'FAROFA SUBURBANA'
  );
  const [footerLine, setFooterLine] = useState<string>('SEG A SÁB · 10H ÀS 15H');
  const [showColorStudio, setShowColorStudio] = useState<boolean>(false);
  const [showElementsPanel, setShowElementsPanel] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);

  const customUploadUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (customUploadUrlRef.current) {
        URL.revokeObjectURL(customUploadUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.imageSrc) {
      setDishImageSrc(initialDraft.imageSrc);
      setSelectedMediaId('external-draft');
    }
    if (initialDraft.title !== undefined) setHeadline(initialDraft.title);
    if (initialDraft.eyebrow !== undefined) setEyebrow(initialDraft.eyebrow);
    if (initialDraft.badgeText !== undefined) setBadgeText(initialDraft.badgeText);
    if (initialDraft.format) setFormatKey(initialDraft.format);
    if (initialDraft.layoutMode) setLayoutMode(initialDraft.layoutMode);
  }, [initialDraft]);

  const formatSpec = FORMAT_SPECS[formatKey];
  const officialLogoUrl = resolveBrandLogoUrl(storeSettings.logoUrl || BRAND_SEAL_LOGO_URL);

  const handleApplyPalette = (key: PaletteHierarchyKey) => {
    const found = PALETTE_THEMES.find((p) => p.key === key) || PALETTE_THEMES[0];
    setPaletteKey(found.key);
    setColors(themeToColors(found));
  };

  const handleUpdateColor = <K extends keyof CustomColorsState>(
    field: K,
    value: CustomColorsState[K]
  ) => {
    setColors((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectDish = (dishId: string) => {
    const found = SELECTABLE_DISHES.find((d) => d.id === dishId);
    if (!found) return;
    setSelectedMediaId(found.id);
    setDishImageSrc(found.image || '');
    setHeadline(found.name);
    if (found.price > 0) {
      setBadgeText(formatBRL(found.price));
    }
  };

  const handleSelectAdAsset = (asset: OfferEditableMediaAsset) => {
    setSelectedMediaId(asset.id);
    setDishImageSrc(asset.imageSrc);
    const shortTitle = asset.title.split('—')[0].trim().slice(0, 38);
    if (shortTitle) setHeadline(shortTitle);
  };

  const handleSelectCupAsset = (cup: (typeof BRAND_JUICE_CUPS)[number]) => {
    setSelectedMediaId(cup.id);
    setDishImageSrc(cup.imageSrc);
    setHeadline(cup.name.slice(0, 38));
    setEyebrow('SUCO NATURAL GELADO');
  };

  const handleUploadCustomPhoto = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) {
      onFeedback?.({ type: 'err', text: 'Envie uma foto válida (JPG, PNG ou WebP).' });
      return;
    }
    if (customUploadUrlRef.current) {
      URL.revokeObjectURL(customUploadUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    customUploadUrlRef.current = nextUrl;
    setSelectedMediaId('custom');
    setDishImageSrc(nextUrl);
  };

  const handleExport = async (mode: 'download' | 'share') => {
    if (!dishImageSrc) {
      onFeedback?.({ type: 'err', text: 'Escolha uma foto ou arte primeiro.' });
      return;
    }
    setExporting(true);
    try {
      const { blob, fileName } = await renderOfferPosterBlob({
        format: formatKey,
        layoutMode,
        scrimOpacity,
        colors,
        elements,
        eyebrow,
        headline,
        badgeText,
        brandFooterTitle,
        footerLine,
        dishImageSrc,
        logoSrc: officialLogoUrl,
      });

      if (mode === 'share' && typeof navigator !== 'undefined' && navigator.share) {
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${storeSettings.storeName} — ${headline}`,
            text: `${eyebrow} ${headline} ${badgeText} · Peça direto no app!`,
            files: [file],
          });
          onFeedback?.({
            type: 'ok',
            text: 'Arte personalizada pronta para compartilhar.',
          });
          return;
        }
      }

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);

      onFeedback?.({
        type: 'ok',
        text: `Arte "${fileName}" salva (${formatSpec.width}×${formatSpec.height}px).`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      onFeedback?.({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao exportar arte.',
      });
    } finally {
      setExporting(false);
    }
  };

  const colorControls: Array<{
    key: Exclude<keyof CustomColorsState, 'diagonal'>;
    label: string;
  }> = [
    { key: 'topBg', label: 'Fundo principal' },
    { key: 'bottomBg', label: 'Fundo secundário' },
    { key: 'titleColor', label: 'Título' },
    { key: 'eyebrowColor', label: 'Chamada' },
    { key: 'badgeBg', label: 'Faixa preço' },
    { key: 'badgeText', label: 'Texto preço' },
    { key: 'footerBg', label: 'Fundo rodapé' },
    { key: 'footerText', label: 'Texto rodapé' },
    { key: 'footerAccent', label: 'Detalhe rodapé' },
    { key: 'frameColor', label: 'Moldura foto' },
  ];

  return (
    <section className="font-calm-ui bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-4 sm:p-5 space-y-5 text-[#2D1C15]">
      <div className="border-b border-[#2D1C15]/8 pb-3.5 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs text-[#6B4D3E]">
            Estúdio Editável · Fotos, Publicidade, Textos, Paletas &amp; Elementos
          </p>
          <h3 className="font-brand-logo text-lg sm:text-xl font-bold text-[#2D1C15]">
            Criador de Oferta &amp; Promoção
          </h3>
        </div>

        {/* Minimalist Format Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F1E9] border border-[#2D1C15]/10">
          {(Object.keys(FORMAT_SPECS) as PosterFormatKey[]).map((key) => {
            const spec = FORMAT_SPECS[key];
            const active = key === formatKey;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFormatKey(key)}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                {spec.ratioLabel} · {spec.label.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls — Calm, Structured, Minimalist */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Image Source (Dishes, All Advertising Photos, Cups, or Phone Upload) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#2D1C15] inline-flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>1. Imagem ou Arte de Publicidade</span>
              </span>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F5F1E9] border border-[#2D1C15]/10">
                  {(
                    [
                      { id: 'pratos', label: 'Pratos' },
                      { id: 'publicidade', label: `Publicidade (${marketingAssets.length})` },
                      { id: 'copos', label: `Copos (${BRAND_JUICE_CUPS.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMediaTab(tab.id)}
                      className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        mediaTab === tab.id
                          ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                          : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <label className="min-h-[34px] px-2.5 rounded-lg border border-[#2D1C15]/14 bg-[#FFFFFF] hover:bg-[#FAF6EA] text-[#2D1C15] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Celular</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      handleUploadCustomPhoto(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {mediaTab === 'pratos' && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[176px] overflow-y-auto pr-1">
                {SELECTABLE_DISHES.map((dish) => {
                  const active = selectedMediaId === dish.id;
                  return (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() => handleSelectDish(dish.id)}
                      className={`p-1.5 rounded-lg border text-left transition-colors flex items-center gap-2 min-w-0 ${
                        active
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#FAF6EA]'
                      }`}
                    >
                      <img
                        src={dish.image}
                        alt={dish.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded object-cover shrink-0 bg-[#EFEAE0]"
                      />
                      <span className="text-[11px] font-medium leading-tight line-clamp-2">
                        {dish.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {mediaTab === 'publicidade' && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {marketingAssets.map((asset) => {
                  const active = selectedMediaId === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => handleSelectAdAsset(asset)}
                      className={`p-1.5 rounded-lg border text-left transition-colors space-y-1 min-w-0 ${
                        active
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#FAF6EA]'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full rounded overflow-hidden bg-[#EFEAE0]">
                        <img
                          src={asset.imageSrc}
                          alt={asset.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="block text-[10px] font-medium leading-tight truncate">
                        {asset.title.split('—')[0].trim()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {mediaTab === 'copos' && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 max-h-[200px] overflow-y-auto pr-1">
                {BRAND_JUICE_CUPS.map((cup) => {
                  const active = selectedMediaId === cup.id;
                  return (
                    <button
                      key={cup.id}
                      type="button"
                      onClick={() => handleSelectCupAsset(cup)}
                      className={`p-1.5 rounded-lg border text-left transition-colors space-y-1 min-w-0 ${
                        active
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#FAF6EA]'
                      }`}
                    >
                      <div className="aspect-square w-full rounded overflow-hidden bg-[#EFEAE0]">
                        <img
                          src={cup.imageSrc}
                          alt={cup.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="block text-[10px] font-medium leading-tight truncate">
                        {cup.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Layout Framing Mode (Framed vs Full Bleed) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F5F1E9] border border-[#2D1C15]/10">
                <button
                  type="button"
                  onClick={() => setLayoutMode('framed')}
                  className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-medium transition-colors ${
                    layoutMode === 'framed'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                      : 'text-[#6B4D3E]'
                  }`}
                >
                  Foto com Moldura
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('fullbleed')}
                  className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-medium transition-colors ${
                    layoutMode === 'fullbleed'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                      : 'text-[#6B4D3E]'
                  }`}
                >
                  Arte Fundo Inteiro
                </button>
              </div>

              {layoutMode === 'fullbleed' && (
                <label className="flex items-center gap-2 text-[11px] text-[#6B4D3E]">
                  <span>Contraste sobre foto</span>
                  <input
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={scrimOpacity}
                    onChange={(e) => setScrimOpacity(Number(e.target.value))}
                    className="w-24 accent-[#3E482A]"
                  />
                  <span className="font-mono tabular-nums w-8">
                    {Math.round(scrimOpacity * 100)}%
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* 2. Editable Copy Fields */}
          <div className="space-y-3 pt-4 border-t border-[#2D1C15]/8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#2D1C15]">
                2. Textos da Arte
              </span>
              <div className="flex flex-wrap gap-1">
                {HOOK_SUGGESTIONS.slice(0, 4).map((hook) => (
                  <button
                    key={hook}
                    type="button"
                    onClick={() => setEyebrow(hook)}
                    className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-colors ${
                      eyebrow === hook
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#5C473C] hover:bg-[#FAF6EA]'
                    }`}
                  >
                    {hook}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#6B4D3E]">Chamada superior</span>
                <input
                  type="text"
                  maxLength={34}
                  value={eyebrow}
                  onChange={(e) => setEyebrow(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#FDFCF9] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#6B4D3E]">
                  Destaque (preço ou cupom)
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="Ex: R$ 23,99 ou CUPOM PRIMEIROAPP"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#FDFCF9] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#6B4D3E]">
                  Título principal
                </span>
                <input
                  type="text"
                  maxLength={42}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#FDFCF9] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#6B4D3E]">
                  Horário ou legenda do rodapé
                </span>
                <input
                  type="text"
                  maxLength={42}
                  value={footerLine}
                  onChange={(e) => setFooterLine(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#FDFCF9] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15]"
                />
              </label>
            </div>
          </div>

          {/* 3. Palette Presets + Collapsible Fine Color & Elements Studio */}
          <div className="space-y-3 pt-4 border-t border-[#2D1C15]/8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#2D1C15] inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>3. Paleta de Cores &amp; Elementos</span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowColorStudio((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                    showColorStudio
                      ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#FAF6EA]'
                  }`}
                >
                  <span>Editar Cores</span>
                  {showColorStudio ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowElementsPanel((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                    showElementsPanel
                      ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#FAF6EA]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Elementos</span>
                </button>
              </div>
            </div>

            {/* 5 Clean Palette Swatch Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {PALETTE_THEMES.map((item) => {
                const active = item.key === paletteKey;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleApplyPalette(item.key)}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-lg border text-left transition-colors flex items-center gap-2 ${
                      active
                        ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#FAF6EA]'
                    }`}
                  >
                    <span className="flex items-center shrink-0 rounded overflow-hidden border border-black/15">
                      <span className="w-2.5 h-5" style={{ backgroundColor: item.swatchA }} />
                      <span className="w-2.5 h-5" style={{ backgroundColor: item.swatchB }} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold leading-tight truncate">
                        {item.label.split(' ')[0]}
                      </span>
                      <span
                        className={`block text-[10px] leading-tight truncate ${
                          active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                        }`}
                      >
                        {item.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Fine Color Editor (Expandable, Clean) */}
            {showColorStudio && (
              <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FDFCF9] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2D1C15] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={colors.diagonal}
                      onChange={(e) => handleUpdateColor('diagonal', e.target.checked)}
                      className="rounded accent-[#3E482A]"
                    />
                    <span>Usar corte diagonal de fundo</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleApplyPalette(paletteKey)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#2D1C15]/12 bg-[#FFFFFF] hover:bg-[#FAF6EA] text-[11px] font-medium text-[#5C473C] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restaurar paleta</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {colorControls.map((ctrl) => (
                    <label
                      key={ctrl.key}
                      className="rounded-lg border border-[#2D1C15]/10 bg-[#FFFFFF] p-2 space-y-1.5 cursor-pointer"
                    >
                      <span className="block text-[10px] font-medium text-[#6B4D3E] truncate">
                        {ctrl.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={colors[ctrl.key]}
                          onChange={(e) => handleUpdateColor(ctrl.key, e.target.value)}
                          className="w-6 h-6 rounded border border-black/15 cursor-pointer bg-transparent shrink-0"
                        />
                        <span className="font-mono text-[10px] text-[#2D1C15] uppercase truncate">
                          {colors[ctrl.key]}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Quick Brand Swatches for Primary Background */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2D1C15]/8">
                  <span className="text-[10px] text-[#6B4D3E] mr-1">Fundo rápido:</span>
                  {QUICK_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => handleUpdateColor('topBg', hex)}
                      aria-label={`Aplicar cor ${hex} no fundo`}
                      className="w-6 h-6 rounded-full border border-black/20 hover:scale-105 transition-transform"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Toggleable Elements Panel */}
            {showElementsPanel && (
              <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FDFCF9] p-3.5 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'showHeaderCopy', label: 'Chamada e Título' },
                      { key: 'showBadge', label: 'Faixa de Preço/Cupom' },
                      { key: 'showFrame', label: 'Moldura da Foto' },
                      { key: 'showLogo', label: 'Logo Oficial' },
                      { key: 'showFooter', label: 'Rodapé Institucional' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="min-h-[38px] px-2.5 rounded-lg border border-[#2D1C15]/10 bg-[#FFFFFF] flex items-center gap-2 text-xs text-[#2D1C15] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={elements[item.key]}
                        onChange={(e) =>
                          setElements((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="rounded accent-[#3E482A]"
                      />
                      <span className="truncate">{item.label}</span>
                    </label>
                  ))}
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#6B4D3E]">
                    Nome da marca no rodapé
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    value={brandFooterTitle}
                    onChange={(e) => setBrandFooterTitle(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Minimalist Action Row */}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport('share')}
              className="min-h-[44px] px-4 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF6EA] disabled:opacity-55 border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>{exporting ? 'Gerando...' : 'Enviar / Postar'}</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport('download')}
              className="min-h-[44px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-55 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{exporting ? 'Salvando...' : `Baixar (${formatSpec.ratioLabel})`}</span>
            </button>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="lg:col-span-5 bg-[#F8F5EE] border border-[#2D1C15]/10 rounded-xl p-4 flex flex-col items-center justify-center gap-2.5">
          <p className="text-xs text-[#6B4D3E] tabular-nums">
            Prévia ao vivo · {formatSpec.width} × {formatSpec.height} px
          </p>

          <div
            className={`w-full ${formatSpec.previewClass} relative overflow-hidden shadow-lg border border-[#2D1C15]/15 flex flex-col justify-between select-none`}
            style={{ backgroundColor: colors.topBg }}
          >
            {/* Fullbleed Image Layer */}
            {layoutMode === 'fullbleed' && dishImageSrc && (
              <>
                <img
                  src={dishImageSrc}
                  alt={headline}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                {scrimOpacity > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(180deg, rgba(28,25,23,${(scrimOpacity * 0.85).toFixed(2)}) 0%, rgba(28,25,23,${(scrimOpacity * 0.2).toFixed(2)}) 45%, rgba(28,25,23,${(scrimOpacity * 0.75).toFixed(2)}) 100%)`,
                    }}
                  />
                )}
              </>
            )}

            {/* Diagonal Split Layer (Framed Mode) */}
            {layoutMode === 'framed' && colors.diagonal && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundColor: colors.bottomBg,
                  clipPath:
                    formatKey === 'capa'
                      ? 'polygon(44% 0, 100% 0, 100% 100%, 34% 100%)'
                      : 'polygon(0 46%, 100% 62%, 100% 100%, 0 100%)',
                }}
              />
            )}

            {/* Signature Two-Band Uniform Header in Live Preview */}
            {elements.showFooter && (() => {
              const [pTop, pBottom] = splitFarofaBrandLines(brandFooterTitle || 'FAROFA SUBURBANA');
              return (
                <div className="relative z-10 w-full shrink-0 shadow-md">
                  <div className="bg-[#E5A817] text-[#2D1C15] text-center py-1 px-2">
                    <p
                      className={`font-['Merriweather',Georgia,serif] font-black uppercase tracking-[0.07em] leading-none ${
                        formatKey === 'capa' ? 'text-xs' : 'text-sm sm:text-base'
                      }`}
                    >
                      {pTop}
                    </p>
                  </div>
                  <div className="bg-[#2D1C15] text-[#FAF6EA] text-center py-1 px-2">
                    <p
                      className={`font-['Merriweather',Georgia,serif] font-black uppercase tracking-[0.07em] leading-none ${
                        formatKey === 'capa' ? 'text-xs' : 'text-sm sm:text-base'
                      }`}
                    >
                      {pBottom}
                    </p>
                  </div>
                </div>
              );
            })()}

            {formatKey === 'capa' ? (
              <>
                <div className="relative z-10 flex-1 grid grid-cols-12 items-center gap-2 px-4 pt-3 pb-2">
                  <div
                    className={`${layoutMode === 'fullbleed' ? 'col-span-9' : 'col-span-6'} space-y-1 text-left`}
                  >
                    {elements.showHeaderCopy && eyebrow.trim() && (
                      <p
                        className="text-[9px] font-extrabold uppercase tracking-wider leading-tight"
                        style={{ color: colors.eyebrowColor }}
                      >
                        {eyebrow}
                      </p>
                    )}
                    {elements.showHeaderCopy && headline.trim() && (
                      <p
                        className="font-brand-logo text-base sm:text-lg font-black uppercase leading-none"
                        style={{ color: colors.titleColor }}
                      >
                        {headline}
                      </p>
                    )}
                    {elements.showBadge && badgeText.trim() && (
                      <span
                        className="inline-block mt-1 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                        style={{ backgroundColor: colors.badgeBg, color: colors.badgeText }}
                      >
                        {badgeText}
                      </span>
                    )}
                  </div>
                  {layoutMode === 'framed' && (
                    <div className="col-span-6 h-full flex items-center justify-center">
                      <div
                        className={`w-full aspect-[4/3] overflow-hidden ${elements.showFrame ? 'p-1 shadow-md' : ''}`}
                        style={{
                          backgroundColor: elements.showFrame ? colors.frameColor : 'transparent',
                        }}
                      >
                        <img
                          src={dishImageSrc}
                          alt={headline}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {elements.showFooter && (
                  <div
                    className="relative z-10 px-3 py-1.5 flex items-center gap-2 border-t-2"
                    style={{
                      backgroundColor: colors.footerBg,
                      borderTopColor: colors.footerAccent,
                    }}
                  >
                    {elements.showLogo && (
                      <img
                        src={officialLogoUrl}
                        alt="Logo"
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 object-contain shrink-0"
                      />
                    )}
                    <div className="min-w-0 leading-tight">
                      <p
                        className="text-[9px] font-extrabold uppercase truncate"
                        style={{ color: colors.footerText }}
                      >
                        {brandFooterTitle}
                      </p>
                      <p
                        className="text-[8px] font-bold uppercase truncate"
                        style={{ color: colors.footerAccent }}
                      >
                        {footerLine}
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="relative z-10 px-4 pt-4 pb-2 text-center space-y-1">
                  {elements.showHeaderCopy && eyebrow.trim() && (
                    <p
                      className="text-[10px] font-extrabold uppercase tracking-widest leading-tight"
                      style={{ color: colors.eyebrowColor }}
                    >
                      {eyebrow}
                    </p>
                  )}
                  {elements.showHeaderCopy && headline.trim() && (
                    <p
                      className={`font-brand-logo font-black uppercase leading-tight ${
                        formatKey === 'status' ? 'text-xl' : 'text-lg'
                      }`}
                      style={{ color: colors.titleColor }}
                    >
                      {headline}
                    </p>
                  )}
                  {elements.showBadge && badgeText.trim() && (
                    <div className="pt-0.5">
                      <span
                        className="inline-block px-3 py-1 text-xs font-black uppercase tracking-wider"
                        style={{ backgroundColor: colors.badgeBg, color: colors.badgeText }}
                      >
                        {badgeText}
                      </span>
                    </div>
                  )}
                </div>

                <div className="relative z-10 flex-1 px-5 py-2 flex items-center justify-center min-h-0">
                  {layoutMode === 'framed' && (
                    <div
                      className={`w-full max-h-full aspect-[4/3] overflow-hidden ${elements.showFrame ? 'p-1.5 shadow-lg' : ''}`}
                      style={{
                        backgroundColor: elements.showFrame ? colors.frameColor : 'transparent',
                      }}
                    >
                      <img
                        src={dishImageSrc}
                        alt={headline}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {elements.showFooter && (
                  <div
                    className="relative z-10 px-3 py-2.5 flex items-center gap-2.5 border-t-2"
                    style={{
                      backgroundColor: colors.footerBg,
                      borderTopColor: colors.footerAccent,
                    }}
                  >
                    {elements.showLogo && (
                      <img
                        src={officialLogoUrl}
                        alt="Logo"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 object-contain shrink-0"
                      />
                    )}
                    <div className="min-w-0 leading-tight">
                      <p
                        className="text-[10px] font-black uppercase tracking-wide truncate"
                        style={{ color: colors.footerText }}
                      >
                        {brandFooterTitle}
                      </p>
                      <p
                        className="text-[9px] font-extrabold uppercase truncate"
                        style={{ color: colors.footerAccent }}
                      >
                        {footerLine}
                      </p>
                      <p
                        className="text-[8px] font-semibold uppercase truncate opacity-85"
                        style={{ color: colors.footerText }}
                      >
                        Peça direto no app
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

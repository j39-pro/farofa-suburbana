import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Maximize2,
  MoreVertical,
  Printer,
  QrCode,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MenuItemRecord, StoreSettings } from '../../types/order';
import { DISH_OPTIONS, PORTION_ITEMS, formatBRL } from '../../data/catalog';
import { buildShareableStoreUrl } from '../../utils/appRoutes';
import { buildPixBrCode } from '../../utils/pixBrCode';
import {
  drawFarofaTwoBandWordmark,
  preloadFarofaShirtFont,
  splitFarofaBrandLines,
} from '../../utils/farofaBandLockup';
import heroContrafileImg from '../../assets/images/h03_bovino_contrafile_hero_1796238775532.jpg';
import heroParmegianaImg from '../../assets/images/h03_bovino_parmegiana_macro_1796238777867.jpg';
import heroFrangoImg from '../../assets/images/h03_frango_grelhado_mesa_1796238786833.jpg';
import heroPeixeImg from '../../assets/images/h03_peixe_dore_topo_1796238780452.jpg';
import heroFrangoParmImg from '../../assets/images/h03_frango_parmegiana_angulo_1796238786266.jpg';

interface SeasonalMenuPrintStudioProps {
  storeSettings: StoreSettings;
  menuItems?: MenuItemRecord[];
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

type AestheticId =
  | 'classico'
  | 'geez'
  | 'latina'
  | 'urbana'
  | 'ondas'
  | 'quentinha'
  | 'oferta'
  | 'vitrine'
  | 'sacia'
  | 'saborcasa'
  | 'madeira'
  | 'pratododia';
type SeasonId = 'primavera' | 'verao' | 'outono' | 'inverno';
type PaletteId = 'creme' | 'oliva' | 'mostarda' | 'cafe';
type PrintFormatId = 'filipeta' | 'a5' | 'a4' | 'a3' | 'a2';
type FontChoiceId = 'padrao' | 'editorial' | 'impacto' | 'caseira' | 'geez';
type SideViewMode = 'both' | 'front' | 'back';
type CanvasSide = 'front' | 'back';
type MenuDrawerTab = 'estilo' | 'medida' | 'texto';

interface SlideCustomization {
  seasonId: SeasonId;
  paletteId: PaletteId;
  formatId: PrintFormatId;
  fontChoice: FontChoiceId;
  customPhrase: string;
  showPrices: boolean;
}

interface AestheticSpec {
  id: AestheticId;
  group: 'editorial' | 'comercial' | 'mesa';
  name: string;
  subtitle: string;
  fontHint: string;
  defaultPalette: PaletteId;
  defaultSeason: SeasonId;
}

interface FontChoiceSpec {
  id: FontChoiceId;
  label: string;
  hint: string;
  displayFamily: string;
  bodyFamily: string;
}

interface SeasonSpec {
  id: SeasonId;
  name: string;
  shortName: string;
  subtitle: string;
  geezSeasonWord: string;
  tagline: string;
  latinHeadline: string;
  heroTitle: string;
  heroCaption: string;
  heroImage: string;
  trioImages: [string, string, string];
  trioLabels: [string, string, string];
  backHeadline: string;
}

interface PaletteSpec {
  id: PaletteId;
  name: string;
  shortName: string;
  swatchHex: string;
  bg: string;
  surface: string;
  surfaceSoft: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  secondary: string;
  gold: string;
  hairline: string;
  footerBg: string;
  footerText: string;
  footerMuted: string;
  footerAccent: string;
  waveTop: string;
  waveMid: string;
  waveLow: string;
  waveTopText: string;
  waveMidText: string;
  waveLowText: string;
  isDark: boolean;
}

interface PrintFormatSpec {
  id: PrintFormatId;
  label: string;
  shortLabel: string;
  dimensionsMm: string;
  useCase: string;
  pageCssSize: string;
  isSlim: boolean;
  previewW: number;
  previewH: number;
  exportW: number;
  exportH: number;
}

const FONT_CHOICES: Record<FontChoiceId, FontChoiceSpec> = {
  padrao: {
    id: 'padrao',
    label: 'Padrão do Estilo',
    hint: 'Tipografia original',
    displayFamily: '',
    bodyFamily: '',
  },
  editorial: {
    id: 'editorial',
    label: 'Editorial Clássica',
    hint: 'Playfair + Cormorant',
    displayFamily: '"Playfair Display", Georgia, serif',
    bodyFamily: '"Cormorant Garamond", Georgia, serif',
  },
  impacto: {
    id: 'impacto',
    label: 'Impacto Forte',
    hint: 'Anton + Montserrat',
    displayFamily: '"Anton", sans-serif',
    bodyFamily: '"Montserrat", sans-serif',
  },
  caseira: {
    id: 'caseira',
    label: 'Caseira Acolhedora',
    hint: 'Fraunces + Plus Jakarta',
    displayFamily: '"Fraunces", Georgia, serif',
    bodyFamily: '"Plus Jakarta Sans", sans-serif',
  },
  geez: {
    id: 'geez',
    label: "Solene Ge'ez",
    hint: "Cinzel + Ge'ez",
    displayFamily: '"Cinzel", "Noto Serif Ethiopic", serif',
    bodyFamily: '"Cormorant Garamond", Georgia, serif',
  },
};

const FONT_CHOICE_ORDER: FontChoiceId[] = ['padrao', 'editorial', 'impacto', 'caseira', 'geez'];

const PRESET_PHRASES: string[] = [
  'Sabor de casa, feito na hora para o seu almoço.',
  'Comida de verdade, porção farta e entrega rápida.',
  'Peça direto no app sem taxa · Quentinha na sua mesa.',
  'Tempero da casa, arroz soltinho e farofa crocante.',
];

const AESTHETICS: Record<AestheticId, AestheticSpec> = {
  classico: {
    id: 'classico',
    group: 'editorial',
    name: 'Padrão Clássico',
    subtitle: 'Original · Foto + Trio',
    fontHint: 'Bricolage + Plus Jakarta',
    defaultPalette: 'creme',
    defaultSeason: 'primavera',
  },
  geez: {
    id: 'geez',
    group: 'editorial',
    name: "Tipografia Ge'ez",
    subtitle: 'Pura tipografia etíope',
    fontHint: "Cinzel + Cormorant + Ge'ez",
    defaultPalette: 'creme',
    defaultSeason: 'outono',
  },
  latina: {
    id: 'latina',
    group: 'editorial',
    name: 'Editorial Latino',
    subtitle: 'Split revista + itálicos',
    fontHint: 'Playfair + Cormorant',
    defaultPalette: 'oliva',
    defaultSeason: 'primavera',
  },
  urbana: {
    id: 'urbana',
    group: 'editorial',
    name: 'Cartaz Urbano',
    subtitle: 'Blocos e contraste alto',
    fontHint: 'Anton + Syne',
    defaultPalette: 'mostarda',
    defaultSeason: 'verao',
  },
  ondas: {
    id: 'ondas',
    group: 'comercial',
    name: 'Ondas & Faixas',
    subtitle: 'Camadas curvas + tags',
    fontHint: 'Caveat + Plus Jakarta',
    defaultPalette: 'oliva',
    defaultSeason: 'verao',
  },
  quentinha: {
    id: 'quentinha',
    group: 'comercial',
    name: 'Banner Quentinha',
    subtitle: 'Arco + fita dourada',
    fontHint: 'Fraunces + Oswald',
    defaultPalette: 'creme',
    defaultSeason: 'inverno',
  },
  oferta: {
    id: 'oferta',
    group: 'comercial',
    name: 'Faixa de Rua',
    subtitle: 'Raios + selo destaque',
    fontHint: 'Anton + Bricolage',
    defaultPalette: 'mostarda',
    defaultSeason: 'outono',
  },
  vitrine: {
    id: 'vitrine',
    group: 'comercial',
    name: 'Vitrine Dinâmica',
    subtitle: 'Bloco + faixa inclinada',
    fontHint: 'Anton + Montserrat',
    defaultPalette: 'creme',
    defaultSeason: 'verao',
  },
  sacia: {
    id: 'sacia',
    group: 'mesa',
    name: 'Sabor que Sacia',
    subtitle: '3 pratos + selo circular',
    fontHint: 'Anton + Caveat',
    defaultPalette: 'cafe',
    defaultSeason: 'inverno',
  },
  saborcasa: {
    id: 'saborcasa',
    group: 'mesa',
    name: 'Sabor de Casa',
    subtitle: 'Brasão + prato grande',
    fontHint: 'Fraunces + Caveat',
    defaultPalette: 'cafe',
    defaultSeason: 'outono',
  },
  madeira: {
    id: 'madeira',
    group: 'mesa',
    name: 'Mesa de Madeira',
    subtitle: 'Tábua rústica + prato topo',
    fontHint: 'Fraunces + Plus Jakarta',
    defaultPalette: 'cafe',
    defaultSeason: 'outono',
  },
  pratododia: {
    id: 'pratododia',
    group: 'mesa',
    name: 'Prato do Dia',
    subtitle: 'Título 3D + 3 quadros',
    fontHint: 'Anton + Montserrat',
    defaultPalette: 'mostarda',
    defaultSeason: 'primavera',
  },
};

const EDITORIAL_AESTHETICS: AestheticId[] = ['classico', 'geez', 'latina', 'urbana'];
const COMMERCIAL_AESTHETICS: AestheticId[] = ['ondas', 'quentinha', 'oferta', 'vitrine'];
const MESA_AESTHETICS: AestheticId[] = ['sacia', 'saborcasa', 'madeira', 'pratododia'];
const ALL_AESTHETICS: AestheticId[] = [
  ...EDITORIAL_AESTHETICS,
  ...COMMERCIAL_AESTHETICS,
  ...MESA_AESTHETICS,
];

const SEASONS: Record<SeasonId, SeasonSpec> = {
  primavera: {
    id: 'primavera',
    name: 'Primavera',
    shortName: 'Primav.',
    subtitle: 'Frescor & Leveza',
    geezSeasonWord: 'ጸደይ',
    tagline: 'Comida fresca, tempero leve e preparo na hora para o seu almoço.',
    latinHeadline: 'Frescor no Prato',
    heroTitle: 'Filé de Peixe à Doré',
    heroCaption: 'Crocante por fora, macio por dentro, com limão e salada fresca',
    heroImage: heroPeixeImg,
    trioImages: [heroFrangoImg, heroContrafileImg, heroParmegianaImg],
    trioLabels: ['Frango Grelhado', 'Contra-Filé', 'Parmegiana'],
    backHeadline: 'Pague com PIX na entrega ou retirada',
  },
  verao: {
    id: 'verao',
    name: 'Verão',
    shortName: 'Verão',
    subtitle: 'Sol & Energia',
    geezSeasonWord: 'በጋ',
    tagline: 'Sabor leve, rápido e bem servido para encarar o ritmo do dia.',
    latinHeadline: 'Sol, Chapa & Sabor',
    heroTitle: 'Franguinho Grelhado',
    heroCaption: 'Na chapa com farofa crocante, feijão fresquinho e acompanhamentos',
    heroImage: heroFrangoImg,
    trioImages: [heroPeixeImg, heroContrafileImg, heroFrangoParmImg],
    trioLabels: ['Peixe à Doré', 'Contra-Filé', 'Frango Parmegiana'],
    backHeadline: 'PIX instantâneo em segundos',
  },
  outono: {
    id: 'outono',
    name: 'Outono',
    shortName: 'Outono',
    subtitle: 'Sabor & Aconchego',
    geezSeasonWord: 'መጸው',
    tagline: 'Carne no ponto certo, arroz soltinho e farofa feita na casa.',
    latinHeadline: 'Tempero de Verdade',
    heroTitle: 'Contra-Filé na Chapa',
    heroCaption: 'Suculento, acebolado na hora, servido com farofa da casa e fritas',
    heroImage: heroContrafileImg,
    trioImages: [heroParmegianaImg, heroFrangoImg, heroPeixeImg],
    trioLabels: ['Parmegiana', 'Frango Grelhado', 'Peixe à Doré'],
    backHeadline: 'Escaneie o QR Code PIX abaixo',
  },
  inverno: {
    id: 'inverno',
    name: 'Inverno',
    shortName: 'Inverno',
    subtitle: 'Fartura & Quentinho',
    geezSeasonWord: 'ክረምት',
    tagline: 'Almoço quentinho, molho artesanal e fartura que abraça.',
    latinHeadline: 'Fartura na Mesa',
    heroTitle: 'Bife à Parmegiana',
    heroCaption: 'Queijo gratinado, molho artesanal da cozinha e acompanhamentos completos',
    heroImage: heroParmegianaImg,
    trioImages: [heroContrafileImg, heroFrangoParmImg, heroPeixeImg],
    trioLabels: ['Contra-Filé', 'Frango Parmegiana', 'Peixe à Doré'],
    backHeadline: 'Pagamento rápido via PIX oficial',
  },
};

const SEASON_ORDER: SeasonId[] = ['primavera', 'verao', 'outono', 'inverno'];

const PALETTES: Record<PaletteId, PaletteSpec> = {
  creme: {
    id: 'creme',
    name: 'Creme Marfim',
    shortName: 'Creme',
    swatchHex: '#FAF6EA',
    bg: '#FAF6EA',
    surface: '#FFFFFF',
    surfaceSoft: '#EFE7D4',
    text: '#2D1C15',
    muted: '#6B4D3E',
    accent: '#3E482A',
    accentText: '#FAF6EA',
    secondary: '#E8A60F',
    gold: '#C98A08',
    hairline: 'rgba(45, 28, 21, 0.18)',
    footerBg: '#3E482A',
    footerText: '#FAF6EA',
    footerMuted: '#D6DEC8',
    footerAccent: '#F0B41E',
    waveTop: '#3E482A',
    waveMid: '#E8A60F',
    waveLow: '#FAF6EA',
    waveTopText: '#FAF6EA',
    waveMidText: '#2D1C15',
    waveLowText: '#2D1C15',
    isDark: false,
  },
  oliva: {
    id: 'oliva',
    name: 'Verde Oliva',
    shortName: 'Oliva',
    swatchHex: '#3E482A',
    bg: '#3E482A',
    surface: '#323B21',
    surfaceSoft: '#495532',
    text: '#FAF6EA',
    muted: '#D6DEC8',
    accent: '#F0B41E',
    accentText: '#2D1C15',
    secondary: '#F0B41E',
    gold: '#F0B41E',
    hairline: 'rgba(250, 246, 234, 0.24)',
    footerBg: '#2D1C15',
    footerText: '#FAF6EA',
    footerMuted: '#DCC9B8',
    footerAccent: '#F0B41E',
    waveTop: '#2D1C15',
    waveMid: '#3E482A',
    waveLow: '#FAF6EA',
    waveTopText: '#FAF6EA',
    waveMidText: '#FAF6EA',
    waveLowText: '#2D1C15',
    isDark: true,
  },
  mostarda: {
    id: 'mostarda',
    name: 'Amarelo Mostarda',
    shortName: 'Mostarda',
    swatchHex: '#E8A60F',
    bg: '#E8A60F',
    surface: '#FFF8E6',
    surfaceSoft: '#F3CB64',
    text: '#2D1C15',
    muted: '#533524',
    accent: '#2D1C15',
    accentText: '#FAF6EA',
    secondary: '#3E482A',
    gold: '#2D1C15',
    hairline: 'rgba(45, 28, 21, 0.22)',
    footerBg: '#2D1C15',
    footerText: '#FAF6EA',
    footerMuted: '#E5D5C5',
    footerAccent: '#F0B41E',
    waveTop: '#2D1C15',
    waveMid: '#E8A60F',
    waveLow: '#FAF6EA',
    waveTopText: '#FAF6EA',
    waveMidText: '#2D1C15',
    waveLowText: '#2D1C15',
    isDark: false,
  },
  cafe: {
    id: 'cafe',
    name: 'Marrom Café',
    shortName: 'Café',
    swatchHex: '#2D1C15',
    bg: '#2D1C15',
    surface: '#3B261D',
    surfaceSoft: '#4A3024',
    text: '#FAF6EA',
    muted: '#DECBB9',
    accent: '#F0B41E',
    accentText: '#2D1C15',
    secondary: '#A9BC80',
    gold: '#F0B41E',
    hairline: 'rgba(250, 246, 234, 0.22)',
    footerBg: '#3E482A',
    footerText: '#FAF6EA',
    footerMuted: '#D6DEC8',
    footerAccent: '#F0B41E',
    waveTop: '#3E482A',
    waveMid: '#2D1C15',
    waveLow: '#E8A60F',
    waveTopText: '#FAF6EA',
    waveMidText: '#FAF6EA',
    waveLowText: '#2D1C15',
    isDark: true,
  },
};

const PALETTE_ORDER: PaletteId[] = ['creme', 'oliva', 'mostarda', 'cafe'];

const PRINT_FORMATS: Record<PrintFormatId, PrintFormatSpec> = {
  filipeta: {
    id: 'filipeta',
    label: 'Filipeta Bag',
    shortLabel: 'Filipeta',
    dimensionsMm: '10×20 cm',
    useCase: 'Para a bag do entregador, sacolas, balcões e comércio local',
    pageCssSize: '100mm 200mm',
    isSlim: true,
    previewW: 520,
    previewH: 1040,
    exportW: 1181,
    exportH: 2362,
  },
  a5: {
    id: 'a5',
    label: 'Escudo A5',
    shortLabel: 'A5 Bag',
    dimensionsMm: '148×210 mm',
    useCase: 'Cardápio plastificado / PVC para a bag com PIX pronto no verso',
    pageCssSize: 'A5 portrait',
    isSlim: false,
    previewW: 700,
    previewH: 990,
    exportW: 1748,
    exportH: 2480,
  },
  a4: {
    id: 'a4',
    label: 'Cardápio A4',
    shortLabel: 'A4',
    dimensionsMm: '210×297 mm',
    useCase: 'Mesas, balcão, vitrine e impressão rápida em casa ou gráfica',
    pageCssSize: 'A4 portrait',
    isSlim: false,
    previewW: 700,
    previewH: 990,
    exportW: 2100,
    exportH: 2970,
  },
  a3: {
    id: 'a3',
    label: 'Cartaz A3',
    shortLabel: 'A3',
    dimensionsMm: '297×420 mm',
    useCase: 'Parede interna, vidro da loja e comércios parceiros do bairro',
    pageCssSize: 'A3 portrait',
    isSlim: false,
    previewW: 700,
    previewH: 990,
    exportW: 2480,
    exportH: 3508,
  },
  a2: {
    id: 'a2',
    label: 'Painel A2',
    shortLabel: 'A2',
    dimensionsMm: '420×594 mm',
    useCase: 'Fachada, cavalete de calçada e alta visibilidade na avenida',
    pageCssSize: 'A2 portrait',
    isSlim: false,
    previewW: 700,
    previewH: 990,
    exportW: 2800,
    exportH: 3960,
  },
};

const FORMAT_ORDER: PrintFormatId[] = ['filipeta', 'a5', 'a4', 'a3', 'a2'];

interface MenuLineEntry {
  name: string;
  price: number;
}

interface GroupedMenuCatalog {
  bovinos: MenuLineEntry[];
  frangos: MenuLineEntry[];
  peixes: MenuLineEntry[];
  porcoes: MenuLineEntry[];
  lowestPrice: number;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadCanvasImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  focusY = 0.5
) {
  ctx.save();
  if (radius > 0) {
    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;
  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) * focusY;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function drawCircleCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  r: number,
  borderColor?: string,
  borderW = 0
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const size = r * 2;
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  let drawW = size;
  let drawH = size;
  let ox = cx - r;
  let oy = cy - r;
  if (imgRatio > 1) {
    drawW = size * imgRatio;
    ox = cx - drawW / 2;
  } else {
    drawH = size / imgRatio;
    oy = cy - drawH / 2;
  }
  ctx.drawImage(img, ox, oy, drawW, drawH);
  ctx.restore();

  if (borderColor && borderW > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderW;
    ctx.stroke();
    ctx.restore();
  }
}

function drawStarburstSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  spikes: number,
  fillColor: string,
  strokeColor: string,
  strokeW: number
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeW;
  ctx.stroke();
  ctx.restore();
}

function drawSunburstRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  rayCount = 18
) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < rayCount; i++) {
    const a1 = (i * 2 * Math.PI) / rayCount;
    const a2 = a1 + Math.PI / (rayCount * 1.9);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, a1, a2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function resolveDisplayFont(fontChoice: FontChoiceId, fallback: string): string {
  const custom = FONT_CHOICES[fontChoice]?.displayFamily;
  return custom || fallback;
}

function resolveBodyFont(fontChoice: FontChoiceId, fallback: string): string {
  const custom = FONT_CHOICES[fontChoice]?.bodyFamily;
  return custom || fallback;
}

/** Procedural warm rustic wooden plank backdrop strictly harmonized with Farofa's 4 palettes */
function drawWoodPlankBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  palette: PaletteSpec,
  u: number
) {
  const woodColors: Record<PaletteId, { base: string; dark: string; grain: string; highlight: string }> = {
    cafe: {
      base: '#311E15',
      dark: '#1F120C',
      grain: 'rgba(18, 9, 5, 0.36)',
      highlight: 'rgba(232, 166, 15, 0.08)',
    },
    oliva: {
      base: '#2D351E',
      dark: '#1D2313',
      grain: 'rgba(14, 18, 8, 0.34)',
      highlight: 'rgba(240, 180, 30, 0.08)',
    },
    mostarda: {
      base: '#B87B14',
      dark: '#8C590C',
      grain: 'rgba(45, 28, 21, 0.16)',
      highlight: 'rgba(255, 245, 214, 0.16)',
    },
    creme: {
      base: '#DFCEB2',
      dark: '#C5B08E',
      grain: 'rgba(72, 48, 30, 0.11)',
      highlight: 'rgba(255, 255, 255, 0.28)',
    },
  };
  const wc = woodColors[palette.id];
  const plankCount = 12;
  const plankH = H / plankCount;

  ctx.save();
  ctx.fillStyle = wc.base;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < plankCount; i++) {
    const py = i * plankH;
    const g = ctx.createLinearGradient(0, py, 0, py + plankH);
    g.addColorStop(0, i % 2 === 0 ? wc.base : wc.dark);
    g.addColorStop(0.5, wc.base);
    g.addColorStop(1, wc.dark);
    ctx.fillStyle = g;
    ctx.fillRect(0, py, W, plankH);

    // Subtle horizontal wood grain streaks
    ctx.strokeStyle = wc.grain;
    ctx.lineWidth = Math.max(1, 1.3 * u);
    for (let s = 1; s <= 4; s++) {
      const sy = py + (plankH * s) / 5;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(
        W * 0.33,
        sy + ((i + s) % 2 === 0 ? 3.5 : -3.5) * u,
        W * 0.66,
        sy + ((i + s) % 2 === 0 ? -2.8 : 2.8) * u,
        W,
        sy
      );
      ctx.stroke();
    }

    // Subtle plank seam
    ctx.fillStyle = wc.dark;
    ctx.fillRect(0, py + plankH - 2 * u, W, 2 * u);
    ctx.fillStyle = wc.highlight;
    ctx.fillRect(0, py, W, 1.2 * u);
  }

  // Soft warm radial vignette so center plate and typography glow naturally
  const vig = ctx.createRadialGradient(W / 2, H * 0.42, W * 0.14, W / 2, H * 0.45, Math.max(W, H) * 0.72);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, palette.id === 'creme' ? 'rgba(45, 28, 21, 0.14)' : 'rgba(12, 6, 3, 0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Painterly brush-edge highlight ribbon */
function drawBrushHighlightBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fillColor: string,
  u: number
) {
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(x + 4 * u, y + 2 * u);
  ctx.lineTo(x + w - 2 * u, y);
  ctx.lineTo(x + w + 5 * u, y + h * 0.32);
  ctx.lineTo(x + w - 4 * u, y + h * 0.65);
  ctx.lineTo(x + w + 2 * u, y + h);
  ctx.lineTo(x + 2 * u, y + h - 1.5 * u);
  ctx.lineTo(x - 4 * u, y + h * 0.68);
  ctx.lineTo(x + 3 * u, y + h * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Crisp 3D-extruded outlined display text (used in Prato do Dia & Sabor de Casa) */
function drawExtrudedHeadline(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  fillColor: string,
  strokeColor: string,
  shadowColor: string,
  u: number,
  align: CanvasTextAlign = 'left'
) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';

  // Extruded depth drop
  ctx.fillStyle = shadowColor;
  ctx.fillText(text, x + 3.5 * u, y + 4.5 * u);

  // Outer crisp outline
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 7 * u;
  ctx.strokeText(text, x, y);

  // Main fill
  ctx.fillStyle = fillColor;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Crisp Circular Brand Emblem Seal (used in Sabor que Sacia & Prato do Dia) */
function drawCircularFarofaSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  brandTop: string,
  brandBottom: string,
  subLabel: string,
  u: number
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = 14 * u;
  ctx.shadowOffsetY = 5 * u;
  ctx.fillStyle = '#2D1C15';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#FAF6EA';
  ctx.lineWidth = 2.6 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3 * u, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#F0B41E';
  ctx.lineWidth = 1.2 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8 * u, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAF6EA';
  ctx.font = `700 ${r * 0.34}px "Caveat", "Fraunces", serif`;
  ctx.fillText(brandTop, cx, cy - r * 0.14);

  // Golden center ribbon strip
  const ribW = r * 1.92;
  const ribH = r * 0.34;
  ctx.fillStyle = '#E8A60F';
  drawRoundedRectPath(ctx, cx - ribW / 2, cy + r * 0.02, ribW, ribH, 4 * u);
  ctx.fill();

  ctx.fillStyle = '#2D1C15';
  ctx.font = `800 ${r * 0.21}px "Montserrat", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(brandBottom, cx, cy + r * 0.02 + ribH / 2 + 0.5 * u);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#EFE7D4';
  ctx.font = `700 ${r * 0.145}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(subLabel.toUpperCase(), cx, cy + r * 0.64);
  ctx.restore();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  trackingPx: number,
  align: 'center' | 'left' = 'center'
) {
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += trackingPx;
  }
  let cursorX = align === 'center' ? cx - total / 2 : cx;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + trackingPx;
  }
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        current = words.slice(i).join(' ');
        break;
      }
    }
  }
  lines.push(current);
  if (lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 4 && ctx.measureText(last).width > maxWidth) {
      last = `${last.slice(0, -2)}…`;
    }
    lines[lines.length - 1] = last;
  }
  return lines.slice(0, maxLines);
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}…`;
}

function buildGroupedCatalog(menuItems?: MenuItemRecord[]): GroupedMenuCatalog {
  const activeRecords = (menuItems || [])
    .filter((item) => item.active !== false)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

  const bovinos: MenuLineEntry[] = [];
  const frangos: MenuLineEntry[] = [];
  const peixes: MenuLineEntry[] = [];
  const porcoes: MenuLineEntry[] = [];

  if (activeRecords.length > 0) {
    for (const item of activeRecords) {
      if (item.category === 'prato') {
        const sub = (item.subCategory || '').toLowerCase();
        if (sub.includes('bovin') || sub.includes('carne')) {
          bovinos.push({ name: item.name, price: item.price });
        } else if (sub.includes('frang') || sub.includes('ave')) {
          frangos.push({ name: item.name, price: item.price });
        } else {
          peixes.push({ name: item.name, price: item.price });
        }
      } else if (item.category === 'porcao' || item.category === 'bebida') {
        porcoes.push({ name: item.name, price: item.price });
      }
    }
  }

  if (bovinos.length === 0) {
    DISH_OPTIONS.filter((d) => (d.subCategory || '').toLowerCase().includes('bovin')).forEach((d) =>
      bovinos.push({ name: d.name, price: d.price })
    );
  }
  if (frangos.length === 0) {
    DISH_OPTIONS.filter((d) => (d.subCategory || '').toLowerCase().includes('frang')).forEach((d) =>
      frangos.push({ name: d.name, price: d.price })
    );
  }
  if (peixes.length === 0) {
    DISH_OPTIONS.filter(
      (d) => (d.subCategory || '').toLowerCase().includes('peix') || d.isSpecial === true
    ).forEach((d) => peixes.push({ name: d.name, price: d.price }));
  }
  if (porcoes.length === 0) {
    PORTION_ITEMS.slice(0, 6).forEach((p) => porcoes.push({ name: p.name, price: p.price }));
  }

  const allDishes = [...bovinos, ...frangos, ...peixes];
  const lowestPrice = allDishes.reduce(
    (min, d) => (d.price > 0 && d.price < min ? d.price : min),
    allDishes[0]?.price || 19.99
  );

  return {
    bovinos: bovinos.slice(0, 5),
    frangos: frangos.slice(0, 5),
    peixes: peixes.slice(0, 4),
    porcoes: porcoes.slice(0, 5),
    lowestPrice,
  };
}

/** Category list tailored cleanly by template */
function drawStyledMenuCategory(
  ctx: CanvasRenderingContext2D,
  aesthetic: AestheticId,
  title: string,
  items: MenuLineEntry[],
  x: number,
  y: number,
  width: number,
  u: number,
  palette: PaletteSpec,
  showPrices: boolean,
  compact: boolean,
  overrideColors?: { text: string; accent: string; hairline: string; tagBg?: string; tagText?: string },
  fontChoice: FontChoiceId = 'padrao'
): number {
  let cursorY = y;
  const rowGap = (compact ? 21 : 23.5) * u;
  const textColor = overrideColors?.text ?? palette.text;
  const accentColor = overrideColors?.accent ?? (palette.isDark ? palette.gold : palette.accent);
  const lineColor = overrideColors?.hairline ?? palette.hairline;
  const customHeadingFont = FONT_CHOICES[fontChoice]?.displayFamily;
  const customBodyFont = FONT_CHOICES[fontChoice]?.bodyFamily;

  if (aesthetic === 'geez') {
    const hSize = (compact ? 13 : 14.5) * u;
    ctx.fillStyle = accentColor;
    ctx.font = `700 ${hSize}px "Cinzel", "Noto Serif Ethiopic", Georgia, serif`;
    ctx.textBaseline = 'alphabetic';
    drawTrackedText(ctx, title.toUpperCase(), x, cursorY, 2.2 * u, 'left');

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(1, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(x, cursorY + 6 * u);
    ctx.lineTo(x + width, cursorY + 6 * u);
    ctx.stroke();
    cursorY += (compact ? 23 : 25) * u;
  } else if (aesthetic === 'latina') {
    const hSize = (compact ? 17.5 : 20) * u;
    ctx.fillStyle = accentColor;
    ctx.font = `italic 700 ${hSize}px "Playfair Display", Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x, cursorY);

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(1, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(x, cursorY + 6 * u);
    ctx.lineTo(x + width, cursorY + 6 * u);
    ctx.stroke();
    cursorY += (compact ? 23 : 25) * u;
  } else if (aesthetic === 'urbana' || aesthetic === 'oferta' || aesthetic === 'vitrine') {
    const barH = (compact ? 21 : 23) * u;
    ctx.fillStyle = aesthetic === 'oferta' || aesthetic === 'vitrine' ? palette.footerBg : palette.accent;
    ctx.fillRect(x, cursorY - barH + 5 * u, width, barH);
    ctx.fillStyle = aesthetic === 'oferta' || aesthetic === 'vitrine' ? palette.footerAccent : palette.accentText;
    ctx.font = `800 ${(compact ? 11.8 : 13) * u}px "Montserrat", "Syne", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title.toUpperCase(), x + 8 * u, cursorY);
    cursorY += (compact ? 22 : 24.5) * u;
  } else if (aesthetic === 'ondas') {
    // Expressive Caveat script header + crisp ribbon-tag item bars (like Image 1!)
    ctx.fillStyle = accentColor;
    ctx.font = `700 ${(compact ? 22 : 25) * u}px "Caveat", "Playfair Display", cursive`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x, cursorY);
    cursorY += (compact ? 18 : 20) * u;

    const tagBg = overrideColors?.tagBg ?? '#FFFFFF';
    const tagText = overrideColors?.tagText ?? '#2D1C15';
    const tagH = (compact ? 19 : 21) * u;

    for (const item of items) {
      const priceText = showPrices ? formatBRL(item.price) : '';
      ctx.font = `800 ${(compact ? 12 : 13.5) * u}px "Plus Jakarta Sans", sans-serif`;
      const priceW = showPrices ? ctx.measureText(priceText).width + 10 * u : 0;
      const pillW = Math.max(80 * u, width - priceW);

      // Angled pointer ribbon bar (signature from Image 1)
      ctx.save();
      ctx.fillStyle = tagBg;
      ctx.beginPath();
      ctx.moveTo(x + 6 * u, cursorY);
      ctx.lineTo(x + pillW - 9 * u, cursorY);
      ctx.lineTo(x + pillW, cursorY + tagH / 2);
      ctx.lineTo(x + pillW - 9 * u, cursorY + tagH);
      ctx.lineTo(x + 6 * u, cursorY + tagH);
      ctx.quadraticCurveTo(x, cursorY + tagH, x, cursorY + tagH - 6 * u);
      ctx.lineTo(x, cursorY + 6 * u);
      ctx.quadraticCurveTo(x, cursorY, x + 6 * u, cursorY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = tagText;
      ctx.font = `700 ${(compact ? 11.4 : 12.6) * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(truncateText(ctx, item.name, pillW - 18 * u), x + 8 * u, cursorY + tagH / 2 + 0.5 * u);

      if (showPrices) {
        ctx.fillStyle = textColor;
        ctx.font = `800 ${(compact ? 12 : 13.2) * u}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(priceText, x + width, cursorY + tagH / 2 + 0.5 * u);
      }

      cursorY += tagH + (compact ? 6.5 : 7.5) * u;
    }
    ctx.textBaseline = 'alphabetic';
    return cursorY;
  } else {
    // Clássico, Quentinha, Sacia, Sabor de Casa, Madeira, Prato do Dia
    const hSize = (compact ? 13.8 : 15.2) * u;
    ctx.fillStyle = accentColor;
    ctx.font = `800 ${hSize}px ${customHeadingFont || '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif'}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title.toUpperCase(), x, cursorY);

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(x, cursorY + 5 * u);
    ctx.lineTo(x + width, cursorY + 5 * u);
    ctx.stroke();
    cursorY += (compact ? 22 : 24.5) * u;
  }

  const itemFont = customBodyFont
    ? `600 ${(compact ? 12.8 : 14.2) * u}px ${customBodyFont}`
    : aesthetic === 'geez' || aesthetic === 'latina'
      ? `600 ${(compact ? 14.2 : 15.8) * u}px "Cormorant Garamond", Georgia, serif`
      : aesthetic === 'urbana' || aesthetic === 'oferta' || aesthetic === 'vitrine' || aesthetic === 'pratododia'
        ? `700 ${(compact ? 12.2 : 13.6) * u}px "Montserrat", "Plus Jakarta Sans", sans-serif`
        : `600 ${(compact ? 12.8 : 14.2) * u}px "Plus Jakarta Sans", sans-serif`;

  const priceFont =
    aesthetic === 'geez'
      ? `700 ${(compact ? 12 : 13.2) * u}px "Cinzel", serif`
      : aesthetic === 'latina' || aesthetic === 'quentinha'
        ? `700 ${(compact ? 12.5 : 13.8) * u}px "Oswald", sans-serif`
        : `800 ${(compact ? 12.5 : 13.8) * u}px "Plus Jakarta Sans", sans-serif`;

  for (const item of items) {
    const priceText = showPrices ? formatBRL(item.price) : '';
    ctx.font = priceFont;
    const priceW = showPrices ? ctx.measureText(priceText).width + 10 * u : 0;
    const maxNameW = Math.max(55 * u, width - priceW);

    ctx.font = itemFont;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';
    const cleanName = truncateText(ctx, item.name, maxNameW);
    ctx.fillText(cleanName, x, cursorY);

    if (showPrices) {
      const nameW = ctx.measureText(cleanName).width;
      const dotStart = x + nameW + 6 * u;
      const dotEnd = x + width - priceW + 4 * u;
      if (dotEnd - dotStart > 12 * u) {
        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(0.9, 1 * u);
        ctx.setLineDash([2 * u, 4 * u]);
        ctx.beginPath();
        ctx.moveTo(dotStart, cursorY - 3 * u);
        ctx.lineTo(dotEnd, cursorY - 3 * u);
        ctx.stroke();
        ctx.restore();
      }
      ctx.font = priceFont;
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'right';
      ctx.fillText(priceText, x + width, cursorY);
    }

    cursorY += rowGap;
  }

  return cursorY;
}

/** Shared bottom contact + App QR band */
function drawContactFooterBand(
  ctx: CanvasRenderingContext2D,
  opts: {
    aesthetic: AestheticId;
    palette: PaletteSpec;
    qrAppImg: HTMLImageElement;
    x: number;
    y: number;
    w: number;
    h: number;
    u: number;
    isSlim: boolean;
    side: CanvasSide;
    whatsapp: string;
    instagram: string;
    address: string;
    hours: string;
    displayUrl: string;
  }
) {
  const {
    aesthetic,
    palette,
    qrAppImg,
    x,
    y,
    w,
    h,
    u,
    isSlim,
    side,
    whatsapp,
    instagram,
    address,
    hours,
    displayUrl,
  } = opts;

  ctx.save();
  ctx.fillStyle = palette.footerBg;
  if (aesthetic === 'urbana' || aesthetic === 'geez' || aesthetic === 'vitrine') {
    ctx.fillRect(x, y, w, h);
  } else {
    drawRoundedRectPath(ctx, x, y, w, h, 14 * u);
    ctx.fill();
  }
  ctx.restore();

  const qrBoxSize = Math.min(h - 22 * u, (isSlim ? 102 : 104) * u);
  const qrX = x + 14 * u;
  const qrY = y + (h - qrBoxSize) / 2;

  ctx.fillStyle = '#FFFFFF';
  const qrRadius = aesthetic === 'urbana' || aesthetic === 'geez' || aesthetic === 'vitrine' ? 4 * u : 9 * u;
  drawRoundedRectPath(ctx, qrX, qrY, qrBoxSize, qrBoxSize, qrRadius);
  ctx.fill();
  ctx.drawImage(qrAppImg, qrX + 5 * u, qrY + 5 * u, qrBoxSize - 10 * u, qrBoxSize - 10 * u);

  const infoX = qrX + qrBoxSize + 15 * u;
  const infoW = x + w - infoX - 13 * u;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const kickerFont =
    aesthetic === 'geez'
      ? `700 ${(isSlim ? 11.2 : 12.6) * u}px "Cinzel", Georgia, serif`
      : aesthetic === 'latina'
        ? `italic 700 ${(isSlim ? 14 : 16) * u}px "Playfair Display", serif`
        : aesthetic === 'urbana' || aesthetic === 'oferta' || aesthetic === 'vitrine'
          ? `800 ${(isSlim ? 11.8 : 13.2) * u}px "Montserrat", "Syne", sans-serif`
          : `800 ${(isSlim ? 12.2 : 13.8) * u}px "Bricolage Grotesque", sans-serif`;

  ctx.fillStyle = palette.footerAccent;
  ctx.font = kickerFont;
  ctx.fillText(
    side === 'front' ? 'PEÇA DIRETO NO APP · SEM TAXA' : 'CARDÁPIO DIGITAL & PEDIDOS',
    infoX,
    y + 27 * u
  );

  ctx.fillStyle = palette.footerText;
  ctx.font = `700 ${(isSlim ? 11.8 : 13) * u}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(truncateText(ctx, `WhatsApp: ${whatsapp}`, infoW), infoX, y + 49 * u);
  ctx.font = `600 ${(isSlim ? 11.2 : 12.4) * u}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(truncateText(ctx, `Instagram: ${instagram}`, infoW), infoX, y + 69 * u);

  ctx.fillStyle = palette.footerMuted;
  ctx.font = `500 ${(isSlim ? 10 : 11.2) * u}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(truncateText(ctx, address, infoW), infoX, y + 89 * u);

  if (side === 'front') {
    ctx.fillText(truncateText(ctx, hours, infoW), infoX, y + 106 * u);
    const noteY = y + h - 22 * u;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(infoX, noteY - 12 * u, infoW, 18 * u);
    ctx.fillStyle = palette.footerAccent;
    ctx.font = `700 ${(isSlim ? 9.4 : 10.4) * u}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      truncateText(ctx, 'PAGAMENTO VIA PIX · QR CODE NO VERSO', infoW - 10 * u),
      infoX + 6 * u,
      noteY + 1 * u
    );
  } else {
    ctx.fillText(truncateText(ctx, `${hours}  ·  ${displayUrl}`, infoW), infoX, y + 107 * u);
  }
}

async function renderSeasonalMenuCanvas(options: {
  side: CanvasSide;
  aestheticId: AestheticId;
  seasonId: SeasonId;
  paletteId: PaletteId;
  formatId: PrintFormatId;
  fontChoice?: FontChoiceId;
  customPhrase?: string;
  storeSettings: StoreSettings;
  catalog: GroupedMenuCatalog;
  showPrices: boolean;
  appUrl: string;
  mode: 'preview' | 'export';
}): Promise<HTMLCanvasElement> {
  const {
    side,
    aestheticId,
    seasonId,
    paletteId,
    formatId,
    fontChoice = 'padrao',
    customPhrase = '',
    storeSettings,
    catalog,
    showPrices,
    appUrl,
    mode,
  } = options;

  const season = SEASONS[seasonId];
  const palette = PALETTES[paletteId];
  const format = PRINT_FORMATS[formatId];
  const activeTagline = customPhrase.trim() || season.tagline;
  const activeDisplayHeadline = customPhrase.trim() || season.latinHeadline;

  const W = mode === 'export' ? format.exportW : format.previewW;
  const H = mode === 'export' ? format.exportH : format.previewH;
  const u = W / (format.isSlim ? 520 : 700);

  await preloadFarofaShirtFont();
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('700 32px "Cinzel"'),
        document.fonts.load('italic 700 32px "Playfair Display"'),
        document.fonts.load('italic 700 32px "Cormorant Garamond"'),
        document.fonts.load('600 28px "Noto Serif Ethiopic"'),
        document.fonts.load('800 32px "Bricolage Grotesque"'),
        document.fonts.load('800 32px "Montserrat"'),
        document.fonts.load('800 32px "Fraunces"'),
        document.fonts.load('700 32px "Caveat"'),
        document.fonts.load('800 32px "Syne"'),
        document.fonts.load('400 32px "Anton"'),
        document.fonts.load('700 24px "Oswald"'),
        document.fonts.load('700 24px "Plus Jakarta Sans"'),
      ]);
    } catch {
      // fallback gracefully
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste navegador.');

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  const qrAppDataUrl = await QRCode.toDataURL(appUrl || 'https://farofasuburbana.com.br', {
    width: mode === 'export' ? 760 : 380,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: '#2D1C15', light: '#FFFFFF' },
  });
  const qrAppImg = await loadCanvasImage(qrAppDataUrl);

  const isPixActive = storeSettings.pixEnabled !== false && Boolean(storeSettings.pixKey?.trim());
  let qrPixImg: HTMLImageElement | null = null;
  if (side === 'back' && isPixActive) {
    const brCode = buildPixBrCode({
      pixKey: storeSettings.pixKey.trim(),
      merchantName: (storeSettings.pixHolder || storeSettings.storeName || 'FAROFA SUBURBANA').trim(),
      merchantCity: 'RIO DE JANEIRO',
      txid: 'FAROFACARDAPIO',
    });
    if (brCode.payload) {
      const pixDataUrl = await QRCode.toDataURL(brCode.payload, {
        width: mode === 'export' ? 1024 : 512,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: '#2D1C15', light: '#FFFFFF' },
      });
      qrPixImg = await loadCanvasImage(pixDataUrl);
    }
  }

  const instagramText = (storeSettings.instagram || '@farofasuburbana').trim();
  const whatsappText = (storeSettings.whatsapp || '(21) 99999-9999').trim();
  const addressText = (storeSettings.address || 'Av. Dom Hélder Câmara, 1501 · Jacarezinho - RJ').trim();
  const hoursText = (storeSettings.hours || 'Seg a Sáb · 10h às 15h').trim();
  const displayUrl = appUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  const [brandTop, brandBottom] = splitFarofaBrandLines(storeSettings.storeName);

  const padX = (format.isSlim ? 36 : 46) * u;
  const contentW = W - padX * 2;
  const footerH = (format.isSlim ? 144 : 134) * u;
  const footerY = H - 32 * u - footerH;

  // Subtle frame only on editorial styles
  const framePad = 20 * u;
  if (aestheticId === 'classico') {
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.3 * u;
    drawRoundedRectPath(ctx, framePad, framePad, W - framePad * 2, H - framePad * 2, 16 * u);
    ctx.stroke();
  } else if (aestheticId === 'geez' || aestheticId === 'latina') {
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.2 * u;
    ctx.strokeRect(framePad, framePad, W - framePad * 2, H - framePad * 2);
  } else if (aestheticId === 'urbana') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, W, 10 * u);
  }

  // ===========================================================================
  // FRENTE — 8 ESTILOS COMPLETOS (4 EDITORIAIS + 4 COMERCIAIS FAROFA)
  // ===========================================================================
  if (side === 'front') {
    const heroImg = await loadCanvasImage(season.heroImage);

    if (aestheticId === 'classico') {
      // 1. PADRÃO CLÁSSICO
      const topStartY = 46 * u;
      const wordmarkW = format.isSlim ? contentW * 0.86 : contentW * 0.58;
      const wordmarkH = drawFarofaTwoBandWordmark(ctx, {
        x: (W - wordmarkW) / 2,
        y: topStartY,
        width: wordmarkW,
        bandHeight: (format.isSlim ? 32 : 35) * u,
        topText: brandTop,
        bottomText: brandBottom,
        align: 'center',
        variant: palette.id === 'mostarda' ? 'inverted' : 'classic',
        radius: 10 * u,
        outerBorder: palette.id === 'mostarda' ? '#2D1C15' : undefined,
        outerBorderWidth: 2 * u,
      });

      const eyebrowY = topStartY + wordmarkH + 22 * u;
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.accent;
      ctx.font = `800 ${(format.isSlim ? 12 : 13.5) * u}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`EDIÇÃO ${season.name.toUpperCase()}  ·  ${season.subtitle.toUpperCase()}`, W / 2, eyebrowY);

      ctx.fillStyle = palette.muted;
      ctx.font = `500 ${(format.isSlim ? 11.8 : 13.2) * u}px ${resolveBodyFont(fontChoice, '"Plus Jakarta Sans", sans-serif')}`;
      const taglineLines = wrapCanvasLines(ctx, activeTagline, contentW * 0.94, 2);
      taglineLines.forEach((line, idx) => ctx.fillText(line, W / 2, eyebrowY + (17 + idx * 15) * u));

      const heroTopY = eyebrowY + (taglineLines.length > 1 ? 42 : 28) * u;
      const heroH = (format.isSlim ? 186 : 194) * u;
      ctx.fillStyle = palette.surface;
      drawRoundedRectPath(ctx, padX, heroTopY, contentW, heroH, 14 * u);
      ctx.fill();
      drawCoverImage(ctx, heroImg, padX + 4 * u, heroTopY + 4 * u, contentW - 8 * u, heroH - 8 * u, 11 * u, 0.48);

      ctx.save();
      drawRoundedRectPath(ctx, padX + 4 * u, heroTopY + 4 * u, contentW - 8 * u, heroH - 8 * u, 11 * u);
      ctx.clip();
      const grad = ctx.createLinearGradient(0, heroTopY + heroH * 0.56, 0, heroTopY + heroH);
      grad.addColorStop(0, 'rgba(20, 12, 8, 0)');
      grad.addColorStop(1, 'rgba(20, 12, 8, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(padX, heroTopY + heroH * 0.52, contentW, heroH * 0.48);
      ctx.fillStyle = '#FAF6EA';
      ctx.textAlign = 'left';
      ctx.font = `800 ${(format.isSlim ? 15.5 : 18.5) * u}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(season.heroTitle, padX + 16 * u, heroTopY + heroH - (format.isSlim ? 25 : 28) * u);
      ctx.fillStyle = '#F2E7D3';
      ctx.font = `500 ${(format.isSlim ? 10.8 : 12.2) * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(truncateText(ctx, season.heroCaption, contentW - 32 * u), padX + 16 * u, heroTopY + heroH - 11 * u);
      ctx.restore();

      let menuStartY = heroTopY + heroH + 16 * u;
      if (!format.isSlim) {
        const trioImgs = await Promise.all(season.trioImages.map((src) => loadCanvasImage(src)));
        const gap = 12 * u;
        const cardW = (contentW - gap * 2) / 3;
        const cardH = 82 * u;
        trioImgs.forEach((img, i) => {
          const cx = padX + i * (cardW + gap);
          ctx.fillStyle = palette.surface;
          drawRoundedRectPath(ctx, cx, menuStartY, cardW, cardH, 10 * u);
          ctx.fill();
          drawCoverImage(ctx, img, cx + 3 * u, menuStartY + 3 * u, cardW - 6 * u, cardH - 6 * u, 8 * u, 0.5);
          ctx.save();
          drawRoundedRectPath(ctx, cx + 3 * u, menuStartY + 3 * u, cardW - 6 * u, cardH - 6 * u, 8 * u);
          ctx.clip();
          const tGrad = ctx.createLinearGradient(0, menuStartY + cardH * 0.5, 0, menuStartY + cardH);
          tGrad.addColorStop(0, 'rgba(20,12,8,0)');
          tGrad.addColorStop(1, 'rgba(20,12,8,0.82)');
          ctx.fillStyle = tGrad;
          ctx.fillRect(cx, menuStartY + cardH * 0.48, cardW, cardH * 0.52);
          ctx.fillStyle = '#FAF6EA';
          ctx.font = `700 ${11.2 * u}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(season.trioLabels[i], cx + cardW / 2, menuStartY + cardH - 9 * u);
          ctx.restore();
        });
        menuStartY += cardH + 18 * u;
      }

      const menuBoxH = Math.max(120 * u, footerY - menuStartY - 12 * u);
      ctx.save();
      ctx.fillStyle = palette.surface;
      drawRoundedRectPath(ctx, padX, menuStartY, contentW, menuBoxH, 14 * u);
      ctx.fill();
      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1.2 * u;
      ctx.stroke();
      ctx.restore();

      const inPad = (format.isSlim ? 18 : 22) * u;
      const inTop = menuStartY + (format.isSlim ? 24 : 26) * u;
      if (format.isSlim) {
        const colW = contentW - inPad * 2;
        let cy = inTop;
        cy = drawStyledMenuCategory(ctx, 'classico', 'Bovinos na Chapa', catalog.bovinos.slice(0, 4), padX + inPad, cy, colW, u, palette, showPrices, true);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'classico', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX + inPad, cy, colW, u, palette, showPrices, true);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'classico', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), padX + inPad, cy, colW, u, palette, showPrices, true);
      } else {
        const colGap = 26 * u;
        const colW = (contentW - inPad * 2 - colGap) / 2;
        const leftX = padX + inPad;
        const rightX = leftX + colW + colGap;
        ctx.strokeStyle = palette.hairline;
        ctx.lineWidth = 1.1 * u;
        ctx.beginPath();
        ctx.moveTo(W / 2, menuStartY + 18 * u);
        ctx.lineTo(W / 2, menuStartY + menuBoxH - 36 * u);
        ctx.stroke();

        let ly = inTop;
        ly = drawStyledMenuCategory(ctx, 'classico', 'Bovinos', catalog.bovinos.slice(0, 5), leftX, ly, colW, u, palette, showPrices, false);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'classico', 'Peixes & Especiais', catalog.peixes.slice(0, 3), leftX, ly, colW, u, palette, showPrices, false);

        let ry = inTop;
        ry = drawStyledMenuCategory(ctx, 'classico', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'classico', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
      }
    } else if (aestheticId === 'geez') {
      // 2. TIPOGRAFIA GE'EZ (PURA TIPOGRAFIA — ZERO ORNAMENTOS)
      const topY = 46 * u;
      ctx.fillStyle = palette.isDark ? palette.gold : palette.accent;
      ctx.font = `600 ${(format.isSlim ? 13 : 14.5) * u}px "Noto Serif Ethiopic", "Cinzel", serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${season.geezSeasonWord}   ·   ${season.name.toUpperCase()}`, W / 2, topY + 14 * u);

      ctx.fillStyle = palette.text;
      ctx.font = `700 ${(format.isSlim ? 26 : 36) * u}px "Cinzel", Georgia, serif`;
      drawTrackedText(ctx, `${brandTop} ${brandBottom}`, W / 2, topY + 50 * u, (format.isSlim ? 2.5 : 4) * u, 'center');

      ctx.fillStyle = palette.muted;
      ctx.font = `italic 600 ${(format.isSlim ? 14.5 : 16.5) * u}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(season.tagline, W / 2, topY + 72 * u);

      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1.1 * u;
      ctx.beginPath();
      ctx.moveTo(padX, topY + 84 * u);
      ctx.lineTo(W - padX, topY + 84 * u);
      ctx.stroke();

      const heroY = topY + 98 * u;
      const heroH = (format.isSlim ? 185 : 204) * u;
      drawCoverImage(ctx, heroImg, padX, heroY, contentW, heroH, 0, 0.48);

      const capY = heroY + heroH + 20 * u;
      ctx.fillStyle = palette.text;
      ctx.font = `700 ${(format.isSlim ? 13 : 14.5) * u}px "Cinzel", serif`;
      ctx.textAlign = 'left';
      ctx.fillText(season.heroTitle.toUpperCase(), padX, capY);
      ctx.fillStyle = palette.muted;
      ctx.font = `italic 600 ${(format.isSlim ? 12.5 : 14) * u}px "Cormorant Garamond", serif`;
      ctx.textAlign = 'right';
      ctx.fillText(truncateText(ctx, season.subtitle, contentW * 0.45), W - padX, capY);

      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1 * u;
      ctx.beginPath();
      ctx.moveTo(padX, capY + 9 * u);
      ctx.lineTo(W - padX, capY + 9 * u);
      ctx.stroke();

      const menuTop = capY + 34 * u;
      if (format.isSlim) {
        let cy = menuTop;
        cy = drawStyledMenuCategory(ctx, 'geez', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
        cy += 8 * u;
        cy = drawStyledMenuCategory(ctx, 'geez', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true);
        cy += 8 * u;
        drawStyledMenuCategory(ctx, 'geez', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
      } else {
        const colGap = 34 * u;
        const colW = (contentW - colGap) / 2;
        const rightX = padX + colW + colGap;
        ctx.strokeStyle = palette.hairline;
        ctx.lineWidth = 1 * u;
        ctx.beginPath();
        ctx.moveTo(W / 2, menuTop - 10 * u);
        ctx.lineTo(W / 2, footerY - 26 * u);
        ctx.stroke();

        let ly = menuTop;
        ly = drawStyledMenuCategory(ctx, 'geez', 'Bovinos', catalog.bovinos.slice(0, 5), padX, ly, colW, u, palette, showPrices, false);
        ly += 12 * u;
        drawStyledMenuCategory(ctx, 'geez', 'Peixes & Especiais', catalog.peixes.slice(0, 3), padX, ly, colW, u, palette, showPrices, false);

        let ry = menuTop;
        ry = drawStyledMenuCategory(ctx, 'geez', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
        ry += 12 * u;
        drawStyledMenuCategory(ctx, 'geez', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
      }
    } else if (aestheticId === 'latina') {
      // 3. EDITORIAL LATINO (SPLIT REVISTA)
      const topY = 44 * u;
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.isDark ? palette.gold : palette.accent;
      ctx.font = `700 ${(format.isSlim ? 10.5 : 11.5) * u}px "Oswald", sans-serif`;
      ctx.fillText(`CARDÁPIO DE ${season.name.toUpperCase()}   ·   ${season.subtitle.toUpperCase()}`, W / 2, topY + 12 * u);

      ctx.fillStyle = palette.text;
      ctx.font = `italic 800 ${(format.isSlim ? 30 : 40) * u}px "Playfair Display", Georgia, serif`;
      ctx.fillText(storeSettings.storeName || 'Farofa Suburbana', W / 2, topY + 48 * u);

      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1.2 * u;
      ctx.beginPath();
      ctx.moveTo(padX, topY + 60 * u);
      ctx.lineTo(W - padX, topY + 60 * u);
      ctx.stroke();

      const bodyTop = topY + 76 * u;
      const bodyH = footerY - bodyTop - 16 * u;

      if (format.isSlim) {
        const photoH = 205 * u;
        drawCoverImage(ctx, heroImg, padX, bodyTop, contentW, photoH, 8 * u, 0.5);
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.text;
        ctx.font = `italic 700 ${19 * u}px "Playfair Display", serif`;
        ctx.fillText(season.latinHeadline, W / 2, bodyTop + photoH + 26 * u);

        let cy = bodyTop + photoH + 54 * u;
        cy = drawStyledMenuCategory(ctx, 'latina', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
        cy += 8 * u;
        cy = drawStyledMenuCategory(ctx, 'latina', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true);
        cy += 8 * u;
        drawStyledMenuCategory(ctx, 'latina', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
      } else {
        const leftW = contentW * 0.40;
        const colGap = 28 * u;
        const rightX = padX + leftW + colGap;
        const rightW = contentW - leftW - colGap;

        const mainPhotoH = bodyH * 0.56;
        drawCoverImage(ctx, heroImg, padX, bodyTop, leftW, mainPhotoH, 10 * u, 0.48);

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.text;
        ctx.font = `italic 700 ${20 * u}px "Playfair Display", serif`;
        ctx.fillText(truncateText(ctx, season.heroTitle, leftW), padX, bodyTop + mainPhotoH + 26 * u);
        ctx.fillStyle = palette.muted;
        ctx.font = `500 ${11.5 * u}px "Plus Jakarta Sans", sans-serif`;
        wrapCanvasLines(ctx, season.heroCaption, leftW, 2).forEach((line, i) => {
          ctx.fillText(line, padX, bodyTop + mainPhotoH + (44 + i * 15) * u);
        });

        const thumbTop = bodyTop + mainPhotoH + 76 * u;
        const thumbH = Math.max(70 * u, bodyTop + bodyH - thumbTop);
        const subGap = 10 * u;
        const subW = (leftW - subGap) / 2;
        const extraImgs = await Promise.all(season.trioImages.slice(0, 2).map((s) => loadCanvasImage(s)));
        extraImgs.forEach((img, idx) => {
          drawCoverImage(ctx, img, padX + idx * (subW + subGap), thumbTop, subW, thumbH, 8 * u, 0.5);
        });

        ctx.strokeStyle = palette.hairline;
        ctx.lineWidth = 1.1 * u;
        ctx.beginPath();
        ctx.moveTo(padX + leftW + colGap / 2, bodyTop);
        ctx.lineTo(padX + leftW + colGap / 2, bodyTop + bodyH);
        ctx.stroke();

        let ry = bodyTop + 16 * u;
        ry = drawStyledMenuCategory(ctx, 'latina', 'Bovinos', catalog.bovinos.slice(0, 4), rightX, ry, rightW, u, palette, showPrices, false);
        ry += 10 * u;
        ry = drawStyledMenuCategory(ctx, 'latina', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, rightW, u, palette, showPrices, false);
        ry += 10 * u;
        ry = drawStyledMenuCategory(ctx, 'latina', 'Peixes & Especiais', catalog.peixes.slice(0, 3), rightX, ry, rightW, u, palette, showPrices, false);
        ry += 10 * u;
        drawStyledMenuCategory(ctx, 'latina', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), rightX, ry, rightW, u, palette, showPrices, false);
      }
    } else if (aestheticId === 'urbana') {
      // 4. CARTAZ URBANO
      const topY = 40 * u;
      if (format.isSlim) {
        const wmW = contentW * 0.84;
        const wmH = drawFarofaTwoBandWordmark(ctx, {
          x: padX,
          y: topY,
          width: wmW,
          bandHeight: 30 * u,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          variant: palette.id === 'mostarda' ? 'inverted' : 'classic',
          radius: 0,
        });

        const tagY = topY + wmH + 16 * u;
        ctx.fillStyle = palette.text;
        ctx.font = `400 ${34 * u}px "Anton", sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(`CARDÁPIO · ${season.name.toUpperCase()}`, padX, tagY + 26 * u);

        const heroY = tagY + 38 * u;
        const heroH = 186 * u;
        drawCoverImage(ctx, heroImg, padX, heroY, contentW, heroH, 0, 0.5);

        ctx.fillStyle = palette.accent;
        ctx.fillRect(padX, heroY + heroH - 30 * u, contentW * 0.68, 30 * u);
        ctx.fillStyle = palette.accentText;
        ctx.font = `800 ${13 * u}px "Syne", sans-serif`;
        ctx.fillText(season.heroTitle.toUpperCase(), padX + 10 * u, heroY + heroH - 10 * u);

        let cy = heroY + heroH + 26 * u;
        cy = drawStyledMenuCategory(ctx, 'urbana', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
        cy += 8 * u;
        cy = drawStyledMenuCategory(ctx, 'urbana', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true);
        cy += 8 * u;
        drawStyledMenuCategory(ctx, 'urbana', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
      } else {
        const wmW = contentW * 0.46;
        const wmH = drawFarofaTwoBandWordmark(ctx, {
          x: padX,
          y: topY,
          width: wmW,
          bandHeight: 33 * u,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          variant: palette.id === 'mostarda' ? 'inverted' : 'classic',
          radius: 0,
        });

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.isDark ? palette.gold : palette.accent;
        ctx.font = `800 ${12 * u}px "Syne", sans-serif`;
        ctx.fillText(season.subtitle.toUpperCase(), W - padX, topY + 20 * u);
        ctx.fillStyle = palette.text;
        ctx.font = `400 ${46 * u}px "Anton", sans-serif`;
        ctx.fillText(season.name.toUpperCase(), W - padX, topY + wmH - 2 * u);

        const heroY = topY + wmH + 20 * u;
        const heroH = 224 * u;
        drawCoverImage(ctx, heroImg, padX, heroY, contentW, heroH, 0, 0.48);

        ctx.fillStyle = palette.accent;
        ctx.fillRect(padX, heroY + heroH - 40 * u, contentW * 0.54, 40 * u);
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.font = `800 ${15.5 * u}px "Syne", sans-serif`;
        ctx.fillText(season.heroTitle.toUpperCase(), padX + 14 * u, heroY + heroH - 14 * u);

        const menuY = heroY + heroH + 34 * u;
        const colGap = 26 * u;
        const colW = (contentW - colGap) / 2;
        const rightX = padX + colW + colGap;

        let ly = menuY;
        ly = drawStyledMenuCategory(ctx, 'urbana', 'Bovinos', catalog.bovinos.slice(0, 5), padX, ly, colW, u, palette, showPrices, false);
        ly += 10 * u;
        drawStyledMenuCategory(ctx, 'urbana', 'Peixes & Especiais', catalog.peixes.slice(0, 3), padX, ly, colW, u, palette, showPrices, false);

        let ry = menuY;
        ry = drawStyledMenuCategory(ctx, 'urbana', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
        ry += 10 * u;
        drawStyledMenuCategory(ctx, 'urbana', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
      }
    } else if (aestheticId === 'ondas') {
      // -----------------------------------------------------------------------
      // 5. ONDAS & FAIXAS (Referência 1 — 3 ondas orgânicas + faixa pincel + tags)
      // 100% na paleta oficial do Farofa Suburbana!
      // -----------------------------------------------------------------------
      const yWave1 = H * 0.36;
      const yWave2 = H * 0.67;

      // Top wave layer
      ctx.fillStyle = palette.waveTop;
      ctx.fillRect(0, 0, W, yWave1 + 40 * u);

      // Middle wave layer with smooth organic S-curve
      ctx.fillStyle = palette.waveMid;
      ctx.beginPath();
      ctx.moveTo(0, yWave1);
      ctx.bezierCurveTo(W * 0.32, yWave1 + 44 * u, W * 0.68, yWave1 - 36 * u, W, yWave1 + 12 * u);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Lower wave layer
      ctx.fillStyle = palette.waveLow;
      ctx.beginPath();
      ctx.moveTo(0, yWave2 + 16 * u);
      ctx.bezierCurveTo(W * 0.34, yWave2 - 30 * u, W * 0.68, yWave2 + 34 * u, W, yWave2 - 12 * u);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Top Brush-Stroke Ribbon Banner + Script Title
      const brushW = contentW * (format.isSlim ? 0.92 : 0.72);
      const brushH = 54 * u;
      const brushX = (W - brushW) / 2;
      const brushY = 26 * u;
      ctx.fillStyle = palette.id === 'mostarda' ? '#FAF6EA' : '#E8A60F';
      drawRoundedRectPath(ctx, brushX, brushY, brushW, brushH, 26 * u);
      ctx.fill();

      ctx.fillStyle = '#2D1C15';
      ctx.textAlign = 'center';
      ctx.font = `700 ${(format.isSlim ? 32 : 38) * u}px "Caveat", "Playfair Display", cursive`;
      ctx.fillText(`Cardápio · ${season.name}`, W / 2, brushY + 38 * u);

      ctx.fillStyle = palette.waveTopText;
      ctx.font = `800 ${11 * u}px "Montserrat", sans-serif`;
      ctx.fillText(
        `${(storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase()}  ·  ${season.subtitle.toUpperCase()}`,
        W / 2,
        brushY + brushH + 18 * u
      );

      // Floating Circular Hero Photo along the right wave seam (just like the juice tray in Image 1!)
      const heroR = (format.isSlim ? 76 : 114) * u;
      const heroCx = W - padX - heroR + 6 * u;
      const heroCy = yWave1 - 8 * u;
      drawCircleCoverImage(ctx, heroImg, heroCx, heroCy, heroR, '#FAF6EA', 6 * u);

      // Wave 1 Menu Section (Bovinos — left of circular dish)
      const topListW = format.isSlim ? contentW - heroR * 1.45 : contentW - heroR * 2 - 22 * u;
      drawStyledMenuCategory(
        ctx,
        'ondas',
        'Bovinos',
        catalog.bovinos.slice(0, format.isSlim ? 4 : 4),
        padX,
        brushY + brushH + 46 * u,
        Math.max(200 * u, topListW),
        u,
        palette,
        showPrices,
        true,
        {
          text: palette.waveTopText,
          accent: '#F0B41E',
          hairline: 'rgba(255,255,255,0.2)',
          tagBg: '#FAF6EA',
          tagText: '#2D1C15',
        }
      );

      // Wave 2 Menu Section (Frangos & Peixes)
      const midStartY = yWave1 + (format.isSlim ? 72 : 52) * u;
      if (format.isSlim) {
        drawStyledMenuCategory(
          ctx,
          'ondas',
          'Frangos & Peixes',
          [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)],
          padX,
          midStartY,
          contentW,
          u,
          palette,
          showPrices,
          true,
          {
            text: palette.waveMidText,
            accent: palette.waveMidText,
            hairline: 'rgba(45,28,21,0.16)',
            tagBg: '#FFFFFF',
            tagText: '#2D1C15',
          }
        );
      } else {
        const colGap = 22 * u;
        const colW = (contentW - colGap) / 2;
        drawStyledMenuCategory(
          ctx,
          'ondas',
          'Frangos',
          catalog.frangos.slice(0, 4),
          padX,
          midStartY,
          colW,
          u,
          palette,
          showPrices,
          true,
          {
            text: palette.waveMidText,
            accent: palette.waveMidText,
            hairline: 'rgba(45,28,21,0.16)',
            tagBg: '#FFFFFF',
            tagText: '#2D1C15',
          }
        );
        drawStyledMenuCategory(
          ctx,
          'ondas',
          'Peixes & Especiais',
          catalog.peixes.slice(0, 4),
          padX + colW + colGap,
          midStartY,
          colW,
          u,
          palette,
          showPrices,
          true,
          {
            text: palette.waveMidText,
            accent: palette.waveMidText,
            hairline: 'rgba(45,28,21,0.16)',
            tagBg: '#FFFFFF',
            tagText: '#2D1C15',
          }
        );
      }

      // Wave 3 Menu Section (Porções & Bebidas)
      const lowStartY = yWave2 + 24 * u;
      drawStyledMenuCategory(
        ctx,
        'ondas',
        'Porções & Bebidas',
        catalog.porcoes.slice(0, format.isSlim ? 4 : 3),
        padX,
        lowStartY,
        contentW,
        u,
        palette,
        showPrices,
        true,
        {
          text: palette.waveLowText,
          accent: palette.waveLow === '#E8A60F' ? '#2D1C15' : '#3E482A',
          hairline: 'rgba(45,28,21,0.16)',
          tagBg: palette.waveLow === '#FAF6EA' ? '#3E482A' : '#FFFFFF',
          tagText: palette.waveLow === '#FAF6EA' ? '#FAF6EA' : '#2D1C15',
        }
      );
    } else if (aestheticId === 'quentinha') {
      // -----------------------------------------------------------------------
      // 6. BANNER QUENTINHA (Referência 2 — Arco superior + Fita dourada + Prato central)
      // Contextualizado 100% na paleta do Farofa Suburbana!
      // -----------------------------------------------------------------------
      const headerBandH = (format.isSlim ? 196 : 186) * u;
      const topColor = palette.id === 'cafe' ? '#3E482A' : '#2D1C15';
      const ribbonColor = '#E8A60F';

      // Curved Top Arch Header
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, headerBandH - 22 * u);
      ctx.quadraticCurveTo(W / 2, headerBandH + 28 * u, 0, headerBandH - 22 * u);
      ctx.closePath();
      ctx.fill();

      // Bold Script + Display Headline (inspired by "Quentinha Deliciosa!")
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FAF6EA';
      ctx.font = `800 ${(format.isSlim ? 26 : 34) * u}px "Fraunces", Georgia, serif`;
      ctx.fillText('Quentinha', W / 2, 56 * u);

      ctx.fillStyle = '#F0B41E';
      ctx.font = `italic 800 ${(format.isSlim ? 40 : 52) * u}px "Fraunces", "Playfair Display", serif`;
      ctx.fillText('Feita na Hora!', W / 2, 108 * u);

      ctx.fillStyle = '#D6DEC8';
      ctx.font = `700 ${(format.isSlim ? 10.5 : 12) * u}px "Montserrat", sans-serif`;
      ctx.fillText(
        `${(storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase()}  ·  ${season.name.toUpperCase()}`,
        W / 2,
        134 * u
      );

      // Curved Golden Ribbon Strip below header
      const ribY = headerBandH - 14 * u;
      ctx.save();
      ctx.fillStyle = ribbonColor;
      ctx.beginPath();
      ctx.moveTo(padX * 0.6, ribY + 12 * u);
      ctx.quadraticCurveTo(W / 2, ribY - 14 * u, W - padX * 0.6, ribY + 12 * u);
      ctx.lineTo(W - padX * 0.6, ribY + 38 * u);
      ctx.quadraticCurveTo(W / 2, ribY + 12 * u, padX * 0.6, ribY + 38 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2D1C15';
      ctx.font = `800 ${(format.isSlim ? 10.2 : 12) * u}px "Montserrat", sans-serif`;
      ctx.fillText('TEMPERO CASEIRO QUE AQUECE · FAROFA CROCANTE DA CASA', W / 2, ribY + 20 * u);
      ctx.restore();

      // Photographic Showcase Band: Side Mosaic + Large Centered Circular Hero Dish
      const photoBandY = ribY + 32 * u;
      const photoBandH = (format.isSlim ? 190 : 210) * u;
      const sideImgs = await Promise.all(season.trioImages.slice(0, 2).map((s) => loadCanvasImage(s)));
      drawCoverImage(ctx, sideImgs[0], 0, photoBandY, W * 0.5, photoBandH, 0, 0.5);
      drawCoverImage(ctx, sideImgs[1], W * 0.5, photoBandY, W * 0.5, photoBandH, 0, 0.5);

      // Soft dark veil over side mosaic so centered hero dish pops dramatically
      ctx.fillStyle = 'rgba(25, 16, 11, 0.42)';
      ctx.fillRect(0, photoBandY, W, photoBandH);

      // Large Centered Hero Dish Medallion
      const dishR = (format.isSlim ? 94 : 108) * u;
      drawCircleCoverImage(ctx, heroImg, W / 2, photoBandY + photoBandH / 2, dishR, '#FAF6EA', 6 * u);

      // Sweeping lower curve transitioning cleanly into Menu Section
      const lowerStart = photoBandY + photoBandH - 12 * u;
      ctx.fillStyle = palette.bg;
      ctx.beginPath();
      ctx.moveTo(0, lowerStart + 18 * u);
      ctx.quadraticCurveTo(W / 2, lowerStart - 22 * u, W, lowerStart + 18 * u);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Golden curve accent line
      ctx.strokeStyle = '#E8A60F';
      ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(0, lowerStart + 18 * u);
      ctx.quadraticCurveTo(W / 2, lowerStart - 22 * u, W, lowerStart + 18 * u);
      ctx.stroke();

      // Menu Card inside lower commercial zone
      const menuTop = lowerStart + 36 * u;
      if (format.isSlim) {
        let cy = menuTop;
        cy = drawStyledMenuCategory(ctx, 'quentinha', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'quentinha', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'quentinha', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
      } else {
        const colGap = 26 * u;
        const colW = (contentW - colGap) / 2;
        const rightX = padX + colW + colGap;
        let ly = menuTop;
        ly = drawStyledMenuCategory(ctx, 'quentinha', 'Bovinos', catalog.bovinos.slice(0, 5), padX, ly, colW, u, palette, showPrices, false);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'quentinha', 'Peixes & Especiais', catalog.peixes.slice(0, 3), padX, ly, colW, u, palette, showPrices, false);

        let ry = menuTop;
        ry = drawStyledMenuCategory(ctx, 'quentinha', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'quentinha', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
      }
    } else if (aestheticId === 'oferta') {
      // -----------------------------------------------------------------------
      // 7. FAIXA DE RUA (Referência 3 — Raios sutis no topo + Curva + Selo Estrela)
      // 100% na paleta do Farofa Suburbana!
      // -----------------------------------------------------------------------
      const topH = (format.isSlim ? 210 : 196) * u;
      const topBg = palette.id === 'oliva' || palette.id === 'cafe' ? '#2D1C15' : '#3E482A';
      const rayColor = 'rgba(240, 180, 30, 0.12)';

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, topH);
      ctx.clip();
      ctx.fillStyle = topBg;
      ctx.fillRect(0, 0, W, topH);
      drawSunburstRays(ctx, W / 2, topH * 0.55, W, rayColor, 18);
      ctx.restore();

      // Monumental Street Banner Title
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FAF6EA';
      ctx.font = `400 ${(format.isSlim ? 50 : 62) * u}px "Anton", sans-serif`;
      ctx.fillText('ALMOÇO', W / 2, 74 * u);

      ctx.fillStyle = '#F0B41E';
      ctx.font = `400 ${(format.isSlim ? 44 : 56) * u}px "Anton", sans-serif`;
      ctx.fillText('+ FAROFA DA CASA', W / 2, 130 * u);

      ctx.fillStyle = '#D6DEC8';
      ctx.font = `700 ${(format.isSlim ? 11 : 12.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText(
        `${(storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase()}  ·  EDIÇÃO ${season.name.toUpperCase()}`,
        W / 2,
        158 * u
      );

      // Full-bleed Hero Dish Photo Strip with Dramatic Sweeping Lower Curve
      const photoY = topH - 18 * u;
      const photoH = (format.isSlim ? 196 : 210) * u;
      drawCoverImage(ctx, heroImg, 0, photoY, W, photoH, 0, 0.5);

      // Sweeping S-Curve Bottom Section
      const swoopY = photoY + photoH - 22 * u;
      ctx.fillStyle = palette.bg;
      ctx.beginPath();
      ctx.moveTo(0, swoopY - 12 * u);
      ctx.quadraticCurveTo(W * 0.45, swoopY + 46 * u, W, swoopY - 24 * u);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#E8A60F';
      ctx.lineWidth = 4.5 * u;
      ctx.beginPath();
      ctx.moveTo(0, swoopY - 12 * u);
      ctx.quadraticCurveTo(W * 0.45, swoopY + 46 * u, W, swoopY - 24 * u);
      ctx.stroke();

      // Starburst Highlight Seal (like Image 3, in crisp Farofa Cream + Coffee/Olive!)
      const sealR = (format.isSlim ? 52 : 62) * u;
      const sealCx = padX + sealR + 4 * u;
      const sealCy = swoopY + 2 * u;
      drawStarburstSeal(ctx, sealCx, sealCy, sealR, sealR * 0.78, 12, '#FFFFFF', '#2D1C15', 3 * u);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#3E482A';
      ctx.font = `800 ${(format.isSlim ? 9.5 : 10.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText(showPrices ? 'A PARTIR DE' : 'PEÇA NO APP', sealCx, sealCy - 12 * u);
      ctx.fillStyle = '#2D1C15';
      ctx.font = `400 ${(format.isSlim ? 21 : 25) * u}px "Anton", sans-serif`;
      ctx.fillText(showPrices ? formatBRL(catalog.lowestPrice) : 'SEM TAXA', sealCx, sealCy + 14 * u);

      // Punchy Slogan Right of Starburst Seal
      const slogX = sealCx + sealR + 16 * u;
      const slogW = W - padX - slogX;
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.isDark ? '#F0B41E' : '#3E482A';
      ctx.font = `800 ${(format.isSlim ? 10.5 : 12.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText('EXPERIMENTE O MELHOR', slogX, swoopY + 24 * u);
      ctx.fillStyle = palette.text;
      ctx.font = `400 ${(format.isSlim ? 24 : 30) * u}px "Anton", sans-serif`;
      ctx.fillText(truncateText(ctx, 'ALMOÇO DA REGIÃO', slogW), slogX, swoopY + 52 * u);

      // Menu Columns below Callout
      const menuTop = swoopY + 76 * u;
      if (format.isSlim) {
        let cy = menuTop;
        cy = drawStyledMenuCategory(ctx, 'oferta', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'oferta', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'oferta', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), padX, cy, contentW, u, palette, showPrices, true);
      } else {
        const colGap = 24 * u;
        const colW = (contentW - colGap) / 2;
        const rightX = padX + colW + colGap;
        let ly = menuTop;
        ly = drawStyledMenuCategory(ctx, 'oferta', 'Bovinos', catalog.bovinos.slice(0, 4), padX, ly, colW, u, palette, showPrices, false);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'oferta', 'Peixes & Especiais', catalog.peixes.slice(0, 3), padX, ly, colW, u, palette, showPrices, false);

        let ry = menuTop;
        ry = drawStyledMenuCategory(ctx, 'oferta', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'oferta', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), rightX, ry, colW, u, palette, showPrices, false);
      }
    } else if (aestheticId === 'vitrine') {
      // -----------------------------------------------------------------------
      // 8. VITRINE DINÂMICA (Referência 4 — Bloco forte + Título inclinado + Faixa inclinada)
      // 100% na paleta oficial do Farofa Suburbana!
      // -----------------------------------------------------------------------
      const blockH = (format.isSlim ? 268 : 246) * u;
      const topBlockBg = palette.id === 'mostarda' ? '#2D1C15' : palette.id === 'oliva' ? '#2D1C15' : '#3E482A';
      ctx.fillStyle = topBlockBg;
      ctx.fillRect(0, 0, W, blockH);

      // Tilted Kinetic Typography Headline
      const vitFont = resolveDisplayFont(fontChoice, '"Anton", sans-serif');
      ctx.save();
      ctx.translate(W / 2, 78 * u);
      ctx.rotate(-0.045);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FAF6EA';
      ctx.font = `400 ${(format.isSlim ? 48 : 60) * u}px ${vitFont}`;
      ctx.fillText(brandTop, 0, -6 * u);

      ctx.fillStyle = '#F0B41E';
      ctx.font = `400 ${(format.isSlim ? 40 : 50) * u}px ${vitFont}`;
      ctx.fillText(`+ ${brandBottom}`, 0, 44 * u);
      ctx.restore();

      // Tilted Contrast Ribbon Strip
      ctx.save();
      ctx.translate(W / 2, 166 * u);
      ctx.rotate(-0.035);
      const barW = contentW * 0.96;
      const barH = 44 * u;
      ctx.fillStyle = '#E8A60F';
      ctx.fillRect(-barW / 2, -barH / 2, barW, barH);
      ctx.fillStyle = '#2D1C15';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${(format.isSlim ? 13 : 16) * u}px "Montserrat", sans-serif`;
      ctx.fillText(
        truncateText(
          ctx,
          customPhrase.trim() ? customPhrase.trim().toUpperCase() : `EXPERIMENTE O MELHOR ALMOÇO · ${season.name.toUpperCase()}`,
          barW - 24 * u
        ),
        0,
        1 * u
      );
      ctx.restore();
      ctx.textBaseline = 'alphabetic';

      // Clean Overlapping Grounded Hero Dish Frame
      const heroY = blockH - 42 * u;
      const heroH = (format.isSlim ? 176 : 196) * u;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(padX - 4 * u, heroY - 4 * u, contentW + 8 * u, heroH + 8 * u);
      drawCoverImage(ctx, heroImg, padX, heroY, contentW, heroH, 0, 0.5);

      const menuTop = heroY + heroH + 30 * u;
      if (format.isSlim) {
        let cy = menuTop;
        cy = drawStyledMenuCategory(ctx, 'vitrine', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true, undefined, fontChoice);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'vitrine', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true, undefined, fontChoice);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'vitrine', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), padX, cy, contentW, u, palette, showPrices, true, undefined, fontChoice);
      } else {
        const colGap = 24 * u;
        const colW = (contentW - colGap) / 2;
        const rightX = padX + colW + colGap;
        let ly = menuTop;
        ly = drawStyledMenuCategory(ctx, 'vitrine', 'Bovinos', catalog.bovinos.slice(0, 5), padX, ly, colW, u, palette, showPrices, false, undefined, fontChoice);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'vitrine', 'Peixes & Especiais', catalog.peixes.slice(0, 3), padX, ly, colW, u, palette, showPrices, false, undefined, fontChoice);

        let ry = menuTop;
        ry = drawStyledMenuCategory(ctx, 'vitrine', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false, undefined, fontChoice);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'vitrine', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false, undefined, fontChoice);
      }
    } else if (aestheticId === 'sacia') {
      // -----------------------------------------------------------------------
      // 9. SABOR QUE SACIA (Referência 1 — 3 Pratos Circulares + Selo + Faixas Pincel)
      // 100% na paleta oficial do Farofa Suburbana!
      // -----------------------------------------------------------------------
      const trioImgs = await Promise.all(season.trioImages.map((src) => loadCanvasImage(src)));
      const headFont = resolveDisplayFont(fontChoice, '"Anton", sans-serif');
      const accentGold = palette.id === 'mostarda' ? '#2D1C15' : '#F0B41E';
      const darkSurface = palette.isDark ? palette.bg : palette.id === 'mostarda' ? '#E8A60F' : '#FAF6EA';
      ctx.fillStyle = darkSurface;
      ctx.fillRect(0, 0, W, H);

      // Subtle atmospheric header gradient
      const topGrad = ctx.createLinearGradient(0, 0, 0, 340 * u);
      topGrad.addColorStop(0, palette.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(45,28,21,0.06)');
      topGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, 340 * u);

      // Left Stacked Hero Typography ("Almoço de Verdade" + SABOR / QUE / SACIA!)
      const leftX = padX;
      ctx.textAlign = 'left';
      ctx.fillStyle = accentGold;
      ctx.font = `700 ${(format.isSlim ? 18 : 22) * u}px "Caveat", cursive`;
      ctx.fillText('Almoço de Verdade é Aqui!', leftX, 54 * u);

      ctx.fillStyle = palette.text;
      ctx.font = `400 ${(format.isSlim ? 54 : 74) * u}px ${headFont}`;
      ctx.fillText('SABOR', leftX, (format.isSlim ? 106 : 124) * u);

      ctx.fillStyle = palette.muted;
      ctx.font = `800 ${(format.isSlim ? 14 : 17) * u}px "Montserrat", sans-serif`;
      ctx.fillText('QUE', leftX + 4 * u, (format.isSlim ? 124 : 144) * u);

      ctx.fillStyle = accentGold;
      ctx.font = `400 ${(format.isSlim ? 52 : 70) * u}px ${headFont}`;
      ctx.fillText('SACIA!', leftX, (format.isSlim ? 172 : 206) * u);

      // Golden Brush Ribbon below Headline
      const brushY = (format.isSlim ? 184 : 218) * u;
      const brushW = format.isSlim ? contentW * 0.58 : contentW * 0.48;
      drawBrushHighlightBand(ctx, leftX, brushY, brushW, 24 * u, '#E8A60F', u);
      ctx.fillStyle = '#2D1C15';
      ctx.font = `800 ${(format.isSlim ? 10 : 11.2) * u}px "Montserrat", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText(truncateText(ctx, activeTagline.toUpperCase(), brushW - 12 * u), leftX + 6 * u, brushY + 12.5 * u);
      ctx.textBaseline = 'alphabetic';

      // Top-Right Circular Brand Emblem Seal
      const sealR = (format.isSlim ? 54 : 68) * u;
      drawCircularFarofaSeal(ctx, W - padX - sealR, 38 * u + sealR, sealR, brandTop, brandBottom, season.name, u);

      // Cascade of 3 Circular Dish Plates (signature of Image 1!)
      const rimColor = palette.isDark ? '#FAF6EA' : '#FFFFFF';
      const plate1R = (format.isSlim ? 76 : 98) * u;
      const plate1X = W - padX - plate1R + 6 * u;
      const plate1Y = (format.isSlim ? 260 : 284) * u;

      const plate2R = (format.isSlim ? 58 : 74) * u;
      const plate2X = format.isSlim ? padX + plate2R + 6 * u : W * 0.46;
      const plate2Y = (format.isSlim ? 344 : 362) * u;

      const plate3R = (format.isSlim ? 54 : 68) * u;
      const plate3X = W - padX - plate3R - 4 * u;
      const plate3Y = (format.isSlim ? 410 : 444) * u;

      const drawPlateWithShadow = (img: HTMLImageElement, cx: number, cy: number, r: number) => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.34)';
        ctx.shadowBlur = 18 * u;
        ctx.shadowOffsetY = 7 * u;
        ctx.fillStyle = rimColor;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawCircleCoverImage(ctx, img, cx, cy, r, rimColor, 3 * u);
      };

      drawPlateWithShadow(trioImgs[0], plate2X, plate2Y, plate2R);
      drawPlateWithShadow(trioImgs[1], plate3X, plate3Y, plate3R);
      drawPlateWithShadow(heroImg, plate1X, plate1Y, plate1R);

      // Left feature callouts on A-series beside plates
      if (!format.isSlim) {
        const pillars = ['COMIDA QUENTINHA', 'PORÇÕES GENEROSAS', 'TEMPERO DA CASA', 'ENTREGA RÁPIDA'];
        let py = brushY + 52 * u;
        pillars.forEach((p) => {
          ctx.fillStyle = accentGold;
          ctx.font = `800 ${11.5 * u}px "Montserrat", sans-serif`;
          ctx.textAlign = 'left';
          ctx.fillText(`•  ${p}`, leftX, py);
          ctx.strokeStyle = palette.hairline;
          ctx.lineWidth = 1 * u;
          ctx.beginPath();
          ctx.moveTo(leftX, py + 9 * u);
          ctx.lineTo(leftX + 185 * u, py + 9 * u);
          ctx.stroke();
          py += 34 * u;
        });
      }

      // Brush Subheader + Clean Structured Menu Card
      const menuTop = (format.isSlim ? 486 : 532) * u;
      const menuBannerW = format.isSlim ? contentW * 0.72 : contentW * 0.44;
      drawBrushHighlightBand(ctx, (W - menuBannerW) / 2, menuTop, menuBannerW, 24 * u, '#E8A60F', u);
      ctx.fillStyle = '#2D1C15';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${(format.isSlim ? 11.2 : 12.6) * u}px "Montserrat", sans-serif`;
      ctx.fillText('CARDÁPIO DE TODOS OS DIAS', W / 2, menuTop + 12.5 * u);
      ctx.textBaseline = 'alphabetic';

      const listTop = menuTop + 44 * u;
      if (format.isSlim) {
        let cy = listTop;
        cy = drawStyledMenuCategory(ctx, 'sacia', 'Bovinos', catalog.bovinos.slice(0, 4), padX, cy, contentW, u, palette, showPrices, true, undefined, fontChoice);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'sacia', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX, cy, contentW, u, palette, showPrices, true, undefined, fontChoice);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'sacia', 'Porções & Sucos', catalog.porcoes.slice(0, 3), padX, cy, contentW, u, palette, showPrices, true, undefined, fontChoice);
      } else {
        const colGap = 24 * u;
        const colW = (contentW - colGap) / 2;
        const rightX = padX + colW + colGap;
        let ly = listTop;
        ly = drawStyledMenuCategory(ctx, 'sacia', 'Bovinos na Chapa', catalog.bovinos.slice(0, 4), padX, ly, colW, u, palette, showPrices, false, undefined, fontChoice);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'sacia', 'Peixes & Especiais', catalog.peixes.slice(0, 3), padX, ly, colW, u, palette, showPrices, false, undefined, fontChoice);

        let ry = listTop;
        ry = drawStyledMenuCategory(ctx, 'sacia', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false, undefined, fontChoice);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'sacia', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), rightX, ry, colW, u, palette, showPrices, false, undefined, fontChoice);
      }
    } else if (aestheticId === 'saborcasa') {
      // -----------------------------------------------------------------------
      // 10. SABOR DE CASA (Referência 2 — Brasão Topo + Título Acolhedor + Prato Grande + Selo Pincel)
      // 100% na paleta oficial do Farofa Suburbana!
      // -----------------------------------------------------------------------
      const heroBg = palette.id === 'creme' ? '#FAF6EA' : palette.bg;
      ctx.fillStyle = heroBg;
      ctx.fillRect(0, 0, W, H);

      // Rich radial spotlight behind top title & hero plate
      const spot = ctx.createRadialGradient(W * 0.5, H * 0.22, 20 * u, W * 0.5, H * 0.25, W * 0.72);
      spot.addColorStop(0, palette.isDark ? 'rgba(240, 180, 30, 0.16)' : 'rgba(62, 72, 42, 0.08)');
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, W, H * 0.62);

      // Top Center Farofa Crest Lockup
      const crestW = format.isSlim ? contentW * 0.56 : contentW * 0.38;
      const crestH = drawFarofaTwoBandWordmark(ctx, {
        x: (W - crestW) / 2,
        y: 34 * u,
        width: crestW,
        bandHeight: (format.isSlim ? 22 : 25) * u,
        topText: brandTop,
        bottomText: brandBottom,
        align: 'center',
        variant: palette.id === 'mostarda' ? 'inverted' : 'classic',
        radius: 8 * u,
        outerBorder: palette.id === 'mostarda' ? '#2D1C15' : '#FAF6EA',
        outerBorderWidth: 2 * u,
      });

      // Expressive Big Warm Title: "Quentinhas" + script "do Farofa" with golden swoosh
      const dispFont = resolveDisplayFont(fontChoice, '"Fraunces", Georgia, serif');
      const titleY = 34 * u + crestH + (format.isSlim ? 54 : 66) * u;
      drawExtrudedHeadline(
        ctx,
        'Quentinhas',
        W / 2,
        titleY,
        `900 ${(format.isSlim ? 46 : 62) * u}px ${dispFont}`,
        palette.isDark ? '#FAF6EA' : '#2D1C15',
        palette.isDark ? '#2D1C15' : '#FAF6EA',
        'rgba(20, 11, 7, 0.35)',
        u,
        'center'
      );

      const subTitleY = titleY + (format.isSlim ? 38 : 48) * u;
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.id === 'mostarda' ? '#2D1C15' : '#F0B41E';
      ctx.font = `700 ${(format.isSlim ? 38 : 48) * u}px "Caveat", cursive`;
      ctx.fillText(`do ${brandTop.charAt(0) + brandTop.slice(1).toLowerCase()}`, W / 2, subTitleY);

      // Curved underline swoosh
      ctx.strokeStyle = palette.id === 'mostarda' ? '#2D1C15' : '#F0B41E';
      ctx.lineWidth = 4 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W * 0.28, subTitleY + 12 * u);
      ctx.quadraticCurveTo(W * 0.5, subTitleY + 4 * u, W * 0.72, subTitleY + 12 * u);
      ctx.stroke();

      // Big Lush Circular Plate on Left + Warm Script Callout & Brush Seal on Right (signature of Image 2!)
      const stageTop = subTitleY + 30 * u;
      const plateR = (format.isSlim ? 94 : 122) * u;
      const plateCx = padX + plateR - 8 * u;
      const plateCy = stageTop + plateR;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.32)';
      ctx.shadowBlur = 22 * u;
      ctx.shadowOffsetY = 8 * u;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(plateCx, plateCy, plateR + 5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawCircleCoverImage(ctx, heroImg, plateCx, plateCy, plateR, '#FFFFFF', 4 * u);

      const callX = plateCx + plateR + 18 * u;
      const callW = Math.max(120 * u, W - padX - callX);
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.text;
      ctx.font = `700 ${(format.isSlim ? 21 : 27) * u}px "Caveat", cursive`;
      const callLines = wrapCanvasLines(ctx, activeTagline, callW, 3);
      callLines.forEach((ln, idx) => {
        ctx.fillText(ln, callX, stageTop + (46 + idx * (format.isSlim ? 24 : 30)) * u);
      });

      // Golden Brush Seal Badge on lower right of stage
      const badgeY = plateCy + plateR * 0.34;
      const badgeW = callW;
      const badgeH = (format.isSlim ? 44 : 52) * u;
      ctx.save();
      ctx.translate(callX + badgeW / 2, badgeY + badgeH / 2);
      ctx.rotate(-0.04);
      drawBrushHighlightBand(ctx, -badgeW / 2, -badgeH / 2, badgeW, badgeH, '#F0B41E', u);
      ctx.fillStyle = '#2D1C15';
      ctx.textAlign = 'center';
      ctx.font = `800 ${(format.isSlim ? 10.8 : 12.8) * u}px "Montserrat", sans-serif`;
      ctx.fillText('QUALIDADE E SABOR', 0, -4 * u);
      ctx.font = `700 ${(format.isSlim ? 10 : 11.5) * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('EM CADA REFEIÇÃO!', 0, 12 * u);
      ctx.restore();

      // Grounded Menu Panel Below
      const menuTop = plateCy + plateR + 22 * u;
      const menuH = Math.max(120 * u, footerY - menuTop - 12 * u);
      ctx.save();
      ctx.fillStyle = palette.surface;
      drawRoundedRectPath(ctx, padX, menuTop, contentW, menuH, 14 * u);
      ctx.fill();
      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1.2 * u;
      ctx.stroke();
      ctx.restore();

      const inPad = (format.isSlim ? 16 : 22) * u;
      const listTop = menuTop + 26 * u;
      if (format.isSlim) {
        let cy = listTop;
        cy = drawStyledMenuCategory(ctx, 'saborcasa', 'Bovinos', catalog.bovinos.slice(0, 4), padX + inPad, cy, contentW - inPad * 2, u, palette, showPrices, true, undefined, fontChoice);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'saborcasa', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX + inPad, cy, contentW - inPad * 2, u, palette, showPrices, true, undefined, fontChoice);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'saborcasa', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), padX + inPad, cy, contentW - inPad * 2, u, palette, showPrices, true, undefined, fontChoice);
      } else {
        const colGap = 24 * u;
        const colW = (contentW - inPad * 2 - colGap) / 2;
        const leftX = padX + inPad;
        const rightX = leftX + colW + colGap;
        let ly = listTop;
        ly = drawStyledMenuCategory(ctx, 'saborcasa', 'Bovinos', catalog.bovinos.slice(0, 4), leftX, ly, colW, u, palette, showPrices, false, undefined, fontChoice);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'saborcasa', 'Peixes & Especiais', catalog.peixes.slice(0, 3), leftX, ly, colW, u, palette, showPrices, false, undefined, fontChoice);

        let ry = listTop;
        ry = drawStyledMenuCategory(ctx, 'saborcasa', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false, undefined, fontChoice);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'saborcasa', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), rightX, ry, colW, u, palette, showPrices, false, undefined, fontChoice);
      }
    } else if (aestheticId === 'madeira') {
      // -----------------------------------------------------------------------
      // 11. MESA DE MADEIRA (Referência 3 — Tábua Rústica + Título Inclinado + Prato Zenital Central)
      // 100% na paleta oficial do Farofa Suburbana!
      // -----------------------------------------------------------------------
      drawWoodPlankBackdrop(ctx, W, H, palette, u);

      const isLightWood = palette.id === 'creme';
      const titleMain = isLightWood ? '#2D1C15' : '#F0B41E';
      const titleMid = isLightWood ? '#3E482A' : '#FAF6EA';
      const woodText = isLightWood ? '#2D1C15' : '#FAF6EA';
      const woodAccent = isLightWood ? '#3E482A' : '#F0B41E';
      const woodLine = isLightWood ? 'rgba(45, 28, 21, 0.22)' : 'rgba(250, 246, 234, 0.22)';
      const dispFont = resolveDisplayFont(fontChoice, '"Fraunces", Georgia, serif');

      // Tilted 3-line kinetic warm headline (signature of Image 3!)
      ctx.save();
      ctx.translate(W / 2, (format.isSlim ? 98 : 104) * u);
      ctx.rotate(-0.045);
      ctx.textAlign = 'center';

      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = 10 * u;
      ctx.shadowOffsetY = 4 * u;

      ctx.fillStyle = titleMain;
      ctx.font = `900 ${(format.isSlim ? 26 : 36) * u}px ${dispFont}`;
      ctx.fillText('A sua marmita', 0, -28 * u);

      ctx.fillStyle = titleMid;
      ctx.font = `800 ${(format.isSlim ? 26 : 36) * u}px ${dispFont}`;
      ctx.fillText('recheada de', 0, 8 * u);

      ctx.fillStyle = titleMain;
      ctx.font = `900 ${(format.isSlim ? 44 : 58) * u}px ${dispFont}`;
      ctx.fillText('sabor!', 0, 56 * u);

      // Curved golden underline below "sabor!"
      ctx.shadowBlur = 0;
      ctx.strokeStyle = titleMain;
      ctx.lineWidth = 4 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-88 * u, 68 * u);
      ctx.quadraticCurveTo(0, 60 * u, 88 * u, 68 * u);
      ctx.stroke();
      ctx.restore();

      // Giant Centered Top-Down Circular Plate Hero (signature of Image 3!)
      const plateR = (format.isSlim ? 132 : 148) * u;
      const plateCy = (format.isSlim ? 326 : 344) * u;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 28 * u;
      ctx.shadowOffsetY = 12 * u;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(W / 2, plateCy, plateR + 7 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawCircleCoverImage(ctx, heroImg, W / 2, plateCy, plateR, '#F5EFE2', 4 * u);

      // Subtle phrase / hours ribbon right beneath the plate
      const phraseY = plateCy + plateR + 28 * u;
      ctx.textAlign = 'center';
      ctx.fillStyle = woodAccent;
      ctx.font = `800 ${(format.isSlim ? 11.5 : 13) * u}px "Montserrat", sans-serif`;
      ctx.fillText(truncateText(ctx, `${hoursText.toUpperCase()}  ·  ${activeDisplayHeadline.toUpperCase()}`, contentW), W / 2, phraseY);

      ctx.strokeStyle = woodAccent;
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.moveTo(W * 0.24, phraseY + 8 * u);
      ctx.lineTo(W * 0.76, phraseY + 8 * u);
      ctx.stroke();

      // Translucent Warm Wood Menu Container
      const menuTop = phraseY + 22 * u;
      const menuH = Math.max(110 * u, footerY - menuTop - 12 * u);
      ctx.save();
      ctx.fillStyle = isLightWood ? 'rgba(255, 255, 255, 0.72)' : 'rgba(24, 14, 9, 0.56)';
      drawRoundedRectPath(ctx, padX, menuTop, contentW, menuH, 14 * u);
      ctx.fill();
      ctx.strokeStyle = woodLine;
      ctx.lineWidth = 1.2 * u;
      ctx.stroke();
      ctx.restore();

      const woodOverride = { text: woodText, accent: woodAccent, hairline: woodLine };
      const inPad = (format.isSlim ? 16 : 22) * u;
      const listTop = menuTop + 26 * u;
      if (format.isSlim) {
        let cy = listTop;
        cy = drawStyledMenuCategory(ctx, 'madeira', 'Bovinos', catalog.bovinos.slice(0, 4), padX + inPad, cy, contentW - inPad * 2, u, palette, showPrices, true, woodOverride, fontChoice);
        cy += 6 * u;
        cy = drawStyledMenuCategory(ctx, 'madeira', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX + inPad, cy, contentW - inPad * 2, u, palette, showPrices, true, woodOverride, fontChoice);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'madeira', 'Porções & Sucos', catalog.porcoes.slice(0, 3), padX + inPad, cy, contentW - inPad * 2, u, palette, showPrices, true, woodOverride, fontChoice);
      } else {
        const colGap = 24 * u;
        const colW = (contentW - inPad * 2 - colGap) / 2;
        const leftX = padX + inPad;
        const rightX = leftX + colW + colGap;
        let ly = listTop;
        ly = drawStyledMenuCategory(ctx, 'madeira', 'Bovinos', catalog.bovinos.slice(0, 4), leftX, ly, colW, u, palette, showPrices, false, woodOverride, fontChoice);
        ly += 8 * u;
        drawStyledMenuCategory(ctx, 'madeira', 'Peixes & Especiais', catalog.peixes.slice(0, 3), leftX, ly, colW, u, palette, showPrices, false, woodOverride, fontChoice);

        let ry = listTop;
        ry = drawStyledMenuCategory(ctx, 'madeira', 'Frangos', catalog.frangos.slice(0, 4), rightX, ry, colW, u, palette, showPrices, false, woodOverride, fontChoice);
        ry += 8 * u;
        drawStyledMenuCategory(ctx, 'madeira', 'Porções & Bebidas', catalog.porcoes.slice(0, 3), rightX, ry, colW, u, palette, showPrices, false, woodOverride, fontChoice);
      }
    } else {
      // -----------------------------------------------------------------------
      // 12. PRATO DO DIA (Referência 4 — Endereço Topo + Título 3D + Prato Lateral + 3 Quadros)
      // 100% na paleta oficial do Farofa Suburbana!
      // -----------------------------------------------------------------------
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle warm sunburst backdrop (like Image 4, strictly tonal in Farofa palette)
      ctx.save();
      drawSunburstRays(
        ctx,
        W * 0.72,
        H * 0.34,
        Math.max(W, H),
        palette.isDark ? 'rgba(240, 180, 30, 0.08)' : palette.id === 'mostarda' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(232, 166, 15, 0.14)',
        20
      );
      ctx.restore();

      // Top-Left Rounded Address Bar (like Image 4)
      const addrW = format.isSlim ? contentW * 0.68 : contentW * 0.62;
      const addrH = 34 * u;
      ctx.fillStyle = '#2D1C15';
      drawRoundedRectPath(ctx, padX, 28 * u, addrW, addrH, 9 * u);
      ctx.fill();
      ctx.fillStyle = '#FAF6EA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${(format.isSlim ? 10 : 11.4) * u}px "Montserrat", sans-serif`;
      ctx.fillText(truncateText(ctx, addressText.toUpperCase(), addrW - 18 * u), padX + addrW / 2, 28 * u + addrH / 2 + 0.5 * u);
      ctx.textBaseline = 'alphabetic';

      // Top-Right Circular Brand Emblem
      const sealR = (format.isSlim ? 44 : 56) * u;
      drawCircularFarofaSeal(ctx, W - padX - sealR, 24 * u + sealR, sealR, brandTop, brandBottom, 'ALMOÇO', u);

      // Bold 3D Extruded "PRATO DO DIA" Headline (signature of Image 4!)
      const dispFont = resolveDisplayFont(fontChoice, '"Anton", sans-serif');
      ctx.save();
      ctx.translate(padX, (format.isSlim ? 128 : 138) * u);
      ctx.rotate(-0.03);
      drawExtrudedHeadline(
        ctx,
        'PRATO',
        0,
        0,
        `400 ${(format.isSlim ? 56 : 74) * u}px ${dispFont}`,
        palette.isDark ? '#FAF6EA' : '#2D1C15',
        palette.isDark ? '#2D1C15' : '#FAF6EA',
        'rgba(45, 28, 21, 0.35)',
        u,
        'left'
      );
      drawExtrudedHeadline(
        ctx,
        'DO DIA',
        8 * u,
        (format.isSlim ? 52 : 66) * u,
        `400 ${(format.isSlim ? 48 : 64) * u}px ${dispFont}`,
        palette.id === 'mostarda' ? '#3E482A' : '#E8A60F',
        '#FAF6EA',
        'rgba(45, 28, 21, 0.35)',
        u,
        'left'
      );
      ctx.restore();

      // Hours + Delivery Strip under title
      const infoTop = (format.isSlim ? 210 : 230) * u;
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.text;
      ctx.font = `800 ${(format.isSlim ? 11.5 : 13) * u}px "Montserrat", sans-serif`;
      ctx.fillText(hoursText, padX, infoTop);

      const pillW = format.isSlim ? contentW * 0.54 : contentW * 0.44;
      ctx.fillStyle = '#3E482A';
      drawRoundedRectPath(ctx, padX, infoTop + 10 * u, pillW, 24 * u, 6 * u);
      ctx.fill();
      ctx.fillStyle = '#F0B41E';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${(format.isSlim ? 9.6 : 11) * u}px "Montserrat", sans-serif`;
      ctx.fillText(truncateText(ctx, activeTagline.toUpperCase(), pillW - 14 * u), padX + 8 * u, infoTop + 22.5 * u);
      ctx.textBaseline = 'alphabetic';

      // Large Crisp Circular Dish Photo on the Right + Highlighted Menu Stripes on the Left (signature of Image 4!)
      const plateR = (format.isSlim ? 96 : 134) * u;
      const plateCx = W - padX - plateR + 12 * u;
      const plateCy = (format.isSlim ? 344 : 362) * u;

      ctx.save();
      ctx.shadowColor = 'rgba(45, 28, 21, 0.30)';
      ctx.shadowBlur = 22 * u;
      ctx.shadowOffsetY = 8 * u;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(plateCx, plateCy, plateR + 5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawCircleCoverImage(ctx, heroImg, plateCx, plateCy, plateR, '#FFFFFF', 4 * u);

      // Left White Highlight Stripes listing signature dishes + price tag badges
      const stripeW = Math.max(150 * u, plateCx - plateR - padX - 10 * u);
      const featuredDishes = [...catalog.bovinos.slice(0, 3), ...catalog.frangos.slice(0, 2)].slice(0, 5);
      let sy = infoTop + 52 * u;
      featuredDishes.forEach((dish) => {
        ctx.fillStyle = palette.isDark ? 'rgba(255,255,255,0.92)' : '#FFFFFF';
        drawRoundedRectPath(ctx, padX, sy, stripeW, 24 * u, 6 * u);
        ctx.fill();
        ctx.fillStyle = '#2D1C15';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${(format.isSlim ? 10.6 : 11.8) * u}px "Plus Jakarta Sans", sans-serif`;
        const priceW = showPrices ? 52 * u : 0;
        ctx.fillText(truncateText(ctx, `• ${dish.name}`, stripeW - priceW - 10 * u), padX + 8 * u, sy + 12.5 * u);
        if (showPrices) {
          ctx.fillStyle = '#3E482A';
          ctx.textAlign = 'right';
          ctx.font = `800 ${(format.isSlim ? 10.2 : 11.2) * u}px "Montserrat", sans-serif`;
          ctx.fillText(formatBRL(dish.price), padX + stripeW - 7 * u, sy + 12.5 * u);
        }
        sy += 31 * u;
      });
      ctx.textBaseline = 'alphabetic';

      // Bottom 3 Framed Category Cards (signature of Image 4: 3 structured cards at the bottom!)
      const cardsTop = Math.max(plateCy + plateR + 22 * u, sy + 12 * u);
      const cardsH = Math.max(120 * u, footerY - cardsTop - 12 * u);

      if (format.isSlim) {
        // Slim Filipeta: clean white card with 2 structured sections so prices stay crisp & readable
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRectPath(ctx, padX, cardsTop, contentW, cardsH, 12 * u);
        ctx.fill();
        ctx.strokeStyle = '#3E482A';
        ctx.lineWidth = 2 * u;
        ctx.stroke();

        const lightOverride = { text: '#2D1C15', accent: '#3E482A', hairline: 'rgba(45,28,21,0.16)' };
        let cy = cardsTop + 26 * u;
        cy = drawStyledMenuCategory(ctx, 'pratododia', 'Frangos & Peixes', [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)], padX + 14 * u, cy, contentW - 28 * u, u, palette, showPrices, true, lightOverride, fontChoice);
        cy += 6 * u;
        drawStyledMenuCategory(ctx, 'pratododia', 'Porções & Bebidas', catalog.porcoes.slice(0, 4), padX + 14 * u, cy, contentW - 28 * u, u, palette, showPrices, true, lightOverride, fontChoice);
      } else {
        const cardGap = 12 * u;
        const cardW = (contentW - cardGap * 2) / 3;
        const boxes: Array<{ title: string; headerBg: string; items: MenuLineEntry[] }> = [
          { title: 'BOVINOS', headerBg: '#3E482A', items: catalog.bovinos.slice(0, 5) },
          { title: 'FRANGOS & PEIXES', headerBg: '#2D1C15', items: [...catalog.frangos.slice(0, 3), ...catalog.peixes.slice(0, 2)] },
          { title: 'PORÇÕES & SUCOS', headerBg: '#8A5D0A', items: catalog.porcoes.slice(0, 5) },
        ];

        boxes.forEach((box, idx) => {
          const bx = padX + idx * (cardW + cardGap);
          ctx.fillStyle = '#FFFFFF';
          drawRoundedRectPath(ctx, bx, cardsTop, cardW, cardsH, 12 * u);
          ctx.fill();
          ctx.strokeStyle = box.headerBg;
          ctx.lineWidth = 2.4 * u;
          ctx.stroke();

          // Colored Header Bar inside card
          const hdrH = 30 * u;
          ctx.fillStyle = box.headerBg;
          drawRoundedRectPath(ctx, bx + 4 * u, cardsTop + 4 * u, cardW - 8 * u, hdrH, 8 * u);
          ctx.fill();

          ctx.fillStyle = '#FAF6EA';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `800 ${11.2 * u}px "Montserrat", sans-serif`;
          ctx.fillText(box.title, bx + cardW / 2, cardsTop + 4 * u + hdrH / 2 + 0.5 * u);
          ctx.textBaseline = 'alphabetic';

          let iy = cardsTop + hdrH + 24 * u;
          box.items.forEach((it) => {
            if (iy > cardsTop + cardsH - 12 * u) return;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#2D1C15';
            ctx.font = `700 ${11.2 * u}px "Plus Jakarta Sans", sans-serif`;
            const pW = showPrices ? 48 * u : 0;
            ctx.fillText(truncateText(ctx, it.name, cardW - 22 * u - pW), bx + 10 * u, iy);
            if (showPrices) {
              ctx.textAlign = 'right';
              ctx.fillStyle = box.headerBg;
              ctx.font = `800 ${11 * u}px "Montserrat", sans-serif`;
              ctx.fillText(formatBRL(it.price), bx + cardW - 10 * u, iy);
            }
            iy += 22 * u;
          });
        });
      }
    }

    drawContactFooterBand(ctx, {
      aesthetic: aestheticId,
      palette,
      qrAppImg,
      x: padX,
      y: footerY,
      w: contentW,
      h: footerH,
      u,
      isSlim: format.isSlim,
      side: 'front',
      whatsapp: whatsappText,
      instagram: instagramText,
      address: addressText,
      hours: hoursText,
      displayUrl,
    });
  } else {
    // =========================================================================
    // VERSO — LIMPO E DIGNIFICADO (QR CODE PIX + TITULAR DISCRETO + CONTATOS)
    // Adaptado com harmonia a todos os 12 estilos!
    // =========================================================================
    const topStartY = 48 * u;
    let headerBottomY = topStartY;

    if (aestheticId === 'madeira') {
      drawWoodPlankBackdrop(ctx, W, H, palette, u);
      const isLightWood = palette.id === 'creme';
      ctx.textAlign = 'center';
      ctx.fillStyle = isLightWood ? '#3E482A' : '#F0B41E';
      ctx.font = `900 ${(format.isSlim ? 32 : 42) * u}px ${resolveDisplayFont(fontChoice, '"Fraunces", Georgia, serif')}`;
      ctx.fillText('Pagamento PIX', W / 2, topStartY + 34 * u);
      ctx.fillStyle = isLightWood ? '#2D1C15' : '#FAF6EA';
      ctx.font = `700 ${(format.isSlim ? 12 : 13.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText(`${(storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase()}  ·  ${season.name.toUpperCase()}`, W / 2, topStartY + 62 * u);
      headerBottomY = topStartY + 84 * u;
    } else if (aestheticId === 'sacia' || aestheticId === 'saborcasa' || aestheticId === 'pratododia') {
      if (aestheticId === 'pratododia') {
        drawSunburstRays(
          ctx,
          W / 2,
          H * 0.25,
          Math.max(W, H),
          palette.isDark ? 'rgba(240, 180, 30, 0.07)' : 'rgba(255, 255, 255, 0.14)',
          18
        );
      }
      const sealR = (format.isSlim ? 42 : 48) * u;
      drawCircularFarofaSeal(ctx, W / 2, topStartY + sealR - 10 * u, sealR, brandTop, brandBottom, 'PIX OFICIAL', u);
      const labelY = topStartY + sealR * 2 + 12 * u;
      drawBrushHighlightBand(ctx, W * 0.2, labelY - 12 * u, W * 0.6, 26 * u, '#E8A60F', u);
      ctx.fillStyle = '#2D1C15';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${(format.isSlim ? 11.5 : 13) * u}px "Montserrat", sans-serif`;
      ctx.fillText('PAGUE COM PIX NA ENTREGA OU RETIRADA', W / 2, labelY + 1 * u);
      ctx.textBaseline = 'alphabetic';
      headerBottomY = labelY + 26 * u;
    } else if (aestheticId === 'ondas') {
      const yWave = H * 0.28;
      ctx.fillStyle = palette.waveTop;
      ctx.fillRect(0, 0, W, yWave + 30 * u);
      ctx.fillStyle = palette.waveLow;
      ctx.beginPath();
      ctx.moveTo(0, yWave);
      ctx.bezierCurveTo(W * 0.35, yWave + 42 * u, W * 0.65, yWave - 32 * u, W, yWave + 14 * u);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F0B41E';
      ctx.font = `700 ${(format.isSlim ? 38 : 46) * u}px "Caveat", cursive`;
      ctx.fillText('Pague com PIX', W / 2, 82 * u);
      ctx.fillStyle = palette.waveTopText;
      ctx.font = `800 ${(format.isSlim ? 12 : 13.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText((storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase(), W / 2, 112 * u);
      headerBottomY = yWave + 18 * u;
    } else if (aestheticId === 'quentinha') {
      const topH = 162 * u;
      ctx.fillStyle = palette.id === 'cafe' ? '#3E482A' : '#2D1C15';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, topH - 22 * u);
      ctx.quadraticCurveTo(W / 2, topH + 26 * u, 0, topH - 22 * u);
      ctx.closePath();
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FAF6EA';
      ctx.font = `800 ${(format.isSlim ? 22 : 28) * u}px "Fraunces", serif`;
      ctx.fillText(storeSettings.storeName || 'Farofa Suburbana', W / 2, 56 * u);
      ctx.fillStyle = '#F0B41E';
      ctx.font = `italic 800 ${(format.isSlim ? 30 : 38) * u}px "Fraunces", serif`;
      ctx.fillText('Pagamento PIX', W / 2, 102 * u);
      headerBottomY = topH + 18 * u;
    } else if (aestheticId === 'oferta') {
      const topH = 166 * u;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, topH);
      ctx.clip();
      ctx.fillStyle = palette.id === 'oliva' || palette.id === 'cafe' ? '#2D1C15' : '#3E482A';
      ctx.fillRect(0, 0, W, topH);
      drawSunburstRays(ctx, W / 2, topH * 0.55, W, 'rgba(240, 180, 30, 0.12)', 18);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F0B41E';
      ctx.font = `400 ${(format.isSlim ? 40 : 48) * u}px "Anton", sans-serif`;
      ctx.fillText('PAGUE COM PIX', W / 2, 78 * u);
      ctx.fillStyle = '#FAF6EA';
      ctx.font = `700 ${(format.isSlim ? 12 : 13.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText(`${(storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase()} · ${season.backHeadline.toUpperCase()}`, W / 2, 114 * u);
      headerBottomY = topH + 16 * u;
    } else if (aestheticId === 'vitrine') {
      const topH = 178 * u;
      ctx.fillStyle = palette.id === 'mostarda' || palette.id === 'oliva' ? '#2D1C15' : '#3E482A';
      ctx.fillRect(0, 0, W, topH);

      ctx.save();
      ctx.translate(W / 2, 66 * u);
      ctx.rotate(-0.035);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FAF6EA';
      ctx.font = `400 ${(format.isSlim ? 38 : 48) * u}px "Anton", sans-serif`;
      ctx.fillText('PAGAMENTO PIX', 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(W / 2, 126 * u);
      ctx.rotate(-0.025);
      const bw = contentW * 0.88;
      ctx.fillStyle = '#E8A60F';
      ctx.fillRect(-bw / 2, -16 * u, bw, 32 * u);
      ctx.fillStyle = '#2D1C15';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${(format.isSlim ? 11.5 : 13.5) * u}px "Montserrat", sans-serif`;
      ctx.fillText((storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase(), 0, 1 * u);
      ctx.restore();
      ctx.textBaseline = 'alphabetic';
      headerBottomY = topH + 14 * u;
    } else if (aestheticId === 'geez') {
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.isDark ? palette.gold : palette.accent;
      ctx.font = `600 ${(format.isSlim ? 12.5 : 14) * u}px "Noto Serif Ethiopic", "Cinzel", serif`;
      ctx.fillText(`${season.geezSeasonWord}   ·   PAGAMENTO PIX`, W / 2, topStartY + 14 * u);
      ctx.fillStyle = palette.text;
      ctx.font = `700 ${(format.isSlim ? 24 : 33) * u}px "Cinzel", Georgia, serif`;
      drawTrackedText(ctx, `${brandTop} ${brandBottom}`, W / 2, topStartY + 48 * u, (format.isSlim ? 2.2 : 3.5) * u, 'center');
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.muted;
      ctx.font = `italic 600 ${(format.isSlim ? 15.5 : 18) * u}px "Cormorant Garamond", serif`;
      ctx.fillText(season.backHeadline, W / 2, topStartY + 72 * u);
      headerBottomY = topStartY + 88 * u;
    } else if (aestheticId === 'latina') {
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.isDark ? palette.gold : palette.accent;
      ctx.font = `700 ${(format.isSlim ? 10.5 : 12) * u}px "Oswald", sans-serif`;
      ctx.fillText(`EDIÇÃO ${season.name.toUpperCase()}  ·  PAGAMENTO PIX`, W / 2, topStartY + 12 * u);
      ctx.fillStyle = palette.text;
      ctx.font = `italic 800 ${(format.isSlim ? 28 : 38) * u}px "Playfair Display", serif`;
      ctx.fillText(storeSettings.storeName || 'Farofa Suburbana', W / 2, topStartY + 48 * u);
      ctx.fillStyle = palette.muted;
      ctx.font = `italic 600 ${(format.isSlim ? 15 : 18) * u}px "Cormorant Garamond", serif`;
      ctx.fillText(season.backHeadline, W / 2, topStartY + 72 * u);
      headerBottomY = topStartY + 88 * u;
    } else if (aestheticId === 'urbana') {
      const wmW = format.isSlim ? contentW * 0.78 : contentW * 0.48;
      const wmH = drawFarofaTwoBandWordmark(ctx, {
        x: (W - wmW) / 2,
        y: topStartY,
        width: wmW,
        bandHeight: (format.isSlim ? 27 : 30) * u,
        topText: brandTop,
        bottomText: brandBottom,
        align: 'center',
        variant: palette.id === 'mostarda' ? 'inverted' : 'classic',
        radius: 0,
      });
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.text;
      ctx.font = `400 ${(format.isSlim ? 32 : 40) * u}px "Anton", sans-serif`;
      ctx.fillText('PAGUE COM PIX OFICIAL', W / 2, topStartY + wmH + 40 * u);
      headerBottomY = topStartY + wmH + 64 * u;
    } else {
      const wmW = format.isSlim ? contentW * 0.80 : contentW * 0.54;
      const wmH = drawFarofaTwoBandWordmark(ctx, {
        x: (W - wmW) / 2,
        y: topStartY,
        width: wmW,
        bandHeight: (format.isSlim ? 30 : 33) * u,
        topText: brandTop,
        bottomText: brandBottom,
        align: 'center',
        variant: palette.id === 'mostarda' ? 'inverted' : 'classic',
        radius: 9 * u,
        outerBorder: palette.id === 'mostarda' ? '#2D1C15' : undefined,
        outerBorderWidth: 2 * u,
      });
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.accent;
      ctx.font = `800 ${(format.isSlim ? 12 : 13.5) * u}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`PAGAMENTO RÁPIDO · EDIÇÃO ${season.name.toUpperCase()}`, W / 2, topStartY + wmH + 30 * u);
      ctx.fillStyle = palette.text;
      ctx.font = `800 ${(format.isSlim ? 20 : 25) * u}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(season.backHeadline, W / 2, topStartY + wmH + 56 * u);
      headerBottomY = topStartY + wmH + 74 * u;
    }

    // Centerpiece PIX Card
    const availH = footerY - headerBottomY - 20 * u;
    const panelW = format.isSlim ? contentW : contentW * 0.84;
    const panelH = Math.min(availH, (format.isSlim ? 540 : 515) * u);
    const panelX = (W - panelW) / 2;
    const panelY = headerBottomY + (availH - panelH) / 2;
    const cardSurface = aestheticId === 'ondas' ? '#FFFFFF' : palette.surface;
    const cardText = aestheticId === 'ondas' ? '#2D1C15' : palette.text;
    const cardMuted = aestheticId === 'ondas' ? '#6B4D3E' : palette.muted;
    const cardAccent = aestheticId === 'ondas' ? '#3E482A' : palette.isDark ? palette.gold : palette.accent;

    ctx.save();
    ctx.fillStyle = cardSurface;
    if (aestheticId === 'geez' || aestheticId === 'urbana' || aestheticId === 'vitrine') {
      ctx.fillRect(panelX, panelY, panelW, panelH);
      ctx.strokeStyle = aestheticId === 'urbana' ? palette.accent : palette.hairline;
      ctx.lineWidth = (aestheticId === 'urbana' ? 2 : 1.2) * u;
      ctx.strokeRect(panelX, panelY, panelW, panelH);
    } else {
      drawRoundedRectPath(ctx, panelX, panelY, panelW, panelH, 16 * u);
      ctx.fill();
      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1.3 * u;
      ctx.stroke();
    }
    ctx.restore();

    const qrLabelY = panelY + 32 * u;
    ctx.textAlign = 'center';
    ctx.fillStyle = cardAccent;
    ctx.font =
      aestheticId === 'geez'
        ? `700 ${12.5 * u}px "Cinzel", serif`
        : aestheticId === 'latina'
          ? `italic 700 ${17.5 * u}px "Playfair Display", serif`
          : `800 ${13 * u}px "Montserrat", "Bricolage Grotesque", sans-serif`;
    if (aestheticId === 'geez') {
      drawTrackedText(ctx, 'QR CODE PIX OFICIAL', W / 2, qrLabelY, 2 * u, 'center');
    } else {
      ctx.fillText('QR CODE PIX OFICIAL', W / 2, qrLabelY);
    }

    const maxQrByHeight = panelH - 156 * u;
    const maxQrByWidth = panelW - 64 * u;
    const qrSize = Math.max(176 * u, Math.min(format.isSlim ? 310 * u : 330 * u, maxQrByHeight, maxQrByWidth));
    const qrX = W / 2 - qrSize / 2;
    const qrY = qrLabelY + 16 * u;

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    const qrRad = aestheticId === 'geez' || aestheticId === 'urbana' || aestheticId === 'vitrine' ? 4 * u : 14 * u;
    drawRoundedRectPath(ctx, qrX, qrY, qrSize, qrSize, qrRad);
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 28, 21, 0.16)';
    ctx.lineWidth = Math.max(1.4, 1.8 * u);
    ctx.stroke();
    ctx.restore();

    if (qrPixImg) {
      const innerPad = 14 * u;
      ctx.drawImage(qrPixImg, qrX + innerPad, qrY + innerPad, qrSize - innerPad * 2, qrSize - innerPad * 2);
    } else {
      ctx.fillStyle = '#6B4D3E';
      ctx.font = `600 ${13 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PIX desativado no momento.', W / 2, qrY + qrSize / 2 - 4 * u);
      ctx.font = `500 ${11 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('Consulte o WhatsApp da loja.', W / 2, qrY + qrSize / 2 + 16 * u);
    }

    // Discreet, refined small typography directly beneath the PIX QR Code
    const holderName = (storeSettings.pixHolder || storeSettings.storeName || '').trim();
    const bankName = (storeSettings.pixBank || '').trim();
    const pixKeyStr = (storeSettings.pixKey || '').trim();

    const metaY = qrY + qrSize + 24 * u;
    ctx.strokeStyle = 'rgba(45, 28, 21, 0.16)';
    ctx.lineWidth = 1 * u;
    ctx.beginPath();
    ctx.moveTo(W / 2 - qrSize * 0.42, metaY - 12 * u);
    ctx.lineTo(W / 2 + qrSize * 0.42, metaY - 12 * u);
    ctx.stroke();

    if (isPixActive) {
      ctx.textAlign = 'center';
      ctx.fillStyle = cardText;
      ctx.font = `600 ${(format.isSlim ? 10.4 : 11.2) * u}px "Plus Jakarta Sans", sans-serif`;
      const titularLine = bankName
        ? `Titular: ${holderName}  ·  ${bankName}`
        : `Titular: ${holderName}`;
      ctx.fillText(truncateText(ctx, titularLine, panelW - 36 * u), W / 2, metaY + 4 * u);

      ctx.fillStyle = cardMuted;
      ctx.font = `500 ${(format.isSlim ? 9.6 : 10.4) * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(truncateText(ctx, `Chave PIX: ${pixKeyStr}`, panelW - 36 * u), W / 2, metaY + 21 * u);

      ctx.fillStyle = cardMuted;
      ctx.font = `500 ${(format.isSlim ? 8.8 : 9.4) * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        truncateText(ctx, 'Confira o nome do titular antes de confirmar o pagamento.', panelW - 36 * u),
        W / 2,
        metaY + 37 * u
      );
    }

    drawContactFooterBand(ctx, {
      aesthetic: aestheticId,
      palette,
      qrAppImg,
      x: padX,
      y: footerY,
      w: contentW,
      h: footerH,
      u,
      isSlim: format.isSlim,
      side: 'back',
      whatsapp: whatsappText,
      instagram: instagramText,
      address: addressText,
      hours: hoursText,
      displayUrl,
    });
  }

  return canvas;
}

async function renderA4TwoUpFilipetaSheet(
  filipetaCanvas: HTMLCanvasElement,
  sideLabel: string
): Promise<HTMLCanvasElement> {
  const sheetW = 2480;
  const sheetH = 3508;
  const canvas = document.createElement('canvas');
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetW, sheetH);

  const cardW = 1140;
  const cardH = 2280;
  const gapX = 48;
  const startX = (sheetW - (cardW * 2 + gapX)) / 2;
  const startY = (sheetH - cardH) / 2;

  ctx.drawImage(filipetaCanvas, startX, startY, cardW, cardH);
  ctx.drawImage(filipetaCanvas, startX + cardW + gapX, startY, cardW, cardH);

  ctx.strokeStyle = '#999999';
  ctx.lineWidth = 2;
  const mark = 28;
  const boxes = [
    { x: startX, y: startY, w: cardW, h: cardH },
    { x: startX + cardW + gapX, y: startY, w: cardW, h: cardH },
  ];
  for (const b of boxes) {
    ctx.beginPath();
    ctx.moveTo(b.x - mark, b.y);
    ctx.lineTo(b.x - 6, b.y);
    ctx.moveTo(b.x, b.y - mark);
    ctx.lineTo(b.x, b.y - 6);
    ctx.moveTo(b.x + b.w + 6, b.y);
    ctx.lineTo(b.x + b.w + mark, b.y);
    ctx.moveTo(b.x + b.w, b.y - mark);
    ctx.lineTo(b.x + b.w, b.y - 6);
    ctx.moveTo(b.x - mark, b.y + b.h);
    ctx.lineTo(b.x - 6, b.y + b.h);
    ctx.moveTo(b.x, b.y + b.h + 6);
    ctx.lineTo(b.x, b.y + b.h + mark);
    ctx.moveTo(b.x + b.w + 6, b.y + b.h);
    ctx.lineTo(b.x + b.w + mark, b.y + b.h);
    ctx.moveTo(b.x + b.w, b.y + b.h + 6);
    ctx.lineTo(b.x + b.w, b.y + b.h + mark);
    ctx.stroke();
  }

  ctx.fillStyle = '#777777';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Folha A4 · 2 Filipetas Bag (10×20 cm) · ${sideLabel} · Recorte nas marcas`,
    sheetW / 2,
    sheetH - 90
  );

  return canvas;
}

function createInitialSlidesState(): Record<AestheticId, SlideCustomization> {
  const map = {} as Record<AestheticId, SlideCustomization>;
  ALL_AESTHETICS.forEach((id) => {
    const spec = AESTHETICS[id];
    map[id] = {
      seasonId: spec.defaultSeason,
      paletteId: spec.defaultPalette,
      formatId: 'filipeta',
      fontChoice: 'padrao',
      customPhrase: '',
      showPrices: true,
    };
  });
  return map;
}

export const SeasonalMenuPrintStudio: React.FC<SeasonalMenuPrintStudioProps> = ({
  storeSettings,
  menuItems,
  onFeedback,
}) => {
  const [aestheticId, setAestheticId] = useState<AestheticId>('classico');
  const [slides, setSlides] = useState<Record<AestheticId, SlideCustomization>>(createInitialSlidesState);
  const [viewMode, setViewMode] = useState<SideViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'front' : 'both'
  );
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [menuTab, setMenuTab] = useState<MenuDrawerTab>('medida');
  const [showBagTips, setShowBagTips] = useState<boolean>(false);

  const [frontPreviewUrl, setFrontPreviewUrl] = useState<string>('');
  const [backPreviewUrl, setBackPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [zoomSide, setZoomSide] = useState<CanvasSide | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);

  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const currentSlide = slides[aestheticId];
  const { seasonId, paletteId, formatId, fontChoice, customPhrase, showPrices } = currentSlide;

  const updateCurrentSlide = useCallback(
    (patch: Partial<SlideCustomization>) => {
      setSlides((prev) => ({
        ...prev,
        [aestheticId]: {
          ...prev[aestheticId],
          ...patch,
        },
      }));
    },
    [aestheticId]
  );

  const applyFormatAndPaletteToAll = useCallback(() => {
    setSlides((prev) => {
      const next = { ...prev };
      ALL_AESTHETICS.forEach((id) => {
        next[id] = {
          ...next[id],
          formatId,
          paletteId,
          seasonId,
        };
      });
      return next;
    });
    onFeedback?.({
      type: 'ok',
      text: `Medida (${PRINT_FORMATS[formatId].shortLabel}), cor (${PALETTES[paletteId].shortName}) e estação (${SEASONS[seasonId].name}) aplicados nos 12 estilos.`,
    });
  }, [formatId, paletteId, seasonId, onFeedback]);

  const appUrl = useMemo(
    () => buildShareableStoreUrl('presentation', storeSettings.publicAppUrl),
    [storeSettings.publicAppUrl]
  );

  const catalog = useMemo(() => buildGroupedCatalog(menuItems), [menuItems]);
  const activeIndex = ALL_AESTHETICS.indexOf(aestheticId);
  const activeAesthetic = AESTHETICS[aestheticId];
  const activeFormat = PRINT_FORMATS[formatId];
  const activeSeason = SEASONS[seasonId];
  const activePalette = PALETTES[paletteId];

  const stepAesthetic = useCallback(
    (delta: -1 | 1) => {
      setAestheticId((curr) => {
        const idx = ALL_AESTHETICS.indexOf(curr);
        const next = (idx + delta + ALL_AESTHETICS.length) % ALL_AESTHETICS.length;
        return ALL_AESTHETICS[next];
      });
    },
    []
  );

  // Keyboard navigation (← / →) for smooth carousel browsing & Esc to close floating ⋮ menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key === 'Escape') {
        if (zoomSide) setZoomSide(null);
        else if (menuOpen) setMenuOpen(false);
        return;
      }
      if (isTyping || zoomSide) return;
      if (e.key === 'ArrowLeft') stepAesthetic(-1);
      else if (e.key === 'ArrowRight') stepAesthetic(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, zoomSide, stepAesthetic]);

  // Close floating ⋮ menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [menuOpen]);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    Promise.all([
      renderSeasonalMenuCanvas({
        side: 'front',
        aestheticId,
        seasonId,
        paletteId,
        formatId,
        fontChoice,
        customPhrase,
        storeSettings,
        catalog,
        showPrices,
        appUrl,
        mode: 'preview',
      }),
      renderSeasonalMenuCanvas({
        side: 'back',
        aestheticId,
        seasonId,
        paletteId,
        formatId,
        fontChoice,
        customPhrase,
        storeSettings,
        catalog,
        showPrices,
        appUrl,
        mode: 'preview',
      }),
    ])
      .then(([frontCanvas, backCanvas]) => {
        if (cancelled) return;
        setFrontPreviewUrl(frontCanvas.toDataURL('image/jpeg', 0.92));
        setBackPreviewUrl(backCanvas.toDataURL('image/jpeg', 0.92));
      })
      .catch(() => {
        if (!cancelled) {
          onFeedback?.({
            type: 'err',
            text: 'Não foi possível atualizar a prévia do cardápio agora.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    aestheticId,
    seasonId,
    paletteId,
    formatId,
    fontChoice,
    customPhrase,
    storeSettings,
    catalog,
    showPrices,
    appUrl,
    onFeedback,
  ]);

  const triggerDownload = (dataUrl: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSide = useCallback(
    async (side: CanvasSide) => {
      const actionKey = `download-${side}`;
      setBusyAction(actionKey);
      try {
        const canvas = await renderSeasonalMenuCanvas({
          side,
          aestheticId,
          seasonId,
          paletteId,
          formatId,
          fontChoice,
          customPhrase,
          storeSettings,
          catalog,
          showPrices,
          appUrl,
          mode: 'export',
        });
        const suffix = side === 'front' ? 'frente' : 'verso-pix';
        const fileName = `farofa-cardapio-${aestheticId}-${seasonId}-${paletteId}-${formatId}-${suffix}.jpg`;
        triggerDownload(canvas.toDataURL('image/jpeg', 0.95), fileName);
        onFeedback?.({
          type: 'ok',
          text: `${side === 'front' ? 'Frente' : 'Verso PIX'} (${activeAesthetic.name} · ${activeSeason.name} · ${activeFormat.shortLabel}) baixado em alta resolução.`,
        });
      } catch (err) {
        onFeedback?.({
          type: 'err',
          text: err instanceof Error ? err.message : 'Erro ao exportar o cardápio.',
        });
      } finally {
        setBusyAction(null);
      }
    },
    [
      aestheticId,
      seasonId,
      paletteId,
      formatId,
      fontChoice,
      customPhrase,
      storeSettings,
      catalog,
      showPrices,
      appUrl,
      activeAesthetic.name,
      activeFormat.shortLabel,
      activeSeason.name,
      onFeedback,
    ]
  );

  const handleDownloadFilipetaA4Sheet = useCallback(
    async (side: CanvasSide) => {
      const actionKey = `sheet-${side}`;
      setBusyAction(actionKey);
      try {
        const cardCanvas = await renderSeasonalMenuCanvas({
          side,
          aestheticId,
          seasonId,
          paletteId,
          formatId: 'filipeta',
          fontChoice,
          customPhrase,
          storeSettings,
          catalog,
          showPrices,
          appUrl,
          mode: 'export',
        });
        const sheetCanvas = await renderA4TwoUpFilipetaSheet(
          cardCanvas,
          side === 'front' ? 'FRENTE' : 'VERSO PIX'
        );
        const suffix = side === 'front' ? 'frente' : 'verso-pix';
        triggerDownload(
          sheetCanvas.toDataURL('image/jpeg', 0.95),
          `farofa-folha-a4-2-filipetas-${aestheticId}-${seasonId}-${paletteId}-${suffix}.jpg`
        );
        onFeedback?.({
          type: 'ok',
          text: `Folha A4 com 2 Filipetas (${side === 'front' ? 'Frente' : 'Verso PIX'}) pronta para imprimir e cortar.`,
        });
      } catch (err) {
        onFeedback?.({
          type: 'err',
          text: err instanceof Error ? err.message : 'Erro ao montar folha A4 de filipetas.',
        });
      } finally {
        setBusyAction(null);
      }
    },
    [
      aestheticId,
      seasonId,
      paletteId,
      fontChoice,
      customPhrase,
      storeSettings,
      catalog,
      showPrices,
      appUrl,
      onFeedback,
    ]
  );

  const handlePrintDuplexPdf = useCallback(async () => {
    setBusyAction('print-duplex');
    try {
      const [frontCanvas, backCanvas] = await Promise.all([
        renderSeasonalMenuCanvas({
          side: 'front',
          aestheticId,
          seasonId,
          paletteId,
          formatId,
          fontChoice,
          customPhrase,
          storeSettings,
          catalog,
          showPrices,
          appUrl,
          mode: 'export',
        }),
        renderSeasonalMenuCanvas({
          side: 'back',
          aestheticId,
          seasonId,
          paletteId,
          formatId,
          fontChoice,
          customPhrase,
          storeSettings,
          catalog,
          showPrices,
          appUrl,
          mode: 'export',
        }),
      ]);

      let page1Url = frontCanvas.toDataURL('image/jpeg', 0.95);
      let page2Url = backCanvas.toDataURL('image/jpeg', 0.95);
      let cssPageSize = activeFormat.pageCssSize;

      if (formatId === 'filipeta') {
        const [sheetFront, sheetBack] = await Promise.all([
          renderA4TwoUpFilipetaSheet(frontCanvas, 'FRENTE'),
          renderA4TwoUpFilipetaSheet(backCanvas, 'VERSO PIX'),
        ]);
        page1Url = sheetFront.toDataURL('image/jpeg', 0.95);
        page2Url = sheetBack.toDataURL('image/jpeg', 0.95);
        cssPageSize = 'A4 portrait';
      }

      const printFrame = document.createElement('iframe');
      printFrame.setAttribute('aria-hidden', 'true');
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      document.body.appendChild(printFrame);

      const frameDoc = printFrame.contentWindow?.document;
      if (!frameDoc) {
        document.body.removeChild(printFrame);
        throw new Error('Não foi possível abrir o modo de impressão.');
      }

      frameDoc.open();
      frameDoc.write(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Cardápio ${activeAesthetic.name} · ${activeSeason.name} · ${activeFormat.label}</title>
  <style>
    @page { size: ${cssPageSize}; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; background: #ffffff; }
    .sheet {
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      page-break-after: always;
      break-after: page;
      overflow: hidden;
    }
    .sheet:last-child { page-break-after: auto; break-after: auto; }
    .sheet img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
  </style>
</head>
<body>
  <div class="sheet"><img src="${page1Url}" alt="Frente do Cardápio" /></div>
  <div class="sheet"><img src="${page2Url}" alt="Verso PIX do Cardápio" /></div>
</body>
</html>`);
      frameDoc.close();

      window.setTimeout(() => {
        try {
          printFrame.contentWindow?.focus();
          printFrame.contentWindow?.print();
        } finally {
          window.setTimeout(() => {
            if (printFrame.parentNode) printFrame.parentNode.removeChild(printFrame);
          }, 1500);
        }
      }, 280);

      onFeedback?.({
        type: 'ok',
        text: `Impressão / PDF (Frente + Verso PIX) preparado para ${formatId === 'filipeta' ? 'A4 com 2 Filipetas por folha' : activeFormat.label}.`,
      });
    } catch (err) {
      onFeedback?.({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao preparar impressão.',
      });
    } finally {
      setBusyAction(null);
    }
  }, [
    aestheticId,
    seasonId,
    paletteId,
    formatId,
    fontChoice,
    customPhrase,
    storeSettings,
    catalog,
    showPrices,
    appUrl,
    activeAesthetic.name,
    activeFormat.label,
    activeFormat.pageCssSize,
    activeSeason.name,
    onFeedback,
  ]);

  const pixConfigured = storeSettings.pixEnabled !== false && Boolean(storeSettings.pixKey?.trim());

  const renderStyleGroup = (title: string, ids: AestheticId[]) => (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1.5">{title}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {ids.map((id) => {
          const spec = AESTHETICS[id];
          const active = aestheticId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAestheticId(id)}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-1.5 ${
                active
                  ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                  : 'bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/10'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight truncate">{spec.name}</p>
                <p
                  className={`text-[9.5px] leading-tight truncate mt-0.5 ${
                    active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {spec.subtitle}
                </p>
              </div>
              {active && <Check className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section className="rounded-2xl border border-[#2D1C15]/12 bg-[#FFFFFF] p-2.5 sm:p-4 space-y-2.5">
      {!pixConfigured && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-center gap-2">
          <QrCode className="w-4 h-4 shrink-0" />
          <span>
            PIX desativado ou sem chave. Ative em <strong>09 Personalizar → PIX</strong> para preencher o QR do verso.
          </span>
        </div>
      )}

      {/* ZERO-SCROLL CAROUSEL STAGE: PREV/NEXT + FRENTE/VERSO + ⋮ DIRECTLY GLUED TO THE CARDÁPIO */}
      <div className="relative rounded-2xl border border-[#2D1C15]/12 bg-[#F5EFE5] p-2.5 sm:p-3.5 space-y-2.5">
        {/* Glued Top Control Bar directly on the Cardápio */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF]/95 border border-[#2D1C15]/12 rounded-xl px-2 py-1.5">
          {/* Style Prev / Counter + Name / Next */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => stepAesthetic(-1)}
              aria-label="Estilo anterior"
              title="Estilo anterior"
              className="min-h-[34px] min-w-[34px] rounded-lg border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-[#3E482A]" />
            </button>

            <div className="min-w-0 flex-1 px-0.5">
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#2D1C15] truncate">
                <span className="font-price tabular-nums text-[#3E482A] shrink-0">
                  {String(activeIndex + 1).padStart(2, '0')}/{ALL_AESTHETICS.length}
                </span>
                <span aria-hidden="true" className="text-[#2D1C15]/30">·</span>
                <span className="truncate">{activeAesthetic.name}</span>
              </div>
              <p className="text-[10.5px] text-[#6B4D3E] truncate">
                {activeFormat.shortLabel} ({activeFormat.dimensionsMm}) · {activePalette.shortName} · {activeSeason.shortName}
                {fontChoice !== 'padrao' ? ` · ${FONT_CHOICES[fontChoice].label}` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => stepAesthetic(1)}
              aria-label="Próximo estilo"
              title="Próximo estilo"
              className="min-h-[34px] min-w-[34px] rounded-lg border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-[#3E482A]" />
            </button>
          </div>

          {/* Right: Frente/Verso Flip + ⋮ Personalizar Menu + Print */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg border border-[#2D1C15]/12 bg-[#FAF7F2] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('front')}
                className={`min-h-[28px] px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'front'
                    ? 'bg-[#2D1C15] text-[#FAF6EA]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                Frente
              </button>
              <button
                type="button"
                onClick={() => setViewMode('back')}
                className={`min-h-[28px] px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'back'
                    ? 'bg-[#2D1C15] text-[#FAF6EA]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                Verso PIX
              </button>
              <button
                type="button"
                onClick={() => setViewMode('both')}
                className={`hidden md:inline-flex items-center min-h-[28px] px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'both'
                    ? 'bg-[#2D1C15] text-[#FAF6EA]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                Ambos
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrintDuplexPdf}
              disabled={busyAction !== null}
              title="Imprimir / PDF Frente e Verso"
              className="hidden sm:inline-flex min-h-[34px] px-2.5 rounded-lg bg-[#3E482A] hover:bg-[#313A21] disabled:opacity-60 text-[#FAF6EA] text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>{busyAction === 'print-duplex' ? 'Preparando...' : 'PDF'}</span>
            </button>

            {/* 3-Vertical-Dots (⋮) Trigger + Popover Menu directly attached to the cardápio bar */}
            <div ref={menuContainerRef} className="relative z-30">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="Personalizar estilo, medida, paleta, clima, fonte e frase"
                title="Personalizar estilo, medida, paleta, clima, fonte e frase"
                className={`min-h-[34px] px-2 sm:px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                  menuOpen
                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                    : 'bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/16'
                }`}
              >
                <MoreVertical className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Opções</span>
              </button>

              {/* Floating Compact Customization Popover — Zero Page Scroll! */}
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-[min(92vw,372px)] rounded-2xl border border-[#2D1C15]/18 bg-[#FFFFFF] shadow-[0_18px_48px_rgba(45,28,21,0.22)] p-3 space-y-3 z-40">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2D1C15] truncate">
                        Personalizar · {activeAesthetic.name}
                      </p>
                      <p className="text-[10.5px] text-[#6B4D3E] truncate">
                        Cada arte do carrossel guarda sua medida, cor e frase.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      aria-label="Fechar opções"
                      className="min-h-[32px] min-w-[32px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 3 Clean Symmetrical Tabs inside the ⋮ Menu */}
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#FAF7F2] p-1 border border-[#2D1C15]/10">
                    {(
                      [
                        { id: 'medida', label: 'Medida & Cor' },
                        { id: 'estilo', label: 'Estilos (12)' },
                        { id: 'texto', label: 'Fonte & Frase' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMenuTab(t.id)}
                        className={`min-h-[30px] px-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                          menuTab === t.id
                            ? 'bg-[#3E482A] text-[#FAF6EA]'
                            : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {menuTab === 'estilo' && (
                    <div className="space-y-2.5 max-h-[54vh] overflow-y-auto pr-0.5">
                      {renderStyleGroup('Editorial & Tipográfica (4)', EDITORIAL_AESTHETICS)}
                      {renderStyleGroup('Vitrine & Movimento (4)', COMMERCIAL_AESTHETICS)}
                      {renderStyleGroup('Sabor & Mesa (4)', MESA_AESTHETICS)}
                    </div>
                  )}

                  {menuTab === 'medida' && (
                    <div className="space-y-3">
                      {/* Format / Medida */}
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1.5">
                          Tamanho / Medida
                        </p>
                        <div className="grid grid-cols-5 gap-1">
                          {FORMAT_ORDER.map((id) => {
                            const f = PRINT_FORMATS[id];
                            const active = formatId === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => updateCurrentSlide({ formatId: id })}
                                className={`min-h-[34px] px-1 rounded-lg border text-[11px] font-bold transition-colors truncate ${
                                  active
                                    ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                    : 'bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/10'
                                }`}
                              >
                                {f.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-[#6B4D3E] mt-1">
                          {activeFormat.label} ({activeFormat.dimensionsMm}) · {activeFormat.useCase}
                        </p>
                      </div>

                      {/* Palette */}
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1.5">
                          Paleta Oficial Farofa
                        </p>
                        <div className="grid grid-cols-4 gap-1">
                          {PALETTE_ORDER.map((id) => {
                            const p = PALETTES[id];
                            const active = paletteId === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => updateCurrentSlide({ paletteId: id })}
                                className={`min-h-[34px] px-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 ${
                                  active
                                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                                    : 'bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/10'
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-full border border-[#2D1C15]/25 shrink-0"
                                  style={{ backgroundColor: p.swatchHex }}
                                />
                                <span className="truncate">{p.shortName}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Clima / Estação */}
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1.5">
                          Clima / Estação do Ano
                        </p>
                        <div className="grid grid-cols-4 gap-1">
                          {SEASON_ORDER.map((id) => {
                            const s = SEASONS[id];
                            const active = seasonId === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => updateCurrentSlide({ seasonId: id })}
                                className={`min-h-[34px] px-1.5 rounded-lg border text-[11px] font-semibold transition-colors truncate ${
                                  active
                                    ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                    : 'bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/10'
                                }`}
                              >
                                {s.shortName}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={applyFormatAndPaletteToAll}
                        className="w-full min-h-[34px] px-3 rounded-lg border border-[#3E482A]/30 bg-[#EEF3EB] hover:bg-[#E1EBDB] text-[#3E482A] text-[11px] font-bold transition-colors"
                      >
                        Aplicar medida, cor e estação nos 12 estilos
                      </button>
                    </div>
                  )}

                  {menuTab === 'texto' && (
                    <div className="space-y-3">
                      {/* Font Family Picker */}
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1.5">
                          Tipografia / Fonte
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {FONT_CHOICE_ORDER.map((id) => {
                            const fc = FONT_CHOICES[id];
                            const active = fontChoice === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => updateCurrentSlide({ fontChoice: id })}
                                className={`min-h-[38px] px-2.5 py-1 rounded-lg border text-left transition-colors ${
                                  id === 'padrao' ? 'col-span-2' : ''
                                } ${
                                  active
                                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                                    : 'bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/10'
                                }`}
                              >
                                <p className="text-[11px] font-bold leading-tight truncate">{fc.label}</p>
                                <p
                                  className={`text-[9.5px] leading-tight truncate ${
                                    active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                                  }`}
                                >
                                  {fc.hint}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Custom Phrase / Chamada */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor="seasonal-custom-phrase"
                            className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]"
                          >
                            Frase / Chamada na Arte
                          </label>
                          {customPhrase && (
                            <button
                              type="button"
                              onClick={() => updateCurrentSlide({ customPhrase: '' })}
                              className="text-[10px] font-semibold text-[#3E482A] inline-flex items-center gap-1 hover:underline"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Padrão</span>
                            </button>
                          )}
                        </div>
                        <input
                          id="seasonal-custom-phrase"
                          type="text"
                          value={customPhrase}
                          onChange={(e) => updateCurrentSlide({ customPhrase: e.target.value })}
                          maxLength={76}
                          placeholder={activeSeason.tagline}
                          className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#2D1C15]/16 bg-[#FAF7F2] text-xs text-[#2D1C15] focus:outline-none focus:ring-2 focus:ring-[#3E482A]/35"
                        />
                        <div className="mt-1.5 space-y-1">
                          {PRESET_PHRASES.map((phrase) => (
                            <button
                              key={phrase}
                              type="button"
                              onClick={() => updateCurrentSlide({ customPhrase: phrase })}
                              className="w-full text-left px-2 py-1 rounded-md text-[10.5px] text-[#5A3C2B] hover:bg-[#FAF7F2] border border-transparent hover:border-[#2D1C15]/10 truncate transition-colors"
                            >
                              {phrase}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Price Toggle */}
                      <div className="pt-2 border-t border-[#2D1C15]/10 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#2D1C15]">Exibir preços na arte</span>
                        <button
                          type="button"
                          onClick={() => updateCurrentSlide({ showPrices: !showPrices })}
                          className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                            showPrices
                              ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A]'
                              : 'bg-[#FAF7F2] border-[#2D1C15]/14 text-[#6B4D3E]'
                          }`}
                        >
                          {showPrices ? 'Sim · Visíveis' : 'Não · Ver no App'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Artwork Display Stage with Edge-Pinned Prev / Next Tap Buttons right on the Cardápio */}
        <div className="relative px-1 sm:px-2">
          <button
            type="button"
            onClick={() => stepAesthetic(-1)}
            aria-label="Estilo anterior no carrossel"
            title="Estilo anterior"
            className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#2D1C15]/18 bg-[#FFFFFF]/92 hover:bg-[#FFFFFF] text-[#2D1C15] shadow-md flex items-center justify-center transition-transform active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 text-[#3E482A]" />
          </button>

          <button
            type="button"
            onClick={() => stepAesthetic(1)}
            aria-label="Próximo estilo no carrossel"
            title="Próximo estilo"
            className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#2D1C15]/18 bg-[#FFFFFF]/92 hover:bg-[#FFFFFF] text-[#2D1C15] shadow-md flex items-center justify-center transition-transform active:scale-95"
          >
            <ChevronRight className="w-5 h-5 text-[#3E482A]" />
          </button>

          <div
            className={`grid gap-3 ${
              viewMode === 'both' ? 'grid-cols-1 md:grid-cols-2 px-0 sm:px-10' : 'grid-cols-1 max-w-md mx-auto'
            }`}
          >
            {(viewMode === 'both' || viewMode === 'front') && (
              <div className="flex flex-col items-center gap-1">
                <div className="w-full flex items-center justify-between px-1 text-[11px] text-[#6B4D3E]">
                  <span className="font-semibold text-[#2D1C15]">Frente · Cardápio</span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoomSide('front');
                      setZoomScale(1);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3E482A] hover:underline"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Ampliar</span>
                  </button>
                </div>
                <div className="w-full flex items-center justify-center min-h-[260px] sm:min-h-[380px]">
                  {frontPreviewUrl ? (
                    <img
                      src={frontPreviewUrl}
                      alt={`Frente ${activeAesthetic.name} ${activeSeason.name}`}
                      onClick={() => {
                        setZoomSide('front');
                        setZoomScale(1);
                      }}
                      className={`max-h-[56dvh] md:max-h-[470px] w-auto object-contain rounded-lg shadow-[0_12px_30px_rgba(45,28,21,0.18)] cursor-zoom-in transition-opacity duration-150 ${
                        rendering ? 'opacity-65' : 'opacity-100'
                      }`}
                    />
                  ) : (
                    <span className="text-xs text-[#6B4D3E]">Gerando frente...</span>
                  )}
                </div>
              </div>
            )}

            {(viewMode === 'both' || viewMode === 'back') && (
              <div className="flex flex-col items-center gap-1">
                <div className="w-full flex items-center justify-between px-1 text-[11px] text-[#6B4D3E]">
                  <span className="font-semibold text-[#2D1C15]">Verso · QR Code PIX</span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoomSide('back');
                      setZoomScale(1);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3E482A] hover:underline"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Ampliar</span>
                  </button>
                </div>
                <div className="w-full flex items-center justify-center min-h-[260px] sm:min-h-[380px]">
                  {backPreviewUrl ? (
                    <img
                      src={backPreviewUrl}
                      alt={`Verso PIX ${activeAesthetic.name} ${activeSeason.name}`}
                      onClick={() => {
                        setZoomSide('back');
                        setZoomScale(1);
                      }}
                      className={`max-h-[56dvh] md:max-h-[470px] w-auto object-contain rounded-lg shadow-[0_12px_30px_rgba(45,28,21,0.18)] cursor-zoom-in transition-opacity duration-150 ${
                        rendering ? 'opacity-65' : 'opacity-100'
                      }`}
                    />
                  ) : (
                    <span className="text-xs text-[#6B4D3E]">Gerando verso PIX...</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compact Symmetrical 12-Slide Carousel Strip directly beneath the artwork */}
        <div className="pt-2 border-t border-[#2D1C15]/10 grid grid-cols-6 sm:grid-cols-12 gap-1">
          {ALL_AESTHETICS.map((id, idx) => {
            const spec = AESTHETICS[id];
            const active = aestheticId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAestheticId(id)}
                title={`${String(idx + 1).padStart(2, '0')} · ${spec.name}`}
                className={`min-h-[30px] px-1 rounded-lg text-[11px] font-price tabular-nums font-bold transition-colors border ${
                  active
                    ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                    : 'bg-[#FFFFFF]/80 hover:bg-[#FFFFFF] text-[#5A3C2B] border-[#2D1C15]/10'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Symmetrical Export / Download Bar right below the Carousel */}
      <div
        className={`grid gap-2 ${
          formatId === 'filipeta' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-3'
        }`}
      >
        <button
          type="button"
          onClick={() => handleDownloadSide('front')}
          disabled={busyAction !== null}
          className="min-h-[40px] px-3 rounded-xl bg-[#2D1C15] hover:bg-[#3F281E] disabled:opacity-60 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{busyAction === 'download-front' ? 'Exportando...' : 'Baixar Frente'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleDownloadSide('back')}
          disabled={busyAction !== null}
          className="min-h-[40px] px-3 rounded-xl bg-[#3E482A] hover:bg-[#313A21] disabled:opacity-60 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{busyAction === 'download-back' ? 'Exportando...' : 'Baixar Verso PIX'}</span>
        </button>

        {formatId === 'filipeta' ? (
          <>
            <button
              type="button"
              onClick={() => handleDownloadFilipetaA4Sheet('front')}
              disabled={busyAction !== null}
              className="min-h-[40px] px-3 rounded-xl border border-[#2D1C15]/16 bg-[#FAF7F2] hover:bg-[#EFE7DC] disabled:opacity-60 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-[#3E482A]" />
              <span>{busyAction === 'sheet-front' ? 'Montando...' : 'A4 · 2× Frente'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadFilipetaA4Sheet('back')}
              disabled={busyAction !== null}
              className="min-h-[40px] px-3 rounded-xl border border-[#2D1C15]/16 bg-[#FAF7F2] hover:bg-[#EFE7DC] disabled:opacity-60 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-[#3E482A]" />
              <span>{busyAction === 'sheet-back' ? 'Montando...' : 'A4 · 2× Verso'}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handlePrintDuplexPdf}
            disabled={busyAction !== null}
            className="min-h-[40px] px-3 rounded-xl border border-[#2D1C15]/16 bg-[#FAF7F2] hover:bg-[#EFE7DC] disabled:opacity-60 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 shrink-0 text-[#3E482A]" />
            <span>{busyAction === 'print-duplex' ? 'Preparando...' : `Imprimir ${activeFormat.shortLabel}`}</span>
          </button>
        )}
      </div>

      {/* Collapsible Bag & Print Guide */}
      <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FAF7F2]">
        <button
          type="button"
          onClick={() => setShowBagTips((v) => !v)}
          className="w-full min-h-[36px] px-3 py-1.5 flex items-center justify-between gap-2 text-left"
        >
          <span className="text-[11.5px] font-semibold text-[#2D1C15]">
            Dica prática de uso na bag dos entregadores e na gráfica
          </span>
          {showBagTips ? (
            <ChevronUp className="w-4 h-4 text-[#6B4D3E] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6B4D3E] shrink-0" />
          )}
        </button>
        {showBagTips && (
          <div className="px-3 pb-2.5 pt-1 border-t border-[#2D1C15]/8 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#5A3C2B]">
            <div className="rounded-lg bg-[#FFFFFF] p-2 border border-[#2D1C15]/8">
              <p className="font-bold text-[#2D1C15] mb-0.5">Filipeta Bag (10×20 cm)</p>
              <p>
                Couchê 150g ou 170g. O entregador leva no bolso da bag para deixar em lojas, portarias e novas entregas.
              </p>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] p-2 border border-[#2D1C15]/8">
              <p className="font-bold text-[#2D1C15] mb-0.5">Escudo Bag A5 (Plastificado)</p>
              <p>
                Plastificado frente e verso no bolso da bag: basta virar o verso para o cliente pagar no PIX sem abrir celular.
              </p>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] p-2 border border-[#2D1C15]/8">
              <p className="font-bold text-[#2D1C15] mb-0.5">A4, A3 &amp; A2 (Loja e Rua)</p>
              <p>
                A4 para balcão e mesas; A3 para vidros e parceiros; A2 para fachada e cavalete de calçada.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Zoom Modal (Mobile-Safe Pinned Close + Direct Style Arrows) */}
      {zoomSide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Visualização ampliada do cardápio"
            className="fixed inset-0 z-[150] bg-[#1A100B]/95 flex flex-col"
            onClick={(e) => {
              if (e.target === e.currentTarget) setZoomSide(null);
            }}
          >
            <div
              className="shrink-0 bg-[#FFFFFF] border-b border-[#2D1C15]/16 px-3 sm:px-4 py-2 space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Row 1: Title + ALWAYS-VISIBLE Pinned Close Button */}
              <div className="flex items-center justify-between gap-2 w-full">
                <p className="text-xs sm:text-sm font-bold text-[#2D1C15] truncate flex-1">
                  {String(activeIndex + 1).padStart(2, '0')}/{ALL_AESTHETICS.length} · {activeAesthetic.name} ({zoomSide === 'front' ? 'Frente' : 'Verso PIX'})
                </p>
                <button
                  type="button"
                  onClick={() => setZoomSide(null)}
                  aria-label="Fechar visualização"
                  className="min-h-[36px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span>Fechar</span>
                </button>
              </div>

              {/* Row 2: Style Prev/Next + Frente/Verso Toggle + Zoom */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 w-full">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => stepAesthetic(-1)}
                    aria-label="Estilo anterior"
                    className="min-h-[32px] min-w-[32px] rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#3E482A]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepAesthetic(1)}
                    aria-label="Próximo estilo"
                    className="min-h-[32px] min-w-[32px] rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center"
                  >
                    <ChevronRight className="w-4 h-4 text-[#3E482A]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomSide((s) => (s === 'front' ? 'back' : 'front'))}
                    className="min-h-[32px] px-2.5 rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-semibold"
                  >
                    {zoomSide === 'front' ? 'Ver Verso PIX' : 'Ver Frente'}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoomScale((s) => Math.max(0.75, Number((s - 0.25).toFixed(2))))}
                    aria-label="Reduzir zoom"
                    className="min-h-[32px] px-2 rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] inline-flex items-center"
                  >
                    <ZoomOut className="w-3.5 h-3.5 text-[#3E482A]" />
                  </button>
                  <span className="text-xs font-price tabular-nums font-bold text-[#2D1C15] px-1">
                    {Math.round(zoomScale * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomScale((s) => Math.min(2.25, Number((s + 0.25).toFixed(2))))}
                    aria-label="Ampliar zoom"
                    className="min-h-[32px] px-2 rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] inline-flex items-center"
                  >
                    <ZoomIn className="w-3.5 h-3.5 text-[#3E482A]" />
                  </button>
                </div>
              </div>
            </div>

            <div
              className="flex-1 overflow-auto overscroll-contain touch-pan-x touch-pan-y p-3 sm:p-6 flex items-center justify-center"
              onClick={(e) => {
                if (e.target === e.currentTarget) setZoomSide(null);
              }}
            >
              <img
                src={zoomSide === 'front' ? frontPreviewUrl : backPreviewUrl}
                alt="Visualização ampliada do cardápio"
                style={{ transform: `scale(${zoomScale})`, transformOrigin: 'center center' }}
                className="max-h-[78dvh] w-auto object-contain rounded-xl shadow-2xl transition-transform select-none"
              />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

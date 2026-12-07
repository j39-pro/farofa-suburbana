import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Printer,
  RotateCcw,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { StoreSettings } from '../../types/order';
import {
  BRAND_SEAL_LOGO_URL,
  DISH_OPTIONS,
  formatBRL,
  resolveBrandLogoUrl,
} from '../../data/catalog';
import { buildShareableStoreUrl } from '../../utils/appRoutes';
import {
  drawFarofaTwoBandWordmark,
  preloadFarofaShirtFont,
  splitFarofaBrandLines,
} from '../../utils/farofaBandLockup';
import flyerLajeContrafileImg from '../../assets/images/h03_bovino_contrafile_hero_1796238775532.jpg';
import flyerMacroParmegianaImg from '../../assets/images/h03_bovino_parmegiana_macro_1796238777867.jpg';
import flyerComunidadeMesaImg from '../../assets/images/h03_frango_grelhado_mesa_1796238786833.jpg';
import flyerPeixeCrocanteImg from '../../assets/images/h03_peixe_dore_topo_1796238780452.jpg';
import flyerEntregaMaosImg from '../../assets/images/h03_peixe_angulo_lateral_1796238781341.jpg';
import flyerFrangoChapaImg from '../../assets/images/h03_frango_parmegiana_angulo_1796238786266.jpg';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface A2PremiumFlyerStudioProps {
  storeSettings: StoreSettings;
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

type FlyerThemeId =
  | 'sol'
  | 'brisa'
  | 'mesa'
  | 'laje'
  | 'cria'
  | 'roda'
  | 'linho'
  | 'espresso';
type ExportQualityId = 'standard' | 'ultra';
type RenderQualityId = ExportQualityId | 'preview';
type ViewerZoomId = 'fit' | '100' | '150' | '200';
type DisplayFontId = 'bricolage' | 'syne' | 'fraunces' | 'anton';
type ArtArchitectureId =
  | 'editorial-sol'
  | 'asimetria-selo'
  | 'revista-arco'
  | 'cartaz-laje'
  | 'mural-periferico'
  | 'vitrine-app';

type PhotoShape = 'rect' | 'ellipse' | 'circle' | 'pill' | 'stamp';

interface FramedPhotoSpec {
  cx: number;
  cy: number;
  w: number;
  h: number;
  deg: number;
  shape?: PhotoShape;
  zoom?: number;
  focusX?: number;
  focusY?: number;
}

interface DisplayFontSpec {
  id: DisplayFontId;
  label: string;
  loadSpec: string;
  headlineFont: (sizePx: number) => string;
  brandFont: (sizePx: number) => string;
  headlineScale: number;
  lineHeightRatio: number;
  uppercaseHeadline?: boolean;
}

const DISPLAY_FONTS: Record<DisplayFontId, DisplayFontSpec> = {
  bricolage: {
    id: 'bricolage',
    label: 'Bricolage Bold',
    loadSpec: '800 96px "Bricolage Grotesque"',
    headlineFont: (px) => `800 ${px}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`,
    brandFont: (px) => `800 ${px}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`,
    headlineScale: 110,
    lineHeightRatio: 1.06,
  },
  syne: {
    id: 'syne',
    label: 'Syne Urbano',
    loadSpec: '800 96px "Syne"',
    headlineFont: (px) => `800 ${px}px "Syne", "Bricolage Grotesque", sans-serif`,
    brandFont: (px) => `800 ${px}px "Syne", "Bricolage Grotesque", sans-serif`,
    headlineScale: 98,
    lineHeightRatio: 1.07,
  },
  fraunces: {
    id: 'fraunces',
    label: 'Fraunces Display',
    loadSpec: '800 96px "Fraunces"',
    headlineFont: (px) => `800 ${px}px "Fraunces", Georgia, serif`,
    brandFont: (px) => `800 ${px}px "Fraunces", Georgia, serif`,
    headlineScale: 106,
    lineHeightRatio: 1.07,
  },
  anton: {
    id: 'anton',
    label: 'Anton Cartaz',
    loadSpec: '400 96px "Anton"',
    headlineFont: (px) => `400 ${px}px "Anton", "Oswald", sans-serif`,
    brandFont: (px) => `400 ${px}px "Anton", "Oswald", sans-serif`,
    headlineScale: 126,
    lineHeightRatio: 1.02,
    uppercaseHeadline: true,
  },
};

const ART_ARCHITECTURE_OPTIONS: { id: ArtArchitectureId; label: string }[] = [
  { id: 'editorial-sol', label: 'Solto Clássico' },
  { id: 'asimetria-selo', label: 'Split & Oval' },
  { id: 'revista-arco', label: 'Arco & Selo' },
  { id: 'cartaz-laje', label: 'Lambe-Lambe' },
  { id: 'mural-periferico', label: 'Mural Retrato' },
  { id: 'vitrine-app', label: 'Celular + App' },
];

interface FlyerVersionPreset {
  id: string;
  versionNumber: string;
  label: string;
  groupTag: 'acolhedor' | 'energia';
  vibeTag: string;
  architecture: ArtArchitectureId;
  theme: FlyerThemeId;
  font: DisplayFontId;
  dishIds: [string, string, string, string];
  swatchClasses: [string, string, string];
  kicker: string;
  headline: string;
  highlightToken?: string;
  stampLine1: string;
  stampLine2: string;
  subheadline: string;
  editorialFooter: string;
}

interface PremiumCopyPreset {
  id: string;
  label: string;
  kicker: string;
  headline: string;
  highlightToken?: string;
  subheadline: string;
  editorialFooter: string;
}

interface DishCatalogEntry {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  image: string;
  isEditorialAngle?: boolean;
}

const EDITORIAL_ANGLE_DISHES: DishCatalogEntry[] = [
  {
    id: 'editorial-laje-contrafile',
    title: 'Bife à Cavalo',
    subtitle: 'Ângulo 30° hero · contrafilé grelhado, ovo, farofa e fritas',
    price: 27.99,
    image: flyerLajeContrafileImg,
    isEditorialAngle: true,
  },
  {
    id: 'editorial-macro-parmegiana',
    title: 'Bife à Parmegiana',
    subtitle: 'Ângulo 45° diagonal · queijo gratinado, molho artesanal e fritas',
    price: 27.99,
    image: flyerMacroParmegianaImg,
    isEditorialAngle: true,
  },
  {
    id: 'editorial-comunidade-mesa',
    title: 'Frango Grelhado na Mesa',
    subtitle: 'Ângulo 35° mesa de almoço · filé grelhado, farofa e feijão fresquinho',
    price: 19.99,
    image: flyerComunidadeMesaImg,
    isEditorialAngle: true,
  },
  {
    id: 'editorial-peixe-crocante',
    title: 'Peixe à Doré · Topo',
    subtitle: 'Tomada de cima · filé crocante com limão e salada fresca',
    price: 22.99,
    image: flyerPeixeCrocanteImg,
    isEditorialAngle: true,
  },
  {
    id: 'editorial-entrega-maos',
    title: 'Peixe à Doré na Entrega',
    subtitle: 'Ângulo 3/4 lateral · marmita quentinha servida na hora',
    price: 22.99,
    image: flyerEntregaMaosImg,
    isEditorialAngle: true,
  },
  {
    id: 'editorial-frango-chapa',
    title: 'Frango à Parmegiana',
    subtitle: 'Ângulo 60° editorial · empanado crocante, molho e queijo derretido',
    price: 23.99,
    image: flyerFrangoChapaImg,
    isEditorialAngle: true,
  },
];

const DISH_EDITORIAL_SUBTITLES: Record<string, string> = {
  'frango-a-parmegiana': 'Filé empanado, molho artesanal de tomate e queijo gratinado',
  'contra-file-grelhado': 'Corte bovino grelhado no ponto, arroz, feijão e guarnição',
  'bife-a-cavalo': 'Contrafilé grelhado finalizado com ovo no ponto e acompanhamentos',
  'file-peixe-dore': 'Filé de peixe dourado à doré, leve e crocante por fora',
  'bife-a-parmegiana': 'Contrafilé empanado com molho encorpado e queijo derretido',
  'bife-a-milanesa': 'Contrafilé empanado sequinho com acompanhamentos frescos',
  'frango-a-milanesa': 'Filé de frango empanado dourado e acompanhamentos do dia',
  'franguinho-grelhado': 'Filé de frango grelhado suculento com tempero equilibrado',
};

function toEditorialTitleCase(raw: string): string {
  const lowerWords = new Set(['de', 'da', 'do', 'das', 'dos', 'à', 'a', 'e', 'em', 'com']);
  return raw
    .toLowerCase()
    .split(/\s+/)
    .map((word, idx) => {
      if (idx > 0 && lowerWords.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ')
    .replace('Contra Filé', 'Contra-Filé');
}

const CATALOG_DISHES: DishCatalogEntry[] = DISH_OPTIONS.filter(
  (dish) => !dish.isSpecial && Boolean(dish.image)
).map((dish) => ({
  id: dish.id,
  title: toEditorialTitleCase(dish.name),
  subtitle: DISH_EDITORIAL_SUBTITLES[dish.id] || dish.description,
  price: dish.price,
  image: dish.image,
}));

const AVAILABLE_DISHES: DishCatalogEntry[] = [...EDITORIAL_ANGLE_DISHES, ...CATALOG_DISHES];

const ALL_FLYER_VERSIONS: FlyerVersionPreset[] = [
  {
    id: 'sol-de-meio-dia',
    versionNumber: 'Versão 1',
    label: 'Sol de Meio-Dia',
    groupTag: 'acolhedor',
    vibeTag: '4 pratos servidos em close · Editorial solar',
    architecture: 'editorial-sol',
    theme: 'sol',
    font: 'bricolage',
    dishIds: [
      'frango-a-parmegiana',
      'contra-file-grelhado',
      'bife-a-cavalo',
      'file-peixe-dore',
    ],
    swatchClasses: ['bg-[#FBF4E6]', 'bg-[#B5532A]', 'bg-[#2A1811]'],
    kicker: 'NO PONTO CERTO · SUBÚRBIO CARIOCA',
    headline: 'O almoço bem feito muda o rumo da sua tarde.',
    stampLine1: 'FEITO NA HORA',
    stampLine2: 'SEG A SÁB',
    subheadline:
      'Quatro pratos de peso, tempero fresco e entrega ágil — do jeito que o seu intervalo merece.',
    editorialFooter:
      'Pediu no app, chegou fumegando. Simples, caprichado e no seu tempo.',
  },
  {
    id: 'brisa-do-suburbio',
    versionNumber: 'Versão 2',
    label: 'Brisa do Subúrbio',
    groupTag: 'acolhedor',
    vibeTag: 'Split assimétrico + macro vertical + recorte oval & selo',
    architecture: 'asimetria-selo',
    theme: 'brisa',
    font: 'syne',
    dishIds: [
      'editorial-macro-parmegiana',
      'editorial-peixe-crocante',
      'editorial-frango-chapa',
      'bife-a-milanesa',
    ],
    swatchClasses: ['bg-[#2D361F]', 'bg-[#E8B038]', 'bg-[#FAF4E6]'],
    kicker: 'COZINHA ABERTA · JACAREZINHO · RJ',
    headline: 'Aquele prato que resolve o seu dia inteiro.',
    stampLine1: 'SEM TAXA',
    stampLine2: 'DE APP',
    subheadline:
      'Parmegiana fumegante, peixe crocante e grelhados no ponto — direto do fogão pro seu prato.',
    editorialFooter:
      'Abre o app oficial, escolhe o seu e deixa o resto com a nossa cozinha.',
  },
  {
    id: 'mesa-de-casa',
    versionNumber: 'Versão 3',
    label: 'Mesa de Casa',
    groupTag: 'acolhedor',
    vibeTag: 'Capa revista + cena panorâmica na mesa + selo postal',
    architecture: 'revista-arco',
    theme: 'mesa',
    font: 'fraunces',
    dishIds: [
      'editorial-comunidade-mesa',
      'editorial-peixe-crocante',
      'editorial-frango-chapa',
      'bife-a-parmegiana',
    ],
    swatchClasses: ['bg-[#F3E7D3]', 'bg-[#A64724]', 'bg-[#2B331D]'],
    kicker: 'DA PANELA PRA MESA · SEGUNDA A SÁBADO',
    headline: 'Senta, respira e come bem. A gente cuida do fogão.',
    stampLine1: 'TEMPERO',
    stampLine2: 'DA CASA',
    subheadline:
      'Aroma que abre o apetite, porção honesta e quentinha até a última garfada.',
    editorialFooter:
      'Papo reto, cozinha caprichada e sabor que abraça — peça pelo app ou WhatsApp.',
  },
  {
    id: 'pulso-da-laje',
    versionNumber: 'Versão 4',
    label: 'Pulso da Laje',
    groupTag: 'energia',
    vibeTag: 'Cartaz lambe-lambe + foto na laje do Rio + ângulos radicais',
    architecture: 'cartaz-laje',
    theme: 'laje',
    font: 'anton',
    dishIds: [
      'editorial-laje-contrafile',
      'editorial-entrega-maos',
      'editorial-macro-parmegiana',
      'editorial-frango-chapa',
    ],
    swatchClasses: ['bg-[#F0B41E]', 'bg-[#3E482A]', 'bg-[#24140D]'],
    kicker: 'PULSO DO JACAREZINHO · COZINHA DE FAVELA',
    headline: 'Sabor que bota moral no seu corre.',
    highlightToken: 'BOTA MORAL',
    stampLine1: 'DIRETO DA',
    stampLine2: 'LAJE PRO APP',
    subheadline:
      'Panelão aceso, contra-filé na brasa e entrega ágil pra quem faz a comunidade girar todo dia.',
    editorialFooter:
      'Da nossa cozinha direto pro seu intervalo — abre o app oficial e chama no rango.',
  },
  {
    id: 'cria-e-raiz',
    versionNumber: 'Versão 5',
    label: 'Cria & Raiz',
    groupTag: 'energia',
    vibeTag: 'Mural vertical nas mãos + brilho solar + 3 faixas diagonais',
    architecture: 'mural-periferico',
    theme: 'cria',
    font: 'syne',
    dishIds: [
      'editorial-entrega-maos',
      'editorial-laje-contrafile',
      'editorial-comunidade-mesa',
      'editorial-peixe-crocante',
    ],
    swatchClasses: ['bg-[#9E3A1E]', 'bg-[#F4BE37]', 'bg-[#1E2614]'],
    kicker: 'GASTRONOMIA PERIFÉRICA · ORGULHO DO SUBÚRBIO',
    headline: 'Cozinha de cria: capricho na panela e orgulho no prato.',
    stampLine1: 'CRIA & RAIZ',
    stampLine2: 'RIO DE JANEIRO',
    subheadline:
      'Receita firme, atendimento humano e entrega feita por quem conhece cada esquina da nossa gente.',
    editorialFooter:
      'Aqui a favela serve no mais alto padrão — peça direto no app sem intermediários.',
  },
  {
    id: 'roda-de-mesa',
    versionNumber: 'Versão 6',
    label: 'Vitrine do App',
    groupTag: 'energia',
    vibeTag: 'Celular flutuante com app + círculo solar + 4 ângulos vivos',
    architecture: 'vitrine-app',
    theme: 'roda',
    font: 'bricolage',
    dishIds: [
      'editorial-comunidade-mesa',
      'editorial-macro-parmegiana',
      'editorial-laje-contrafile',
      'editorial-peixe-crocante',
    ],
    swatchClasses: ['bg-[#FCF4E3]', 'bg-[#F0B41E]', 'bg-[#3E482A]'],
    kicker: 'COMANDA DIGITAL · APP OFICIAL NO CELULAR',
    headline: 'Pediu na palma da mão, chegou quentinha.',
    highlightToken: 'PALMA DA MÃO',
    stampLine1: '4 PASSOS',
    stampLine2: 'SEM FILA',
    subheadline:
      'Monte seu prato em segundos no navegador, acompanhe o preparo e receba fumegando no bairro.',
    editorialFooter:
      'Sem baixar nada e sem taxa escondida — aponte a câmera pro QR Code e faça seu pedido.',
  },
];

const PREMIUM_COPY_PRESETS: PremiumCopyPreset[] = ALL_FLYER_VERSIONS.map((v) => ({
  id: v.id,
  label: `${v.versionNumber} · ${v.label}`,
  kicker: v.kicker,
  headline: v.headline,
  highlightToken: v.highlightToken,
  subheadline: v.subheadline,
  editorialFooter: v.editorialFooter,
}));

interface ThemePalette {
  label: string;
  bg: string;
  frameBorder: string;
  topBar: string;
  accent: string;
  ink: string;
  muted: string;
  hairline: string;
  cardBg: string;
  cardInk: string;
  cardMuted: string;
  cardBorder: string;
  badgeBg: string;
  badgeInk: string;
  footerBg: string;
  footerInk: string;
  footerMuted: string;
  footerAccent: string;
  footerRule: string;
  sealBackdrop: boolean;
}

const THEME_PALETTES: Record<FlyerThemeId, ThemePalette> = {
  sol: {
    label: 'Sol Quente',
    bg: '#FBF4E6',
    frameBorder: 'rgba(181, 83, 42, 0.22)',
    topBar: '#B5532A',
    accent: '#D4952A',
    ink: '#2A1811',
    muted: '#5F4234',
    hairline: 'rgba(42, 24, 17, 0.14)',
    cardBg: '#FFFDF8',
    cardInk: '#2A1811',
    cardMuted: '#5F4234',
    cardBorder: 'rgba(42, 24, 17, 0.12)',
    badgeBg: '#3E482A',
    badgeInk: '#FAF4E6',
    footerBg: '#2A1811',
    footerInk: '#FBF4E6',
    footerMuted: '#DCCCB9',
    footerAccent: '#EEB64A',
    footerRule: 'rgba(251, 244, 230, 0.15)',
    sealBackdrop: false,
  },
  brisa: {
    label: 'Oliva Urbano',
    bg: '#2D361F',
    frameBorder: 'rgba(232, 176, 56, 0.30)',
    topBar: '#E8B038',
    accent: '#E8B038',
    ink: '#FAF4E6',
    muted: '#D8D5C5',
    hairline: 'rgba(250, 244, 230, 0.18)',
    cardBg: '#FAF4E6',
    cardInk: '#2A1811',
    cardMuted: '#5C4335',
    cardBorder: 'rgba(250, 244, 230, 0.26)',
    badgeBg: '#E8B038',
    badgeInk: '#24140D',
    footerBg: '#FAF4E6',
    footerInk: '#2A1811',
    footerMuted: '#5A4032',
    footerAccent: '#B5532A',
    footerRule: 'rgba(42, 24, 17, 0.14)',
    sealBackdrop: true,
  },
  mesa: {
    label: 'Areia & Barro',
    bg: '#F3E7D3',
    frameBorder: 'rgba(62, 72, 42, 0.24)',
    topBar: '#3E482A',
    accent: '#A64724',
    ink: '#2A1710',
    muted: '#5B3E30',
    hairline: 'rgba(42, 23, 16, 0.15)',
    cardBg: '#FFFDF9',
    cardInk: '#2A1710',
    cardMuted: '#5B3E30',
    cardBorder: 'rgba(42, 23, 16, 0.13)',
    badgeBg: '#A64724',
    badgeInk: '#FAF4E6',
    footerBg: '#2B331D',
    footerInk: '#FAF4E6',
    footerMuted: '#D4D3C2',
    footerAccent: '#ECC05B',
    footerRule: 'rgba(250, 244, 230, 0.16)',
    sealBackdrop: false,
  },
  laje: {
    label: 'Mostarda Laje',
    bg: '#F0B41E',
    frameBorder: 'rgba(36, 20, 13, 0.22)',
    topBar: '#24140D',
    accent: '#3E482A',
    ink: '#24140D',
    muted: '#4A2B1B',
    hairline: 'rgba(36, 20, 13, 0.20)',
    cardBg: '#FFFDF7',
    cardInk: '#24140D',
    cardMuted: '#4A2B1B',
    cardBorder: 'rgba(36, 20, 13, 0.16)',
    badgeBg: '#24140D',
    badgeInk: '#F0B41E',
    footerBg: '#24140D',
    footerInk: '#FAF6EA',
    footerMuted: '#DECBB4',
    footerAccent: '#F0B41E',
    footerRule: 'rgba(250, 246, 234, 0.18)',
    sealBackdrop: true,
  },
  cria: {
    label: 'Tijolo & Sol',
    bg: '#9E3A1E',
    frameBorder: 'rgba(244, 190, 55, 0.32)',
    topBar: '#1E2614',
    accent: '#F4BE37',
    ink: '#FDF7EA',
    muted: '#F3DFC8',
    hairline: 'rgba(253, 247, 234, 0.22)',
    cardBg: '#FDF7EA',
    cardInk: '#24140D',
    cardMuted: '#5B3E30',
    cardBorder: 'rgba(253, 247, 234, 0.28)',
    badgeBg: '#F4BE37',
    badgeInk: '#24140D',
    footerBg: '#1E2614',
    footerInk: '#FDF7EA',
    footerMuted: '#D6D8C5',
    footerAccent: '#F4BE37',
    footerRule: 'rgba(253, 247, 234, 0.16)',
    sealBackdrop: true,
  },
  roda: {
    label: 'Creme & Energia',
    bg: '#FCF4E3',
    frameBorder: 'rgba(181, 83, 42, 0.24)',
    topBar: '#3E482A',
    accent: '#B5532A',
    ink: '#2A1710',
    muted: '#5A3E30',
    hairline: 'rgba(42, 23, 16, 0.15)',
    cardBg: '#FFFFFF',
    cardInk: '#2A1710',
    cardMuted: '#5A3E30',
    cardBorder: 'rgba(42, 23, 16, 0.14)',
    badgeBg: '#24140D',
    badgeInk: '#F0B41E',
    footerBg: '#2A1710',
    footerInk: '#FCF4E3',
    footerMuted: '#DFCDBA',
    footerAccent: '#F0B41E',
    footerRule: 'rgba(252, 244, 227, 0.16)',
    sealBackdrop: false,
  },
  linho: {
    label: 'Linho Clássico',
    bg: '#FAF6EA',
    frameBorder: 'rgba(45, 28, 21, 0.12)',
    topBar: '#3E482A',
    accent: '#C4922E',
    ink: '#2D1C15',
    muted: '#5C4335',
    hairline: 'rgba(45, 28, 21, 0.14)',
    cardBg: '#FFFFFF',
    cardInk: '#2D1C15',
    cardMuted: '#5C4335',
    cardBorder: 'rgba(45, 28, 21, 0.12)',
    badgeBg: '#3E482A',
    badgeInk: '#FAF6EA',
    footerBg: '#2D1C15',
    footerInk: '#FAF6EA',
    footerMuted: '#D6C7B6',
    footerAccent: '#E2B44B',
    footerRule: 'rgba(250, 246, 234, 0.16)',
    sealBackdrop: false,
  },
  espresso: {
    label: 'Espresso Escuro',
    bg: '#22140E',
    frameBorder: 'rgba(212, 165, 55, 0.24)',
    topBar: '#3E482A',
    accent: '#D4A537',
    ink: '#FAF6EA',
    muted: '#D7C9B8',
    hairline: 'rgba(250, 246, 234, 0.16)',
    cardBg: '#2C1B14',
    cardInk: '#FAF6EA',
    cardMuted: '#D7C9B8',
    cardBorder: 'rgba(250, 246, 234, 0.14)',
    badgeBg: '#D4A537',
    badgeInk: '#22140E',
    footerBg: '#FAF6EA',
    footerInk: '#2D1C15',
    footerMuted: '#5C4335',
    footerAccent: '#3E482A',
    footerRule: 'rgba(45, 28, 21, 0.14)',
    sealBackdrop: true,
  },
};

function formatDisplayAppUrl(rawUrl: string): string {
  return rawUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawImageFramed(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  focusX = 0.5,
  focusY = 0.5
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const targetRatio = dw / dh;
  const sourceRatio = iw / ih;

  let baseW = iw;
  let baseH = ih;
  if (sourceRatio > targetRatio) {
    baseW = ih * targetRatio;
  } else {
    baseH = iw / targetRatio;
  }

  const sw = baseW / Math.max(1, zoom);
  const sh = baseH / Math.max(1, zoom);
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * focusX));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focusY));

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function tracePhotoShapePath(
  ctx: CanvasRenderingContext2D,
  shape: PhotoShape,
  w: number,
  h: number,
  s: number
) {
  ctx.beginPath();
  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (shape === 'ellipse') {
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === 'pill') {
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.42);
  } else if (shape === 'stamp') {
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 14 * s);
  } else {
    ctx.rect(-w / 2, -h / 2, w, h);
  }
}

function drawFramedPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  slot: FramedPhotoSpec,
  s: number,
  darkBg: boolean,
  fallbackColor: string,
  stampFrameBg?: string
) {
  const px = slot.cx * s;
  const py = slot.cy * s;
  const pw = slot.w * s;
  const ph = slot.h * s;
  const rad = (slot.deg * Math.PI) / 180;
  const shape: PhotoShape = slot.shape || 'rect';

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rad);

  if (shape === 'stamp') {
    // Authentic scalloped postage-stamp border behind photo
    const pad = 28 * s;
    const outerW = pw + pad * 2;
    const outerH = ph + pad * 2;
    ctx.save();
    ctx.shadowColor = darkBg ? 'rgba(6, 4, 2, 0.52)' : 'rgba(32, 18, 10, 0.28)';
    ctx.shadowBlur = 42 * s;
    ctx.shadowOffsetY = 18 * s;
    ctx.fillStyle = stampFrameBg || '#FAF6EA';
    ctx.fillRect(-outerW / 2, -outerH / 2, outerW, outerH);
    ctx.restore();

    // Cut subtle perforation dots along outer edges
    ctx.fillStyle = darkBg ? 'rgba(20, 12, 8, 0.26)' : 'rgba(42, 24, 17, 0.14)';
    const step = 30 * s;
    for (let x = -outerW / 2 + 18 * s; x <= outerW / 2 - 18 * s; x += step) {
      ctx.beginPath();
      ctx.arc(x, -outerH / 2, 6 * s, 0, Math.PI * 2);
      ctx.arc(x, outerH / 2, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = -outerH / 2 + 18 * s; y <= outerH / 2 - 18 * s; y += step) {
      ctx.beginPath();
      ctx.arc(-outerW / 2, y, 6 * s, 0, Math.PI * 2);
      ctx.arc(outerW / 2, y, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Realistic soft shadow directly onto poster background (zero heavy frame!)
    ctx.save();
    ctx.shadowColor = darkBg ? 'rgba(8, 5, 3, 0.56)' : 'rgba(32, 18, 10, 0.30)';
    ctx.shadowBlur = 46 * s;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 22 * s;
    ctx.fillStyle = darkBg ? '#18100B' : '#EAE0D0';
    tracePhotoShapePath(ctx, shape, pw, ph, s);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  tracePhotoShapePath(ctx, shape, pw, ph, s);
  ctx.clip();
  if (img) {
    drawImageFramed(
      ctx,
      img,
      -pw / 2,
      -ph / 2,
      pw,
      ph,
      slot.zoom ?? 1.0,
      slot.focusX ?? 0.5,
      slot.focusY ?? 0.5
    );
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  ctx.restore();

  ctx.restore();
}

function drawStarburstSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  points: number,
  bgColor: string,
  inkColor: string,
  line1: string,
  line2: string,
  deg: number,
  s: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);

  const innerR = outerR * 0.84;
  ctx.shadowColor = 'rgba(20, 12, 8, 0.28)';
  ctx.shadowBlur = 24 * s;
  ctx.shadowOffsetY = 10 * s;

  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = inkColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${26 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(line1.toUpperCase(), 0, -15 * s);
  ctx.font = `800 ${28 * s}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText(line2.toUpperCase(), 0, 18 * s);
  ctx.restore();
}

function drawChevronTrio(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i += 1) {
    const ox = x + i * (size * 1.15);
    ctx.beginPath();
    ctx.moveTo(ox, y - size * 0.6);
    ctx.lineTo(ox + size * 0.85, y);
    ctx.lineTo(ox, y + size * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAppPhoneMockup(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  phoneW: number,
  phoneH: number,
  deg: number,
  s: number,
  logoImg: HTMLImageElement | null,
  dishA: HTMLImageElement | null,
  dishB: HTMLImageElement | null,
  storeName: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);

  // Drop shadow behind smartphone
  ctx.save();
  ctx.shadowColor = 'rgba(20, 12, 8, 0.36)';
  ctx.shadowBlur = 54 * s;
  ctx.shadowOffsetY = 26 * s;
  ctx.fillStyle = '#191412';
  drawRoundedRectPath(ctx, -phoneW / 2, -phoneH / 2, phoneW, phoneH, 58 * s);
  ctx.fill();
  ctx.restore();

  // Metallic bezel outline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 4 * s;
  drawRoundedRectPath(ctx, -phoneW / 2, -phoneH / 2, phoneW, phoneH, 58 * s);
  ctx.stroke();

  // Inner screen viewport
  const inset = 18 * s;
  const sw = phoneW - inset * 2;
  const sh = phoneH - inset * 2;
  const sx = -sw / 2;
  const sy = -sh / 2;

  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, sw, sh, 44 * s);
  ctx.clip();

  // App screen background
  ctx.fillStyle = '#FAF6EA';
  ctx.fillRect(sx, sy, sw, sh);

  // Top app bar (warm mustard header)
  ctx.fillStyle = '#F0B41E';
  ctx.fillRect(sx, sy, sw, 148 * s);

  // Dynamic notch
  ctx.fillStyle = '#191412';
  drawRoundedRectPath(ctx, -64 * s, sy + 14 * s, 128 * s, 26 * s, 13 * s);
  ctx.fill();

  // Brand title inside phone
  ctx.fillStyle = '#24140D';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${26 * s}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText(storeName.toUpperCase(), 0, sy + 82 * s);
  ctx.font = `700 ${16 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = '#3E482A';
  ctx.fillText('CARDÁPIO OFICIAL · PEDIDO DIRETO', 0, sy + 116 * s);

  // Center brand seal card
  const sealCardY = sy + 172 * s;
  const sealCardSize = 180 * s;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRectPath(ctx, -sealCardSize / 2, sealCardY, sealCardSize, sealCardSize, 26 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 24, 17, 0.14)';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  if (logoImg) {
    ctx.drawImage(
      logoImg,
      -sealCardSize / 2 + 12 * s,
      sealCardY + 12 * s,
      sealCardSize - 24 * s,
      sealCardSize - 24 * s
    );
  }

  // Primary CTA inside phone
  const ctaY = sealCardY + sealCardSize + 24 * s;
  ctx.fillStyle = '#24140D';
  drawRoundedRectPath(ctx, sx + 28 * s, ctaY, sw - 56 * s, 66 * s, 33 * s);
  ctx.fill();
  ctx.fillStyle = '#F0B41E';
  ctx.font = `800 ${22 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('FAZER PEDIDO AGORA', 0, ctaY + 34 * s);

  // Two mini dish preview cards inside phone
  const cardsY = ctaY + 88 * s;
  const cardGap = 14 * s;
  const miniW = (sw - 56 * s - cardGap) / 2;
  const miniH = 196 * s;

  [
    { img: dishA, name: 'Parmegiana', price: 'R$ 23,99' },
    { img: dishB, name: 'Contra-Filé', price: 'R$ 24,99' },
  ].forEach((item, idx) => {
    const cxCard = sx + 28 * s + idx * (miniW + cardGap);
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, cxCard, cardsY, miniW, miniH, 16 * s);
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, cxCard, cardsY, miniW, 122 * s, 16 * s);
    ctx.clip();
    if (item.img) {
      drawImageFramed(ctx, item.img, cxCard, cardsY, miniW, 122 * s, 1.18, 0.5, 0.62);
    }
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#24140D';
    ctx.font = `700 ${17 * s}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(item.name, cxCard + 12 * s, cardsY + 144 * s);
    ctx.fillStyle = '#3E482A';
    ctx.font = `800 ${17 * s}px "JetBrains Mono", monospace`;
    ctx.fillText(item.price, cxCard + 12 * s, cardsY + 172 * s);
  });

  // Bottom app status ribbon
  ctx.fillStyle = '#3E482A';
  ctx.fillRect(sx, sy + sh - 54 * s, sw, 54 * s);
  ctx.fillStyle = '#FAF6EA';
  ctx.textAlign = 'center';
  ctx.font = `700 ${16 * s}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('DIRETO NO NAVEGADOR · SEM TAXA', 0, sy + sh - 26 * s);

  ctx.restore();
  ctx.restore();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        let tail = words.slice(i).join(' ');
        while (ctx.measureText(tail).width > maxWidth && tail.length > 4) {
          tail = `${tail.slice(0, -2).trim()}…`;
        }
        lines.push(tail);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

export const A2PremiumFlyerStudio: React.FC<A2PremiumFlyerStudioProps> = ({
  storeSettings,
  onFeedback,
}) => {
  const [architecture, setArchitecture] = useState<ArtArchitectureId>(
    ALL_FLYER_VERSIONS[0].architecture
  );
  const [theme, setTheme] = useState<FlyerThemeId>(ALL_FLYER_VERSIONS[0].theme);
  const [displayFont, setDisplayFont] = useState<DisplayFontId>(ALL_FLYER_VERSIONS[0].font);
  const [presetId, setPresetId] = useState<string>(ALL_FLYER_VERSIONS[0].id);
  const [kicker, setKicker] = useState<string>(ALL_FLYER_VERSIONS[0].kicker);
  const [headline, setHeadline] = useState<string>(ALL_FLYER_VERSIONS[0].headline);
  const [highlightToken, setHighlightToken] = useState<string>(
    ALL_FLYER_VERSIONS[0].highlightToken || ''
  );
  const [stampLine1, setStampLine1] = useState<string>(ALL_FLYER_VERSIONS[0].stampLine1);
  const [stampLine2, setStampLine2] = useState<string>(ALL_FLYER_VERSIONS[0].stampLine2);
  const [subheadline, setSubheadline] = useState<string>(ALL_FLYER_VERSIONS[0].subheadline);
  const [editorialFooter, setEditorialFooter] = useState<string>(
    ALL_FLYER_VERSIONS[0].editorialFooter
  );
  const [selectedDishIds, setSelectedDishIds] = useState<[string, string, string, string]>(
    ALL_FLYER_VERSIONS[0].dishIds
  );
  const [showPrices, setShowPrices] = useState<boolean>(false);
  const [exportQuality, setExportQuality] = useState<ExportQualityId>('standard');

  const officialAppUrl = useMemo(
    () => buildShareableStoreUrl('presentation', storeSettings.publicAppUrl),
    [storeSettings.publicAppUrl]
  );

  const [whatsappText, setWhatsappText] = useState<string>(
    storeSettings.whatsapp || '(21) 99171-9686'
  );
  const [instagramText, setInstagramText] = useState<string>(
    storeSettings.instagram || '@farofasuburbana'
  );
  const [addressText, setAddressText] = useState<string>(
    storeSettings.address || 'Av. Dom Hélder Câmara, 1501 - Jacarezinho, Rio de Janeiro - RJ'
  );
  const [hoursText, setHoursText] = useState<string>(
    storeSettings.hours || 'Segunda a Sábado · 10h às 15h'
  );
  const [appUrlDisplay, setAppUrlDisplay] = useState<string>(
    formatDisplayAppUrl(officialAppUrl)
  );

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [renderingPreview, setRenderingPreview] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);
  const [printModeActive, setPrintModeActive] = useState<boolean>(false);
  const [printImageUrl, setPrintImageUrl] = useState<string>('');
  const [viewerOpen, setViewerOpen] = useState<boolean>(false);
  const [viewerZoom, setViewerZoom] = useState<ViewerZoomId>('100');

  useEffect(() => {
    setAppUrlDisplay(formatDisplayAppUrl(officialAppUrl));
  }, [officialAppUrl]);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(officialAppUrl, {
      width: 1024,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#2D1C15',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [officialAppUrl]);

  const resolveDishesByIds = useCallback((ids: [string, string, string, string]) => {
    return ids.map(
      (id, idx) =>
        AVAILABLE_DISHES.find((d) => d.id === id) ||
        AVAILABLE_DISHES[idx] ||
        AVAILABLE_DISHES[0]
    );
  }, []);

  const selectedDishes = useMemo(
    () => resolveDishesByIds(selectedDishIds),
    [resolveDishesByIds, selectedDishIds]
  );

  const applyVersion = (version: FlyerVersionPreset) => {
    setArchitecture(version.architecture);
    setTheme(version.theme);
    setDisplayFont(version.font);
    setSelectedDishIds(version.dishIds);
    setPresetId(version.id);
    setKicker(version.kicker);
    setHeadline(version.headline);
    setHighlightToken(version.highlightToken || '');
    setStampLine1(version.stampLine1);
    setStampLine2(version.stampLine2);
    setSubheadline(version.subheadline);
    setEditorialFooter(version.editorialFooter);
  };

  const activeVersionIndex = Math.max(
    0,
    ALL_FLYER_VERSIONS.findIndex(
      (v) => v.id === presetId || v.architecture === architecture
    )
  );
  const activeVersion = ALL_FLYER_VERSIONS[activeVersionIndex] ?? ALL_FLYER_VERSIONS[0];

  const stepVersion = (delta: -1 | 1) => {
    const nextIdx =
      (activeVersionIndex + delta + ALL_FLYER_VERSIONS.length) %
      ALL_FLYER_VERSIONS.length;
    applyVersion(ALL_FLYER_VERSIONS[nextIdx]);
  };

  const applyPreset = (preset: PremiumCopyPreset) => {
    setPresetId(preset.id);
    setKicker(preset.kicker);
    setHeadline(preset.headline);
    setHighlightToken(preset.highlightToken || '');
    setSubheadline(preset.subheadline);
    setEditorialFooter(preset.editorialFooter);
  };

  const handleResetAll = () => {
    applyVersion(ALL_FLYER_VERSIONS[0]);
    setShowPrices(false);
    setWhatsappText(storeSettings.whatsapp || '(21) 99171-9686');
    setInstagramText(storeSettings.instagram || '@farofasuburbana');
    setAddressText(
      storeSettings.address ||
        'Av. Dom Hélder Câmara, 1501 - Jacarezinho, Rio de Janeiro - RJ'
    );
    setHoursText(storeSettings.hours || 'Segunda a Sábado · 10h às 15h');
    setAppUrlDisplay(formatDisplayAppUrl(officialAppUrl));
  };

  const updateDishSlot = (slotIdx: number, nextDishId: string) => {
    setSelectedDishIds((prev) => {
      const next = [...prev] as [string, string, string, string];
      next[slotIdx] = nextDishId;
      return next;
    });
  };

  const renderA2ToCanvas = useCallback(
    async (
      quality: RenderQualityId,
      overrides?: Partial<{
        architecture: ArtArchitectureId;
        theme: FlyerThemeId;
        font: DisplayFontId;
        dishIds: [string, string, string, string];
        kicker: string;
        headline: string;
        highlightToken: string;
        stampLine1: string;
        stampLine2: string;
        subheadline: string;
        editorialFooter: string;
      }>
    ): Promise<HTMLCanvasElement> => {
      const activeArch = overrides?.architecture ?? architecture;
      const activeTheme = overrides?.theme ?? theme;
      const activeFontId = overrides?.font ?? displayFont;
      const activeDishes = overrides?.dishIds
        ? resolveDishesByIds(overrides.dishIds)
        : selectedDishes;
      const activeKicker = overrides?.kicker ?? kicker;
      const activeHeadline = overrides?.headline ?? headline;
      const activeHighlight = overrides?.highlightToken ?? highlightToken;
      const activeStamp1 = overrides?.stampLine1 ?? stampLine1;
      const activeStamp2 = overrides?.stampLine2 ?? stampLine2;
      const activeSubheadline = overrides?.subheadline ?? subheadline;
      const activeEditorialFooter = overrides?.editorialFooter ?? editorialFooter;
      const fontSpec = DISPLAY_FONTS[activeFontId];

      if (document.fonts) {
        await Promise.all([
          preloadFarofaShirtFont(),
          document.fonts.load(fontSpec.loadSpec).catch(() => null),
          document.fonts.load('800 72px "Bricolage Grotesque"').catch(() => null),
          document.fonts.load('700 42px "Fraunces"').catch(() => null),
          document.fonts.load('600 32px "Plus Jakarta Sans"').catch(() => null),
          document.fonts.load('700 28px "JetBrains Mono"').catch(() => null),
          document.fonts.ready,
        ]);
      }

      const width = quality === 'ultra' ? 3508 : quality === 'standard' ? 2480 : 1120;
      const height = quality === 'ultra' ? 4961 : quality === 'standard' ? 3508 : 1584;
      const s = width / 2480;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Contexto gráfico indisponível neste navegador.');

      const colors = THEME_PALETTES[activeTheme];
      const footerH = 710 * s;
      const footerY = height - footerH;
      const padX = 132 * s;
      const contentW = width - padX * 2;
      const storeName = (storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase();
      const [brandTop, brandBottom] = splitFarofaBrandLines(storeName);
      const shortHours = hoursText.split('•')[0]?.trim() || hoursText;

      const logoUrl = resolveBrandLogoUrl(storeSettings.logoUrl) || BRAND_SEAL_LOGO_URL;
      const [logoImg, qrImg, ...dishImgs] = await Promise.all([
        loadImage(logoUrl).catch(() => null),
        qrDataUrl ? loadImage(qrDataUrl).catch(() => null) : Promise.resolve(null),
        ...activeDishes.map((d) => loadImage(d.image).catch(() => null)),
      ]);

      // Helper for catalog shots whose top 40% is empty lid vs editorial angle shots
      const focusForDish = (idx: number, defaultZoom = 1.0, defaultY = 0.5) => {
        const d = activeDishes[idx];
        if (!d?.isEditorialAngle) {
          return { zoom: Math.max(defaultZoom, 1.28), focusX: 0.5, focusY: 0.72 };
        }
        return { zoom: defaultZoom, focusX: 0.5, focusY: defaultY };
      };

      // 1. Base Poster Canvas
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);

      // Helper: draw headline with optional solid-block keyword highlight (like "COMIDA DE [FAVELA]")
      const drawHeadlineLines = (
        lines: string[],
        x: number,
        startY: number,
        align: CanvasTextAlign,
        sizePx: number,
        token?: string
      ): number => {
        ctx.font = fontSpec.headlineFont(sizePx);
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        const lineH = sizePx * fontSpec.lineHeightRatio;
        let y = startY;
        const cleanToken = (token || '').trim().toUpperCase();

        lines.forEach((line) => {
          const upperLine = line.toUpperCase();
          const idx = cleanToken ? upperLine.indexOf(cleanToken) : -1;
          if (idx >= 0 && align === 'left') {
            const before = line.slice(0, idx);
            const match = line.slice(idx, idx + cleanToken.length);
            const after = line.slice(idx + cleanToken.length);

            const beforeW = ctx.measureText(before).width;
            const matchW = ctx.measureText(match).width;

            ctx.fillStyle = colors.ink;
            ctx.fillText(before, x, y);

            // Solid kinetic highlight block
            const boxPadX = 22 * s;
            const boxX = x + beforeW - 6 * s;
            const boxY = y - 6 * s;
            const boxW = matchW + boxPadX * 1.4;
            const boxH = sizePx * 1.04;
            ctx.save();
            ctx.translate(boxX + boxW / 2, boxY + boxH / 2);
            ctx.rotate((-1.6 * Math.PI) / 180);
            ctx.fillStyle = colors.badgeBg;
            drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 16 * s);
            ctx.fill();
            ctx.fillStyle = colors.badgeInk;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(match, 0, 4 * s);
            ctx.restore();

            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = colors.ink;
            ctx.fillText(after, x + beforeW + matchW + boxPadX * 1.1, y);
          } else {
            ctx.fillStyle = colors.ink;
            ctx.fillText(line, x, y);
          }
          y += lineH;
        });

        return y;
      };

      // =========================================================================
      // 6 GENUINELY DISTINCT ART ARCHITECTURES (LAYOUT + FRAMING + ANGLES + ART)
      // =========================================================================

      if (activeArch === 'editorial-sol') {
        // ARCHITECTURE 1: Solto Clássico — Top masthead + centered bold statement + 4 tight food-focused loose shots
        ctx.fillStyle = colors.topBar;
        ctx.fillRect(0, 0, width, 32 * s);
        ctx.fillStyle = colors.accent;
        ctx.fillRect(0, 32 * s, width, 8 * s);

        const headerY = 78 * s;
        const sealSize = 184 * s;
        if (logoImg) {
          if (colors.sealBackdrop) {
            ctx.beginPath();
            ctx.arc(padX + sealSize / 2, headerY + sealSize / 2, sealSize / 2 + 8 * s, 0, Math.PI * 2);
            ctx.fillStyle = '#FAF6EA';
            ctx.fill();
          }
          ctx.drawImage(logoImg, padX, headerY, sealSize, sealSize);
        }

        const bx = padX + sealSize + 36 * s;
        drawFarofaTwoBandWordmark(ctx, {
          x: bx,
          y: headerY,
          width: 1290 * s,
          bandHeight: 92 * s,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 10 * s,
          outerBorder: colors.sealBackdrop ? 'rgba(250, 246, 234, 0.28)' : 'rgba(45, 28, 21, 0.22)',
          outerBorderWidth: 3 * s,
          shadow: true,
        });

        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = colors.accent;
        ctx.font = `800 ${21 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(
          (storeSettings.subtitle || 'GASTRONOMIA PERIFÉRICA').toUpperCase(),
          width - padX,
          headerY + 22 * s
        );
        ctx.fillStyle = colors.muted;
        ctx.font = `700 ${21 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('ATENDIMENTO', width - padX, headerY + 68 * s);
        ctx.fillStyle = colors.ink;
        ctx.font = `700 ${28 * s}px "JetBrains Mono", monospace`;
        ctx.fillText(shortHours, width - padX, headerY + 104 * s);

        const ruleY = headerY + sealSize + 34 * s;
        ctx.strokeStyle = colors.hairline;
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(padX, ruleY);
        ctx.lineTo(width - padX, ruleY);
        ctx.stroke();

        // Centered editorial statement
        ctx.textAlign = 'center';
        ctx.fillStyle = colors.accent;
        ctx.font = `800 ${25 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(activeKicker.toUpperCase(), width / 2, ruleY + 42 * s);

        const hSize = fontSpec.headlineScale * s;
        const hText = fontSpec.uppercaseHeadline ? activeHeadline.toUpperCase() : activeHeadline;
        ctx.font = fontSpec.headlineFont(hSize);
        const hLines = wrapCanvasText(ctx, hText, contentW - 40 * s, 2);
        let cy = drawHeadlineLines(hLines, width / 2, ruleY + 86 * s, 'center', hSize);

        ctx.fillStyle = colors.muted;
        ctx.font = `600 ${34 * s}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapCanvasText(ctx, activeSubheadline, contentW - 140 * s, 2);
        cy += 14 * s;
        subLines.forEach((line) => {
          ctx.fillText(line, width / 2, cy);
          cy += 44 * s;
        });

        const slots: FramedPhotoSpec[] = [
          { cx: 745, cy: 1320, w: 1090, h: 745, deg: -5.2, shape: 'rect', ...focusForDish(0, 1.14, 0.62) },
          { cx: 1715, cy: 1385, w: 1050, h: 725, deg: 4.8, shape: 'rect', ...focusForDish(1, 1.18, 0.64) },
          { cx: 795, cy: 2050, w: 1060, h: 730, deg: 3.7, shape: 'rect', ...focusForDish(2, 1.16, 0.66) },
          { cx: 1695, cy: 2105, w: 1085, h: 745, deg: -4.1, shape: 'rect', ...focusForDish(3, 1.16, 0.64) },
        ];
        slots.forEach((slot, idx) =>
          drawFramedPhoto(ctx, dishImgs[idx], slot, s, colors.sealBackdrop, colors.hairline)
        );
      } else if (activeArch === 'asimetria-selo') {
        // ARCHITECTURE 2: Split Assimétrico + Macro Vertical + Recorte Oval & Selo Estrela
        // Subtle editorial architectural grid lines in background
        ctx.strokeStyle = colors.hairline;
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(1320 * s, 0);
        ctx.lineTo(1320 * s, footerY);
        ctx.stroke();

        // Top-right tall macro vertical photo bleeding off edge
        drawFramedPhoto(
          ctx,
          dishImgs[0],
          {
            cx: 1890,
            cy: 810,
            w: 1120,
            h: 1360,
            deg: 2.6,
            shape: 'rect',
            ...focusForDish(0, 1.05, 0.56),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );

        // Top-left masthead + stacked left-aligned display headline
        const sealSize = 160 * s;
        if (logoImg) {
          if (colors.sealBackdrop) {
            ctx.beginPath();
            ctx.arc(padX + sealSize / 2, 92 * s + sealSize / 2, sealSize / 2 + 8 * s, 0, Math.PI * 2);
            ctx.fillStyle = '#FAF6EA';
            ctx.fill();
          }
          ctx.drawImage(logoImg, padX, 92 * s, sealSize, sealSize);
        }

        drawFarofaTwoBandWordmark(ctx, {
          x: padX + sealSize + 24 * s,
          y: 92 * s,
          width: 960 * s,
          bandHeight: 80 * s,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 8 * s,
          outerBorder: colors.sealBackdrop ? 'rgba(250, 246, 234, 0.28)' : 'rgba(45, 28, 21, 0.24)',
          outerBorderWidth: 3 * s,
          shadow: true,
        });

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = colors.muted;
        ctx.font = `700 ${22 * s}px "JetBrains Mono", monospace`;
        ctx.fillText(shortHours, padX, 276 * s);

        // Kicker + giant stacked left headline
        ctx.fillStyle = colors.accent;
        ctx.font = `800 ${24 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(activeKicker.toUpperCase(), padX, 326 * s);

        const hSize = (fontSpec.headlineScale + 4) * s;
        const hText = fontSpec.uppercaseHeadline ? activeHeadline.toUpperCase() : activeHeadline;
        ctx.font = fontSpec.headlineFont(hSize);
        const hLines = wrapCanvasText(ctx, hText, 1140 * s, 4);
        const afterH = drawHeadlineLines(hLines, padX, 378 * s, 'left', hSize, activeHighlight);

        ctx.fillStyle = colors.muted;
        ctx.font = `600 ${32 * s}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapCanvasText(ctx, activeSubheadline, 1080 * s, 3);
        subLines.forEach((line, idx) => {
          ctx.fillText(line, padX, afterH + 24 * s + idx * 44 * s);
        });

        drawChevronTrio(ctx, padX, afterH + 190 * s, 28 * s, colors.accent);

        // Lower-middle varied cutouts: wide oval + angled close-up + crisp circle
        drawFramedPhoto(
          ctx,
          dishImgs[1],
          {
            cx: 690,
            cy: 1860,
            w: 1120,
            h: 720,
            deg: -3.2,
            shape: 'ellipse',
            ...focusForDish(1, 1.08, 0.56),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[2],
          {
            cx: 1715,
            cy: 1965,
            w: 960,
            h: 690,
            deg: -5.4,
            shape: 'rect',
            ...focusForDish(2, 1.12, 0.56),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[3],
          {
            cx: 1250,
            cy: 2215,
            w: 560,
            h: 560,
            deg: 6.0,
            shape: 'circle',
            ...focusForDish(3, 1.32, 0.72),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );

        // 12-point starburst graphic seal overlapping hero corner
        drawStarburstSeal(
          ctx,
          1320 * s,
          1280 * s,
          148 * s,
          14,
          colors.badgeBg,
          colors.badgeInk,
          activeStamp1,
          activeStamp2,
          -10,
          s
        );
      } else if (activeArch === 'revista-arco') {
        // ARCHITECTURE 3: Revista Gastronômica — Centered Seal + Panoramic Pill/Arch Hero + Postage Stamp + Circle
        ctx.fillStyle = colors.topBar;
        ctx.fillRect(0, 0, width, 24 * s);

        // Seal on left + signature two-band uniform wordmark centered + hours on right
        const sealSize = 164 * s;
        if (logoImg) {
          if (colors.sealBackdrop) {
            ctx.beginPath();
            ctx.arc(padX + sealSize / 2, 56 * s + sealSize / 2, sealSize / 2 + 8 * s, 0, Math.PI * 2);
            ctx.fillStyle = '#FAF6EA';
            ctx.fill();
          }
          ctx.drawImage(logoImg, padX, 56 * s, sealSize, sealSize);
        }

        const revBandW = 1400 * s;
        drawFarofaTwoBandWordmark(ctx, {
          x: width / 2 - revBandW / 2,
          y: 56 * s,
          width: revBandW,
          bandHeight: 82 * s,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 10 * s,
          outerBorder: colors.sealBackdrop ? 'rgba(250, 246, 234, 0.28)' : 'rgba(45, 28, 21, 0.22)',
          outerBorderWidth: 3 * s,
          shadow: true,
        });

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';
        ctx.fillStyle = colors.muted;
        ctx.font = `700 ${22 * s}px "JetBrains Mono", monospace`;
        ctx.fillText(shortHours, width - padX, 138 * s);

        ctx.strokeStyle = colors.hairline;
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(padX, 248 * s);
        ctx.lineTo(width - padX, 248 * s);
        ctx.stroke();

        // Editorial centered magazine headline
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = colors.accent;
        ctx.font = `800 ${25 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(activeKicker.toUpperCase(), width / 2, 276 * s);

        const hSize = (fontSpec.headlineScale + 6) * s;
        const hText = fontSpec.uppercaseHeadline ? activeHeadline.toUpperCase() : activeHeadline;
        ctx.font = fontSpec.headlineFont(hSize);
        const hLines = wrapCanvasText(ctx, hText, contentW - 80 * s, 2);
        const afterH = drawHeadlineLines(hLines, width / 2, 326 * s, 'center', hSize);

        ctx.fillStyle = colors.muted;
        ctx.font = `600 ${33 * s}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapCanvasText(ctx, activeSubheadline, contentW - 220 * s, 2);
        subLines.forEach((line, idx) => {
          ctx.fillText(line, width / 2, afterH + 14 * s + idx * 44 * s);
        });

        // Wide sweeping panoramic pill/arch hero across center
        drawFramedPhoto(
          ctx,
          dishImgs[0],
          {
            cx: 1240,
            cy: 1255,
            w: 2140,
            h: 890,
            deg: 0,
            shape: 'pill',
            ...focusForDish(0, 1.02, 0.56),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );

        // 3 totally different satellite crops below: Postage Stamp + Angled Rect + Crisp Circle
        drawFramedPhoto(
          ctx,
          dishImgs[1],
          {
            cx: 560,
            cy: 2055,
            w: 710,
            h: 570,
            deg: -5.5,
            shape: 'stamp',
            ...focusForDish(1, 1.08, 0.56),
          },
          s,
          colors.sealBackdrop,
          colors.hairline,
          '#FFFDF8'
        );
        drawFramedPhoto(
          ctx,
          dishImgs[2],
          {
            cx: 1295,
            cy: 2085,
            w: 690,
            h: 540,
            deg: 3.4,
            shape: 'rect',
            ...focusForDish(2, 1.12, 0.58),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[3],
          {
            cx: 1960,
            cy: 2030,
            w: 610,
            h: 610,
            deg: -4.2,
            shape: 'circle',
            ...focusForDish(3, 1.32, 0.72),
          },
          s,
          colors.sealBackdrop,
          colors.hairline
        );

        drawStarburstSeal(
          ctx,
          2135 * s,
          920 * s,
          136 * s,
          16,
          colors.badgeBg,
          colors.badgeInk,
          activeStamp1,
          activeStamp2,
          12,
          s
        );
      } else if (activeArch === 'cartaz-laje') {
        // ARCHITECTURE 4: Lambe-Lambe / Pulso da Laje — Diagonal kinetic swath + giant Anton highlight + steep street angles
        ctx.save();
        ctx.fillStyle = '#3E482A';
        ctx.beginPath();
        ctx.moveTo(0, 1180 * s);
        ctx.lineTo(width, 860 * s);
        ctx.lineTo(width, 2240 * s);
        ctx.lineTo(0, 2520 * s);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#B5532A';
        ctx.lineWidth = 18 * s;
        ctx.beginPath();
        ctx.moveTo(0, 1180 * s);
        ctx.lineTo(width, 860 * s);
        ctx.moveTo(0, 2520 * s);
        ctx.lineTo(width, 2240 * s);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(250, 246, 234, 0.08)';
        ctx.lineWidth = 7 * s;
        for (let i = -2; i <= 7; i += 1) {
          ctx.beginPath();
          ctx.moveTo(0, (1300 + i * 165) * s);
          ctx.lineTo(width, (980 + i * 165) * s);
          ctx.stroke();
        }
        ctx.restore();

        // Full-width commanding two-band uniform header right across the top
        drawFarofaTwoBandWordmark(ctx, {
          x: 0,
          y: 0,
          width,
          bandHeight: 84 * s,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 0,
          shadow: true,
        });

        // Street metadata strip directly underneath
        ctx.fillStyle = '#3E482A';
        ctx.fillRect(0, 168 * s, width, 48 * s);
        ctx.fillStyle = '#FAF6EA';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${23 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(
          `${activeKicker.toUpperCase()}   ·   ${shortHours.toUpperCase()}`,
          width / 2,
          192 * s
        );

        // Upper-left giant stacked headline with black keyword highlight box + seal on top right
        const sealSize = 208 * s;
        if (logoImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(width - padX - sealSize / 2, 248 * s + sealSize / 2, sealSize / 2 + 12 * s, 0, Math.PI * 2);
          ctx.fillStyle = '#FAF6EA';
          ctx.fill();
          ctx.drawImage(logoImg, width - padX - sealSize, 248 * s, sealSize, sealSize);
          ctx.restore();
        }

        const hSize = 132 * s;
        const hText = activeHeadline.toUpperCase();
        ctx.font = fontSpec.headlineFont(hSize);
        const hLines = wrapCanvasText(ctx, hText, 1840 * s, 3);
        const afterH = drawHeadlineLines(
          hLines,
          padX,
          246 * s,
          'left',
          hSize,
          activeHighlight || 'MORAL'
        );

        ctx.fillStyle = colors.ink;
        ctx.textAlign = 'left';
        ctx.font = `700 ${32 * s}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapCanvasText(ctx, activeSubheadline, 1620 * s, 2);
        subLines.forEach((line, idx) => {
          ctx.fillText(line, padX, afterH + 12 * s + idx * 42 * s);
        });

        // 4 dramatic steep-angled street-collage shots with big size hierarchy (Hero Laje + Hands Portrait + 2 Tight Close-Ups)
        drawFramedPhoto(
          ctx,
          dishImgs[0],
          {
            cx: 870,
            cy: 1380,
            w: 1380,
            h: 920,
            deg: -7.5,
            shape: 'rect',
            ...focusForDish(0, 1.0, 0.54),
          },
          s,
          true,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[1],
          {
            cx: 1935,
            cy: 1345,
            w: 790,
            h: 980,
            deg: 8.2,
            shape: 'rect',
            ...focusForDish(1, 1.04, 0.56),
          },
          s,
          true,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[2],
          {
            cx: 660,
            cy: 2150,
            w: 940,
            h: 650,
            deg: 5.4,
            shape: 'rect',
            ...focusForDish(2, 1.12, 0.58),
          },
          s,
          true,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[3],
          {
            cx: 1715,
            cy: 2135,
            w: 1080,
            h: 690,
            deg: -6.8,
            shape: 'rect',
            ...focusForDish(3, 1.12, 0.55),
          },
          s,
          true,
          colors.hairline
        );

        drawStarburstSeal(
          ctx,
          1445 * s,
          1795 * s,
          146 * s,
          14,
          '#24140D',
          '#F0B41E',
          activeStamp1,
          activeStamp2,
          -12,
          s
        );
      } else if (activeArch === 'mural-periferico') {
        // ARCHITECTURE 5: Mural Periférico — Golden radial sunburst + tall portrait hero LEFT + right-aligned manifesto + 3 staggered strips
        const burstX = width * 0.62;
        const burstY = 1240 * s;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, footerY);
        ctx.clip();
        const radGrad = ctx.createRadialGradient(burstX, burstY, 80 * s, burstX, burstY, 1520 * s);
        radGrad.addColorStop(0, 'rgba(244, 190, 55, 0.34)');
        radGrad.addColorStop(0.55, 'rgba(244, 190, 55, 0.12)');
        radGrad.addColorStop(1, 'rgba(244, 190, 55, 0)');
        ctx.fillStyle = radGrad;
        ctx.fillRect(0, 0, width, footerY);

        ctx.fillStyle = 'rgba(244, 190, 55, 0.08)';
        for (let r = 0; r < 18; r += 1) {
          const a1 = (r * 2 * Math.PI) / 18;
          const a2 = a1 + Math.PI / 40;
          ctx.beginPath();
          ctx.moveTo(burstX, burstY);
          ctx.lineTo(burstX + Math.cos(a1) * 2200 * s, burstY + Math.sin(a1) * 2200 * s);
          ctx.lineTo(burstX + Math.cos(a2) * 2200 * s, burstY + Math.sin(a2) * 2200 * s);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Top accent bar
        ctx.fillStyle = colors.topBar;
        ctx.fillRect(0, 0, width, 30 * s);
        ctx.fillStyle = colors.accent;
        ctx.fillRect(0, 30 * s, width, 8 * s);

        // Tall vertical community portrait hero anchored on LEFT
        drawFramedPhoto(
          ctx,
          dishImgs[0],
          {
            cx: 620,
            cy: 950,
            w: 980,
            h: 1320,
            deg: -2.4,
            shape: 'stamp',
            ...focusForDish(0, 1.0, 0.54),
          },
          s,
          true,
          colors.hairline,
          '#FDF7EA'
        );

        // Right column: Signature Two-Band Uniform Wordmark + Seal + Right-Aligned Manifesto
        const rx = width - padX;
        const sealSize = 156 * s;
        if (logoImg) {
          ctx.beginPath();
          ctx.arc(rx - sealSize / 2, 92 * s + sealSize / 2, sealSize / 2 + 10 * s, 0, Math.PI * 2);
          ctx.fillStyle = '#FDF7EA';
          ctx.fill();
          ctx.drawImage(logoImg, rx - sealSize, 92 * s, sealSize, sealSize);
        }

        drawFarofaTwoBandWordmark(ctx, {
          x: rx - 1100 * s,
          y: 92 * s,
          width: 916 * s,
          bandHeight: 78 * s,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 8 * s,
          outerBorder: 'rgba(250, 246, 234, 0.34)',
          outerBorderWidth: 3 * s,
          shadow: true,
        });

        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = colors.muted;
        ctx.font = `700 ${23 * s}px "JetBrains Mono", monospace`;
        ctx.fillText(shortHours, rx, 278 * s);

        // Sharp street ribbon kicker right-aligned
        const kText = activeKicker.toUpperCase();
        ctx.font = `800 ${22 * s}px "Plus Jakarta Sans", sans-serif`;
        const kw = Math.min(1100 * s, ctx.measureText(kText).width + 44 * s);
        ctx.fillStyle = colors.badgeBg;
        ctx.fillRect(rx - kw, 336 * s, kw, 48 * s);
        ctx.fillStyle = colors.badgeInk;
        ctx.textBaseline = 'middle';
        ctx.fillText(kText, rx - 22 * s, 361 * s);

        ctx.textBaseline = 'top';
        const hSize = 98 * s;
        const hText = fontSpec.uppercaseHeadline ? activeHeadline.toUpperCase() : activeHeadline;
        ctx.font = fontSpec.headlineFont(hSize);
        const hLines = wrapCanvasText(ctx, hText, 1100 * s, 4);
        const afterH = drawHeadlineLines(hLines, rx, 418 * s, 'right', hSize);

        ctx.fillStyle = colors.muted;
        ctx.font = `600 ${32 * s}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapCanvasText(ctx, activeSubheadline, 1060 * s, 3);
        subLines.forEach((line, idx) => {
          ctx.fillText(line, rx, afterH + 22 * s + idx * 44 * s);
        });

        // 3 staggered wide-angle shots sliding across the lower half
        drawFramedPhoto(
          ctx,
          dishImgs[1],
          {
            cx: 1755,
            cy: 1585,
            w: 1120,
            h: 660,
            deg: 3.8,
            shape: 'rect',
            ...focusForDish(1, 1.04, 0.56),
          },
          s,
          true,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[2],
          {
            cx: 745,
            cy: 2115,
            w: 1140,
            h: 620,
            deg: -4.4,
            shape: 'rect',
            ...focusForDish(2, 1.04, 0.58),
          },
          s,
          true,
          colors.hairline
        );
        drawFramedPhoto(
          ctx,
          dishImgs[3],
          {
            cx: 1850,
            cy: 2190,
            w: 890,
            h: 590,
            deg: 5.2,
            shape: 'ellipse',
            ...focusForDish(3, 1.12, 0.56),
          },
          s,
          true,
          colors.hairline
        );

        drawStarburstSeal(
          ctx,
          1215 * s,
          1595 * s,
          134 * s,
          14,
          colors.badgeBg,
          colors.badgeInk,
          activeStamp1,
          activeStamp2,
          10,
          s
        );
      } else {
        // ARCHITECTURE 6: Vitrine do App — Giant sunlit yellow circle + floating Smartphone Mockup + 3-Metric Proof Bar + 4 varied angles
        // Subtle dotted community texture on light cream
        ctx.fillStyle = 'rgba(42, 23, 16, 0.045)';
        for (let gx = 48 * s; gx < width; gx += 76 * s) {
          for (let gy = 48 * s; gy < footerY; gy += 76 * s) {
            ctx.beginPath();
            ctx.arc(gx, gy, 3.5 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Giant sunlit mustard circle on upper-right behind floating smartphone (directly inspired by reference!)
        ctx.save();
        ctx.fillStyle = '#F0B41E';
        ctx.beginPath();
        ctx.arc(1870 * s, 815 * s, 580 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#24140D';
        ctx.lineWidth = 6 * s;
        ctx.stroke();
        ctx.restore();

        // Top accent bar
        ctx.fillStyle = colors.topBar;
        ctx.fillRect(0, 0, width, 28 * s);

        // Top-left signature two-band uniform lockup + seal + kicker
        const sealSize = 152 * s;
        if (logoImg) {
          ctx.drawImage(logoImg, padX, 72 * s, sealSize, sealSize);
        }
        drawFarofaTwoBandWordmark(ctx, {
          x: padX + sealSize + 24 * s,
          y: 72 * s,
          width: 960 * s,
          bandHeight: 76 * s,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 8 * s,
          outerBorder: 'rgba(45, 28, 21, 0.22)',
          outerBorderWidth: 3 * s,
          shadow: true,
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = colors.accent;
        ctx.font = `800 ${22 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(activeKicker.toUpperCase(), padX, 244 * s);

        // Bold left-aligned headline with highlight token
        const hSize = 108 * s;
        const hText = fontSpec.uppercaseHeadline ? activeHeadline.toUpperCase() : activeHeadline;
        ctx.font = fontSpec.headlineFont(hSize);
        const hLines = wrapCanvasText(ctx, hText, 1180 * s, 4);
        const afterH = drawHeadlineLines(
          hLines,
          padX,
          292 * s,
          'left',
          hSize,
          activeHighlight || 'PALMA DA MÃO'
        );

        ctx.fillStyle = colors.muted;
        ctx.font = `600 ${32 * s}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapCanvasText(ctx, activeSubheadline, 1140 * s, 3);
        subLines.forEach((line, idx) => {
          ctx.fillText(line, padX, afterH + 18 * s + idx * 44 * s);
        });

        // Clean 3-column architectural proof strip (like the "4 etapas · 100% mobile · rápido" reference!)
        const stripY = Math.max(afterH + 186 * s, 980 * s);
        const stripW = 1120 * s;
        const stripH = 144 * s;
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRectPath(ctx, padX, stripY, stripW, stripH, 24 * s);
        ctx.fill();
        ctx.strokeStyle = '#24140D';
        ctx.lineWidth = 4 * s;
        ctx.stroke();

        const metrics = [
          { big: '4 PASSOS', small: 'MONTE SEU PRATO' },
          { big: '100%', small: 'NO NAVEGADOR' },
          { big: 'SEM FILA', small: 'DIRETO NA COZINHA' },
        ];
        const colW = stripW / 3;
        metrics.forEach((m, idx) => {
          const cxCol = padX + colW * idx + colW / 2;
          if (idx > 0) {
            ctx.beginPath();
            ctx.moveTo(padX + colW * idx, stripY + 20 * s);
            ctx.lineTo(padX + colW * idx, stripY + stripH - 20 * s);
            ctx.strokeStyle = 'rgba(36, 20, 13, 0.18)';
            ctx.lineWidth = 3 * s;
            ctx.stroke();
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#24140D';
          ctx.font = `800 ${34 * s}px "Bricolage Grotesque", sans-serif`;
          ctx.fillText(m.big, cxCol, stripY + 52 * s);
          ctx.fillStyle = '#5A3E30';
          ctx.font = `700 ${19 * s}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(m.small, cxCol, stripY + 102 * s);
        });

        // Floating angled Smartphone Mockup on right side displaying Farofa Suburbana App UI
        drawAppPhoneMockup(
          ctx,
          1890 * s,
          755 * s,
          640 * s,
          1120 * s,
          4.5,
          s,
          logoImg,
          dishImgs[1],
          dishImgs[2],
          storeName
        );

        // Angled warm community ribbon behind the 4 loose dish shots along lower half
        ctx.save();
        ctx.fillStyle = '#3E482A';
        ctx.beginPath();
        ctx.moveTo(0, 1610 * s);
        ctx.lineTo(width, 1480 * s);
        ctx.lineTo(width, 2260 * s);
        ctx.lineTo(0, 2370 * s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 4 crisp varied-angle dish shots along lower showcase
        const bottomShots: FramedPhotoSpec[] = [
          { cx: 430, cy: 1930, w: 690, h: 630, deg: -6.2, shape: 'rect', ...focusForDish(0, 1.06, 0.56) },
          { cx: 995, cy: 1995, w: 610, h: 660, deg: 4.6, shape: 'rect', ...focusForDish(1, 1.04, 0.56) },
          { cx: 1555, cy: 1915, w: 670, h: 610, deg: -4.2, shape: 'rect', ...focusForDish(2, 1.02, 0.55) },
          { cx: 2085, cy: 1995, w: 590, h: 590, deg: 5.5, shape: 'circle', ...focusForDish(3, 1.12, 0.56) },
        ];
        bottomShots.forEach((slot, idx) =>
          drawFramedPhoto(ctx, dishImgs[idx], slot, s, true, colors.hairline)
        );
      }

      // =========================================================================
      // DISH LINE + QUIET SIGNATURE ABOVE FOOTER
      // =========================================================================
      const dishStripText = activeDishes
        .map((dish) =>
          showPrices && dish.price > 0
            ? `${dish.title} (${formatBRL(dish.price)})`
            : dish.title
        )
        .join('   ·   ');

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = colors.ink;
      ctx.font = `700 ${28 * s}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`;
      const stripLines = wrapCanvasText(ctx, dishStripText, contentW - 40 * s, 2);
      const stripY = footerY - 178 * s;
      if (stripLines.length === 1) {
        ctx.fillText(stripLines[0], width / 2, stripY);
      } else {
        stripLines.forEach((line, idx) => {
          ctx.fillText(line, width / 2, stripY - 18 * s + idx * 36 * s);
        });
      }

      const sigCenterY = footerY - 82 * s;
      ctx.fillStyle = colors.muted;
      ctx.font = `italic 600 ${32 * s}px "Fraunces", "Plus Jakarta Sans", Georgia, serif`;
      const sigLines = wrapCanvasText(ctx, activeEditorialFooter, contentW - 100 * s, 2);
      if (sigLines.length === 1) {
        ctx.fillText(sigLines[0], width / 2, sigCenterY);
      } else {
        sigLines.forEach((line, idx) => {
          ctx.fillText(line, width / 2, sigCenterY - 18 * s + idx * 40 * s);
        });
      }

      // =========================================================================
      // CONVERSION FOOTER BAND (Alternating QR Left / QR Right by Architecture!)
      // =========================================================================
      ctx.fillStyle = colors.footerBg;
      ctx.fillRect(0, footerY, width, footerH);

      ctx.fillStyle = colors.accent;
      ctx.fillRect(0, footerY, width, 8 * s);

      const qrOnLeft = activeArch === 'asimetria-selo' || activeArch === 'cartaz-laje';
      const qrBoxSize = 466 * s;
      const qrBoxX = qrOnLeft ? padX : width - padX - qrBoxSize;
      const qrBoxY = footerY + 90 * s;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
      ctx.strokeStyle = colors.sealBackdrop ? 'rgba(45,28,21,0.22)' : 'rgba(250,246,234,0.28)';
      ctx.lineWidth = 4 * s;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      if (qrImg) {
        const qrInnerPad = 24 * s;
        ctx.drawImage(
          qrImg,
          qrBoxX + qrInnerPad,
          qrBoxY + qrInnerPad,
          qrBoxSize - qrInnerPad * 2,
          qrBoxSize - qrInnerPad * 2
        );
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = colors.footerAccent;
      ctx.font = `700 ${23 * s}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('APONTE A CÂMERA · PEÇA NO APP', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 22 * s);

      ctx.fillStyle = colors.footerMuted;
      ctx.font = `500 ${20 * s}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('Direto no navegador, sem instalar nada', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 54 * s);

      const infoX = qrOnLeft ? qrBoxX + qrBoxSize + 88 * s : padX;
      const infoMaxW = qrOnLeft ? width - padX - infoX : qrBoxX - padX - 88 * s;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = colors.footerAccent;
      ctx.font = `700 ${23 * s}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('CANAIS OFICIAIS & ENDEREÇO', infoX, footerY + 86 * s);

      const rows = [
        { label: 'WHATSAPP', value: whatsappText, mono: true },
        { label: 'APLICATIVO OFICIAL', value: appUrlDisplay, mono: true },
        { label: 'INSTAGRAM', value: instagramText, mono: false },
        { label: 'ENDEREÇO', value: addressText, mono: false },
      ];

      let rowY = footerY + 148 * s;
      rows.forEach((row, rIdx) => {
        ctx.fillStyle = colors.footerAccent;
        ctx.font = `700 ${20 * s}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(row.label, infoX, rowY);

        ctx.fillStyle = colors.footerInk;
        ctx.font = row.mono
          ? `700 ${35 * s}px "JetBrains Mono", monospace`
          : `600 ${33 * s}px "Plus Jakarta Sans", sans-serif`;

        const wrapped = wrapCanvasText(ctx, row.value, infoMaxW, 2);
        wrapped.forEach((line, lIdx) => {
          ctx.fillText(line, infoX, rowY + 28 * s + lIdx * 40 * s);
        });

        const blockHeight = 28 * s + wrapped.length * 40 * s + 24 * s;
        if (rIdx < rows.length - 1) {
          ctx.strokeStyle = colors.footerRule;
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.moveTo(infoX, rowY + blockHeight - 10 * s);
          ctx.lineTo(infoX + infoMaxW, rowY + blockHeight - 10 * s);
          ctx.stroke();
        }
        rowY += blockHeight + 8 * s;
      });

      return canvas;
    },
    [
      architecture,
      theme,
      displayFont,
      resolveDishesByIds,
      selectedDishes,
      storeSettings.logoUrl,
      storeSettings.storeName,
      storeSettings.subtitle,
      qrDataUrl,
      hoursText,
      kicker,
      headline,
      highlightToken,
      stampLine1,
      stampLine2,
      subheadline,
      showPrices,
      editorialFooter,
      whatsappText,
      appUrlDisplay,
      instagramText,
      addressText,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    setRenderingPreview(true);
    const timer = window.setTimeout(() => {
      void renderA2ToCanvas('preview')
        .then((canvas) => {
          if (cancelled) return;
          setPreviewDataUrl(canvas.toDataURL('image/jpeg', 0.92));
          setRenderingPreview(false);
        })
        .catch(() => {
          if (!cancelled) setRenderingPreview(false);
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [renderA2ToCanvas]);

  useEffect(() => {
    if (!viewerOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setViewerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [viewerOpen]);

  const handleDownloadA2 = async () => {
    setExporting(true);
    try {
      const canvas = await renderA2ToCanvas(exportQuality);
      const isUltra = exportQuality === 'ultra';
      const ext = isUltra ? 'jpg' : 'png';
      const dataUrl = isUltra
        ? canvas.toDataURL('image/jpeg', 0.96)
        : canvas.toDataURL('image/png');
      const fileName = `farofa-suburbana-panfleto-a2-${architecture}-${theme}.${ext}`;

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      onFeedback?.({
        type: 'ok',
        text: `Panfleto A2 (${canvas.width}×${canvas.height}px · 420×594mm) exportado em ${ext.toUpperCase()} pronto para gráfica.`,
      });
    } catch (err) {
      onFeedback?.({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível gerar o arquivo A2 agora.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadAllVersions = async () => {
    setExporting(true);
    try {
      const isUltra = exportQuality === 'ultra';
      const ext = isUltra ? 'jpg' : 'png';
      for (const version of ALL_FLYER_VERSIONS) {
        const canvas = await renderA2ToCanvas(exportQuality, {
          architecture: version.architecture,
          theme: version.theme,
          font: version.font,
          dishIds: version.dishIds,
          kicker: version.kicker,
          headline: version.headline,
          highlightToken: version.highlightToken || '',
          stampLine1: version.stampLine1,
          stampLine2: version.stampLine2,
          subheadline: version.subheadline,
          editorialFooter: version.editorialFooter,
        });
        const dataUrl = isUltra
          ? canvas.toDataURL('image/jpeg', 0.96)
          : canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `farofa-suburbana-panfleto-a2-${version.id}.${ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        await new Promise((resolve) => window.setTimeout(resolve, 260));
      }
      onFeedback?.({
        type: 'ok',
        text: `Todas as 6 artes A2 exclusivas (layouts, fotos e ângulos diferentes) foram exportadas em ${ext.toUpperCase()}.`,
      });
    } catch {
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível exportar todas as versões de uma vez. Baixe uma por vez pelo botão Baixar A2.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleShareA2 = async () => {
    setExporting(true);
    try {
      const canvas = await renderA2ToCanvas('standard');
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Falha ao preparar imagem A2.'))),
          'image/jpeg',
          0.94
        );
      });
      const fileName = `farofa-suburbana-panfleto-a2-${architecture}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'Panfleto A2 — Farofa Suburbana',
          text: `${headline} · ${whatsappText} · ${instagramText}`,
          files: [file],
        });
        onFeedback?.({
          type: 'ok',
          text: 'Panfleto A2 enviado para compartilhamento.',
        });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        onFeedback?.({
          type: 'ok',
          text: 'Panfleto A2 salvo no dispositivo em JPEG de alta resolução.',
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível compartilhar agora. Use o botão Baixar A2.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handlePrintA2Pdf = async () => {
    setExporting(true);
    try {
      const canvas = await renderA2ToCanvas('standard');
      setPrintImageUrl(canvas.toDataURL('image/jpeg', 0.95));
      setPrintModeActive(true);
      window.setTimeout(() => {
        window.print();
        window.setTimeout(() => setPrintModeActive(false), 600);
      }, 160);
    } catch {
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível preparar o PDF A2 agora. Use o botão Baixar A2.',
      });
    } finally {
      setExporting(false);
    }
  };

  const openScrollableViewer = (initialZoom: ViewerZoomId = '100') => {
    setViewerZoom(initialZoom);
    setViewerOpen(true);
  };

  const viewerImageWidthClass =
    viewerZoom === 'fit'
      ? 'max-w-full max-h-[calc(100dvh-118px)] w-auto h-auto object-contain'
      : viewerZoom === '100'
        ? 'w-[760px] sm:w-[920px] max-w-none h-auto'
        : viewerZoom === '150'
          ? 'w-[1140px] sm:w-[1380px] max-w-none h-auto'
          : 'w-[1520px] sm:w-[1840px] max-w-none h-auto';

  return (
    <section className="space-y-2.5 font-brand-sans">
      {/* Compact 1-Line Header Bar */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#2D1C15] truncate">
            Panfletos A2 (420 × 594 mm) · 6 Artes
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleResetAll}
            className="adm-btn adm-btn-secondary"
            title="Restaurar padrão"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Padrão</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleShareA2()}
            className="adm-btn adm-btn-secondary"
          >
            <Share2 className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Enviar</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handlePrintA2Pdf()}
            className="adm-btn adm-btn-secondary"
          >
            <Printer className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>PDF A2</span>
          </button>
          <button
            type="button"
            disabled={exporting || !qrDataUrl}
            onClick={() => void handleDownloadAllVersions()}
            className="adm-btn adm-btn-secondary"
          >
            <Download className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Baixar 6</span>
          </button>
          <button
            type="button"
            disabled={exporting || !qrDataUrl}
            onClick={() => void handleDownloadA2()}
            className="adm-btn adm-btn-primary"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Gerando...' : 'Baixar A2'}</span>
          </button>
        </div>
      </div>

      {/* 6 Distinct A2 Artworks Selector (Compact Symmetrical 3×2 Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
        {ALL_FLYER_VERSIONS.map((version, idx) => {
          const active = presetId === version.id && architecture === version.architecture;
          const num = String(idx + 1).padStart(2, '0');
          return (
            <button
              key={version.id}
              type="button"
              onClick={() => applyVersion(version)}
              className={`text-left rounded-2xl border px-2.5 sm:px-3 py-2 transition-colors flex items-center justify-between gap-2 min-w-0 ${
                active
                  ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#2D1C15]'
                  : 'bg-[#FAF7F2] border-[#2D1C15]/10 text-[#2D1C15] hover:border-[#3E482A]/35 hover:bg-[#F3ECE1]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-price tabular-nums text-[11px] font-bold shrink-0 ${
                    active
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border border-[#2D1C15]/10 text-[#3E482A]'
                  }`}
                >
                  {num}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#2D1C15] truncate">{version.label}</p>
                  <p className="text-[10.5px] text-[#6B4D3E] truncate">{version.vibeTag}</p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1 shrink-0" aria-hidden="true">
                {version.swatchClasses.map((bgClass) => (
                  <span
                    key={bgClass}
                    className={`w-2.5 h-2.5 rounded-full border border-[#2D1C15]/25 ${bgClass}`}
                  />
                ))}
                {active && <Check className="w-3.5 h-3.5 text-[#3E482A] ml-0.5 shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Studio Workspace (Preview First on Mobile) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Controls Panel */}
        <div className="order-2 xl:order-1 xl:col-span-5 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-4">
          {/* 1. Art Direction, Palette, Font & Quality */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
                Arquitetura da Arte & Enquadro
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 p-0.5 rounded-md bg-[#F2EAE0]/90 border border-[#2D1C15]/10">
                {ART_ARCHITECTURE_OPTIONS.map((archOpt) => (
                  <button
                    key={archOpt.id}
                    type="button"
                    onClick={() => setArchitecture(archOpt.id)}
                    className={`min-h-[32px] px-1.5 rounded-[3px] text-[11px] font-semibold transition-colors truncate ${
                      architecture === archOpt.id
                        ? 'bg-[#3E482A] text-[#FAF6EA] shadow-2xs'
                        : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    }`}
                  >
                    {archOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
                Paleta Visual do Cartaz
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-0.5 rounded-md bg-[#F2EAE0]/90 border border-[#2D1C15]/10">
                {(Object.keys(THEME_PALETTES) as FlyerThemeId[]).map((themeKey) => (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() => setTheme(themeKey)}
                    className={`min-h-[32px] px-1.5 rounded-[3px] text-[11px] font-semibold transition-colors truncate ${
                      theme === themeKey
                        ? 'bg-[#3E482A] text-[#FAF6EA] shadow-2xs'
                        : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    }`}
                  >
                    {THEME_PALETTES[themeKey].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
                  Tipografia Principal
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#F2EAE0]/90 border border-[#2D1C15]/10">
                  {(Object.keys(DISPLAY_FONTS) as DisplayFontId[]).map((fontKey) => (
                    <button
                      key={fontKey}
                      type="button"
                      onClick={() => setDisplayFont(fontKey)}
                      className={`min-h-[32px] px-1.5 rounded-[3px] text-[11px] font-semibold transition-colors truncate ${
                        displayFont === fontKey
                          ? 'bg-[#3E482A] text-[#FAF6EA] shadow-2xs'
                          : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                      }`}
                    >
                      {DISPLAY_FONTS[fontKey].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
                  Qualidade de Gráfica A2
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#F2EAE0]/90 border border-[#2D1C15]/10">
                  <button
                    type="button"
                    onClick={() => setExportQuality('standard')}
                    className={`min-h-[32px] px-2 rounded-[3px] text-xs font-semibold transition-colors ${
                      exportQuality === 'standard'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                        : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    }`}
                  >
                    150 DPI PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportQuality('ultra')}
                    className={`min-h-[32px] px-2 rounded-[3px] text-xs font-semibold transition-colors ${
                      exportQuality === 'ultra'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                        : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    }`}
                  >
                    Ultra Offset
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Copy & Headlines */}
          <div className="space-y-2 pt-3 border-t border-[#2D1C15]/10">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
              Textos da Campanha (Sem Clichês)
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {PREMIUM_COPY_PRESETS.map((preset) => {
                const active = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`min-h-[34px] px-2.5 rounded-[4px] border text-left text-xs font-semibold transition-colors flex items-center justify-between gap-1.5 ${
                      active
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FBF7F0] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#F2EAE0]'
                    }`}
                  >
                    <span className="truncate">{preset.label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-[#5C4335] mb-1">
                  Frase Principal
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => {
                    setPresetId('custom');
                    setHeadline(e.target.value);
                  }}
                  maxLength={90}
                  className="w-full min-h-[36px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#5C4335] mb-1">
                  Subtítulo
                </label>
                <textarea
                  rows={2}
                  value={subheadline}
                  onChange={(e) => {
                    setPresetId('custom');
                    setSubheadline(e.target.value);
                  }}
                  maxLength={150}
                  className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#5C4335] mb-1">
                  Assinatura sobre o Rodapé
                </label>
                <input
                  type="text"
                  value={editorialFooter}
                  onChange={(e) => {
                    setPresetId('custom');
                    setEditorialFooter(e.target.value);
                  }}
                  maxLength={110}
                  className="w-full min-h-[36px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
            </div>
          </div>

          {/* 3. Select 4 Different Dish Photos (14 angles & dishes available) */}
          <div className="space-y-2 pt-3 border-t border-[#2D1C15]/10">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
                4 Fotos & Ângulos na Arte (14 opções)
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#5C4335] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showPrices}
                  onChange={(e) => setShowPrices(e.target.checked)}
                  className="rounded border-[#2D1C15]/25 text-[#3E482A] focus:ring-[#3E482A]"
                />
                <span>Exibir preços</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((slotIdx) => (
                <div key={slotIdx}>
                  <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                    Tomada {slotIdx + 1}
                  </label>
                  <select
                    value={selectedDishIds[slotIdx]}
                    onChange={(e) => updateDishSlot(slotIdx, e.target.value)}
                    className="w-full min-h-[36px] px-2.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                  >
                    <optgroup label="Tomadas Editoriais (Laje, Macro, Mesa & Entrega)">
                      {EDITORIAL_ANGLE_DISHES.map((dish) => (
                        <option key={dish.id} value={dish.id}>
                          {dish.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Embalagens do Cardápio">
                      {CATALOG_DISHES.map((dish) => (
                        <option key={dish.id} value={dish.id}>
                          {dish.title}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Official Contact Channels & Address */}
          <div className="space-y-2 pt-3 border-t border-[#2D1C15]/10">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
              Canais & Endereço no Rodapé
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                  WhatsApp
                </label>
                <input
                  type="text"
                  value={whatsappText}
                  onChange={(e) => setWhatsappText(e.target.value)}
                  className="w-full min-h-[34px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs font-price text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                  Instagram
                </label>
                <input
                  type="text"
                  value={instagramText}
                  onChange={(e) => setInstagramText(e.target.value)}
                  className="w-full min-h-[34px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                  Aplicativo (Texto exibido + QR Code automático)
                </label>
                <input
                  type="text"
                  value={appUrlDisplay}
                  onChange={(e) => setAppUrlDisplay(e.target.value)}
                  className="w-full min-h-[34px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs font-price text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                  Endereço
                </label>
                <input
                  type="text"
                  value={addressText}
                  onChange={(e) => setAddressText(e.target.value)}
                  className="w-full min-h-[34px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#6B4D3E] pt-2 border-t border-[#2D1C15]/10 leading-relaxed">
            <strong>Dica de gráfica A2 (42 × 59,4 cm):</strong> peça impressão em <strong>Papel Couchê Fosco 170g</strong> ou <strong>Papel Fotográfico Fosco</strong> para preservar o contraste sem reflexo de luz.
          </p>
        </div>

        {/* Right Live A2 Visual Proof (Preview First on Mobile, Direct Prev/Next on Artwork) */}
        <div className="order-1 xl:order-2 xl:col-span-7 flex flex-col items-center space-y-2">
          <div className="w-full max-w-[660px] flex items-center justify-between gap-2 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-2.5 py-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => stepVersion(-1)}
                aria-label="Estilo A2 anterior"
                title="Estilo A2 anterior"
                className="min-h-[34px] min-w-[34px] rounded-lg border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-[#3E482A]" />
              </button>
              <div className="min-w-0 px-1">
                <p className="text-xs font-bold text-[#2D1C15] truncate">
                  <span className="font-price tabular-nums text-[#3E482A]">
                    {String(activeVersionIndex + 1).padStart(2, '0')}/{ALL_FLYER_VERSIONS.length}
                  </span>
                  <span className="mx-1 text-[#2D1C15]/30">·</span>
                  <span>{activeVersion.label}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => stepVersion(1)}
                aria-label="Próximo estilo A2"
                title="Próximo estilo A2"
                className="min-h-[34px] min-w-[34px] rounded-lg border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
              >
                <ChevronRight className="w-4 h-4 text-[#3E482A]" />
              </button>
            </div>

            <button
              type="button"
              disabled={!previewDataUrl}
              onClick={() => openScrollableViewer('fit')}
              className="adm-btn adm-btn-secondary shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Ampliar</span>
            </button>
          </div>

          <div className="w-full max-w-[660px] bg-[#FAF6EA] border border-[#2D1C15]/18 shadow-[0_14px_40px_rgba(45,28,21,0.14)] relative">
            <button
              type="button"
              onClick={() => stepVersion(-1)}
              aria-label="Estilo A2 anterior"
              title="Estilo A2 anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#FFFFFF]/92 hover:bg-[#FFFFFF] border border-[#2D1C15]/18 text-[#2D1C15] shadow-md flex items-center justify-center transition-transform active:scale-95"
            >
              <ChevronLeft className="w-5 h-5 text-[#3E482A]" />
            </button>

            <button
              type="button"
              onClick={() => stepVersion(1)}
              aria-label="Próximo estilo A2"
              title="Próximo estilo A2"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#FFFFFF]/92 hover:bg-[#FFFFFF] border border-[#2D1C15]/18 text-[#2D1C15] shadow-md flex items-center justify-center transition-transform active:scale-95"
            >
              <ChevronRight className="w-5 h-5 text-[#3E482A]" />
            </button>

            {previewDataUrl ? (
              <button
                type="button"
                onClick={() => openScrollableViewer('fit')}
                aria-label="Abrir panfleto A2 em tela cheia com rolagem"
                className="block w-full text-left cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[#3E482A]"
              >
                <img
                  src={previewDataUrl}
                  alt="Prévia completa do Panfleto Editorial A2 — Farofa Suburbana"
                  className="block w-full max-h-[62dvh] xl:max-h-none object-contain h-auto rounded-none select-none mx-auto"
                />
              </button>
            ) : (
              <div className="w-full aspect-[420/594] flex items-center justify-center bg-[#FBF7F0] text-xs font-medium text-[#6B4D3E]">
                Montando arte editorial A2 em alta definição...
              </div>
            )}

            {renderingPreview && previewDataUrl && (
              <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded bg-[#2D1C15]/85 text-[#FAF6EA] text-[11px] font-medium pointer-events-none">
                Atualizando prévia...
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#6B4D3E] font-price tabular-nums text-center">
            Proporção exata A2 · 420 × 594 mm · Exportação{' '}
            {exportQuality === 'ultra' ? '3508 × 4961 px (JPEG 96%)' : '2480 × 3508 px (PNG)'}
          </p>
        </div>
      </div>

      {/* Dedicated Full-Page Print Container for PDF A2 */}
      {printModeActive && (printImageUrl || previewDataUrl) && (
        <div className="a2-flyer-print-root hidden print:flex items-center justify-center bg-[#FAF6EA]">
          <img
            src={printImageUrl || previewDataUrl}
            alt="Panfleto A2 Farofa Suburbana para impressão"
            className="w-full h-full object-contain rounded-none"
          />
        </div>
      )}

      {/* Fullscreen Scrollable & Zoomable A2 Inspector Portal (Mobile-Safe Header, Pinned Close Button) */}
      {viewerOpen &&
        previewDataUrl &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Visualização ampliada do Panfleto A2"
            onClick={(e) => {
              if (e.target === e.currentTarget) setViewerOpen(false);
            }}
            className="fixed inset-0 z-[150] bg-[#1A100B]/95 flex flex-col"
          >
            <div className="shrink-0 bg-[#FFFFFF] border-b border-[#2D1C15]/16 px-3 sm:px-4 py-2 space-y-2">
              {/* Row 1: Title + ALWAYS-VISIBLE Pinned Close Button */}
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                    Panfleto A2 · {String(activeVersionIndex + 1).padStart(2, '0')}/{ALL_FLYER_VERSIONS.length} · {activeVersion.label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewerOpen(false)}
                  aria-label="Fechar visualização"
                  className="min-h-[36px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span>Fechar</span>
                </button>
              </div>

              {/* Row 2: Style Prev/Next + Compact Zoom + Download (Wraps cleanly on narrow phones) */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 w-full">
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => stepVersion(-1)}
                    aria-label="Estilo A2 anterior"
                    className="min-h-[32px] min-w-[32px] rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#3E482A]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepVersion(1)}
                    aria-label="Próximo estilo A2"
                    className="min-h-[32px] min-w-[32px] rounded-md border border-[#2D1C15]/14 bg-[#FAF7F2] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center"
                  >
                    <ChevronRight className="w-4 h-4 text-[#3E482A]" />
                  </button>
                </div>

                <div className="inline-flex items-center p-0.5 rounded-md bg-[#F2EAE0] border border-[#2D1C15]/12">
                  {(
                    [
                      { id: 'fit', label: 'Ajustar' },
                      { id: '100', label: '100%' },
                      { id: '150', label: '150%' },
                      { id: '200', label: '200%' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setViewerZoom(opt.id)}
                      className={`min-h-[30px] px-2 rounded-[3px] text-[11px] font-semibold transition-colors ${
                        viewerZoom === opt.id
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'text-[#5C4335] hover:text-[#2D1C15]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setViewerZoom((prev) =>
                        prev === 'fit' ? '100' : prev === '100' ? '150' : prev === '150' ? '200' : 'fit'
                      )
                    }
                    className="adm-btn adm-btn-secondary hidden sm:inline-flex"
                    title="Alternar ampliação"
                  >
                    {viewerZoom === '200' ? (
                      <ZoomOut className="w-3.5 h-3.5 text-[#3E482A]" />
                    ) : (
                      <ZoomIn className="w-3.5 h-3.5 text-[#3E482A]" />
                    )}
                    <span>{viewerZoom === '200' ? 'Reduzir' : 'Aproximar'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={exporting || !qrDataUrl}
                    onClick={() => void handleDownloadA2()}
                    className="min-h-[32px] px-2.5 rounded-md bg-[#3E482A] hover:bg-[#313A21] disabled:opacity-60 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{exporting ? 'Gerando...' : 'Baixar'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setViewerOpen(false);
              }}
              className="flex-1 overflow-auto overscroll-contain touch-pan-x touch-pan-y p-3 sm:p-6"
            >
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) setViewerOpen(false);
                }}
                className="min-w-full min-h-full flex"
              >
                <img
                  src={previewDataUrl}
                  alt="Panfleto Editorial A2 em visualização ampliada"
                  className={`m-auto block rounded-none shadow-2xl select-none ${viewerImageWidthClass}`}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

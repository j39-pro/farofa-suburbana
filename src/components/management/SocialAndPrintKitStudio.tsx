import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  Check,
  Download,
  Maximize2,
  Printer,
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

interface SocialAndPrintKitStudioProps {
  storeSettings: StoreSettings;
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

type StudioModeTab = 'feed' | 'status' | 'cartao';
type FeedTemplateId =
  | 'feed-cardapio-lista'
  | 'feed-selo-postal'
  | 'feed-prato-dia'
  | 'feed-app-celular'
  | 'feed-arco-peixe'
  | 'feed-dark-fartura';
type StatusTemplateId =
  | 'status-onda'
  | 'status-entrega'
  | 'status-menu'
  | 'status-app'
  | 'status-destaques-dupla'
  | 'status-faixas-dupla';
type BusinessCardModelId = 'card-oliva' | 'card-mostarda' | 'card-creme';
type ViewerZoomId = 'fit' | '100' | '150';

interface TemplatePresetMeta<T extends string> {
  id: T;
  label: string;
  vibe: string;
  headline: string;
  subline: string;
  swatchClasses: [string, string, string];
}

const FEED_TEMPLATES: TemplatePresetMeta<FeedTemplateId>[] = [
  {
    id: 'feed-cardapio-lista',
    label: 'Cardápio Real + 3 Pratos',
    vibe: 'Lista completa com preços oficiais + 3 pratos em círculo',
    headline: 'ALMOÇO DO DIA NO JACAREZINHO',
    subline: 'Feito na hora com arroz, feijão e guarnição à sua escolha',
    swatchClasses: ['bg-[#F0B41E]', 'bg-[#FAF6EA]', 'bg-[#24140D]'],
  },
  {
    id: 'feed-selo-postal',
    label: 'Selo Postal Parmegiana',
    vibe: 'Foto macro fumegante + selo postal recortado no centro',
    headline: 'PARMEGIANA NO PONTO',
    subline: 'Molho artesanal de tomate, queijo gratinado e fritas crocantes',
    swatchClasses: ['bg-[#FAF6EA]', 'bg-[#9E3A1E]', 'bg-[#3E482A]'],
  },
  {
    id: 'feed-prato-dia',
    label: 'Destaque Prato do Dia',
    vibe: 'Raios solares mostarda + contorno marcante + foto na laje',
    headline: 'PRATO DO DIA',
    subline: 'Contra-filé na chapa, farofa crocante, feijão brilhante e fritas',
    swatchClasses: ['bg-[#F0B41E]', 'bg-[#3E482A]', 'bg-[#24140D]'],
  },
  {
    id: 'feed-app-celular',
    label: 'Vitrine App no Celular',
    vibe: 'Celular flutuante com cardápio digital + círculo solar',
    headline: 'PEDIU NO CELULAR, CHEGOU QUENTINHA',
    subline: 'Monte seu prato em 4 passos no navegador, sem fila e sem taxa de app',
    swatchClasses: ['bg-[#FAF6EA]', 'bg-[#F0B41E]', 'bg-[#24140D]'],
  },
  {
    id: 'feed-arco-peixe',
    label: 'Arco Solar Peixe à Doré',
    vibe: 'Fundo terracota + recorte oval + selo estrela de preço',
    headline: 'Filé de Peixe crocante no ponto certo',
    subline: 'Douradinho por fora, leve por dentro, com limão fresco e salada viva',
    swatchClasses: ['bg-[#9E3A1E]', 'bg-[#F4BE37]', 'bg-[#3E482A]'],
  },
  {
    id: 'feed-dark-fartura',
    label: 'Fartura Espresso (3 Pratos)',
    vibe: 'Fundo café escuro + 3 pratos sobrepostos + WhatsApp gigante',
    headline: 'FARTURA QUE RESOLVE O SEU CORRE',
    subline: 'Preparo na hora, porção honesta e quentinha até o último garfo',
    swatchClasses: ['bg-[#1E120D]', 'bg-[#F0B41E]', 'bg-[#FAF6EA]'],
  },
];

const STATUS_TEMPLATES: TemplatePresetMeta<StatusTemplateId>[] = [
  {
    id: 'status-onda',
    label: 'Onda Quentinha na Hora',
    vibe: 'Onda oliva e mostarda + faixa curva + foto na laje do Rio',
    headline: 'QUENTINHA NO CAPRICHO',
    subline: 'Tempero que abraça, prato cheio e entrega rápida no bairro',
    swatchClasses: ['bg-[#3E482A]', 'bg-[#F0B41E]', 'bg-[#FAF6EA]'],
  },
  {
    id: 'status-entrega',
    label: 'Mãos da Comunidade',
    vibe: 'Foto vertical tela cheia na entrega + selo e horário',
    headline: 'SAINDO AGORA DA NOSSA COZINHA',
    subline: 'Da panela direto pras suas mãos · peça no app ou chame no WhatsApp',
    swatchClasses: ['bg-[#9E3A1E]', 'bg-[#FAF6EA]', 'bg-[#24140D]'],
  },
  {
    id: 'status-menu',
    label: 'Cardápio Rápido 9:16',
    vibe: '6 pratos reais com preços alinhados + 2 macros verticais',
    headline: 'CARDÁPIO DE HOJE',
    subline: 'Escolha seu prato e monte arroz, feijão e guarnição em segundos',
    swatchClasses: ['bg-[#FAF6EA]', 'bg-[#3E482A]', 'bg-[#F0B41E]'],
  },
  {
    id: 'status-app',
    label: 'Comanda Digital Status',
    vibe: 'Celular grande no centro + destaque mostarda + QR Code',
    headline: 'SEM FILA E SEM TAXA DE APP',
    subline: 'Peça direto no site oficial do Farofa Suburbana pelo celular',
    swatchClasses: ['bg-[#F0B41E]', 'bg-[#24140D]', 'bg-[#FAF6EA]'],
  },
  {
    id: 'status-destaques-dupla',
    label: 'Selo + Dupla Destaques',
    vibe: 'Modelo A · Selo centralizado + 2 pratos reais lado a lado',
    headline: 'DESTAQUES DE HOJE',
    subline: 'Comida caseira feita na hora com tempero de verdade',
    swatchClasses: ['bg-[#FBF7F0]', 'bg-[#3E482A]', 'bg-[#2D1C15]'],
  },
  {
    id: 'status-faixas-dupla',
    label: 'Dupla Faixas da Paleta',
    vibe: 'Modelo C · 2 fotos grandes + faixas Ouro-Açafrão e Laranja-Urucum',
    headline: 'ESCOLHA SEU ALMOÇO',
    subline: 'Monte seu prato completo em 4 toques direto no app',
    swatchClasses: ['bg-[#E5A928]', 'bg-[#B5551F]', 'bg-[#3E482A]'],
  },
];

const CARD_MODELS: TemplatePresetMeta<BusinessCardModelId>[] = [
  {
    id: 'card-oliva',
    label: 'Oliva & Mostarda',
    vibe: 'Frente verde-oliva com selo · Verso creme com QR Code nítido',
    headline: 'Gastronomia Periférica · Feito na Hora',
    subline: 'Almoço completo no Jacarezinho · Peça direto pelo app oficial',
    swatchClasses: ['bg-[#3E482A]', 'bg-[#F0B41E]', 'bg-[#FAF6EA]'],
  },
  {
    id: 'card-mostarda',
    label: 'Mostarda & Espresso',
    vibe: 'Frente vibrante com corte diagonal e foto · Verso escuro alto contraste',
    headline: 'Tempero da Casa · Entrega no Bairro',
    subline: 'Aponte a câmera pro QR Code e monte seu prato sem fila',
    swatchClasses: ['bg-[#F0B41E]', 'bg-[#24140D]', 'bg-[#FAF6EA]'],
  },
  {
    id: 'card-creme',
    label: 'Creme & Terracota',
    vibe: 'Editorial limpo · opção de cartão fidelidade (6 selos) no verso',
    headline: 'Da Nossa Cozinha pra Sua Mesa',
    subline: 'Guarde este cartão: peça pelo app ou chame no WhatsApp',
    swatchClasses: ['bg-[#FAF6EA]', 'bg-[#9E3A1E]', 'bg-[#3E482A]'],
  },
];

function toTitleCasePt(raw: string): string {
  const lower = new Set(['de', 'da', 'do', 'das', 'dos', 'à', 'a', 'e', 'em', 'com']);
  return raw
    .toLowerCase()
    .split(/\s+/)
    .map((w, idx) => (idx > 0 && lower.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
    .replace('Contra Filé', 'Contra-Filé');
}

const REAL_MENU_ITEMS = DISH_OPTIONS.filter((d) => !d.isSpecial && d.price > 0).map((d) => ({
  id: d.id,
  name: toTitleCasePt(d.name),
  price: d.price,
  image: d.image,
}));

function formatDisplayUrl(raw: string): string {
  return raw.replace(/^https?:\/\//i, '').replace(/\/$/, '');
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

function roundedRect(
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

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  fx = 0.5,
  fy = 0.5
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
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * fx));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * fy));
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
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

function drawCircularDish(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string,
  ringWidth: number,
  zoom = 1.15,
  fy = 0.56
) {
  ctx.save();
  ctx.shadowColor = 'rgba(20, 10, 6, 0.34)';
  ctx.shadowBlur = radius * 0.24;
  ctx.shadowOffsetY = radius * 0.09;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - ringWidth, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    drawCover(
      ctx,
      img,
      cx - radius,
      cy - radius,
      radius * 2,
      radius * 2,
      zoom,
      0.5,
      fy
    );
  }
  ctx.restore();
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  points: number,
  bg: string,
  ink: string,
  topText: string,
  bottomText: string,
  deg: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  const innerR = outerR * 0.84;
  ctx.shadowColor = 'rgba(18, 10, 5, 0.28)';
  ctx.shadowBlur = outerR * 0.2;
  ctx.shadowOffsetY = outerR * 0.08;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(outerR * 0.22)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(topText.toUpperCase(), 0, -outerR * 0.14);
  ctx.font = `800 ${Math.round(outerR * 0.27)}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText(bottomText.toUpperCase(), 0, outerR * 0.16);
  ctx.restore();
}

function drawSmartphoneUI(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  deg: number,
  logoImg: HTMLImageElement | null,
  dishA: HTMLImageElement | null,
  dishB: HTMLImageElement | null,
  storeName: string
) {
  const u = w / 420;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);

  ctx.save();
  ctx.shadowColor = 'rgba(20, 12, 8, 0.34)';
  ctx.shadowBlur = 38 * u;
  ctx.shadowOffsetY = 18 * u;
  ctx.fillStyle = '#181311';
  roundedRect(ctx, -w / 2, -h / 2, w, h, 40 * u);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3 * u;
  roundedRect(ctx, -w / 2, -h / 2, w, h, 40 * u);
  ctx.stroke();

  const inset = 12 * u;
  const sw = w - inset * 2;
  const sh = h - inset * 2;
  const sx = -sw / 2;
  const sy = -sh / 2;

  ctx.save();
  roundedRect(ctx, sx, sy, sw, sh, 30 * u);
  ctx.clip();

  ctx.fillStyle = '#FAF6EA';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.fillStyle = '#F0B41E';
  ctx.fillRect(sx, sy, sw, 98 * u);

  ctx.fillStyle = '#181311';
  roundedRect(ctx, -44 * u, sy + 10 * u, 88 * u, 18 * u, 9 * u);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#24140D';
  ctx.font = `800 ${18 * u}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText(storeName.toUpperCase(), 0, sy + 54 * u);
  ctx.fillStyle = '#3E482A';
  ctx.font = `700 ${11 * u}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('COMANDA DIGITAL OFICIAL', 0, sy + 78 * u);

  const sealBox = 128 * u;
  const sealY = sy + 114 * u;
  ctx.fillStyle = '#FFFFFF';
  roundedRect(ctx, -sealBox / 2, sealY, sealBox, sealBox, 20 * u);
  ctx.fill();
  ctx.strokeStyle = 'rgba(36,20,13,0.12)';
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  if (logoImg) {
    ctx.drawImage(
      logoImg,
      -sealBox / 2 + 8 * u,
      sealY + 8 * u,
      sealBox - 16 * u,
      sealBox - 16 * u
    );
  }

  const btnY = sealY + sealBox + 16 * u;
  ctx.fillStyle = '#24140D';
  roundedRect(ctx, sx + 18 * u, btnY, sw - 36 * u, 46 * u, 23 * u);
  ctx.fill();
  ctx.fillStyle = '#F0B41E';
  ctx.font = `800 ${15 * u}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('FAZER PEDIDO AGORA', 0, btnY + 24 * u);

  const cY = btnY + 62 * u;
  const gap = 10 * u;
  const cw = (sw - 36 * u - gap) / 2;
  const ch = 148 * u;
  [
    { img: dishA, title: 'Parmegiana', price: 'R$ 23,99' },
    { img: dishB, title: 'Contra-Filé', price: 'R$ 24,99' },
  ].forEach((card, idx) => {
    const cxCard = sx + 18 * u + idx * (cw + gap);
    ctx.fillStyle = '#FFFFFF';
    roundedRect(ctx, cxCard, cY, cw, ch, 12 * u);
    ctx.fill();
    ctx.save();
    roundedRect(ctx, cxCard, cY, cw, 92 * u, 12 * u);
    ctx.clip();
    if (card.img) {
      drawCover(ctx, card.img, cxCard, cY, cw, 92 * u, 1.12, 0.5, 0.58);
    }
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#24140D';
    ctx.font = `700 ${12 * u}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(card.title, cxCard + 8 * u, cY + 110 * u);
    ctx.fillStyle = '#3E482A';
    ctx.font = `800 ${12 * u}px "JetBrains Mono", monospace`;
    ctx.fillText(card.price, cxCard + 8 * u, cY + 130 * u);
  });

  ctx.fillStyle = '#3E482A';
  ctx.fillRect(sx, sy + sh - 38 * u, sw, 38 * u);
  ctx.fillStyle = '#FAF6EA';
  ctx.textAlign = 'center';
  ctx.font = `700 ${11 * u}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('SEM INSTALAR NADA · SEM TAXA', 0, sy + sh - 18 * u);

  ctx.restore();
  ctx.restore();
}

export const SocialAndPrintKitStudio: React.FC<SocialAndPrintKitStudioProps> = ({
  storeSettings,
  onFeedback,
}) => {
  const [mode, setMode] = useState<StudioModeTab>('feed');
  const [feedTemplate, setFeedTemplate] = useState<FeedTemplateId>('feed-cardapio-lista');
  const [statusTemplate, setStatusTemplate] = useState<StatusTemplateId>('status-onda');
  const [cardModel, setCardModel] = useState<BusinessCardModelId>('card-oliva');
  const [cardLoyaltyBack, setCardLoyaltyBack] = useState<boolean>(false);

  const [headline, setHeadline] = useState<string>(FEED_TEMPLATES[0].headline);
  const [subline, setSubline] = useState<string>(FEED_TEMPLATES[0].subline);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const [previewPrimaryUrl, setPreviewPrimaryUrl] = useState<string>('');
  const [previewBackUrl, setPreviewBackUrl] = useState<string>('');
  const [rendering, setRendering] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);
  const [viewerImage, setViewerImage] = useState<{ src: string; title: string } | null>(null);
  const [viewerZoom, setViewerZoom] = useState<ViewerZoomId>('fit');

  const officialAppUrl = useMemo(
    () => buildShareableStoreUrl('presentation', storeSettings.publicAppUrl),
    [storeSettings.publicAppUrl]
  );

  const storeName = (storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase();
  const storeSubtitle = (storeSettings.subtitle || 'Gastronomia Periférica').toUpperCase();
  const whatsappText = storeSettings.whatsapp || '(21) 99171-9686';
  const instagramText = storeSettings.instagram || '@farofasuburbana';
  const addressText =
    storeSettings.address || 'Av. Dom Hélder Câmara, 1501 - Jacarezinho, RJ';
  const shortHours =
    (storeSettings.hours || 'Segunda a Sábado · 10h às 15h').split('•')[0]?.trim() ||
    'Seg a Sáb · 10h às 15h';
  const appUrlShort = formatDisplayUrl(officialAppUrl);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(officialAppUrl, {
      width: 900,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#24140D', light: '#FFFFFF' },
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

  const handleSwitchMode = (nextMode: StudioModeTab) => {
    setMode(nextMode);
    if (nextMode === 'feed') {
      const current = FEED_TEMPLATES.find((t) => t.id === feedTemplate) || FEED_TEMPLATES[0];
      setHeadline(current.headline);
      setSubline(current.subline);
    } else if (nextMode === 'status') {
      const current =
        STATUS_TEMPLATES.find((t) => t.id === statusTemplate) || STATUS_TEMPLATES[0];
      setHeadline(current.headline);
      setSubline(current.subline);
    } else {
      const current = CARD_MODELS.find((t) => t.id === cardModel) || CARD_MODELS[0];
      setHeadline(current.headline);
      setSubline(current.subline);
    }
  };

  const selectFeedTemplate = (item: TemplatePresetMeta<FeedTemplateId>) => {
    setFeedTemplate(item.id);
    setHeadline(item.headline);
    setSubline(item.subline);
  };

  const selectStatusTemplate = (item: TemplatePresetMeta<StatusTemplateId>) => {
    setStatusTemplate(item.id);
    setHeadline(item.headline);
    setSubline(item.subline);
  };

  const selectCardModel = (item: TemplatePresetMeta<BusinessCardModelId>) => {
    setCardModel(item.id);
    setHeadline(item.headline);
    setSubline(item.subline);
  };

  const preloadStudioFonts = async () => {
    if (!document.fonts) return;
    await Promise.all([
      document.fonts.load('800 72px "Bricolage Grotesque"').catch(() => null),
      document.fonts.load('800 72px "Syne"').catch(() => null),
      document.fonts.load('800 72px "Fraunces"').catch(() => null),
      document.fonts.load('400 96px "Anton"').catch(() => null),
      document.fonts.load('700 32px "Plus Jakarta Sans"').catch(() => null),
      document.fonts.load('700 28px "JetBrains Mono"').catch(() => null),
      document.fonts.ready,
    ]);
  };

  const loadCoreImages = useCallback(async () => {
    const logoUrl = resolveBrandLogoUrl(storeSettings.logoUrl) || BRAND_SEAL_LOGO_URL;
    const [
      logoImg,
      qrImg,
      lajeImg,
      macroImg,
      mesaImg,
      peixeImg,
      maosImg,
      frangoImg,
      contraCropImg,
      parmCropImg,
    ] = await Promise.all([
      loadImage(logoUrl).catch(() => null),
      qrDataUrl ? loadImage(qrDataUrl).catch(() => null) : Promise.resolve(null),
      loadImage(flyerLajeContrafileImg).catch(() => null),
      loadImage(flyerMacroParmegianaImg).catch(() => null),
      loadImage(flyerComunidadeMesaImg).catch(() => null),
      loadImage(flyerPeixeCrocanteImg).catch(() => null),
      loadImage(flyerEntregaMaosImg).catch(() => null),
      loadImage(flyerFrangoChapaImg).catch(() => null),
      loadImage('/assets/cropped/contra_file.webp').catch(() => null),
      loadImage('/assets/cropped/frango_parmegiana.webp').catch(() => null),
    ]);
    return {
      logoImg,
      qrImg,
      lajeImg,
      macroImg,
      mesaImg,
      peixeImg,
      maosImg,
      frangoImg,
      contraCropImg,
      parmCropImg,
    };
  }, [qrDataUrl, storeSettings.logoUrl]);

  // ===========================================================================
  // RENDER FEED 4:5 (1080 × 1350 px)
  // ===========================================================================
  const renderFeedCanvas = useCallback(
    async (
      templateId: FeedTemplateId,
      customHeadline?: string,
      customSubline?: string
    ): Promise<HTMLCanvasElement> => {
      await Promise.all([preloadStudioFonts(), preloadFarofaShirtFont()]);
      const imgs = await loadCoreImages();
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Contexto gráfico indisponível.');

      const hl = customHeadline ?? headline;
      const sl = customSubline ?? subline;
      const [brandTop, brandBottom] = splitFarofaBrandLines(storeName);

      if (templateId === 'feed-cardapio-lista') {
        // Inspired by Bistrão numbered menu + 3 stacked circles — 100% Farofa Suburbana palette & real prices
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, 0, W, H);

        // Espresso rich wood-tone right panel behind the 3 circular dishes
        ctx.fillStyle = '#24140D';
        ctx.fillRect(620, 310, W - 620, H - 310);

        // Signature uniform two-band lockup at top-left
        drawFarofaTwoBandWordmark(ctx, {
          x: 48,
          y: 30,
          width: 622,
          bandHeight: 54,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 10,
          outerBorder: 'rgba(45, 28, 21, 0.34)',
          outerBorderWidth: 3,
          shadow: true,
        });

        // Display heading cleanly below the two-band brand lockup
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#24140D';
        ctx.font = '400 58px "Anton", sans-serif';
        const lines = wrapText(ctx, hl.toUpperCase(), 622, 1);
        lines.forEach((line, i) => ctx.fillText(line, 52, 154 + i * 62));

        // Dark brush-like ribbon subtitle
        ctx.fillStyle = '#3E482A';
        roundedRect(ctx, 48, 228, 622, 54, 8);
        ctx.fill();
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText('QUENTINHAS FEITAS NA HORA · TEMPERO DA CASA', 70, 256);

        // Top-right official seal inside sunlit circle
        ctx.save();
        ctx.shadowColor = 'rgba(20,12,8,0.28)';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(886, 178, 134, 0, Math.PI * 2);
        ctx.fillStyle = '#FAF6EA';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#3E482A';
        ctx.stroke();
        ctx.restore();
        if (imgs.logoImg) {
          ctx.drawImage(imgs.logoImg, 886 - 114, 178 - 114, 228, 228);
        }

        // Cream menu list card on left with ALL 8 real catalog dishes & real prices
        ctx.fillStyle = '#FAF6EA';
        roundedRect(ctx, 48, 304, 622, 868, 22);
        ctx.fill();
        ctx.strokeStyle = '#24140D';
        ctx.lineWidth = 4;
        ctx.stroke();

        const items = REAL_MENU_ITEMS.slice(0, 8);
        let rowY = 334;
        items.forEach((dish, idx) => {
          // Number circle
          ctx.fillStyle = '#3E482A';
          ctx.beginPath();
          ctx.arc(86, rowY + 34, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FAF6EA';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '800 18px "JetBrains Mono", monospace';
          ctx.fillText(String(idx + 1), 86, rowY + 35);

          // Dish name + accompaniment hint
          ctx.textAlign = 'left';
          ctx.fillStyle = '#24140D';
          ctx.font = '800 23px "Bricolage Grotesque", sans-serif';
          ctx.fillText(dish.name.toUpperCase(), 118, rowY + 24);
          ctx.fillStyle = '#5C4335';
          ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('Arroz, feijão e guarnição à escolha', 118, rowY + 50);

          // Price tag pill (Espresso with gold tabular numerals)
          ctx.fillStyle = '#24140D';
          roundedRect(ctx, 514, rowY + 12, 136, 48, 8);
          ctx.fill();
          ctx.fillStyle = '#F0B41E';
          ctx.textAlign = 'center';
          ctx.font = '800 22px "JetBrains Mono", monospace';
          ctx.fillText(formatBRL(dish.price), 582, rowY + 37);

          if (idx < items.length - 1) {
            ctx.strokeStyle = 'rgba(36,20,13,0.12)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(72, rowY + 86);
            ctx.lineTo(646, rowY + 86);
            ctx.stroke();
          }
          rowY += 102;
        });

        // 3 Circular real dish photos stacked on the right
        drawCircularDish(ctx, imgs.lajeImg, 885, 495, 168, '#FAF6EA', 10, 1.12, 0.6);
        drawCircularDish(ctx, imgs.macroImg, 885, 785, 168, '#F0B41E', 10, 1.06, 0.56);
        drawCircularDish(ctx, imgs.peixeImg, 885, 1070, 168, '#FAF6EA', 10, 1.12, 0.58);

        // Bottom solid conversion bar
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 1200, W, 150);
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, 1200, W, 6);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PEÇA NO APP OU WHATSAPP', 52, 1228);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 42px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 52, 1262);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(instagramText, W - 52, 1236);
        ctx.fillStyle = '#D8C7B4';
        ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${shortHours} · Jacarezinho`, W - 52, 1274);
      } else if (templateId === 'feed-selo-postal') {
        // Editorial upper hero showing the full Parmegiana dish unobstructed + lower horizontal postage-stamp card
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 0, W, H);

        // Unobstructed full-width Parmegiana hero in the upper stage (y: 124 -> 860)
        const heroTop = 124;
        const heroHeight = 736;
        if (imgs.macroImg) {
          drawCover(ctx, imgs.macroImg, 0, heroTop, W, heroHeight, 1.0, 0.5, 0.55);
        }

        // Gentle bottom transition shadow so the dish melts cleanly into the espresso lower stage without covering the food
        const bottomFade = ctx.createLinearGradient(0, heroTop + heroHeight - 110, 0, heroTop + heroHeight + 16);
        bottomFade.addColorStop(0, 'rgba(36, 20, 13, 0)');
        bottomFade.addColorStop(1, 'rgba(36, 20, 13, 0.96)');
        ctx.fillStyle = bottomFade;
        ctx.fillRect(0, heroTop + heroHeight - 110, W, 126);

        // Crisp golden hairline accent separating the brand header from the hero photo
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, heroTop, W, 4);

        // Full-width uniform two-band wordmark across top
        drawFarofaTwoBandWordmark(ctx, {
          x: 0,
          y: 0,
          width: W,
          bandHeight: 62,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 0,
          shadow: true,
        });

        // Sleek Horizontal Scalloped Cream Postage Stamp Card in the Lower Zone (dish stays 100% visible above)
        const cardW = 948;
        const cardH = 340;
        ctx.save();
        ctx.translate(W / 2, 1054);
        ctx.rotate((-1.0 * Math.PI) / 180);

        ctx.save();
        ctx.shadowColor = 'rgba(12, 6, 3, 0.45)';
        ctx.shadowBlur = 38;
        ctx.shadowOffsetY = 14;
        ctx.fillStyle = '#FAF6EA';
        ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        ctx.restore();

        // Postage stamp perforations around perimeter
        ctx.fillStyle = '#24140D';
        const step = 36;
        for (let x = -cardW / 2 + 18; x <= cardW / 2 - 18; x += step) {
          ctx.beginPath();
          ctx.arc(x, -cardH / 2, 9, 0, Math.PI * 2);
          ctx.arc(x, cardH / 2, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let y = -cardH / 2 + 18; y <= cardH / 2 - 18; y += step) {
          ctx.beginPath();
          ctx.arc(-cardW / 2, y, 9, 0, Math.PI * 2);
          ctx.arc(cardW / 2, y, 9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Inner terracotta hairline border
        ctx.strokeStyle = 'rgba(158, 58, 30, 0.26)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-cardW / 2 + 26, -cardH / 2 + 26, cardW - 52, cardH - 52);

        // Left editorial content block
        const leftX = -cardW / 2 + 54;
        const leftColW = 568;

        // Compact olive price ribbon
        ctx.fillStyle = '#3E482A';
        roundedRect(ctx, leftX, -cardH / 2 + 46, 290, 44, 7);
        ctx.fill();
        ctx.fillStyle = '#F0B41E';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 22px "JetBrains Mono", monospace';
        ctx.fillText('FRANGO · R$ 23,99', leftX + 145, -cardH / 2 + 69);

        // Editorial headline
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#9E3A1E';
        ctx.font = '800 54px "Fraunces", Georgia, serif';
        const hlLines = wrapText(ctx, hl, leftColW, 2);
        let yCursor = -cardH / 2 + 104;
        hlLines.forEach((line) => {
          ctx.fillText(line, leftX, yCursor);
          yCursor += 58;
        });

        // Clean subline
        ctx.fillStyle = '#5C4335';
        ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, leftColW, 2);
        yCursor += 8;
        subLines.forEach((line) => {
          ctx.fillText(line, leftX, yCursor);
          yCursor += 30;
        });

        // Subtle vertical divider between text and seal
        const dividerX = 186;
        ctx.strokeStyle = 'rgba(36, 20, 13, 0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dividerX, -cardH / 2 + 48);
        ctx.lineTo(dividerX, cardH / 2 - 48);
        ctx.stroke();

        // Right column: Brand seal + direct contact
        const rightCenterX = (dividerX + (cardW / 2 - 26)) / 2;
        if (imgs.logoImg) {
          ctx.drawImage(imgs.logoImg, rightCenterX - 78, -cardH / 2 + 48, 156, 156);
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#24140D';
        ctx.font = '800 20px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, rightCenterX, -cardH / 2 + 216);
        ctx.fillStyle = '#5C4335';
        ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(instagramText, rightCenterX, -cardH / 2 + 248);
        ctx.restore();

        // Crisp bottom bar
        ctx.fillStyle = '#180D09';
        ctx.fillRect(0, H - 96, W, 96);
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, H - 96, W, 4);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`PEÇA NO APP OFICIAL  ·  ${appUrlShort.toUpperCase()}`, W / 2, H - 46);
      } else if (templateId === 'feed-prato-dia') {
        // Inspired by vibrant yellow "PRATO DO DIA" with radiating rays + outlined typography + giant hero
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, 0, W, H);

        // Warm golden sunburst rays
        ctx.save();
        ctx.fillStyle = 'rgba(255, 253, 245, 0.16)';
        const bx = W / 2;
        const by = 520;
        for (let r = 0; r < 18; r += 1) {
          const a1 = (r * 2 * Math.PI) / 18;
          const a2 = a1 + Math.PI / 36;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a1) * 1400, by + Math.sin(a1) * 1400);
          ctx.lineTo(bx + Math.cos(a2) * 1400, by + Math.sin(a2) * 1400);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Signature two-band uniform lockup on top-left
        drawFarofaTwoBandWordmark(ctx, {
          x: 48,
          y: 34,
          width: 716,
          bandHeight: 58,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 10,
          outerBorder: 'rgba(45, 28, 21, 0.34)',
          outerBorderWidth: 3,
          shadow: true,
        });

        // Top-right seal
        if (imgs.logoImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(W - 146, 134, 102, 0, Math.PI * 2);
          ctx.fillStyle = '#FAF6EA';
          ctx.fill();
          ctx.restore();
          ctx.drawImage(imgs.logoImg, W - 236, 44, 180, 180);
        }

        // Bold outlined display title (like PRATO DO DIA)
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '400 116px "Anton", sans-serif';
        const titleLines = wrapText(ctx, hl.toUpperCase(), 690, 2);
        titleLines.forEach((line, idx) => {
          const ty = 176 + idx * 112;
          ctx.lineWidth = 16;
          ctx.strokeStyle = '#FAF6EA';
          ctx.lineJoin = 'round';
          ctx.strokeText(line, 52, ty);
          ctx.fillStyle = idx === 0 ? '#24140D' : '#9E3A1E';
          ctx.fillText(line, 52, ty);
        });

        // Giant hero circular dish on right (Rio Laje Contra-Filé!)
        drawCircularDish(ctx, imgs.lajeImg, 738, 690, 326, '#FAF6EA', 16, 1.06, 0.56);

        // Left vertical accompaniment checklist with cream brush strips
        const checks = [
          'Arroz soltinho',
          'Feijão temperado',
          'Farofa da casa',
          'Contra-filé na chapa',
          'Fritas ou legumes',
        ];
        let cyList = 468;
        checks.forEach((item) => {
          ctx.fillStyle = '#FAF6EA';
          roundedRect(ctx, 48, cyList, 330, 56, 28);
          ctx.fill();
          ctx.fillStyle = '#3E482A';
          ctx.beginPath();
          ctx.arc(80, cyList + 28, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#24140D';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '800 24px "Bricolage Grotesque", sans-serif';
          ctx.fillText(item, 102, cyList + 29);
          cyList += 70;
        });

        // Big Price Tag Badge
        ctx.fillStyle = '#9E3A1E';
        roundedRect(ctx, 48, 846, 336, 118, 18);
        ctx.fill();
        ctx.strokeStyle = '#FAF6EA';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = '#F0B41E';
        ctx.textAlign = 'center';
        ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('A PARTIR DE', 216, 878);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 54px "JetBrains Mono", monospace';
        ctx.fillText('R$ 19,99', 216, 926);

        // Bottom Espresso Delivery Band
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 1054, W, H - 1054);
        ctx.fillStyle = '#3E482A';
        ctx.fillRect(0, 1054, W, 12);

        if (imgs.qrImg) {
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, W - 246, 1094, 198, 198, 12);
          ctx.fill();
          ctx.drawImage(imgs.qrImg, W - 234, 1106, 174, 174);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`DELIVERY NO BAIRRO  ·  ${shortHours.toUpperCase()}`, 52, 1098);

        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 52px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 52, 1146);

        ctx.fillStyle = '#DFCBB4';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${instagramText}  ·  ${appUrlShort}`, 52, 1222);
        ctx.fillText(sl.slice(0, 62), 52, 1264);
      } else if (templateId === 'feed-app-celular') {
        // Inspired by "COMIDA DE FAVELA" floating phone + giant yellow circle + black highlight block
        ctx.fillStyle = '#FAF6EA';
        ctx.fillRect(0, 0, W, H);

        // Subtle polka dot craft background
        ctx.fillStyle = 'rgba(36, 20, 13, 0.05)';
        for (let gx = 32; gx < W; gx += 48) {
          for (let gy = 32; gy < H; gy += 48) {
            ctx.beginPath();
            ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Giant mustard circle on right
        ctx.fillStyle = '#F0B41E';
        ctx.beginPath();
        ctx.arc(820, 560, 390, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#24140D';
        ctx.lineWidth = 5;
        ctx.stroke();

        // Signature two-band uniform lockup on top-left
        drawFarofaTwoBandWordmark(ctx, {
          x: 52,
          y: 38,
          width: 516,
          bandHeight: 54,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 10,
          outerBorder: 'rgba(45, 28, 21, 0.24)',
          outerBorderWidth: 3,
          shadow: true,
        });

        // Bold stacked headline on left with solid black highlight block on line 2
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '800 76px "Bricolage Grotesque", sans-serif';
        const lines = wrapText(ctx, hl.toUpperCase(), 520, 4);
        let yCursor = 176;
        lines.forEach((line, idx) => {
          if (idx === 1) {
            const tw = ctx.measureText(line).width + 34;
            ctx.save();
            ctx.translate(52 + tw / 2, yCursor + 40);
            ctx.rotate((-2 * Math.PI) / 180);
            ctx.fillStyle = '#24140D';
            roundedRect(ctx, -tw / 2, -42, tw, 84, 12);
            ctx.fill();
            ctx.fillStyle = '#F0B41E';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(line, 0, 2);
            ctx.restore();
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
          } else {
            ctx.fillStyle = '#24140D';
            ctx.fillText(line, 52, yCursor);
          }
          yCursor += 86;
        });

        // Subline
        ctx.fillStyle = '#5C4335';
        ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, 500, 3);
        subLines.forEach((line, i) => ctx.fillText(line, 52, yCursor + 18 + i * 36));

        // Floating angled Smartphone mockup on right
        drawSmartphoneUI(
          ctx,
          810,
          560,
          430,
          760,
          5,
          imgs.logoImg,
          imgs.macroImg,
          imgs.lajeImg,
          storeName
        );

        // Clean 3-column proof bar across bottom
        const barY = 995;
        ctx.fillStyle = '#FFFFFF';
        roundedRect(ctx, 52, barY, W - 104, 148, 20);
        ctx.fill();
        ctx.strokeStyle = '#24140D';
        ctx.lineWidth = 4;
        ctx.stroke();

        const cols = [
          { big: '4 PASSOS', sub: 'MONTE SEU PRATO' },
          { big: '100%', sub: 'NO NAVEGADOR' },
          { big: 'RÁPIDO', sub: 'DIRETO NA COZINHA' },
        ];
        const colW = (W - 104) / 3;
        cols.forEach((c, idx) => {
          const cxCol = 52 + idx * colW + colW / 2;
          if (idx > 0) {
            ctx.strokeStyle = 'rgba(36,20,13,0.16)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(52 + idx * colW, barY + 22);
            ctx.lineTo(52 + idx * colW, barY + 126);
            ctx.stroke();
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#24140D';
          ctx.font = '800 36px "Bricolage Grotesque", sans-serif';
          ctx.fillText(c.big, cxCol, barY + 54);
          ctx.fillStyle = '#5C4335';
          ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(c.sub, cxCol, barY + 104);
        });

        // Bottom Espresso bar
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 1188, W, H - 1188);
        ctx.fillStyle = '#F0B41E';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '800 32px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 52, 1252);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(appUrlShort, 52, 1300);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(instagramText, W - 52, 1252);
        ctx.fillStyle = '#DFCBB4';
        ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(shortHours, W - 52, 1300);
      } else if (templateId === 'feed-arco-peixe') {
        // Inspired by "Golden Layers of Bliss" terracotta + oval cutout + starburst seal
        ctx.fillStyle = '#9E3A1E';
        ctx.fillRect(0, 0, W, H);

        // Full-width uniform two-band header across top
        drawFarofaTwoBandWordmark(ctx, {
          x: 0,
          y: 0,
          width: W,
          bandHeight: 60,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 0,
          shadow: true,
        });

        // Centered Fraunces expressive headline
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 76px "Fraunces", Georgia, serif';
        const lines = wrapText(ctx, hl, W - 120, 2);
        lines.forEach((line, i) => ctx.fillText(line, W / 2, 152 + i * 86));

        // Wide elliptical photo window in center
        ctx.save();
        ctx.shadowColor = 'rgba(20,10,5,0.36)';
        ctx.shadowBlur = 42;
        ctx.shadowOffsetY = 20;
        ctx.beginPath();
        ctx.ellipse(W / 2, 680, 468, 304, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FAF6EA';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(W / 2, 680, 456, 292, 0, 0, Math.PI * 2);
        ctx.clip();
        if (imgs.peixeImg) {
          drawCover(ctx, imgs.peixeImg, W / 2 - 460, 680 - 300, 920, 600, 1.06, 0.5, 0.58);
        }
        ctx.restore();

        // 14-point olive starburst seal on lower right edge of oval
        drawStarburst(ctx, 886, 892, 118, 14, '#3E482A', '#F4BE37', 'A PARTIR', 'R$ 22,99', 12);

        // Subline + CTA button below
        ctx.fillStyle = '#F5E4D0';
        ctx.textAlign = 'center';
        ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, W - 180, 2);
        subLines.forEach((line, i) => ctx.fillText(line, W / 2, 1030 + i * 38));

        ctx.fillStyle = '#F4BE37';
        roundedRect(ctx, W / 2 - 240, 1134, 480, 74, 37);
        ctx.fill();
        ctx.fillStyle = '#24140D';
        ctx.textBaseline = 'middle';
        ctx.font = '800 25px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PEÇA NO APP · SEM TAXA', W / 2, 1172);

        ctx.fillStyle = '#FAF6EA';
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillText(`${whatsappText}   ·   ${instagramText}`, W / 2, 1272);
      } else {
        // feed-dark-fartura: Inspired by dark espresso "SABOR QUE SACIA" with 3 overlapping dishes
        ctx.fillStyle = '#1E120D';
        ctx.fillRect(0, 0, W, H);

        // Warm radial spotlight behind dishes
        const grad = ctx.createRadialGradient(720, 580, 60, 720, 580, 620);
        grad.addColorStop(0, 'rgba(240, 180, 30, 0.24)');
        grad.addColorStop(1, 'rgba(240, 180, 30, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Top-right official seal
        if (imgs.logoImg) {
          ctx.beginPath();
          ctx.arc(W - 146, 138, 100, 0, Math.PI * 2);
          ctx.fillStyle = '#FAF6EA';
          ctx.fill();
          ctx.drawImage(imgs.logoImg, W - 234, 50, 176, 176);
        }

        // Signature two-band uniform lockup on top-left
        drawFarofaTwoBandWordmark(ctx, {
          x: 52,
          y: 42,
          width: 688,
          bandHeight: 56,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 10,
          outerBorder: 'rgba(250, 246, 234, 0.28)',
          outerBorderWidth: 3,
          shadow: true,
        });

        // Bold top-left stacked typography
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '400 86px "Anton", sans-serif';
        const lines = wrapText(ctx, hl.toUpperCase(), 640, 3);
        lines.forEach((line, i) => {
          ctx.fillStyle = i % 2 === 0 ? '#FAF6EA' : '#F0B41E';
          ctx.fillText(line, 52, 178 + i * 88);
        });

        // 3 Overlapping circular dish photos across center-right
        drawCircularDish(ctx, imgs.lajeImg, 780, 476, 224, '#F0B41E', 8, 1.06, 0.58);
        drawCircularDish(ctx, imgs.mesaImg, 360, 718, 208, '#FAF6EA', 8, 1.05, 0.56);
        drawCircularDish(ctx, imgs.frangoImg, 770, 868, 206, '#3E482A', 10, 1.12, 0.56);

        // 4 Clean architectural trust pillars on left
        const pillars = [
          'Preparo na hora',
          'Porção generosa',
          'Quentinha no ponto',
          'Entrega no bairro',
        ];
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        pillars.forEach((p, idx) => {
          const py = 468 + idx * 54;
          ctx.fillStyle = '#F0B41E';
          ctx.fillRect(52, py + 8, 12, 12);
          ctx.fillStyle = '#FAF6EA';
          ctx.fillText(p, 78, py);
        });

        // High-contrast WhatsApp conversion box at bottom
        ctx.strokeStyle = '#F0B41E';
        ctx.lineWidth = 4;
        roundedRect(ctx, 48, 1110, W - 96, 184, 20);
        ctx.stroke();

        ctx.fillStyle = '#FAF6EA';
        ctx.textAlign = 'center';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PEÇA AGORA NO WHATSAPP OU NO APP OFICIAL', W / 2, 1136);

        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 62px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, W / 2, 1172);

        ctx.fillStyle = '#D8C7B4';
        ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${instagramText}  ·  ${shortHours}  ·  ${appUrlShort}`, W / 2, 1248);
      }

      return canvas;
    },
    [
      headline,
      subline,
      loadCoreImages,
      storeName,
      whatsappText,
      instagramText,
      addressText,
      shortHours,
      appUrlShort,
    ]
  );

  // ===========================================================================
  // RENDER STATUS / STORIES 9:16 (1080 × 1920 px)
  // ===========================================================================
  const renderStatusCanvas = useCallback(
    async (
      templateId: StatusTemplateId,
      customHeadline?: string,
      customSubline?: string
    ): Promise<HTMLCanvasElement> => {
      await Promise.all([preloadStudioFonts(), preloadFarofaShirtFont()]);
      const imgs = await loadCoreImages();
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Contexto gráfico indisponível.');

      const hl = customHeadline ?? headline;
      const sl = customSubline ?? subline;
      const [brandTop, brandBottom] = splitFarofaBrandLines(storeName);

      if (templateId === 'status-onda') {
        // Inspired by curved wave "Quentinha Deliciosa" — 100% Farofa Suburbana Olive + Mustard + Cream
        ctx.fillStyle = '#3E482A';
        ctx.fillRect(0, 0, W, H);

        // Sweeping Mustard wave behind central photo
        ctx.fillStyle = '#F0B41E';
        ctx.beginPath();
        ctx.moveTo(0, 540);
        ctx.quadraticCurveTo(W / 2, 710, W, 540);
        ctx.lineTo(W, 1340);
        ctx.quadraticCurveTo(W / 2, 1190, 0, 1340);
        ctx.closePath();
        ctx.fill();

        // Top seal + signature uniform two-band wordmark
        if (imgs.logoImg) {
          ctx.beginPath();
          ctx.arc(W / 2, 120, 78, 0, Math.PI * 2);
          ctx.fillStyle = '#FAF6EA';
          ctx.fill();
          ctx.drawImage(imgs.logoImg, W / 2 - 68, 52, 136, 136);
        }

        drawFarofaTwoBandWordmark(ctx, {
          x: 64,
          y: 220,
          width: W - 128,
          bandHeight: 68,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 12,
          outerBorder: 'rgba(250, 246, 234, 0.28)',
          outerBorderWidth: 3,
          shadow: true,
        });

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '800 66px "Fraunces", Georgia, serif';
        const lines = wrapText(ctx, hl, W - 110, 2);
        lines.forEach((line, i) => {
          ctx.fillStyle = i === 0 ? '#FAF6EA' : '#F0B41E';
          ctx.fillText(line, W / 2, 378 + i * 70);
        });

        // Curved ribbon callout
        ctx.fillStyle = '#24140D';
        roundedRect(ctx, 84, 514, W - 168, 60, 30);
        ctx.fill();
        ctx.fillStyle = '#F0B41E';
        ctx.textBaseline = 'middle';
        ctx.font = '800 23px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('FEITO NA HORA  ·  TEMPERO DO SUBÚRBIO', W / 2, 545);

        // Giant circular hero dish (Contra-Filé na Laje!)
        drawCircularDish(ctx, imgs.lajeImg, W / 2, 926, 368, '#FAF6EA', 18, 1.05, 0.56);

        // Subline + 2 clean highlight boxes
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, W - 160, 2);
        subLines.forEach((line, i) => ctx.fillText(line, W / 2, 1342 + i * 42));

        // Two symmetrical boxes (A partir de + Horário)
        const boxY = 1462;
        [
          { k: 'PRATOS A PARTIR DE', v: 'R$ 19,99' },
          { k: 'ATENDIMENTO', v: '10H ÀS 15H' },
        ].forEach((b, idx) => {
          const bx = idx === 0 ? 64 : W / 2 + 16;
          const bw = W / 2 - 80;
          ctx.fillStyle = '#24140D';
          roundedRect(ctx, bx, boxY, bw, 134, 18);
          ctx.fill();
          ctx.strokeStyle = '#F0B41E';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = '#F0B41E';
          ctx.textAlign = 'center';
          ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(b.k, bx + bw / 2, boxY + 26);
          ctx.fillStyle = '#FAF6EA';
          ctx.font = '800 48px "JetBrains Mono", monospace';
          ctx.fillText(b.v, bx + bw / 2, boxY + 62);
        });

        // Bottom contact band
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 1656, W, H - 1656);
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 44px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, W / 2, 1702);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${instagramText}  ·  ${appUrlShort}`, W / 2, 1774);
        ctx.fillStyle = '#D8C7B4';
        ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(addressText.slice(0, 62), W / 2, 1828);
      } else if (templateId === 'status-entrega') {
        // Full-bleed emotional documentary community photo (Hands delivering lunchbox!)
        if (imgs.maosImg) {
          drawCover(ctx, imgs.maosImg, 0, 0, W, H, 1.04, 0.5, 0.5);
        }

        // Measured top & bottom Espresso contrast scrims (4.5:1+ contrast)
        const topScrim = ctx.createLinearGradient(0, 0, 0, 580);
        topScrim.addColorStop(0, 'rgba(24, 13, 8, 0.88)');
        topScrim.addColorStop(1, 'rgba(24, 13, 8, 0)');
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, W, 580);

        const botScrim = ctx.createLinearGradient(0, 1220, 0, H);
        botScrim.addColorStop(0, 'rgba(24, 13, 8, 0)');
        botScrim.addColorStop(0.42, 'rgba(24, 13, 8, 0.86)');
        botScrim.addColorStop(1, 'rgba(24, 13, 8, 0.96)');
        ctx.fillStyle = botScrim;
        ctx.fillRect(0, 1220, W, H - 1220);

        // Top seal & signature two-band uniform wordmark
        if (imgs.logoImg) {
          ctx.beginPath();
          ctx.arc(138, 134, 72, 0, Math.PI * 2);
          ctx.fillStyle = '#FAF6EA';
          ctx.fill();
          ctx.drawImage(imgs.logoImg, 74, 70, 128, 128);
        }
        drawFarofaTwoBandWordmark(ctx, {
          x: 228,
          y: 66,
          width: W - 292,
          bandHeight: 68,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 10,
          outerBorder: 'rgba(250, 246, 234, 0.30)',
          outerBorderWidth: 3,
          shadow: true,
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F0B41E';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${storeSubtitle}  ·  ${shortHours.toUpperCase()}`, 232, 214);

        // Bottom bold display statement
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('COMUNIDADE · JACAREZINHO · RIO DE JANEIRO', 64, 1380);

        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 84px "Bricolage Grotesque", sans-serif';
        const lines = wrapText(ctx, hl, W - 128, 3);
        let yC = 1426;
        lines.forEach((l) => {
          ctx.fillText(l, 64, yC);
          yC += 90;
        });

        ctx.fillStyle = '#E8D8C6';
        ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, W - 128, 2);
        subLines.forEach((l, i) => ctx.fillText(l, 64, yC + 14 + i * 38));

        // Bottom CTA strip
        ctx.fillStyle = '#F0B41E';
        roundedRect(ctx, 64, 1748, W - 128, 100, 16);
        ctx.fill();
        ctx.fillStyle = '#24140D';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 32px "JetBrains Mono", monospace';
        ctx.fillText(`WHATSAPP ${whatsappText}  ·  ${instagramText}`, W / 2, 1798);
      } else if (templateId === 'status-menu') {
        // Quick Status Menu 9:16 with real prices + 2 vertical macro shots
        ctx.fillStyle = '#FAF6EA';
        ctx.fillRect(0, 0, W, H);

        // Full-width uniform two-band banner at top
        drawFarofaTwoBandWordmark(ctx, {
          x: 0,
          y: 0,
          width: W,
          bandHeight: 72,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 0,
        });

        ctx.fillStyle = '#3E482A';
        ctx.fillRect(0, 144, W, 174);

        if (imgs.logoImg) {
          ctx.beginPath();
          ctx.arc(136, 231, 66, 0, Math.PI * 2);
          ctx.fillStyle = '#FAF6EA';
          ctx.fill();
          ctx.drawImage(imgs.logoImg, 78, 173, 116, 116);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`ATENDIMENTO · ${shortHours.toUpperCase()}`, 228, 176);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '400 76px "Anton", sans-serif';
        ctx.fillText(hl.toUpperCase().slice(0, 24), 228, 210);

        // Two crisp side-by-side editorial photos
        const photoY = 346;
        const photoW = 462;
        const photoH = 380;
        [imgs.macroImg, imgs.peixeImg].forEach((img, idx) => {
          const px = 64 + idx * (photoW + 28);
          ctx.save();
          roundedRect(ctx, px, photoY, photoW, photoH, 20);
          ctx.clip();
          if (img) drawCover(ctx, img, px, photoY, photoW, photoH, 1.06, 0.5, 0.56);
          ctx.restore();
        });

        // Real 6-dish price board
        const listY = 772;
        const items = REAL_MENU_ITEMS.slice(0, 6);
        items.forEach((dish, idx) => {
          const ry = listY + idx * 124;
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, 64, ry, W - 128, 104, 16);
          ctx.fill();
          ctx.strokeStyle = 'rgba(36,20,13,0.14)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#24140D';
          ctx.font = '800 30px "Bricolage Grotesque", sans-serif';
          ctx.fillText(dish.name, 96, ry + 40);
          ctx.fillStyle = '#5C4335';
          ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('Arroz, feijão e guarnição à escolha', 96, ry + 74);

          ctx.fillStyle = '#3E482A';
          roundedRect(ctx, W - 266, ry + 20, 174, 64, 10);
          ctx.fill();
          ctx.fillStyle = '#F0B41E';
          ctx.textAlign = 'center';
          ctx.font = '800 28px "JetBrains Mono", monospace';
          ctx.fillText(formatBRL(dish.price), W - 179, ry + 53);
        });

        // Bottom conversion bar
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 1570, W, H - 1570);
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, 1570, W, 10);

        if (imgs.qrImg) {
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, W - 262, 1618, 204, 204, 14);
          ctx.fill();
          ctx.drawImage(imgs.qrImg, W - 248, 1632, 176, 176);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PEÇA DIRETO NO APP OU WHATSAPP', 64, 1624);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 50px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 64, 1670);
        ctx.fillStyle = '#DFCBB4';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(appUrlShort, 64, 1742);
        ctx.fillText(`${instagramText}  ·  Jacarezinho`, 64, 1786);
      } else if (templateId === 'status-app') {
        // status-app: Vertical Mustard + Floating Smartphone + QR Code
        ctx.fillStyle = '#F0B41E';
        ctx.fillRect(0, 0, W, H);

        // Giant Cream circle behind phone
        ctx.fillStyle = '#FAF6EA';
        ctx.beginPath();
        ctx.arc(W / 2, 1010, 440, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#24140D';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Full-width signature uniform two-band banner across top
        drawFarofaTwoBandWordmark(ctx, {
          x: 0,
          y: 0,
          width: W,
          bandHeight: 74,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'center',
          radius: 0,
          shadow: true,
        });

        // Bold stacked headline
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '400 94px "Anton", sans-serif';
        const lines = wrapText(ctx, hl.toUpperCase(), W - 110, 2);
        lines.forEach((line, i) => {
          ctx.fillStyle = i === 0 ? '#24140D' : '#FAF6EA';
          if (i === 1) {
            const tw = ctx.measureText(line).width + 44;
            ctx.fillStyle = '#24140D';
            roundedRect(ctx, W / 2 - tw / 2, 178 + i * 98 - 6, tw, 102, 14);
            ctx.fill();
            ctx.fillStyle = '#F0B41E';
          }
          ctx.fillText(line, W / 2, 178 + i * 98);
        });

        ctx.fillStyle = '#24140D';
        ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, W - 160, 2);
        subLines.forEach((l, i) => ctx.fillText(l, W / 2, 402 + i * 38));

        // Large Floating Smartphone Mockup
        drawSmartphoneUI(
          ctx,
          W / 2,
          1010,
          500,
          890,
          -3,
          imgs.logoImg,
          imgs.macroImg,
          imgs.lajeImg,
          storeName
        );

        // Bottom Espresso bar with QR
        ctx.fillStyle = '#24140D';
        ctx.fillRect(0, 1554, W, H - 1554);
        if (imgs.qrImg) {
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, 64, 1604, 240, 240, 16);
          ctx.fill();
          ctx.drawImage(imgs.qrImg, 78, 1618, 212, 212);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#F0B41E';
        ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('APONTE A CÂMERA OU CHAME NO ZAP', 344, 1622);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 50px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 344, 1672);
        ctx.fillStyle = '#DFCBB4';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(appUrlShort, 344, 1744);
        ctx.fillText(instagramText, 344, 1790);
      } else if (templateId === 'status-destaques-dupla') {
        // Modelo A (Divulgação): Selo centralizado + Slogan + Dupla de Pratos Reais (2x1) + CTA Verde-Oliva + QR
        ctx.fillStyle = '#FBF7F0';
        ctx.fillRect(0, 0, W, H);

        // Soft warm cream radial halo behind seal
        const halo = ctx.createRadialGradient(W / 2, 228, 24, W / 2, 228, 230);
        halo.addColorStop(0, 'rgba(229, 169, 40, 0.16)');
        halo.addColorStop(1, 'rgba(251, 247, 240, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, 460);

        if (imgs.logoImg) {
          ctx.drawImage(imgs.logoImg, W / 2 - 145, 76, 290, 290);
        }

        // Editorial slogan
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#2D1C15';
        ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapText(ctx, sl, W - 140, 2);
        subLines.forEach((line, i) => ctx.fillText(line, W / 2, 404 + i * 58));

        // Operating hours line
        ctx.fillStyle = '#4F362B';
        ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`Aberto · ${shortHours}`, W / 2, 540);

        // Clean unboxed kicker
        ctx.fillStyle = '#3E482A';
        ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(hl.toUpperCase(), W / 2, 626);

        // Two symmetrical food cards side by side
        const dish1 =
          REAL_MENU_ITEMS.find((i) => i.id === 'contra-file') || REAL_MENU_ITEMS[0];
        const dish2 =
          REAL_MENU_ITEMS.find((i) => i.id === 'frango-a-parmegiana') || REAL_MENU_ITEMS[1];
        const pairCards = [
          {
            title: dish1?.name || 'Contra-Filé',
            price: formatBRL(dish1?.price || 26.99),
            img: imgs.contraCropImg || imgs.lajeImg,
          },
          {
            title: dish2?.name || 'Frango à Parmegiana',
            price: formatBRL(dish2?.price || 25.99),
            img: imgs.parmCropImg || imgs.macroImg,
          },
        ];

        const cardW = 456;
        const cardH = 668;
        const gap = 36;
        const startX = (W - (cardW * 2 + gap)) / 2;
        const cardY = 696;

        pairCards.forEach((card, idx) => {
          const cx = startX + idx * (cardW + gap);
          ctx.save();
          ctx.shadowColor = 'rgba(45, 28, 21, 0.12)';
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, cx, cardY, cardW, cardH, 28);
          ctx.fill();
          ctx.restore();

          // Photo area (top 444px)
          ctx.save();
          roundedRect(ctx, cx, cardY, cardW, 444, 28);
          ctx.clip();
          ctx.fillStyle = '#FAF6EA';
          ctx.fillRect(cx, cardY, cardW, 444);
          if (card.img) {
            drawCover(ctx, card.img, cx, cardY, cardW, 444, 1.04, 0.5, 0.5);
          }
          ctx.restore();

          // Flatten bottom corners of photo area cleanly
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(cx, cardY + 422, cardW, 30);

          // Card hairline border
          ctx.strokeStyle = 'rgba(45, 28, 21, 0.14)';
          ctx.lineWidth = 3;
          roundedRect(ctx, cx, cardY, cardW, cardH, 28);
          ctx.stroke();

          // Title & Price
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#2D1C15';
          ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
          const titleLines = wrapText(ctx, card.title, cardW - 56, 2);
          titleLines.forEach((tl, li) => ctx.fillText(tl, cx + 28, cardY + 468 + li * 42));

          ctx.fillStyle = '#3E482A';
          ctx.font = '800 40px "JetBrains Mono", monospace';
          ctx.fillText(card.price, cx + 28, cardY + 584);
        });

        // Primary Moss Green CTA Bar
        ctx.fillStyle = '#3E482A';
        roundedRect(ctx, startX, 1412, cardW * 2 + gap, 108, 20);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('FAZER PEDIDO AGORA PELO APP', W / 2, 1466);

        // Clean Espresso Footer with QR + WhatsApp + Link
        ctx.fillStyle = '#2D1C15';
        ctx.fillRect(0, 1574, W, H - 1574);
        if (imgs.qrImg) {
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, 64, 1618, 232, 232, 16);
          ctx.fill();
          ctx.drawImage(imgs.qrImg, 78, 1632, 204, 204);
        }
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#E5A928';
        ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('APONTE A CÂMERA OU CHAME NO WHATSAPP', 332, 1632);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 48px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 332, 1682);
        ctx.fillStyle = '#DFCBB4';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(appUrlShort, 332, 1752);
        ctx.fillText(`${instagramText}  ·  ${addressText}`, 332, 1796);
      } else {
        // status-faixas-dupla — Modelo C (Divulgação): Cabeçalho compacto + 2 Fotos Grandes c/ Faixas Ouro-Açafrão e Laranja-Urucum
        ctx.fillStyle = '#FBF7F0';
        ctx.fillRect(0, 0, W, H);

        // Compact 1-line editorial top header
        if (imgs.logoImg) {
          ctx.drawImage(imgs.logoImg, 64, 62, 152, 152);
        }
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#2D1C15';
        ctx.font = '400 72px "Anton", sans-serif';
        ctx.fillText(storeName.toUpperCase(), 242, 76);

        // Live olive dot + operating hours
        ctx.fillStyle = '#3E482A';
        ctx.beginPath();
        ctx.arc(254, 180, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4F362B';
        ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`Aberto · ${shortHours}`, 278, 163);

        // Crisp hairline divider
        ctx.fillStyle = 'rgba(45, 28, 21, 0.14)';
        ctx.fillRect(64, 242, W - 128, 3);

        // Two tall dominant meal cards with harmonized chromatic bands
        const dish1 =
          REAL_MENU_ITEMS.find((i) => i.id === 'contra-file') || REAL_MENU_ITEMS[0];
        const dish2 =
          REAL_MENU_ITEMS.find((i) => i.id === 'frango-a-parmegiana') || REAL_MENU_ITEMS[1];
        const pairCards = [
          {
            title: (dish1?.name || 'Contra-Filé').toUpperCase(),
            price: formatBRL(dish1?.price || 26.99),
            img: imgs.contraCropImg || imgs.lajeImg,
            bandTop: '#EBB436',
            bandBot: '#DF9E1D',
            textColor: '#2D1C15',
            priceColor: 'rgba(45, 28, 21, 0.88)',
          },
          {
            title: (dish2?.name || 'Frango à Parmegiana').toUpperCase(),
            price: formatBRL(dish2?.price || 25.99),
            img: imgs.parmCropImg || imgs.macroImg,
            bandTop: '#BE5C24',
            bandBot: '#AC4E1A',
            textColor: '#FAF6EA',
            priceColor: 'rgba(250, 246, 234, 0.92)',
          },
        ];

        const cardW = 458;
        const cardH = 1020;
        const photoH = 740;
        const gap = 36;
        const startX = (W - (cardW * 2 + gap)) / 2;
        const cardY = 286;

        pairCards.forEach((card, idx) => {
          const cx = startX + idx * (cardW + gap);
          ctx.save();
          ctx.shadowColor = 'rgba(45, 28, 21, 0.16)';
          ctx.shadowBlur = 26;
          ctx.shadowOffsetY = 12;
          roundedRect(ctx, cx, cardY, cardW, cardH, 30);
          ctx.fillStyle = card.bandBot;
          ctx.fill();
          ctx.restore();

          // Clip full card for photo + band
          ctx.save();
          roundedRect(ctx, cx, cardY, cardW, cardH, 30);
          ctx.clip();

          ctx.fillStyle = '#FAF6EA';
          ctx.fillRect(cx, cardY, cardW, photoH);
          if (card.img) {
            drawCover(ctx, card.img, cx, cardY, cardW, photoH, 1.04, 0.5, 0.5);
          }

          // Bottom harmonized band
          const bandGrad = ctx.createLinearGradient(0, cardY + photoH, 0, cardY + cardH);
          bandGrad.addColorStop(0, card.bandTop);
          bandGrad.addColorStop(1, card.bandBot);
          ctx.fillStyle = bandGrad;
          ctx.fillRect(cx, cardY + photoH, cardW, cardH - photoH);

          ctx.fillStyle = 'rgba(45, 28, 21, 0.14)';
          ctx.fillRect(cx, cardY + photoH, cardW, 3);
          ctx.restore();

          // Card border
          ctx.strokeStyle = 'rgba(45, 28, 21, 0.14)';
          ctx.lineWidth = 3;
          roundedRect(ctx, cx, cardY, cardW, cardH, 30);
          ctx.stroke();

          // Title + clean Price (no stray "+")
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = card.textColor;
          ctx.font = '400 44px "Anton", sans-serif';
          const titleLines = wrapText(ctx, card.title, cardW - 44, 2);
          const titleStartY = titleLines.length > 1 ? cardY + photoH + 34 : cardY + photoH + 62;
          titleLines.forEach((tl, li) => ctx.fillText(tl, cx + cardW / 2, titleStartY + li * 52));

          ctx.fillStyle = card.priceColor;
          ctx.font = '800 42px "JetBrains Mono", monospace';
          ctx.fillText(card.price, cx + cardW / 2, cardY + cardH - 86);
        });

        // Short appetizing cue below cards
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#4F362B';
        ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(sl, W / 2, 1346);

        // Primary Moss Green CTA Bar
        ctx.fillStyle = '#3E482A';
        roundedRect(ctx, startX, 1418, cardW * 2 + gap, 108, 20);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('VER CARDÁPIO E PEDIR', W / 2, 1472);

        // Clean Espresso Footer with QR + WhatsApp + Link
        ctx.fillStyle = '#2D1C15';
        ctx.fillRect(0, 1574, W, H - 1574);
        if (imgs.qrImg) {
          ctx.fillStyle = '#FFFFFF';
          roundedRect(ctx, 64, 1618, 232, 232, 16);
          ctx.fill();
          ctx.drawImage(imgs.qrImg, 78, 1632, 204, 204);
        }
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#E5A928';
        ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(hl.toUpperCase(), 332, 1632);
        ctx.fillStyle = '#FAF6EA';
        ctx.font = '800 48px "JetBrains Mono", monospace';
        ctx.fillText(whatsappText, 332, 1682);
        ctx.fillStyle = '#DFCBB4';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(appUrlShort, 332, 1752);
        ctx.fillText(`${instagramText}  ·  ${addressText}`, 332, 1796);
      }

      return canvas;
    },
    [
      headline,
      subline,
      loadCoreImages,
      storeName,
      storeSubtitle,
      whatsappText,
      instagramText,
      addressText,
      shortHours,
      appUrlShort,
    ]
  );

  // ===========================================================================
  // RENDER BUSINESS CARD (90 × 50 mm @ 300 DPI = 1063 × 591 px) FRONT & BACK
  // ===========================================================================
  const renderBusinessCardCanvas = useCallback(
    async (
      modelId: BusinessCardModelId,
      side: 'front' | 'back'
    ): Promise<HTMLCanvasElement> => {
      await Promise.all([preloadStudioFonts(), preloadFarofaShirtFont()]);
      const imgs = await loadCoreImages();
      const W = 1063;
      const H = 591;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Contexto gráfico indisponível.');

      const [brandTop, brandBottom] = splitFarofaBrandLines(storeName);

      if (side === 'front') {
        if (modelId === 'card-oliva') {
          ctx.fillStyle = '#3E482A';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#F0B41E';
          ctx.fillRect(0, H - 24, W, 24);
          ctx.fillStyle = '#B5532A';
          ctx.fillRect(0, H - 32, W, 8);

          if (imgs.logoImg) {
            ctx.beginPath();
            ctx.arc(210, H / 2 - 10, 146, 0, Math.PI * 2);
            ctx.fillStyle = '#FAF6EA';
            ctx.fill();
            ctx.drawImage(imgs.logoImg, 210 - 130, H / 2 - 10 - 130, 260, 260);
          }

          drawFarofaTwoBandWordmark(ctx, {
            x: 392,
            y: 96,
            width: 622,
            bandHeight: 78,
            topText: brandTop,
            bottomText: brandBottom,
            align: 'left',
            radius: 8,
            outerBorder: 'rgba(250, 246, 234, 0.30)',
            outerBorderWidth: 3,
            shadow: true,
          });

          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#F0B41E';
          ctx.font = '800 23px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(storeSubtitle, 396, 282);

          ctx.fillStyle = '#DFDACB';
          ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
          const subLines = wrapText(ctx, headline, 600, 2);
          subLines.forEach((l, i) => ctx.fillText(l, 396, 330 + i * 32));

          ctx.fillStyle = '#FAF6EA';
          ctx.font = '700 22px "JetBrains Mono", monospace';
          ctx.fillText(`${shortHours}  ·  ${whatsappText}`, 396, 446);
        } else if (modelId === 'card-mostarda') {
          ctx.fillStyle = '#F0B41E';
          ctx.fillRect(0, 0, W, H);

          // Angled photo panel on right
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(724, 0);
          ctx.lineTo(W, 0);
          ctx.lineTo(W, H);
          ctx.lineTo(624, H);
          ctx.closePath();
          ctx.clip();
          if (imgs.lajeImg) {
            drawCover(ctx, imgs.lajeImg, 600, 0, 480, H, 1.08, 0.52, 0.58);
          }
          ctx.restore();

          // Crisp Espresso divider line
          ctx.strokeStyle = '#24140D';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(724, 0);
          ctx.lineTo(624, H);
          ctx.stroke();

          // Top-left seal + subtitle
          if (imgs.logoImg) {
            ctx.beginPath();
            ctx.arc(118, 102, 66, 0, Math.PI * 2);
            ctx.fillStyle = '#FAF6EA';
            ctx.fill();
            ctx.drawImage(imgs.logoImg, 58, 42, 120, 120);
          }

          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#3E482A';
          ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(storeSubtitle, 204, 68);
          ctx.fillStyle = '#24140D';
          ctx.font = '700 19px "JetBrains Mono", monospace';
          ctx.fillText(shortHours, 204, 104);

          // Commanding two-band uniform lockup across left half
          drawFarofaTwoBandWordmark(ctx, {
            x: 48,
            y: 196,
            width: 584,
            bandHeight: 82,
            topText: brandTop,
            bottomText: brandBottom,
            align: 'left',
            radius: 8,
            outerBorder: 'rgba(45, 28, 21, 0.36)',
            outerBorderWidth: 3,
            shadow: true,
          });

          ctx.fillStyle = '#24140D';
          ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(headline.slice(0, 42), 52, 396);

          ctx.fillStyle = '#24140D';
          ctx.font = '800 28px "JetBrains Mono", monospace';
          ctx.fillText(whatsappText, 52, 456);
        } else {
          // card-creme
          ctx.fillStyle = '#FAF6EA';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#9E3A1E';
          ctx.fillRect(0, 0, W, 18);
          ctx.fillStyle = '#3E482A';
          ctx.fillRect(0, H - 16, W, 16);

          if (imgs.logoImg) {
            ctx.drawImage(imgs.logoImg, W / 2 - 80, 34, 160, 160);
          }

          drawFarofaTwoBandWordmark(ctx, {
            x: 78,
            y: 212,
            width: W - 156,
            bandHeight: 76,
            topText: brandTop,
            bottomText: brandBottom,
            align: 'center',
            radius: 8,
            shadow: true,
          });

          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#9E3A1E';
          ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(`${storeSubtitle}  ·  JACAREZINHO · RJ`, W / 2, 388);

          ctx.fillStyle = '#5C4335';
          ctx.font = 'italic 600 24px "Fraunces", Georgia, serif';
          ctx.fillText(headline, W / 2, 434);

          ctx.fillStyle = '#3E482A';
          ctx.font = '700 21px "JetBrains Mono", monospace';
          ctx.fillText(`${shortHours}  ·  ${whatsappText}`, W / 2, 494);
        }
      } else {
        // BACK SIDE (Scannable QR Code + Official Channels + Compact Two-Band Header + Optional 6-Stamp Loyalty Grid)
        const darkBack = modelId === 'card-mostarda';
        ctx.fillStyle = darkBack ? '#24140D' : '#FAF6EA';
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = modelId === 'card-creme' ? '#9E3A1E' : '#F0B41E';
        ctx.fillRect(0, 0, W, 14);

        const ink = darkBack ? '#FAF6EA' : '#24140D';
        const muted = darkBack ? '#DFCBB4' : '#5C4335';
        const accent = darkBack ? '#F0B41E' : '#3E482A';

        // Right QR Box
        const qrSize = 310;
        const qrX = W - qrSize - 56;
        const qrY = 92;
        ctx.fillStyle = '#FFFFFF';
        roundedRect(ctx, qrX, qrY, qrSize, qrSize, 14);
        ctx.fill();
        ctx.strokeStyle = darkBack ? 'rgba(240,180,30,0.4)' : 'rgba(36,20,13,0.16)';
        ctx.lineWidth = 3;
        ctx.stroke();
        if (imgs.qrImg) {
          ctx.drawImage(imgs.qrImg, qrX + 18, qrY + 18, qrSize - 36, qrSize - 36);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = accent;
        ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PEÇA DIRETO NO APP', qrX + qrSize / 2, qrY + qrSize + 18);
        ctx.fillStyle = muted;
        ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Sem instalar nada · sem taxa', qrX + qrSize / 2, qrY + qrSize + 44);

        // Left Info Column topped by signature compact two-band uniform stripes
        const infoMaxW = qrX - 96;
        drawFarofaTwoBandWordmark(ctx, {
          x: 56,
          y: 40,
          width: infoMaxW,
          bandHeight: 36,
          topText: brandTop,
          bottomText: brandBottom,
          align: 'left',
          radius: 6,
          outerBorder: darkBack ? 'rgba(250, 246, 234, 0.28)' : 'rgba(45, 28, 21, 0.22)',
          outerBorderWidth: 2,
        });

        ctx.textAlign = 'left';
        const fields = [
          { k: 'WHATSAPP', v: whatsappText, mono: true },
          { k: 'INSTAGRAM', v: instagramText, mono: false },
          { k: 'APLICATIVO', v: appUrlShort, mono: true },
          { k: 'ENDEREÇO', v: addressText, mono: false },
        ];

        let fy = 132;
        fields.forEach((f) => {
          ctx.fillStyle = accent;
          ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(f.k, 56, fy);
          ctx.fillStyle = ink;
          ctx.font = f.mono
            ? '700 22px "JetBrains Mono", monospace'
            : '600 19px "Plus Jakarta Sans", sans-serif';
          const wrapped = wrapText(ctx, f.v, infoMaxW, 2);
          wrapped.forEach((line, idx) => ctx.fillText(line, 56, fy + 20 + idx * 24));
          fy += 20 + wrapped.length * 24 + 14;
        });

        if (cardLoyaltyBack) {
          // Compact 6-stamp loyalty bar at bottom-left
          const ly = H - 102;
          ctx.fillStyle = accent;
          ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('CARTÃO FIDELIDADE · 6 PEDIDOS = ACOMPANHAMENTO CORTESIA', 56, ly - 24);
          for (let i = 0; i < 6; i += 1) {
            const cxDot = 84 + i * 86;
            ctx.beginPath();
            ctx.arc(cxDot, ly + 26, 26, 0, Math.PI * 2);
            ctx.strokeStyle = accent;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = muted;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '700 18px "JetBrains Mono", monospace';
            ctx.fillText(String(i + 1), cxDot, ly + 27);
          }
        } else {
          ctx.fillStyle = muted;
          ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(shortHours, 56, H - 58);
        }
      }

      return canvas;
    },
    [
      loadCoreImages,
      storeName,
      storeSubtitle,
      headline,
      shortHours,
      whatsappText,
      instagramText,
      appUrlShort,
      addressText,
      cardLoyaltyBack,
    ]
  );

  // Live Preview Generator
  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    const timer = window.setTimeout(() => {
      if (mode === 'feed') {
        void renderFeedCanvas(feedTemplate)
          .then((canvas) => {
            if (cancelled) return;
            setPreviewPrimaryUrl(canvas.toDataURL('image/jpeg', 0.92));
            setPreviewBackUrl('');
            setRendering(false);
          })
          .catch(() => {
            if (!cancelled) setRendering(false);
          });
      } else if (mode === 'status') {
        void renderStatusCanvas(statusTemplate)
          .then((canvas) => {
            if (cancelled) return;
            setPreviewPrimaryUrl(canvas.toDataURL('image/jpeg', 0.92));
            setPreviewBackUrl('');
            setRendering(false);
          })
          .catch(() => {
            if (!cancelled) setRendering(false);
          });
      } else {
        void Promise.all([
          renderBusinessCardCanvas(cardModel, 'front'),
          renderBusinessCardCanvas(cardModel, 'back'),
        ])
          .then(([frontCanvas, backCanvas]) => {
            if (cancelled) return;
            setPreviewPrimaryUrl(frontCanvas.toDataURL('image/png'));
            setPreviewBackUrl(backCanvas.toDataURL('image/png'));
            setRendering(false);
          })
          .catch(() => {
            if (!cancelled) setRendering(false);
          });
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    mode,
    feedTemplate,
    statusTemplate,
    cardModel,
    renderFeedCanvas,
    renderStatusCanvas,
    renderBusinessCardCanvas,
  ]);

  useEffect(() => {
    if (!viewerImage) return;
    const unlockScroll = lockBodyScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [viewerImage]);

  const triggerDownload = (dataUrl: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadActive = async () => {
    setExporting(true);
    try {
      if (mode === 'feed') {
        const canvas = await renderFeedCanvas(feedTemplate);
        triggerDownload(
          canvas.toDataURL('image/jpeg', 0.95),
          `farofa-suburbana-${feedTemplate}-1080x1350.jpg`
        );
        onFeedback?.({
          type: 'ok',
          text: 'Post 1080×1350 (4:5 Feed) baixado em alta definição.',
        });
      } else if (mode === 'status') {
        const canvas = await renderStatusCanvas(statusTemplate);
        triggerDownload(
          canvas.toDataURL('image/jpeg', 0.95),
          `farofa-suburbana-${statusTemplate}-1080x1920.jpg`
        );
        onFeedback?.({
          type: 'ok',
          text: 'Arte 1080×1920 (Status/Stories) baixada em alta definição.',
        });
      } else {
        const frontCanvas = await renderBusinessCardCanvas(cardModel, 'front');
        const backCanvas = await renderBusinessCardCanvas(cardModel, 'back');
        triggerDownload(
          frontCanvas.toDataURL('image/png'),
          `farofa-suburbana-cartao-${cardModel}-frente-90x50mm.png`
        );
        await new Promise((r) => window.setTimeout(r, 220));
        triggerDownload(
          backCanvas.toDataURL('image/png'),
          `farofa-suburbana-cartao-${cardModel}-verso-90x50mm.png`
        );
        onFeedback?.({
          type: 'ok',
          text: 'Frente e Verso do Cartão de Visita (90×50 mm · 300 DPI) baixados em PNG.',
        });
      }
    } catch {
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível exportar agora. Tente novamente.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadBatch = async () => {
    setExporting(true);
    try {
      if (mode === 'feed') {
        for (const t of FEED_TEMPLATES) {
          const canvas = await renderFeedCanvas(t.id, t.headline, t.subline);
          triggerDownload(
            canvas.toDataURL('image/jpeg', 0.95),
            `farofa-suburbana-${t.id}-1080x1350.jpg`
          );
          await new Promise((r) => window.setTimeout(r, 240));
        }
        onFeedback?.({
          type: 'ok',
          text: 'Todas as 6 artes de Feed (1080×1350) foram exportadas.',
        });
      } else if (mode === 'status') {
        for (const t of STATUS_TEMPLATES) {
          const canvas = await renderStatusCanvas(t.id, t.headline, t.subline);
          triggerDownload(
            canvas.toDataURL('image/jpeg', 0.95),
            `farofa-suburbana-${t.id}-1080x1920.jpg`
          );
          await new Promise((r) => window.setTimeout(r, 240));
        }
        onFeedback?.({
          type: 'ok',
          text: 'Todas as 4 artes de Status/Stories (1080×1920) foram exportadas.',
        });
      } else {
        // Export A4 Print Sheet with 10 Business Cards (2×5 grid + crop marks) Front & Back!
        const frontCard = await renderBusinessCardCanvas(cardModel, 'front');
        const backCard = await renderBusinessCardCanvas(cardModel, 'back');

        const buildA4Sheet = (cardImg: HTMLCanvasElement, label: string): HTMLCanvasElement => {
          const sheet = document.createElement('canvas');
          sheet.width = 2480;
          sheet.height = 3508;
          const sCtx = sheet.getContext('2d');
          if (!sCtx) throw new Error('Falha ao montar folha A4.');
          sCtx.fillStyle = '#FFFFFF';
          sCtx.fillRect(0, 0, sheet.width, sheet.height);

          const cardW = 1063;
          const cardH = 591;
          const cols = 2;
          const rows = 5;
          const gap = 0; // Edge-to-edge professional guillotine imposition
          const startX = Math.round((sheet.width - cols * cardW) / 2);
          const startY = Math.round((sheet.height - rows * cardH) / 2);

          for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1) {
              const x = startX + c * (cardW + gap);
              const y = startY + r * (cardH + gap);
              sCtx.drawImage(cardImg, x, y, cardW, cardH);
            }
          }

          // Crisp Graphic Crop Marks outside the 2×5 grid
          sCtx.strokeStyle = '#111111';
          sCtx.lineWidth = 2;
          const markLen = 44;
          const markGap = 14;
          for (let c = 0; c <= cols; c += 1) {
            const x = startX + c * cardW;
            sCtx.beginPath();
            sCtx.moveTo(x, startY - markGap - markLen);
            sCtx.lineTo(x, startY - markGap);
            sCtx.moveTo(x, startY + rows * cardH + markGap);
            sCtx.lineTo(x, startY + rows * cardH + markGap + markLen);
            sCtx.stroke();
          }
          for (let r = 0; r <= rows; r += 1) {
            const y = startY + r * cardH;
            sCtx.beginPath();
            sCtx.moveTo(startX - markGap - markLen, y);
            sCtx.lineTo(startX - markGap, y);
            sCtx.moveTo(startX + cols * cardW + markGap, y);
            sCtx.lineTo(startX + cols * cardW + markGap + markLen, y);
            sCtx.stroke();
          }

          sCtx.fillStyle = '#555555';
          sCtx.textAlign = 'center';
          sCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
          sCtx.fillText(
            `FAROFA SUBURBANA · FOLHA A4 PARA GRÁFICA (10 CARTÕES 90×50 MM · 300 DPI) · ${label}`,
            sheet.width / 2,
            startY + rows * cardH + 110
          );

          return sheet;
        };

        const frontSheet = buildA4Sheet(frontCard, 'FRENTE');
        const backSheet = buildA4Sheet(backCard, 'VERSO');
        triggerDownload(
          frontSheet.toDataURL('image/png'),
          `farofa-suburbana-folha-a4-10-cartoes-${cardModel}-FRENTE.png`
        );
        await new Promise((r) => window.setTimeout(r, 260));
        triggerDownload(
          backSheet.toDataURL('image/png'),
          `farofa-suburbana-folha-a4-10-cartoes-${cardModel}-VERSO.png`
        );
        onFeedback?.({
          type: 'ok',
          text: 'Folhas A4 Frente e Verso (10 cartões 90×50 mm com marcas de corte, 300 DPI) prontas para gráfica!',
        });
      }
    } catch {
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível exportar o pacote agora. Tente novamente.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleShareActive = async () => {
    if (!previewPrimaryUrl) return;
    setExporting(true);
    try {
      const res = await fetch(previewPrimaryUrl);
      const blob = await res.blob();
      const fileName =
        mode === 'feed'
          ? `farofa-${feedTemplate}.jpg`
          : mode === 'status'
            ? `farofa-${statusTemplate}.jpg`
            : `farofa-cartao-${cardModel}-frente.png`;
      const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `${storeName} — Divulgação`,
          text: `${headline} · ${whatsappText} · ${instagramText}`,
          files: [file],
        });
      } else {
        triggerDownload(previewPrimaryUrl, fileName);
      }
    } catch {
      // ignore cancel
    } finally {
      setExporting(false);
    }
  };

  const viewerWidthClass =
    viewerZoom === 'fit'
      ? 'max-w-full max-h-[calc(100dvh-118px)] w-auto h-auto object-contain'
      : viewerZoom === '100'
        ? 'w-[760px] sm:w-[920px] max-w-none h-auto'
        : 'w-[1140px] sm:w-[1380px] max-w-none h-auto';

  return (
    <section className="space-y-2.5 font-brand-sans">
      {/* Compact 1-Line Header + Format Switcher */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#F2EAE0]/90 border border-[#2D1C15]/10">
          {(
            [
              { id: 'feed', label: 'Feed 4:5', count: '6' },
              { id: 'status', label: 'Status 9:16', count: '6' },
              { id: 'cartao', label: 'Cartão 90×50', count: '3' },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchMode(tab.id)}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'text-[#2D1C15]/80 hover:bg-[#FFFFFF]/80'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-price tabular-nums text-[11px] opacity-80">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={exporting || !previewPrimaryUrl}
            onClick={() => void handleShareActive()}
            className="adm-btn adm-btn-secondary"
          >
            <Share2 className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Enviar</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadBatch()}
            className="adm-btn adm-btn-secondary"
          >
            {mode === 'cartao' ? (
              <Printer className="w-3.5 h-3.5 text-[#3E482A]" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#3E482A]" />
            )}
            <span>
              {mode === 'feed'
                ? 'Baixar 6'
                : mode === 'status'
                  ? 'Baixar 6'
                  : 'Folha A4 (10)'}
            </span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadActive()}
            className="adm-btn adm-btn-primary"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {exporting
                ? 'Exportando...'
                : mode === 'cartao'
                  ? 'Frente + Verso'
                  : 'Baixar Arte'}
            </span>
          </button>
        </div>
      </div>

      {/* Compact Symmetrical Template Tiles */}
      {mode === 'feed' && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          {FEED_TEMPLATES.map((t, idx) => {
            const active = feedTemplate === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectFeedTemplate(t)}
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
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#2D1C15] truncate">{t.label}</p>
                    <p className="text-[10.5px] text-[#6B4D3E] truncate">{t.vibe}</p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-1 shrink-0" aria-hidden="true">
                  {t.swatchClasses.map((bg) => (
                    <span
                      key={bg}
                      className={`w-2.5 h-2.5 rounded-full border border-[#2D1C15]/25 ${bg}`}
                    />
                  ))}
                  {active && <Check className="w-3.5 h-3.5 text-[#3E482A] ml-0.5" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {mode === 'status' && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          {STATUS_TEMPLATES.map((t, idx) => {
            const active = statusTemplate === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectStatusTemplate(t)}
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
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#2D1C15] truncate">{t.label}</p>
                    <p className="text-[10.5px] text-[#6B4D3E] truncate">{t.vibe}</p>
                  </div>
                </div>
                {active && <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {mode === 'cartao' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {CARD_MODELS.map((t, idx) => {
            const active = cardModel === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectCardModel(t)}
                className={`text-left rounded-2xl border px-3 py-2 transition-colors flex items-center justify-between gap-2 min-w-0 ${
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
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#2D1C15] truncate">{t.label}</p>
                    <p className="text-[10.5px] text-[#6B4D3E] truncate">{t.vibe}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  {t.swatchClasses.map((bg) => (
                    <span
                      key={bg}
                      className={`w-2.5 h-2.5 rounded-full border border-[#2D1C15]/25 ${bg}`}
                    />
                  ))}
                  {active && <Check className="w-3.5 h-3.5 text-[#3E482A] ml-0.5" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Workspace: Live Preview First on Mobile + Clean Quick Text Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="order-2 xl:order-1 xl:col-span-5 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3.5">
          <div className="space-y-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C4335]">
              Personalizar Texto desta Arte
            </span>
            <div>
              <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                {mode === 'cartao' ? 'Frase na Frente do Cartão' : 'Chamada Principal'}
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={70}
                className="w-full min-h-[36px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
              />
            </div>

            {mode !== 'cartao' && (
              <div>
                <label className="block text-[11px] font-medium text-[#6B4D3E] mb-1">
                  Subtítulo / Detalhe
                </label>
                <textarea
                  rows={2}
                  value={subline}
                  onChange={(e) => setSubline(e.target.value)}
                  maxLength={120}
                  className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
              </div>
            )}

            {mode === 'cartao' && (
              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#2D1C15] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={cardLoyaltyBack}
                  onChange={(e) => setCardLoyaltyBack(e.target.checked)}
                  className="rounded border-[#2D1C15]/25 text-[#3E482A] focus:ring-[#3E482A]"
                />
                <span>Incluir 6 selos de fidelidade no verso do cartão</span>
              </label>
            )}
          </div>

          <div className="pt-3 border-t border-[#2D1C15]/10 space-y-1.5 text-[11px] text-[#6B4D3E]">
            <p>
              <strong className="text-[#2D1C15]">Dados preenchidos automaticamente:</strong>{' '}
              {whatsappText} · {instagramText} · {shortHours}
            </p>
            {mode === 'cartao' ? (
              <p>
                <strong className="text-[#2D1C15]">Dica de gráfica:</strong> use o botão{' '}
                <strong>Folha A4 (10 Cartões)</strong> para baixar Frente e Verso prontos com marcas de corte em 300 DPI. Peça <strong>Couchê 300g fosco</strong> frente e verso.
              </p>
            ) : (
              <p>
                <strong className="text-[#2D1C15]">Pronto para publicar:</strong> todas as peças respeitam a paleta oficial do Farofa Suburbana, com preços e pratos puxados direto do seu cardápio.
              </p>
            )}
          </div>
        </div>

        {/* Right Live Preview Column */}
        <div className="order-1 xl:order-2 xl:col-span-7 flex flex-col items-center space-y-3">
          {mode !== 'cartao' ? (
            <div className="w-full max-w-[520px] space-y-2">
              <div className="flex items-center justify-between gap-2 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg px-3 py-2">
                <span className="text-[11px] font-medium text-[#5C4335]">
                  {mode === 'feed'
                    ? 'Feed 4:5 (1080 × 1350 px)'
                    : 'Status / Stories 9:16 (1080 × 1920 px)'}
                </span>
                <button
                  type="button"
                  disabled={!previewPrimaryUrl}
                  onClick={() => {
                    setViewerZoom('fit');
                    setViewerImage({
                      src: previewPrimaryUrl,
                      title:
                        mode === 'feed'
                          ? 'Arte Feed 1080×1350 — Farofa Suburbana'
                          : 'Arte Status 1080×1920 — Farofa Suburbana',
                    });
                  }}
                  className="adm-btn adm-btn-secondary shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Ampliar</span>
                </button>
              </div>

              <div className="bg-[#FAF6EA] border border-[#2D1C15]/16 shadow-[0_12px_36px_rgba(45,28,21,0.14)] relative">
                {previewPrimaryUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      setViewerZoom('fit');
                      setViewerImage({
                        src: previewPrimaryUrl,
                        title:
                          mode === 'feed'
                            ? 'Arte Feed 1080×1350 — Farofa Suburbana'
                            : 'Arte Status 1080×1920 — Farofa Suburbana',
                      });
                    }}
                    className="block w-full cursor-zoom-in"
                  >
                    <img
                      src={previewPrimaryUrl}
                      alt="Prévia da arte de divulgação Farofa Suburbana"
                      className="block w-full h-auto rounded-none select-none"
                    />
                  </button>
                ) : (
                  <div
                    className={`w-full flex items-center justify-center text-xs text-[#6B4D3E] ${
                      mode === 'feed' ? 'aspect-[4/5]' : 'aspect-[9/16]'
                    }`}
                  >
                    Montando arte em alta definição...
                  </div>
                )}

                {rendering && previewPrimaryUrl && (
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded bg-[#2D1C15]/85 text-[#FAF6EA] text-[11px] font-medium pointer-events-none">
                    Atualizando...
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full max-w-[600px] space-y-3">
              {[
                { label: 'Frente do Cartão · 90 × 50 mm (300 DPI)', url: previewPrimaryUrl },
                { label: 'Verso do Cartão · QR Code + Canais (300 DPI)', url: previewBackUrl },
              ].map((side) => (
                <div key={side.label} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg px-3 py-1.5">
                    <span className="text-[11px] font-semibold text-[#5C4335]">{side.label}</span>
                    <button
                      type="button"
                      disabled={!side.url}
                      onClick={() => {
                        setViewerZoom('fit');
                        setViewerImage({ src: side.url, title: side.label });
                      }}
                      className="text-[11px] font-semibold text-[#3E482A] hover:underline inline-flex items-center gap-1"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Ampliar</span>
                    </button>
                  </div>
                  <div className="bg-[#FFFFFF] border border-[#2D1C15]/18 shadow-[0_10px_28px_rgba(45,28,21,0.12)] overflow-hidden">
                    {side.url ? (
                      <img
                        src={side.url}
                        alt={side.label}
                        className="block w-full h-auto rounded-none select-none"
                      />
                    ) : (
                      <div className="w-full aspect-[90/50] flex items-center justify-center text-xs text-[#6B4D3E]">
                        Montando cartão em 300 DPI...
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Scrollable Zoom Viewer (Mobile-Safe Pinned Close Button) */}
      {viewerImage &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={viewerImage.title}
            onClick={(e) => {
              if (e.target === e.currentTarget) setViewerImage(null);
            }}
            className="fixed inset-0 z-[150] bg-[#1A100B]/95 flex flex-col"
          >
            <div className="shrink-0 bg-[#FFFFFF] border-b border-[#2D1C15]/16 px-3 sm:px-4 py-2 space-y-2">
              <div className="flex items-center justify-between gap-2 w-full">
                <p className="text-xs sm:text-sm font-bold text-[#2D1C15] truncate flex-1">
                  {viewerImage.title}
                </p>
                <button
                  type="button"
                  onClick={() => setViewerImage(null)}
                  aria-label="Fechar"
                  className="min-h-[36px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span>Fechar</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 w-full">
                <div className="inline-flex items-center p-0.5 rounded-md bg-[#F2EAE0] border border-[#2D1C15]/12">
                  {(
                    [
                      { id: 'fit', label: 'Ajustar' },
                      { id: '100', label: '100%' },
                      { id: '150', label: '150%' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setViewerZoom(opt.id)}
                      className={`min-h-[30px] px-2.5 rounded-[3px] text-[11px] font-semibold ${
                        viewerZoom === opt.id
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'text-[#5C4335] hover:text-[#2D1C15]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setViewerZoom((z) => (z === 'fit' ? '100' : z === '100' ? '150' : 'fit'))
                  }
                  className="adm-btn adm-btn-secondary hidden sm:inline-flex"
                >
                  {viewerZoom === '150' ? (
                    <ZoomOut className="w-3.5 h-3.5 text-[#3E482A]" />
                  ) : (
                    <ZoomIn className="w-3.5 h-3.5 text-[#3E482A]" />
                  )}
                  <span>{viewerZoom === '150' ? 'Reduzir' : 'Aproximar'}</span>
                </button>
              </div>
            </div>

            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setViewerImage(null);
              }}
              className="flex-1 overflow-auto overscroll-contain touch-pan-x touch-pan-y p-3 sm:p-6"
            >
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) setViewerImage(null);
                }}
                className="min-w-full min-h-full flex"
              >
                <img
                  src={viewerImage.src}
                  alt={viewerImage.title}
                  className={`m-auto block rounded-none shadow-2xl select-none ${viewerWidthClass}`}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

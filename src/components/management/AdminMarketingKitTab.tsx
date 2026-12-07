import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  ChevronLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crop,
  Download,
  ExternalLink,
  Globe,
  LayoutGrid,
  Link2,
  Maximize2,
  MoreVertical,
  PackageCheck,
  Pencil,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Share2,
  Tag,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { DishSuggestion, MenuItemRecord, PromoCoupon, StoreSettings } from '../../types/order';
import { saveStoreSettings } from '../../services/firestoreService';
import {
  DEFAULT_PROMO_COUPONS,
  normalizeCouponCode,
  sanitizePromoCouponsList,
} from '../../utils/promoCoupons';
import { formatBRL } from '../../data/catalog';
import { WhatsAppBusinessCardBuilder } from './WhatsAppBusinessCardBuilder';
import { AdminMarketingMessagesHub } from './AdminMarketingMessagesHub';
import {
  DailyOfferPosterBuilder,
  OfferBuilderInitialDraft,
  PosterFormatKey,
} from './DailyOfferPosterBuilder';
import { UniformsCollectionPanel } from './UniformsCollectionPanel';
import { BRAND_JUICE_CUPS, JuiceCupsCollectionPanel } from './JuiceCupsCollectionPanel';
import { AdminDishSuggestionsTab } from './AdminDishSuggestionsTab';
import { AdmMigrationPlaybookA4Document } from './AdmMigrationPlaybookA4Document';
import { A2PremiumFlyerStudio } from './A2PremiumFlyerStudio';
import { SeasonalMenuPrintStudio } from './SeasonalMenuPrintStudio';
import { SocialAndPrintKitStudio } from './SocialAndPrintKitStudio';
import {
  BRAND_ROUTE_SLUG,
  DIRECT_STORE_ROUTES,
  OFFICIAL_CUSTOM_DOMAIN,
  OFFICIAL_PRODUCTION_DOMAIN,
  OFFICIAL_PRODUCTION_URL,
  REGISTRO_BR_DOMAIN_CHECK_URL,
  REGISTRO_BR_HOME_URL,
  buildDisplayPathForScreen,
  buildShareableStoreUrl,
  ensureFarofaInAppLink,
  validateOfficialAppLink,
} from '../../utils/appRoutes';
import {
  MARKETING_ASSETS,
  MarketingAssetItem,
} from '../../data/brandGalleryAssets';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

const MobileImageCropper = lazy(() => import('./MobileImageCropper'));

export type MarketingSectionId =
  | 'mkt-sec-panfleto-a2'
  | 'mkt-sec-redes-cartoes'
  | 'mkt-sec-guia-adm'
  | 'mkt-sec-artes'
  | 'mkt-sec-criador-oferta'
  | 'mkt-sec-uniformes'
  | 'mkt-sec-copos'
  | 'mkt-sec-sugestoes'
  | 'mkt-sec-cupons'
  | 'mkt-sec-cartao-whatsapp'
  | 'mkt-sec-estudio-mobile'
  | 'mkt-sec-qrcode'
  | '';

interface AdminMarketingKitTabProps {
  storeSettings: StoreSettings;
  currentUser?: User | null;
  menuItems?: MenuItemRecord[];
  dishSuggestions?: DishSuggestion[];
  initialSection?: MarketingSectionId;
  initialSectionNonce?: number;
}

// MARKETING_ASSETS & MarketingAssetItem imported from ../../data/brandGalleryAssets

async function renderImageToLocalJpeg(
  imageSrc: string
): Promise<{ dataUrl: string; blob: Blob }> {
  // Approach 1: Canvas draw from already-decoded browser image (zero external cookie-blocked HTTP fetch on Android)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Falha ao carregar imagem na memória.'));
      el.src = imageSrc;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1600;
    canvas.height = img.naturalHeight || 900;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar arquivo JPEG.'))),
          'image/jpeg',
          0.94
        );
      });
      return { dataUrl, blob };
    }
  } catch {
    // Fallback below
  }

  // Approach 2: Authenticated fetch with cookies + FileReader data URL
  const response = await fetch(imageSrc, { credentials: 'include' });
  if (!response.ok) {
    throw new Error('Não foi possível obter os dados da imagem.');
  }
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error('Sessão do navegador bloqueou o arquivo. Tente ampliar e salvar.');
  }
  const blob = await response.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Falha ao converter imagem local.'));
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo local.'));
    reader.readAsDataURL(blob);
  });
  return { dataUrl, blob };
}

export const AdminMarketingKitTab: React.FC<AdminMarketingKitTabProps> = ({
  storeSettings,
  currentUser,
  menuItems = [],
  dishSuggestions = [],
  initialSection = '',
  initialSectionNonce = 0,
}) => {
  const [activeSection, setActiveSection] = useState<MarketingSectionId>(initialSection);
  const [printStudioTab, setPrintStudioTab] = useState<'seasonal' | 'a2'>('seasonal');
  const [whatsappStudioTab, setWhatsappStudioTab] = useState<'mensagens' | 'cartao'>('mensagens');
  const [offerDraft, setOfferDraft] = useState<OfferBuilderInitialDraft | null>(null);
  const topNavAnchorRef = React.useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState<'todos' | 'digital' | 'impresso'>('todos');
  const [previewAsset, setPreviewAsset] = useState<MarketingAssetItem | null>(null);
  const [openAssetMenuId, setOpenAssetMenuId] = useState<string | null>(null);
  const [lightboxZoomed, setLightboxZoomed] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (initialSectionNonce > 0 && initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection, initialSectionNonce]);

  const pendingSuggestionsCount = dishSuggestions.filter((s) => s.status === 'pendente').length;

  const closeActiveSection = () => {
    setActiveSection('');
    window.requestAnimationFrame(() => {
      topNavAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const inferFormatFromAsset = (aspectLabel: string): PosterFormatKey => {
    if (aspectLabel.includes('9:16')) return 'status';
    if (aspectLabel.includes('16:9')) return 'capa';
    return 'feed';
  };

  const openAssetInOfferEditor = (draft: {
    title: string;
    imageSrc: string;
    eyebrow?: string;
    aspectLabel?: string;
    layoutMode?: 'framed' | 'fullbleed';
  }) => {
    setOfferDraft({
      title: draft.title.split('—')[0].trim().slice(0, 40),
      imageSrc: draft.imageSrc,
      eyebrow: draft.eyebrow ?? 'OFERTA FAROFA SUBURBANA',
      format: draft.aspectLabel ? inferFormatFromAsset(draft.aspectLabel) : 'feed',
      layoutMode: draft.layoutMode ?? 'fullbleed',
      nonce: Date.now(),
    });
    setActiveSection('mkt-sec-criador-oferta');
    window.requestAnimationFrame(() => {
      topNavAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const [showTopicsDrawer, setShowTopicsDrawer] = useState(false);
  const [showNewCouponForm, setShowNewCouponForm] = useState(false);

  // Promo Coupons Manager State
  const couponsList: PromoCoupon[] =
    storeSettings.promoCoupons && storeSettings.promoCoupons.length > 0
      ? storeSettings.promoCoupons
      : DEFAULT_PROMO_COUPONS;
  const [savingCoupons, setSavingCoupons] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponType, setNewCouponType] = useState<'fixed' | 'percent'>('fixed');
  const [newCouponValue, setNewCouponValue] = useState('3');
  const [newCouponMin, setNewCouponMin] = useState('25');
  const [newCouponService, setNewCouponService] = useState<'all' | 'entregar' | 'retirar'>('all');
  const [newCouponHour, setNewCouponHour] = useState('');

  const activeCouponsCount = couponsList.filter((c) => c.active).length;

  const marketingTopics: Array<{
    number: string;
    id: Exclude<MarketingSectionId, ''>;
    label: string;
    meta?: string;
    tone?: 'default' | 'alert';
  }> = [
    { number: '01', id: 'mkt-sec-panfleto-a2', label: 'Cardápios · 12 Estilos', meta: 'Bag → A2' },
    { number: '02', id: 'mkt-sec-redes-cartoes', label: 'Redes, Status & Cartão', meta: '15 artes' },
    { number: '03', id: 'mkt-sec-artes', label: 'Galeria de Artes', meta: `${MARKETING_ASSETS.length}` },
    { number: '04', id: 'mkt-sec-criador-oferta', label: 'Criador de Oferta', meta: 'Estúdio' },
    { number: '05', id: 'mkt-sec-cartao-whatsapp', label: 'Mensagens & Cartão', meta: 'WA · Insta · Status' },
    { number: '06', id: 'mkt-sec-estudio-mobile', label: 'Recorte de Fotos', meta: '5 formatos' },
    { number: '07', id: 'mkt-sec-qrcode', label: 'QR Code & Domínio', meta: '.com.br' },
    { number: '08', id: 'mkt-sec-cupons', label: 'Cupons Checkout', meta: `${activeCouponsCount} ativos` },
    { number: '09', id: 'mkt-sec-uniformes', label: 'Uniformes Oficiais', meta: '7 peças' },
    { number: '10', id: 'mkt-sec-copos', label: 'Copos de Suco', meta: `${BRAND_JUICE_CUPS.length}` },
    {
      number: '11',
      id: 'mkt-sec-sugestoes',
      label: 'Sugestões de Pratos',
      meta: pendingSuggestionsCount > 0 ? `${pendingSuggestionsCount} pend.` : `${dishSuggestions.length}`,
      tone: pendingSuggestionsCount > 0 ? 'alert' : 'default',
    },
    { number: '12', id: 'mkt-sec-guia-adm', label: 'Guia ADM · Vendas', meta: 'Playbook' },
  ];

  const activeTopicIndex = marketingTopics.findIndex((t) => t.id === activeSection);
  const activeTopic = activeTopicIndex >= 0 ? marketingTopics[activeTopicIndex] : null;

  const handleSelectTopic = (id: Exclude<MarketingSectionId, ''>) => {
    setActiveSection((prev) => (prev === id ? '' : id));
    setShowTopicsDrawer(false);
    window.requestAnimationFrame(() => {
      topNavAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const persistCoupons = async (nextCoupons: PromoCoupon[], successText: string) => {
    if (!currentUser) {
      setDownloadFeedback({
        type: 'err',
        text: 'Conecte sua conta Google de Administrador para salvar cupons.',
      });
      return;
    }
    setSavingCoupons(true);
    try {
      const sanitized = sanitizePromoCouponsList(nextCoupons);
      await saveStoreSettings(
        {
          ...storeSettings,
          promoCoupons: sanitized,
        },
        currentUser.uid
      );
      setDownloadFeedback({ type: 'ok', text: successText });
    } catch (err) {
      setDownloadFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível salvar os cupons.',
      });
    } finally {
      setSavingCoupons(false);
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeCouponCode(newCouponCode);
    const val = Math.max(0.5, Number(newCouponValue.replace(',', '.')) || 0);
    const min = Math.max(0, Number(newCouponMin.replace(',', '.')) || 0);
    if (code.length < 3) {
      setDownloadFeedback({
        type: 'err',
        text: 'Digite um código de cupom com pelo menos 3 letras/números (ex.: ALMOÇO5).',
      });
      return;
    }
    if (couponsList.some((c) => c.code === code)) {
      setDownloadFeedback({
        type: 'err',
        text: `Já existe um cupom com o código ${code}.`,
      });
      return;
    }
    const created: PromoCoupon = {
      id: `cupom-${code.toLowerCase()}-${Date.now().toString(36)}`,
      code,
      title: newCouponTitle.trim() || `Cupom ${code}`,
      description:
        newCouponDesc.trim() ||
        (newCouponType === 'percent'
          ? `${val}% de desconto nos itens`
          : `${formatBRL(val)} de desconto nos itens`),
      discountType: newCouponType,
      discountValue: newCouponType === 'percent' ? Math.min(35, val) : Math.min(50, val),
      minSubtotal: min,
      serviceRestriction: newCouponService,
      ...(newCouponHour.trim() ? { validUntilHour: newCouponHour.trim().slice(0, 5) } : {}),
      active: true,
    };
    setNewCouponCode('');
    setNewCouponTitle('');
    setNewCouponDesc('');
    setNewCouponHour('');
    await persistCoupons([...couponsList, created], `Cupom ${code} criado e ativado na vitrine.`);
  };

  useEffect(() => {
    setLightboxZoomed(false);
    if (!previewAsset) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewAsset(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [previewAsset]);

  const defaultPublicUrl = buildShareableStoreUrl(
    'presentation',
    storeSettings.publicAppUrl
  );
  const autoFallbackPublicUrl = buildShareableStoreUrl('presentation');
  const [qrTargetUrl, setQrTargetUrl] = useState<string>(defaultPublicUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [savingOfficialLink, setSavingOfficialLink] = useState(false);
  const [officialLinkFeedback, setOfficialLinkFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    setQrTargetUrl(defaultPublicUrl);
  }, [defaultPublicUrl]);

  const qrLinkValidation = validateOfficialAppLink(qrTargetUrl);

  const handleSaveOfficialAppLink = async (overrideUrl?: string) => {
    if (!currentUser) {
      setOfficialLinkFeedback({
        type: 'err',
        text: 'Conecte sua conta Google de Administrador para salvar o link oficial do app.',
      });
      return;
    }
    const rawCandidate = overrideUrl !== undefined ? overrideUrl : qrTargetUrl;
    const validation = validateOfficialAppLink(rawCandidate);
    if (!validation.valid) {
      setOfficialLinkFeedback({
        type: 'err',
        text:
          validation.error ||
          `O link do app precisa conter "${BRAND_ROUTE_SLUG}".`,
      });
      return;
    }
    setSavingOfficialLink(true);
    setOfficialLinkFeedback(null);
    try {
      await saveStoreSettings(
        {
          ...storeSettings,
          publicAppUrl: validation.normalizedUrl,
        },
        currentUser.uid
      );
      setQrTargetUrl(
        validation.normalizedUrl || buildShareableStoreUrl('presentation')
      );
      setOfficialLinkFeedback({
        type: 'ok',
        text: validation.normalizedUrl
          ? 'Link oficial salvo! Compartilhar, ADM, QR Code e Desenvolvedor atualizados.'
          : 'Link restaurado para o endereço automático com /farofasuburbana.',
      });
    } catch (err) {
      setOfficialLinkFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível salvar o link oficial.',
      });
    } finally {
      setSavingOfficialLink(false);
    }
  };

  useEffect(() => {
    const trimmed = qrTargetUrl.trim();
    if (!trimmed) {
      setQrDataUrl('');
      setQrError('Informe o endereço (URL) da loja para gerar o QR Code.');
      return;
    }
    let cancelled = false;
    setQrError(null);
    void QRCode.toDataURL(trimmed, {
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
        if (!cancelled) {
          setQrDataUrl('');
          setQrError('Não foi possível gerar o QR Code para este endereço.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [qrTargetUrl]);

  const appPublicUrl = qrTargetUrl.trim() || defaultPublicUrl;

  const whatsappCaption = `*${storeSettings.storeName}* · Gastronomia Periférica\nComida de verdade, feita na hora, farta e bem servida.\n\nEscolha seu prato e monte sua marmita em segundos direto pelo app:\n${appPublicUrl}\n\n${storeSettings.hours}\n${storeSettings.address} · WhatsApp: ${storeSettings.whatsapp}`;

  const visibleAssets = MARKETING_ASSETS.filter(
    (item) => filter === 'todos' || item.category === filter
  );

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadAsset = async (asset: MarketingAssetItem) => {
    setDownloadingId(asset.id);
    setDownloadFeedback(null);
    try {
      const { dataUrl } = await renderImageToLocalJpeg(asset.imageSrc);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = asset.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadFeedback({
        type: 'ok',
        text: `"${asset.fileName}" exportado em JPEG real (pronto para abrir na galeria ou WhatsApp).`,
      });
    } catch (err) {
      setDownloadFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível gerar o arquivo JPEG localmente.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleShareAsset = async (asset: MarketingAssetItem) => {
    setDownloadingId(asset.id);
    setDownloadFeedback(null);
    try {
      const { blob } = await renderImageToLocalJpeg(asset.imageSrc);
      const file = new File([blob], asset.fileName, { type: 'image/jpeg' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: asset.title,
          text: whatsappCaption,
          files: [file],
        });
        setDownloadFeedback({
          type: 'ok',
          text: `"${asset.title}" enviado para compartilhamento/galeria do celular.`,
        });
      } else {
        await handleDownloadAsset(asset);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      await handleDownloadAsset(asset);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadPureQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'farofa-suburbana-qrcode-oficial-1024px.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadCountertopCard = () => {
    if (!qrDataUrl) return;
    const qrImage = new Image();
    qrImage.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1380;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Off-white Quiet Luxury card background
      ctx.fillStyle = '#FBF7F0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Olive institutional top bar
      ctx.fillStyle = '#3E482A';
      ctx.fillRect(0, 0, canvas.width, 190);

      // Gold accent hairline
      ctx.fillStyle = '#F0B41E';
      ctx.fillRect(0, 190, canvas.width, 12);

      // Store Name Header
      ctx.fillStyle = '#FAF6EA';
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText(storeSettings.storeName.toUpperCase(), canvas.width / 2, 102);
      ctx.font = '600 28px sans-serif';
      ctx.fillStyle = '#F0B41E';
      ctx.fillText('CARDÁPIO DIGITAL · PEÇA SEM BAIXAR NADA', canvas.width / 2, 154);

      // White framed QR box
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(150, 260, 780, 780);
      ctx.strokeStyle = '#2D1C15';
      ctx.lineWidth = 6;
      ctx.strokeRect(150, 260, 780, 780);

      // Draw crisp QR
      ctx.drawImage(qrImage, 190, 300, 700, 700);

      // Bottom instructions
      ctx.fillStyle = '#2D1C15';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('APONTE A CÂMERA E PEÇA SEU ALMOÇO', canvas.width / 2, 1135);

      ctx.fillStyle = '#3E482A';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(`WhatsApp: ${storeSettings.whatsapp}`, canvas.width / 2, 1200);

      ctx.fillStyle = '#6B4D3E';
      ctx.font = '500 24px sans-serif';
      ctx.fillText(appPublicUrl, canvas.width / 2, 1260);

      ctx.font = '500 22px sans-serif';
      ctx.fillText(storeSettings.hours, canvas.width / 2, 1315);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'farofa-suburbana-placa-qrcode-balcao.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    qrImage.src = qrDataUrl;
  };

  return (
    <div ref={topNavAnchorRef} className="space-y-4 font-brand-sans scroll-mt-3">
      {/* Compact 1-Line Sticky Switcher when a Topic is Open (cuts ~350px scroll) */}
      {activeTopic && (
        <div className="sticky top-2 z-20 rounded-xl border border-[#2D1C15]/14 bg-[#FFFFFF]/95 backdrop-blur-xs px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 shadow-[0_2px_10px_rgba(45,28,21,0.06)]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setShowTopicsDrawer(false);
                closeActiveSection();
              }}
              className="min-h-[34px] px-1 bg-transparent hover:text-[#3E482A] text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.2]" />
              <span>12 Assuntos</span>
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-[#3E482A] text-[#FAF6EA] font-price tabular-nums text-[11px] font-bold shrink-0">
                {activeTopic.number}
              </span>
              <span className="text-xs sm:text-[13px] font-semibold text-[#2D1C15] truncate">
                {activeTopic.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowTopicsDrawer((prev) => !prev)}
              aria-expanded={showTopicsDrawer}
              className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showTopicsDrawer
                  ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#2D1C15]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FAF7F2] text-[#2D1C15]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Trocar</span>
            </button>
          </div>
        </div>
      )}

      {/* Symmetrical 12-Topic Address-Style Tile Grid (visible on home or via "Trocar") */}
      {(!activeSection || showTopicsDrawer) && (
        <nav aria-label="Assuntos de Divulgação (01 a 12)" className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B4D3E]">
              Divulgação · 12 Assuntos
            </span>
            <span className="text-[11px] font-mono text-[#3E482A] truncate">
              {appPublicUrl.replace(/^https?:\/\//i, '')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {marketingTopics.map((topic) => {
              const isActive = activeSection === topic.id;
              const isAlert = topic.tone === 'alert';
              return (
                <button
                  key={topic.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`group w-full min-w-0 min-h-[50px] px-2.5 sm:px-3 py-2 rounded-2xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    isActive
                      ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#2D1C15]'
                      : isAlert
                        ? 'bg-[#FEF2F2]/60 border-[#FCA5A5]/70 hover:bg-[#FEF2F2] text-[#2D1C15]'
                        : 'bg-[#FAF7F2] border-[#2D1C15]/10 hover:border-[#3E482A]/35 hover:bg-[#F3ECE1] text-[#2D1C15]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-price tabular-nums text-[11px] font-bold shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : isAlert
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : 'bg-[#FFFFFF] border border-[#2D1C15]/10 text-[#3E482A] group-hover:border-[#3E482A]/30'
                      }`}
                    >
                      {topic.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-[#2D1C15] leading-snug">
                        {topic.label}
                      </p>
                      {topic.meta && (
                        <p
                          className={`text-[10.5px] font-price tabular-nums leading-snug mt-0.5 ${
                            isAlert ? 'text-[#991B1B] font-semibold' : 'text-[#6B4D3E]'
                          }`}
                        >
                          {topic.meta}
                        </p>
                      )}
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#3E482A]'
                        : 'text-[#6B4D3E]/45 group-hover:text-[#3E482A]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {downloadFeedback && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center justify-between gap-2 border ${
            downloadFeedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          <span>{downloadFeedback.text}</span>
          <button
            type="button"
            onClick={() => setDownloadFeedback(null)}
            className="min-h-[32px] px-2 text-xs font-semibold shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Seasonal Menu Studio (8 Styles × 4 Seasons × 4 Colors · Filipeta to A2) + Editorial A2 Flyers */}
      {activeSection === 'mkt-sec-panfleto-a2' && (
        <div id="mkt-sec-panfleto-a2" className="scroll-mt-16 space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#2D1C15]/12 bg-[#FAF7F2] p-1">
            <button
              type="button"
              onClick={() => setPrintStudioTab('seasonal')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold leading-snug transition-colors ${
                printStudioTab === 'seasonal'
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Cardápios (12 Estilos)
            </button>
            <button
              type="button"
              onClick={() => setPrintStudioTab('a2')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold leading-snug transition-colors ${
                printStudioTab === 'a2'
                  ? 'bg-[#2D1C15] text-[#FAF6EA]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Panfletos A2 (6 Artes)
            </button>
          </div>

          {printStudioTab === 'seasonal' ? (
            <SeasonalMenuPrintStudio
              storeSettings={storeSettings}
              menuItems={menuItems}
              onFeedback={setDownloadFeedback}
            />
          ) : (
            <A2PremiumFlyerStudio
              storeSettings={storeSettings}
              onFeedback={setDownloadFeedback}
            />
          )}
        </div>
      )}

      {/* Social Media (Feed 4:5), Status/Stories (9:16) & Printable Business Cards (90x50mm + A4 Sheet) */}
      {activeSection === 'mkt-sec-redes-cartoes' && (
        <div id="mkt-sec-redes-cartoes" className="scroll-mt-16">
          <SocialAndPrintKitStudio
            storeSettings={storeSettings}
            onFeedback={setDownloadFeedback}
          />
        </div>
      )}

      {/* Exclusive ADM Business Advantages & Customer App Migration Guide */}
      {activeSection === 'mkt-sec-guia-adm' && (
        <div id="mkt-sec-guia-adm" className="scroll-mt-16">
          <AdmMigrationPlaybookA4Document storeSettings={storeSettings} />
        </div>
      )}

      {/* Official Polo Uniforms Collection */}
      {activeSection === 'mkt-sec-uniformes' && (
        <div id="mkt-sec-uniformes" className="scroll-mt-16">
          <UniformsCollectionPanel onFeedback={setDownloadFeedback} />
        </div>
      )}

      {/* Official Branded Juice Cups Collection (Ondas + Sacola Kraft & Botânica) */}
      {activeSection === 'mkt-sec-copos' && (
        <div id="mkt-sec-copos" className="scroll-mt-16">
          <JuiceCupsCollectionPanel
            onFeedback={setDownloadFeedback}
            onEditInOffer={(item) =>
              openAssetInOfferEditor({
                title: item.title,
                imageSrc: item.imageSrc,
                eyebrow: item.eyebrow,
                layoutMode: 'framed',
              })
            }
          />
        </div>
      )}

      {/* Community Dish Suggestions (Consolidated inside Divulgação) */}
      {activeSection === 'mkt-sec-sugestoes' && (
        <div id="mkt-sec-sugestoes" className="scroll-mt-16">
          <AdminDishSuggestionsTab
            suggestions={dishSuggestions}
            storeSettings={storeSettings}
            currentUserUid={currentUser?.uid}
          />
        </div>
      )}

      {/* Central de Mensagens (WhatsApp, Instagram, Status & Sugestões) + Cartão Digital */}
      {activeSection === 'mkt-sec-cartao-whatsapp' && (
        <div id="mkt-sec-cartao-whatsapp" className="scroll-mt-16 space-y-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#2D1C15]/12 bg-[#FAF7F2] p-1">
            <button
              type="button"
              onClick={() => setWhatsappStudioTab('mensagens')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold leading-snug transition-colors ${
                whatsappStudioTab === 'mensagens'
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Mensagens &amp; Legendas (WhatsApp, Insta e Status)
            </button>
            <button
              type="button"
              onClick={() => setWhatsappStudioTab('cartao')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold leading-snug transition-colors ${
                whatsappStudioTab === 'cartao'
                  ? 'bg-[#2D1C15] text-[#FAF6EA]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Cartão Digital WhatsApp (Foto + QR)
            </button>
          </div>

          {whatsappStudioTab === 'mensagens' ? (
            <AdminMarketingMessagesHub
              storeSettings={storeSettings}
              menuItems={menuItems}
              activeCoupons={couponsList.filter((c) => c.active)}
              onFeedback={setDownloadFeedback}
            />
          ) : (
            <WhatsAppBusinessCardBuilder
              storeSettings={storeSettings}
              appPublicUrl={appPublicUrl}
              qrDataUrl={qrDataUrl}
              onFeedback={setDownloadFeedback}
            />
          )}
        </div>
      )}

      {/* Editable Daily Offer & Advertising Poster Studio */}
      {activeSection === 'mkt-sec-criador-oferta' && (
        <div id="mkt-sec-criador-oferta" className="scroll-mt-16">
          <DailyOfferPosterBuilder
            storeSettings={storeSettings}
            marketingAssets={MARKETING_ASSETS}
            initialDraft={offerDraft}
            onFeedback={setDownloadFeedback}
          />
        </div>
      )}

      {/* Promo Coupons Manager (Checkout & Retention Engine) */}
      {activeSection === 'mkt-sec-cupons' && (
        <div
          id="mkt-sec-cupons"
          className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3.5 scroll-mt-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#2D1C15]/10">
            <div className="min-w-0">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Cupons no Checkout</span>
                <span className="font-price text-xs font-semibold text-[#6B4D3E]">
                  · {activeCouponsCount} de {couponsList.length} ativos
                </span>
              </h2>
              <p className="text-xs text-[#6B4D3E] mt-0.5">
                Desconto limitado automaticamente a 50% dos itens para proteger sua margem.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewCouponForm((prev) => !prev)}
              className="adm-btn adm-btn-primary shrink-0"
            >
              {showNewCouponForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showNewCouponForm ? 'Fechar Formulário' : 'Novo Cupom'}</span>
            </button>
          </div>

          {showNewCouponForm && (
            <form
              onSubmit={(e) => void handleAddCoupon(e)}
              className="bg-[#FAF7F2] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(normalizeCouponCode(e.target.value))}
                  maxLength={20}
                  placeholder="Código (ex.: FAMILIA5)"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 font-mono font-bold uppercase text-[#2D1C15]"
                />
                <input
                  type="text"
                  value={newCouponTitle}
                  onChange={(e) => setNewCouponTitle(e.target.value)}
                  maxLength={60}
                  placeholder="Título curto (ex.: Almoço em Família)"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                />
                <input
                  type="text"
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  maxLength={140}
                  placeholder="Regra visível ao cliente"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                />
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as 'fixed' | 'percent')}
                  aria-label="Tipo de desconto"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                >
                  <option value="fixed">Desconto em Reais (R$)</option>
                  <option value="percent">Desconto em Porcentagem (%)</option>
                </select>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(e.target.value)}
                  placeholder={newCouponType === 'percent' ? 'Valor % (máx 35)' : 'Valor R$'}
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 font-price text-[#2D1C15]"
                />
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(e.target.value)}
                  placeholder="Pedido mínimo (R$)"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 font-price text-[#2D1C15]"
                />
                <select
                  value={newCouponService}
                  onChange={(e) =>
                    setNewCouponService(e.target.value as 'all' | 'entregar' | 'retirar')
                  }
                  aria-label="Restrição de serviço"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                >
                  <option value="all">Entrega e Retirada</option>
                  <option value="entregar">Somente Entrega</option>
                  <option value="retirar">Somente Retirada no Balcão</option>
                </select>
                <input
                  type="text"
                  value={newCouponHour}
                  onChange={(e) => setNewCouponHour(e.target.value)}
                  maxLength={5}
                  placeholder="Válido até hora (ex.: 11:30)"
                  className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 font-mono text-[#2D1C15]"
                />
                <button
                  type="submit"
                  disabled={savingCoupons || newCouponCode.length < 3}
                  className="min-h-[38px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] font-semibold"
                >
                  {savingCoupons ? 'Salvando...' : 'Adicionar Cupom'}
                </button>
              </div>
            </form>
          )}

          {/* Active & Paused Coupons List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {couponsList.map((coupon) => (
              <div
                key={coupon.id}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                  coupon.active
                    ? 'bg-[#FAF7F2] border-[#3E482A]/30'
                    : 'bg-[#F8F2EA]/50 border-[#2D1C15]/10 opacity-75'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs text-[#2D1C15] bg-[#FBF0CE] border border-[#F0B41E]/80 px-2 py-0.5 rounded-md">
                      {coupon.code}
                    </span>
                    <span className="font-price tabular-nums text-xs font-bold text-[#3E482A]">
                      {coupon.discountType === 'percent'
                        ? `${coupon.discountValue}% OFF`
                        : `${formatBRL(coupon.discountValue)} OFF`}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#2D1C15] truncate">{coupon.title}</p>
                  <p className="text-[11px] text-[#6B4D3E] leading-snug line-clamp-2">{coupon.description}</p>
                  <p className="text-[11px] text-[#4F362B] font-price tabular-nums">
                    Mín. {formatBRL(coupon.minSubtotal)} ·{' '}
                    {coupon.serviceRestriction === 'retirar'
                      ? 'Só Retirada'
                      : coupon.serviceRestriction === 'entregar'
                        ? 'Só Entrega'
                        : 'Entrega e Retirada'}
                    {coupon.validUntilHour ? ` · Até ${coupon.validUntilHour}` : ''}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#2D1C15]/8">
                  <button
                    type="button"
                    disabled={savingCoupons}
                    onClick={() => {
                      const updated = couponsList.map((c) =>
                        c.id === coupon.id ? { ...c, active: !c.active } : c
                      );
                      void persistCoupons(
                        updated,
                        `Cupom ${coupon.code} ${!coupon.active ? 'ativado' : 'pausado'} na vitrine.`
                      );
                    }}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                      coupon.active
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#2D1C15]'
                    }`}
                  >
                    {coupon.active ? 'Ativo' : 'Pausado'}
                  </button>
                  <button
                    type="button"
                    disabled={savingCoupons}
                    onClick={() => {
                      const updated = couponsList.filter((c) => c.id !== coupon.id);
                      void persistCoupons(updated, `Cupom ${coupon.code} removido.`);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold inline-flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Removed redundant mkt-sec-resumo block — caption now lives cleanly in Cartão WhatsApp & Galeria, and print specs live in QR Code & Gráfica */}

      {/* Official Permanent Client-Side QR Code Generator (100% Zero Cost, High-Res Print Ready) */}
      {activeSection === 'mkt-sec-qrcode' && (
      <div
        id="mkt-sec-qrcode"
        className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-4 scroll-mt-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>QR Code Oficial do App · 1024×1024 px (Nível H)</span>
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                Permanente, sem intermediário e compartilhado automaticamente com Panfletos A2, Redes/Status e Cartão de Visita.
              </p>
            </div>

            <div className="bg-[#FAF7F2] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="mkt-qr-url-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B4D3E]"
                >
                  Link Oficial do App &amp; QR Code
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setQrTargetUrl(OFFICIAL_PRODUCTION_URL || autoFallbackPublicUrl);
                      setOfficialLinkFeedback(null);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                      qrTargetUrl.trim().replace(/\/+$/, '') === OFFICIAL_PRODUCTION_URL
                        ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#3E482A]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/14 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    {OFFICIAL_PRODUCTION_DOMAIN}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQrTargetUrl(`https://${OFFICIAL_CUSTOM_DOMAIN}`);
                      setOfficialLinkFeedback(null);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                      qrTargetUrl.trim().replace(/\/+$/, '') === `https://${OFFICIAL_CUSTOM_DOMAIN}`
                        ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#3E482A]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/14 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    {OFFICIAL_CUSTOM_DOMAIN}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  id="mkt-qr-url-input"
                  type="url"
                  value={qrTargetUrl}
                  onChange={(e) => {
                    setQrTargetUrl(e.target.value);
                    setOfficialLinkFeedback(null);
                  }}
                  placeholder={OFFICIAL_PRODUCTION_URL}
                  className="flex-1 min-w-[200px] min-h-[40px] px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 text-xs sm:text-sm font-mono text-[#2D1C15]"
                />
                {!qrLinkValidation.valid && qrTargetUrl.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setQrTargetUrl(ensureFarofaInAppLink(qrTargetUrl));
                      setOfficialLinkFeedback(null);
                    }}
                    className="min-h-[40px] px-3 rounded-lg bg-[#F0B41E] text-[#2D1C15] text-xs font-semibold hover:brightness-105"
                  >
                    Incluir /{BRAND_ROUTE_SLUG}
                  </button>
                )}
                <button
                  type="button"
                  disabled={savingOfficialLink || !qrLinkValidation.valid}
                  onClick={() => void handleSaveOfficialAppLink()}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-45 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  <span>{savingOfficialLink ? 'Salvando...' : 'Salvar Link'}</span>
                </button>
                {qrTargetUrl !== defaultPublicUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setQrTargetUrl(defaultPublicUrl);
                      setOfficialLinkFeedback(null);
                    }}
                    className="min-h-[40px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Salvo</span>
                  </button>
                )}
              </div>
              {!qrLinkValidation.valid && qrTargetUrl.trim() && (
                <p className="text-xs font-semibold text-red-700">{qrLinkValidation.error}</p>
              )}
              {qrError && (
                <p className="text-xs font-semibold text-red-700">{qrError}</p>
              )}
              {officialLinkFeedback && (
                <p
                  className={`text-xs font-semibold ${
                    officialLinkFeedback.type === 'ok'
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {officialLinkFeedback.text}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={handleDownloadPureQr}
                className="w-full min-w-0 min-h-[42px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-40 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span className="truncate">Baixar QR Puro</span>
              </button>

              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={handleDownloadCountertopCard}
                className="w-full min-w-0 min-h-[42px] px-3 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] disabled:opacity-40 text-[#F0B41E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span className="truncate">Placa Balcão</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyText('qr-link', appPublicUrl)}
                className="w-full min-w-0 min-h-[42px] px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedId === 'qr-link' ? (
                  <>
                    <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span className="truncate">Link Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span className="truncate">Copiar Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Crisp QR Preview Card */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <div className="w-full max-w-[220px] bg-[#FAF7F2] border border-[#2D1C15]/16 rounded-xl p-3 text-center space-y-2">
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 p-2 flex items-center justify-center aspect-square">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code oficial para ${appPublicUrl}`}
                    className="w-full h-full object-contain rounded-none"
                  />
                ) : (
                  <QrCode className="w-14 h-14 text-[#6B4D3E]/40" />
                )}
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2D1C15]">
                Aponte e Peça no App
              </p>
              <p className="text-[11px] font-mono text-[#3E482A] truncate">
                {appPublicUrl}
              </p>
            </div>
          </div>
        </div>

        {/* Collapsible Secondary Tools to avoid Long Scrolling */}
        <div className="space-y-2 pt-2 border-t border-[#2D1C15]/10">
          <details className="group rounded-xl border border-[#2D1C15]/10 bg-[#FAF7F2]/60">
            <summary className="cursor-pointer list-none px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#2D1C15] select-none">
              <span className="inline-flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#3E482A]" />
                <span>Links Diretos da Loja ({DIRECT_STORE_ROUTES.length} rotas prontas)</span>
              </span>
              <ChevronDown className="w-4 h-4 text-[#6B4D3E] transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-3.5 pb-3.5 pt-1 grid grid-cols-1 md:grid-cols-2 gap-2">
              {DIRECT_STORE_ROUTES.map((route) => {
                const fullUrl = buildShareableStoreUrl(
                  route.screen,
                  storeSettings.publicAppUrl
                );
                const shortPath = buildDisplayPathForScreen(
                  route.screen,
                  storeSettings.publicAppUrl
                );
                const copyKey = `route-${route.id}`;
                return (
                  <div
                    key={route.id}
                    className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#2D1C15] truncate">{route.label}</p>
                      <p className="text-[11px] font-mono text-[#3E482A] truncate">
                        {shortPath}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setQrTargetUrl(fullUrl)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#FAF7F2] border border-[#2D1C15]/14 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-semibold"
                      >
                        QR
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyText(copyKey, fullUrl)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        {copiedId === copyKey ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === copyKey ? 'OK' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </details>

          <details open className="group rounded-xl border border-[#3E482A]/25 bg-[#EEF3EB]/65">
            <summary className="cursor-pointer list-none px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#2D1C15] select-none">
              <span className="inline-flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#3E482A]" />
                <span>Registrar Domínio Próprio ({OFFICIAL_CUSTOM_DOMAIN} · Registro.br)</span>
              </span>
              <ChevronDown className="w-4 h-4 text-[#6B4D3E] transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-3.5 pb-3.5 pt-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={REGISTRO_BR_DOMAIN_CHECK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Consultar {OFFICIAL_CUSTOM_DOMAIN}</span>
                </a>
                <a
                  href={REGISTRO_BR_HOME_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold inline-flex items-center"
                >
                  Site Registro.br
                </a>
              </div>
              <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-[#2D1C15]">
                <li className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                  <strong className="text-[#3E482A]">1. Consultar:</strong> abra o link preenchido com {OFFICIAL_CUSTOM_DOMAIN}.
                </li>
                <li className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                  <strong className="text-[#3E482A]">2. Titular:</strong> cadastre CPF ou MEI/CNPJ no Registro.br.
                </li>
                <li className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                  <strong className="text-[#3E482A]">3. Anuidade:</strong> ~R$ 40/ano via Pix com ativação rápida.
                </li>
                <li className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                  <strong className="text-[#3E482A]">4. Apontar DNS:</strong> todas as rotas funcionam automaticamente.
                </li>
              </ol>
            </div>
          </details>

          <details className="group rounded-xl border border-[#2D1C15]/10 bg-[#FAF7F2]/60">
            <summary className="cursor-pointer list-none px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#2D1C15] select-none">
              <span className="inline-flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-[#3E482A]" />
                <span>Especificações de Gráfica (Papel, Lona & Cartão)</span>
              </span>
              <ChevronDown className="w-4 h-4 text-[#6B4D3E] transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-3.5 pb-3.5 pt-1 text-xs text-[#5C473C] space-y-1">
              <p>• <strong>Filipeta / Panfleto:</strong> papel Couchê 115g ou 150g (10×15 cm ou A2 42×59,4 cm).</p>
              <p>• <strong>Faixa / Banner de Calçada:</strong> lona fosca 280g ou 440g com bastão + ilhós (zero reflexo ao sol).</p>
              <p>• <strong>Cartão de Visita / Fidelidade:</strong> papel Supremo 300g com verso fosco (sem verniz para carimbo).</p>
            </div>
          </details>
        </div>
      </div>
      )}

      {/* Assets Grid — Symmetrical 3-Col Gallery to Reduce Scroll */}
      {activeSection === 'mkt-sec-artes' && (
      <div id="mkt-sec-artes" className="space-y-3 scroll-mt-16 font-calm-ui">
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-xs font-medium text-[#6B4D3E]">
            <strong className="text-[#2D1C15]">{visibleAssets.length}</strong> de {MARKETING_ASSETS.length} artes · clique para ampliar, editar ou baixar.
          </p>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F5F1E9] border border-[#2D1C15]/10">
            {(
              [
                { id: 'todos', label: `Todas (${MARKETING_ASSETS.length})` },
                {
                  id: 'digital',
                  label: `Digital (${MARKETING_ASSETS.filter((a) => a.category === 'digital').length})`,
                },
                {
                  id: 'impresso',
                  label: `Impresso (${MARKETING_ASSETS.filter((a) => a.category === 'impresso').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleAssets.map((asset) => {
          const isMenuOpen = openAssetMenuId === asset.id;
          return (
          <article
            key={asset.id}
            className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl overflow-visible flex flex-col relative"
          >
            <div className="relative w-full bg-[#F8F5EE] border-b border-[#2D1C15]/8 rounded-t-xl overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setOpenAssetMenuId(null);
                  setPreviewAsset(asset);
                }}
                aria-label={`Ampliar arte ${asset.title}`}
                className="group relative w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A] block"
              >
                <div className="aspect-[16/10] w-full flex items-center justify-center bg-[#F8F5EE]">
                  <img
                    src={asset.imageSrc}
                    alt={asset.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-none transition-transform duration-200 group-hover:scale-[1.015]"
                  />
                </div>
              </button>

              {/* Floating 3-Vertical-Dots (⋮) Button right on the photo */}
              <button
                type="button"
                onClick={() => setOpenAssetMenuId(isMenuOpen ? null : asset.id)}
                aria-expanded={isMenuOpen}
                aria-label={`Mais opções para ${asset.title}`}
                title="Personalizar, ampliar ou enviar"
                className={`absolute top-2 right-2 z-20 min-h-[34px] min-w-[34px] rounded-lg border shadow-sm flex items-center justify-center transition-colors ${
                  isMenuOpen
                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                    : 'bg-[#FFFFFF]/92 hover:bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/15'
                }`}
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>

            {isMenuOpen && (
              <div className="absolute top-12 right-2 z-30 w-52 rounded-xl border border-[#2D1C15]/16 bg-[#FFFFFF] shadow-[0_12px_30px_rgba(45,28,21,0.18)] p-1.5 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOpenAssetMenuId(null);
                    openAssetInOfferEditor({
                      title: asset.title,
                      imageSrc: asset.imageSrc,
                      aspectLabel: asset.aspectLabel,
                      layoutMode: 'fullbleed',
                    });
                  }}
                  className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-[#FAF7F2] text-[#2D1C15] font-semibold flex items-center gap-2 text-left"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>Personalizar texto e layout</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenAssetMenuId(null);
                    setPreviewAsset(asset);
                  }}
                  className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-[#FAF7F2] text-[#2D1C15] font-medium flex items-center gap-2 text-left"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>Ampliar em tela cheia</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingId === asset.id}
                  onClick={() => {
                    setOpenAssetMenuId(null);
                    void handleShareAsset(asset);
                  }}
                  className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-[#FAF7F2] disabled:opacity-55 text-[#2D1C15] font-medium flex items-center gap-2 text-left"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>Enviar / Compartilhar</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingId === asset.id}
                  onClick={() => {
                    setOpenAssetMenuId(null);
                    void handleDownloadAsset(asset);
                  }}
                  className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-[#EEF3EB] disabled:opacity-55 text-[#3E482A] font-semibold flex items-center gap-2 text-left"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Baixar JPEG</span>
                </button>
              </div>
            )}

            <div className="p-3 flex-1 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <p className="text-[11px] text-[#6B4D3E] truncate">
                  <span>{asset.category === 'digital' ? 'Digital' : 'Impresso'}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{asset.aspectLabel}</span>
                  {asset.paletteLabel && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>{asset.paletteLabel}</span>
                    </>
                  )}
                </p>

                <h3 className="font-semibold text-sm text-[#2D1C15] leading-snug line-clamp-2">
                  {asset.title}
                </h3>
              </div>

              <button
                type="button"
                disabled={downloadingId === asset.id}
                onClick={() => void handleDownloadAsset(asset)}
                className="w-full min-h-[36px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-55 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{downloadingId === asset.id ? 'Gerando...' : 'Baixar Arte'}</span>
              </button>
            </div>
          </article>
          );
        })}
        </div>
      </div>
      )}

      {/* Recorte Rápido de Fotos (Leve, sem rotação nem renderização pesada) */}
      {activeSection === 'mkt-sec-estudio-mobile' && (
        <section
          id="mkt-sec-estudio-mobile"
          className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 sm:p-5 space-y-4 scroll-mt-4"
        >
          <div className="border-b border-[#2D1C15]/10 pb-3 flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/20 flex items-center justify-center shrink-0">
              <Crop className="w-5 h-5 text-[#3E482A]" />
            </div>
            <div>
              <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase">
                Recorte Rápido de Fotos (Leve)
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                Escolha uma foto ou arte da loja, defina a proporção (9:16, 3:4, 1:1, 4:3 ou 16:9), ajuste o foco e o zoom leve e baixe pronta para postar.
              </p>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="p-6 text-center text-xs font-semibold text-[#6B4D3E] bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-xl">
                Carregando recorte rápido de fotos...
              </div>
            }
          >
            <MobileImageCropper
              initialImageSrc={
                MARKETING_ASSETS.find((a) => a.id === 'ad2-status-cupom-marrom')?.imageSrc ||
                MARKETING_ASSETS[0].imageSrc
              }
              initialAspectRatio="9:16"
              captionTitle={storeSettings.storeName}
              captionSubtitle="Prévia pronta para Status, Feed ou Cardápio"
              fileNamePrefix="farofa-suburbana-mobile"
              presetImages={[
                ['catalogo-6-pratos', 'Catálogo 6 Pratos', 'ad3-catalogo-6-pratos'],
                ['story-cardapio-dia', 'Story Cardápio Dia', 'ad3-cardapio-precos-story'],
                ['feed-sub-urbano', 'Feed SUB URBANO', 'ad3-feed-farofa-sub-urbano'],
                ['story-combo-sub', 'Combo SUB + Suco', 'ad3-story-combo-sub-suco'],
                ['feed-parmegiana-h03', 'Feed Parmegiana', 'ad3-feed-parmegiana-h03'],
                ['panfleto-contrafile-h03', 'Panfleto Contra-Filé', 'ad3-panfleto-contrafile-h03'],
                ['status-marrom-h03', 'Status Milanesa', 'ad2-status-cupom-marrom'],
                ['status-mostarda-h03', 'Status Parmegiana', 'ad-status-fome-mostarda'],
                ['feed-oliva-h03', 'Feed Frango', 'ad2-feed-diagonal-oliva'],
                ['panfleto-mostarda-h03', 'Panfleto Bairro', 'ad2-panfleto-mostarda-bairro'],
                ['feed-creme-h03', 'Feed Bife à Cavalo', 'ad2-feed-bife-cavalo-creme'],
                ['capa-clara-h03', 'Capa Parmegiana + Suco', 'ad2-capa-clara-institucional'],
              ].map(([id, label, assetId]) => ({
                id,
                label,
                src:
                  MARKETING_ASSETS.find((a) => a.id === assetId)?.imageSrc ||
                  MARKETING_ASSETS[0].imageSrc,
              }))}
            />
          </Suspense>
        </section>
      )}

      {/* Sticky top switcher already provides 1-click return without extra bottom clutter */}

      {/* Lightbox Portal */}
      {previewAsset &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewAsset.title}
            className="fixed inset-0 z-[130] bg-[#2D1C15]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewAsset(null);
            }}
          >
            <div className="w-full max-w-4xl max-h-[92dvh] bg-[#FAF6EA] border border-[#2D1C15]/20 rounded-xl overflow-hidden shadow-2xl flex flex-col">
              <div className="px-3 sm:px-4 py-2.5 bg-[#FFFFFF] border-b border-[#2D1C15]/12 space-y-2">
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-xs sm:text-sm text-[#2D1C15] truncate">
                      {previewAsset.title}
                    </p>
                    <p className="text-[11px] text-[#6B4D3E] truncate">
                      {previewAsset.aspectLabel} · {previewAsset.dimensionsHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewAsset(null)}
                    aria-label="Fechar prévia"
                    className="min-h-[36px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <X className="w-4 h-4 shrink-0" />
                    <span>Fechar</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLightboxZoomed((prev) => !prev)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-medium flex items-center gap-1.5"
                  >
                    {lightboxZoomed ? (
                      <ZoomOut className="w-3.5 h-3.5 text-[#3E482A]" />
                    ) : (
                      <ZoomIn className="w-3.5 h-3.5 text-[#3E482A]" />
                    )}
                    <span>{lightboxZoomed ? 'Ajustar' : 'Ampliar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewAsset;
                      setPreviewAsset(null);
                      openAssetInOfferEditor({
                        title: target.title,
                        imageSrc: target.imageSrc,
                        aspectLabel: target.aspectLabel,
                        layoutMode: 'fullbleed',
                      });
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-medium flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingId === previewAsset.id}
                    onClick={() => void handleShareAsset(previewAsset)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF6EA] disabled:opacity-55 border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-medium flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Enviar</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingId === previewAsset.id}
                    onClick={() => void handleDownloadAsset(previewAsset)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-55 text-[#FAF6EA] text-xs font-medium flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingId === previewAsset.id ? 'Gerando...' : 'Baixar'}</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto overscroll-contain touch-pan-x touch-pan-y p-3 sm:p-5 bg-[#FBF7F0]">
                <div className="min-w-full min-h-full flex">
                  <img
                    src={previewAsset.imageSrc}
                    alt={previewAsset.title}
                    referrerPolicy="no-referrer"
                    onClick={() => setLightboxZoomed((prev) => !prev)}
                    className={`m-auto block rounded-none shadow-lg select-none ${
                      lightboxZoomed
                        ? 'w-[860px] sm:w-[1080px] max-w-none h-auto cursor-zoom-out'
                        : 'max-w-full max-h-[76dvh] w-auto h-auto object-contain cursor-zoom-in'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

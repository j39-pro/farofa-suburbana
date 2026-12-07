import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Share2,
  Copy,
  Check,
  MessageCircle,
  Send,
  Globe,
  Mail,
  MessageSquare,
  Link2,
  Users,
  ChevronRight,
} from 'lucide-react';
import { BRAND_SEAL_LOGO_URL, STORE_INFO } from '../data/catalog';
import { buildShareableStoreUrl } from '../utils/appRoutes';
import { lockBodyScroll } from '../utils/bodyScrollLock';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicAppUrl?: string;
  storeName?: string;
  storeHours?: string;
  instagram?: string;
  sharedDeliveryEnabled?: boolean;
  onOpenSharedDeliveryHub?: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  publicAppUrl,
  storeName,
  storeHours,
  instagram,
  sharedDeliveryEnabled = false,
  onOpenSharedDeliveryHub,
}) => {
  const [copiedMode, setCopiedMode] = useState<'link' | 'message' | null>(null);
  const [shareTarget, setShareTarget] = useState<'menu_main' | 'presentation'>('menu_main');
  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const [showWhatsappWebFallback, setShowWhatsappWebFallback] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowWhatsappWebFallback(false);
      return;
    }
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activeStoreName = (storeName || 'Farofa Suburbana').trim() || 'Farofa Suburbana';
  const activeStoreHours =
    (storeHours || STORE_INFO.hours).trim() || 'Segunda a Sábado, 10:00 às 15:00';
  const activeInstagram = (instagram || STORE_INFO.instagram).trim() || STORE_INFO.instagram;
  const shareUrl = buildShareableStoreUrl(shareTarget, publicAppUrl);

  const whatsappShareText = [
    `*${activeStoreName}* · Gastronomia Periférica`,
    '_Comida de verdade, feita na hora, farta e bem servida._',
    '',
    'Prato do dia ao vivo, marmita montada do seu jeito em poucos toques e confirmação imediata — sem espera no chat.',
    '',
    'Peça agora pelo app:',
    shareUrl,
    '',
    `${activeStoreHours}`,
    `${STORE_INFO.address} · ${activeInstagram}`,
  ].join('\n');

  const shortInviteText = `${activeStoreName} · Gastronomia Periférica — Comida de verdade, feita na hora. Prato do dia ao vivo e marmita montada do seu jeito em poucos toques:`;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const copyTextToClipboard = async (value: string, mode: 'link' | 'message') => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(18);
    }
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 2500);
  };

  const handleNativeShare = async () => {
    if (canNativeShare) {
      try {
        await navigator.share({
          title: `${activeStoreName} — Cardápio Digital`,
          text: whatsappShareText,
          url: shareUrl,
        });
      } catch {
        // User dismissed native share sheet
      }
    } else {
      await copyTextToClipboard(whatsappShareText, 'message');
    }
  };

  const encodedWhatsappText = encodeURIComponent(whatsappShareText);
  const whatsappNativeAppUrl = `whatsapp://send?text=${encodedWhatsappText}`;
  const whatsappWebShareUrl = `https://wa.me/?text=${encodedWhatsappText}`;
  const whatsappPrimaryHref = isMobileDevice ? whatsappNativeAppUrl : whatsappWebShareUrl;

  const handleWhatsappDirectClick = () => {
    if (!isMobileDevice) return;
    setShowWhatsappWebFallback(false);
    window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        setShowWhatsappWebFallback(true);
      }
    }, 1200);
  };

  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shortInviteText)}`;
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const xShareUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(shortInviteText)}&url=${encodeURIComponent(shareUrl)}`;
  const smsShareUrl = `sms:?body=${encodeURIComponent(`${shortInviteText} ${shareUrl}`)}`;
  const emailShareUrl = `mailto:?subject=${encodeURIComponent(`${activeStoreName} — Cardápio Digital`)}&body=${encodeURIComponent(whatsappShareText)}`;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#2D1C15]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFFFF] text-[#2D1C15] rounded-[22px] border border-[#2D1C15]/10 shadow-[0_24px_60px_rgba(45,28,21,0.22)] overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#FAF6EA] px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#3E482A]" />
            <h2
              id="share-modal-title"
              className="font-brand-impact text-base sm:text-lg tracking-wide text-[#2D1C15] uppercase"
            >
              COMPARTILHAR O APP
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de compartilhar"
            className="min-h-[38px] min-w-[38px] bg-transparent text-[#2D1C15] hover:text-[#3E482A] flex items-center justify-center active:scale-95 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative overflow-y-auto p-4 sm:p-5 space-y-3.5 font-brand-sans text-sm text-[#2D1C15] bg-[#FDF7ED]">
          <img
            src={BRAND_SEAL_LOGO_URL}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 object-contain opacity-[0.05] grayscale-[15%]"
          />

          <p className="relative z-10 text-[#4F362B] text-center text-xs sm:text-[13px] leading-relaxed">
            Indique a <strong className="text-[#2D1C15]">{activeStoreName}</strong> ({activeInstagram}) —{' '}
            <span className="font-semibold text-[#3E482A]">{STORE_INFO.slogan}</span>
          </p>

          {/* Destino do Link: Direto no Cardápio vs Capa do App */}
          <div className="relative z-10 grid grid-cols-2 gap-1.5 p-1 rounded-[10px] bg-[#F2EAE0] border border-[#2D1C15]/10">
            <button
              type="button"
              onClick={() => setShareTarget('menu_main')}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-[8px] text-[11.5px] font-bold leading-snug transition-colors ${
                shareTarget === 'menu_main'
                  ? 'bg-[#2D1C15] text-[#FAF6EA]'
                  : 'text-[#4F362B] hover:bg-[#FFFFFF]/70'
              }`}
            >
              Direto no Cardápio
            </button>
            <button
              type="button"
              onClick={() => setShareTarget('presentation')}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-[8px] text-[11.5px] font-bold leading-snug transition-colors ${
                shareTarget === 'presentation'
                  ? 'bg-[#2D1C15] text-[#FAF6EA]'
                  : 'text-[#4F362B] hover:bg-[#FFFFFF]/70'
              }`}
            >
              Capa do App
            </button>
          </div>

          {/* 1º Sugerido: WhatsApp (Abre direto no app no celular) */}
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#1F6E3D]">
                Sugerido · WhatsApp
              </span>
              <button
                type="button"
                onClick={() => setShowMessagePreview((prev) => !prev)}
                className="text-[11px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15] underline underline-offset-2"
              >
                {showMessagePreview ? 'Ocultar texto' : 'Ver mensagem'}
              </button>
            </div>
            <a
              href={whatsappPrimaryHref}
              target={isMobileDevice ? undefined : '_blank'}
              rel={isMobileDevice ? undefined : 'noopener noreferrer'}
              onClick={handleWhatsappDirectClick}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-[10px] bg-[#1F8A4C] hover:bg-[#19743F] text-[#FFFFFF] font-semibold text-xs sm:text-[13px] tracking-wide flex items-center justify-between gap-3 shadow-[0_4px_14px_rgba(31,138,76,0.22)] active:scale-[0.985] transition-all"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <MessageCircle className="w-5 h-5 fill-current text-[#FFFFFF] shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block font-bold uppercase tracking-wide">
                    Enviar pelo WhatsApp
                  </span>
                  <span className="block text-[11px] font-normal text-[#E5FAEC]">
                    {isMobileDevice
                      ? 'Abre direto no app do WhatsApp sem página intermediária'
                      : 'Convite pronto com link oficial'}
                  </span>
                </span>
              </span>
            </a>

            {showWhatsappWebFallback && (
              <div className="rounded-[9px] bg-[#FFFFFF] border border-[#2D1C15]/12 px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#4F362B]">O app não abriu automaticamente?</span>
                <a
                  href={whatsappWebShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#1F6E3D] underline underline-offset-2 shrink-0"
                >
                  Abrir pela web
                </a>
              </div>
            )}

            {showMessagePreview && (
              <pre className="whitespace-pre-wrap break-words font-brand-sans text-[11.5px] leading-relaxed text-[#2D1C15] bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-[10px] p-3">
                {whatsappShareText}
              </pre>
            )}
          </div>

          {/* Atalho 1 toque para Entrega Compartilhada com amigos ou colegas */}
          {sharedDeliveryEnabled && onOpenSharedDeliveryHub && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSharedDeliveryHub();
              }}
              className="relative z-10 w-full text-left rounded-[12px] bg-[#EEF3EB] hover:bg-[#E4ECDF] border border-[#3E482A]/28 px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-colors active:scale-[0.985]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#2D1C15] leading-snug">
                    Quer dividir a entrega com um amigo ou colega?
                  </p>
                  <p className="text-[11px] text-[#3E482A] font-semibold leading-snug">
                    Abrir Entrega Compartilhada — cada um monta e paga o seu
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#3E482A] shrink-0" />
            </button>
          )}

          {/* Outras Plataformas */}
          <div className="relative z-10 pt-0.5 space-y-2">
            <div className="flex items-center gap-2">
              <span className="h-px flex-1 bg-[#2D1C15]/12" />
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Outras plataformas
              </span>
              <span className="h-px flex-1 bg-[#2D1C15]/12" />
            </div>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full min-h-[42px] px-4 rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.985] transition-all"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>Mais Apps (Instagram, Direct, Messenger...)</span>
              </button>
            )}

            <div className="grid grid-cols-5 gap-1.5">
              <a
                href={telegramShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[50px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/10 hover:bg-[#F5EDE3] text-[#2D1C15] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
              >
                <Send className="w-4 h-4 text-[#229ED9]" />
                <span>Telegram</span>
              </a>
              <a
                href={facebookShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[50px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/10 hover:bg-[#F5EDE3] text-[#2D1C15] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
              >
                <Globe className="w-4 h-4 text-[#1877F2]" />
                <span>Facebook</span>
              </a>
              <a
                href={xShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[50px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/10 hover:bg-[#F5EDE3] text-[#2D1C15] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
              >
                <Share2 className="w-4 h-4 text-[#2D1C15]" />
                <span>X</span>
              </a>
              <a
                href={smsShareUrl}
                className="min-h-[50px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/10 hover:bg-[#F5EDE3] text-[#2D1C15] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
              >
                <MessageSquare className="w-4 h-4 text-[#3E482A]" />
                <span>SMS</span>
              </a>
              <a
                href={emailShareUrl}
                className="min-h-[50px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/10 hover:bg-[#F5EDE3] text-[#2D1C15] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
              >
                <Mail className="w-4 h-4 text-[#8C5230]" />
                <span>E-mail</span>
              </a>
            </div>
          </div>

          {/* Link Oficial do App + Copiar Link ou Mensagem Completa */}
          <div className="relative z-10 rounded-[14px] bg-[#FFFFFF] border border-[#2D1C15]/10 p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              <Link2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Link Oficial do App</span>
            </div>
            <p className="text-xs font-mono font-semibold text-[#2D1C15] bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-[8px] px-2.5 py-2 break-all select-all">
              {shareUrl}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyTextToClipboard(shareUrl, 'link')}
                className={`min-h-[40px] px-3 rounded-[9px] border font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all ${
                  copiedMode === 'link'
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                {copiedMode === 'link' ? (
                  <Check className="w-3.5 h-3.5 text-[#FAF6EA] stroke-[2.6]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                )}
                <span>{copiedMode === 'link' ? 'Link Copiado' : 'Copiar Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => copyTextToClipboard(whatsappShareText, 'message')}
                className={`min-h-[40px] px-3 rounded-[9px] border font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all ${
                  copiedMode === 'message'
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                {copiedMode === 'message' ? (
                  <Check className="w-3.5 h-3.5 text-[#FAF6EA] stroke-[2.6]" />
                ) : (
                  <MessageCircle className="w-3.5 h-3.5 text-[#1F8A4C]" />
                )}
                <span>{copiedMode === 'message' ? 'Texto Copiado' : 'Copiar Convite'}</span>
              </button>
            </div>
          </div>

          {copiedMode && (
            <div
              role="status"
              aria-live="polite"
              className="relative z-10 flex items-center justify-center gap-1.5 rounded-[10px] bg-[#EAEFE2] border border-[#3E482A]/22 px-3 py-2 text-xs font-semibold text-[#3E482A] animate-fade-slide-up"
            >
              <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.6]" />
              <span>
                {copiedMode === 'message'
                  ? 'Mensagem completa pronta para colar no WhatsApp!'
                  : 'Link oficial pronto para colar onde quiser!'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

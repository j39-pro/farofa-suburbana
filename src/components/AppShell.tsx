import React, { useEffect, useRef, useState } from 'react';
import {
  UtensilsCrossed,
  ShoppingBag,
  ChevronRight,
  Instagram,
  MessageCircle,
  WifiOff,
  RefreshCw,
  Check,
  Clock,
  MapPin,
  Search,
} from 'lucide-react';
import {
  formatBRL,
  normalizeWhatsappDigitsForWaMe,
  resolveBrandLogoUrl,
} from '../data/catalog';
import { StoreSettings } from '../types/order';
import { PWAInstallButton } from './PWAInstallButton';
import { J9TekBrandLogo } from './J9TekBrandLogo';
import { buildDeveloperWhatsappUrl } from '../data/developer';
import {
  DEFAULT_BACKDROP_TEMPLATE_ID,
  getBackdropCssStyle,
  isValidBackdropTemplateId,
} from '../utils/backdropTemplates';

export type ActiveNavTab = 'cardapio' | 'pedido' | 'locais' | 'compartilhar';

interface AppShellProps {
  children: React.ReactNode;
  activeTab: ActiveNavTab;
  badgeCount: number;
  cartCount?: number;
  cartSubtotal?: number;
  showSubBanner?: boolean;
  showMarquees?: boolean;
  surfaceMode?: 'vitrine' | 'operacional';
  backdropTemplateId?: string;
  topMarqueePhrases?: string[];
  storeSettings: StoreSettings;
  isOnline: boolean;
  pendingSyncCount: number;
  reconnectedNotice?: boolean;
  hideMobileBottomNav?: boolean;
  onSelectHome?: () => void;
  onSelectCardapio: () => void;
  onSelectVerPedido: () => void;
  onSelectLocais: () => void;
  onOpenAdminSequence: () => void;
  onOpenDeveloperSequence?: () => void;
  onOpenJ9Showcase?: () => void;
  onTriggerSync?: () => void;
  onOpenSearch?: () => void;
}

export const PotLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M24 14C24 10 27 8 27 4M33 13C33 9 36 7 36 3M41 15C41 11 44 9 44 6"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M12 29H7C5.5 29 4.5 30.5 5 32C5.5 33.5 7 34 9 34H12"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M52 29H57C58.5 29 59.5 30.5 59 32C58.5 33.5 57 34 55 34H52"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M12 27C12 24.5 14 23 17 23H47C50 23 52 24.5 52 27V38C52 47 44 54 32 54C20 54 12 47 12 38V27Z"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <ellipse cx="32" cy="24" rx="20" ry="4" stroke="currentColor" strokeWidth="2.4" />
  </svg>
);

export const AppShell: React.FC<AppShellProps> = ({
  children,
  activeTab,
  badgeCount,
  cartCount,
  cartSubtotal = 0,
  showSubBanner = false,
  showMarquees = false,
  surfaceMode = 'vitrine',
  backdropTemplateId,
  topMarqueePhrases,
  storeSettings,
  isOnline,
  pendingSyncCount,
  reconnectedNotice = false,
  hideMobileBottomNav = false,
  onSelectHome,
  onSelectCardapio,
  onSelectVerPedido,
  onSelectLocais,
  onOpenAdminSequence,
  onOpenDeveloperSequence,
  onOpenJ9Showcase,
  onTriggerSync,
  onOpenSearch,
}) => {
  const nameParts = storeSettings.storeName.trim().split(/\s+/);
  const firstWord = nameParts[0] || 'FAROFA';
  const restWords = nameParts.slice(1).join(' ') || 'SUBURBANA';

  // Secret sequence tracker:
  // Admin/Equipe: FAROFA (1) -> SUBURBANA (2) -> LOGO
  // Desenvolvedor (J9): FAROFA (1) -> SUBURBANA (2) -> J9 SOLUÇÕES
  const [seqStep, setSeqStep] = useState<0 | 1 | 2>(0);
  const seqTimerRef = useRef<number | null>(null);

  const scheduleSeqReset = () => {
    if (seqTimerRef.current !== null) {
      window.clearTimeout(seqTimerRef.current);
    }
    seqTimerRef.current = window.setTimeout(() => {
      setSeqStep(0);
      seqTimerRef.current = null;
    }, 12000);
  };

  // Subtle one-shot confirmation bump on bottom cart button whenever an item is added
  const trackedCartCount = typeof cartCount === 'number' ? cartCount : badgeCount;
  const prevCartCountRef = useRef<number>(trackedCartCount);
  const cartBumpTimerRef = useRef<number | null>(null);
  const [cartBumping, setCartBumping] = useState(false);

  useEffect(() => {
    if (trackedCartCount > prevCartCountRef.current) {
      setCartBumping(true);
      if (cartBumpTimerRef.current !== null) {
        window.clearTimeout(cartBumpTimerRef.current);
      }
      cartBumpTimerRef.current = window.setTimeout(() => {
        setCartBumping(false);
        cartBumpTimerRef.current = null;
      }, 420);
    }
    prevCartCountRef.current = trackedCartCount;
  }, [trackedCartCount]);

  useEffect(() => {
    return () => {
      if (seqTimerRef.current !== null) {
        window.clearTimeout(seqTimerRef.current);
      }
      if (cartBumpTimerRef.current !== null) {
        window.clearTimeout(cartBumpTimerRef.current);
      }
    };
  }, []);

  const handleClickFirstWord = () => {
    setSeqStep(1);
    scheduleSeqReset();
  };

  const handleClickRestWords = () => {
    if (seqStep === 1) {
      setSeqStep(2);
      scheduleSeqReset();
    } else {
      setSeqStep(0);
    }
  };

  const handleClickHeaderLogo = () => {
    if (seqStep === 2) {
      if (seqTimerRef.current !== null) {
        window.clearTimeout(seqTimerRef.current);
        seqTimerRef.current = null;
      }
      setSeqStep(0);
      onOpenAdminSequence();
      return;
    }
    setSeqStep(0);
    if (onSelectHome) {
      onSelectHome();
    } else {
      onSelectCardapio();
    }
  };

  const handleClickDeveloperBrand = (
    event: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (seqStep === 2) {
      event.preventDefault();
      if (seqTimerRef.current !== null) {
        window.clearTimeout(seqTimerRef.current);
        seqTimerRef.current = null;
      }
      setSeqStep(0);
      onOpenDeveloperSequence?.();
      return;
    }
    setSeqStep(0);
    if (onOpenJ9Showcase) {
      event.preventDefault();
      onOpenJ9Showcase();
    }
  };

  const storeWaDigits = normalizeWhatsappDigitsForWaMe(
    storeSettings.whatsappDigits,
    storeSettings.whatsapp
  );
  const whatsappUrl = `https://wa.me/${storeWaDigits}?text=${encodeURIComponent(
    `Olá! Gostaria de falar com a equipe da ${storeSettings.storeName}.`
  )}`;
  const developerWhatsappUrl = buildDeveloperWhatsappUrl(storeSettings.storeName);

  const instagramHandle = storeSettings.instagram.replace(/^@/, '');
  const instagramUrl = `https://www.instagram.com/${instagramHandle}/`;
  const hasOrderOrCart = trackedCartCount > 0 || badgeCount > 0;
  const showFloatingCartDock = !hideMobileBottomNav && activeTab !== 'pedido' && hasOrderOrCart;

  const hasCustomStorefrontBackdrop =
    surfaceMode !== 'operacional' &&
    isValidBackdropTemplateId(backdropTemplateId) &&
    backdropTemplateId !== DEFAULT_BACKDROP_TEMPLATE_ID;
  const customStorefrontBackdropStyle = hasCustomStorefrontBackdrop
    ? getBackdropCssStyle(backdropTemplateId, 'storefront')
    : undefined;

  return (
    <div className="min-h-dvh w-full bg-gingham-premium-outer flex justify-center sm:py-5 sm:px-4 lg:py-6 lg:px-6">
      {/* Mobile-first to full-comfort PC website responsive shell */}
      <div
        style={customStorefrontBackdropStyle}
        className={`w-full max-w-[480px] md:max-w-[780px] lg:max-w-[1140px] xl:max-w-[1220px] min-h-dvh sm:min-h-[calc(100dvh-2.5rem)] lg:min-h-[calc(100dvh-3rem)] sm:rounded-[26px] sm:overflow-hidden sm:border sm:border-[#2D1C15]/10 sm:shadow-[0_24px_56px_rgba(45,28,21,0.12)] flex flex-col relative transition-colors duration-300 ${
          hasCustomStorefrontBackdrop
            ? ''
            : showSubBanner
              ? 'bg-gingham-premium'
              : surfaceMode === 'operacional'
                ? 'bg-operational-canvas'
                : 'bg-gingham-store-inner'
        }`}
      >
        {/* Offline / Sync / Reconnected Banner */}
        {(!isOnline || pendingSyncCount > 0 || reconnectedNotice) && (
          <div
            role="status"
            aria-live="polite"
            className={`px-3.5 lg:px-7 py-2 text-xs font-brand-sans font-semibold flex items-center justify-between gap-2 z-40 transition-colors ${
              !isOnline || pendingSyncCount > 0
                ? 'bg-[#2D1C15] text-[#FDF7ED]'
                : 'bg-[#3E482A] text-[#FAF6EA]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {!isOnline ? (
                <>
                  <WifiOff className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  <span className="truncate">Sem internet — pedidos seguem salvos localmente</span>
                </>
              ) : pendingSyncCount > 0 ? (
                <>
                  <RefreshCw className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  <span className="truncate">{pendingSyncCount} operação(ões) aguardando sincronização</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-[#FAF6EA] shrink-0" />
                  <span className="truncate">Conexão restabelecida · Cardápio sincronizado</span>
                </>
              )}
            </div>
            {isOnline && pendingSyncCount > 0 && onTriggerSync && (
              <button
                type="button"
                onClick={onTriggerSync}
                className="px-3 py-1 bg-[#F0B41E] text-[#2D1C15] font-extrabold text-[11px] uppercase shadow-xs hover:brightness-105 shrink-0"
              >
                Sincronizar
              </button>
            )}
          </div>
        )}

        {/* Top Dark Espresso Brand Header (1-Line Compact on Mobile & Comfortable Website Bar on PC) */}
        <header className="bg-[#2D1C15] text-[#FDF7ED] sticky top-0 z-30 shadow-[0_6px_20px_rgba(45,28,21,0.22)]">
          {/* Brand Strip: Circular Seal Logo + FAROFA (mustard) + SUBURBANA + Desktop Nav */}
          <div className="px-3.5 sm:px-5 lg:px-7 py-2 flex items-center gap-2.5 lg:gap-4 border-b border-[#FDF7ED]/10 min-h-[56px] lg:min-h-[64px]">
            <button
              type="button"
              onClick={handleClickHeaderLogo}
              data-keep-round="true"
              aria-label={`Logo ${storeSettings.storeName}`}
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-[#2D1C15] ring-1 ring-[#F0B41E]/25 overflow-hidden shrink-0 focus:outline-none active:scale-95 transition-all"
            >
              <img
                src={resolveBrandLogoUrl(storeSettings.logoUrl)}
                alt=""
                data-brand-logo="true"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </button>

            <div className="inline-flex items-baseline gap-1.5 leading-none min-w-0">
              <button
                type="button"
                onClick={handleClickFirstWord}
                className="bg-transparent text-[#EBB436] font-brand-header-title font-bold tracking-[0.06em] text-[16px] sm:text-[17px] lg:text-[19px] px-0.5 py-1 rounded-[4px] flex items-center justify-center focus:outline-none hover:brightness-110 active:brightness-95 transition-all uppercase shrink-0"
              >
                {firstWord}
              </button>
              <button
                type="button"
                onClick={handleClickRestWords}
                className="bg-transparent text-[#FAF6EA] font-brand-header-title font-medium tracking-[0.07em] text-[15.5px] sm:text-[16.5px] lg:text-[18.5px] px-0.5 py-1 rounded-[4px] flex items-center justify-center focus:outline-none hover:text-[#FAF6EA]/90 active:brightness-95 transition-all uppercase truncate"
              >
                {restWords}
              </button>
            </div>

            {/* Clean Desktop Inline Navigation (Zero clutter, hidden on mobile) */}
            <nav
              aria-label="Navegação principal"
              className="hidden lg:flex items-center gap-1 ml-5 pl-5 border-l border-[#FDF7ED]/12"
            >
              <button
                type="button"
                onClick={onSelectCardapio}
                className={`min-h-[38px] px-3.5 rounded-[8px] font-brand-sans text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'cardapio' && !showSubBanner
                    ? 'bg-[#FDF7ED]/12 text-[#F0B41E]'
                    : 'text-[#FAF6EA]/85 hover:text-[#F0B41E] hover:bg-[#FDF7ED]/[0.06]'
                }`}
              >
                <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cardápio</span>
              </button>
              <button
                type="button"
                onClick={onSelectLocais}
                className={`min-h-[38px] px-3.5 rounded-[8px] font-brand-sans text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'locais'
                    ? 'bg-[#FDF7ED]/12 text-[#F0B41E]'
                    : 'text-[#FAF6EA]/85 hover:text-[#F0B41E] hover:bg-[#FDF7ED]/[0.06]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Locais &amp; Taxas</span>
              </button>
            </nav>

            <div className="ml-auto flex items-center gap-1.5 lg:gap-2.5 shrink-0">
              {activeTab === 'pedido' && !showSubBanner && (
                <button
                  type="button"
                  onClick={onSelectCardapio}
                  data-narrate="Ir para o Cardápio"
                  title="Voltar ao cardápio"
                  className="lg:hidden min-h-[38px] px-2.5 rounded-[9px] bg-[#FDF7ED]/[0.07] hover:bg-[#F0B41E]/18 border border-[#FDF7ED]/12 text-[#FAF6EA] hover:text-[#F0B41E] active:scale-95 inline-flex items-center justify-center gap-1.5 font-brand-sans text-[11px] font-semibold tracking-wide transition-colors focus:outline-none"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" aria-hidden="true" />
                  <span>Cardápio</span>
                </button>
              )}

              {onOpenSearch && (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  aria-label="Pesquisar no cardápio e entregas"
                  title="Pesquisar pratos, bebidas, ruas ou bairros"
                  className="min-h-[38px] min-w-[38px] lg:px-3.5 rounded-[8px] bg-transparent lg:bg-[#FDF7ED]/[0.06] hover:bg-[#F0B41E]/14 lg:border lg:border-[#FDF7ED]/12 text-[#F0B41E] hover:text-[#FAF6EA] active:scale-95 inline-flex items-center justify-center gap-2 shrink-0 transition-colors focus:outline-none"
                >
                  <Search className="w-[19px] h-[19px] lg:w-4 lg:h-4 shrink-0" />
                  <span className="hidden lg:inline font-brand-sans text-xs font-medium text-[#FAF6EA]/80">
                    Buscar pratos, ruas ou bairros...
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Optional Frosted Marquee (Admin Toggleable) */}
          {showSubBanner && showMarquees && (
            <div className="bg-[#FDF7ED]/88 backdrop-blur-xs border-b border-[#2D1C15]/8 py-1.5 overflow-hidden whitespace-nowrap">
              <div className="animate-marquee-top text-[11px] font-brand-sans font-semibold tracking-wider text-[#465032] uppercase">
                {[0, 1].map((dup) => (
                  <span
                    key={dup}
                    className="inline-flex items-center gap-3 pr-3"
                    aria-hidden={dup === 1 ? 'true' : undefined}
                  >
                    {(topMarqueePhrases && topMarqueePhrases.length > 0
                      ? topMarqueePhrases
                      : [
                          'Culinária Tradicional',
                          'Pratos Clássicos',
                          'Porções Generosas',
                          'Tempero de Verdade',
                          'Alimento Nutritivo',
                          'Sabor Nota 10',
                          'Feito com Carinho',
                        ]
                    ).map((phrase, pIdx) => (
                      <React.Fragment key={`${dup}-${pIdx}-${phrase}`}>
                        <span>{phrase}</span>
                        <span className="text-[#F0B41E]">✦</span>
                      </React.Fragment>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          )}
        </header>

        {/* Subtle Editorial Seal Logo Watermark (fixed during scroll on Vitrine Cream Pages) */}
        {!showSubBanner && surfaceMode === 'vitrine' && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0 flex items-center justify-center"
          >
            <img
              src={resolveBrandLogoUrl(storeSettings.logoUrl)}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-64 h-64 sm:w-72 sm:h-72 lg:w-80 lg:h-80 object-contain opacity-[0.035] grayscale-[15%]"
            />
          </div>
        )}

        {/* Main Scrollable Storefront Area — generous breathing room on PC, compact on mobile */}
        <main
          className={`flex-1 flex flex-col px-3.5 sm:px-5 lg:px-8 py-3.5 lg:py-6 relative z-10 ${
            showSubBanner
              ? 'min-h-[calc(100dvh-58px)] sm:min-h-0'
              : showFloatingCartDock
                ? 'min-h-[calc(100dvh-64px)] sm:min-h-0 pb-6'
                : 'min-h-[calc(100dvh-64px)] sm:min-h-0'
          }`}
        >
          {children}
        </main>

        {/* Grounded Dark Espresso Architectural Footer — full store info ONLY on home screen, J9 tek signature on all screens */}
        <footer
          className={`mt-auto bg-[#2D1C15] text-[#FDF7ED] relative z-20 border-t border-[#F0B41E]/20 ${
            showFloatingCartDock ? 'pb-[72px]' : ''
          }`}
        >
          {showSubBanner && (
            <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 md:gap-6 lg:gap-8 items-start">
                {/* Col 1: Brand & Address */}
                <div className="space-y-1">
                  <p className="font-brand-logo font-bold text-base sm:text-[17px] uppercase tracking-[0.06em] leading-tight">
                    <span className="text-[#F0B41E]">{firstWord}</span>{' '}
                    <span className="text-[#FDF7ED]">{restWords}</span>
                  </p>
                  <p className="font-brand-sans font-semibold text-[11px] tracking-[0.12em] text-[#F5EDE3]/80">
                    {storeSettings.subtitle || 'Gastronomia Periférica'}
                  </p>
                  <button
                    type="button"
                    onClick={onSelectLocais}
                    className="inline-flex items-start gap-1.5 text-left font-brand-sans text-xs text-[#F5EDE3]/85 hover:text-[#F0B41E] transition-colors leading-snug pt-0.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#F0B41E] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{storeSettings.address}</span>
                  </button>
                </div>

                {/* Col 2: Horário & Atendimento */}
                <div className="flex flex-col items-start gap-1.5 text-xs font-brand-sans border-t border-[#FDF7ED]/10 pt-3 md:border-t-0 md:pt-0">
                  <p className="font-bold text-[#F0B41E] uppercase tracking-wider text-[11px]">
                    Horário &amp; Atendimento
                  </p>
                  <p className="flex items-start gap-1.5 text-[#F5EDE3]/90 leading-snug">
                    <Clock className="w-3.5 h-3.5 text-[#F0B41E] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Funcionamento: {storeSettings.hours}</span>
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#F5EDE3]/90 hover:text-[#F0B41E] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" aria-hidden="true" />
                    <span>WhatsApp: {storeSettings.whatsapp}</span>
                  </a>
                </div>

                {/* Col 3: Redes, Pagamentos & App */}
                <div className="text-xs font-brand-sans space-y-2 border-t border-[#FDF7ED]/10 pt-3 md:border-t-0 md:pt-0">
                  <div className="flex flex-col items-start gap-1.5">
                    <p className="font-bold text-[#F0B41E] uppercase tracking-wider text-[11px]">
                      Redes &amp; Pagamentos
                    </p>
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#F5EDE3]/90 hover:text-[#F0B41E] transition-colors"
                    >
                      <Instagram className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" aria-hidden="true" />
                      <span>Instagram: {storeSettings.instagram}</span>
                    </a>
                    <p className="text-[#F5EDE3]/75">
                      {storeSettings.pixEnabled !== false && storeSettings.pixKey?.trim()
                        ? 'Pix · Dinheiro · Cartão · Voucher'
                        : 'Dinheiro · Cartão · Voucher'}
                    </p>
                  </div>
                  <div className="max-w-xs md:max-w-[230px]">
                    <PWAInstallButton />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div
            className={`${
              showSubBanner ? 'border-t border-[#FDF7ED]/10 py-2.5' : 'py-2'
            } px-3 text-center`}
          >
            <a
              href={developerWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClickDeveloperBrand}
              title="Conhecer a J9 tek — Design & Soluções (Mini-Site, Portfólio e Contato)"
              aria-label="Conhecer a J9 tek — Design & Soluções"
              className="group inline-flex items-center justify-center py-0.5 focus:outline-none active:scale-95 transition-all cursor-pointer"
            >
              <J9TekBrandLogo
                variant="metallic-dark"
                layout="wordmark"
                className="h-9 w-auto opacity-90 group-hover:opacity-100 transition-opacity"
                ariaLabel="J9 tek — Design & Soluções"
              />
            </a>
          </div>
        </footer>

        {/* Smart On-Demand Floating Cart Dock — appears ONLY on the bottom bar when the customer has cart items or an active order */}
        {showFloatingCartDock && (
          <div
            role="region"
            aria-label="Resumo rápido do pedido"
            className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex justify-center"
          >
            <button
              type="button"
              onClick={onSelectVerPedido}
              data-narrate={trackedCartCount > 0 ? 'Ver Pedido' : 'Meus Pedidos'}
              className={`pointer-events-auto w-full max-w-[452px] lg:max-w-[540px] min-h-[46px] px-4 rounded-[12px] bg-[#3E482A]/96 hover:bg-[#4B5734] backdrop-blur-md text-[#FAF6EA] border border-[#F0B41E]/30 shadow-[0_10px_28px_rgba(45,28,21,0.26)] flex items-center justify-between gap-3 font-brand-sans transition-all active:scale-[0.985] ${
                cartBumping ? 'animate-cart-added' : ''
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <ShoppingBag className="w-[17px] h-[17px] text-[#F0B41E] shrink-0" aria-hidden="true" />
                <span className="min-w-[24px] h-[24px] px-1.5 rounded-[7px] bg-[#F0B41E] text-[#2D1C15] font-price font-extrabold text-xs inline-flex items-center justify-center leading-none tabular-nums shrink-0">
                  {trackedCartCount > 0 ? trackedCartCount : badgeCount}
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.08em] truncate">
                  {trackedCartCount > 0 ? 'Ver pedido' : 'Meus pedidos'}
                </span>
              </span>

              <span className="inline-flex items-center gap-2 shrink-0">
                {trackedCartCount > 0 && cartSubtotal > 0 && (
                  <span className="font-price text-[13px] font-bold text-[#F0B41E] tabular-nums">
                    {formatBRL(cartSubtotal)}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#FAF6EA]/85 stroke-[2.2] shrink-0" aria-hidden="true" />
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { resolvePresentationCover } from '../../data/presentationCovers';
import { SmartMenuImage } from '../SmartMenuImage';
import {
  StorefrontCoverEditTrigger,
  StorefrontTextEditTrigger,
} from '../../context/StorefrontEditContext';
import {
  STORE_INFO,
  classifyDishProteinGroup,
  formatBRL,
  isStoreSundayOff,
  resolveBrandLogoUrl,
} from '../../data/catalog';
import {
  isBeverageCutout,
  resolveBeverageImage,
} from '../../data/beverageImages';
import { DEFAULT_CMS_SECTIONS } from '../../data/siteCms';
import {
  CommunityWinnerShowcase,
  DeliveryLocation,
  DeliveryZone,
  DishOption,
  MenuItemRecord,
  PortionItem,
  SiteCmsSections,
  StoreSettings,
} from '../../types/order';
import { formatSuggestionCycleLabel } from '../../services/firestoreService';
import { StoreNotifications } from '../StoreNotifications';
import { SundayScheduleBanner } from '../SundayScheduleBanner';
import {
  formatLowStockWarningLabel,
  getActiveStorefrontShift,
  isItemLowStockForShift,
  isItemOutOfStockForShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import {
  MONDAY_OPENING_SLOTS,
  getNextOpeningDayInfo,
  getStoreOperatingStatus,
} from '../../utils/sundaySchedule';
import {
  SmartSearchEntry,
  analyzeQueryIntents,
  normalizeSearchText,
  searchSmartEntriesDetailed,
} from '../../utils/smartSearchEngine';

interface OrderSuccessAlert {
  orderNumber: string;
  customerName: string;
  createdAtMs: number;
}

interface PresentationScreenProps {
  storeSettings: StoreSettings;
  cmsSections?: SiteCmsSections;
  menuItems?: MenuItemRecord[];
  dishesCatalog?: DishOption[];
  minDishPrice?: number;
  onQuickSelectDish?: (dish: DishOption) => void;
  recentOrderSuccess?: OrderSuccessAlert | null;
  onDismissOrderSuccess?: () => void;
  onViewMyOrders?: () => void;
  isNextStepBlinking?: boolean;
  onStartOrder: () => void;
  lastOrderSummary?: {
    orderNumber: string;
    itemsSummary: string;
    total: number;
  } | null;
  onRepeatLastOrder?: () => void;
}

export const PresentationScreen: React.FC<PresentationScreenProps> = ({
  storeSettings,
  cmsSections = DEFAULT_CMS_SECTIONS,
  menuItems = [],
  minDishPrice = 21.99,
  recentOrderSuccess = null,
  onDismissOrderSuccess = () => {},
  onViewMyOrders,
  onStartOrder,
  lastOrderSummary = null,
  onRepeatLastOrder,
}) => {
  const sundayOff = isStoreSundayOff();
  const [operatingStatus, setOperatingStatus] = useState(() => getStoreOperatingStatus());
  const [offHoursExpanded, setOffHoursExpanded] = useState(false);
  const [mesaCalmaOn, setMesaCalmaOn] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('fs_mesa_calma_v1') === '1';
    } catch {
      return false;
    }
  });
  const [transparencyOpen, setTransparencyOpen] = useState(false);

  const toggleMesaCalma = () => {
    setMesaCalmaOn((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('fs_mesa_calma_v1', next ? '1' : '0');
        document.documentElement.classList.toggle('mesa-calma', next);
      } catch {
        // ignore storage failures
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('mesa-calma', mesaCalmaOn);
    } catch {
      // ignore
    }
  }, [mesaCalmaOn]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOperatingStatus(getStoreOperatingStatus());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeCover = resolvePresentationCover(cmsSections.presentationCoverId);

  const bottomPhrases = [
    `Funcionamento: ${storeSettings.hours}`,
    ...(cmsSections.bottomMarqueePhrases || DEFAULT_CMS_SECTIONS.bottomMarqueePhrases),
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-2 lg:py-8 gap-3.5 lg:gap-5 text-center lg:text-left">
      <div className="w-full max-w-[440px] lg:max-w-[960px]">
        <StoreNotifications
          menuItems={menuItems}
          recentOrderSuccess={recentOrderSuccess}
          onDismissOrderSuccess={onDismissOrderSuccess}
          onViewOrder={onViewMyOrders}
        />
      </div>

      {/* Capa Editorial Oficial (Opção B): 1 Foto Grande + Selo encaixado na borda */}
      <div className="w-full max-w-[440px] lg:max-w-[960px] flex flex-col lg:grid lg:grid-cols-12 items-center gap-4 lg:gap-11 lg:px-4 animate-fade-slide-up">
        {/* Foto Editorial Grande com Selo Oficial sobreposto à borda inferior */}
        <div className="w-full lg:col-span-6 relative pb-12 sm:pb-14 lg:pb-0">
          <div className="relative rounded-[18px] overflow-hidden border border-[#2D1C15]/12 shadow-[0_14px_30px_-10px_rgba(45,28,21,0.20)] bg-[#FAF6EA]">
            <button
              type="button"
              onClick={onStartOrder}
              data-narrate="Ver cardápio completo do Farofa Suburbana"
              className="block w-full group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]/50 focus-visible:ring-inset"
            >
              <div className="aspect-[16/10] sm:aspect-[16/9] lg:aspect-[4/3] w-full overflow-hidden relative">
                <SmartMenuImage
                  key={activeCover.id}
                  src={activeCover.src}
                  alt={activeCover.alt}
                  priority
                  className="group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#2D1C15]/28 to-transparent"
                />
              </div>
            </button>
            <StorefrontCoverEditTrigger className="absolute top-3 right-3 z-20" />
          </div>

          {/* Selo circular encaixado na borda inferior da foto sobre anel creme */}
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0 lg:left-6 lg:translate-x-0 lg:-bottom-7 z-10 w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 rounded-full bg-[#FBF7F0] p-1 shadow-[0_10px_24px_rgba(45,28,21,0.18)] border border-[#2D1C15]/10">
            <img
              src={resolveBrandLogoUrl(storeSettings.logoUrl)}
              alt={`Selo ${storeSettings.storeName} - ${storeSettings.subtitle}`}
              data-brand-logo="true"
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {/* Conteúdo Editorial + Horário + Ações Principais */}
        <div className="w-full lg:col-span-6 flex flex-col items-center lg:items-start gap-3.5 lg:gap-4">
          {!operatingStatus.isOpen && (
            <div
              role="status"
              className="w-full max-w-[400px] lg:max-w-none bg-[#FDF7ED]/95 border border-[#E5A928]/50 rounded-[12px] overflow-hidden text-left"
            >
              <button
                type="button"
                onClick={() => setOffHoursExpanded((prev) => !prev)}
                aria-expanded={offHoursExpanded}
                aria-label={
                  offHoursExpanded
                    ? 'Recolher informações de horário'
                    : 'Ver detalhes do horário e agendamento'
                }
                className="w-full px-3.5 py-2 flex items-center justify-between gap-2.5 text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-brand-sans font-extrabold text-xs text-[#2D1C15] uppercase tracking-wide truncate">
                    {sundayOff
                      ? 'Domingo · Folga da Cozinha'
                      : 'Fora do horário · 10h às 15h'}
                  </p>
                  <p className="font-brand-sans text-[11px] text-[#5A3E31] truncate mt-0.5">
                    Agendamento livre disponível das 11h às 14h
                  </p>
                </div>
                {!offHoursExpanded && (
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-[8px] border border-[#2D1C15]/12 bg-[#FFFFFF]/80 text-[#2D1C15] flex items-center justify-center shrink-0"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                )}
              </button>

              {offHoursExpanded && (
                <div className="px-3.5 pb-2.5 pt-1 border-t border-[#2D1C15]/10 space-y-2">
                  <p className="font-brand-sans text-xs text-[#4F362B] leading-relaxed">
                    {sundayOff
                      ? 'Funcionamos de Segunda a Sábado, das 10:00 às 15:00. O agendamento (11:00 às 14:00) é confirmado somente após montar e enviar o pedido completo.'
                      : `${operatingStatus.label}. Funcionamos de Segunda a Sábado, das 10:00 às 15:00. O agendamento (11:00 às 14:00) é confirmado somente após montar e enviar o pedido completo.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOffHoursExpanded(false)}
                    aria-label="Recolher aviso de horário"
                    className="w-full min-h-[34px] rounded-[8px] hover:bg-[#2D1C15]/6 text-[#4F362B] font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <ChevronUp className="w-4 h-4 text-[#3E482A]" aria-hidden="true" />
                    <span>Recolher</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2 flex flex-col items-center lg:items-start">
            <h1 className="font-brand-header-title font-bold text-[22px] sm:text-[26px] lg:text-[32px] text-[#2D1C15] leading-[1.18] text-balance max-w-[420px] px-2 lg:px-0">
              <span>{cmsSections.presentationSlogan || STORE_INFO.slogan}</span>
              <StorefrontTextEditTrigger
                fieldKey="presentationSlogan"
                label="Frase principal da capa"
                scope="adm"
                multiline
                className="ml-2"
              />
            </h1>

            <p className="font-brand-sans text-xs sm:text-sm text-[#4F362B]">
              Pratos completos a partir de{' '}
              <strong className="font-price font-bold text-[#3E482A] tabular-nums">
                {formatBRL(minDishPrice)}
              </strong>
            </p>
          </div>

          {/* Main CTA Button: Quiet Luxury Minimalist Moss Green Rectangle */}
          <div className="w-full max-w-[380px] lg:max-w-[420px] space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onStartOrder}
              data-next-step="true"
              data-narrate={cmsSections.presentationCtaLabel || 'Fazer Pedido Agora'}
              className="btn-quiet-primary w-full h-[48px] px-6 flex items-center justify-center gap-2 font-brand-sans focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF6EA]"
            >
              <span>{cmsSections.presentationCtaLabel || 'FAZER PEDIDO AGORA'}</span>
              <StorefrontTextEditTrigger
                fieldKey="presentationCtaLabel"
                label="Texto do botão principal"
                scope="dev"
              />
            </button>

            {/* 1-Tap Repeat Last Order for Returning Customers */}
            {lastOrderSummary && onRepeatLastOrder && (
              <button
                type="button"
                onClick={onRepeatLastOrder}
                data-narrate={`Repetir último pedido: ${lastOrderSummary.itemsSummary}`}
                className="w-full min-h-[46px] px-4 py-2 rounded-[10px] bg-[#FFFFFF]/92 hover:bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#2D1C15] font-brand-sans flex items-center justify-between gap-2.5 text-left transition-all active:scale-[0.99] shadow-2xs"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <RotateCcw className="w-4 h-4 text-[#3E482A] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A] leading-tight">
                      Repetir Último Pedido
                    </p>
                    <p className="text-[11px] font-semibold text-[#4F362B] truncate leading-tight mt-0.5">
                      {lastOrderSummary.itemsSummary}
                    </p>
                  </div>
                </div>
                <span className="font-price text-xs font-extrabold text-[#2D1C15] shrink-0 tabular-nums">
                  {formatBRL(lastOrderSummary.total)}
                </span>
              </button>
            )}

            {/* Entidade 01 — Padrão Nórdico-Suburbano: Modo Mesa Calma + Transparência "Como preparamos hoje" */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={toggleMesaCalma}
                aria-pressed={mesaCalmaOn}
                className={`min-h-[38px] px-2.5 rounded-[8px] border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  mesaCalmaOn
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF]/88 hover:bg-[#FFFFFF] border-[#2D1C15]/14 text-[#2D1C15]'
                }`}
              >
                <span className="font-serif text-xs font-black leading-none" aria-hidden="true">
                  Aa+
                </span>
                <span className="truncate">
                  {mesaCalmaOn ? 'Mesa Calma: Ativa' : 'Letra Maior'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTransparencyOpen((prev) => !prev)}
                aria-expanded={transparencyOpen}
                className="min-h-[38px] px-2.5 rounded-[8px] bg-[#FFFFFF]/88 hover:bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#2D1C15] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#3E482A] shrink-0" aria-hidden="true" />
                <span className="truncate">Como preparamos</span>
              </button>
            </div>

            {transparencyOpen && (
              <div className="rounded-[10px] bg-[#FFFFFF]/95 border border-[#2D1C15]/14 p-3 text-left space-y-1.5 shadow-2xs">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Transparência da Cozinha Hoje</span>
                </p>
                <ul className="space-y-1 text-xs text-[#4F362B] leading-snug">
                  <li>
                    <strong className="text-[#2D1C15]">Feito na hora:</strong> panelas frescas a partir das 10h, sem reaproveitamento.
                  </li>
                  <li>
                    <strong className="text-[#2D1C15]">Tempo médio real:</strong> 20 a 35 min entre preparo e saída (avisamos antes se houver pico).
                  </li>
                  <li>
                    <strong className="text-[#2D1C15]">Foto fiel (Padrão H-03):</strong> a porção da foto é o tamanho real que chega na sua mesa.
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Optional Marquee Ticker (Only rendered when enabled by Admin) */}
      {cmsSections.showMarquees && (
        <div className="w-full max-w-[380px] lg:max-w-[760px]">
          <div className="w-full bg-[#FDF7ED]/72 backdrop-blur-xs rounded-full px-3.5 py-2 flex items-center gap-2 overflow-hidden">
            <ShieldCheck className="w-4 h-4 text-[#465032] shrink-0" />
            <div className="flex-1 overflow-hidden whitespace-nowrap">
              <div className="animate-marquee-bottom font-brand-sans font-semibold text-xs text-[#2D1C15]">
                {[0, 1].map((dup) => (
                  <span
                    key={dup}
                    className="inline-flex items-center gap-3 pr-3"
                    aria-hidden={dup === 1 ? 'true' : undefined}
                  >
                    {bottomPhrases.map((phrase) => (
                      <React.Fragment key={`${dup}-${phrase}`}>
                        <span>{phrase}</span>
                        <span className="text-[#F0B41E]">✦</span>
                      </React.Fragment>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface MenuMainScreenProps {
  storeSettings: StoreSettings;
  cmsSections?: SiteCmsSections;
  menuItems?: MenuItemRecord[];
  recentOrderSuccess?: OrderSuccessAlert | null;
  onDismissOrderSuccess?: () => void;
  onViewMyOrders?: () => void;
  isNextStepBlinking?: boolean;
  minDishPrice: number;
  minPortionPrice: number;
  minBeveragePrice: number;
  activeItemsCount: number;
  activeItemsSubtotal: number;
  onSelectAlmoco: () => void;
  onSelectPorcoes: () => void;
  onSelectBebidas: () => void;
  onGoToCartSummary: () => void;
  onGoToFinalize: () => void;
  onBackToPresentation: () => void;
  isScheduledForMonday?: boolean;
  selectedSundaySlotId?: string;
  onToggleSundaySchedule?: (enabled: boolean) => void;
  onSelectSundaySlot?: (slotId: string) => void;
  lastOrderSummary?: {
    orderNumber: string;
    itemsSummary: string;
    total: number;
  } | null;
  onRepeatLastOrder?: () => void;
  dishesCatalog?: DishOption[];
  portionsCatalog?: PortionItem[];
  deliveryZones?: DeliveryZone[];
  deliveryLocations?: DeliveryLocation[];
  onOpenLocais?: (initialQuery?: string) => void;
  onQuickSelectDish?: (dish: DishOption) => void;
  onQuickAddPortion?: (item: PortionItem) => void;
  communityWinner?: CommunityWinnerShowcase | null;
  favoriteItemIds?: string[];
  onToggleFavoriteItem?: (itemId: string, itemName?: string) => void;
  onOpenFavorites?: () => void;
  sharedDeliveryEnabled?: boolean;
  sharedDeliverySummary?: string;
  isSharedDeliveryActive?: boolean;
  onOpenSharedDeliveryHub?: () => void;
}

export const MenuMainScreen: React.FC<MenuMainScreenProps> = ({
  storeSettings,
  cmsSections = DEFAULT_CMS_SECTIONS,
  menuItems = [],
  recentOrderSuccess = null,
  onDismissOrderSuccess = () => {},
  onViewMyOrders,
  isNextStepBlinking = false,
  minDishPrice,
  minPortionPrice,
  minBeveragePrice,
  activeItemsCount,
  onSelectAlmoco,
  onSelectPorcoes,
  onSelectBebidas,
  onBackToPresentation,
  isScheduledForMonday = true,
  selectedSundaySlotId = MONDAY_OPENING_SLOTS[0].id,
  onToggleSundaySchedule = () => {},
  onSelectSundaySlot = () => {},
  lastOrderSummary = null,
  onRepeatLastOrder,
  dishesCatalog = [],
  portionsCatalog = [],
  deliveryZones = [],
  deliveryLocations = [],
  onOpenLocais,
  onQuickSelectDish,
  onQuickAddPortion,
  communityWinner = null,
  favoriteItemIds = [],
  onToggleFavoriteItem,
  onOpenFavorites,
  sharedDeliveryEnabled = false,
  sharedDeliverySummary = '',
  isSharedDeliveryActive = false,
  onOpenSharedDeliveryHub,
}) => {
  const [sundayBannerDismissed, setSundayBannerDismissed] = useState(true);
  const [scheduleConfirmedNotice, setScheduleConfirmedNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const menuChoicesAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const operatingStatus = useMemo(
    () => getStoreOperatingStatus(new Date(nowTick)),
    [nowTick]
  );
  const nextOpening = useMemo(
    () => getNextOpeningDayInfo(new Date(nowTick)),
    [nowTick]
  );
  const activeShift = getActiveStorefrontShift();

  useEffect(() => {
    if (!scheduleConfirmedNotice) return;
    const timer = window.setTimeout(() => setScheduleConfirmedNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [scheduleConfirmedNotice]);

  const activeSlotObj =
    MONDAY_OPENING_SLOTS.find((s) => s.id === selectedSundaySlotId) ??
    MONDAY_OPENING_SLOTS[0];

  const normalizedQuery = useMemo(
    () => normalizeSearchText(searchQuery),
    [searchQuery]
  );

  const queryIntent = useMemo(() => analyzeQueryIntents(searchQuery), [searchQuery]);

  type InlineSearchResultItem =
    | { kind: 'dish'; dish: DishOption; categoryLabel: string; outOfStock: boolean }
    | { kind: 'portion'; item: PortionItem; categoryLabel: string; outOfStock: boolean }
    | { kind: 'zone'; zone: DeliveryZone }
    | { kind: 'location'; location: DeliveryLocation }
    | { kind: 'info'; id: string; title: string; subtitle: string; badge: string; icon: 'clock' | 'store' | 'payment' | 'orders' | 'shared'; actionLabel: string; onAction: () => void };

  const searchResults = useMemo<InlineSearchResultItem[]>(() => {
    if (!normalizedQuery) return [];

    const payloadById = new Map<string, InlineSearchResultItem>();
    const smartEntries: SmartSearchEntry[] = [];

    for (const dish of dishesCatalog) {
      if (dish.active === false) continue;
      const group = classifyDishProteinGroup(dish);
      const categoryLabel =
        group === 'bovino'
          ? 'Almoço · Carne Bovina'
          : group === 'frango'
            ? 'Almoço · Frango'
            : group === 'peixe'
              ? 'Almoço · Peixe'
              : 'Almoço · Prato do Dia';
      const id = `dish-${dish.id}`;
      payloadById.set(id, {
        kind: 'dish',
        dish,
        categoryLabel,
        outOfStock: isItemOutOfStockForShift(dish, activeShift),
      });
      smartEntries.push({
        id,
        title: dish.name,
        subtitle: dish.description,
        category: categoryLabel,
        intentId: 'menu-catalog',
        keywords: [
          group,
          group === 'bovino' ? 'carne boi bovina bife' : '',
          dish.isSpecial ? 'prato do dia especial' : '',
          'almoco prato marmita',
        ],
        priority: dish.isSpecial ? 6 : 5,
        onSelect: () => {},
      });
    }

    for (const item of portionsCatalog) {
      if (item.active === false) continue;
      const categoryLabel =
        item.category === 'bebidas'
          ? 'Bebida'
          : item.category === 'proteinas'
            ? 'Porção · Proteína'
            : 'Porção · Acompanhamento';
      const id = `portion-${item.id}`;
      payloadById.set(id, {
        kind: 'portion',
        item,
        categoryLabel,
        outOfStock: isItemOutOfStockForShift(item, activeShift),
      });
      smartEntries.push({
        id,
        title: item.name,
        subtitle: item.subCategory || '',
        category: categoryLabel,
        intentId: 'menu-catalog',
        keywords: [
          item.category === 'bebidas'
            ? 'bebida refri suco agua gelada lata'
            : 'porcao adicional acompanhamento extra',
          item.subCategory || '',
        ],
        priority: 4,
        onSelect: () => {},
      });
    }

    for (const zone of deliveryZones) {
      if (zone.active === false) continue;
      const id = `zone-${zone.id}`;
      payloadById.set(id, { kind: 'zone', zone });
      smartEntries.push({
        id,
        title: `Entrega em ${zone.neighborhood}`,
        subtitle: zone.streets || 'Consultar ruas atendidas e taxa de entrega',
        category: 'Bairro & Taxa de Entrega',
        intentId: 'customer-delivery-address',
        keywords: [zone.neighborhood, zone.streets || '', 'bairro taxa entrega frete endereco'],
        priority: 3,
        onSelect: () => {},
      });
    }

    for (const loc of deliveryLocations) {
      if (loc.active === false) continue;
      const id = `loc-${loc.id}`;
      payloadById.set(id, { kind: 'location', location: loc });
      smartEntries.push({
        id,
        title: loc.name,
        subtitle: `${loc.neighborhood}${loc.reference ? ` · Ref.: ${loc.reference}` : ''}`,
        category: 'Endereço & Taxa',
        intentId: 'customer-delivery-address',
        keywords: [
          loc.name,
          loc.neighborhood,
          loc.reference || '',
          ...(loc.aliases || []),
          ...(loc.ceps || []),
          ...(loc.subSectors || []),
          loc.classification || '',
          'rua beco travessa avenida endereco taxa entrega frete cep',
        ],
        priority: 3,
        onSelect: () => {},
      });
    }

    // Store info, payment & orders general search shortcuts
    const infoShortcuts: Array<Extract<InlineSearchResultItem, { kind: 'info' }> & { intentId: SmartSearchEntry['intentId']; keywords: string[] }> = [
      {
        kind: 'info',
        id: 'info-horario',
        title: `Horário: ${storeSettings.hours}`,
        subtitle: operatingStatus.label,
        badge: operatingStatus.isOpen ? 'Aberto' : 'Agendamento',
        icon: 'clock',
        actionLabel: 'Ver Local',
        intentId: 'customer-store-info',
        keywords: ['horario', 'abre', 'fecha', 'funcionamento', 'aberto', 'fechado', 'domingo', 'sabado'],
        onAction: () => onOpenLocais?.(),
      },
      {
        kind: 'info',
        id: 'info-retirada',
        title: 'Endereço da Loja & Retirada no Balcão',
        subtitle: storeSettings.address,
        badge: 'Retirada Grátis',
        icon: 'store',
        actionLabel: 'Abrir Mapa',
        intentId: 'customer-store-info',
        keywords: ['endereco', 'retirar', 'retirada', 'balcao', 'onde fica', 'localizacao', 'mapa', 'buscar'],
        onAction: () => onOpenLocais?.(),
      },
      {
        kind: 'info',
        id: 'info-pagamento',
        title:
          storeSettings.pixEnabled !== false && storeSettings.pixKey?.trim()
            ? 'Formas de Pagamento: PIX, Dinheiro e Cartão'
            : 'Formas de Pagamento: Dinheiro e Cartão',
        subtitle:
          storeSettings.pixEnabled !== false && storeSettings.pixKey?.trim()
            ? 'Aceitamos PIX, dinheiro com troco e cartões de crédito, débito e voucher.'
            : 'Aceitamos dinheiro com troco e cartões de crédito, débito e voucher.',
        badge: 'Pagamento',
        icon: 'payment',
        actionLabel: 'Ver Cardápio',
        intentId: 'customer-payment-info',
        keywords: ['pagamento', 'pagar', 'pix', 'cartao', 'credito', 'debito', 'voucher', 'dinheiro', 'troco', 'cupom'],
        onAction: () => setSearchQuery(''),
      },
    ];

    if (sharedDeliveryEnabled && onOpenSharedDeliveryHub) {
      infoShortcuts.push({
        kind: 'info',
        id: 'info-entrega-compartilhada',
        title: 'Entrega Compartilhada (Amigos, Vizinhos ou Trabalho)',
        subtitle:
          sharedDeliverySummary ||
          'Cada pessoa monta e paga a própria marmita na mesma entrega',
        badge: isSharedDeliveryActive ? 'Ativa' : 'Compartilhar',
        icon: 'shared',
        actionLabel: 'Abrir',
        intentId: 'customer-delivery-address',
        keywords: [
          'entrega compartilhada',
          'compartilhar entrega',
          'amigo',
          'amigos',
          'colega',
          'colegas',
          'vizinho',
          'familia',
          'dividir',
          'rachar',
          'frete',
          'lote',
          'empresa',
          'grupo',
          'junto',
        ],
        onAction: () => {
          setSearchQuery('');
          onOpenSharedDeliveryHub();
        },
      });
    }

    if (onViewMyOrders) {
      infoShortcuts.push({
        kind: 'info',
        id: 'info-meus-pedidos',
        title: 'Meus Pedidos (Acompanhar ao Vivo)',
        subtitle: 'Confira status do preparo, confirmação e histórico para repetir',
        badge: 'Pedidos',
        icon: 'orders',
        actionLabel: 'Abrir',
        intentId: 'customer-orders',
        keywords: ['meus pedidos', 'acompanhar', 'status', 'rastrear', 'historico', 'repetir'],
        onAction: onViewMyOrders,
      });
    }

    for (const info of infoShortcuts) {
      payloadById.set(info.id, info);
      smartEntries.push({
        id: info.id,
        title: info.title,
        subtitle: info.subtitle,
        category: 'Informações',
        intentId: info.intentId,
        keywords: info.keywords,
        priority: 3,
        onSelect: () => {},
      });
    }

    const detailed = searchSmartEntriesDetailed(smartEntries, searchQuery, 12);
    return detailed
      .map((res) => payloadById.get(res.entry.id))
      .filter((item): item is InlineSearchResultItem => Boolean(item));
  }, [
    normalizedQuery,
    searchQuery,
    dishesCatalog,
    portionsCatalog,
    deliveryZones,
    deliveryLocations,
    activeShift,
    storeSettings,
    operatingStatus,
    onOpenLocais,
    onViewMyOrders,
    sharedDeliveryEnabled,
    sharedDeliverySummary,
    isSharedDeliveryActive,
    onOpenSharedDeliveryHub,
  ]);

  return (
    <div className="animate-menu-reveal relative flex-1 flex flex-col gap-3.5 lg:gap-5 pb-2">
      {/* Main Screen Simple Notification System */}
      <StoreNotifications
        menuItems={menuItems}
        recentOrderSuccess={recentOrderSuccess}
        onDismissOrderSuccess={onDismissOrderSuccess}
        onViewOrder={onViewMyOrders}
      />

      {/* Clean Editorial Menu Header — borderless < back control + pure title without horizontal lines */}
      <div className="relative py-1 text-center">
        <button
          type="button"
          onClick={onBackToPresentation}
          aria-label="Voltar para a tela inicial"
          data-narrate="Voltar para a tela inicial"
          className="absolute top-1/2 -translate-y-1/2 left-0 min-h-[38px] px-1 bg-transparent text-[#2D1C15] hover:text-[#3E482A] font-brand-sans text-xs font-semibold tracking-wide flex items-center justify-center gap-0.5 transition-colors active:scale-95"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2] shrink-0" />
          <span className="hidden sm:inline">Início</span>
        </button>

        <h1 className="font-brand-impact text-2xl sm:text-[28px] tracking-widest text-[#2D1C15] uppercase leading-none">
          {cmsSections.menuTitle || 'CARDÁPIO'}
        </h1>
      </div>

      {/* Multi-Keyword Instant Search Bar (100% local in-memory — R$ 0 cost) */}
      {(dishesCatalog.length > 0 || portionsCatalog.length > 0) && (
        <div className="w-full space-y-2.5">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 w-4 h-4 text-[#6B4D3E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar prato, bebida, rua, bairro, taxa ou horário..."
              aria-label="Buscar pratos, bebidas, endereços, taxas ou informações da loja"
              className="w-full min-h-[48px] pl-10 pr-11 rounded-[12px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm font-brand-sans font-medium text-[#2D1C15] placeholder:text-[#6B4D3E]/75 focus:outline-none focus:border-[#3E482A] focus:ring-2 focus:ring-[#3E482A]/20 shadow-xs"
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="absolute right-1.5 min-w-[40px] min-h-[40px] rounded-[8px] flex items-center justify-center text-[#4F362B] hover:bg-[#F5EDE3] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {normalizedQuery.length > 0 && (
            <div
              role="region"
              aria-label="Resultados da busca no cardápio e endereços"
              className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-[16px] p-3 space-y-2 shadow-[0_8px_20px_-6px_rgba(45,28,21,0.1)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#2D1C15]/10">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <p className="font-brand-sans text-xs font-bold text-[#3E482A] uppercase tracking-wide">
                    {searchResults.length === 0
                      ? 'Nenhum resultado encontrado'
                      : `${searchResults.length} ${
                          searchResults.length === 1 ? 'resultado encontrado' : 'resultados encontrados'
                        }`}
                  </p>
                  {queryIntent.topIntent && queryIntent.meaningfulTokens.length >= 2 && (
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E] bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-[3px] px-2 py-0.5">
                      {queryIntent.topIntent.label}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="font-brand-sans text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] uppercase"
                >
                  Fechar busca
                </button>
              </div>

              {searchResults.length === 0 ? (
                <p className="font-brand-sans text-xs text-[#6B4D3E] py-2 text-center">
                  Tente combinar palavras como <strong>frango parmegiana</strong>,{' '}
                  <strong>rua barcelona cachambi</strong>, <strong>taxa jacarezinho</strong> ou{' '}
                  <strong>horário</strong>.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {searchResults.map((entry) => {
                    if (entry.kind === 'dish') {
                      const { dish, categoryLabel, outOfStock } = entry;
                      const matchedMenuRecord = menuItems.find((m) => m.id === dish.id);
                      const dishEffectiveStock = matchedMenuRecord
                        ? resolveEffectiveItemStock(matchedMenuRecord, activeShift)
                        : null;
                      const dishLowStock =
                        !outOfStock &&
                        Boolean(matchedMenuRecord) &&
                        isItemLowStockForShift(matchedMenuRecord!, activeShift);
                      return (
                        <div
                          key={`dish-${dish.id}`}
                          className="flex items-center justify-between gap-2.5 p-2 rounded-[10px] bg-[#FAF6EA] border border-[#2D1C15]/10"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <SmartMenuImage
                              src={dish.image}
                              alt={dish.name}
                              containerClassName="w-12 h-12 shrink-0 rounded-none border border-[#2D1C15]/10"
                            />
                            <div className="min-w-0">
                              <p className="font-brand-sans text-[10px] font-bold uppercase tracking-wider text-[#3E482A]">
                                {categoryLabel}
                              </p>
                              <p className="font-brand-sans text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                                {dish.name}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-price text-xs font-bold text-[#4F362B]">
                                  {formatBRL(dish.price)}
                                </p>
                                {dishLowStock && typeof dishEffectiveStock === 'number' && (
                                  <span className="font-brand-sans text-[10px] font-bold text-[#8A5A00]">
                                    · {formatLowStockWarningLabel(dishEffectiveStock)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {onToggleFavoriteItem && (() => {
                              const isFav = favoriteItemIds.includes(dish.id);
                              return (
                                <button
                                  type="button"
                                  onClick={() => onToggleFavoriteItem(dish.id, dish.name)}
                                  aria-pressed={isFav}
                                  aria-label={
                                    isFav
                                      ? `Remover ${dish.name} dos favoritos`
                                      : `Salvar ${dish.name} nos favoritos`
                                  }
                                  title={isFav ? 'Salvo nos favoritos' : 'Salvar nos favoritos'}
                                  className={`w-9 h-10 flex items-center justify-center transition-colors ${
                                    isFav
                                      ? 'text-[#3E482A]'
                                      : 'text-[#6B4D3E]/55 hover:text-[#3E482A]'
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-4 h-4 ${isFav ? 'fill-[#3E482A]' : ''}`}
                                  />
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              disabled={outOfStock}
                              onClick={() => {
                                if (outOfStock) return;
                                setSearchQuery('');
                                if (onQuickSelectDish) {
                                  onQuickSelectDish(dish);
                                } else {
                                  onSelectAlmoco();
                                }
                              }}
                              data-narrate={`Montar ${dish.name}`}
                              className="shrink-0 min-h-[42px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-45 text-[#FAF6EA] font-brand-sans text-[11px] font-bold uppercase tracking-wider"
                            >
                              {outOfStock ? 'Esgotado' : 'Montar'}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    if (entry.kind === 'portion') {
                      const { item, categoryLabel, outOfStock } = entry;
                      const isDrink = item.category === 'bebidas';
                      const isCutout =
                        isDrink && isBeverageCutout(item.id, item.subCategory, item.name);
                      const imgSrc = isDrink
                        ? resolveBeverageImage(item.id, item.subCategory, item.image, item.name)
                        : item.image;

                      return (
                        <div
                          key={`portion-${item.id}`}
                          className="flex items-center justify-between gap-2.5 p-2 rounded-[10px] bg-[#FAF6EA] border border-[#2D1C15]/10"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <SmartMenuImage
                              src={imgSrc}
                              alt={item.name}
                              fit={isCutout ? 'contain' : 'cover'}
                              fallbackKind={isDrink ? 'beverage' : 'food'}
                              containerClassName={`w-12 h-12 shrink-0 rounded-none border border-[#2D1C15]/10 ${
                                isCutout ? 'p-0.5' : ''
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="font-brand-sans text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                                {categoryLabel}
                              </p>
                              <p className="font-brand-sans text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                                {item.name}
                              </p>
                              <p className="font-price text-xs font-bold text-[#4F362B]">
                                {formatBRL(item.price)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {onToggleFavoriteItem && (() => {
                              const isFav = favoriteItemIds.includes(item.id);
                              return (
                                <button
                                  type="button"
                                  onClick={() => onToggleFavoriteItem(item.id, item.name)}
                                  aria-pressed={isFav}
                                  aria-label={
                                    isFav
                                      ? `Remover ${item.name} dos favoritos`
                                      : `Salvar ${item.name} nos favoritos`
                                  }
                                  title={isFav ? 'Salvo nos favoritos' : 'Salvar nos favoritos'}
                                  className={`w-9 h-10 flex items-center justify-center transition-colors ${
                                    isFav
                                      ? 'text-[#3E482A]'
                                      : 'text-[#6B4D3E]/55 hover:text-[#3E482A]'
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-4 h-4 ${isFav ? 'fill-[#3E482A]' : ''}`}
                                  />
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              disabled={outOfStock}
                              onClick={() => {
                                if (outOfStock) return;
                                if (onQuickAddPortion) {
                                  onQuickAddPortion(item);
                                } else if (isDrink) {
                                  onSelectBebidas();
                                } else {
                                  onSelectPorcoes();
                                }
                              }}
                              data-narrate={`Adicionar ${item.name}`}
                              className="shrink-0 min-h-[42px] px-3 rounded-[3px] bg-[#2D1C15] hover:brightness-110 disabled:opacity-45 text-[#FAF6EA] font-brand-sans text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1"
                            >
                              {outOfStock ? (
                                <span>Esgotado</span>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Adicionar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    if (entry.kind === 'zone') {
                      const { zone } = entry;
                      return (
                        <div
                          key={`zone-${zone.id}`}
                          className="flex items-center justify-between gap-2.5 p-2 rounded-[10px] bg-[#FAF6EA] border border-[#2D1C15]/10"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-[6px] bg-[#EEF3EB] border border-[#3E482A]/20 flex items-center justify-center shrink-0">
                              <MapPin className="w-4 h-4 text-[#3E482A]" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-brand-sans text-[10px] font-bold uppercase tracking-wider text-[#3E482A]">
                                Bairro · Entrega
                              </p>
                              <p className="font-brand-sans text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                                {zone.neighborhood}
                              </p>
                              <p className="font-price text-xs font-bold text-[#4F362B]">
                                {zone.fee > 0 ? formatBRL(zone.fee) : 'A confirmar'} · ~{zone.estimatedMinutes} min
                              </p>
                            </div>
                          </div>
                          {onOpenLocais && (
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                onOpenLocais(zone.neighborhood);
                              }}
                              className="shrink-0 min-h-[42px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] font-brand-sans text-[11px] font-bold uppercase tracking-wider"
                            >
                              Ver Ruas
                            </button>
                          )}
                        </div>
                      );
                    }

                    if (entry.kind === 'location') {
                      const { location } = entry;
                      return (
                        <div
                          key={`loc-${location.id}`}
                          className="flex items-center justify-between gap-2.5 p-2 rounded-[10px] bg-[#FAF6EA] border border-[#2D1C15]/10"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-[6px] bg-[#EEF3EB] border border-[#3E482A]/20 flex items-center justify-center shrink-0">
                              <MapPin className="w-4 h-4 text-[#3E482A]" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-brand-sans text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] truncate">
                                {location.neighborhood}
                              </p>
                              <p className="font-brand-sans text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                                {location.name}
                              </p>
                              <p className="font-price text-xs font-bold text-[#4F362B]">
                                {location.effectiveFee > 0 ? formatBRL(location.effectiveFee) : 'Taxa a confirmar'}
                              </p>
                            </div>
                          </div>
                          {onOpenLocais && (
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                onOpenLocais(location.name);
                              }}
                              className="shrink-0 min-h-[42px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] font-brand-sans text-[11px] font-bold uppercase tracking-wider"
                            >
                              Selecionar
                            </button>
                          )}
                        </div>
                      );
                    }

                    const InfoIcon =
                      entry.icon === 'clock'
                        ? Clock
                        : entry.icon === 'store'
                          ? Store
                          : entry.icon === 'payment'
                            ? CreditCard
                            : entry.icon === 'shared'
                              ? Users
                              : CheckCircle2;
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-[10px] bg-[#FAF6EA] border border-[#2D1C15]/10"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-[6px] bg-[#F4ECE1] border border-[#2D1C15]/12 flex items-center justify-center shrink-0">
                            <InfoIcon className="w-4 h-4 text-[#3E482A]" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-brand-sans text-[10px] font-bold uppercase tracking-wider text-[#3E482A]">
                              {entry.badge}
                            </p>
                            <p className="font-brand-sans text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                              {entry.title}
                            </p>
                            <p className="font-brand-sans text-[11px] text-[#6B4D3E] truncate">
                              {entry.subtitle}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={entry.onAction}
                          className="shrink-0 min-h-[42px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] font-brand-sans text-[11px] font-bold uppercase tracking-wider"
                        >
                          {entry.actionLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!operatingStatus.isOpen && sundayBannerDismissed ? (
        <div
          role="status"
          aria-live="polite"
          className={`w-full rounded-[12px] border text-[#2D1C15] transition-colors ${
            isScheduledForMonday
              ? 'border-[#3E482A]/35 bg-[#EEF3EB]/90'
              : 'border-[#E5A928]/55 bg-[#FDF7ED]/95'
          }`}
        >
          <div className="px-3.5 py-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSundayBannerDismissed(false)}
              aria-expanded={false}
              aria-label="Abrir aviso de horário e pré-agendamento"
              className="flex items-center gap-2 min-w-0 flex-1 text-left"
            >
              <CalendarClock
                className={`w-4 h-4 shrink-0 ${
                  isScheduledForMonday ? 'text-[#3E482A]' : 'text-[#8A5A10]'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-brand-sans text-xs font-extrabold text-[#2D1C15] truncate">
                  {isScheduledForMonday
                    ? `Pré-agendamento: ${nextOpening.relativePrefix} · ${activeSlotObj.startTime}–${activeSlotObj.endTime}`
                    : nextOpening.isSundayNow
                      ? 'Domingo · Folga da Cozinha'
                      : 'Fora do horário · 10h às 15h'}
                </p>
                <p className="font-brand-sans text-[11px] text-[#5A3E31] truncate">
                  {isScheduledForMonday
                    ? 'Confirmado somente ao finalizar o pedido completo'
                    : 'Escolha o horário e conclua o pedido para agendar'}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {isScheduledForMonday && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleSundaySchedule(false);
                    setScheduleConfirmedNotice(null);
                  }}
                  aria-label="Excluir pré-agendamento"
                  title="Excluir pré-agendamento"
                  className="w-8 h-8 rounded-[8px] border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSundayBannerDismissed(false)}
                aria-expanded={false}
                aria-label="Expandir opções de horário"
                className="w-8 h-8 rounded-[8px] border border-[#2D1C15]/12 bg-[#FFFFFF]/80 text-[#2D1C15] flex items-center justify-center shrink-0"
              >
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <SundayScheduleBanner
          isScheduledForMonday={isScheduledForMonday}
          selectedSlotId={selectedSundaySlotId}
          hasOrderItems={activeItemsCount > 0}
          onToggleSchedule={onToggleSundaySchedule}
          onSelectSlot={onSelectSundaySlot}
          confirmCtaLabel={
            activeItemsCount > 0
              ? 'Salvar Horário e Continuar Pedido'
              : 'Salvar Horário e Montar Pedido'
          }
          onConfirmSchedule={(windowLabel, dayLabel) => {
            setSundayBannerDismissed(true);
            setScheduleConfirmedNotice(
              `Horário ${windowLabel} (${dayLabel}) pré-selecionado. O agendamento só será confirmado ao concluir e enviar o pedido completo.`
            );
            window.requestAnimationFrame(() => {
              menuChoicesAnchorRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            });
          }}
          onDismiss={() => setSundayBannerDismissed(true)}
          onBackToHome={onBackToPresentation}
        />
      )}

      {scheduleConfirmedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="w-full rounded-[14px] border border-[#3E482A]/40 bg-[#3E482A] text-[#FAF6EA] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#F0B41E] shrink-0" aria-hidden="true" />
            <p className="font-brand-sans text-xs font-bold leading-snug">
              {scheduleConfirmedNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScheduleConfirmedNotice(null)}
            aria-label="Fechar confirmação de agendamento"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#FAF6EA]/80 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div ref={menuChoicesAnchorRef} className="scroll-mt-24" />

      {/* Discreet 1-Tap Repeat Last Order Card for Returning Customers */}
      {lastOrderSummary && onRepeatLastOrder && (
        <div className="relative overflow-hidden w-full bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[16px] px-3.5 py-3 shadow-[0_6px_18px_-6px_rgba(45,28,21,0.08)] flex items-center justify-between gap-3">
          <img
            src={resolveBrandLogoUrl()}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none select-none absolute -right-4 -bottom-4 w-24 h-24 object-contain opacity-[0.06] grayscale-[15%]"
          />
          <div className="relative z-10 min-w-0 flex-1">
            <p className="font-brand-sans font-bold text-[10px] uppercase tracking-[0.14em] text-[#3E482A]">
              Seu Último Pedido
            </p>
            <p className="font-brand-sans font-semibold text-xs sm:text-[13px] text-[#2D1C15] truncate mt-0.5">
              {lastOrderSummary.itemsSummary}
            </p>
            <p className="font-price text-[11px] font-semibold text-[#6B4D3E]">
              {formatBRL(lastOrderSummary.total)}
            </p>
          </div>
          <button
            type="button"
            onClick={onRepeatLastOrder}
            data-narrate={`Repetir último pedido: ${lastOrderSummary.itemsSummary}`}
            className="relative z-10 shrink-0 h-10 px-3.5 bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-semibold text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Repetir</span>
          </button>
        </div>
      )}

      {/* Selo Comunitário — Sugestão Vencedora do Mês (100% livre de PII: apenas primeiro nome + bairro) */}
      {communityWinner?.active && communityWinner.dishName && (
        <div
          role="region"
          aria-label="Prato sugerido pela vizinhança"
          className="w-full bg-[#FBF7F0] border border-[#F0B41E]/65 rounded-[16px] px-3.5 py-3 shadow-[0_6px_18px_-6px_rgba(45,28,21,0.08)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg bg-[#F0B41E] text-[#2D1C15] flex items-center justify-center shrink-0 mt-0.5">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-brand-sans font-extrabold text-[10px] uppercase tracking-[0.12em] text-[#3E482A]">
                Prato Sugerido pela Vizinhança · {formatSuggestionCycleLabel(communityWinner.cycleKey)}
              </p>
              <p className="font-brand-sans font-extrabold text-sm text-[#2D1C15] leading-snug mt-0.5">
                {communityWinner.dishName}
              </p>
              <p className="font-brand-sans text-[11px] text-[#6B4D3E] mt-0.5">
                Ideia de <strong className="text-[#2D1C15]">{communityWinner.firstName}</strong>
                {communityWinner.neighborhood ? ` (${communityWinner.neighborhood})` : ''}
              </p>
            </div>
          </div>
          {onOpenFavorites && (
            <button
              type="button"
              onClick={onOpenFavorites}
              data-narrate="Sugerir um prato nos Favoritos"
              className="shrink-0 min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-semibold text-[11px] uppercase tracking-wider transition-all active:scale-95"
            >
              Sugerir Prato
            </button>
          )}
        </div>
      )}

      {/* Category Cards: Visual Hierarchy 1 + 2 (Hero Almoço + Side-by-Side Complementary Cards with 3px Accent Stripes) */}
      <div className="w-full max-w-3xl mx-auto space-y-3 sm:space-y-4">
        {/* Card 1 (Protagonist): PRATOS FEITOS / ESCOLHA SEU ALMOÇO */}
        <button
          type="button"
          onClick={onSelectAlmoco}
          data-next-step={activeItemsCount === 0 ? 'true' : undefined}
          data-narrate={cmsSections.menuAlmocoTitle || 'Escolha seu Almoço'}
          className={`w-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D1C15]/70 focus-visible:ring-offset-2 active:scale-[0.985] transition-transform rounded-[16px] overflow-hidden border border-[#2D1C15]/12 shadow-[0_8px_22px_-6px_rgba(45,28,21,0.14)] bg-[#3E482A] flex flex-col ${
            activeItemsCount === 0 && isNextStepBlinking
              ? 'animate-next-step-blink ring-4 ring-[#3E482A]/45'
              : ''
          }`}
        >
          <div className="h-44 sm:h-52 md:h-56 w-full overflow-hidden rounded-none bg-[#FAF6EA]">
            <SmartMenuImage
              src="/assets/cropped/card_almoco.webp"
              alt="Prato executivo completo de almoço caseiro"
              priority
              className="group-hover:scale-[1.03] transition-transform duration-500"
            />
          </div>

          <div className="menu-band-almoco px-4 py-3.5 flex items-center justify-between gap-3">
            <h2 className="font-brand-impact text-xl sm:text-2xl text-[#FAF6EA] tracking-wide leading-none uppercase inline-flex items-center gap-2 flex-wrap">
              <span>{cmsSections.menuAlmocoTitle || 'ESCOLHA SEU ALMOÇO'}</span>
              <StorefrontTextEditTrigger
                fieldKey="menuAlmocoTitle"
                label="Título do card Almoço"
                scope="adm"
              />
            </h2>
            <span className="shrink-0 inline-flex items-center gap-1 font-price font-bold text-xs text-[#F2CE6E] tabular-nums">
              <span>a partir de {formatBRL(minDishPrice)}</span>
              <ChevronRight className="w-4 h-4 text-[#F2CE6E] stroke-[2.4]" aria-hidden="true" />
            </span>
          </div>
        </button>

        {/* Secondary Complementary Pair (2 Columns): PORÇÕES | ADICIONAIS & BEBIDAS */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Card 2: PORÇÕES | ADICIONAIS (Clean white surface + 3px Marrom Café stripe) */}
          <button
            type="button"
            onClick={onSelectPorcoes}
            data-narrate={
              !cmsSections.menuPorcoesTitle || cmsSections.menuPorcoesTitle === 'PORÇÕES'
                ? 'Porções e Adicionais'
                : cmsSections.menuPorcoesTitle
            }
            className="w-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D1C15]/70 focus-visible:ring-offset-2 active:scale-[0.985] transition-transform rounded-[14px] overflow-hidden border border-[#2D1C15]/12 bg-[#FFFFFF] flex flex-col"
          >
            <div className="h-24 sm:h-32 md:h-36 w-full overflow-hidden rounded-none bg-[#FAF6EA]">
              <SmartMenuImage
                src="/assets/cropped/card_porcoes.webp"
                alt="Porções extras e adicionais"
                className="group-hover:scale-[1.03] transition-transform duration-500"
              />
            </div>

            <div className="h-[3px] w-full bg-[#2D1C15] shrink-0" aria-hidden="true" />

            <div className="px-3 sm:px-3.5 py-2.5 sm:py-3 flex-1 flex flex-col justify-between gap-1">
              <h2 className="font-brand-impact text-sm sm:text-base text-[#2D1C15] tracking-wide leading-tight uppercase inline-flex items-center gap-1.5 flex-wrap">
                <span>
                  {!cmsSections.menuPorcoesTitle || cmsSections.menuPorcoesTitle === 'PORÇÕES'
                    ? 'PORÇÕES | ADICIONAIS'
                    : cmsSections.menuPorcoesTitle}
                </span>
                <StorefrontTextEditTrigger
                  fieldKey="menuPorcoesTitle"
                  label="Título do card Porções"
                  scope="adm"
                />
              </h2>
              <span className="font-price font-semibold text-[11px] sm:text-xs text-[#6B4D3E] tabular-nums">
                a partir de {formatBRL(minPortionPrice)}
              </span>
            </div>
          </button>

          {/* Card 3: BEBIDAS (Clean white surface + 3px Azul Mineral Claro harmônico) */}
          <button
            type="button"
            onClick={onSelectBebidas}
            data-narrate={cmsSections.menuBebidasTitle || 'Bebidas'}
            className="w-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D1C15]/70 focus-visible:ring-offset-2 active:scale-[0.985] transition-transform rounded-[14px] overflow-hidden border border-[#2D1C15]/12 bg-[#FFFFFF] flex flex-col"
          >
            <div className="h-24 sm:h-32 md:h-36 w-full overflow-hidden rounded-none bg-[#FAF6EA]">
              <SmartMenuImage
                src={resolveBeverageImage('bebida-suco-laranja-500ml', 'sucos-500ml')}
                alt="Suco de laranja de garrafa 500 ml gelado"
                fallbackKind="beverage"
                className="group-hover:scale-[1.03] transition-transform duration-500"
              />
            </div>

            <div className="h-[3px] w-full bg-[#6A93A8] shrink-0" aria-hidden="true" />

            <div className="px-3 sm:px-3.5 py-2.5 sm:py-3 flex-1 flex flex-col justify-between gap-1">
              <h2 className="font-brand-impact text-sm sm:text-base text-[#2D1C15] tracking-wide leading-tight uppercase inline-flex items-center gap-1.5 flex-wrap">
                <span>{cmsSections.menuBebidasTitle || 'BEBIDAS'}</span>
                <StorefrontTextEditTrigger
                  fieldKey="menuBebidasTitle"
                  label="Título do card Bebidas"
                  scope="adm"
                />
              </h2>
              <span className="font-price font-semibold text-[11px] sm:text-xs text-[#6B4D3E] tabular-nums">
                a partir de {formatBRL(minBeveragePrice)}
              </span>
            </div>
          </button>
        </div>

        {/* Calm Scandinavian Entry Card: Entrega Compartilhada (Amigos, Vizinhos ou Trabalho) */}
        {sharedDeliveryEnabled && onOpenSharedDeliveryHub && (
          <div
            role="region"
            aria-label="Entrega Compartilhada"
            className={`w-full rounded-[16px] border px-3.5 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
              isSharedDeliveryActive
                ? 'bg-[#EEF3EB] border-[#3E482A]/35'
                : 'bg-[#FFFFFF] border-[#2D1C15]/12 shadow-[0_6px_18px_-6px_rgba(45,28,21,0.06)]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-[#EEF3EB] border border-[#3E482A]/20 text-[#3E482A] flex items-center justify-center shrink-0 mt-0.5">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-brand-sans font-extrabold text-[10px] uppercase tracking-[0.12em] text-[#3E482A]">
                  {isSharedDeliveryActive
                    ? 'Entrega Compartilhada Ativa'
                    : 'Entrega Compartilhada · Amigos, Vizinhos ou Trabalho'}
                </p>
                <p className="font-brand-sans font-extrabold text-xs sm:text-[13px] text-[#2D1C15] leading-snug mt-0.5">
                  Peça junto na mesma viagem — cada pessoa monta e paga o seu
                </p>
                {sharedDeliverySummary && (
                  <p className="font-brand-sans text-[11px] text-[#6B4D3E] mt-0.5 leading-snug">
                    {sharedDeliverySummary}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSharedDeliveryHub}
              data-narrate="Abrir Entrega Compartilhada para pedir com amigos ou colegas"
              className={`shrink-0 min-h-[42px] px-3.5 rounded-[10px] font-brand-sans font-bold text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                isSharedDeliveryActive
                  ? 'bg-[#3E482A] hover:brightness-110 text-[#FAF6EA]'
                  : 'bg-[#FAF6EA] hover:bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A]'
              }`}
            >
              <span>{isSharedDeliveryActive ? 'Ver Lote' : 'Como Funciona'}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

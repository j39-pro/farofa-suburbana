import {
  DishOption,
  PratoDiaSchedule,
  ScheduleFrequency,
  SiteCmsConfig,
  SiteCmsSections,
} from '../types/order';
import {
  ACCOMPANIMENT_OPTIONS,
  GARNISH_OPTIONS,
  RICE_OPTIONS,
  STORE_INFO,
  getTodayDateKey,
} from './catalog';
import {
  StockShift,
  getActiveStorefrontShift,
  isItemOutOfStockForShift,
  resolveEffectiveItemStock,
} from '../utils/shiftStock';

import {
  DEFAULT_PRESENTATION_COVER_ID,
  isValidPresentationCoverId,
} from './presentationCovers';
import {
  DEFAULT_BACKDROP_TEMPLATE_ID,
  isValidBackdropTemplateId,
} from '../utils/backdropTemplates';

export const DEFAULT_CMS_SECTIONS: SiteCmsSections = {
  presentationCoverId: DEFAULT_PRESENTATION_COVER_ID,
  storefrontBackdropId: DEFAULT_BACKDROP_TEMPLATE_ID,
  presentationSlogan: STORE_INFO.slogan,
  presentationCtaLabel: 'FAZER PEDIDO AGORA',
  showMarquees: false,
  marqueeSchedule: {
    enabled: false,
    daysOfWeek: [5],
    startTime: '10:00',
    endTime: '15:00',
    promoPhrase: 'Hoje tem Feijoada Completa no capricho!',
  },
  topMarqueePhrases: [
    'Culinária Tradicional',
    'Pratos Clássicos',
    'Porções Generosas',
    'Tempero de Verdade',
    'Alimento Nutritivo',
    'Sabor Nota 10',
    'Feito com Carinho',
  ],
  bottomMarqueePhrases: [
    'Aceitamos dinheiro, cartão e Pix',
    'Entregamos quentinho no conforto da sua casa',
    'Tenha um bom dia!',
  ],
  menuTitle: 'CARDÁPIO',
  menuSubtitle: 'Escolha uma opção para montar seu pedido',
  menuAlmocoEyebrow: 'Monte em 4 etapas',
  menuAlmocoTitle: 'ESCOLHA SEU ALMOÇO',
  menuAlmocoSubtitle: 'Prato principal + Arroz + Guarnição + Acompanhamentos',
  menuPorcoesEyebrow: 'Proteínas • Fritas • Adicionais',
  menuPorcoesTitle: 'PORÇÕES | ADICIONAIS',
  menuPorcoesSubtitle: 'Contrafilé, franguinho, batata frita, ovo, feijão e mais',
  menuBebidasTitle: 'BEBIDAS',
  menuBebidasSubtitle: 'Refrigerantes, Guaravita, sucos e água',
  pratosTitle: 'PRATOS (ESCOLHA UM)',
  pratosSubtitle: 'Toque em um prato para ver a foto em destaque e escolher',
  pratoDoDiaBadge: 'PRATO DO DIA',
  bovinoCarouselTitle: 'Carnes Bovinas',
  frangoCarouselTitle: 'Carnes de Frango',
  peixeCarouselTitle: 'Peixe',
  outrosCarouselTitle: 'Outras Opções',
  arrozTitle: 'QUAL ARROZ VOCÊ PREFERE?',
  arrozSubtitle: 'Porção caprichada inclusa no seu prato.',
  guarnicaoTitle: 'GUARNIÇÃO',
  guarnicaoSubtitle: 'Acompanha seu prato sem custo extra.',
  acompanhamentosTitle: 'ACOMPANHAMENTOS',
  acompanhamentosSubtitle: 'Selecione um, os dois ou nenhum (Incluso)',
  acompanhamentosNotesLabel: 'Observação do prato (opcional)',
  acompanhamentosNotesPlaceholder: 'Ex: Sem cebola, bife bem passado, feijão separado...',
  acompanhamentosConfirmLabel: 'CONFIRMAR PRATO',
  porcoesTitle: 'PORÇÕES | ADICIONAIS',
  bebidasTitle: 'BEBIDAS',
  porcoesSubtitle: 'Toque nas categorias abaixo',
  porcoesNotesLabel: 'Observação das porções/bebidas (opcional)',
  porcoesNotesPlaceholder: 'Ex: Batata bem sequinha, bebida bem gelada...',
  reviewTitle: 'REVISÃO DO PEDIDO',
  reviewSubtitle: 'Edite, exclua ou adicione mais refeições, porções e bebidas',
  checkoutTitle: 'FINALIZAR PEDIDO',
  checkoutSubtitle: 'Preencha cada etapa com atenção',
  cutleryQuestion: 'Você precisa de talher descartável? *',
  cutleryHelper: 'Escolha obrigatoriamente uma das opções abaixo (sem seleção automática).',
  cutleryYesLabel: 'Sim, enviar talher',
  cutleryNoLabel: 'Não preciso de talher',
  customerTitle: 'Dados do Cliente',
  customerSubtitle: 'Preencha seu nome e telefone para identificarmos seu pedido.',
  customerNameLabel: 'Nome completo *',
  customerNamePlaceholder: 'Digite seu nome completo',
  customerPhoneLabel: 'Telefone / WhatsApp *',
  customerPhonePlaceholder: '(21) 99999-9999',
  serviceTitle: 'Forma de Atendimento *',
  deliveryLabel: 'Entregar',
  pickupLabel: 'Retirar na loja',
  paymentTitle: 'Forma de Pagamento *',
};

export const DEFAULT_SITE_CMS: SiteCmsConfig = {
  sections: DEFAULT_CMS_SECTIONS,
  riceOptions: RICE_OPTIONS.map((r) => ({ ...r, active: true })),
  garnishOptions: GARNISH_OPTIONS.map((g) => ({ ...g, active: true })),
  accompanimentOptions: ACCOMPANIMENT_OPTIONS.map((a) => ({ ...a, active: true })),
  customFields: [],
};

export function mergeSiteCms(partial?: Partial<SiteCmsConfig> | null): SiteCmsConfig {
  if (!partial) return DEFAULT_SITE_CMS;
  return {
    sections: {
      ...DEFAULT_CMS_SECTIONS,
      ...(partial.sections || {}),
      presentationCoverId: isValidPresentationCoverId(partial.sections?.presentationCoverId)
        ? partial.sections.presentationCoverId
        : DEFAULT_PRESENTATION_COVER_ID,
      storefrontBackdropId: isValidBackdropTemplateId(partial.sections?.storefrontBackdropId)
        ? partial.sections.storefrontBackdropId
        : DEFAULT_BACKDROP_TEMPLATE_ID,
      showMarquees:
        typeof partial.sections?.showMarquees === 'boolean'
          ? partial.sections.showMarquees
          : false,
      marqueeSchedule: {
        ...DEFAULT_CMS_SECTIONS.marqueeSchedule!,
        ...(partial.sections?.marqueeSchedule || {}),
      },
      topMarqueePhrases:
        Array.isArray(partial.sections?.topMarqueePhrases) &&
        partial.sections.topMarqueePhrases.length > 0
          ? partial.sections.topMarqueePhrases
          : DEFAULT_CMS_SECTIONS.topMarqueePhrases,
      bottomMarqueePhrases:
        Array.isArray(partial.sections?.bottomMarqueePhrases) &&
        partial.sections.bottomMarqueePhrases.length > 0
          ? partial.sections.bottomMarqueePhrases
          : DEFAULT_CMS_SECTIONS.bottomMarqueePhrases,
    },
    riceOptions:
      Array.isArray(partial.riceOptions) && partial.riceOptions.length > 0
        ? partial.riceOptions
        : DEFAULT_SITE_CMS.riceOptions,
    garnishOptions:
      Array.isArray(partial.garnishOptions) && partial.garnishOptions.length > 0
        ? partial.garnishOptions
        : DEFAULT_SITE_CMS.garnishOptions,
    accompanimentOptions:
      Array.isArray(partial.accompanimentOptions) &&
      partial.accompanimentOptions.length > 0
        ? partial.accompanimentOptions
        : DEFAULT_SITE_CMS.accompanimentOptions,
    customFields: Array.isArray(partial.customFields) ? partial.customFields : [],
    updatedAtMs: partial.updatedAtMs,
  };
}

export function addDaysToDateKey(dateKey: string, daysToAdd: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + daysToAdd);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getRioNowParts(now: Date = new Date()): { weekday: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const wdMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const wdStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const hh = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const mm = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return { weekday: wdMap[wdStr] ?? now.getDay(), minutes: hh * 60 + mm };
  } catch {
    return { weekday: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
  }
}

function parseTimeToMinutes(hhmm: string, fallback: number): number {
  const [h, m] = (hhmm || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallback;
  return h * 60 + m;
}

/**
 * Returns true when marquees should be shown: either manually enabled by Admin
 * OR within the configured automated promotional schedule (Rio de Janeiro time).
 */
export function isMarqueeActiveNow(sections?: SiteCmsSections, now: Date = new Date()): boolean {
  if (!sections) return false;
  if (sections.showMarquees) return true;
  const sched = sections.marqueeSchedule;
  if (!sched?.enabled) return false;
  const { weekday, minutes } = getRioNowParts(now);
  if (!Array.isArray(sched.daysOfWeek) || !sched.daysOfWeek.includes(weekday)) return false;
  const start = parseTimeToMinutes(sched.startTime, 10 * 60);
  const end = parseTimeToMinutes(sched.endTime, 15 * 60);
  return minutes >= start && minutes <= end;
}

/**
 * Silent operating-hours indicator: Mon-Sat, 10:00 to 15:00 (America/Sao_Paulo).
 */
export function isStoreOpenNowInRio(now: Date = new Date()): boolean {
  const { weekday, minutes } = getRioNowParts(now);
  if (weekday === 0) return false; // Folga aos domingos
  return minutes >= 10 * 60 && minutes < 15 * 60;
}

export function getSuggestedEndDate(startDate: string, frequency: ScheduleFrequency): string {
  const spanDays = frequency === 'semanal' ? 6 : frequency === 'quinzenal' ? 14 : 29;
  return addDaysToDateKey(startDate, spanDays);
}

export function isScheduleActiveOnDate(
  entry: PratoDiaSchedule,
  dateKey = getTodayDateKey()
): boolean {
  if (!entry.active) return false;
  if (entry.startDate && dateKey < entry.startDate) return false;
  if (entry.endDate && dateKey > entry.endDate) return false;
  if (Array.isArray(entry.daysOfWeek) && entry.daysOfWeek.length > 0) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const weekday = new Date(y, (m || 1) - 1, d || 1).getDay();
    if (!entry.daysOfWeek.includes(weekday)) return false;
  }
  return true;
}

const DEFAULT_PRATO_DIA_CARNE_ASSADA = {
  name: 'CARNE ASSADA À GAÚCHA',
  description:
    'Arroz, feijão, nossa suculenta carne assada regada ao molho, vinagrete e fritas.',
  price: 25.0,
  image: '/assets/cropped/prato_dia_carne_assada.webp?v=1',
} as const;

function isPlaceholderPratoImage(img?: string): boolean {
  return !img || img.includes('prato_dia_silhueta');
}

export function resolveScheduledPratoDoDia(
  schedules: PratoDiaSchedule[],
  fallbackDish: DishOption | undefined,
  dateKey = getTodayDateKey(),
  shift: StockShift = getActiveStorefrontShift()
): { dish: DishOption; activeSchedule: PratoDiaSchedule | null } | null {
  const matching = schedules
    .filter((s) => isScheduleActiveOnDate(s, dateKey))
    .sort((a, b) => (a.sortOrder ?? 1) - (b.sortOrder ?? 1));

  if (matching.length > 0) {
    const picked = matching[0];
    if (fallbackDish && fallbackDish.active === false) {
      return null;
    }
    const effectiveQty = fallbackDish
      ? resolveEffectiveItemStock(fallbackDish, shift) ?? 50
      : 50;
    const isCarneAssadaSchedule = /carne\s+assada/i.test(picked.title || '');
    const resolvedImage =
      !isPlaceholderPratoImage(picked.image)
        ? picked.image
        : isCarneAssadaSchedule
          ? DEFAULT_PRATO_DIA_CARNE_ASSADA.image
          : !isPlaceholderPratoImage(fallbackDish?.image)
            ? fallbackDish!.image
            : DEFAULT_PRATO_DIA_CARNE_ASSADA.image;
    return {
      activeSchedule: picked,
      dish: {
        id: fallbackDish?.id || 'prato-do-dia',
        name: picked.title,
        description:
          picked.description ||
          fallbackDish?.description ||
          'Sugestão especial programada para hoje.',
        price: picked.price,
        image: resolvedImage,
        promoBadge: picked.promoBadge?.trim() || fallbackDish?.promoBadge?.trim() || undefined,
        subCategory: 'prato-do-dia',
        isSpecial: true,
        active: true,
        quantity: effectiveQty,
        sundayQuantity: fallbackDish?.sundayQuantity,
        lunchDailyLimit: fallbackDish?.lunchDailyLimit,
        sundayDailyLimit: fallbackDish?.sundayDailyLimit,
        sortOrder: 1,
      },
    };
  }

  if (!fallbackDish) return null;
  if (fallbackDish.active === false) return null;

  const isLegacyPlaceholderName =
    !fallbackDish.name?.trim() ||
    fallbackDish.name.trim().toUpperCase() === 'ESPECIAL PRATO DO DIA';
  const isLegacyPlaceholderImg = isPlaceholderPratoImage(fallbackDish.image);
  const needsHydration =
    isLegacyPlaceholderName || isLegacyPlaceholderImg || fallbackDish.price <= 0;

  return {
    activeSchedule: null,
    dish: needsHydration
      ? {
          ...fallbackDish,
          name: isLegacyPlaceholderName
            ? DEFAULT_PRATO_DIA_CARNE_ASSADA.name
            : fallbackDish.name,
          description: isLegacyPlaceholderName
            ? DEFAULT_PRATO_DIA_CARNE_ASSADA.description
            : fallbackDish.description,
          price:
            fallbackDish.price > 0
              ? fallbackDish.price
              : DEFAULT_PRATO_DIA_CARNE_ASSADA.price,
          image: isLegacyPlaceholderImg
            ? DEFAULT_PRATO_DIA_CARNE_ASSADA.image
            : fallbackDish.image,
        }
      : fallbackDish,
  };
}

/**
 * Calcula dinamicamente o menor preço real exibido no card "Escolha seu Almoço"
 * (ex: R$ 19,99), ignorando o placeholder R$ 0,00 do Prato do Dia quando não houver
 * agenda ativa com preço definido, ou considerando o preço agendado quando > 0.
 */
export function computeMinDishPrice(
  dishesCatalog: DishOption[],
  pratoDiaSchedules: PratoDiaSchedule[] = [],
  shift: StockShift = getActiveStorefrontShift()
): number {
  const availablePrices: number[] = [];

  for (const dish of dishesCatalog) {
    if (isItemOutOfStockForShift(dish, shift)) continue;

    if (dish.id === 'prato-do-dia') {
      const scheduled = resolveScheduledPratoDoDia(
        pratoDiaSchedules,
        dish,
        getTodayDateKey(),
        shift
      );
      const effectivePrice = scheduled ? scheduled.dish.price : dish.price;
      if (effectivePrice > 0) {
        availablePrices.push(effectivePrice);
      }
      continue;
    }

    if (dish.price > 0) {
      availablePrices.push(dish.price);
    }
  }

  return availablePrices.length > 0 ? Math.min(...availablePrices) : 19.99;
}


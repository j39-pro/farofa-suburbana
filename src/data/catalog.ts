import {
  DishOption,
  RiceOption,
  GarnishOption,
  AccompanimentOption,
  PortionItem,
  StoreSettings,
  DeliveryZone,
  Courier,
  MenuItemRecord,
  StaffMember,
} from '../types/order';
import { buildSeedDeliveryZones } from './deliveryCatalog';
import { isSundayInRio } from '../utils/sundaySchedule';
import { resolveBeverageImage } from './beverageImages';
import { DEFAULT_PROMO_COUPONS } from '../utils/promoCoupons';

export const DELIVERY_FEE = 5.0;
export const OWNER_PRIMARY_EMAIL = 'walterjr.viana10@gmail.com';
export const OWNER_DEFAULT_PHONE = '21991719686';

export const BRAND_SEAL_LOGO_URL = '/assets/cropped/seal_logo_olive_v6.webp?v=oficial4';

export function resolveBrandLogoUrl(logoUrl?: string): string {
  const trimmed = (logoUrl || '').trim();
  const basePath = trimmed.split('?')[0];
  if (
    !basePath ||
    basePath === '/assets/cropped/seal_logo.webp' ||
    basePath === '/assets/cropped/seal_logo.png' ||
    basePath === '/assets/cropped/seal_logo_olive.webp' ||
    basePath === '/assets/cropped/seal_logo_olive_v2.webp' ||
    basePath === '/assets/cropped/seal_logo_olive_v3.webp' ||
    basePath === '/assets/cropped/seal_logo_olive_v4.webp' ||
    basePath === '/assets/cropped/seal_logo_olive_v5.webp' ||
    basePath === '/assets/cropped/seal_logo_olive_v6.webp'
  ) {
    return BRAND_SEAL_LOGO_URL;
  }
  return trimmed;
}

export const DEFAULT_STAFF_JOB_TITLES: string[] = [
  'Cozinheira',
  'Cozinheiro',
  'Ajudante',
  'Auxiliar de Cozinha',
  'Atendente WhatsApp',
  'Motociclista',
  'Gerente / Administrador',
];

export const DEFAULT_STAFF_MEMBERS: StaffMember[] = [
  {
    uid: 'equipe-almeirinda',
    email: 'almeirinda@equipe.farofasuburbana.local',
    name: 'Almeirinda',
    role: 'funcionario',
    jobTitle: 'Cozinheira',
    canOrders: false,
    canKitchen: true,
    canDelivery: false,
    canFinance: false,
    active: true,
  },
  {
    uid: 'equipe-fabio',
    email: 'fabio@equipe.farofasuburbana.local',
    name: 'Fabio',
    role: 'funcionario',
    jobTitle: 'Ajudante',
    canOrders: false,
    canKitchen: true,
    canDelivery: false,
    canFinance: false,
    active: true,
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'FAROFA SUBURBANA',
  subtitle: 'Gastronomia Periférica',
  logoUrl: BRAND_SEAL_LOGO_URL,
  address: 'Av. Dom Hélder Câmara, 1501 - Jacarezinho, Rio de Janeiro - RJ',
  whatsapp: '(21) 99171-9686',
  whatsappDigits: '5521991719686',
  instagram: '@farofasuburbana',
  hours: 'Segunda a Sábado, 10:00 às 15:00 • Folga aos Domingos',
  pixKey: '21991719686',
  pixHolder: 'Walter Lopes Viana Junior',
  pixBank: 'Bradesco',
  pixEnabled: true,
  defaultDeliveryFee: 5.0,
  dailyCapacityTarget: 180,
  ownerPhone: OWNER_DEFAULT_PHONE,
  ownerEmails: [OWNER_PRIMARY_EMAIL, 'j39.pro@gmail.com'],
  staffJobTitles: DEFAULT_STAFF_JOB_TITLES,
  blockScreenCapture: false,
  promoCoupons: DEFAULT_PROMO_COUPONS,
};

export const DISH_OPTIONS: DishOption[] = [
  {
    id: 'prato-do-dia',
    name: 'CARNE ASSADA À GAÚCHA',
    description: 'Arroz, feijão, nossa suculenta carne assada regada ao molho, vinagrete e fritas.',
    price: 25.0,
    image: '/assets/cropped/prato_dia_carne_assada.webp?v=1',
    subCategory: 'prato-do-dia',
    isSpecial: true,
    active: true,
    quantity: 50,
    sortOrder: 1,
  },
  {
    id: 'bife-a-cavalo',
    name: 'BIFE À CAVALO',
    description: 'Contrafilé grelhado coberto com ovo frito no ponto certo, arroz, feijão e guarnição.',
    price: 27.99,
    image: '/assets/cropped/bife_cavalo.webp',
    subCategory: 'bovino',
    active: true,
    quantity: 50,
    sortOrder: 2,
  },
  {
    id: 'bife-a-parmegiana',
    name: 'BIFE À PARMEGIANA',
    description: 'Contrafilé empanado com molho de tomate e queijo derretido, arroz, feijão e guarnição.',
    price: 27.99,
    image: '/assets/cropped/bife_parmegiana.webp?v=4',
    subCategory: 'bovino',
    active: true,
    quantity: 50,
    sortOrder: 3,
  },
  {
    id: 'bife-a-milanesa',
    name: 'BIFE À MILANESA',
    description: 'Contrafilé empanado crocante e dourado, arroz, feijão e guarnição.',
    price: 24.99,
    image: '/assets/cropped/bife_milanesa.webp?v=5',
    subCategory: 'bovino',
    active: true,
    quantity: 50,
    sortOrder: 4,
  },
  {
    id: 'contra-file-grelhado',
    name: 'CONTRA FILÉ GRELHADO',
    description: 'Contrafilé grelhado suculento no ponto da casa, arroz, feijão e guarnição.',
    price: 24.99,
    image: '/assets/cropped/contra_file.webp?v=4',
    subCategory: 'bovino',
    active: true,
    quantity: 50,
    sortOrder: 5,
  },
  {
    id: 'frango-a-parmegiana',
    name: 'FRANGO À PARMEGIANA',
    description: 'Filé de frango empanado com molho de tomate e queijo, arroz, feijão e guarnição.',
    price: 23.99,
    image: '/assets/cropped/frango_parmegiana.webp?v=4',
    subCategory: 'frango',
    active: true,
    quantity: 50,
    sortOrder: 6,
  },
  {
    id: 'frango-a-milanesa',
    name: 'FRANGO À MILANESA',
    description: 'Filé de frango empanado crocante e dourado, arroz, feijão e guarnição.',
    price: 19.99,
    image: '/assets/cropped/frango_milanesa.webp?v=2',
    subCategory: 'frango',
    active: true,
    quantity: 50,
    sortOrder: 7,
  },
  {
    id: 'franguinho-grelhado',
    name: 'FRANGUINHO GRELHADO',
    description: 'Filé de frango grelhado leve e suculento, arroz, feijão e guarnição.',
    price: 19.99,
    image: '/assets/cropped/franguinho_grelhado.webp?v=4',
    subCategory: 'frango',
    active: true,
    quantity: 50,
    sortOrder: 8,
  },
  {
    id: 'file-peixe-dore',
    name: 'FILÉ DE PEIXE À DORÉ',
    description: 'Filé de peixe empanado dourado e crocante, arroz, feijão e guarnição.',
    price: 22.99,
    image: '/assets/cropped/peixe_dore.webp?v=3',
    subCategory: 'peixe',
    active: true,
    quantity: 50,
    sortOrder: 9,
  },
];

export const RICE_OPTIONS: RiceOption[] = [
  {
    id: 'arroz-simples',
    name: 'ARROZ SIMPLES',
    emoji: '🍚',
    image: '/assets/cropped/arroz_simples.webp',
  },
  {
    id: 'arroz-brocolis',
    name: 'ARROZ DE BRÓCOLIS',
    emoji: '🥦',
    image: '/assets/cropped/arroz_brocolis.webp',
  },
  {
    id: 'sem-arroz',
    name: 'NÃO QUERO ARROZ',
    emoji: '🚫',
  },
];

export const GARNISH_OPTIONS: GarnishOption[] = [
  {
    id: 'batata-frita',
    name: 'BATATA FRITA',
    emoji: '🍟',
    image: '/assets/cropped/batata_frita.webp',
  },
  {
    id: 'legumes',
    name: 'LEGUMES',
    emoji: '🥕',
    image: '/assets/cropped/legumes.webp',
  },
  {
    id: 'salada-verde',
    name: 'SALADA VERDE',
    emoji: '🥗',
    image: '/assets/cropped/salada_verde.webp',
  },
  {
    id: 'sem-guarnicao',
    name: 'NÃO QUERO GUARNIÇÃO',
    emoji: '🚫',
  },
];

export const ACCOMPANIMENT_OPTIONS: AccompanimentOption[] = [
  {
    id: 'macarrao',
    name: 'MACARRÃO',
    emoji: '🍝',
    image: '/assets/cropped/macarrao.webp',
  },
  {
    id: 'farofa',
    name: 'FAROFA',
    emoji: '🧂',
    image: '/assets/cropped/farofa.webp',
  },
];

export const PORTION_ITEMS: PortionItem[] = [
  {
    id: 'porcao-contra-file',
    name: 'PORÇÃO CONTRA FILÉ',
    category: 'proteinas',
    price: 18.0,
    image: '/assets/cropped/porcao_contra_file.webp',
    emoji: '🥩',
    active: true,
    quantity: 50,
    sortOrder: 1,
  },
  {
    id: 'porcao-franguinho',
    name: 'PORÇÃO FRANGUINHO GRELHADO',
    category: 'proteinas',
    price: 14.0,
    image: '/assets/cropped/porcao_franguinho.webp',
    emoji: '🍗',
    active: true,
    quantity: 50,
    sortOrder: 2,
  },
  {
    id: 'porcao-batata-frita',
    name: 'PORÇÃO BATATA FRITA',
    category: 'fritas',
    price: 12.0,
    image: '/assets/cropped/batata_frita.webp',
    emoji: '🍟',
    active: true,
    quantity: 50,
    sortOrder: 3,
  },
  {
    id: 'porcao-legumes',
    name: 'PORÇÃO LEGUMES',
    category: 'fritas',
    price: 10.0,
    image: '/assets/cropped/legumes.webp',
    emoji: '🥕',
    active: true,
    quantity: 50,
    sortOrder: 4,
  },
  {
    id: 'porcao-salada-verde',
    name: 'PORÇÃO SALADA VERDE',
    category: 'fritas',
    price: 8.0,
    image: '/assets/cropped/salada_verde.webp',
    emoji: '🥗',
    active: true,
    quantity: 50,
    sortOrder: 5,
  },
  {
    id: 'adicional-ovo-frito',
    name: 'ADICIONAL OVO FRITO',
    category: 'adicionais',
    price: 3.0,
    image: '/assets/cropped/ovo_frito.webp',
    emoji: '🍳',
    active: true,
    quantity: 50,
    sortOrder: 6,
  },
  {
    id: 'adicional-arroz-simples',
    name: 'ADICIONAL ARROZ SIMPLES',
    category: 'adicionais',
    price: 7.0,
    image: '/assets/cropped/arroz_simples.webp',
    emoji: '🍚',
    active: true,
    quantity: 50,
    sortOrder: 7,
  },
  {
    id: 'adicional-arroz-brocolis',
    name: 'ADICIONAL ARROZ BRÓCOLIS',
    category: 'adicionais',
    price: 8.0,
    image: '/assets/cropped/arroz_brocolis.webp',
    emoji: '🥦',
    active: true,
    quantity: 50,
    sortOrder: 8,
  },
  {
    id: 'adicional-macarrao',
    name: 'ADICIONAL MACARRÃO',
    category: 'adicionais',
    price: 8.0,
    image: '/assets/cropped/macarrao.webp',
    emoji: '🍝',
    active: true,
    quantity: 50,
    sortOrder: 9,
  },
  {
    id: 'adicional-feijao',
    name: 'ADICIONAL FEIJÃO',
    category: 'adicionais',
    price: 7.0,
    image: '/assets/cropped/feijao.webp?v=4',
    emoji: '🫘',
    active: true,
    quantity: 50,
    sortOrder: 10,
  },
];

export const BEVERAGE_ITEMS: PortionItem[] = [
  // Latas de 350 ml
  {
    id: 'bebida-coca-cola-350ml',
    name: 'COCA LATA 350 ML',
    category: 'bebidas',
    subCategory: 'latas-350ml',
    price: 7.0,
    image: resolveBeverageImage('bebida-coca-cola-350ml', 'latas-350ml'),
    emoji: '🥤',
    active: true,
    quantity: 50,
    sortOrder: 11,
  },
  {
    id: 'bebida-coca-cola-zero-350ml',
    name: 'COCA ZERO LATA 350 ML',
    category: 'bebidas',
    subCategory: 'latas-350ml',
    price: 7.0,
    image: resolveBeverageImage('bebida-coca-cola-zero-350ml', 'latas-350ml'),
    emoji: '🥤',
    active: true,
    quantity: 50,
    sortOrder: 12,
  },
  {
    id: 'bebida-guarana-350ml',
    name: 'GUARANÁ LATA 350 ML',
    category: 'bebidas',
    subCategory: 'latas-350ml',
    price: 7.0,
    image: resolveBeverageImage('bebida-guarana-350ml', 'latas-350ml'),
    emoji: '🥤',
    active: true,
    quantity: 50,
    sortOrder: 13,
  },
  {
    id: 'bebida-sprite-350ml',
    name: 'REFRI LIMÃO LATA 350 ML',
    category: 'bebidas',
    subCategory: 'latas-350ml',
    price: 7.0,
    image: resolveBeverageImage('bebida-sprite-350ml', 'latas-350ml'),
    emoji: '🥤',
    active: true,
    quantity: 50,
    sortOrder: 14,
  },
  {
    id: 'bebida-fanta-laranja-350ml',
    name: 'REFRI LARANJA LATA 350 ML',
    category: 'bebidas',
    subCategory: 'latas-350ml',
    price: 7.0,
    image: resolveBeverageImage('bebida-fanta-laranja-350ml', 'latas-350ml'),
    emoji: '🍊',
    active: true,
    quantity: 50,
    sortOrder: 15,
  },
  {
    id: 'bebida-fanta-uva-350ml',
    name: 'REFRI UVA LATA 350 ML',
    category: 'bebidas',
    subCategory: 'latas-350ml',
    price: 7.0,
    image: resolveBeverageImage('bebida-fanta-uva-350ml', 'latas-350ml'),
    emoji: '🍇',
    active: true,
    quantity: 50,
    sortOrder: 16,
  },
  // Garrafas de 2 litros
  {
    id: 'bebida-coca-cola-2l',
    name: 'COCA GARRAFA 2 LITROS',
    category: 'bebidas',
    subCategory: 'garrafas-2l',
    price: 15.0,
    image: resolveBeverageImage('bebida-coca-cola-2l', 'garrafas-2l'),
    emoji: '🍾',
    active: true,
    quantity: 50,
    sortOrder: 17,
  },
  {
    id: 'bebida-guarana-2l',
    name: 'GUARANÁ GARRAFA 2 LITROS',
    category: 'bebidas',
    subCategory: 'garrafas-2l',
    price: 13.0,
    image: resolveBeverageImage('bebida-guarana-2l', 'garrafas-2l'),
    emoji: '🍾',
    active: true,
    quantity: 50,
    sortOrder: 18,
  },
  {
    id: 'bebida-fanta-laranja-2l',
    name: 'REFRI LARANJA GARRAFA 2 LITROS',
    category: 'bebidas',
    subCategory: 'garrafas-2l',
    price: 13.0,
    image: resolveBeverageImage('bebida-fanta-laranja-2l', 'garrafas-2l'),
    emoji: '🍊',
    active: true,
    quantity: 50,
    sortOrder: 19,
  },
  {
    id: 'bebida-fanta-uva-2l',
    name: 'REFRI UVA GARRAFA 2 LITROS',
    category: 'bebidas',
    subCategory: 'garrafas-2l',
    price: 13.0,
    image: resolveBeverageImage('bebida-fanta-uva-2l', 'garrafas-2l'),
    emoji: '🍇',
    active: true,
    quantity: 50,
    sortOrder: 20,
  },
  {
    id: 'bebida-sprite-2l',
    name: 'REFRI LIMÃO GARRAFA 2 LITROS',
    category: 'bebidas',
    subCategory: 'garrafas-2l',
    price: 13.0,
    image: resolveBeverageImage('bebida-sprite-2l', 'garrafas-2l'),
    emoji: '🍾',
    active: true,
    quantity: 50,
    sortOrder: 21,
  },
  // Sucos de 500 ml
  {
    id: 'bebida-suco-laranja-500ml',
    name: 'SUCO DE LARANJA 500 ML',
    category: 'bebidas',
    subCategory: 'sucos-500ml',
    price: 9.0,
    image: resolveBeverageImage('bebida-suco-laranja-500ml', 'sucos-500ml'),
    emoji: '🍊',
    active: true,
    quantity: 50,
    sortOrder: 22,
  },
  {
    id: 'bebida-suco-maracuja-500ml',
    name: 'SUCO DE MARACUJÁ 500 ML',
    category: 'bebidas',
    subCategory: 'sucos-500ml',
    price: 9.0,
    image: resolveBeverageImage('bebida-suco-maracuja-500ml', 'sucos-500ml'),
    emoji: '🥭',
    active: true,
    quantity: 50,
    sortOrder: 23,
  },
  // Outras bebidas
  {
    id: 'bebida-agua-sem-gas-500ml',
    name: 'ÁGUA 500 ML',
    category: 'bebidas',
    subCategory: 'outras-bebidas',
    price: 2.0,
    image: resolveBeverageImage('bebida-agua-sem-gas-500ml', 'outras-bebidas'),
    emoji: '💧',
    active: true,
    quantity: 50,
    sortOrder: 24,
  },
  {
    id: 'bebida-guaravita-290ml',
    name: 'GUARAVITA 290 ML',
    category: 'bebidas',
    subCategory: 'outras-bebidas',
    price: 3.0,
    image: resolveBeverageImage('bebida-guaravita-290ml', 'outras-bebidas'),
    emoji: '🥤',
    active: true,
    quantity: 50,
    sortOrder: 25,
  },
  {
    id: 'bebida-guaraviton-500ml',
    name: 'GUARAVITON 500 ML',
    category: 'bebidas',
    subCategory: 'outras-bebidas',
    price: 6.0,
    image: resolveBeverageImage('bebida-guaraviton-500ml', 'outras-bebidas'),
    emoji: '🧃',
    active: true,
    quantity: 50,
    sortOrder: 26,
  },
];

export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = buildSeedDeliveryZones();

export const DEFAULT_COURIERS: Courier[] = [
  {
    id: 'motoboy-1',
    name: 'Motociclista 1',
    phone: '',
    plate: '',
    status: 'disponivel',
    active: true,
  },
  {
    id: 'motoboy-2',
    name: 'Motociclista 2',
    phone: '',
    plate: '',
    status: 'disponivel',
    active: true,
  },
];

export function classifyDishProteinGroup(dish: {
  id: string;
  name: string;
  subCategory?: string;
  isSpecial?: boolean;
}): 'prato-do-dia' | 'bovino' | 'frango' | 'peixe' | 'outro' {
  if (dish.isSpecial || dish.id === 'prato-do-dia' || dish.subCategory === 'prato-do-dia') {
    return 'prato-do-dia';
  }
  const sub = (dish.subCategory || '').toLowerCase();
  if (sub === 'bovino' || sub === 'frango' || sub === 'peixe') {
    return sub;
  }
  const text = `${dish.id} ${dish.name}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (text.includes('frango') || text.includes('franguinho') || text.includes('galeto')) {
    return 'frango';
  }
  if (text.includes('peixe') || text.includes('tilapia') || text.includes('merluza')) {
    return 'peixe';
  }
  if (
    text.includes('bife') ||
    text.includes('contra') ||
    text.includes('carne') ||
    text.includes('alcatra') ||
    text.includes('picanha')
  ) {
    return 'bovino';
  }
  return 'bovino';
}

export function buildSeedMenuItems(): MenuItemRecord[] {
  const dishes: MenuItemRecord[] = DISH_OPTIONS.map((d, idx) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    category: 'prato',
    subCategory: d.subCategory || classifyDishProteinGroup(d),
    price: d.price,
    image: d.image,
    isSpecial: Boolean(d.isSpecial),
    active: true,
    quantity: d.quantity ?? 50,
    sortOrder: idx + 1,
  }));

  const portions: MenuItemRecord[] = PORTION_ITEMS.map((p, idx) => ({
    id: p.id,
    name: p.name,
    description: '',
    category: 'porcao',
    subCategory: p.category,
    price: p.price,
    image: p.image,
    isSpecial: false,
    active: true,
    quantity: p.quantity ?? 50,
    sortOrder: 100 + idx + 1,
  }));

  const beverages: MenuItemRecord[] = BEVERAGE_ITEMS.map((b, idx) => ({
    id: b.id,
    name: b.name,
    description: '',
    category: 'bebida',
    subCategory: b.subCategory || 'outras-bebidas',
    price: b.price,
    image: b.image,
    isSpecial: false,
    active: true,
    quantity: b.quantity ?? 50,
    sortOrder: 200 + idx + 1,
  }));

  return [...dishes, ...portions, ...beverages];
}

export const PIX_INFO = {
  key: DEFAULT_STORE_SETTINGS.pixKey,
  keyLabel: 'Chave PIX (Telefone)',
  holder: DEFAULT_STORE_SETTINGS.pixHolder,
  bank: DEFAULT_STORE_SETTINGS.pixBank,
};

export const STORE_INFO = {
  phoneDisplay: DEFAULT_STORE_SETTINGS.whatsapp,
  whatsappNumber: DEFAULT_STORE_SETTINGS.whatsappDigits,
  instagram: DEFAULT_STORE_SETTINGS.instagram,
  address: DEFAULT_STORE_SETTINGS.address,
  hours: DEFAULT_STORE_SETTINGS.hours,
  packaging: 'Embalagem de Isopor Retangular Sem Divisórias com Tampa Articulada - Modelo H-03',
  slogan: 'Comida caseira feita na hora, farta e com tempero de verdade.',
  developer: 'J9 tek · Design & Soluções',
};

export function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isStoreSundayOff(date = new Date()): boolean {
  return isSundayInRio(date);
}

export function normalizeBrPhoneDigits(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length >= 12) {
    return digits.slice(2);
  }
  return digits;
}

export function normalizeWhatsappDigitsForWaMe(
  raw?: string | null,
  fallbackDisplay?: string | null
): string {
  const primaryDigits = String(raw || '').replace(/\D/g, '');
  const candidate =
    primaryDigits.length >= 10
      ? primaryDigits
      : String(fallbackDisplay || '').replace(/\D/g, '');
  if (candidate.length < 10) {
    return DEFAULT_STORE_SETTINGS.whatsappDigits;
  }
  if (candidate.startsWith('55') && candidate.length >= 12 && candidate.length <= 15) {
    return candidate;
  }
  if (candidate.length === 10 || candidate.length === 11) {
    return `55${candidate}`;
  }
  return candidate.slice(0, 15);
}

export function resolveOwnerEmailsByPhone(
  phoneInput: string,
  storeSettings: StoreSettings
): string[] {
  const cleanInput = normalizeBrPhoneDigits(phoneInput);
  if (cleanInput.length < 8) return [];
  const registeredPhone = normalizeBrPhoneDigits(
    storeSettings.ownerPhone || storeSettings.whatsappDigits || OWNER_DEFAULT_PHONE
  );
  const storeWhatsapp = normalizeBrPhoneDigits(
    storeSettings.whatsappDigits || OWNER_DEFAULT_PHONE
  );
  const pixPhone = normalizeBrPhoneDigits(storeSettings.pixKey || '');

  const candidates = [
    registeredPhone,
    storeWhatsapp,
    OWNER_DEFAULT_PHONE,
    ...(pixPhone.length >= 10 ? [pixPhone] : []),
  ].filter(Boolean);

  const matchesOwnerPhone = candidates.some(
    (candidate) =>
      cleanInput === candidate ||
      candidate.endsWith(cleanInput) ||
      cleanInput.endsWith(candidate)
  );

  if (!matchesOwnerPhone) return [];

  const fromSettings = Array.isArray(storeSettings.ownerEmails)
    ? storeSettings.ownerEmails.map((e) => e.trim().toLowerCase()).filter(Boolean)
    : [];

  return Array.from(new Set([OWNER_PRIMARY_EMAIL, ...fromSettings]));
}


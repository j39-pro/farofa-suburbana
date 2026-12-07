import { SupplyCategory, SupplyItem } from '../types/order';

export const SUPPLY_CATEGORY_ORDER: SupplyCategory[] = [
  'armazem',
  'horta',
  'proteinas',
  'descartaveis',
  'limpeza',
  'outros',
];

export const SUPPLY_CATEGORY_LABELS: Record<SupplyCategory, string> = {
  armazem: 'Armazém',
  horta: 'Horta',
  proteinas: 'Proteínas',
  descartaveis: 'Descartáveis',
  limpeza: 'Limpeza',
  outros: 'Outros',
};

export const SUPPLY_SUBGROUPS_BY_CATEGORY: Record<SupplyCategory, string[]> = {
  armazem: [
    'Líquidos & Molhos',
    'Grãos & Massas',
    'Farinhas & Secos',
    'Temperos Secos & Especiarias',
  ],
  horta: [
    'Ervas & Base Aromática',
    'Folhas & Verduras',
    'Legumes & Raízes',
  ],
  proteinas: [
    'Carnes, Aves & Pescados',
    'Ovos & Laticínios',
  ],
  descartaveis: [
    'Embalagens & Transporte',
    'Talheres & Mesa',
    'Expediente & Impressão',
  ],
  limpeza: [
    'Químicos & Detergentes',
    'Utensílios & Panos',
  ],
  outros: [
    'Gás & Operação de Cozinha',
  ],
};

export const SUPPLY_UNIT_OPTIONS = [
  'kg',
  'g',
  'mg',
  'L',
  'ml',
  'un',
  'dz',
  'cento',
  'pct',
  'cx',
  'fardo',
  'saco',
  'bandeja',
  'maço',
  'rolo',
  'frasco',
  'lata',
  'garrafa',
  'pote',
  'bloco',
];

export const DEFAULT_SUPPLY_ITEMS: SupplyItem[] = [
  // =========================================================================
  // 1. ARMAZÉM — Líquidos & Molhos (A–Z)
  // =========================================================================
  {
    id: 'arm-azeite',
    name: 'Azeite',
    category: 'armazem',
    subGroup: 'Líquidos & Molhos',
    unit: 'L',
    currentStock: 0,
    minStock: 0,
    notes: 'Finalização e temperos',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'arm-leite',
    name: 'Leite',
    category: 'armazem',
    subGroup: 'Líquidos & Molhos',
    unit: 'L',
    currentStock: 0,
    minStock: 0,
    notes: 'Purês e preparos cremosos',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'arm-molho-tomate',
    name: 'Molho de tomate',
    category: 'armazem',
    subGroup: 'Líquidos & Molhos',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Base de molhos e refogados',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'arm-oleo',
    name: 'Óleo',
    category: 'armazem',
    subGroup: 'Líquidos & Molhos',
    unit: 'L',
    currentStock: 0,
    minStock: 0,
    notes: 'Refogados e frituras',
    active: true,
    sortOrder: 4,
  },

  // =========================================================================
  // 1. ARMAZÉM — Grãos & Massas (A–Z)
  // =========================================================================
  {
    id: 'arm-arroz',
    name: 'Arroz',
    category: 'armazem',
    subGroup: 'Grãos & Massas',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Base principal das marmitas',
    active: true,
    sortOrder: 5,
  },
  {
    id: 'arm-feijao',
    name: 'Feijão',
    category: 'armazem',
    subGroup: 'Grãos & Massas',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Feijão preto / carioca',
    active: true,
    sortOrder: 6,
  },
  {
    id: 'arm-macarrao',
    name: 'Macarrão',
    category: 'armazem',
    subGroup: 'Grãos & Massas',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Guarnição e acompanhamentos',
    active: true,
    sortOrder: 7,
  },

  // =========================================================================
  // 1. ARMAZÉM — Farinhas & Secos (A–Z)
  // =========================================================================
  {
    id: 'arm-farinha-mesa',
    name: 'Farinha de mesa',
    category: 'armazem',
    subGroup: 'Farinhas & Secos',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Farofa da casa',
    active: true,
    sortOrder: 8,
  },
  {
    id: 'arm-farinha-trigo',
    name: 'Farinha de trigo',
    category: 'armazem',
    subGroup: 'Farinhas & Secos',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Empanados e molhos',
    active: true,
    sortOrder: 9,
  },
  {
    id: 'arm-sal',
    name: 'Sal',
    category: 'armazem',
    subGroup: 'Farinhas & Secos',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Tempero base',
    active: true,
    sortOrder: 10,
  },

  // =========================================================================
  // 1. ARMAZÉM — Temperos Secos & Especiarias (A–Z)
  // =========================================================================
  {
    id: 'arm-colorau',
    name: 'Colorau',
    category: 'armazem',
    subGroup: 'Temperos Secos & Especiarias',
    unit: 'pct',
    currentStock: 0,
    minStock: 0,
    notes: 'Cor e sabor em ensopados',
    active: true,
    sortOrder: 11,
  },
  {
    id: 'arm-cominho',
    name: 'Cominho',
    category: 'armazem',
    subGroup: 'Temperos Secos & Especiarias',
    unit: 'pct',
    currentStock: 0,
    minStock: 0,
    notes: 'Tempero de carnes e feijão',
    active: true,
    sortOrder: 12,
  },
  {
    id: 'arm-oregano',
    name: 'Orégano',
    category: 'armazem',
    subGroup: 'Temperos Secos & Especiarias',
    unit: 'pct',
    currentStock: 0,
    minStock: 0,
    notes: 'Finalização e molhos',
    active: true,
    sortOrder: 13,
  },
  {
    id: 'arm-pimenta-reino',
    name: 'Pimenta-do-reino',
    category: 'armazem',
    subGroup: 'Temperos Secos & Especiarias',
    unit: 'pct',
    currentStock: 0,
    minStock: 0,
    notes: 'Tempero geral',
    active: true,
    sortOrder: 14,
  },

  // =========================================================================
  // 2. HORTA — Ervas & Base Aromática (A–Z)
  // =========================================================================
  {
    id: 'hor-alho',
    name: 'Alho',
    category: 'horta',
    subGroup: 'Ervas & Base Aromática',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Refogado base diário',
    active: true,
    sortOrder: 15,
  },
  {
    id: 'hor-cebola',
    name: 'Cebola',
    category: 'horta',
    subGroup: 'Ervas & Base Aromática',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Refogados e bife acebolado',
    active: true,
    sortOrder: 16,
  },
  {
    id: 'hor-coentro',
    name: 'Coentro',
    category: 'horta',
    subGroup: 'Ervas & Base Aromática',
    unit: 'maço',
    currentStock: 0,
    minStock: 0,
    notes: 'Finalização de pratos e peixes',
    active: true,
    sortOrder: 17,
  },
  {
    id: 'hor-salsa-cebolinha',
    name: 'Salsa & cebolinha',
    category: 'horta',
    subGroup: 'Ervas & Base Aromática',
    unit: 'maço',
    currentStock: 0,
    minStock: 0,
    notes: 'Cheiro-verde fresco',
    active: true,
    sortOrder: 18,
  },
  {
    id: 'hor-tomate',
    name: 'Tomate',
    category: 'horta',
    subGroup: 'Ervas & Base Aromática',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Saladas, vinagrete e molhos',
    active: true,
    sortOrder: 19,
  },

  // =========================================================================
  // 2. HORTA — Folhas & Verduras (A–Z)
  // =========================================================================
  {
    id: 'hor-alface',
    name: 'Alface',
    category: 'horta',
    subGroup: 'Folhas & Verduras',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Salada fresca',
    active: true,
    sortOrder: 20,
  },
  {
    id: 'hor-couve',
    name: 'Couve',
    category: 'horta',
    subGroup: 'Folhas & Verduras',
    unit: 'maço',
    currentStock: 0,
    minStock: 0,
    notes: 'Couve à mineira e feijoada',
    active: true,
    sortOrder: 21,
  },
  {
    id: 'hor-repolho',
    name: 'Repolho',
    category: 'horta',
    subGroup: 'Folhas & Verduras',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Saladas e refogados',
    active: true,
    sortOrder: 22,
  },

  // =========================================================================
  // 2. HORTA — Legumes & Raízes (A–Z)
  // =========================================================================
  {
    id: 'hor-abobora',
    name: 'Abóbora',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Legumes refogados',
    active: true,
    sortOrder: 23,
  },
  {
    id: 'hor-aipim',
    name: 'Aipim',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Porções e acompanhamentos',
    active: true,
    sortOrder: 24,
  },
  {
    id: 'hor-batata',
    name: 'Batata',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Purê, fritas e cozidos',
    active: true,
    sortOrder: 25,
  },
  {
    id: 'hor-batata-doce',
    name: 'Batata doce',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Guarnições',
    active: true,
    sortOrder: 26,
  },
  {
    id: 'hor-cenoura',
    name: 'Cenoura',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Saladas, arroz e legumes',
    active: true,
    sortOrder: 27,
  },
  {
    id: 'hor-chuchu',
    name: 'Chuchu',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Legumes no vapor / refogados',
    active: true,
    sortOrder: 28,
  },
  {
    id: 'hor-inhame',
    name: 'Inhame',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Cozidos e guarnições',
    active: true,
    sortOrder: 29,
  },
  {
    id: 'hor-pepino',
    name: 'Pepino',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Salada fresca',
    active: true,
    sortOrder: 30,
  },
  {
    id: 'hor-quiabo',
    name: 'Quiabo',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Frango com quiabo / refogados',
    active: true,
    sortOrder: 31,
  },
  {
    id: 'hor-vagem',
    name: 'Vagem',
    category: 'horta',
    subGroup: 'Legumes & Raízes',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Legumes e saladas',
    active: true,
    sortOrder: 32,
  },

  // =========================================================================
  // 3. PROTEÍNAS — Carnes, Aves & Pescados (A–Z)
  // =========================================================================
  {
    id: 'pro-contrafile',
    name: 'Contrafilé',
    category: 'proteinas',
    subGroup: 'Carnes, Aves & Pescados',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Pratos bovinos principais',
    active: true,
    sortOrder: 33,
  },
  {
    id: 'pro-peito-frango',
    name: 'Peito de frango',
    category: 'proteinas',
    subGroup: 'Carnes, Aves & Pescados',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Filé grelhado, à parmegiana e desfiado',
    active: true,
    sortOrder: 34,
  },
  {
    id: 'pro-tilapia',
    name: 'Tilápia',
    category: 'proteinas',
    subGroup: 'Carnes, Aves & Pescados',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Pratos de peixe',
    active: true,
    sortOrder: 35,
  },

  // =========================================================================
  // 3. PROTEÍNAS — Ovos & Laticínios (A–Z)
  // =========================================================================
  {
    id: 'pro-ovo',
    name: 'Ovo',
    category: 'proteinas',
    subGroup: 'Ovos & Laticínios',
    unit: 'bandeja',
    currentStock: 0,
    minStock: 0,
    notes: 'Ovo frito, omelete e empanados',
    active: true,
    sortOrder: 36,
  },
  {
    id: 'pro-queijo',
    name: 'Queijo',
    category: 'proteinas',
    subGroup: 'Ovos & Laticínios',
    unit: 'kg',
    currentStock: 0,
    minStock: 0,
    notes: 'Parmegiana e gratinados',
    active: true,
    sortOrder: 37,
  },

  // =========================================================================
  // 4. DESCARTÁVEIS — Embalagens & Transporte (A–Z)
  // =========================================================================
  {
    id: 'desc-embalagem-aluminio-500ml',
    name: 'Embalagem de alumínio 500ml',
    category: 'descartaveis',
    subGroup: 'Embalagens & Transporte',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Porções e acompanhamentos quentes',
    active: true,
    sortOrder: 38,
  },
  {
    id: 'desc-embalagem-h03',
    name: 'Embalagem H-03 (retangular, sem divisórias, tampa articulada)',
    category: 'descartaveis',
    subGroup: 'Embalagens & Transporte',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Marmita principal do almoço',
    active: true,
    sortOrder: 39,
  },
  {
    id: 'desc-saco-kraft-32x40x12',
    name: 'Saco kraft 32x40x12',
    category: 'descartaveis',
    subGroup: 'Embalagens & Transporte',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Entrega e apresentação premium',
    active: true,
    sortOrder: 40,
  },
  {
    id: 'desc-sacola-40x50',
    name: 'Sacola plástica reforçada 40x50',
    category: 'descartaveis',
    subGroup: 'Embalagens & Transporte',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Transporte de entregas e retiradas',
    active: true,
    sortOrder: 41,
  },
  {
    id: 'desc-saquinho-farofa',
    name: 'Saquinho para farofa',
    category: 'descartaveis',
    subGroup: 'Embalagens & Transporte',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Porcionamento da farofa da casa',
    active: true,
    sortOrder: 42,
  },

  // =========================================================================
  // 4. DESCARTÁVEIS — Talheres & Mesa (A–Z)
  // =========================================================================
  {
    id: 'desc-faca-descartavel',
    name: 'Faca descartável',
    category: 'descartaveis',
    subGroup: 'Talheres & Mesa',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Talher para pedidos com opção Sim',
    active: true,
    sortOrder: 43,
  },
  {
    id: 'desc-garfo-descartavel',
    name: 'Garfo descartável',
    category: 'descartaveis',
    subGroup: 'Talheres & Mesa',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Talher para pedidos com opção Sim',
    active: true,
    sortOrder: 44,
  },
  {
    id: 'desc-guardanapo',
    name: 'Guardanapo',
    category: 'descartaveis',
    subGroup: 'Talheres & Mesa',
    unit: 'pct',
    currentStock: 0,
    minStock: 0,
    notes: 'Acompanha pedidos e entregas',
    active: true,
    sortOrder: 45,
  },

  // =========================================================================
  // 4. DESCARTÁVEIS — Expediente & Impressão (A–Z)
  // =========================================================================
  {
    id: 'desc-bloquinho-anotacao',
    name: 'Bloquinho de anotação',
    category: 'descartaveis',
    subGroup: 'Expediente & Impressão',
    unit: 'bloco',
    currentStock: 0,
    minStock: 0,
    notes: 'Apoio de balcão e cozinha',
    active: true,
    sortOrder: 46,
  },
  {
    id: 'desc-bobina-termica',
    name: 'Bobina térmica',
    category: 'descartaveis',
    subGroup: 'Expediente & Impressão',
    unit: 'rolo',
    currentStock: 0,
    minStock: 0,
    notes: 'Impressora térmica 80mm (comandas e fechamento)',
    active: true,
    sortOrder: 47,
  },
  {
    id: 'desc-caneta',
    name: 'Caneta',
    category: 'descartaveis',
    subGroup: 'Expediente & Impressão',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Apoio de caixa e expedição',
    active: true,
    sortOrder: 48,
  },
  {
    id: 'desc-tinta-carimbo',
    name: 'Tinta para carimbo/almofada',
    category: 'descartaveis',
    subGroup: 'Expediente & Impressão',
    unit: 'frasco',
    currentStock: 0,
    minStock: 0,
    notes: 'Carimbo de identificação de embalagens',
    active: true,
    sortOrder: 49,
  },

  // =========================================================================
  // 5. LIMPEZA — Químicos & Detergentes (A–Z)
  // =========================================================================
  {
    id: 'lim-cloro',
    name: 'Cloro',
    category: 'limpeza',
    subGroup: 'Químicos & Detergentes',
    unit: 'L',
    currentStock: 0,
    minStock: 0,
    notes: 'Higienização de pisos e bancadas',
    active: true,
    sortOrder: 50,
  },
  {
    id: 'lim-detergente',
    name: 'Detergente',
    category: 'limpeza',
    subGroup: 'Químicos & Detergentes',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Lavagem de louças e utensílios',
    active: true,
    sortOrder: 51,
  },

  // =========================================================================
  // 5. LIMPEZA — Utensílios & Panos (A–Z)
  // =========================================================================
  {
    id: 'lim-esponja',
    name: 'Esponja',
    category: 'limpeza',
    subGroup: 'Utensílios & Panos',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Lavagem geral de cozinha',
    active: true,
    sortOrder: 52,
  },
  {
    id: 'lim-esponja-aco',
    name: 'Esponja de aço',
    category: 'limpeza',
    subGroup: 'Utensílios & Panos',
    unit: 'pct',
    currentStock: 0,
    minStock: 0,
    notes: 'Panelas e grelhas',
    active: true,
    sortOrder: 53,
  },
  {
    id: 'lim-pano-chao',
    name: 'Pano de chão',
    category: 'limpeza',
    subGroup: 'Utensílios & Panos',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Limpeza do piso da cozinha',
    active: true,
    sortOrder: 54,
  },
  {
    id: 'lim-pano-prato',
    name: 'Pano de prato',
    category: 'limpeza',
    subGroup: 'Utensílios & Panos',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Secagem e apoio de bancada',
    active: true,
    sortOrder: 55,
  },

  // =========================================================================
  // 6. OUTROS — Gás & Operação de Cozinha (A–Z)
  // =========================================================================
  {
    id: 'out-gas',
    name: 'Gás',
    category: 'outros',
    subGroup: 'Gás & Operação de Cozinha',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Botijão / reserva operacional',
    active: true,
    sortOrder: 56,
  },
  {
    id: 'out-isqueiro',
    name: 'Isqueiro',
    category: 'outros',
    subGroup: 'Gás & Operação de Cozinha',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    notes: 'Acendimento de fogão',
    active: true,
    sortOrder: 57,
  },
];

export const SUPPLY_MIN_ALERTS_STORAGE_KEY = 'farofa_supplies_min_alerts_v2';
export const SUPPLY_MIN_ALERTS_EVENT = 'farofa:supply-min-alerts-changed';

export function loadSupplyMinAlertsEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SUPPLY_MIN_ALERTS_STORAGE_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

export function saveSupplyMinAlertsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(
      SUPPLY_MIN_ALERTS_STORAGE_KEY,
      enabled ? '1' : '0'
    );
    window.dispatchEvent(
      new CustomEvent(SUPPLY_MIN_ALERTS_EVENT, { detail: { enabled } })
    );
  } catch {
    // ignore storage failures
  }
}

export function isSupplyBelowMin(
  item: Pick<SupplyItem, 'active' | 'currentStock' | 'minStock'>,
  alertsEnabled = true
): boolean {
  return (
    alertsEnabled &&
    item.active !== false &&
    item.minStock > 0 &&
    item.currentStock <= item.minStock
  );
}

export function buildSeedSupplyItems(): SupplyItem[] {
  return DEFAULT_SUPPLY_ITEMS.map((item) => ({ ...item }));
}

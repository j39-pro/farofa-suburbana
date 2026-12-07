import lataColaZeroImg from '../assets/images/lata_cola_zero_1795226253379.webp';
import lataGuaranaImg from '../assets/images/lata_guarana_1795226254213.webp';
import lataLimaoImg from '../assets/images/lata_limao_1795226254415.webp';
import lataLaranjaImg from '../assets/images/lata_laranja_1795226254870.webp';
import lataUvaImg from '../assets/images/lata_uva_1795226254460.webp';
import sucoLaranjaUnicoImg from '../assets/images/suco_laranja_unico_1795226253137.webp';
import sucoMaracujaUnicoImg from '../assets/images/suco_maracuja_unico_1795226255256.webp';

const ATTACHED_LATA_VERMELHA =
  '/assets/aistudio/Meta_AI_padrao_lata_vermelha_20261120_224756_a4f73554.png';
const ATTACHED_COLA_2L =
  '/assets/aistudio/Meta_AI_generico_cola2l_cutout_20261120_224819_a7caf766.png';
const ATTACHED_GUARANA_2L =
  '/assets/aistudio/Meta_AI_refri_2l_cutout_20261120_224833_3dad6b92.png';
const ATTACHED_AGUA_500ML =
  '/assets/aistudio/Meta_AI_agua_cutout_20261120_224840_10fbeb3a.png';
const ATTACHED_LARANJA_GARRAFA =
  '/assets/aistudio/Meta_AI_generico_laranja_cutout_20261120_224815_31b185de.png';
const ATTACHED_UVA_GARRAFA =
  '/assets/aistudio/Meta_AI_generico_uva_cutout_20261120_224818_7070ee8e.png';
const ATTACHED_LIMAO_GARRAFA =
  '/assets/aistudio/Meta_AI_generico_limao_cutout_20261120_224817_8e049cd9.png';
const ATTACHED_COLA_GARRAFA =
  '/assets/aistudio/Meta_AI_padrao_cola_20261120_224737_238e91bf.png';
const ATTACHED_GUARAVITA_COPO =
  '/assets/aistudio/Meta_AI_copo_cutout_20261115_195705_4bfdb8ab.png';
const ATTACHED_GUARAVITON_500ML =
  '/assets/aistudio/Meta_AI_refri_pequeno_cutout_20261115_195707_72aada08.png';

const LEGACY_BEVERAGE_PATTERNS = [
  '/assets/cropped/card_porcoes.webp',
  'bebida_cola_lata_',
  'bebida_refri_lata_',
  'bebida_garrafa_2l_',
  'bebida_suco_natural_',
  'bebida_agua_guarana_',
  'guaravita_copo_',
  'guaraviton_garrafa_',
  // Built-in Vite-imported beverage images: always re-resolve from the current build bundle
  // so stale dev paths (/src/assets/...) or outdated production hashes saved in Firestore never 404.
  '/src/assets/',
  'lata_cola_zero_',
  'lata_guarana_',
  'lata_limao_',
  'lata_laranja_',
  'lata_uva_',
  'suco_laranja_unico_',
  'suco_maracuja_unico_',
];

const GENERIC_BEVERAGE_NAME_BY_ID: Record<string, string> = {
  'bebida-coca-cola-350ml': 'COCA LATA 350 ML',
  'bebida-coca-cola-zero-350ml': 'COCA ZERO LATA 350 ML',
  'bebida-guarana-350ml': 'GUARANÁ LATA 350 ML',
  'bebida-sprite-350ml': 'REFRI LIMÃO LATA 350 ML',
  'bebida-fanta-laranja-350ml': 'REFRI LARANJA LATA 350 ML',
  'bebida-fanta-uva-350ml': 'REFRI UVA LATA 350 ML',
  'bebida-coca-cola-2l': 'COCA GARRAFA 2 LITROS',
  'bebida-guarana-2l': 'GUARANÁ GARRAFA 2 LITROS',
  'bebida-fanta-laranja-2l': 'REFRI LARANJA GARRAFA 2 LITROS',
  'bebida-fanta-uva-2l': 'REFRI UVA GARRAFA 2 LITROS',
  'bebida-sprite-2l': 'REFRI LIMÃO GARRAFA 2 LITROS',
  'bebida-suco-laranja-500ml': 'SUCO DE LARANJA 500 ML',
  'bebida-suco-maracuja-500ml': 'SUCO DE MARACUJÁ 500 ML',
  'bebida-agua-sem-gas-500ml': 'ÁGUA 500 ML',
};

const LEGACY_BRANDED_BEVERAGE_NAMES = new Set([
  'COCA-COLA LATA 350 ML',
  'COCA-COLA ZERO LATA 350 ML',
  'GUARANÁ ANTARCTICA LATA 350 ML',
  'SPRITE LATA 350 ML',
  'FANTA LARANJA LATA 350 ML',
  'FANTA UVA LATA 350 ML',
  'COCA-COLA GARRAFA 2 LITROS',
  'GUARANÁ ANTARCTICA GARRAFA 2 LITROS',
  'SUCO DE LARANJA NATURAL 500 ML',
  'SUCO DE MARACUJÁ NATURAL 500 ML',
  'ÁGUA SEM GÁS 500 ML',
]);

function normalizeMatchKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function resolveGenericBeverageName(id: string, currentName?: string): string {
  const trimmed = (currentName || '').trim();
  const mapped = GENERIC_BEVERAGE_NAME_BY_ID[id];
  if (mapped && (!trimmed || LEGACY_BRANDED_BEVERAGE_NAMES.has(trimmed.toUpperCase()))) {
    return mapped;
  }
  return trimmed;
}

export function isLegacyOrEmptyBeverageImage(imageUrl?: string): boolean {
  const trimmed = (imageUrl || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('blob:')) return true;
  return LEGACY_BEVERAGE_PATTERNS.some((pattern) => trimmed.includes(pattern));
}

/**
 * Returns whether the resolved beverage image uses a clean white product cutout
 * (where `object-contain` shows the full bottle/can/cup without cropping cap or base).
 */
export function isBeverageCutout(
  id: string,
  subCategory?: string,
  itemName?: string
): boolean {
  const key = normalizeMatchKey(`${id} ${subCategory || ''} ${itemName || ''}`);
  if (key.includes('suco') || key.includes('sucos-500ml')) {
    return false;
  }
  return true;
}

export function resolveBeverageImage(
  id: string,
  subCategory?: string,
  currentImage?: string,
  itemName?: string
): string {
  const trimmed = (currentImage || '').trim();
  if (!isLegacyOrEmptyBeverageImage(trimmed)) {
    return trimmed;
  }

  const key = normalizeMatchKey(`${id} ${subCategory || ''} ${itemName || ''}`);

  // Sucos (sempre 1 única garrafa por card)
  if (key.includes('maracuja')) {
    return sucoMaracujaUnicoImg;
  }
  if (key.includes('suco') || key.includes('sucos-500ml')) {
    return sucoLaranjaUnicoImg;
  }

  // Garrafas de 2L / PET
  if (key.includes('2l') || key.includes('garrafas-2l') || key.includes('2-litro')) {
    if (key.includes('guarana')) return ATTACHED_GUARANA_2L;
    if (key.includes('laranja') || key.includes('fanta-laranja')) return ATTACHED_LARANJA_GARRAFA;
    if (key.includes('uva') || key.includes('fanta-uva')) return ATTACHED_UVA_GARRAFA;
    if (key.includes('sprite') || key.includes('limao')) return ATTACHED_LIMAO_GARRAFA;
    return ATTACHED_COLA_2L;
  }

  if (key.includes('1l') || key.includes('600ml')) {
    if (key.includes('laranja')) return ATTACHED_LARANJA_GARRAFA;
    if (key.includes('uva')) return ATTACHED_UVA_GARRAFA;
    if (key.includes('sprite') || key.includes('limao')) return ATTACHED_LIMAO_GARRAFA;
    if (key.includes('guarana')) return ATTACHED_GUARANA_2L;
    return ATTACHED_COLA_GARRAFA;
  }

  // Outras bebidas individuais
  if (key.includes('agua')) {
    return ATTACHED_AGUA_500ML;
  }
  if (key.includes('guaravita') && !key.includes('guaraviton')) {
    return ATTACHED_GUARAVITA_COPO;
  }
  if (key.includes('guaraviton')) {
    return ATTACHED_GUARAVITON_500ML;
  }

  // Latas individuais 350 ml
  if (key.includes('zero')) {
    return lataColaZeroImg;
  }
  if (key.includes('coca')) {
    return ATTACHED_LATA_VERMELHA;
  }
  if (key.includes('guarana')) {
    return lataGuaranaImg;
  }
  if (key.includes('sprite') || key.includes('limao')) {
    return lataLimaoImg;
  }
  if (key.includes('laranja') || key.includes('fanta-laranja')) {
    return lataLaranjaImg;
  }
  if (key.includes('uva') || key.includes('fanta-uva')) {
    return lataUvaImg;
  }

  return ATTACHED_LATA_VERMELHA;
}

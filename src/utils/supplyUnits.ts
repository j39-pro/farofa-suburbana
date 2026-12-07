export type SupplyUnitFamily = 'mass' | 'volume' | 'count' | 'package';

export interface SupplyUnitDefinition {
  value: string;
  label: string;
  shortLabel: string;
  family: SupplyUnitFamily;
  /** Multiplier to convert 1 unit into the family's base unit (g, ml, or un) */
  toBaseFactor?: number;
}

export const SUPPLY_UNIT_DEFINITIONS: SupplyUnitDefinition[] = [
  // Massa (base: g)
  { value: 'kg', label: 'Quilograma (kg)', shortLabel: 'kg', family: 'mass', toBaseFactor: 1000 },
  { value: 'g', label: 'Grama (g)', shortLabel: 'g', family: 'mass', toBaseFactor: 1 },
  { value: 'mg', label: 'Miligrama (mg)', shortLabel: 'mg', family: 'mass', toBaseFactor: 0.001 },

  // Volume (base: ml)
  { value: 'L', label: 'Litro (L)', shortLabel: 'L', family: 'volume', toBaseFactor: 1000 },
  { value: 'ml', label: 'Mililitro (ml)', shortLabel: 'ml', family: 'volume', toBaseFactor: 1 },

  // Contagem (base: un)
  { value: 'un', label: 'Unidade (un)', shortLabel: 'un', family: 'count', toBaseFactor: 1 },
  { value: 'dz', label: 'Dúzia (12 un)', shortLabel: 'dz', family: 'count', toBaseFactor: 12 },
  { value: 'cento', label: 'Cento (100 un)', shortLabel: 'cento', family: 'count', toBaseFactor: 100 },

  // Embalagens & Convencionais de Cozinha
  { value: 'pct', label: 'Pacote (pct)', shortLabel: 'pct', family: 'package' },
  { value: 'cx', label: 'Caixa (cx)', shortLabel: 'cx', family: 'package' },
  { value: 'fardo', label: 'Fardo', shortLabel: 'fardo', family: 'package' },
  { value: 'saco', label: 'Saco', shortLabel: 'saco', family: 'package' },
  { value: 'bandeja', label: 'Bandeja', shortLabel: 'bandeja', family: 'package' },
  { value: 'maço', label: 'Maço', shortLabel: 'maço', family: 'package' },
  { value: 'rolo', label: 'Rolo', shortLabel: 'rolo', family: 'package' },
  { value: 'frasco', label: 'Frasco', shortLabel: 'frasco', family: 'package' },
  { value: 'lata', label: 'Lata', shortLabel: 'lata', family: 'package' },
  { value: 'garrafa', label: 'Garrafa', shortLabel: 'garrafa', family: 'package' },
  { value: 'pote', label: 'Pote', shortLabel: 'pote', family: 'package' },
  { value: 'bloco', label: 'Bloco', shortLabel: 'bloco', family: 'package' },
];

export const SUPPLY_UNIT_GROUPS: {
  family: SupplyUnitFamily;
  label: string;
  units: SupplyUnitDefinition[];
}[] = [
  {
    family: 'mass',
    label: 'Massa / Peso',
    units: SUPPLY_UNIT_DEFINITIONS.filter((u) => u.family === 'mass'),
  },
  {
    family: 'volume',
    label: 'Volume / Líquidos',
    units: SUPPLY_UNIT_DEFINITIONS.filter((u) => u.family === 'volume'),
  },
  {
    family: 'count',
    label: 'Contagem',
    units: SUPPLY_UNIT_DEFINITIONS.filter((u) => u.family === 'count'),
  },
  {
    family: 'package',
    label: 'Embalagens & Cozinha',
    units: SUPPLY_UNIT_DEFINITIONS.filter((u) => u.family === 'package'),
  },
];

export function normalizeUnitKey(unit: string): string {
  const trimmed = unit.trim();
  if (!trimmed) return 'un';
  const lower = trimmed.toLowerCase();
  if (lower === 'l' || lower === 'lt' || lower === 'litro' || lower === 'litros') return 'L';
  if (lower === 'ml') return 'ml';
  if (lower === 'kg' || lower === 'quilo' || lower === 'quilos') return 'kg';
  if (lower === 'g' || lower === 'gr' || lower === 'grama' || lower === 'gramas') return 'g';
  if (lower === 'mg') return 'mg';
  if (lower === 'un' || lower === 'und' || lower === 'unid' || lower === 'unidade') return 'un';
  if (lower === 'dz' || lower === 'duzia' || lower === 'dúzia') return 'dz';
  if (lower === 'cento') return 'cento';
  if (lower === 'maco' || lower === 'maço') return 'maço';
  const found = SUPPLY_UNIT_DEFINITIONS.find((u) => u.value.toLowerCase() === lower);
  return found ? found.value : trimmed;
}

export function findUnitDefinition(unit: string): SupplyUnitDefinition | undefined {
  const normalized = normalizeUnitKey(unit);
  return SUPPLY_UNIT_DEFINITIONS.find((u) => u.value === normalized);
}

/**
 * Returns the exact multiplier such that: valueInToUnit = valueInFromUnit * factor.
 * Returns null when the units belong to different physical families (e.g. pct -> kg)
 * and therefore need a user-confirmed equivalence ratio.
 */
export function getAutomaticConversionFactor(
  fromUnit: string,
  toUnit: string
): number | null {
  const fromNorm = normalizeUnitKey(fromUnit);
  const toNorm = normalizeUnitKey(toUnit);
  if (fromNorm === toNorm) return 1;

  const fromDef = findUnitDefinition(fromNorm);
  const toDef = findUnitDefinition(toNorm);
  if (
    !fromDef ||
    !toDef ||
    fromDef.family !== toDef.family ||
    typeof fromDef.toBaseFactor !== 'number' ||
    typeof toDef.toBaseFactor !== 'number'
  ) {
    return null;
  }

  return fromDef.toBaseFactor / toDef.toBaseFactor;
}

/**
 * Units that can be swapped seamlessly during quick counting (exact mathematical ratio).
 */
export function getConvertibleFamilyUnits(unit: string): string[] {
  const def = findUnitDefinition(unit);
  if (!def || def.family === 'package') return [];
  if (def.family === 'mass') return ['kg', 'g'];
  if (def.family === 'volume') return ['L', 'ml'];
  if (def.family === 'count') return ['un', 'dz', 'cento'];
  return [];
}

/**
 * Quick 1-click conversion targets shown inside the Editar converter bar.
 */
export function getQuickTargetUnits(fromUnit: string): string[] {
  const norm = normalizeUnitKey(fromUnit);
  switch (norm) {
    case 'kg':
      return ['g', 'un', 'pct'];
    case 'g':
      return ['kg', 'mg', 'un'];
    case 'mg':
      return ['g', 'kg'];
    case 'L':
      return ['ml', 'garrafa', 'frasco'];
    case 'ml':
      return ['L', 'garrafa', 'frasco'];
    case 'un':
      return ['dz', 'cento', 'cx', 'pct'];
    case 'dz':
      return ['un', 'bandeja'];
    case 'cento':
      return ['un', 'pct'];
    case 'bandeja':
      return ['un', 'dz', 'kg'];
    case 'garrafa':
    case 'frasco':
      return ['L', 'ml', 'un'];
    case 'lata':
    case 'pote':
      return ['g', 'kg', 'ml', 'un'];
    case 'saco':
    case 'fardo':
    case 'pct':
      return ['kg', 'g', 'un'];
    case 'cx':
      return ['un', 'kg', 'pct'];
    default:
      return ['kg', 'g', 'L', 'ml', 'un'];
  }
}

/**
 * Suggests a sensible default ratio for manual package <-> measure conversions:
 * "1 [fromUnit] = X [toUnit]".
 */
export function getSuggestedManualEquivalence(
  fromUnit: string,
  toUnit: string
): number {
  const from = normalizeUnitKey(fromUnit);
  const to = normalizeUnitKey(toUnit);

  const forwardTable: Record<string, Record<string, number>> = {
    bandeja: { un: 30, dz: 2.5, kg: 1 },
    cx: { un: 12, pct: 10, kg: 10 },
    fardo: { un: 12, kg: 10, L: 12 },
    saco: { kg: 5, g: 5000, un: 100 },
    pct: { kg: 1, g: 500, un: 100 },
    garrafa: { L: 0.9, ml: 900, un: 1 },
    frasco: { L: 0.5, ml: 500, un: 1 },
    lata: { g: 340, kg: 0.34, ml: 350, L: 0.35 },
    pote: { g: 500, kg: 0.5, ml: 500 },
    maço: { g: 200, kg: 0.2, un: 1 },
    rolo: { un: 1 },
  };

  if (forwardTable[from]?.[to]) {
    return forwardTable[from][to];
  }
  if (forwardTable[to]?.[from]) {
    return roundSupplyNumber(1 / forwardTable[to][from]);
  }
  return 1;
}

export function roundSupplyNumber(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (value === 0) return 0;
  const decimals = value < 0.1 ? 4 : value < 10 ? 3 : 2;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function convertUnitQuantity(value: number, factor: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(factor) || factor <= 0) {
    return 0;
  }
  return roundSupplyNumber(value * factor);
}

export function convertUnitPrice(pricePerFromUnit: number, factor: number): number {
  if (
    !Number.isFinite(pricePerFromUnit) ||
    pricePerFromUnit <= 0 ||
    !Number.isFinite(factor) ||
    factor <= 0
  ) {
    return 0;
  }
  const raw = pricePerFromUnit / factor;
  const decimals = raw < 0.1 ? 4 : 2;
  const mult = 10 ** decimals;
  return Math.round(raw * mult) / mult;
}

export function formatSupplyQty(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(value)
    ? String(value)
    : value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

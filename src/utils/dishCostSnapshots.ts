export interface DishCostSnapshotItem {
  id: string;
  label: string;
  unitCost: number;
}

export interface DishCostSnapshot {
  id: string;
  dishId?: string;
  dishName: string;
  normalizedName: string;
  salePrice: number;
  dailyVolume: number;
  workDaysPerMonth: number;
  monthlyFixedCost: number;
  variableUnitCost: number;
  fixedPerUnit: number;
  totalUnitCost: number;
  netUnitProfit: number;
  netMarginPct: number;
  cmvPct: number;
  items: DishCostSnapshotItem[];
  updatedAtMs: number;
}

export const DISH_COST_SNAPSHOTS_STORAGE_KEY = 'farofa_dish_cost_snapshots_v1';
export const DISH_COST_UPDATED_EVENT = 'farofa:dish-cost-updated';

export function normalizeDishCostName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function computeProjectedMargin(
  salePrice: number,
  totalUnitCost: number
): { netUnitProfit: number; netMarginPct: number } {
  const safePrice = Number.isFinite(salePrice) ? Math.max(0, salePrice) : 0;
  const safeCost = Number.isFinite(totalUnitCost) ? Math.max(0, totalUnitCost) : 0;
  const netUnitProfit = safePrice - safeCost;
  const netMarginPct = safePrice > 0 ? (netUnitProfit / safePrice) * 100 : 0;
  return { netUnitProfit, netMarginPct };
}

function sanitizeSnapshot(raw: unknown): DishCostSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<DishCostSnapshot>;
  if (typeof obj.id !== 'string' || typeof obj.dishName !== 'string' || !obj.dishName.trim()) {
    return null;
  }
  const items: DishCostSnapshotItem[] = Array.isArray(obj.items)
    ? obj.items
        .filter(
          (row): row is DishCostSnapshotItem =>
            Boolean(row) &&
            typeof row.id === 'string' &&
            typeof row.label === 'string' &&
            typeof row.unitCost === 'number' &&
            Number.isFinite(row.unitCost)
        )
        .map((row) => ({
          id: row.id,
          label: row.label,
          unitCost: Math.max(0, row.unitCost),
        }))
    : [];

  const salePrice = typeof obj.salePrice === 'number' && Number.isFinite(obj.salePrice) ? Math.max(0, obj.salePrice) : 0;
  const dailyVolume = typeof obj.dailyVolume === 'number' && Number.isFinite(obj.dailyVolume) ? Math.max(0, obj.dailyVolume) : 80;
  const workDaysPerMonth = typeof obj.workDaysPerMonth === 'number' && Number.isFinite(obj.workDaysPerMonth) ? Math.max(1, obj.workDaysPerMonth) : 26;
  const monthlyFixedCost = typeof obj.monthlyFixedCost === 'number' && Number.isFinite(obj.monthlyFixedCost) ? Math.max(0, obj.monthlyFixedCost) : 0;
  const variableUnitCost =
    typeof obj.variableUnitCost === 'number' && Number.isFinite(obj.variableUnitCost)
      ? Math.max(0, obj.variableUnitCost)
      : items.reduce((sum, item) => sum + item.unitCost, 0);
  const monthlyVolume = dailyVolume * workDaysPerMonth;
  const fixedPerUnit =
    typeof obj.fixedPerUnit === 'number' && Number.isFinite(obj.fixedPerUnit)
      ? Math.max(0, obj.fixedPerUnit)
      : monthlyVolume > 0
        ? monthlyFixedCost / monthlyVolume
        : 0;
  const totalUnitCost =
    typeof obj.totalUnitCost === 'number' && Number.isFinite(obj.totalUnitCost)
      ? Math.max(0, obj.totalUnitCost)
      : variableUnitCost + fixedPerUnit;
  const { netUnitProfit, netMarginPct } = computeProjectedMargin(salePrice, totalUnitCost);
  const cmvPct = salePrice > 0 ? (variableUnitCost / salePrice) * 100 : 0;

  return {
    id: obj.id,
    dishId: typeof obj.dishId === 'string' && obj.dishId.trim() ? obj.dishId.trim() : undefined,
    dishName: obj.dishName.trim(),
    normalizedName: normalizeDishCostName(obj.dishName),
    salePrice,
    dailyVolume,
    workDaysPerMonth,
    monthlyFixedCost,
    variableUnitCost,
    fixedPerUnit,
    totalUnitCost,
    netUnitProfit,
    netMarginPct,
    cmvPct,
    items,
    updatedAtMs: typeof obj.updatedAtMs === 'number' && Number.isFinite(obj.updatedAtMs) ? obj.updatedAtMs : Date.now(),
  };
}

export function loadDishCostSnapshots(): DishCostSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DISH_COST_SNAPSHOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeSnapshot)
      .filter((item): item is DishCostSnapshot => item !== null)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

function persistSnapshots(list: DishCostSnapshot[]): DishCostSnapshot[] {
  const sorted = [...list].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DISH_COST_SNAPSHOTS_STORAGE_KEY, JSON.stringify(sorted));
      window.dispatchEvent(new CustomEvent(DISH_COST_UPDATED_EVENT));
    } catch {
      // ignore quota / private mode errors
    }
  }
  return sorted;
}

export function saveDishCostSnapshot(snapshot: DishCostSnapshot): DishCostSnapshot[] {
  const current = loadDishCostSnapshots();
  const normalized = normalizeDishCostName(snapshot.dishName);
  const nextEntry: DishCostSnapshot = {
    ...snapshot,
    dishName: snapshot.dishName.trim(),
    normalizedName: normalized,
    updatedAtMs: Date.now(),
  };

  const existingIndex = current.findIndex(
    (entry) =>
      entry.id === nextEntry.id ||
      (nextEntry.dishId && entry.dishId === nextEntry.dishId) ||
      entry.normalizedName === normalized
  );

  if (existingIndex >= 0) {
    const updated = [...current];
    updated[existingIndex] = { ...nextEntry, id: current[existingIndex].id };
    return persistSnapshots(updated);
  }

  return persistSnapshots([nextEntry, ...current]);
}

export function deleteDishCostSnapshot(id: string): DishCostSnapshot[] {
  const current = loadDishCostSnapshots();
  return persistSnapshots(current.filter((entry) => entry.id !== id));
}

export function syncCloudDishCostSnapshots(cloudList: DishCostSnapshot[]): DishCostSnapshot[] {
  const sanitized = cloudList
    .map(sanitizeSnapshot)
    .filter((item): item is DishCostSnapshot => item !== null);
  return persistSnapshots(sanitized);
}

export function findMatchingDishCostSnapshot(
  snapshots: DishCostSnapshot[],
  titleOrId: string
): DishCostSnapshot | null {
  const trimmed = titleOrId.trim();
  if (!trimmed || snapshots.length === 0) return null;

  const exactIdMatch = snapshots.find((snap) => snap.id === trimmed || snap.dishId === trimmed);
  if (exactIdMatch) return exactIdMatch;

  const normalized = normalizeDishCostName(trimmed);
  if (!normalized) return null;

  const exactNameMatch = snapshots.find((snap) => snap.normalizedName === normalized);
  if (exactNameMatch) return exactNameMatch;

  // Allow clear partial containment match when >= 5 chars (e.g., "FEIJOADA DA CASA" vs "Feijoada")
  if (normalized.length >= 5) {
    const partialMatch = snapshots.find(
      (snap) =>
        snap.normalizedName.length >= 5 &&
        (snap.normalizedName.includes(normalized) || normalized.includes(snap.normalizedName))
    );
    if (partialMatch) return partialMatch;
  }

  return null;
}

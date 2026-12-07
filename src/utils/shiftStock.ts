import { isSundayInRio } from './sundaySchedule';

export type StockShift = 'almoco' | 'domingo';

export const LOW_STOCK_THRESHOLD = 3;

export interface ShiftStockCandidate {
  active?: boolean;
  quantity?: number;
  sundayQuantity?: number | null;
  lunchDailyLimit?: number;
  sundayDailyLimit?: number;
}

export function getActiveStorefrontShift(referenceDate: Date = new Date()): StockShift {
  return isSundayInRio(referenceDate) ? 'domingo' : 'almoco';
}

export function getShiftLabel(shift: StockShift): string {
  return shift === 'domingo' ? 'Domingo (Agend.)' : 'Almoço (Seg–Sáb)';
}

export function getShiftShortLabel(shift: StockShift): string {
  return shift === 'domingo' ? 'Domingo' : 'Almoço';
}

/**
 * Resolves the effective available stock for a menu item given the active shift.
 * When shift is 'domingo' and a dedicated numeric `sundayQuantity` is configured, uses it;
 * otherwise gracefully falls back to standard `quantity`.
 */
export function resolveEffectiveItemStock(
  item: ShiftStockCandidate,
  shift: StockShift = getActiveStorefrontShift()
): number | undefined {
  if (shift === 'domingo' && typeof item.sundayQuantity === 'number' && !Number.isNaN(item.sundayQuantity)) {
    return Math.max(0, item.sundayQuantity);
  }
  if (typeof item.quantity === 'number' && !Number.isNaN(item.quantity)) {
    return Math.max(0, item.quantity);
  }
  return undefined;
}

export function isItemOutOfStockForShift(
  item: ShiftStockCandidate,
  shift: StockShift = getActiveStorefrontShift()
): boolean {
  if (item.active === false) return true;
  const stock = resolveEffectiveItemStock(item, shift);
  return stock !== undefined && stock <= 0;
}

export function isItemLowStockForShift(
  item: ShiftStockCandidate,
  shift: StockShift = getActiveStorefrontShift()
): boolean {
  if (item.active === false) return false;
  const stock = resolveEffectiveItemStock(item, shift);
  return stock !== undefined && stock > 0 && stock <= LOW_STOCK_THRESHOLD;
}

export function formatLowStockWarningLabel(stock: number): string {
  if (stock <= 1) return 'Última unidade';
  return `Últimas ${stock} un.`;
}

import { MenuItemRecord } from '../types/order';
import { getTodayDateKey } from '../data/catalog';

export type ShiftStockEventType =
  | 'esgotou'
  | 'pausado'
  | 'reabastecido'
  | 'reativado';

export interface ShiftStockEventRecord {
  id: string;
  itemId: string;
  itemName: string;
  category: MenuItemRecord['category'];
  eventType: ShiftStockEventType;
  timestampMs: number;
  timeLabel: string;
  quantityAfter?: number;
}

export interface ShiftQuotaRecommendation {
  itemId: string;
  itemName: string;
  category: MenuItemRecord['category'];
  stockoutCount: number;
  pauseCount: number;
  restockCount: number;
  firstOutTime?: string;
  lastRestockTime?: string;
  suggestedExtraUnits: number;
  summaryText: string;
}

const STORAGE_PREFIX = 'fs_shift_stock_events_v1_';

function storageKeyForDate(dateKey: string): string {
  return `${STORAGE_PREFIX}${dateKey}`;
}

export function loadShiftStockEvents(
  dateKey: string = getTodayDateKey()
): ShiftStockEventRecord[] {
  try {
    const raw = window.localStorage.getItem(storageKeyForDate(dateKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is ShiftStockEventRecord =>
        Boolean(e && typeof e === 'object' && typeof e.id === 'string' && typeof e.itemName === 'string')
    );
  } catch {
    return [];
  }
}

export function appendShiftStockEvents(
  newEvents: ShiftStockEventRecord[],
  dateKey: string = getTodayDateKey()
): ShiftStockEventRecord[] {
  if (newEvents.length === 0) return loadShiftStockEvents(dateKey);
  const existing = loadShiftStockEvents(dateKey);
  const merged = [...newEvents, ...existing].slice(0, 80);
  try {
    window.localStorage.setItem(storageKeyForDate(dateKey), JSON.stringify(merged));
  } catch {
    // ignore storage quota issues
  }
  return merged;
}

export function clearShiftStockEvents(dateKey: string = getTodayDateKey()): void {
  try {
    window.localStorage.removeItem(storageKeyForDate(dateKey));
  } catch {
    // ignore
  }
}

export function buildShiftQuotaRecommendations(
  events: ShiftStockEventRecord[]
): ShiftQuotaRecommendation[] {
  const byItem = new Map<
    string,
    {
      itemId: string;
      itemName: string;
      category: MenuItemRecord['category'];
      stockoutTimes: string[];
      pauseTimes: string[];
      restockTimes: string[];
    }
  >();

  // Process chronologically (oldest first)
  const chronological = [...events].sort((a, b) => a.timestampMs - b.timestampMs);

  chronological.forEach((ev) => {
    const cur = byItem.get(ev.itemId) || {
      itemId: ev.itemId,
      itemName: ev.itemName,
      category: ev.category,
      stockoutTimes: [],
      pauseTimes: [],
      restockTimes: [],
    };
    if (ev.eventType === 'esgotou') cur.stockoutTimes.push(ev.timeLabel);
    if (ev.eventType === 'pausado') cur.pauseTimes.push(ev.timeLabel);
    if (ev.eventType === 'reabastecido' || ev.eventType === 'reativado') {
      cur.restockTimes.push(ev.timeLabel);
    }
    byItem.set(ev.itemId, cur);
  });

  const recs: ShiftQuotaRecommendation[] = [];
  byItem.forEach((entry) => {
    const pressureCycles = Math.max(
      entry.stockoutTimes.length + entry.pauseTimes.length,
      entry.restockTimes.length
    );
    const suggestedExtraUnits =
      entry.stockoutTimes.length > 0 || entry.restockTimes.length > 0
        ? Math.min(20, Math.max(5, pressureCycles * 5))
        : entry.pauseTimes.length > 0
          ? 3
          : 0;

    const parts: string[] = [];
    if (entry.stockoutTimes.length > 0) {
      parts.push(`Esgotou às ${entry.stockoutTimes[0]}`);
    }
    if (entry.pauseTimes.length > 0) {
      parts.push(`Pausado às ${entry.pauseTimes[0]}`);
    }
    if (entry.restockTimes.length > 0) {
      parts.push(`Voltou às ${entry.restockTimes[entry.restockTimes.length - 1]}`);
    }

    recs.push({
      itemId: entry.itemId,
      itemName: entry.itemName,
      category: entry.category,
      stockoutCount: entry.stockoutTimes.length,
      pauseCount: entry.pauseTimes.length,
      restockCount: entry.restockTimes.length,
      firstOutTime: entry.stockoutTimes[0] || entry.pauseTimes[0],
      lastRestockTime: entry.restockTimes[entry.restockTimes.length - 1],
      suggestedExtraUnits,
      summaryText: parts.join(' · '),
    });
  });

  return recs.sort((a, b) => b.suggestedExtraUnits - a.suggestedExtraUnits);
}

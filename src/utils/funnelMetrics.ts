import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type FieldValue,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getTodayDateKey } from '../data/catalog';

export type FunnelMetricEvent =
  | 'menuViews'
  | 'dishAdds'
  | 'portionAdds'
  | 'beverageAdds'
  | 'checkoutStarts'
  | 'orderCompletions'
  | 'shareClicks'
  | 'favoritesOpens';

export interface DailyFunnelMetricRecord {
  dateKey: string;
  menuViews: number;
  dishAdds: number;
  portionAdds: number;
  beverageAdds: number;
  checkoutStarts: number;
  orderCompletions: number;
  shareClicks: number;
  favoritesOpens: number;
}

const MAX_DELTA_PER_FLUSH = 25;
const FLUSH_DEBOUNCE_MS = 12_000;
const PRIORITY_FLUSH_MS = 350;
const MENU_VIEW_SESSION_KEY = 'farofa_funnel_menu_view_date_v1';

const pendingDeltas: Partial<Record<FunnelMetricEvent, number>> = {};
let pendingDateKey: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let suppressed = false;
let listenersBound = false;
let flushInFlight = false;

function scheduleOnIdle(task: () => void): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(task, { timeout: 2000 });
  } else {
    window.setTimeout(task, 0);
  }
}

function clearPendingBuffer(): void {
  (Object.keys(pendingDeltas) as FunnelMetricEvent[]).forEach((key) => {
    delete pendingDeltas[key];
  });
  pendingDateKey = null;
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
}

function hasPendingMetrics(): boolean {
  return (Object.keys(pendingDeltas) as FunnelMetricEvent[]).some(
    (key) => (pendingDeltas[key] ?? 0) > 0
  );
}

function bindLifecycleFlushListeners(): void {
  if (listenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  listenersBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushFunnelMetricsNow();
    }
  });

  window.addEventListener('pagehide', () => {
    flushFunnelMetricsNow();
  });

  window.addEventListener('online', () => {
    if (hasPendingMetrics()) {
      scheduleFlush(1500);
    }
  });
}

function scheduleFlush(delayMs: number): void {
  if (typeof window === 'undefined' || suppressed) return;
  if (flushTimer !== null) {
    if (delayMs >= FLUSH_DEBOUNCE_MS) return;
    clearTimeout(flushTimer);
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    scheduleOnIdle(() => {
      flushFunnelMetricsNow();
    });
  }, delayMs);
}

/**
 * Suppresses funnel metric collection for ADM/DEV operator sessions
 * so internal tests and previews do not skew customer conversion counts.
 */
export function setFunnelMetricsSuppressed(nextSuppressed: boolean): void {
  suppressed = nextSuppressed;
  if (nextSuppressed) {
    clearPendingBuffer();
  }
}

/**
 * Records a lightweight customer funnel interaction in memory and flushes
 * batched atomic increments asynchronously off the UI critical path.
 * Never throws and never awaits on the caller thread.
 */
export function trackFunnelEvent(event: FunnelMetricEvent, amount = 1): void {
  if (suppressed || typeof window === 'undefined') return;
  const safeAmount = Math.max(0, Math.floor(amount));
  if (safeAmount <= 0) return;

  const todayKey = getTodayDateKey();

  if (event === 'menuViews') {
    try {
      if (window.sessionStorage.getItem(MENU_VIEW_SESSION_KEY) === todayKey) {
        return;
      }
      window.sessionStorage.setItem(MENU_VIEW_SESSION_KEY, todayKey);
    } catch {
      // Ignore restricted sessionStorage environments
    }
  }

  bindLifecycleFlushListeners();

  if (pendingDateKey && pendingDateKey !== todayKey && hasPendingMetrics()) {
    flushFunnelMetricsNow();
  }
  pendingDateKey = todayKey;

  const current = pendingDeltas[event] ?? 0;
  pendingDeltas[event] = Math.min(MAX_DELTA_PER_FLUSH, current + safeAmount);

  if (event === 'orderCompletions') {
    scheduleFlush(PRIORITY_FLUSH_MS);
  } else {
    scheduleFlush(FLUSH_DEBOUNCE_MS);
  }
}

/**
 * Flushes buffered daily funnel increments to Firestore (`daily_metrics/{YYYY-MM-DD}`).
 * Fire-and-forget: zero reads, single merged atomic write, silent failure if offline.
 */
export function flushFunnelMetricsNow(): void {
  if (suppressed || flushInFlight || !hasPendingMetrics()) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const targetDateKey = pendingDateKey || getTodayDateKey();
  const payload: Record<string, string | FieldValue> = {
    dateKey: targetDateKey,
    updatedAt: serverTimestamp(),
  };

  let eventCount = 0;
  (Object.keys(pendingDeltas) as FunnelMetricEvent[]).forEach((key) => {
    const raw = pendingDeltas[key] ?? 0;
    if (raw > 0) {
      const clamped = Math.min(MAX_DELTA_PER_FLUSH, Math.floor(raw));
      payload[key] = increment(clamped);
      eventCount += clamped;
    }
    delete pendingDeltas[key];
  });

  pendingDateKey = null;
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  if (eventCount <= 0) return;

  flushInFlight = true;
  const metricRef = doc(db, 'daily_metrics', targetDateKey);

  void setDoc(metricRef, payload, { merge: true })
    .catch(() => {
      // Silent best-effort metric logging — never disrupts checkout or UI
    })
    .finally(() => {
      flushInFlight = false;
    });
}

/**
 * Fetches recent daily funnel summaries for authenticated staff/admin views.
 * Costs at most `maxDays` document reads (default: 7 reads total).
 */
export async function fetchRecentDailyFunnelMetrics(
  maxDays = 7
): Promise<DailyFunnelMetricRecord[]> {
  const safeLimit = Math.max(1, Math.min(31, Math.floor(maxDays)));
  const metricsQuery = query(
    collection(db, 'daily_metrics'),
    orderBy('dateKey', 'desc'),
    limit(safeLimit)
  );
  const snap = await getDocs(metricsQuery);
  return snap.docs.map((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    const toSafeInt = (val: unknown): number =>
      typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
    return {
      dateKey: typeof data.dateKey === 'string' ? data.dateKey : docSnap.id,
      menuViews: toSafeInt(data.menuViews),
      dishAdds: toSafeInt(data.dishAdds),
      portionAdds: toSafeInt(data.portionAdds),
      beverageAdds: toSafeInt(data.beverageAdds),
      checkoutStarts: toSafeInt(data.checkoutStarts),
      orderCompletions: toSafeInt(data.orderCompletions),
      shareClicks: toSafeInt(data.shareClicks),
      favoritesOpens: toSafeInt(data.favoritesOpens),
    };
  });
}

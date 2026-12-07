import { CompletedOrder, Courier } from '../types/order';

export interface CourierRunEntry {
  orderId: string;
  orderNumber: string;
  customerName: string;
  neighborhood: string;
  workflowStatus: CompletedOrder['workflowStatus'];
  outAtMs: number | null;
  deliveredAtMs: number | null;
  durationMinutes: number | null;
  fee: number;
}

export interface CourierDailyMetrics {
  courierId: string;
  deliveredCount: number;
  inRouteCount: number;
  totalFees: number;
  timedRunsCount: number;
  avgDeliveryMinutes: number | null;
  lastDispatchedAtMs: number;
  runs: CourierRunEntry[];
}

export function computeOrderDeliveryMinutes(order: CompletedOrder): number | null {
  if (
    typeof order.deliveryDurationMinutes === 'number' &&
    Number.isFinite(order.deliveryDurationMinutes) &&
    order.deliveryDurationMinutes > 0
  ) {
    return Math.max(1, Math.min(600, Math.round(order.deliveryDurationMinutes)));
  }
  if (
    typeof order.outForDeliveryAtMs === 'number' &&
    typeof order.deliveredAtMs === 'number' &&
    order.outForDeliveryAtMs > 0 &&
    order.deliveredAtMs >= order.outForDeliveryAtMs
  ) {
    return Math.max(
      1,
      Math.min(600, Math.round((order.deliveredAtMs - order.outForDeliveryAtMs) / 60000))
    );
  }
  return null;
}

export function buildCourierShiftMetrics(
  orders: CompletedOrder[],
  couriers: Courier[],
  targetDateKey: string
): Map<string, CourierDailyMetrics> {
  const map = new Map<string, CourierDailyMetrics>();

  const ensureEntry = (courierId: string): CourierDailyMetrics => {
    const existing = map.get(courierId);
    if (existing) return existing;
    const initial: CourierDailyMetrics = {
      courierId,
      deliveredCount: 0,
      inRouteCount: 0,
      totalFees: 0,
      timedRunsCount: 0,
      avgDeliveryMinutes: null,
      lastDispatchedAtMs: 0,
      runs: [],
    };
    map.set(courierId, initial);
    return initial;
  };

  for (const c of couriers) {
    ensureEntry(c.id);
  }

  const durationSums = new Map<string, number>();

  for (const order of orders) {
    if (order.isTestOrder) continue;
    if (order.workflowStatus === 'cancelado') continue;
    if (order.serviceType !== 'entregar') continue;
    if (!order.courierId) continue;

    const orderDate = order.dateKey || targetDateKey;
    if (targetDateKey && orderDate !== targetDateKey) continue;

    const entry = ensureEntry(order.courierId);
    const outAtMs =
      typeof order.outForDeliveryAtMs === 'number' && order.outForDeliveryAtMs > 0
        ? order.outForDeliveryAtMs
        : null;
    const deliveredAtMs =
      typeof order.deliveredAtMs === 'number' && order.deliveredAtMs > 0
        ? order.deliveredAtMs
        : null;
    const durationMinutes = computeOrderDeliveryMinutes(order);

    if (outAtMs && outAtMs > entry.lastDispatchedAtMs) {
      entry.lastDispatchedAtMs = outAtMs;
    }

    if (order.workflowStatus === 'saiu_entrega') {
      entry.inRouteCount += 1;
      entry.runs.push({
        orderId: order.id || order.orderNumber,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        neighborhood: order.address?.neighborhood || 'Bairro',
        workflowStatus: order.workflowStatus,
        outAtMs,
        deliveredAtMs: null,
        durationMinutes: null,
        fee: Number(order.deliveryFee || 0),
      });
    } else if (order.workflowStatus === 'entregue') {
      entry.deliveredCount += 1;
      entry.totalFees += Number(order.deliveryFee || 0);
      if (durationMinutes !== null) {
        entry.timedRunsCount += 1;
        durationSums.set(
          order.courierId,
          (durationSums.get(order.courierId) || 0) + durationMinutes
        );
      }
      entry.runs.push({
        orderId: order.id || order.orderNumber,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        neighborhood: order.address?.neighborhood || 'Bairro',
        workflowStatus: order.workflowStatus,
        outAtMs,
        deliveredAtMs,
        durationMinutes,
        fee: Number(order.deliveryFee || 0),
      });
    }
  }

  for (const [courierId, entry] of map.entries()) {
    const sum = durationSums.get(courierId) || 0;
    entry.avgDeliveryMinutes =
      entry.timedRunsCount > 0 ? Math.round(sum / entry.timedRunsCount) : null;
    entry.runs.sort((a, b) => {
      const aTime = a.deliveredAtMs || a.outAtMs || 0;
      const bTime = b.deliveredAtMs || b.outAtMs || 0;
      return bTime - aTime;
    });
  }

  return map;
}

/**
 * Selects the best available motociclista on the shift (`active === true && status === 'disponivel'`),
 * balancing run load by fewest in-route, fewest completed deliveries today, and longest idle time.
 */
export function pickNextAvailableCourier(
  couriers: Courier[],
  metricsMap: Map<string, CourierDailyMetrics>
): Courier | null {
  const available = couriers.filter((c) => c.active && c.status === 'disponivel');
  if (available.length === 0) return null;

  const sorted = [...available].sort((a, b) => {
    const mA = metricsMap.get(a.id);
    const mB = metricsMap.get(b.id);
    const inRouteDiff = (mA?.inRouteCount || 0) - (mB?.inRouteCount || 0);
    if (inRouteDiff !== 0) return inRouteDiff;
    const deliveredDiff = (mA?.deliveredCount || 0) - (mB?.deliveredCount || 0);
    if (deliveredDiff !== 0) return deliveredDiff;
    const lastDispatchDiff = (mA?.lastDispatchedAtMs || 0) - (mB?.lastDispatchedAtMs || 0);
    if (lastDispatchDiff !== 0) return lastDispatchDiff;
    return a.name.localeCompare(b.name, 'pt-BR');
  });

  return sorted[0] || null;
}

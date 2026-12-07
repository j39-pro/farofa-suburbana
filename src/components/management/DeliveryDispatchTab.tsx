import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  ShoppingBag,
  Smartphone,
  Square,
  Zap,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import {
  CompletedOrder,
  Courier,
  CourierStatus,
  MenuItemRecord,
  StoreSettings,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  deductStockForOrderIfNeeded,
  updateCourierStatus,
  updateOrderWorkflow,
} from '../../services/firestoreService';
import { resolveNeighborhoodCorridor } from '../../utils/deliveryBatchRoute';
import {
  buildCourierShiftMetrics,
  pickNextAvailableCourier,
} from '../../utils/courierMetrics';
import { BatchRouteDispatchModal } from './BatchRouteDispatchModal';
import { QuickOrderNoticeBar } from './QuickOrderNoticeBar';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import { VerticalOverflowMenu } from './PortalReadingBar';
import { DeliveryThermalSealAndCheckBar } from './NordicEntityUpgradesWidgets';
import {
  PACKED_CHANGE_UPDATED_EVENT,
  buildPostDeliverySaveAppWhatsappLink,
  loadPackedChangeMap,
  resolveOrderOperationalKey,
  togglePackedChangeOrder,
} from '../../utils/counterOperationalPrefs';

function getReadyIdleMinutes(order: CompletedOrder, nowMs: number): number | null {
  if (order.workflowStatus !== 'pronto') return null;
  const rawUpdated = order.updatedAt as
    | { toMillis?: () => number }
    | number
    | undefined;
  let refMs: number | null = null;
  if (typeof rawUpdated === 'number' && Number.isFinite(rawUpdated)) {
    refMs = rawUpdated;
  } else if (
    rawUpdated &&
    typeof rawUpdated === 'object' &&
    typeof rawUpdated.toMillis === 'function'
  ) {
    refMs = rawUpdated.toMillis();
  } else if (typeof order.createdAtMs === 'number' && order.createdAtMs > 0) {
    refMs = order.createdAtMs;
  }
  if (!refMs || nowMs < refMs) return null;
  return Math.floor((nowMs - refMs) / 60000);
}

interface DeliveryDispatchTabProps {
  orders: CompletedOrder[];
  couriers: Courier[];
  menuItems?: MenuItemRecord[];
  storeSettings: StoreSettings;
  currentStaffEmail?: string | null;
  currentStaffName?: string | null;
  defaultStreetMode?: boolean;
  onSyncNeeded: () => void;
}

export const DeliveryDispatchTab: React.FC<DeliveryDispatchTabProps> = ({
  orders,
  couriers,
  menuItems = [],
  storeSettings,
  currentStaffEmail = null,
  currentStaffName = null,
  defaultStreetMode = false,
  onSyncNeeded,
}) => {
  const todayKey = getTodayDateKey();
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);
  const [dispatchSubView, setDispatchSubView] = useState<string>('dispatch-queue');
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});
  const [streetMode, setStreetMode] = useState<boolean>(defaultStreetMode);
  const [selectedStreetCourierId, setSelectedStreetCourierId] = useState<string>('');
  const [packedChangeMap, setPackedChangeMap] = useState<Record<string, boolean>>(() =>
    loadPackedChangeMap()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [arrivingOrderId, setArrivingOrderId] = useState<string | null>(null);
  const [arrivedNotifiedIds, setArrivedNotifiedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const syncPacked = () => setPackedChangeMap(loadPackedChangeMap());
    window.addEventListener(PACKED_CHANGE_UPDATED_EVENT, syncPacked);
    window.addEventListener('storage', syncPacked);
    return () => {
      window.removeEventListener(PACKED_CHANGE_UPDATED_EVENT, syncPacked);
      window.removeEventListener('storage', syncPacked);
    };
  }, []);

  useEffect(() => {
    if (defaultStreetMode) {
      setStreetMode(true);
    }
  }, [defaultStreetMode]);

  const deliveryOrders = useMemo(() => {
    const priority: Record<string, number> = {
      pronto: 0,
      saiu_entrega: 1,
      em_preparo: 2,
      recebido: 3,
    };
    return orders
      .filter(
        (o) =>
          o.serviceType === 'entregar' &&
          (o.workflowStatus === 'pronto' ||
            o.workflowStatus === 'saiu_entrega' ||
            o.workflowStatus === 'recebido' ||
            o.workflowStatus === 'em_preparo')
      )
      .sort((a, b) => {
        const pDiff =
          (priority[a.workflowStatus || 'recebido'] ?? 9) -
          (priority[b.workflowStatus || 'recebido'] ?? 9);
        if (pDiff !== 0) return pDiff;
        const cA = resolveNeighborhoodCorridor(a.address.neighborhood).corridorId;
        const cB = resolveNeighborhoodCorridor(b.address.neighborhood).corridorId;
        if (cA !== cB) return cA - cB;
        return (a.createdAtMs || 0) - (b.createdAtMs || 0);
      });
  }, [orders]);

  const readyDeliveryOrders = useMemo(
    () => deliveryOrders.filter((o) => o.workflowStatus === 'pronto' && Boolean(o.id)),
    [deliveryOrders]
  );

  const counterPickupOrders = useMemo(() => {
    const priority: Record<string, number> = {
      pronto: 0,
      em_preparo: 1,
      recebido: 2,
    };
    return orders
      .filter(
        (o) =>
          o.serviceType === 'retirar' &&
          (o.workflowStatus === 'pronto' ||
            o.workflowStatus === 'em_preparo' ||
            o.workflowStatus === 'recebido')
      )
      .sort((a, b) => {
        const pDiff =
          (priority[a.workflowStatus || 'recebido'] ?? 9) -
          (priority[b.workflowStatus || 'recebido'] ?? 9);
        if (pDiff !== 0) return pDiff;
        return (a.createdAtMs || 0) - (b.createdAtMs || 0);
      });
  }, [orders]);

  const delayedReadyCount = useMemo(() => {
    const allReady = [
      ...deliveryOrders.filter((o) => o.workflowStatus === 'pronto'),
      ...counterPickupOrders.filter((o) => o.workflowStatus === 'pronto'),
    ];
    return allReady.filter((o) => {
      const mins = getReadyIdleMinutes(o, nowMs);
      return mins !== null && mins >= 8;
    }).length;
  }, [deliveryOrders, counterPickupOrders, nowMs]);

  const selectedBatchOrders = useMemo(() => {
    const idSet = new Set(selectedOrderIds);
    return deliveryOrders.filter((o) => o.id && idSet.has(o.id));
  }, [deliveryOrders, selectedOrderIds]);

  const activeCouriers = useMemo(
    () => couriers.filter((c) => c.active),
    [couriers]
  );

  const matchedSelfCourier = useMemo(() => {
    const emailNorm = (currentStaffEmail || '').trim().toLowerCase();
    const nameNorm = (currentStaffName || '').trim().toLowerCase();
    return (
      activeCouriers.find((c) => {
        if (emailNorm) {
          const allEmails = [c.email, ...(c.additionalEmails || [])]
            .map((e) => (e || '').trim().toLowerCase())
            .filter(Boolean);
          if (allEmails.includes(emailNorm)) return true;
        }
        if (nameNorm) {
          const cNorm = c.name.trim().toLowerCase();
          if (cNorm === nameNorm || cNorm.includes(nameNorm) || nameNorm.includes(cNorm)) {
            return true;
          }
        }
        return false;
      }) || null
    );
  }, [activeCouriers, currentStaffEmail, currentStaffName]);

  const effectiveStreetCourier = useMemo(() => {
    if (selectedStreetCourierId === '__all__') return null;
    if (selectedStreetCourierId) {
      return activeCouriers.find((c) => c.id === selectedStreetCourierId) || null;
    }
    return matchedSelfCourier;
  }, [selectedStreetCourierId, activeCouriers, matchedSelfCourier]);

  const streetOrders = useMemo(() => {
    const activeRouteOrders = deliveryOrders.filter(
      (o) => o.workflowStatus === 'saiu_entrega' || o.workflowStatus === 'pronto'
    );
    if (!effectiveStreetCourier) return activeRouteOrders;
    const assigned = activeRouteOrders.filter(
      (o) =>
        o.courierId === effectiveStreetCourier.id ||
        (o.courierName &&
          o.courierName.trim().toLowerCase() ===
            effectiveStreetCourier.name.trim().toLowerCase())
    );
    return assigned;
  }, [deliveryOrders, effectiveStreetCourier]);

  const availableCouriers = useMemo(
    () => activeCouriers.filter((c) => c.status === 'disponivel'),
    [activeCouriers]
  );

  const inRouteCouriersCount = useMemo(
    () => activeCouriers.filter((c) => c.status === 'em_rota').length,
    [activeCouriers]
  );

  const offDutyCouriersCount = useMemo(
    () => activeCouriers.filter((c) => c.status === 'folga').length,
    [activeCouriers]
  );

  const courierMetricsMap = useMemo(
    () => buildCourierShiftMetrics(orders, couriers, todayKey),
    [orders, couriers, todayKey]
  );

  const nextRecommendedCourier = useMemo(
    () => pickNextAvailableCourier(couriers, courierMetricsMap),
    [couriers, courierMetricsMap]
  );

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleSelectAllReady = () => {
    const ids = readyDeliveryOrders
      .map((o) => o.id)
      .filter((id): id is string => Boolean(id));
    setSelectedOrderIds(ids);
  };

  const handleAssignCourier = async (order: CompletedOrder, courier: Courier) => {
    if (!order.id) return;
    const nowMs = Date.now();
    const res = await updateOrderWorkflow(order.id, {
      courierId: courier.id,
      courierName: courier.name,
      status: 'saiu_entrega',
      outForDeliveryAtMs: nowMs,
      confirmedByTeam: true,
    });
    if (menuItems.length > 0) {
      await deductStockForOrderIfNeeded(order, menuItems);
    }
    await updateCourierStatus(courier.id, 'em_rota');
    setBatchFeedback(
      `Pedido ${order.orderNumber} alocado para ${courier.name} (saiu para entrega).`
    );
    if (!res.synced) onSyncNeeded();
  };

  const handleAutoAssignOrder = async (order: CompletedOrder) => {
    const best = pickNextAvailableCourier(couriers, courierMetricsMap);
    if (!best) {
      setBatchFeedback(
        'Nenhum motociclista ativo e disponível no turno para alocação automática.'
      );
      return;
    }
    await handleAssignCourier(order, best);
  };

  const handleCompleteDelivery = async (order: CompletedOrder) => {
    if (!order.id) return;
    const deliveredAtMs = Date.now();
    const deliveryDurationMinutes =
      typeof order.outForDeliveryAtMs === 'number' &&
      order.outForDeliveryAtMs > 0 &&
      deliveredAtMs >= order.outForDeliveryAtMs
        ? Math.max(
            1,
            Math.min(600, Math.round((deliveredAtMs - order.outForDeliveryAtMs) / 60000))
          )
        : undefined;

    const res = await updateOrderWorkflow(order.id, {
      status: 'entregue',
      deliveredAtMs,
      ...(typeof deliveryDurationMinutes === 'number'
        ? { deliveryDurationMinutes }
        : {}),
    });
    if (order.courierId) {
      await updateCourierStatus(order.courierId, 'disponivel');
    }
    if (!res.synced) onSyncNeeded();
  };

  const handleToggleCourierStatus = async (courier: Courier, next: CourierStatus) => {
    await updateCourierStatus(courier.id, next);
  };

  const buildWhatsappOnWayLink = (order: CompletedOrder) => {
    const clean = (order.customerPhone || '').replace(/\D/g, '');
    const target =
      clean.length >= 10
        ? clean.startsWith('55')
          ? clean
          : `55${clean}`
        : storeSettings.whatsappDigits;
    const msg = `Olá ${order.customerName}! Seu pedido ${order.orderNumber} da ${storeSettings.storeName} acabou de sair para entrega${
      order.courierName ? ` com o motociclista ${order.courierName}` : ''
    }! Bom apetite!`;
    return `https://wa.me/${target}?text=${encodeURIComponent(msg)}`;
  };

  const buildWhatsappArrivedLink = (order: CompletedOrder) => {
    const clean = (order.customerPhone || '').replace(/\D/g, '');
    const target =
      clean.length >= 10
        ? clean.startsWith('55')
          ? clean
          : `55${clean}`
        : storeSettings.whatsappDigits;
    const addr = [order.address?.street, order.address?.number]
      .filter(Boolean)
      .join(', ');
    const msg = `Olá ${order.customerName}! O entregador${
      order.courierName ? ` (${order.courierName})` : ''
    } da ${storeSettings.storeName} acabou de chegar no endereço${
      addr ? ` (${addr})` : ''
    } com o pedido ${order.orderNumber}. Pode atender no portão/frente?`;
    return `https://wa.me/${target}?text=${encodeURIComponent(msg)}`;
  };

  const handleNotifyArrivedAtAddress = async (order: CompletedOrder) => {
    if (!order.id) return;
    setArrivingOrderId(order.id);
    try {
      const res = await updateOrderWorkflow(order.id, {
        latestTeamNotice:
          'O entregador chegou no endereço! Pode atender no portão?',
        latestTeamNoticeAtMs: Date.now(),
      });
      setArrivedNotifiedIds((prev) => ({ ...prev, [order.id!]: true }));
      setBatchFeedback(
        `Cliente ${order.customerName} (${order.orderNumber}) avisado no app que o entregador chegou no endereço!`
      );
      if (!res.synced) onSyncNeeded();
    } finally {
      setArrivingOrderId(null);
    }
  };

  const handleCompleteCounterPickup = async (order: CompletedOrder) => {
    if (!order.id) return;
    const res = await updateOrderWorkflow(order.id, {
      status: 'entregue',
      deliveredAtMs: Date.now(),
      confirmedByTeam: true,
    });
    if (menuItems.length > 0) {
      await deductStockForOrderIfNeeded(order, menuItems);
    }
    setBatchFeedback(`Pedido ${order.orderNumber} (${order.customerName}) marcado como retirado no balcão!`);
    if (!res.synced) onSyncNeeded();
  };

  const handleCourierReturnedToCounter = async (courier: Courier) => {
    await updateCourierStatus(courier.id, 'disponivel');
    setBatchFeedback(`${courier.name} voltou ao balcão e está DISPONÍVEL para a próxima rota!`);
  };

  const showCouriers = dispatchSubView === 'dispatch-couriers' || dispatchSubView === 'todos';
  const showBatch = dispatchSubView === 'dispatch-batch' || dispatchSubView === 'todos';
  const showQueue = dispatchSubView === 'dispatch-queue' || dispatchSubView === 'todos';
  const showPickup = dispatchSubView === 'dispatch-pickup' || dispatchSubView === 'todos';

  return (
    <div className="space-y-4">
      {/* Slim Dispatch Status Bar + Vertical Three-Dots (⋮) Mode & Tools Menu */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D1C15] truncate">
            <MotorcycleIcon className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span className="truncate">
              {streetMode ? 'Modo Rua · Alto Contraste' : 'Despacho de Entregas'}
            </span>
          </span>

          {delayedReadyCount > 0 && (
            <span
              role="alert"
              className="min-h-[32px] px-2.5 py-0.5 rounded-[3px] bg-[#FFF9E8] border border-[#F0B41E] text-[#2D1C15] text-[11px] font-extrabold inline-flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#9A6700] shrink-0" />
              <span>
                {delayedReadyCount}{' '}
                {delayedReadyCount === 1
                  ? 'pronto há +8 min'
                  : 'prontos há +8 min'}
              </span>
            </span>
          )}
        </div>

        <VerticalOverflowMenu
          title="Entregas · Modo & Opções"
          triggerAriaLabel="Opções de exibição e acessibilidade de entregas"
        >
          {(closeMenu) => (
            <div className="space-y-1.5">
              <button
                type="button"
                aria-pressed={streetMode}
                onClick={() => {
                  setStreetMode((prev) => !prev);
                  closeMenu();
                }}
                className={`w-full min-h-[44px] px-3 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                  streetMode
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <MotorcycleIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {streetMode ? 'Voltar ao Painel Completo' : 'Modo Rua (Alto Contraste)'}
                  </span>
                </span>
                <span className="text-[10px] font-bold uppercase shrink-0">
                  {streetMode ? 'On' : 'Off'}
                </span>
              </button>

              {!streetMode && counterPickupOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDispatchSubView('dispatch-pickup');
                    closeMenu();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md bg-[#EEF3EB] hover:bg-[#E1EAD9] text-[#3E482A] text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span className="truncate">Retirada no Balcão</span>
                  </span>
                  <span className="font-price text-[11px] font-bold shrink-0">
                    {counterPickupOrders.length}
                  </span>
                </button>
              )}
            </div>
          )}
        </VerticalOverflowMenu>
      </div>

      {/* MODO RUA: Streamlined High-Contrast Mobile View for Motorcycle Couriers */}
      {streetMode ? (
        <div className="space-y-3">
          <div className="bg-[#2D1C15] text-[#FAF6EA] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#F0B41E]">
                  Modo Rua · Leitura Rápida sob o Sol
                </p>
                <h3 className="font-brand-impact text-xl uppercase tracking-wide">
                  {effectiveStreetCourier
                    ? `Rotas de ${effectiveStreetCourier.name}`
                    : 'Todas as Rotas Ativas'}
                </h3>
              </div>

              <select
                value={
                  selectedStreetCourierId ||
                  matchedSelfCourier?.id ||
                  '__all__'
                }
                onChange={(e) => setSelectedStreetCourierId(e.target.value)}
                aria-label="Filtrar entregas por motociclista"
                className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] text-[#2D1C15] text-xs font-bold"
              >
                <option value="__all__">Ver todos os motociclistas</option>
                {activeCouriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status === 'disponivel' ? 'Livre' : c.status === 'em_rota' ? 'Em rota' : 'Folga'})
                  </option>
                ))}
              </select>
            </div>

            {effectiveStreetCourier && (
              <button
                type="button"
                onClick={() => void handleCourierReturnedToCounter(effectiveStreetCourier)}
                className={`w-full min-h-[52px] px-4 rounded-[3px] text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
                  effectiveStreetCourier.status === 'disponivel'
                    ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#F0B41E]/50'
                    : 'bg-[#F0B41E] text-[#2D1C15] hover:brightness-105'
                }`}
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {effectiveStreetCourier.status === 'disponivel'
                    ? 'Você já está DISPONÍVEL no balcão ✓'
                    : 'Voltei ao Balcão (Ficar Disponível)'}
                </span>
              </button>
            )}
          </div>

          {batchFeedback && (
            <div className="bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] rounded-xl px-3.5 py-2.5 text-xs font-bold flex items-center justify-between gap-2">
              <span>{batchFeedback}</span>
              <button
                type="button"
                onClick={() => setBatchFeedback(null)}
                className="text-xs underline shrink-0"
              >
                Fechar
              </button>
            </div>
          )}

          {streetOrders.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-xl p-8 text-center space-y-2">
              <MotorcycleIcon className="w-8 h-8 text-[#3E482A] mx-auto" />
              <p className="text-base font-bold text-[#2D1C15]">
                Nenhuma entrega alocada agora
              </p>
              <p className="text-xs text-[#6B4D3E]">
                Assim que o balcão despachar uma rota para você, o endereço, pagamento e botão GPS aparecerão aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {streetOrders.map((order) => {
                const fullAddress = `${order.address.street}${
                  order.address.number ? `, ${order.address.number}` : ''
                }${
                  order.address.neighborhood ? ` - ${order.address.neighborhood}` : ''
                }, Rio de Janeiro - RJ`;
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  fullAddress
                )}`;
                const isPaidPix = Boolean(
                  order.paymentMethod === 'pix' && (order.pixPaid || order.paymentConfirmed)
                );
                const isCashWithChange = Boolean(
                  order.paymentMethod === 'dinheiro' && order.needsChange && order.changeFor
                );

                return (
                  <div
                    key={order.id || order.orderNumber}
                    className="bg-[#FFFFFF] border-2 border-[#2D1C15]/25 rounded-xl p-4 space-y-3 shadow-[0_6px_18px_rgba(45,28,21,0.08)]"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#2D1C15]/12 pb-2.5">
                      <div>
                        <p className="font-price text-xl font-black text-[#2D1C15] leading-none">
                          {order.orderNumber}
                        </p>
                        <p className="text-base font-extrabold text-[#2D1C15] mt-1">
                          {order.customerName}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider shrink-0">
                        {order.workflowStatus === 'saiu_entrega' ? 'Em Rota' : 'Pronto p/ Sair'}
                      </span>
                    </div>

                    {/* High-Contrast Street Address */}
                    <div className="bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-lg p-3 space-y-1">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A]">
                        {order.address.neighborhood || 'Bairro não informado'}
                      </p>
                      <p className="text-lg font-black text-[#2D1C15] leading-snug">
                        {order.address.street}
                        {order.address.number ? `, nº ${order.address.number}` : ''}
                      </p>
                      {order.address.complement && (
                        <p className="text-sm font-bold text-[#4F362B]">
                          Complemento: {order.address.complement}
                        </p>
                      )}
                      {order.address.deliveryNotes && (
                        <p className="text-sm font-bold text-[#9A6700]">
                          Ref/Obs: {order.address.deliveryNotes}
                        </p>
                      )}
                    </div>

                    {/* Unmistakable Payment / Change Callout */}
                    <div
                      className={`rounded-lg px-3.5 py-2.5 border-2 ${
                        isPaidPix
                          ? 'bg-[#EEF3EB] border-[#3E482A] text-[#2D1C15]'
                          : 'bg-[#FFF9E8] border-[#F0B41E] text-[#2D1C15]'
                      }`}
                    >
                      {isPaidPix ? (
                        <p className="text-sm font-black uppercase tracking-wide text-[#3E482A]">
                          PAGO VIA PIX ✓ — NÃO COBRAR ({formatBRL(order.total)})
                        </p>
                      ) : (
                        <div className="space-y-0.5">
                          <p className="text-base font-black uppercase tracking-wide text-[#2D1C15]">
                            COBRAR {formatBRL(order.total)} · {order.paymentMethod.toUpperCase()}
                          </p>
                          {isCashWithChange && (() => {
                            const opKey = resolveOrderOperationalKey(order);
                            const isPacked = Boolean(opKey && packedChangeMap[opKey]);
                            return (
                              <div className="space-y-1.5">
                                <p className="text-sm font-extrabold text-[#9A6700]">
                                  LEVAR TROCO PARA R$ {order.changeFor}
                                  {typeof order.changeAmount === 'number' && order.changeAmount > 0
                                    ? ` (Troco: ${formatBRL(order.changeAmount)})`
                                    : ''}
                                </p>
                                {opKey && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPackedChangeMap(togglePackedChangeOrder(opKey))
                                    }
                                    aria-pressed={isPacked}
                                    className={`min-h-[40px] px-3 rounded-[3px] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border transition-colors ${
                                      isPacked
                                        ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#3E482A]'
                                        : 'bg-[#FFFFFF] border-[#2D1C15]/20 text-[#2D1C15]'
                                    }`}
                                  >
                                    {isPacked ? (
                                      <CheckSquare className="w-4 h-4 shrink-0 text-[#3E482A]" />
                                    ) : (
                                      <Square className="w-4 h-4 shrink-0 text-[#6B4D3E]" />
                                    )}
                                    <span>
                                      {isPacked
                                        ? 'Troco separado na sacola ✓'
                                        : 'Marcar troco separado na sacola'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                      <p className="text-xs font-semibold text-[#6B4D3E] mt-1">
                        Talher: <strong className="text-[#2D1C15] uppercase">{order.cutlery === 'sim' ? 'SIM (CONFERIR)' : 'NÃO'}</strong>
                      </p>
                    </div>

                    {/* Big 52px Street Actions */}
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[52px] px-3 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/20 text-[#2D1C15] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <Navigation className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span>Rota Maps</span>
                      </a>
                      <a
                        href={buildWhatsappOnWayLink(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[52px] px-3 rounded-[3px] bg-[#25D366] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                    </div>

                    {/* 1-Tap Arrival Notice at Customer Door (App + WhatsApp) */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!order.id || arrivingOrderId === order.id}
                        onClick={() => void handleNotifyArrivedAtAddress(order)}
                        className={`min-h-[50px] px-3 rounded-[3px] border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
                          (order.id && arrivedNotifiedIds[order.id]) ||
                          order.latestTeamNotice?.includes('chegou no endereço')
                            ? 'bg-[#EEF3EB] border-[#3E482A] text-[#3E482A]'
                            : 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                        }`}
                      >
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>
                          {arrivingOrderId === order.id
                            ? 'Avisando...'
                            : (order.id && arrivedNotifiedIds[order.id]) ||
                                order.latestTeamNotice?.includes('chegou no endereço')
                              ? 'Cheguei (App ✓)'
                              : 'Cheguei (App)'}
                        </span>
                      </button>
                      <a
                        href={buildWhatsappArrivedLink(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[50px] px-3 rounded-[3px] bg-[#1E8E4A] hover:brightness-105 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>Cheguei (Zap)</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCompleteDelivery(order)}
                      className="btn-quiet-primary w-full min-h-[54px] text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>Marcar Entregue ✓</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          <SubsectionJumpBar
            title="Entregas & Retiradas"
            activeId={dispatchSubView}
            onSelect={setDispatchSubView}
            allowCollapseActive
            items={[
              {
                id: 'dispatch-queue',
                label: 'Entregas Moto',
                count: deliveryOrders.length,
              },
              {
                id: 'dispatch-pickup',
                label: 'Retirada Balcão',
                count: counterPickupOrders.length,
                tone: counterPickupOrders.some((o) => o.workflowStatus === 'pronto')
                  ? 'alert'
                  : 'default',
              },
              {
                id: 'dispatch-couriers',
                label: 'Motoboys',
                count: activeCouriers.length,
              },
              {
                id: 'dispatch-batch',
                label: 'Rota em Lote',
                count: readyDeliveryOrders.length,
                tone: readyDeliveryOrders.length > 0 ? 'alert' : 'default',
              },
              {
                id: 'todos',
                label: 'Ver Tudo',
              },
            ]}
          />

          <DeliveryThermalSealAndCheckBar storeName={storeSettings.storeName} />

          {/* Dedicated Retirada no Balcão Board (Never mixed with motorcycle routes) */}
          {showPickup && (
            <div id="dispatch-pickup" className="scroll-mt-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#3E482A]" />
                  <span>
                    Retirada no Balcão (<span className="font-price">{counterPickupOrders.length}</span>)
                  </span>
                </h3>
                <span className="text-[11px] font-semibold text-[#6B4D3E]">
                  Pedidos presenciais separados da fila de motociclistas
                </span>
              </div>

              {counterPickupOrders.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-6 text-center text-[#6B4D3E] text-xs">
                  Nenhum pedido aguardando retirada no balcão no momento.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {counterPickupOrders.map((order) => {
                    const readyIdleMin = getReadyIdleMinutes(order, nowMs);
                    const isReadyDelayed = readyIdleMin !== null && readyIdleMin >= 8;
                    const isPaidPix = Boolean(
                      order.paymentMethod === 'pix' && (order.pixPaid || order.paymentConfirmed)
                    );
                    return (
                      <div
                        key={order.id || order.orderNumber}
                        className={`rounded-xl p-3.5 space-y-2.5 border transition-colors ${
                          isReadyDelayed
                            ? 'bg-[#FFFDF7] border-[#D99B16]'
                            : 'bg-[#FFFFFF] border-[#2D1C15]/12'
                        }`}
                      >
                        {isReadyDelayed && (
                          <div
                            role="alert"
                            className="bg-[#FFF9E8] border-l-4 border-[#F0B41E] px-2.5 py-1.5 rounded-r text-xs font-extrabold text-[#9A6700]"
                          >
                            Pronto no balcão há {readyIdleMin} min — chamar cliente para retirada
                          </div>
                        )}
                        <div className="flex items-start justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
                          <div>
                            <p className="font-price font-bold text-base text-[#2D1C15]">
                              {order.orderNumber} · {order.customerName}
                            </p>
                            {order.customerPhone && (
                              <p className="text-xs font-price text-[#6B4D3E]">
                                {order.customerPhone}
                              </p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider border ${
                              order.workflowStatus === 'pronto'
                                ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                                : 'bg-[#F8F2EA] border-[#2D1C15]/12 text-[#2D1C15]'
                            }`}
                          >
                            {order.statusLabel}
                          </span>
                        </div>

                        <div className="text-xs text-[#2D1C15] space-y-1">
                          <p className="font-price font-bold">
                            Total: {formatBRL(order.total)} ({order.paymentMethod.toUpperCase()})
                            {isPaidPix ? ' — PIX confirmado ✓' : ''}
                            {order.needsChange ? ` — Troco p/ R$ ${order.changeFor}` : ''}
                          </p>
                          <p className="text-[#6B4D3E]">
                            Talher: <strong className="text-[#2D1C15] uppercase">{order.cutlery === 'sim' ? 'Sim' : 'Não'}</strong> ·{' '}
                            {order.dishes.length} prato(s)
                            {order.portions.length > 0 ? ` · ${order.portions.length} porção(ões)` : ''}
                            {(order.beverages?.length || 0) > 0
                              ? ` · ${order.beverages?.length || 0} bebida(s)`
                              : ''}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <a
                            href={`https://wa.me/${
                              (order.customerPhone || '').replace(/\D/g, '').length >= 10
                                ? (order.customerPhone || '').replace(/\D/g, '').startsWith('55')
                                  ? (order.customerPhone || '').replace(/\D/g, '')
                                  : `55${(order.customerPhone || '').replace(/\D/g, '')}`
                                : storeSettings.whatsappDigits
                            }?text=${encodeURIComponent(
                              `Olá ${order.customerName}! Seu pedido ${order.orderNumber} da ${storeSettings.storeName} está PRONTO para retirada no balcão!`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] px-2.5 rounded-[3px] bg-[#25D366] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Avisar Pronto</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleCompleteCounterPickup(order)}
                            className="btn-quiet-primary min-h-[44px] px-2.5 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Retirado ✓</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

      {/* Motoboys Overview + Tempo Médio + Histórico de Corridas */}
      {showCouriers && (
        <div id="dispatch-couriers" className="scroll-mt-4 space-y-3">
          {activeCouriers.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 text-xs text-[#6B4D3E]">
              Nenhum motociclista ativo no momento. Cadastre ou ative motociclistas na aba{' '}
              <strong className="text-[#2D1C15]">Equipe</strong> para despachar rotas diretamente.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeCouriers.map((courier) => {
                const metrics = courierMetricsMap.get(courier.id);
                const deliveredCount = metrics?.deliveredCount || 0;
                const inRoute = metrics?.inRouteCount || 0;
                const totalFees = metrics?.totalFees || 0;
                const avgMin = metrics?.avgDeliveryMinutes ?? null;
                const runs = metrics?.runs || [];
                const isHistoryOpen = Boolean(expandedHistoryIds[courier.id]);

                return (
                  <div
                    key={courier.id}
                    className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#EEF3EB] border border-[#3E482A]/20 text-[#3E482A] flex items-center justify-center shrink-0">
                          <MotorcycleIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-[#2D1C15] truncate">
                            {courier.name}
                          </h3>
                          <p className="text-[11px] text-[#6B4D3E] truncate">
                            {courier.plate ? `Placa ${courier.plate}` : 'Motociclista'} ·{' '}
                            <span className="font-price font-semibold text-[#2D1C15]">
                              {inRoute}
                            </span>{' '}
                            em rota
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                          courier.status === 'disponivel'
                            ? 'bg-[#EEF3EB] text-[#3E482A] border-[#3E482A]/25'
                            : courier.status === 'em_rota'
                              ? 'bg-[#FBF0CE] text-[#2D1C15] border-[#2D1C15]/20'
                              : 'bg-[#F8F2EA] text-[#6B4D3E] border-[#2D1C15]/10'
                        }`}
                      >
                        {courier.status === 'disponivel'
                          ? 'Disponível'
                          : courier.status === 'em_rota'
                            ? 'Em Rota'
                            : 'Folga'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-xs text-[#6B4D3E] bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-md px-2.5 py-2">
                      <div>
                        <span className="text-[10px] uppercase font-bold block">Entregas</span>
                        <strong className="font-price text-[#2D1C15]">{deliveredCount}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold block">Tempo Médio</span>
                        <strong className="font-price text-[#2D1C15]">
                          {avgMin !== null ? `${avgMin} min` : '--'}
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold block">Taxas</span>
                        <strong className="font-price text-[#3E482A]">
                          {formatBRL(totalFees)}
                        </strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {(['disponivel', 'em_rota', 'folga'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleToggleCourierStatus(courier, st)}
                          className={`min-h-[40px] py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            courier.status === st
                              ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                              : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/10 hover:bg-[#EFE7DC]'
                          }`}
                        >
                          {st === 'disponivel'
                            ? 'Livre'
                            : st === 'em_rota'
                              ? 'Em Rota'
                              : 'Folga'}
                        </button>
                      ))}
                    </div>

                    {runs.length > 0 && (
                      <div className="pt-1 border-t border-[#2D1C15]/10">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryIds((prev) => ({
                              ...prev,
                              [courier.id]: !prev[courier.id],
                            }))
                          }
                          aria-expanded={isHistoryOpen}
                          className="w-full min-h-[38px] px-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#3E482A] hover:bg-[#FAF6EA] rounded"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>Histórico de Corridas Hoje ({runs.length})</span>
                          </span>
                          {isHistoryOpen ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>

                        {isHistoryOpen && (
                          <div className="mt-1.5 space-y-1 max-h-40 overflow-y-auto pr-1">
                            {runs.map((run) => {
                              const matchedOrder = orders.find(
                                (o) =>
                                  (o.id && o.id === run.orderId) ||
                                  o.orderNumber === run.orderNumber
                              );
                              return (
                                <div
                                  key={run.orderId}
                                  className="flex items-center justify-between gap-2 text-[11px] bg-[#FAF6EA] border border-[#2D1C15]/10 rounded px-2.5 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <span className="font-price font-bold text-[#2D1C15]">
                                      {run.orderNumber}
                                    </span>{' '}
                                    <span className="text-[#6B4D3E] truncate">
                                      · {run.neighborhood}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 font-price font-bold">
                                    <span className="text-[#2D1C15]">
                                      {run.workflowStatus === 'saiu_entrega'
                                        ? 'Em rota'
                                        : run.durationMinutes !== null
                                          ? `${run.durationMinutes} min`
                                          : 'Entregue'}
                                    </span>
                                    <span className="text-[#3E482A]">{formatBRL(run.fee)}</span>
                                    {run.workflowStatus === 'entregue' && matchedOrder && (
                                      <a
                                        href={buildPostDeliverySaveAppWhatsappLink(
                                          matchedOrder,
                                          storeSettings
                                        )}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="Enviar mensagem pós-entrega convidando a salvar o app"
                                        className="min-h-[32px] px-2 rounded-[3px] bg-[#EEF3EB] hover:bg-[#DFEBD8] border border-[#3E482A]/30 text-[#2D1C15] font-brand-sans text-[10px] font-bold uppercase inline-flex items-center gap-1"
                                      >
                                        <Smartphone className="w-3 h-3 text-[#3E482A] shrink-0" />
                                        <span>Salvar App</span>
                                      </a>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Batch Route Toolbar */}
      {showBatch && (
        <div
          id="dispatch-batch"
          className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 scroll-mt-4"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#2D1C15] uppercase tracking-wider">
              Despacho Agrupado para Motociclista
            </p>
            <p className="text-[11px] text-[#6B4D3E]">
              Prontos para saída:{' '}
              <strong className="font-price text-[#3E482A]">
                {readyDeliveryOrders.length}
              </strong>
              {selectedBatchOrders.length > 0 && (
                <span>
                  {' '}
                  · Selecionados:{' '}
                  <strong className="font-price text-[#2D1C15]">
                    {selectedBatchOrders.length}
                  </strong>
                </span>
              )}
            </p>
          </div>

          <div
            className={`grid gap-2 w-full sm:w-auto ${
              selectedOrderIds.length > 0 && readyDeliveryOrders.length > 0
                ? 'grid-cols-1 sm:grid-cols-3'
                : readyDeliveryOrders.length > 0 || selectedOrderIds.length > 0
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
            }`}
          >
            {readyDeliveryOrders.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAllReady}
                className="w-full min-w-0 min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[11px] font-semibold uppercase tracking-wider text-[#2D1C15] flex items-center justify-center"
              >
                <span className="truncate">
                  Selecionar Prontos ({readyDeliveryOrders.length})
                </span>
              </button>
            )}
            {selectedOrderIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedOrderIds([])}
                className="w-full min-w-0 min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] text-[11px] font-semibold uppercase tracking-wider text-[#6B4D3E] flex items-center justify-center"
              >
                <span className="truncate">Limpar Seleção</span>
              </button>
            )}
            <button
              type="button"
              disabled={selectedBatchOrders.length === 0 && readyDeliveryOrders.length === 0}
              onClick={() => {
                if (selectedBatchOrders.length === 0 && readyDeliveryOrders.length > 0) {
                  handleSelectAllReady();
                }
                setShowBatchModal(true);
              }}
              className="btn-quiet-primary w-full min-w-0 min-h-[44px] px-3.5 py-1.5 text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Despachar Rota (
                {selectedBatchOrders.length > 0
                  ? selectedBatchOrders.length
                  : readyDeliveryOrders.length}
                )
              </span>
            </button>
          </div>
        </div>
      )}

      {batchFeedback && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] rounded-xl px-3.5 py-2 text-xs font-bold flex items-center justify-between gap-2">
          <span>{batchFeedback}</span>
          <button
            type="button"
            onClick={() => setBatchFeedback(null)}
            className="text-[11px] underline shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Delivery Queue (Open by default — Focus-First) */}
      {showQueue && (
        <div id="dispatch-queue" className="space-y-2.5 scroll-mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase">
              Pedidos para Entrega (<span className="font-price">{deliveryOrders.length}</span>)
            </h3>

            {/* Live Shift Availability Strip */}
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-2.5 py-1 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 font-bold text-[#3E482A]">
                Disponíveis no turno:{' '}
                <strong className="font-price">{availableCouriers.length}</strong>
              </span>
              {inRouteCouriersCount > 0 && (
                <span className="px-2.5 py-1 rounded-[3px] bg-[#FBF0CE] border border-[#2D1C15]/15 font-semibold text-[#2D1C15]">
                  Em rota: <strong className="font-price">{inRouteCouriersCount}</strong>
                </span>
              )}
              {offDutyCouriersCount > 0 && (
                <span className="px-2.5 py-1 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/12 font-semibold text-[#6B4D3E]">
                  Folga: <strong className="font-price">{offDutyCouriersCount}</strong>
                </span>
              )}
              {nextRecommendedCourier && (
                <span className="px-2.5 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 font-semibold text-[#2D1C15]">
                  Próximo da fila: <strong>{nextRecommendedCourier.name}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Active Shared Delivery Batches (1-Click Full Batch Route Dispatch) */}
          {(() => {
            const batchMap = new Map<
              string,
              {
                batchId: string;
                companyName: string;
                neighborhood: string;
                orderIds: string[];
                totalOrders: number;
                readyCount: number;
              }
            >();
            for (const o of deliveryOrders) {
              if (!o.sharedDeliveryBatchId) continue;
              const key = o.sharedDeliveryBatchId;
              const existing = batchMap.get(key);
              const isEligible = o.workflowStatus !== 'saiu_entrega' && Boolean(o.id);
              if (existing) {
                existing.totalOrders += 1;
                if (o.workflowStatus === 'pronto') existing.readyCount += 1;
                if (isEligible && o.id) existing.orderIds.push(o.id);
              } else {
                batchMap.set(key, {
                  batchId: key,
                  companyName:
                    o.sharedDeliveryCompanyName || 'Entrega Compartilhada',
                  neighborhood: o.address.neighborhood || '',
                  orderIds: isEligible && o.id ? [o.id] : [],
                  totalOrders: 1,
                  readyCount: o.workflowStatus === 'pronto' ? 1 : 0,
                });
              }
            }
            const activeSharedGroups = Array.from(batchMap.values());
            if (activeSharedGroups.length === 0) return null;
            return (
              <div className="rounded-xl bg-[#EEF3EB] border border-[#3E482A]/30 p-3 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                  Lotes Compartilhados Ativos (Despacho em Viagem Única)
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeSharedGroups.map((grp) => (
                    <div
                      key={grp.batchId}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF] border border-[#3E482A]/25 rounded-lg px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-mono text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[#2D1C15] text-[#FAF6EA] mr-1.5">
                          {grp.batchId}
                        </span>
                        <strong className="text-[#2D1C15]">
                          {grp.companyName}
                        </strong>
                        <span className="text-[#6B4D3E] ml-1.5">
                          · {grp.totalOrders} pedido
                          {grp.totalOrders === 1 ? '' : 's'} ({grp.readyCount} pronto
                          {grp.readyCount === 1 ? '' : 's'})
                        </span>
                      </div>
                      {grp.orderIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderIds(grp.orderIds);
                            setShowBatchModal(true);
                          }}
                          className="px-2.5 py-1 rounded-md bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold hover:bg-[#2F3720]"
                        >
                          Despachar Lote ({grp.orderIds.length})
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {deliveryOrders.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-8 text-center text-[#6B4D3E] text-sm">
              Nenhuma entrega pendente no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {deliveryOrders.map((order) => {
                const orderId = order.id || order.orderNumber;
                const isSelected = Boolean(order.id && selectedOrderIds.includes(order.id));
                const corridor = resolveNeighborhoodCorridor(order.address.neighborhood);
                const fullAddress = `${order.address.street}${
                  order.address.number ? `, ${order.address.number}` : ''
                }${
                  order.address.neighborhood ? ` - ${order.address.neighborhood}` : ''
                }, Rio de Janeiro - RJ`;
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  fullAddress
                )}`;
                const elapsedRouteMinutes =
                  order.workflowStatus === 'saiu_entrega' &&
                  typeof order.outForDeliveryAtMs === 'number' &&
                  order.outForDeliveryAtMs > 0
                    ? Math.max(1, Math.round((nowMs - order.outForDeliveryAtMs) / 60000))
                    : null;
                const readyIdleMin = getReadyIdleMinutes(order, nowMs);
                const isReadyDelayed = readyIdleMin !== null && readyIdleMin >= 8;

                return (
                  <div
                    key={orderId}
                    className={`rounded-xl p-3.5 space-y-2.5 border transition-colors ${
                      isReadyDelayed
                        ? 'bg-[#FFFDF7] border-[#D99B16]'
                        : isSelected
                          ? 'bg-[#F4F7EF] border-[#3E482A]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/10'
                    }`}
                  >
                    {isReadyDelayed && (
                      <div
                        role="alert"
                        className="bg-[#FFF9E8] border-l-4 border-[#F0B41E] px-2.5 py-1.5 rounded-r text-xs font-extrabold text-[#9A6700] flex items-center justify-between gap-2"
                      >
                        <span className="uppercase tracking-wide">
                          Pronto parado no balcão há {readyIdleMin} min
                        </span>
                        <span className="text-[10px] font-bold uppercase text-[#2D1C15]">
                          Prioridade de saída
                        </span>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {order.id && (
                            <button
                              type="button"
                              onClick={() => toggleOrderSelection(order.id!)}
                              aria-pressed={isSelected}
                              aria-label={`Selecionar pedido ${order.orderNumber} para rota agrupada`}
                              className={`min-h-[30px] inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border text-[10px] font-semibold uppercase transition-colors ${
                                isSelected
                                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                                  : 'bg-[#F8F2EA] border-[#2D1C15]/15 text-[#6B4D3E] hover:text-[#2D1C15]'
                              }`}
                            >
                              {isSelected ? (
                                <CheckSquare className="w-3.5 h-3.5" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                              <span>Rota</span>
                            </button>
                          )}
                          <span className="font-price font-bold text-base text-[#2D1C15]">
                            {order.orderNumber}
                          </span>
                          <span className="font-bold text-sm text-[#2D1C15]">
                            {order.customerName}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {order.isTestOrder && (
                            <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#F0B41E] border border-[#2D1C15]/30 text-[#2D1C15]">
                              [TESTE] · NÃO FATURA
                            </span>
                          )}
                          {order.sharedDeliveryBatchId && (
                            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#2D1C15] text-[#FAF6EA]">
                              LOTE {order.sharedDeliveryBatchId} ·{' '}
                              {order.sharedDeliveryCompanyName || 'Compartilhada'}
                              {order.sharedDeliverySector
                                ? ` · Setor: ${order.sharedDeliverySector}`
                                : ''}
                            </span>
                          )}
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#EEF3EB] border border-[#3E482A]/20 text-[#3E482A]">
                            {corridor.corridorLabel}
                          </span>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15] shrink-0">
                        {order.statusLabel}
                      </span>
                    </div>

                    <div className="text-xs text-[#2D1C15] space-y-1">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
                        <span>
                          <strong>{order.address.neighborhood || 'Bairro'}:</strong>{' '}
                          {order.address.street}
                          {order.address.number ? `, nº ${order.address.number}` : ''}
                          {order.address.complement ? ` (${order.address.complement})` : ''}
                        </span>
                      </p>
                      {order.address.deliveryNotes && (
                        <p className="text-[#6B4D3E] font-medium">
                          Ref/Obs: {order.address.deliveryNotes}
                        </p>
                      )}
                      <p className="font-price font-bold text-[#2D1C15]">
                        Cobrança: {formatBRL(order.total)} ({order.paymentMethod.toUpperCase()})
                        {order.needsChange ? ` — Levar troco p/ R$ ${order.changeFor}` : ''}
                        {order.pixPaid ? ' — PIX informado ✓' : ''}
                      </p>
                      {order.paymentMethod === 'dinheiro' && order.needsChange && (() => {
                        const opKey = resolveOrderOperationalKey(order);
                        const isPacked = Boolean(opKey && packedChangeMap[opKey]);
                        if (!opKey) return null;
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              setPackedChangeMap(togglePackedChangeOrder(opKey))
                            }
                            aria-pressed={isPacked}
                            className={`min-h-[38px] px-2.5 rounded-[3px] text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border transition-colors ${
                              isPacked
                                ? 'bg-[#EEF3EB] border-[#3E482A]/40 text-[#3E482A]'
                                : 'bg-[#FFFFFF] border-[#2D1C15]/20 text-[#2D1C15] hover:bg-[#FAF6EA]'
                            }`}
                          >
                            {isPacked ? (
                              <CheckSquare className="w-3.5 h-3.5 shrink-0 text-[#3E482A]" />
                            ) : (
                              <Square className="w-3.5 h-3.5 shrink-0 text-[#6B4D3E]" />
                            )}
                            <span>
                              {isPacked
                                ? 'Troco separado na sacola ✓'
                                : 'Separar troco na sacola'}
                            </span>
                          </button>
                        );
                      })()}
                    </div>

                    {/* Assign Available Rider (Filtered strictly to active && disponivel) */}
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="text-[11px] font-bold text-[#6B4D3E] uppercase tracking-wider">
                          Motociclistas Disponíveis no Turno:
                        </p>
                        {order.workflowStatus === 'saiu_entrega' && order.courierName && (
                          <span className="text-[11px] font-bold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 px-2 py-0.5 rounded-[2px]">
                            Em rota: {order.courierName}
                            {elapsedRouteMinutes !== null ? ` · ${elapsedRouteMinutes} min` : ''}
                          </span>
                        )}
                      </div>

                      {order.workflowStatus !== 'saiu_entrega' && nextRecommendedCourier && (
                        <button
                          type="button"
                          onClick={() => void handleAutoAssignOrder(order)}
                          className="btn-quiet-primary w-full min-h-[44px] px-3 py-2 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                        >
                          <Zap className="w-4 h-4 text-[#F0B41E] shrink-0" />
                          <span className="truncate">
                            Alocar Automático ({nextRecommendedCourier.name})
                          </span>
                        </button>
                      )}

                      {availableCouriers.length === 0 ? (
                        <p className="text-[11px] text-[#6B4D3E] bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-md px-2.5 py-2">
                          {order.workflowStatus === 'saiu_entrega'
                            ? 'Todos os demais motociclistas estão em rota ou de folga.'
                            : 'Nenhum motociclista disponível no turno (em rota ou de folga). Libere um motociclista na aba Motoboys.'}
                        </p>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {availableCouriers.map((c) => {
                            const cMetrics = courierMetricsMap.get(c.id);
                            const cDelivered = cMetrics?.deliveredCount || 0;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => void handleAssignCourier(order, c)}
                                className={`w-full min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                                  order.courierId === c.id
                                    ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                                    : 'bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#EFE7DC]'
                                }`}
                              >
                                <MotorcycleIcon className="w-4 h-4 shrink-0" />
                                <span className="truncate">
                                  {c.name} ({cDelivered})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Quick 1-Tap Team Notices (App + WhatsApp) */}
                    <QuickOrderNoticeBar
                      order={order}
                      storeSettings={storeSettings}
                      onNoticeSent={onSyncNeeded}
                    />

                    {/* Route + WhatsApp + Arrival + Complete (Symmetrical 44px Grid) */}
                    <div
                      className={`grid gap-1.5 pt-2 border-t border-[#2D1C15]/10 ${
                        order.workflowStatus === 'saiu_entrega'
                          ? 'grid-cols-2 sm:grid-cols-4'
                          : 'grid-cols-2'
                      }`}
                    >
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-2.5 py-1.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#EFE7DC] transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span className="truncate">Rota Maps</span>
                      </a>
                      <a
                        href={
                          order.workflowStatus === 'saiu_entrega'
                            ? buildWhatsappArrivedLink(order)
                            : buildWhatsappOnWayLink(order)
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-2.5 py-1.5 rounded-[3px] bg-[#25D366] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {order.workflowStatus === 'saiu_entrega'
                            ? 'Cheguei (Zap)'
                            : 'Avisar Cliente'}
                        </span>
                      </a>
                      {order.workflowStatus === 'saiu_entrega' && (
                        <button
                          type="button"
                          disabled={!order.id || arrivingOrderId === order.id}
                          onClick={() => void handleNotifyArrivedAtAddress(order)}
                          className={`w-full min-h-[44px] px-2.5 py-1.5 rounded-[3px] border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
                            (order.id && arrivedNotifiedIds[order.id]) ||
                            order.latestTeamNotice?.includes('chegou no endereço')
                              ? 'bg-[#EEF3EB] border-[#3E482A] text-[#3E482A]'
                              : 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E] hover:brightness-110'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {(order.id && arrivedNotifiedIds[order.id]) ||
                            order.latestTeamNotice?.includes('chegou no endereço')
                              ? 'Avisado ✓'
                              : 'Cheguei (App)'}
                          </span>
                        </button>
                      )}
                      {order.workflowStatus === 'saiu_entrega' && (
                        <button
                          type="button"
                          onClick={() => void handleCompleteDelivery(order)}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Entregue</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <BatchRouteDispatchModal
        isOpen={showBatchModal}
        orders={
          selectedBatchOrders.length > 0 ? selectedBatchOrders : readyDeliveryOrders
        }
        allShiftOrders={orders}
        couriers={couriers}
        menuItems={menuItems}
        storeSettings={storeSettings}
        onClose={() => setShowBatchModal(false)}
        onDispatched={(count, courierName) => {
          setSelectedOrderIds([]);
          setBatchFeedback(
            `Rota com ${count} ${count === 1 ? 'entrega' : 'entregas'} despachada para ${courierName}!`
          );
        }}
        onSyncNeeded={onSyncNeeded}
      />
        </>
      )}
    </div>
  );
};

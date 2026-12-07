import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  BellRing,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  FlaskConical,
  HandHelping,
  LogIn,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Navigation,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Smartphone,
  Square,
  Trash2,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AccompanimentOption,
  AssembledDish,
  CardSubType,
  CompletedOrder,
  Courier,
  DeliveryFeeOverride,
  DeliveryLocation,
  DeliveryZone,
  DishOption,
  MenuItemRecord,
  OrderSource,
  OrderWorkflowStatus,
  PaymentMethod,
  PortionItem,
  SelectedPortion,
  StoreSettings,
  SupplyItem,
} from '../../types/order';
import { SereneWhatsappQuickRepliesBar } from './NordicEntityUpgradesWidgets';
import {
  ACCOMPANIMENT_OPTIONS,
  GARNISH_OPTIONS,
  RICE_OPTIONS,
  STORE_INFO,
  formatBRL,
  getTodayDateKey,
} from '../../data/catalog';
import {
  computeEffectiveFee,
  DELIVERY_SERVICE_MODE_LABELS,
  matchDeliveryLocations,
  matchDeliveryZones,
  resolveCourierGuidance,
  resolveEffectiveServiceMode,
} from '../../data/deliveryCatalog';
import {
  applyDeliveryBenefitToPricing,
  normalizeBenefitPhoneDigits,
} from '../../utils/deliveryBenefits';
import {
  deductStockForOrderIfNeeded,
  deleteMultipleOrderDocs,
  deleteOrderDoc,
  restoreStockForCancelledOrderIfNeeded,
  submitOrderToCloud,
  updateOrderWorkflow,
} from '../../services/firestoreService';
import { BatchRouteDispatchModal } from './BatchRouteDispatchModal';
import { QuickOrderNoticeBar } from './QuickOrderNoticeBar';
import { ResetFirstSaleModal } from './ResetFirstSaleModal';
import { User } from 'firebase/auth';
import {
  PACKED_CHANGE_UPDATED_EVENT,
  buildPostDeliverySaveAppWhatsappLink,
  loadLastPrintedOrderKey,
  loadOrderChimeEnabled,
  loadPackedChangeMap,
  playGentleOrderChime,
  resolveOrderOperationalKey,
  saveLastPrintedOrderKey,
  saveOrderChimeEnabled,
  togglePackedChangeOrder,
} from '../../utils/counterOperationalPrefs';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface OrdersAndWhatsappTabProps {
  orders: CompletedOrder[];
  isLoading?: boolean;
  dishesCatalog: DishOption[];
  portionsCatalog: PortionItem[];
  menuItems?: MenuItemRecord[];
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  deliveryFeeOverrides?: DeliveryFeeOverride[];
  storeSettings: StoreSettings;
  couriers: Courier[];
  currentUser: User | null;
  isAdmin: boolean;
  onSyncNeeded: () => void;
  onRegisterMissingAddress?: (street: string, neighborhood: string) => void;
  onOpenPrinterGuide?: () => void;
  onConnectGoogle?: () => Promise<void> | void;
  onOrdersRemoved?: (orderIds: string[]) => void;
  supplyItems?: SupplyItem[];
}

function getOrderFieldData(d: unknown): {
  dishName: string;
  riceName: string;
  garnishName: string;
  accompanimentsText: string;
  notes: string;
  price: number;
} {
  const rec = d as Record<string, unknown>;
  if (rec.dish && typeof rec.dish === 'object') {
    const assembled = d as AssembledDish;
    return {
      dishName: assembled.dish.name,
      riceName: assembled.rice?.name || '',
      garnishName: assembled.garnish?.name || '',
      accompanimentsText: (assembled.accompaniments || []).map((a) => a.name).join(', '),
      notes: assembled.notes || '',
      price: assembled.dish.price || 0,
    };
  }
  const accs = Array.isArray(rec.accompaniments) ? (rec.accompaniments as string[]).join(', ') : '';
  return {
    dishName: String(rec.dishName || 'Prato'),
    riceName: String(rec.riceName || ''),
    garnishName: String(rec.garnishName || ''),
    accompanimentsText: accs,
    notes: String(rec.notes || ''),
    price: Number(rec.price || 0),
  };
}

function getPortionFieldData(p: unknown): {
  name: string;
  quantity: number;
  price: number;
} {
  const rec = p as Record<string, unknown>;
  if (rec.item && typeof rec.item === 'object') {
    const sp = p as SelectedPortion;
    return {
      name: sp.item.name,
      quantity: sp.quantity,
      price: sp.item.price,
    };
  }
  return {
    name: String(rec.name || 'Item'),
    quantity: Number(rec.quantity || 1),
    price: Number(rec.price || 0),
  };
}

const STATUS_BADGE: Record<OrderWorkflowStatus, { label: string; cls: string }> = {
  recebido: { label: 'Recebido', cls: 'bg-[#F8F2EA] border-[#2D1C15]/15 text-[#2D1C15]' },
  em_preparo: { label: 'Em Preparo', cls: 'bg-[#FBF0CE] border-[#2D1C15]/20 text-[#2D1C15]' },
  pronto: { label: 'Pronto', cls: 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]' },
  saiu_entrega: { label: 'Em Rota', cls: 'bg-orange-50 border-orange-300 text-orange-900' },
  entregue: { label: 'Entregue', cls: 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]' },
  cancelado: { label: 'Cancelado', cls: 'bg-red-50 border-red-300 text-red-800' },
};

export const OrdersAndWhatsappTab: React.FC<OrdersAndWhatsappTabProps> = ({
  orders,
  isLoading = false,
  dishesCatalog,
  portionsCatalog,
  menuItems = [],
  deliveryZones,
  deliveryLocations,
  deliveryFeeOverrides = [],
  storeSettings,
  couriers,
  currentUser,
  isAdmin,
  onSyncNeeded,
  onRegisterMissingAddress,
  onOpenPrinterGuide,
  onConnectGoogle,
  onOrdersRemoved,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const todayKey = getTodayDateKey();
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<'todos' | 'hoje'>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | OrderWorkflowStatus>('todos');
  const [sourceFilter, setSourceFilter] = useState<'todos' | OrderSource>('todos');
  const [comandaOrder, setComandaOrder] = useState<CompletedOrder | null>(null);
  const [batchPrintOrders, setBatchPrintOrders] = useState<CompletedOrder[] | null>(null);
  const [showTestPrintModal, setShowTestPrintModal] = useState(false);
  const [selectedOrderKeys, setSelectedOrderKeys] = useState<string[]>([]);
  const [showBatchDispatchModal, setShowBatchDispatchModal] = useState(false);
  const [batchRouteFeedback, setBatchRouteFeedback] = useState<string | null>(null);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [confirmDeleteSelected, setConfirmDeleteSelected] = useState(false);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [deleteNeedsGoogleAuth, setDeleteNeedsGoogleAuth] = useState(false);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [cancelFeedback, setCancelFeedback] = useState<string | null>(null);
  const [creatingTestOrder, setCreatingTestOrder] = useState(false);
  const [quickFilter, setQuickFilter] = useState<
    'none' | 'prontos' | 'pix_pendente' | 'agendados'
  >('none');
  const [visibleOrdersLimit, setVisibleOrdersLimit] = useState(24);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [showResetFirstSaleModal, setShowResetFirstSaleModal] = useState(false);
  const [openCardMenuKey, setOpenCardMenuKey] = useState<string | null>(null);
  const [openNoticeOrderKey, setOpenNoticeOrderKey] = useState<string | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const [chimeEnabled, setChimeEnabled] = useState<boolean>(() => loadOrderChimeEnabled());
  const [lastPrintedKey, setLastPrintedKey] = useState<string | null>(() =>
    loadLastPrintedOrderKey()
  );
  const [packedChangeMap, setPackedChangeMap] = useState<Record<string, boolean>>(() =>
    loadPackedChangeMap()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const seenOrderKeysRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    setVisibleOrdersLimit(24);
  }, [search, dateFilter, statusFilter, sourceFilter, quickFilter]);

  useEffect(() => {
    if (!toolsMenuOpen && !openCardMenuKey) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        toolsMenuOpen &&
        toolsMenuRef.current &&
        !toolsMenuRef.current.contains(target)
      ) {
        setToolsMenuOpen(false);
      }
      if (openCardMenuKey && !target.closest('[data-order-menu-root="true"]')) {
        setOpenCardMenuKey(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setToolsMenuOpen(false);
        setOpenCardMenuKey(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsMenuOpen, openCardMenuKey]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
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
    if (!comandaOrder) return;
    const key = resolveOrderOperationalKey(comandaOrder);
    if (!key) return;
    saveLastPrintedOrderKey(key);
    setLastPrintedKey(key);
  }, [comandaOrder]);

  useEffect(() => {
    const currentKeys = orders
      .map((o) => resolveOrderOperationalKey(o))
      .filter(Boolean);
    if (seenOrderKeysRef.current === null) {
      seenOrderKeysRef.current = new Set(currentKeys);
      return;
    }
    let hasNewOrder = false;
    for (const key of currentKeys) {
      if (!seenOrderKeysRef.current.has(key)) {
        seenOrderKeysRef.current.add(key);
        hasNewOrder = true;
      }
    }
    if (hasNewOrder && chimeEnabled) {
      playGentleOrderChime();
    }
  }, [orders, chimeEnabled]);

  const getReadyIdleMinutes = (order: CompletedOrder): number | null => {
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
  };

  // Quick WhatsApp/Counter Order Builder State
  const [qSource, setQSource] = useState<OrderSource>('whatsapp');
  const [qName, setQName] = useState('');
  const [qPhone, setQPhone] = useState('');
  const [qService, setQService] = useState<'entregar' | 'retirar'>('entregar');
  const [qZoneId, setQZoneId] = useState('');
  const [qLocationId, setQLocationId] = useState('');
  const [qNeighborhood, setQNeighborhood] = useState('');
  const [qStreet, setQStreet] = useState('');
  const [qNumber, setQNumber] = useState('');
  const [qComplement, setQComplement] = useState('');
  const [qDeliveryNotes, setQDeliveryNotes] = useState('');
  const [qCutlery, setQCutlery] = useState<'sim' | 'nao'>('sim');
  const [qPayment, setQPayment] = useState<Exclude<PaymentMethod, null>>('pix');
  const [qNeedsChange, setQNeedsChange] = useState(false);
  const [qChangeFor, setQChangeFor] = useState('');
  const [qCardSubType, setQCardSubType] = useState<Exclude<CardSubType, null>>('credito');
  const [qWaiveFee, setQWaiveFee] = useState(false);
  const [qCustomFeeStr, setQCustomFeeStr] = useState('');
  const [qManualDiscountStr, setQManualDiscountStr] = useState('');

  const activeDishes = dishesCatalog.filter((d) => d.active !== false);
  const activePortions = portionsCatalog.filter((p) => p.active !== false);
  const activeZones = deliveryZones.filter((z) => z.active);
  const zoneLocations = useMemo(
    () => deliveryLocations.filter((l) => l.active && l.zoneId === qZoneId),
    [deliveryLocations, qZoneId]
  );

  const [selDishId, setSelDishId] = useState(activeDishes[0]?.id || '');
  const [selRiceId, setSelRiceId] = useState(RICE_OPTIONS[0].id);
  const [selGarnishId, setSelGarnishId] = useState(GARNISH_OPTIONS[0].id);
  const [selAccIds, setSelAccIds] = useState<string[]>(['macarrao', 'farofa']);
  const [selDishNotes, setSelDishNotes] = useState('');

  const [qDishes, setQDishes] = useState<AssembledDish[]>([]);
  const [qPortions, setQPortions] = useState<SelectedPortion[]>([]);
  const [savingOrder, setSavingOrder] = useState(false);

  const ordersInDateScope = useMemo(() => {
    if (dateFilter === 'todos') return orders;
    return orders.filter((o) => (o.dateKey || todayKey) === todayKey);
  }, [orders, dateFilter, todayKey]);

  const statusCounts = useMemo(() => {
    const counts: Record<OrderWorkflowStatus, number> = {
      recebido: 0,
      em_preparo: 0,
      pronto: 0,
      saiu_entrega: 0,
      entregue: 0,
      cancelado: 0,
    };
    ordersInDateScope.forEach((o) => {
      const wf = o.workflowStatus || 'recebido';
      counts[wf] = (counts[wf] || 0) + 1;
    });
    return counts;
  }, [ordersInDateScope]);

  const pixPendingCount = useMemo(
    () =>
      ordersInDateScope.filter((o) => {
        const wf = o.workflowStatus || 'recebido';
        return (
          o.paymentMethod === 'pix' &&
          !o.paymentConfirmed &&
          !o.pixPaid &&
          wf !== 'cancelado'
        );
      }).length,
    [ordersInDateScope]
  );

  const lastPrintableOrder = useMemo(() => {
    if (lastPrintedKey) {
      const exact = orders.find(
        (o) => resolveOrderOperationalKey(o) === lastPrintedKey
      );
      if (exact) return exact;
    }
    return (
      orders.find((o) => (o.workflowStatus || 'recebido') !== 'cancelado') || null
    );
  }, [orders, lastPrintedKey]);

  const recurringCustomerMatches = useMemo(() => {
    const nameQ = qName.trim().toLowerCase();
    const phoneDigits = qPhone.replace(/\D/g, '');
    if (nameQ.length < 2 && phoneDigits.length < 4) return [];

    const seen = new Set<string>();
    const matches: CompletedOrder[] = [];
    const sorted = [...orders].sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    );

    for (const ord of sorted) {
      if (ord.isTestOrder) continue;
      const ordName = (ord.customerName || '').trim();
      const ordPhoneDigits = (ord.customerPhone || '').replace(/\D/g, '');
      const nameMatch =
        nameQ.length >= 2 && ordName.toLowerCase().includes(nameQ);
      const phoneMatch =
        phoneDigits.length >= 4 && ordPhoneDigits.includes(phoneDigits);
      if (!nameMatch && !phoneMatch) continue;

      const dedupeKey = ordPhoneDigits || ordName.toLowerCase();
      if (!dedupeKey || seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      matches.push(ord);
      if (matches.length >= 3) break;
    }
    return matches;
  }, [orders, qName, qPhone]);

  const applyRecurringCustomer = (ord: CompletedOrder) => {
    setQName(ord.customerName || '');
    setQPhone(ord.customerPhone || '');
    setQService(ord.serviceType === 'retirar' ? 'retirar' : 'entregar');
    setQNeighborhood(ord.address?.neighborhood || '');
    setQStreet(ord.address?.street || '');
    setQNumber(ord.address?.number || '');
    setQComplement(ord.address?.complement || '');
    setQDeliveryNotes(ord.address?.deliveryNotes || '');
    if (ord.address?.neighborhood) {
      const matchedZone = activeZones.find(
        (z) =>
          z.neighborhood.trim().toLowerCase() ===
          ord.address.neighborhood.trim().toLowerCase()
      );
      if (matchedZone) {
        setQZoneId(matchedZone.id);
        setQLocationId('');
      }
    }
  };

  const openScheduledOrders = useMemo(
    () =>
      orders.filter((o) => {
        const wf = o.workflowStatus || 'recebido';
        return (
          Boolean(o.schedule?.isScheduled) &&
          wf !== 'entregue' &&
          wf !== 'cancelado'
        );
      }),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const baseList =
      quickFilter === 'agendados' ? openScheduledOrders : ordersInDateScope;
    return baseList.filter((o) => {
      const wf = o.workflowStatus || 'recebido';
      if (quickFilter === 'prontos' && wf !== 'pronto') return false;
      if (
        quickFilter === 'pix_pendente' &&
        !(
          o.paymentMethod === 'pix' &&
          !o.paymentConfirmed &&
          !o.pixPaid &&
          wf !== 'cancelado'
        )
      ) {
        return false;
      }
      if (statusFilter !== 'todos' && wf !== statusFilter) return false;
      if (sourceFilter !== 'todos' && (o.source || 'online') !== sourceFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q) ||
        o.address.neighborhood.toLowerCase().includes(q) ||
        o.address.street.toLowerCase().includes(q)
      );
    });
  }, [ordersInDateScope, openScheduledOrders, quickFilter, statusFilter, sourceFilter, search]);

  const getOrderKey = (order: CompletedOrder) => order.id || order.orderNumber;

  const todayPrintableOrders = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            (o.dateKey || todayKey) === todayKey &&
            o.workflowStatus !== 'cancelado'
        )
        .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)),
    [orders, todayKey]
  );

  const selectedPrintableOrders = useMemo(() => {
    if (selectedOrderKeys.length === 0) return [];
    const keySet = new Set(selectedOrderKeys);
    return orders
      .filter((o) => keySet.has(getOrderKey(o)))
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }, [orders, selectedOrderKeys]);

  const readyDeliveryOrders = useMemo(
    () =>
      orders
        .filter(
          (o) => o.serviceType === 'entregar' && o.workflowStatus === 'pronto'
        )
        .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)),
    [orders]
  );

  const selectedBatchDeliveryOrders = useMemo(
    () =>
      selectedPrintableOrders.filter(
        (o) =>
          o.serviceType === 'entregar' &&
          o.workflowStatus !== 'entregue' &&
          o.workflowStatus !== 'cancelado'
      ),
    [selectedPrintableOrders]
  );

  const toggleSelectOrder = (order: CompletedOrder) => {
    const key = getOrderKey(order);
    setSelectedOrderKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectTodayOrders = () => {
    const keys = todayPrintableOrders.map(getOrderKey);
    setSelectedOrderKeys(keys);
  };

  const handleSelectReadyDeliveries = () => {
    const keys = readyDeliveryOrders.map(getOrderKey);
    setSelectedOrderKeys(keys);
  };

  const handleOpenBatchPrintToday = () => {
    const targetList =
      selectedPrintableOrders.length > 0
        ? selectedPrintableOrders
        : todayPrintableOrders;
    if (targetList.length === 0) return;
    setBatchPrintOrders(targetList);
  };

  const qItemsTotal = useMemo(() => {
    const dSum = qDishes.reduce((s, d) => s + d.dish.price, 0);
    const pSum = qPortions.reduce((s, p) => s + p.item.price * p.quantity, 0);
    return dSum + pSum;
  }, [qDishes, qPortions]);

  const qSelectedLocation = useMemo(
    () => (qLocationId ? zoneLocations.find((l) => l.id === qLocationId) || null : null),
    [qLocationId, zoneLocations]
  );

  const qMatchedCustomerBenefit = useMemo(() => {
    const digits = normalizeBenefitPhoneDigits(qPhone);
    if (digits.length < 10) return null;
    return (
      deliveryFeeOverrides.find(
        (ov) => ov.active && ov.phoneDigits === digits
      ) || null
    );
  }, [deliveryFeeOverrides, qPhone]);

  const qBaseDeliveryFee = useMemo(() => {
    if (qService === 'retirar') return 0;
    const z = activeZones.find((zone) => zone.id === qZoneId);
    if (qLocationId) {
      const loc = zoneLocations.find((l) => l.id === qLocationId);
      if (loc) return computeEffectiveFee(loc, z);
    }
    return z ? Number(z.fee ?? 0) : 0;
  }, [qService, qZoneId, qLocationId, activeZones, zoneLocations]);

  const qPricing = useMemo(() => {
    let deliveryFee = qBaseDeliveryFee;
    let discountAmount = 0;
    let overrideRule: CompletedOrder['deliveryFeeRule'] | undefined;
    let overrideLabel: string | undefined;

    if (qMatchedCustomerBenefit) {
      const applied = applyDeliveryBenefitToPricing({
        baseDeliveryFee: qBaseDeliveryFee,
        itemsSubtotal: qItemsTotal,
        serviceType: qService,
        benefit: {
          id: qMatchedCustomerBenefit.tokenHash,
          mode: qMatchedCustomerBenefit.mode,
          value: qMatchedCustomerBenefit.value,
          active: true,
        },
      });
      if (applied.applied) {
        deliveryFee = applied.deliveryFee;
        discountAmount = applied.orderDiscount;
        overrideRule = applied.overrideRule;
        overrideLabel = applied.badgeLabel;
      }
    }

    // Manual operator overrides take highest priority (for long streets / ad-hoc discounts)
    if (qService === 'entregar') {
      if (qWaiveFee) {
        deliveryFee = 0;
        overrideRule = 'isencao_cliente';
        overrideLabel = 'Taxa desativada pelo operador (Isento · R$ 0,00)';
      } else if (qCustomFeeStr.trim()) {
        const parsedCustomFee = Number(qCustomFeeStr.replace(',', '.'));
        if (Number.isFinite(parsedCustomFee) && parsedCustomFee >= 0) {
          deliveryFee = Number(parsedCustomFee.toFixed(2));
          overrideRule = deliveryFee === 0 ? 'isencao_cliente' : 'taxa_personalizada';
          overrideLabel = `Taxa ajustada manualmente: ${formatBRL(deliveryFee)}`;
        }
      }
    } else {
      deliveryFee = 0;
    }

    if (qManualDiscountStr.trim()) {
      const parsedDiscount = Number(qManualDiscountStr.replace(',', '.'));
      if (Number.isFinite(parsedDiscount) && parsedDiscount >= 0) {
        discountAmount = Number(Math.min(qItemsTotal, parsedDiscount).toFixed(2));
      }
    }

    const totalDue = Number(
      Math.max(0, qItemsTotal - discountAmount + deliveryFee).toFixed(2)
    );

    return {
      deliveryFee,
      discountAmount,
      totalDue,
      overrideRule,
      overrideLabel,
    };
  }, [
    qBaseDeliveryFee,
    qItemsTotal,
    qService,
    qMatchedCustomerBenefit,
    qWaiveFee,
    qCustomFeeStr,
    qManualDiscountStr,
  ]);

  const qDeliveryFee = qPricing.deliveryFee;

  const handleAddQuickDish = () => {
    const dish = activeDishes.find((d) => d.id === selDishId) || activeDishes[0];
    const rice = RICE_OPTIONS.find((r) => r.id === selRiceId) || RICE_OPTIONS[0];
    const garnish = GARNISH_OPTIONS.find((g) => g.id === selGarnishId) || GARNISH_OPTIONS[0];
    const accs: AccompanimentOption[] = ACCOMPANIMENT_OPTIONS.filter((a) =>
      selAccIds.includes(a.id)
    );
    if (!dish) return;
    setQDishes((prev) => [
      ...prev,
      {
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dish,
        rice,
        garnish,
        accompaniments: accs,
        notes: selDishNotes.trim(),
      },
    ]);
    setSelDishNotes('');
  };

  const handleQuickPortionDelta = (item: PortionItem, delta: number) => {
    setQPortions((prev) => {
      const found = prev.find((p) => p.item.id === item.id);
      if (!found) return delta > 0 ? [...prev, { item, quantity: delta }] : prev;
      const next = found.quantity + delta;
      if (next <= 0) return prev.filter((p) => p.item.id !== item.id);
      return prev.map((p) => (p.item.id === item.id ? { ...p, quantity: next } : p));
    });
  };

  const handleCreateQuickOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qName.trim() || (qDishes.length === 0 && qPortions.length === 0)) return;
    if (qService === 'entregar' && !qStreet.trim()) return;

    setSavingOrder(true);
    try {
      const z = activeZones.find((zone) => zone.id === qZoneId);
      const loc = qLocationId
        ? zoneLocations.find((l) => l.id === qLocationId)
        : undefined;
      let feeRule: CompletedOrder['deliveryFeeRule'] = 'nao_cadastrado';
      let feeSnapshotLabel = 'Endereço não cadastrado — taxa a informar';
      if (qService === 'retirar') {
        feeRule = 'retirada';
        feeSnapshotLabel = 'Retirada no local (R$ 0,00)';
      } else if (qPricing.overrideRule) {
        feeRule = qPricing.overrideRule;
        feeSnapshotLabel = qPricing.overrideLabel || `Taxa personalizada (${formatBRL(qDeliveryFee)})`;
      } else if (loc) {
        if (qDeliveryFee <= 0) {
          feeRule = 'cadastro_inicial';
          feeSnapshotLabel = `${loc.neighborhood} • ${loc.name} — Taxa a confirmar`;
        } else {
          feeRule = !loc.usesZoneDefaultFee
            ? 'taxa_individual'
            : 'taxa_padrao_bairro';
          feeSnapshotLabel = !loc.usesZoneDefaultFee
            ? `Taxa individual (${loc.name}): ${formatBRL(qDeliveryFee)}`
            : `Taxa padrão (${z?.neighborhood || loc.neighborhood}): ${formatBRL(qDeliveryFee)}`;
        }
      } else if (z) {
        if (qDeliveryFee <= 0) {
          feeRule = 'cadastro_inicial';
          feeSnapshotLabel = `${z.neighborhood} — Taxa a confirmar`;
        } else {
          feeRule = 'taxa_padrao_bairro';
          feeSnapshotLabel = `Taxa padrão (${z.neighborhood}): ${formatBRL(qDeliveryFee)}`;
        }
      }

      const totalDue = qPricing.totalDue;
      const numericChangeFor = Number(
        String(qChangeFor || '')
          .replace(/[^\d.,]/g, '')
          .replace(',', '.')
      );
      if (qPayment === 'dinheiro' && qNeedsChange) {
        if (!Number.isFinite(numericChangeFor) || numericChangeFor < totalDue) {
          return;
        }
      }
      const computedChangeAmount =
        qPayment === 'dinheiro' && qNeedsChange
          ? Math.max(0, Math.round((numericChangeFor - totalDue) * 100) / 100)
          : null;

      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const now = new Date();
      const order: CompletedOrder = {
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber: `#FS-${randomCode}`,
        createdAt: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        createdAtMs: Date.now(),
        dateKey: getTodayDateKey(),
        status: 'em_aberto',
        workflowStatus: 'recebido',
        statusLabel: 'Pedido Confirmado',
        source: qSource,
        customerName: qName.trim(),
        customerPhone: qPhone.trim(),
        serviceType: qService,
        zoneId: qZoneId,
        locationId: qLocationId,
        address: {
          street: qStreet.trim(),
          number: qNumber.trim(),
          complement: qComplement.trim(),
          neighborhood: qNeighborhood.trim(),
          deliveryNotes: qDeliveryNotes.trim(),
        },
        dishes: qDishes,
        portions: qPortions,
        portionsNotes: '',
        cutlery: qCutlery,
        paymentMethod: qPayment,
        pixPaid: false,
        paymentConfirmed: false,
        needsChange: qPayment === 'dinheiro' ? qNeedsChange : null,
        changeFor: qPayment === 'dinheiro' && qNeedsChange ? qChangeFor : '',
        changeAmount: computedChangeAmount,
        cardSubType: qPayment === 'cartao' ? qCardSubType : null,
        whatsappSent: qSource === 'whatsapp',
        confirmedByTeam: true,
        itemsTotal: qItemsTotal,
        deliveryFee: qDeliveryFee,
        deliveryFeeRule: feeRule,
        deliveryFeeSnapshotLabel: feeSnapshotLabel,
        deliveryFeeLocked: true,
        ...(qPricing.discountAmount > 0 ? { discountAmount: qPricing.discountAmount } : {}),
        total: totalDue,
      };
      const res = await submitOrderToCloud(order, currentUser);
      if (menuItems.length > 0) {
        await deductStockForOrderIfNeeded(order, menuItems);
      }
      if (!res.synced) onSyncNeeded();

      setQName('');
      setQPhone('');
      setQZoneId('');
      setQLocationId('');
      setQStreet('');
      setQNumber('');
      setQComplement('');
      setQDeliveryNotes('');
      setQWaiveFee(false);
      setQCustomFeeStr('');
      setQManualDiscountStr('');
      setQDishes([]);
      setQPortions([]);
      setShowNewOrderModal(false);
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCreateTestOrder = async () => {
    if (creatingTestOrder) return;
    setCreatingTestOrder(true);
    setCancelFeedback(null);
    try {
      const sampleDish =
        activeDishes.find((d) => d.id !== 'prato-do-dia' && d.price > 0) ||
        activeDishes[0];
      const sampleBeverage =
        activePortions.find((p) => p.category === 'bebidas') || activePortions[0];
      const sampleZone = activeZones[0];

      const assembledTestDishes: AssembledDish[] = sampleDish
        ? [
            {
              uid: `tst-dish-${Date.now()}`,
              dish: sampleDish,
              rice: RICE_OPTIONS[0],
              garnish: GARNISH_OPTIONS[0],
              accompaniments: ACCOMPANIMENT_OPTIONS.slice(0, 2),
              notes: 'PEDIDO DE TREINAMENTO — SEM FEIJÃO (TESTE)',
            },
          ]
        : [];
      const testPortions: SelectedPortion[] = sampleBeverage
        ? [{ item: sampleBeverage, quantity: 1 }]
        : [];
      const testBeverages = testPortions.filter((p) => p.item.category === 'bebidas');
      const itemsTotal =
        assembledTestDishes.reduce((s, d) => s + d.dish.price, 0) +
        testPortions.reduce((s, p) => s + p.item.price * p.quantity, 0);
      const deliveryFee = sampleZone ? Number(sampleZone.fee || 5) : 5;
      const total = itemsTotal + deliveryFee;
      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const now = new Date();

      const testOrder: CompletedOrder = {
        id: `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber: `#TST-${randomCode}`,
        createdAt: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        createdAtMs: Date.now(),
        dateKey: getTodayDateKey(),
        status: 'em_aberto',
        workflowStatus: 'recebido',
        statusLabel: 'Pedido de Treinamento',
        source: 'balcao',
        customerName: 'Cliente Treinamento [TESTE]',
        customerPhone: '(21) 99999-0000',
        serviceType: 'entregar',
        zoneId: sampleZone?.id || '',
        locationId: '',
        address: {
          street: 'Av. Dom Hélder Câmara (Teste)',
          number: '100',
          complement: 'Treinamento',
          neighborhood: sampleZone?.neighborhood || 'Manguinhos',
          deliveryNotes: 'SIMULAÇÃO INTERNA — NÃO PRODUZIR NEM DESPACHAR',
        },
        dishes: assembledTestDishes,
        portions: testPortions,
        beverages: testBeverages,
        portionsNotes: 'Bebida bem gelada (Simulação)',
        cutlery: 'sim',
        paymentMethod: 'pix',
        pixPaid: false,
        paymentConfirmed: false,
        needsChange: null,
        changeFor: '',
        changeAmount: null,
        cardSubType: null,
        whatsappSent: false,
        confirmedByTeam: true,
        stockDeducted: false,
        stockRestored: false,
        itemsTotal,
        deliveryFee,
        deliveryFeeRule: 'taxa_padrao_bairro',
        deliveryFeeSnapshotLabel: `Simulação Treinamento (${formatBRL(deliveryFee)})`,
        deliveryFeeLocked: true,
        total,
        isTestOrder: true,
      };

      const res = await submitOrderToCloud(testOrder, currentUser);
      if (!res.synced) onSyncNeeded();
      setCancelFeedback(
        `Pedido de treinamento ${testOrder.orderNumber} [TESTE] criado! Ele passa pela Cozinha, Entregas e Impressão 80mm sem alterar estoque nem entrar no faturamento.`
      );
    } catch {
      setCancelFeedback('Não foi possível criar o pedido de treinamento. Verifique sua conexão.');
    } finally {
      setCreatingTestOrder(false);
    }
  };

  const handleStatusChange = async (order: CompletedOrder, next: OrderWorkflowStatus) => {
    if (!order.id) return;
    setCancelFeedback(null);
    const res = await updateOrderWorkflow(order.id, {
      status: next,
      confirmedByTeam: true,
    });
    if (
      menuItems.length > 0 &&
      (next === 'em_preparo' ||
        next === 'pronto' ||
        next === 'saiu_entrega' ||
        next === 'entregue')
    ) {
      await deductStockForOrderIfNeeded(order, menuItems);
    } else if (next === 'cancelado') {
      const restoreRes = await restoreStockForCancelledOrderIfNeeded(order, menuItems);
      setConfirmCancelOrderId(null);
      if (restoreRes.restoredCount > 0) {
        setCancelFeedback(
          `Pedido ${order.orderNumber} cancelado e ${restoreRes.restoredCount} item(ns) estornado(s) ao estoque.`
        );
      } else {
        setCancelFeedback(`Pedido ${order.orderNumber} marcado como cancelado.`);
      }
    }
    if (!res.synced) onSyncNeeded();
  };

  const handleDeleteSingleOrder = async (order: CompletedOrder) => {
    if (!order.id || deletingOrderId) return;
    setDeletingOrderId(order.id);
    setDeleteNeedsGoogleAuth(false);
    setCancelFeedback(null);
    try {
      await deleteOrderDoc(order.id);
      setConfirmDeleteOrderId(null);
      const removedKey = order.id || order.orderNumber;
      setSelectedOrderKeys((prev) => prev.filter((k) => k !== removedKey));
      onOrdersRemoved?.([order.id]);
      setCancelFeedback(
        `Pedido ${order.orderNumber} (${order.customerName}) apagado definitivamente.`
      );
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const needsGoogle =
        !currentUser?.emailVerified ||
        rawMsg.includes('Conecte sua conta Google') ||
        rawMsg.toLowerCase().includes('missing or insufficient permissions');
      setDeleteNeedsGoogleAuth(needsGoogle);
      setCancelFeedback(
        needsGoogle
          ? 'Para apagar pedidos no banco da nuvem, conecte primeiro sua conta Google de Administrador.'
          : 'Não foi possível apagar este pedido agora. Verifique sua conexão e tente novamente.'
      );
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleDeleteSelectedOrders = async () => {
    if (deletingSelected) return;
    const idsToDelete = selectedPrintableOrders
      .map((o) => o.id)
      .filter((id): id is string => Boolean(id && id.trim()));
    if (idsToDelete.length === 0) {
      setConfirmDeleteSelected(false);
      return;
    }
    setDeletingSelected(true);
    setDeleteNeedsGoogleAuth(false);
    setCancelFeedback(null);
    try {
      const res = await deleteMultipleOrderDocs(idsToDelete);
      setConfirmDeleteSelected(false);
      setSelectedOrderKeys([]);
      onOrdersRemoved?.(idsToDelete);
      setCancelFeedback(
        `${res.deletedCount} pedido(s) selecionado(s) apagado(s) definitivamente.`
      );
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const needsGoogle =
        !currentUser?.emailVerified ||
        rawMsg.includes('Conecte sua conta Google') ||
        rawMsg.toLowerCase().includes('missing or insufficient permissions');
      setDeleteNeedsGoogleAuth(needsGoogle);
      setCancelFeedback(
        needsGoogle
          ? 'Para apagar pedidos no banco da nuvem, conecte primeiro sua conta Google de Administrador.'
          : 'Não foi possível apagar os pedidos selecionados agora. Tente novamente.'
      );
    } finally {
      setDeletingSelected(false);
    }
  };

  const handleConfirmTeamOrder = async (order: CompletedOrder) => {
    if (!order.id) return;
    const res = await updateOrderWorkflow(order.id, { confirmedByTeam: true });
    if (menuItems.length > 0) {
      await deductStockForOrderIfNeeded(order, menuItems);
    }
    if (!res.synced) onSyncNeeded();
  };

  const handleConfirmTeamOrderAndPrint = async (order: CompletedOrder) => {
    await handleConfirmTeamOrder(order);
    setComandaOrder({ ...order, confirmedByTeam: true });
  };

  const handleConfirmPayment = async (order: CompletedOrder) => {
    if (!order.id) return;
    const res = await updateOrderWorkflow(order.id, {
      paymentConfirmed: true,
      ...(order.paymentMethod === 'pix'
        ? {
            pixPaid: true,
            pixVerificationStatus: 'confirmado_manual',
            pixVerifiedAtMs: Date.now(),
          }
        : {}),
    });
    if (!res.synced) onSyncNeeded();
  };

  const buildWhatsappConfirmLink = (order: CompletedOrder) => {
    const cleanDigits = (order.customerPhone || '').replace(/\D/g, '');
    const targetPhone =
      cleanDigits.length >= 10
        ? cleanDigits.startsWith('55')
          ? cleanDigits
          : `55${cleanDigits}`
        : storeSettings.whatsappDigits;

    const lines = [
      `*${storeSettings.storeName} — Comanda ${order.orderNumber}*`,
      `Olá ${order.customerName}! Confirmamos seu pedido (${order.statusLabel}).`,
      `Total: *${formatBRL(order.total)}* (${order.paymentMethod.toUpperCase()})`,
      order.serviceType === 'entregar'
        ? `Entrega: ${order.address.street}${order.address.number ? `, ${order.address.number}` : ''} - ${order.address.neighborhood}`
        : `Retirada no local: ${storeSettings.address}`,
    ];
    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const hasOpenLocalModal = Boolean(
    comandaOrder ||
      (batchPrintOrders && batchPrintOrders.length > 0) ||
      showNewOrderModal ||
      showTestPrintModal
  );

  useEffect(() => {
    if (!hasOpenLocalModal) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (showTestPrintModal) {
        setShowTestPrintModal(false);
        return;
      }
      if (showNewOrderModal) {
        if (!savingOrder) setShowNewOrderModal(false);
        return;
      }
      if (batchPrintOrders && batchPrintOrders.length > 0) {
        setBatchPrintOrders(null);
        return;
      }
      if (comandaOrder) {
        setComandaOrder(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    hasOpenLocalModal,
    showTestPrintModal,
    showNewOrderModal,
    savingOrder,
    batchPrintOrders,
    comandaOrder,
  ]);

  const hasActiveOrderFilters =
    Boolean(search.trim()) ||
    dateFilter !== 'todos' ||
    statusFilter !== 'todos' ||
    sourceFilter !== 'todos' ||
    quickFilter !== 'none';

  const visibleOrders = useMemo(
    () => filteredOrders.slice(0, visibleOrdersLimit),
    [filteredOrders, visibleOrdersLimit]
  );

  const STATUS_DOT_COLOR: Record<OrderWorkflowStatus, string> = {
    recebido: 'bg-[#C4922E]',
    em_preparo: 'bg-[#9A6700]',
    pronto: 'bg-[#3E482A]',
    saiu_entrega: 'bg-[#2D1C15]',
    entregue: 'bg-[#3E482A]/55',
    cancelado: 'bg-red-600/80',
  };

  return (
    <div className="space-y-3.5 font-brand-sans">
      <SereneWhatsappQuickRepliesBar storeName={storeSettings.storeName} />
      {/* Clean Single-Row Top Header (Standard ADM Pattern) */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Pedidos &amp; WhatsApp</span>
              </h2>
              <span className="text-xs text-[#6B4D3E] font-price tabular-nums">
                {ordersInDateScope.length} pedidos · {statusCounts.pronto} prontos
                {pixPendingCount > 0 ? ` · ${pixPendingCount} pix pendente` : ''}
                {openScheduledOrders.length > 0
                  ? ` · ${openScheduledOrders.length} agendado(s)`
                  : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowNewOrderModal(true)}
              className="adm-btn adm-btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo Pedido</span>
            </button>

            <div ref={toolsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={toolsMenuOpen}
                className="adm-btn adm-btn-secondary"
              >
                <MoreHorizontal className="w-3.5 h-3.5 text-[#3E482A]" />
                <span className="hidden xs:inline">Ferramentas</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>

              {toolsMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 z-40 w-64 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg shadow-[0_12px_28px_rgba(45,28,21,0.14)] p-1.5 space-y-0.5 text-left"
                >
                  <button
                    type="button"
                    role="menuitem"
                    aria-pressed={chimeEnabled}
                    onClick={() => {
                      const next = !chimeEnabled;
                      setChimeEnabled(next);
                      saveOrderChimeEnabled(next);
                      if (next) playGentleOrderChime();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      {chimeEnabled ? (
                        <Volume2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                      )}
                      <span className="truncate">Som de Novos Pedidos</span>
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase ${
                        chimeEnabled ? 'text-[#3E482A]' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {chimeEnabled ? 'On' : 'Off'}
                    </span>
                  </button>

                  {lastPrintableOrder && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsMenuOpen(false);
                        setComandaOrder(lastPrintableOrder);
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span className="truncate">
                        Reimprimir Última ({lastPrintableOrder.orderNumber})
                      </span>
                    </button>
                  )}

                  <div className="my-1 border-t border-[#2D1C15]/10" />

                  {todayPrintableOrders.length > 0 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsMenuOpen(false);
                        handleSelectTodayOrders();
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <CheckSquare className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Selecionar Hoje</span>
                      </span>
                      <span className="font-price text-[11px] text-[#6B4D3E]">
                        {todayPrintableOrders.length}
                      </span>
                    </button>
                  )}

                  {readyDeliveryOrders.length > 0 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsMenuOpen(false);
                        handleSelectReadyDeliveries();
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Navigation className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Selecionar Prontos Entrega</span>
                      </span>
                      <span className="font-price text-[11px] text-[#3E482A]">
                        {readyDeliveryOrders.length}
                      </span>
                    </button>
                  )}

                  {(selectedBatchDeliveryOrders.length > 0 || readyDeliveryOrders.length > 0) && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsMenuOpen(false);
                        setShowBatchDispatchModal(true);
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Navigation className="w-3.5 h-3.5 text-[#8F6415] shrink-0" />
                        <span>Rota em Lote</span>
                      </span>
                      <span className="font-price text-[11px] text-[#6B4D3E]">
                        {selectedBatchDeliveryOrders.length > 0
                          ? selectedBatchDeliveryOrders.length
                          : readyDeliveryOrders.length}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={
                      selectedPrintableOrders.length === 0 && todayPrintableOrders.length === 0
                    }
                    onClick={() => {
                      setToolsMenuOpen(false);
                      handleOpenBatchPrintToday();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-45 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>
                        {selectedPrintableOrders.length > 0
                          ? 'Imprimir Lote Selecionado'
                          : 'Imprimir Pedidos de Hoje'}
                      </span>
                    </span>
                    <span className="font-price text-[11px] text-[#6B4D3E]">
                      {selectedPrintableOrders.length > 0
                        ? selectedPrintableOrders.length
                        : todayPrintableOrders.length}
                    </span>
                  </button>

                  <div className="my-1 border-t border-[#2D1C15]/10" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      setShowTestPrintModal(true);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                    <span>Teste Impressora 80mm</span>
                  </button>

                  {onOpenPrinterGuide && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsMenuOpen(false);
                        onOpenPrinterGuide();
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                    >
                      <HandHelping className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Guia da Impressora</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={creatingTestOrder}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      void handleCreateTestOrder();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-50 flex items-center gap-2 transition-colors"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#8F6415] shrink-0" />
                    <span>
                      {creatingTestOrder ? 'Gerando teste...' : 'Gerar Pedido Teste [TESTE]'}
                    </span>
                  </button>

                  {isAdmin && (
                    <>
                      <div className="my-1 border-t border-[#2D1C15]/10" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setShowResetFirstSaleModal(true);
                        }}
                        className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] flex items-center gap-2 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Zerar Pedidos e Ganhos</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Contextual Alerts (Shown only when genuinely active) */}
      {openScheduledOrders.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#FFF9E8] border border-[#C4922E]/40 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2D1C15]"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <CalendarClock className="w-4 h-4 text-[#8F6415] shrink-0" />
            <span className="truncate">
              <strong>{openScheduledOrders.length} agendado(s)</strong> aguardando produção ·{' '}
              <span className="text-[#6B4D3E]">
                {Array.from(
                  new Set(
                    openScheduledOrders
                      .map((o) => o.schedule?.scheduledWindow)
                      .filter(Boolean)
                  )
                )
                  .slice(0, 3)
                  .join(', ') || '11:00 às 14:00'}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              setQuickFilter((prev) => (prev === 'agendados' ? 'none' : 'agendados'))
            }
            className="min-h-[30px] px-2.5 rounded-[4px] bg-[#2D1C15] hover:bg-[#3B261D] text-[#FAF6EA] text-[11px] font-semibold shrink-0 transition-colors"
          >
            {quickFilter === 'agendados' ? 'Ver todos' : 'Filtrar agendados'}
          </button>
        </div>
      )}

      {/* Unified Compact Search + Filter Bar (Always visible, zero hidden tabs) */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-2.5 sm:p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-2 flex-1 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-md px-2.5 min-h-[36px]">
            <Search className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar #FS, cliente, telefone, bairro ou rua..."
              className="w-full bg-transparent text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpar busca"
                className="text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <div className="inline-flex items-center bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => setDateFilter('hoje')}
                className={`min-h-[30px] px-2.5 rounded-[4px] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                  dateFilter === 'hoje'
                    ? 'bg-[#2D1C15] text-[#FAF6EA]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                <Calendar className="w-3 h-3" />
                <span>Hoje</span>
              </button>
              <button
                type="button"
                onClick={() => setDateFilter('todos')}
                className={`min-h-[30px] px-2.5 rounded-[4px] text-[11px] font-semibold transition-colors ${
                  dateFilter === 'todos'
                    ? 'bg-[#2D1C15] text-[#FAF6EA]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                Todos
              </button>
            </div>

            <select
              aria-label="Filtrar por canal do pedido"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'todos' | OrderSource)}
              className="min-h-[34px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-[11px] font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
            >
              <option value="todos">Todos canais</option>
              <option value="online">Online</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="balcao">Balcão</option>
            </select>

            {hasActiveOrderFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('todos');
                  setSourceFilter('todos');
                  setDateFilter('todos');
                  setQuickFilter('none');
                }}
                className="min-h-[34px] px-2.5 rounded-md text-[11px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#F8F2EA] transition-colors"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Clean Single-Line Segmented Status Filter Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 -mx-0.5 px-0.5">
          {(
            [
              'todos',
              'recebido',
              'em_preparo',
              'pronto',
              'saiu_entrega',
              'entregue',
              'cancelado',
            ] as const
          ).map((st) => {
            const isActive = quickFilter === 'none' && statusFilter === st;
            const count = st === 'todos' ? ordersInDateScope.length : statusCounts[st];
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setQuickFilter('none');
                  setStatusFilter(st);
                }}
                className={`min-h-[32px] px-2.5 rounded-[5px] text-[11px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#F8F2EA]/75 text-[#4F362B] hover:bg-[#EFE7DC] hover:text-[#2D1C15]'
                }`}
              >
                <span>{st === 'todos' ? 'Todos' : STATUS_BADGE[st].label}</span>
                <span
                  className={`font-price tabular-nums text-[10.5px] ${
                    isActive ? 'text-[#FAF6EA]/85' : 'text-[#6B4D3E]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {pixPendingCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setQuickFilter((prev) => (prev === 'pix_pendente' ? 'none' : 'pix_pendente'))
              }
              className={`min-h-[32px] px-2.5 rounded-[5px] text-[11px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                quickFilter === 'pix_pendente'
                  ? 'bg-[#2D1C15] text-[#FAF6EA]'
                  : 'bg-[#FFF9E8] text-[#8F6415] border border-[#C4922E]/35 hover:bg-[#FBF0CE]'
              }`}
            >
              <span>Pix Pendente</span>
              <span className="font-price tabular-nums text-[10.5px]">{pixPendingCount}</span>
            </button>
          )}
        </div>
      </div>

      {/* Contextual Batch Selection Strip (Shown only when orders are selected) */}
      {selectedOrderKeys.length > 0 && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#2D1C15]">
            <strong className="font-price text-[#3E482A]">{selectedOrderKeys.length}</strong>{' '}
            pedido(s) selecionado(s)
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {selectedBatchDeliveryOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBatchDispatchModal(true)}
                className="adm-btn adm-btn-secondary"
              >
                <Navigation className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>Rota ({selectedBatchDeliveryOrders.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenBatchPrintToday}
              className="adm-btn adm-btn-primary"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir ({selectedPrintableOrders.length})</span>
            </button>
            {isAdmin &&
              (confirmDeleteSelected ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={deletingSelected}
                    onClick={() => setConfirmDeleteSelected(false)}
                    className="adm-btn adm-btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={deletingSelected}
                    onClick={() => void handleDeleteSelectedOrders()}
                    className="min-h-[32px] px-3 rounded-[5px] bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {deletingSelected
                        ? 'Apagando...'
                        : `Confirmar Apagar (${selectedPrintableOrders.length})`}
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSelected(true)}
                  className="min-h-[32px] px-2.5 rounded-[5px] bg-[#FEF2F2] hover:bg-red-100 border border-red-200 text-[#991B1B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Apagar ({selectedPrintableOrders.length})</span>
                </button>
              ))}
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteSelected(false);
                setSelectedOrderKeys([]);
              }}
              className="adm-btn adm-btn-secondary"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          </div>
        </div>
      )}

      {batchRouteFeedback && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] rounded-lg px-3.5 py-2 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{batchRouteFeedback}</span>
          <button
            type="button"
            onClick={() => setBatchRouteFeedback(null)}
            className="text-[11px] underline shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {cancelFeedback && (
        <div
          role="status"
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border ${
            deleteNeedsGoogleAuth
              ? 'bg-[#FEF2F2] border-red-200 text-[#991B1B]'
              : 'bg-[#FAF6EA] border-[#2D1C15]/16 text-[#2D1C15]'
          }`}
        >
          <span>{cancelFeedback}</span>
          <div className="flex items-center gap-2 shrink-0">
            {deleteNeedsGoogleAuth && onConnectGoogle && (
              <button
                type="button"
                onClick={() => {
                  setDeleteNeedsGoogleAuth(false);
                  void onConnectGoogle();
                }}
                className="min-h-[30px] px-2.5 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
              >
                <LogIn className="w-3 h-3" />
                <span>Conectar Google ADM</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCancelFeedback(null);
                setDeleteNeedsGoogleAuth(false);
              }}
              className="text-[11px] underline shrink-0"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Natural-Flow Paginated Orders Grid (Zero Inner Scroll Traps) */}
      <div id="orders-fila" className="scroll-mt-4">
        <AnimatePresence mode="wait">
          {isLoading && orders.length === 0 ? (
            <motion.div
              key="orders-loading"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              aria-busy="true"
              aria-label="Carregando lista de pedidos"
              className="grid grid-cols-1 lg:grid-cols-2 gap-3 animate-pulse"
            >
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-4 w-36 rounded bg-[#E7DFD1]" />
                    <div className="h-4 w-20 rounded bg-[#EEF3EB]" />
                  </div>
                  <div className="h-12 w-full rounded bg-[#FAF6EA]" />
                  <div className="h-8 w-full rounded bg-[#EFEAE0]" />
                </div>
              ))}
            </motion.div>
          ) : filteredOrders.length === 0 ? (
            <motion.div
              key="orders-empty"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-8 text-center text-[#6B4D3E] text-sm space-y-3"
            >
              <p>Nenhum pedido encontrado com os filtros atuais.</p>
              {hasActiveOrderFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('todos');
                    setSourceFilter('todos');
                    setDateFilter('todos');
                    setQuickFilter('none');
                  }}
                  className="adm-btn adm-btn-secondary"
                >
                  Limpar filtros
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="orders-grid"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                {visibleOrders.map((order, idx) => {
                  const wf = order.workflowStatus || 'recebido';
                  const badge = STATUS_BADGE[wf];
                  const isPaymentConfirmed = Boolean(order.paymentConfirmed || order.pixPaid);
                  const isTeamConfirmed = Boolean(order.confirmedByTeam || wf !== 'recebido');
                  const orderKey = getOrderKey(order);
                  const isSelectedForBatch = selectedOrderKeys.includes(orderKey);
                  const readyIdleMin = getReadyIdleMinutes(order);
                  const isReadyDelayed = readyIdleMin !== null && readyIdleMin >= 8;
                  const isCardMenuOpen = openCardMenuKey === orderKey;
                  const isNoticeOpen = openNoticeOrderKey === orderKey;
                  const openUpward = visibleOrders.length > 2 && idx >= visibleOrders.length - 2;

                  const matchedLoc =
                    order.serviceType === 'entregar'
                      ? (order.locationId
                          ? deliveryLocations.find((l) => l.id === order.locationId)
                          : undefined) ||
                        (order.address.street
                          ? matchDeliveryLocations(
                              deliveryLocations,
                              order.address.street,
                              order.zoneId && order.zoneId !== 'outro'
                                ? order.zoneId
                                : undefined
                            ).exactMatch || undefined
                          : undefined)
                      : undefined;
                  const matchedZone =
                    order.serviceType === 'entregar'
                      ? (matchedLoc
                          ? deliveryZones.find((z) => z.id === matchedLoc.zoneId)
                          : undefined) ||
                        (order.zoneId
                          ? deliveryZones.find((z) => z.id === order.zoneId)
                          : undefined) ||
                        (order.address.neighborhood
                          ? matchDeliveryZones(
                              deliveryZones,
                              order.address.neighborhood
                            ).exactMatch || undefined
                          : undefined)
                      : undefined;
                  const effMode = resolveEffectiveServiceMode(matchedLoc, matchedZone);
                  const courierGuidance = resolveCourierGuidance(matchedLoc, matchedZone);

                  const opKey = resolveOrderOperationalKey(order);
                  const isChangePacked = Boolean(opKey && packedChangeMap[opKey]);

                  return (
                    <article
                      key={orderKey}
                      className={`bg-[#FFFFFF] rounded-xl p-3.5 space-y-2.5 border transition-colors ${
                        isReadyDelayed
                          ? 'border-[#C4922E]'
                          : isSelectedForBatch
                            ? 'border-[#3E482A] bg-[#FBFDF9]'
                            : 'border-[#2D1C15]/12'
                      }`}
                    >
                      {/* Card Header: 2 clean typographic lines, zero badge sandwiches */}
                      <div className="space-y-1 pb-2 border-b border-[#2D1C15]/8">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={isSelectedForBatch}
                              onChange={() => toggleSelectOrder(order)}
                              aria-label={`Selecionar pedido ${order.orderNumber} para lote`}
                              className="w-3.5 h-3.5 accent-[#3E482A] shrink-0 cursor-pointer"
                            />
                            <span className="font-price font-bold text-sm text-[#2D1C15] tabular-nums shrink-0">
                              {order.orderNumber}
                            </span>
                            <span className="text-[11px] text-[#6B4D3E] truncate">
                              · {order.createdAt} · {order.source || 'online'}
                            </span>
                            {order.isTestOrder && (
                              <span className="text-[10px] font-bold uppercase text-[#8F6415] shrink-0">
                                · [TESTE]
                              </span>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2D1C15] shrink-0">
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT_COLOR[wf]}`}
                            />
                            <span>{badge.label}</span>
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between gap-2 pl-5">
                          <p className="text-[13px] font-semibold text-[#2D1C15] truncate">
                            {order.customerName}
                            {order.customerPhone && (
                              <span className="font-price font-normal text-[11px] text-[#6B4D3E]">
                                {' '}
                                · {order.customerPhone}
                              </span>
                            )}
                          </p>
                          <div className="text-right shrink-0">
                            <span className="font-price font-bold text-xs text-[#2D1C15] tabular-nums">
                              {formatBRL(order.total)}
                            </span>
                            <span className="text-[11px] text-[#6B4D3E]">
                              {' '}
                              · {order.paymentMethod.toUpperCase()}
                              {order.cardSubType ? ` (${order.cardSubType})` : ''}
                            </span>
                          </div>
                        </div>

                        {/* Quiet single-line operational metadata (unboxed) */}
                        <div className="pl-5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          <span
                            className={
                              isPaymentConfirmed
                                ? 'text-[#3E482A] font-medium'
                                : 'text-[#8F6415] font-semibold'
                            }
                          >
                            {isPaymentConfirmed
                              ? order.pixVerificationStatus === 'confirmado_gateway'
                                ? 'PIX confirmado'
                                : 'Pgto confirmado'
                              : 'Pgto pendente'}
                          </span>
                          <span className="text-[#6B4D3E]/50" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#6B4D3E]">
                            {isTeamConfirmed
                              ? 'Confirmado pela equipe'
                              : order.whatsappSent
                                ? 'WhatsApp aberto'
                                : 'Aguardando confirmação'}
                          </span>
                          {order.schedule?.isScheduled && (
                            <>
                              <span className="text-[#6B4D3E]/50" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-[#2D1C15]">
                                Agendado ({order.schedule.kdsBadgeText})
                              </span>
                            </>
                          )}
                          {isReadyDelayed && (
                            <>
                              <span className="text-[#6B4D3E]/50" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-[#8F6415]">
                                Pronto há {readyIdleMin} min
                              </span>
                            </>
                          )}
                          {wf === 'cancelado' && order.stockRestored && (
                            <>
                              <span className="text-[#6B4D3E]/50" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#3E482A]">Estoque estornado</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Flat Items List (Zero inner scroll box, zero nested cards) */}
                      <div className="space-y-1.5 text-xs text-[#2D1C15]">
                        {order.dishes.map((d, dIdx) => {
                          const info = getOrderFieldData(d);
                          return (
                            <div key={dIdx} className="space-y-0.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="font-semibold text-[#2D1C15]">
                                  1x {info.dishName}
                                </p>
                                <span className="font-price text-[11px] text-[#6B4D3E] tabular-nums shrink-0">
                                  {formatBRL(info.price)}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#6B4D3E] leading-snug">
                                {info.riceName} · {info.garnishName}
                                {info.accompanimentsText ? ` · ${info.accompanimentsText}` : ''}
                              </p>
                              {info.notes && (
                                <p className="text-[11px] font-semibold text-[#8F6415]">
                                  Obs: {info.notes}
                                </p>
                              )}
                            </div>
                          );
                        })}

                        {[...(order.portions || []), ...(order.beverages || [])].map((p, pIdx) => {
                          const info = getPortionFieldData(p);
                          return (
                            <div
                              key={pIdx}
                              className="flex items-baseline justify-between gap-2 text-[#4F362B]"
                            >
                              <span>
                                <strong className="font-price text-[#2D1C15]">
                                  {info.quantity}x
                                </strong>{' '}
                                {info.name}
                              </span>
                              <span className="font-price text-[11px] text-[#6B4D3E] tabular-nums shrink-0">
                                {formatBRL(info.price * info.quantity)}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Flat Delivery / Cash Change / Internal Courier Guidance Line */}
                      <div className="pt-2 border-t border-[#2D1C15]/8 space-y-1 text-[11px] text-[#4F362B]">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="min-w-0">
                            {order.serviceType === 'entregar' ? (
                              <>
                                <strong className="text-[#2D1C15]">Entrega:</strong>{' '}
                                {order.address.neighborhood || 'Bairro'} — {order.address.street}
                                {order.address.number ? `, ${order.address.number}` : ''}
                                {order.address.complement ? ` (${order.address.complement})` : ''}
                              </>
                            ) : (
                              <strong className="text-[#2D1C15]">Retirar no balcão</strong>
                            )}
                          </span>

                          {isAdmin &&
                            onRegisterMissingAddress &&
                            order.serviceType === 'entregar' &&
                            order.deliveryFeeRule === 'nao_cadastrado' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onRegisterMissingAddress(
                                    order.address.street || '',
                                    order.address.neighborhood || ''
                                  )
                                }
                                className="text-[11px] font-semibold text-[#3E482A] hover:underline inline-flex items-center gap-1 shrink-0"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Cadastrar rua</span>
                              </button>
                            )}
                        </div>

                        {order.serviceType === 'entregar' &&
                          (effMode !== 'normal' || courierGuidance) && (
                            <p className="text-[11px] text-[#8F6415] leading-snug">
                              <strong>
                                {effMode !== 'normal'
                                  ? `${DELIVERY_SERVICE_MODE_LABELS[effMode]}${courierGuidance ? ' · ' : ''}`
                                  : 'Orientação interna: '}
                              </strong>
                              {courierGuidance || 'Combinar entrega na via principal / portaria.'}
                            </p>
                          )}

                        {order.paymentMethod === 'dinheiro' && order.needsChange && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <span className="font-price font-semibold text-[#8F6415]">
                              Troco p/ R$ {order.changeFor}
                              {typeof order.changeAmount === 'number'
                                ? ` · Levar ${formatBRL(order.changeAmount)}`
                                : ''}
                            </span>
                            {opKey && wf !== 'entregue' && wf !== 'cancelado' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPackedChangeMap(togglePackedChangeOrder(opKey))
                                }
                                aria-pressed={isChangePacked}
                                className={`min-h-[26px] px-2 rounded-[4px] text-[10.5px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                                  isChangePacked
                                    ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A]'
                                    : 'bg-[#FFFFFF] border-[#2D1C15]/16 text-[#2D1C15] hover:bg-[#FAF6EA]'
                                }`}
                              >
                                {isChangePacked ? (
                                  <Check className="w-3 h-3 text-[#3E482A]" />
                                ) : (
                                  <Square className="w-3 h-3 text-[#6B4D3E]" />
                                )}
                                <span>
                                  {isChangePacked ? 'Troco na sacola' : 'Separar troco'}
                                </span>
                              </button>
                            )}
                          </div>
                        )}

                        {order.paymentMethod === 'pix' &&
                          (order.pixEndToEndId || order.pixGatewayPaymentId) && (
                            <p className="font-price text-[10.5px] text-[#3E482A]">
                              PIX ID: {order.pixEndToEndId || order.pixGatewayPaymentId}
                            </p>
                          )}
                      </div>

                      {/* Inline Confirmation Strip for Cancel / Delete (only when triggered) */}
                      {order.id && confirmCancelOrderId === order.id && (
                        <div className="pt-2 border-t border-red-200 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-red-700">
                            Cancelar pedido e estornar estoque?
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmCancelOrderId(null)}
                              className="min-h-[30px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#2D1C15] font-semibold text-[11px]"
                            >
                              Voltar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(order, 'cancelado')}
                              className="min-h-[30px] px-2.5 rounded-[4px] bg-red-700 hover:bg-red-800 text-white font-semibold text-[11px]"
                            >
                              Confirmar
                            </button>
                          </div>
                        </div>
                      )}

                      {isAdmin && order.id && confirmDeleteOrderId === order.id && (
                        <div className="pt-2 border-t border-red-200 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-red-700">
                            Excluir definitivamente este pedido?
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={deletingOrderId === order.id}
                              onClick={() => setConfirmDeleteOrderId(null)}
                              className="min-h-[30px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#2D1C15] font-semibold text-[11px]"
                            >
                              Não
                            </button>
                            <button
                              type="button"
                              disabled={deletingOrderId === order.id}
                              onClick={() => void handleDeleteSingleOrder(order)}
                              className="min-h-[30px] px-2.5 rounded-[4px] bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold text-[11px]"
                            >
                              {deletingOrderId === order.id ? 'Apagando...' : 'Apagar'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Single Clean Action Footer: 1 Primary Step + Optional Pgto + Symbol Actions */}
                      <div className="pt-2 border-t border-[#2D1C15]/8 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          {!isTeamConfirmed && wf === 'recebido' ? (
                            <button
                              type="button"
                              onClick={() => void handleConfirmTeamOrderAndPrint(order)}
                              className="h-[32px] px-3 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <Printer className="w-3.5 h-3.5 shrink-0" />
                              <span>Confirmar &amp; 80mm</span>
                            </button>
                          ) : wf === 'recebido' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(order, 'em_preparo')}
                              className="h-[32px] px-3 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <span>Enviar p/ Cozinha</span>
                            </button>
                          ) : wf === 'em_preparo' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(order, 'pronto')}
                              className="h-[32px] px-3 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <span>Marcar Pronto</span>
                            </button>
                          ) : wf === 'pronto' ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  order,
                                  order.serviceType === 'entregar' ? 'saiu_entrega' : 'entregue'
                                )
                              }
                              className="h-[32px] px-3 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <span>
                                {order.serviceType === 'entregar'
                                  ? 'Saiu p/ Entrega'
                                  : 'Entregar Balcão'}
                              </span>
                            </button>
                          ) : wf === 'saiu_entrega' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(order, 'entregue')}
                              className="h-[32px] px-3 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Confirmar Entrega</span>
                            </button>
                          ) : null}

                          {!isPaymentConfirmed && wf !== 'cancelado' && (
                            <button
                              type="button"
                              onClick={() => handleConfirmPayment(order)}
                              className="h-[32px] px-2.5 rounded-[5px] bg-[#EEF3EB] hover:bg-[#E1ECDC] text-[#3E482A] text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>Confirmar Pgto</span>
                            </button>
                          )}
                        </div>

                        {/* Right: Clean Symbol Controls (matching ADM Taxas style) */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setComandaOrder(order)}
                            title="Ver / Imprimir Comanda 80mm"
                            aria-label={`Ver ou imprimir comanda ${order.orderNumber}`}
                            className="w-[32px] h-[32px] rounded-[5px] bg-[#F8F2EA] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          <a
                            href={buildWhatsappConfirmLink(order)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir WhatsApp do cliente"
                            aria-label={`Enviar WhatsApp para ${order.customerName}`}
                            className="w-[32px] h-[32px] rounded-[5px] bg-[#EEF6F0] hover:bg-[#DFF0E3] text-[#1F8A4C] flex items-center justify-center transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>

                          {order.id && wf !== 'entregue' && wf !== 'cancelado' && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenNoticeOrderKey((prev) =>
                                  prev === orderKey ? null : orderKey
                                )
                              }
                              title="Avisos rápidos para o cliente"
                              aria-label={`Avisos rápidos para ${order.orderNumber}`}
                              aria-expanded={isNoticeOpen}
                              className={`relative w-[32px] h-[32px] rounded-[5px] flex items-center justify-center transition-colors ${
                                isNoticeOpen
                                  ? 'bg-[#2D1C15] text-[#FAF6EA]'
                                  : 'bg-[#F8F2EA] hover:bg-[#EFE7DC] text-[#3E482A]'
                              }`}
                            >
                              <BellRing className="w-3.5 h-3.5" />
                              {order.latestTeamNotice && !isNoticeOpen && (
                                <span
                                  aria-hidden="true"
                                  className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#3E482A]"
                                />
                              )}
                            </button>
                          )}

                          {isAdmin && order.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenCardMenuKey(null);
                                setConfirmCancelOrderId(null);
                                setConfirmDeleteOrderId((prev) =>
                                  prev === order.id ? null : order.id!
                                );
                              }}
                              title={`Apagar pedido ${order.orderNumber}`}
                              aria-label={`Apagar pedido ${order.orderNumber}`}
                              className={`w-[32px] h-[32px] rounded-[5px] flex items-center justify-center transition-colors ${
                                confirmDeleteOrderId === order.id
                                  ? 'bg-red-600 text-white'
                                  : 'bg-[#FEF2F2] hover:bg-red-100 text-[#991B1B]'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <div className="relative" data-order-menu-root="true">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenCardMenuKey((prev) =>
                                  prev === orderKey ? null : orderKey
                                )
                              }
                              title={`Mais opções para ${order.orderNumber}`}
                              aria-label={`Mais opções para ${order.orderNumber}`}
                              aria-expanded={isCardMenuOpen}
                              className={`w-[32px] h-[32px] rounded-[5px] border flex items-center justify-center transition-colors ${
                                isCardMenuOpen
                                  ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                                  : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#F6EFE6] text-[#5A4237]'
                              }`}
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>

                            {isCardMenuOpen && (
                              <div
                                className={`absolute right-0 z-30 w-48 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 shadow-[0_10px_28px_rgba(45,28,21,0.14)] py-1 text-xs ${
                                  openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
                                }`}
                              >
                                {!isTeamConfirmed && wf === 'recebido' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenCardMenuKey(null);
                                      void handleConfirmTeamOrder(order);
                                    }}
                                    className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                                  >
                                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                                    <span>Só confirmar (sem 80mm)</span>
                                  </button>
                                )}

                                {wf === 'entregue' && (
                                  <a
                                    href={buildPostDeliverySaveAppWhatsappLink(
                                      order,
                                      storeSettings
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => setOpenCardMenuKey(null)}
                                    className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                                  >
                                    <Smartphone className="w-3.5 h-3.5 text-[#3E482A]" />
                                    <span>Convidar a salvar app</span>
                                  </a>
                                )}

                                {order.id && wf !== 'entregue' && wf !== 'cancelado' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenCardMenuKey(null);
                                      setConfirmDeleteOrderId(null);
                                      setConfirmCancelOrderId(order.id!);
                                    }}
                                    className="w-full px-3 py-2 text-left text-red-700 hover:bg-red-50 flex items-center gap-2 font-medium"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Cancelar pedido</span>
                                  </button>
                                )}

                                {isAdmin && order.id && (
                                  <>
                                    <div className="my-1 border-t border-[#2D1C15]/8" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenCardMenuKey(null);
                                        setConfirmCancelOrderId(null);
                                        setConfirmDeleteOrderId(order.id!);
                                      }}
                                      className="w-full px-3 py-2 text-left text-red-700 hover:bg-red-50 flex items-center gap-2 font-medium"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Excluir pedido</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* On-Demand Quick Notices Drawer (Zero permanent clutter on every card) */}
                      {isNoticeOpen && order.id && wf !== 'entregue' && wf !== 'cancelado' && (
                        <QuickOrderNoticeBar
                          order={order}
                          storeSettings={storeSettings}
                          onNoticeSent={onSyncNeeded}
                          defaultExpanded
                        />
                      )}
                    </article>
                  );
                })}
              </div>

              {filteredOrders.length > visibleOrdersLimit && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setVisibleOrdersLimit((prev) => prev + 24)}
                    className="adm-btn adm-btn-secondary"
                  >
                    Mostrar mais ({filteredOrders.length - visibleOrdersLimit} restantes)
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Printable Comanda Digital Modal */}
      {comandaOrder &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Comanda digital ${comandaOrder.orderNumber}`}
            onClick={() => setComandaOrder(null)}
          >
            <div
              className="comanda-print-root w-full max-w-sm bg-white text-neutral-900 rounded-2xl p-5 space-y-3 shadow-2xl font-mono text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between border-b border-dashed border-neutral-400 pb-2">
                <div className="flex items-center gap-2">
                  <svg
                    viewBox="0 0 48 26"
                    fill="none"
                    aria-hidden="true"
                    className="w-7 h-4 text-neutral-900 shrink-0"
                  >
                    <path
                      d="M23 23C16 19 11 12 11 4C18 6 23 13 23 23Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M25 23C32 19 37 12 37 4C30 6 25 13 25 23Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div>
                    <h3 className="font-black text-base uppercase leading-tight">{storeSettings.storeName}</h3>
                    <p className="text-[11px]">COMANDA DIGITAL {comandaOrder.orderNumber}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setComandaOrder(null)}
                  aria-label="Fechar comanda digital"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-neutral-200 hover:bg-neutral-300 print:hidden"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            {comandaOrder.isTestOrder && (
              <div className="bg-neutral-900 text-white text-center font-black uppercase text-xs py-1.5 px-2 rounded border-2 border-dashed border-neutral-900">
                *** [TESTE] PEDIDO DE TREINAMENTO ***
                <span className="block text-[10px] font-bold">
                  NÃO FATURA · NÃO BAIXA ESTOQUE
                </span>
              </div>
            )}

            {comandaOrder.schedule?.isScheduled && (
              <pre className="whitespace-pre-wrap font-mono text-[11px] font-black leading-tight bg-neutral-100 border border-neutral-900 rounded-lg p-2 text-center">
                {comandaOrder.schedule.thermal80mmBlock}
              </pre>
            )}

            <div className="space-y-0.5">
              <p>
                <strong>Hora:</strong> {comandaOrder.createdAt} ({comandaOrder.source || 'online'})
              </p>
              <p>
                <strong>Cliente:</strong> {comandaOrder.customerName}
              </p>
              {comandaOrder.customerPhone && (
                <p>
                  <strong>Tel:</strong> {comandaOrder.customerPhone}
                </p>
              )}
              <p>
                <strong>Tipo:</strong>{' '}
                {comandaOrder.serviceType === 'entregar' ? 'ENTREGA' : 'RETIRADA NO LOCAL'}
              </p>
              {comandaOrder.serviceType === 'entregar' && (
                <p>
                  <strong>End:</strong> {comandaOrder.address.street}
                  {comandaOrder.address.number ? `, ${comandaOrder.address.number}` : ''}{' '}
                  {comandaOrder.address.complement} - {comandaOrder.address.neighborhood}
                </p>
              )}
              <p>
                <strong>Talher:</strong> {comandaOrder.cutlery === 'sim' ? 'SIM' : 'NÃO'}
              </p>
              {comandaOrder.dishes.length > 0 && (
                <p className="text-[10px]">
                  <strong>Embalagem:</strong> {STORE_INFO.packaging}
                </p>
              )}
            </div>

            <div className="border-t border-b border-dashed border-neutral-400 py-2 space-y-1.5">
              {comandaOrder.dishes.map((d, i) => {
                const info = getOrderFieldData(d);
                return (
                  <div key={i}>
                    <p className="font-bold">
                      1x {info.dishName} - {formatBRL(info.price)}
                    </p>
                    <p className="text-[11px]">
                      Arroz: {info.riceName} | Guarn: {info.garnishName}
                    </p>
                    {info.accompanimentsText && (
                      <p className="text-[11px]">Acomp: {info.accompanimentsText}</p>
                    )}
                    {info.notes && <p className="text-[11px] font-bold">OBS: {info.notes}</p>}
                  </div>
                );
              })}

              {[...(comandaOrder.portions || []), ...(comandaOrder.beverages || [])].map((p, i) => {
                const info = getPortionFieldData(p);
                return (
                  <p key={i}>
                    {info.quantity}x {info.name} - {formatBRL(info.price * info.quantity)}
                  </p>
                );
              })}
            </div>

            <div className="space-y-0.5 text-right">
              <p>Itens: {formatBRL(comandaOrder.itemsTotal)}</p>
              <p>
                Taxa entrega:{' '}
                {comandaOrder.deliveryFee > 0
                  ? formatBRL(comandaOrder.deliveryFee)
                  : comandaOrder.serviceType === 'retirar'
                    ? 'Retirada (R$ 0,00)'
                    : 'A informar'}
              </p>
              {comandaOrder.deliveryFeeSnapshotLabel && (
                <p className="text-[10px] text-neutral-600">
                  ({comandaOrder.deliveryFeeSnapshotLabel})
                </p>
              )}
              <p className="text-sm font-black">TOTAL: {formatBRL(comandaOrder.total)}</p>
              <p className="text-[11px]">
                Pagamento: {comandaOrder.paymentMethod.toUpperCase()}
                {comandaOrder.cardSubType ? ` (${comandaOrder.cardSubType.toUpperCase()})` : ''} •{' '}
                {comandaOrder.paymentConfirmed || comandaOrder.pixPaid
                  ? comandaOrder.pixVerificationStatus === 'confirmado_gateway'
                    ? 'CONFIRMADO VIA GATEWAY'
                    : comandaOrder.pixVerificationStatus === 'confirmado_comprovante'
                      ? 'CONFIRMADO VIA COMPROVANTE'
                      : 'CONFIRMADO'
                  : 'PENDENTE'}
              </p>
              {comandaOrder.paymentMethod === 'pix' &&
                (comandaOrder.pixEndToEndId || comandaOrder.pixGatewayPaymentId) && (
                  <p className="text-[10px] font-bold">
                    ID PIX: {comandaOrder.pixEndToEndId || comandaOrder.pixGatewayPaymentId}
                  </p>
                )}
              {comandaOrder.paymentMethod === 'dinheiro' && comandaOrder.needsChange && (
                <p className="text-[11px] font-bold">
                  Troco p/ R$ {comandaOrder.changeFor}
                  {typeof comandaOrder.changeAmount === 'number'
                    ? ` | Levar troco: ${formatBRL(comandaOrder.changeAmount)}`
                    : ''}
                </p>
              )}
              <p className="text-[10px] text-neutral-600">
                Status:{' '}
                {comandaOrder.confirmedByTeam || comandaOrder.workflowStatus !== 'recebido'
                  ? 'Confirmado pela equipe'
                  : comandaOrder.whatsappSent
                    ? 'WhatsApp aberto (aguardando confirmação)'
                    : 'Salvo aguardando envio'}
              </p>
            </div>

            <div className="pt-2 space-y-2 print:hidden">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 min-h-[44px] rounded-xl bg-neutral-900 text-white font-sans font-bold text-xs uppercase flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Comanda
                </button>
                <button
                  type="button"
                  onClick={() => setComandaOrder(null)}
                  className="px-4 min-h-[44px] rounded-xl bg-neutral-200 font-sans font-bold text-xs uppercase"
                >
                  Fechar
                </button>
              </div>
              {onOpenPrinterGuide && (
                <button
                  type="button"
                  onClick={() => {
                    setComandaOrder(null);
                    onOpenPrinterGuide();
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A] font-sans font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <HandHelping className="w-4 h-4" />
                  <span>Como conectar impressora 80mm?</span>
                </button>
              )}
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Batch 80mm Continuous Print Queue Modal */}
      {batchPrintOrders &&
        batchPrintOrders.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-start justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Impressão em lote de comandas 80mm"
            onClick={() => setBatchPrintOrders(null)}
          >
            <div
              className="comanda-print-root w-full max-w-sm bg-white text-neutral-900 rounded-2xl p-5 space-y-4 shadow-2xl font-mono text-xs my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="print:hidden flex items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                <div>
                  <h3 className="font-sans font-bold text-sm text-[#2D1C15] uppercase">
                    Fila de Impressão 80mm ({batchPrintOrders.length})
                  </h3>
                  <p className="font-sans text-[11px] text-[#6B4D3E]">
                    Comandas contínuas prontas para impressão térmica
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBatchPrintOrders(null)}
                  aria-label="Fechar fila de impressão"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[3px] bg-neutral-200 hover:bg-neutral-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            <div className="print:hidden space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 min-h-[44px] rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-sans font-bold text-xs uppercase flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Todas ({batchPrintOrders.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBatchPrintOrders(null)}
                  className="px-4 min-h-[44px] rounded-[3px] bg-neutral-200 font-sans font-bold text-xs uppercase"
                >
                  Fechar
                </button>
              </div>
              {onOpenPrinterGuide && (
                <button
                  type="button"
                  onClick={() => {
                    setBatchPrintOrders(null);
                    onOpenPrinterGuide();
                  }}
                  className="w-full min-h-[44px] rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A] font-sans font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <HandHelping className="w-4 h-4" />
                  <span>Como conectar impressora 80mm?</span>
                </button>
              )}
            </div>

            <div className="space-y-6">
              {batchPrintOrders.map((ord, ordIdx) => {
                const isLast = ordIdx === batchPrintOrders.length - 1;
                return (
                  <div
                    key={getOrderKey(ord)}
                    className={`space-y-2.5 pb-4 ${
                      isLast
                        ? ''
                        : 'border-b-2 border-dashed border-neutral-500 comanda-print-page-break'
                    }`}
                  >
                    <div className="flex items-start justify-between border-b border-dashed border-neutral-400 pb-2">
                      <div>
                        <h4 className="font-black text-sm uppercase leading-tight">
                          {storeSettings.storeName}
                        </h4>
                        <p className="text-[11px] font-bold">
                          COMANDA {ord.orderNumber} · {ord.createdAt}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase">
                        {ordIdx + 1}/{batchPrintOrders.length}
                      </span>
                    </div>

                    {ord.isTestOrder && (
                      <div className="bg-neutral-900 text-white text-center font-black uppercase text-[11px] py-1 px-2 rounded">
                        *** [TESTE] TREINAMENTO · NÃO FATURA ***
                      </div>
                    )}

                    {ord.schedule?.isScheduled && (
                      <pre className="whitespace-pre-wrap font-mono text-[11px] font-black leading-tight bg-neutral-100 border border-neutral-900 rounded p-2 text-center">
                        {ord.schedule.thermal80mmBlock}
                      </pre>
                    )}

                    <div className="space-y-0.5">
                      <p>
                        <strong>Cliente:</strong> {ord.customerName}
                        {ord.customerPhone ? ` (${ord.customerPhone})` : ''}
                      </p>
                      <p>
                        <strong>Atend.:</strong>{' '}
                        {ord.serviceType === 'entregar' ? 'ENTREGA' : 'RETIRADA'}
                      </p>
                      {ord.serviceType === 'entregar' && (
                        <>
                          <p>
                            <strong>End.:</strong> {ord.address.street}
                            {ord.address.number ? `, ${ord.address.number}` : ''}{' '}
                            {ord.address.complement} - {ord.address.neighborhood}
                          </p>
                          {(() => {
                            const matchedLoc =
                              (ord.locationId
                                ? deliveryLocations.find((l) => l.id === ord.locationId)
                                : undefined) ||
                              (ord.address.street
                                ? matchDeliveryLocations(
                                    deliveryLocations,
                                    ord.address.street,
                                    ord.zoneId && ord.zoneId !== 'outro'
                                      ? ord.zoneId
                                      : undefined
                                  ).exactMatch || undefined
                                : undefined);
                            const matchedZone =
                              (matchedLoc
                                ? deliveryZones.find((z) => z.id === matchedLoc.zoneId)
                                : undefined) ||
                              (ord.zoneId
                                ? deliveryZones.find((z) => z.id === ord.zoneId)
                                : undefined) ||
                              (ord.address.neighborhood
                                ? matchDeliveryZones(
                                    deliveryZones,
                                    ord.address.neighborhood
                                  ).exactMatch || undefined
                                : undefined);
                            const effMode = resolveEffectiveServiceMode(
                              matchedLoc,
                              matchedZone
                            );
                            const guidance = resolveCourierGuidance(matchedLoc, matchedZone);
                            if (effMode === 'normal' && !guidance) return null;
                            return (
                              <p className="text-[10px] font-bold">
                                <strong>Motoboy:</strong>{' '}
                                {effMode !== 'normal'
                                  ? `${DELIVERY_SERVICE_MODE_LABELS[effMode]}${guidance ? ' - ' : ''}`
                                  : ''}
                                {guidance}
                              </p>
                            );
                          })()}
                        </>
                      )}
                      <p>
                        <strong>Talher:</strong> {ord.cutlery === 'sim' ? 'SIM' : 'NÃO'}
                      </p>
                    </div>

                    <div className="border-t border-b border-dashed border-neutral-400 py-1.5 space-y-1">
                      {ord.dishes.map((d, i) => {
                        const info = getOrderFieldData(d);
                        return (
                          <div key={i}>
                            <p className="font-bold">
                              1x {info.dishName} - {formatBRL(info.price)}
                            </p>
                            <p className="text-[10px]">
                              Arroz: {info.riceName} | Guarn: {info.garnishName}
                            </p>
                            {info.accompanimentsText && (
                              <p className="text-[10px]">Acomp: {info.accompanimentsText}</p>
                            )}
                            {info.notes && (
                              <p className="text-[10px] font-bold uppercase">OBS: {info.notes}</p>
                            )}
                          </div>
                        );
                      })}
                      {[...(ord.portions || []), ...(ord.beverages || [])].map((p, i) => {
                        const info = getPortionFieldData(p);
                        return (
                          <p key={i}>
                            {info.quantity}x {info.name} - {formatBRL(info.price * info.quantity)}
                          </p>
                        );
                      })}
                    </div>

                    <div className="text-right space-y-0.5">
                      <p className="text-xs font-black">TOTAL: {formatBRL(ord.total)}</p>
                      <p className="text-[10px]">
                        {ord.paymentMethod.toUpperCase()}
                        {ord.cardSubType ? ` (${ord.cardSubType.toUpperCase()})` : ''} •{' '}
                        {ord.paymentConfirmed || ord.pixPaid ? 'PGTO OK' : 'PENDENTE'}
                      </p>
                      {ord.paymentMethod === 'dinheiro' && ord.needsChange && (
                        <p className="text-[10px] font-bold">
                          Troco p/ R$ {ord.changeFor}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* New Quick WhatsApp / Balcão Order Modal */}
      {showNewOrderModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#2D1C15]/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Nova comanda WhatsApp ou Balcão"
            onClick={() => {
              if (!savingOrder) setShowNewOrderModal(false);
            }}
          >
            <form
              onSubmit={handleCreateQuickOrder}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-4 space-y-4 max-h-[92dvh] overflow-y-auto text-[#2D1C15] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#2D1C15]/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#3E482A]" />
                  <h3 className="font-brand-impact text-xl text-[#2D1C15] uppercase">
                    Nova Comanda (WhatsApp / Balcão)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  aria-label="Fechar modal nova comanda"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

            {/* Source & Customer */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="block text-[#6B4D3E] font-bold mb-1">Canal</label>
                <select
                  value={qSource}
                  onChange={(e) => setQSource(e.target.value as OrderSource)}
                  className="w-full rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-3 py-2.5 text-[#2D1C15]"
                >
                  <option value="whatsapp">Atendimento WhatsApp</option>
                  <option value="balcao">Balcão / Presencial</option>
                </select>
              </div>
              <div>
                <label className="block text-[#6B4D3E] font-bold mb-1">Nome do Cliente *</label>
                <input
                  required
                  type="text"
                  value={qName}
                  onChange={(e) => setQName(e.target.value)}
                  placeholder="Nome completo"
                  className="w-full rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-3 py-2.5 text-[#2D1C15]"
                />
              </div>
              <div>
                <label className="block text-[#6B4D3E] font-bold mb-1">WhatsApp / Tel</label>
                <input
                  type="tel"
                  value={qPhone}
                  onChange={(e) => setQPhone(e.target.value)}
                  placeholder="(21) 99999-9999"
                  className="w-full rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-3 py-2.5 text-[#2D1C15] font-price"
                />
              </div>
            </div>

            {/* Recurring Customer 1-Tap Autofill Suggestions */}
            {recurringCustomerMatches.length > 0 && (
              <div className="rounded-lg bg-[#EEF3EB]/80 border border-[#3E482A]/25 px-3 py-2 space-y-1.5 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Cliente recorrente encontrado (1 toque preenche endereço):</span>
                </p>
                <div className="divide-y divide-[#3E482A]/12">
                  {recurringCustomerMatches.map((match) => (
                    <button
                      key={match.id || match.orderNumber}
                      type="button"
                      onClick={() => applyRecurringCustomer(match)}
                      className="w-full min-h-[40px] py-1.5 text-left flex items-center justify-between gap-2 hover:text-[#3E482A] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#2D1C15] truncate">
                          {match.customerName}
                          {match.customerPhone ? (
                            <span className="font-price font-normal text-[#55643A]">
                              {' '}· {match.customerPhone}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-[#6B4D3E] truncate">
                          {match.serviceType === 'retirar'
                            ? 'Retirada no balcão'
                            : `${match.address?.neighborhood || 'Bairro'} — ${match.address?.street || ''} ${match.address?.number || ''}`}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase text-[#3E482A] shrink-0">
                        Preencher
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Dish Builder */}
            <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2.5 text-xs">
              <p className="font-bold text-[#2D1C15] uppercase tracking-wider">Montar e Adicionar Prato</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={selDishId}
                  onChange={(e) => setSelDishId(e.target.value)}
                  className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                >
                  {activeDishes.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({formatBRL(d.price)})
                    </option>
                  ))}
                </select>
                <select
                  value={selRiceId}
                  onChange={(e) => setSelRiceId(e.target.value)}
                  className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                >
                  {RICE_OPTIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <select
                  value={selGarnishId}
                  onChange={(e) => setSelGarnishId(e.target.value)}
                  className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                >
                  {GARNISH_OPTIONS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-3">
                  {ACCOMPANIMENT_OPTIONS.map((a) => (
                    <label key={a.id} className="inline-flex items-center gap-1.5 text-[#2D1C15]">
                      <input
                        type="checkbox"
                        checked={selAccIds.includes(a.id)}
                        onChange={() =>
                          setSelAccIds((prev) =>
                            prev.includes(a.id)
                              ? prev.filter((x) => x !== a.id)
                              : [...prev, a.id]
                          )
                        }
                        className="accent-[#3E482A]"
                      />
                      <span>{a.name}</span>
                    </label>
                  ))}
                </div>
                <input
                  type="text"
                  value={selDishNotes}
                  onChange={(e) => setSelDishNotes(e.target.value)}
                  placeholder="Obs do prato..."
                  className="flex-1 min-w-[140px] rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 px-2.5 py-1.5 text-[#2D1C15]"
                />
                <button
                  type="button"
                  onClick={handleAddQuickDish}
                  className="px-3 py-1.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-semibold uppercase tracking-wider hover:brightness-110"
                >
                  + Prato
                </button>
              </div>

              {qDishes.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-[#2D1C15]/10">
                  {qDishes.map((d) => (
                    <div key={d.uid} className="flex items-center justify-between text-[#3E482A] font-semibold">
                      <span>
                        1x {d.dish.name} ({d.rice.name}, {d.garnish.name})
                      </span>
                      <button
                        type="button"
                        onClick={() => setQDishes((prev) => prev.filter((x) => x.uid !== d.uid))}
                        className="text-red-700 font-bold"
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Portions & Beverages */}
            <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2 text-xs">
              <p className="font-bold text-[#2D1C15] uppercase tracking-wider">Porções & Bebidas</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                {activePortions.map((item) => {
                  const qty = qPortions.find((p) => p.item.id === item.id)?.quantity || 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between bg-[#FFFFFF] rounded-lg px-2.5 py-1.5 border border-[#2D1C15]/10"
                    >
                      <span className="truncate pr-2 text-[#2D1C15]">
                        {item.name} (<span className="font-price">{formatBRL(item.price)}</span>)
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQuickPortionDelta(item, -1)}
                          className="w-6 h-6 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] font-bold"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-price font-bold text-[#2D1C15]">{qty}</span>
                        <button
                          type="button"
                          onClick={() => handleQuickPortionDelta(item, 1)}
                          className="w-6 h-6 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Delivery & Payment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="space-y-2">
                <label className="block text-[#6B4D3E] font-bold">Atendimento</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQService('entregar')}
                    className={`py-2 rounded-[3px] font-semibold uppercase tracking-wider ${
                      qService === 'entregar'
                        ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                        : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12'
                    }`}
                  >
                    Entregar
                  </button>
                  <button
                    type="button"
                    onClick={() => setQService('retirar')}
                    className={`py-2 rounded-[3px] font-semibold uppercase tracking-wider ${
                      qService === 'retirar'
                        ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                        : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12'
                    }`}
                  >
                    Retirar
                  </button>
                </div>

                {qService === 'entregar' && (
                  <div className="space-y-1.5">
                    <select
                      value={qZoneId}
                      onChange={(e) => {
                        const zid = e.target.value;
                        setQZoneId(zid);
                        setQLocationId('');
                        const z = activeZones.find((item) => item.id === zid);
                        if (z) setQNeighborhood(z.neighborhood);
                      }}
                      className="w-full rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                    >
                      <option value="">Selecione o bairro (ou endereço não cadastrado)</option>
                      {activeZones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.neighborhood} ({z.fee > 0 ? formatBRL(z.fee) : 'A definir'})
                        </option>
                      ))}
                    </select>
                    {zoneLocations.length > 0 && (
                      <select
                        value={qLocationId}
                        onChange={(e) => {
                          const lid = e.target.value;
                          setQLocationId(lid);
                          const loc = zoneLocations.find((l) => l.id === lid);
                          if (loc) setQStreet(loc.name);
                        }}
                        className="w-full rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                      >
                        <option value="">Logradouro cadastrado (opcional)...</option>
                        {zoneLocations.map((loc) => {
                          const parentZone = activeZones.find((z) => z.id === qZoneId);
                          const eff = computeEffectiveFee(loc, parentZone);
                          return (
                            <option key={loc.id} value={loc.id}>
                              {loc.name}
                              {loc.reference ? ` (${loc.reference})` : ''} — {eff > 0 ? formatBRL(eff) : 'A definir'}
                            </option>
                          );
                        })}
                      </select>
                    )}
                    <input
                      required
                      type="text"
                      value={qStreet}
                      onChange={(e) => setQStreet(e.target.value)}
                      placeholder="Endereço (Rua/Av/Beco) *"
                      className="w-full rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={qNumber}
                        onChange={(e) => setQNumber(e.target.value)}
                        placeholder="Número"
                        className="rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                      />
                      <input
                        type="text"
                        value={qNeighborhood}
                        onChange={(e) => setQNeighborhood(e.target.value)}
                        placeholder="Bairro"
                        className="rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-2.5 py-2 text-[#2D1C15]"
                      />
                    </div>
                    {qSelectedLocation?.subSectors &&
                      qSelectedLocation.subSectors.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {qSelectedLocation.subSectors.map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() =>
                                setQComplement((prev) => (prev === sub ? '' : sub))
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                qComplement === sub
                                  ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                  : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15'
                              }`}
                            >
                              {sub}
                            </button>
                          ))}
                        </div>
                      )}
                    <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg p-2 space-y-1.5">
                      {qMatchedCustomerBenefit && (
                        <p className="text-[11px] font-bold text-[#3E482A]">
                          Benefício cadastrado: {qMatchedCustomerBenefit.customerName} (
                          {qMatchedCustomerBenefit.mode === 'isento'
                            ? 'Taxa Isenta'
                            : formatBRL(qMatchedCustomerBenefit.value)}
                          )
                        </p>
                      )}
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2D1C15] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={qWaiveFee}
                          onChange={(e) => {
                            setQWaiveFee(e.target.checked);
                            if (e.target.checked) setQCustomFeeStr('');
                          }}
                          className="accent-[#3E482A]"
                        />
                        <span>Desativar taxa neste pedido (Isento R$ 0,00)</span>
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          disabled={qWaiveFee}
                          value={qCustomFeeStr}
                          onChange={(e) => setQCustomFeeStr(e.target.value)}
                          placeholder="Taxa manual (R$)"
                          className="rounded bg-[#FFFFFF] border border-[#2D1C15]/15 px-2 py-1 text-[11px] text-[#2D1C15] font-price disabled:opacity-50"
                        />
                        <input
                          type="text"
                          inputMode="decimal"
                          value={qManualDiscountStr}
                          onChange={(e) => setQManualDiscountStr(e.target.value)}
                          placeholder="Desconto (R$)"
                          className="rounded bg-[#FFFFFF] border border-[#2D1C15]/15 px-2 py-1 text-[11px] text-[#2D1C15] font-price"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-[#6B4D3E] font-bold">Pagamento & Talher</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['pix', 'dinheiro', 'cartao'] as const).map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setQPayment(pm)}
                      className={`py-2 rounded-[3px] font-semibold uppercase tracking-wider ${
                        qPayment === pm
                          ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                          : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12'
                      }`}
                    >
                      {pm}
                    </button>
                  ))}
                </div>

                {qPayment === 'dinheiro' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-[#2D1C15]">
                        <input
                          type="checkbox"
                          checked={qNeedsChange}
                          onChange={(e) => setQNeedsChange(e.target.checked)}
                          className="accent-[#3E482A]"
                        />
                        <span>Troco?</span>
                      </label>
                      {qNeedsChange && (
                        <input
                          type="text"
                          value={qChangeFor}
                          onChange={(e) => setQChangeFor(e.target.value)}
                          placeholder="Troco p/ R$"
                          className="flex-1 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 px-2.5 py-1.5 text-[#2D1C15] font-price"
                        />
                      )}
                    </div>
                    {qNeedsChange && (() => {
                      const tot = qPricing.totalDue;
                      const parsed = Number(
                        String(qChangeFor || '')
                          .replace(/[^\d.,]/g, '')
                          .replace(',', '.')
                      );
                      if (!qChangeFor.trim() || !Number.isFinite(parsed) || parsed <= 0) {
                        return (
                          <p className="text-[11px] text-[#6B4D3E]">
                            Informe o valor para troco (mínimo {formatBRL(tot)}).
                          </p>
                        );
                      }
                      if (parsed < tot) {
                        return (
                          <p className="text-[11px] text-red-700 font-bold">
                            Valor inferior ao total ({formatBRL(tot)}).
                          </p>
                        );
                      }
                      return (
                        <p className="text-[11px] text-[#3E482A] font-bold">
                          Troco a levar: {formatBRL(Math.round((parsed - tot) * 100) / 100)}
                        </p>
                      );
                    })()}
                  </div>
                )}

                {qPayment === 'cartao' && (
                  <div className="grid grid-cols-3 gap-1">
                    {(['credito', 'debito', 'voucher'] as const).map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setQCardSubType(sub)}
                        className={`py-1.5 rounded-[3px] text-[11px] font-semibold uppercase ${
                          qCardSubType === sub
                            ? 'bg-[#3E482A] text-[#FAF6EA]'
                            : 'bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1 text-[#2D1C15]">
                  <span className="font-bold">Talher:</span>
                  <button
                    type="button"
                    onClick={() => setQCutlery('sim')}
                    className={`px-3 py-1 rounded-[3px] font-semibold ${
                      qCutlery === 'sim'
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]'
                    }`}
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setQCutlery('nao')}
                    className={`px-3 py-1 rounded-[3px] font-semibold ${
                      qCutlery === 'nao'
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]'
                    }`}
                  >
                    Não
                  </button>
                </div>

                <div className="pt-2 border-t border-[#2D1C15]/10 space-y-0.5">
                  {qPricing.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-[#3E482A] font-semibold">
                      <span>Desconto aplicado:</span>
                      <span className="font-price">-{formatBRL(qPricing.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B4D3E]">
                      Total{qService === 'entregar' ? ` (taxa ${formatBRL(qDeliveryFee)})` : ''}:
                    </span>
                    <span className="font-price font-bold text-xl text-[#2D1C15]">
                      {formatBRL(qPricing.totalDue)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                savingOrder ||
                !qName.trim() ||
                (qDishes.length === 0 && qPortions.length === 0) ||
                (qPayment === 'dinheiro' &&
                  qNeedsChange &&
                  (() => {
                    const tot = qPricing.totalDue;
                    const parsed = Number(
                      String(qChangeFor || '')
                        .replace(/[^\d.,]/g, '')
                        .replace(',', '.')
                    );
                    return !Number.isFinite(parsed) || parsed < tot;
                  })())
              }
              className="btn-quiet-primary w-full min-h-[48px] disabled:opacity-45 font-brand-sans text-sm"
            >
              {savingOrder ? 'Lançando Comanda...' : 'Lançar Comanda na Fila & Cozinha'}
            </button>
            </form>
          </div>,
          document.body
        )}

      {/* Calibrated 80mm Thermal Printer Test Ticket Modal */}
      {showTestPrintModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Teste de calibração da impressora térmica 80mm"
            onClick={() => setShowTestPrintModal(false)}
          >
            <div
              className="comanda-print-root w-full max-w-sm bg-white text-neutral-900 rounded-2xl p-5 space-y-3 shadow-2xl font-mono text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center border-b border-dashed border-neutral-500 pb-2 space-y-0.5">
                <p className="font-black text-sm uppercase">{storeSettings.storeName}</p>
                <p className="font-bold text-[11px]">TESTE DE IMPRESSORA TÉRMICA 80mm</p>
                <p className="text-[10px]">
                  {new Date().toLocaleDateString('pt-BR')} ·{' '}
                  {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <div className="space-y-1 text-[11px] leading-snug">
                <p className="font-black text-center tracking-tight">
                  |========= LARGURA 80mm =========|
                </p>
                <p>
                  <strong>Contraste Negrito:</strong> OK — LEITURA NÍTIDA
                </p>
                <p>Contraste Normal: 0123456789 ABCDEFG</p>
                <p className="font-black bg-neutral-900 text-white px-2 py-1 text-center">
                  DESTAQUE EXCEÇÃO: SEM FEIJÃO / TROCO
                </p>
                <p className="text-[10px] pt-1">
                  Se as bordas &ldquo;|&rdquo; acima saíram inteiras sem corte e o texto está escuro,
                  sua impressora 80mm está calibrada e pronta para o pico!
                </p>
              </div>

              <div className="border-t border-dashed border-neutral-500 pt-2 text-center text-[10px]">
                Margens recomendadas: NENHUMA · Cabeçalho/Rodapé: DESMARCADO
              </div>

              <div className="pt-2 space-y-2 print:hidden">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 min-h-[44px] rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-sans font-bold text-xs uppercase flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir Teste Agora</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTestPrintModal(false)}
                    className="px-4 min-h-[44px] rounded-[3px] bg-neutral-200 font-sans font-bold text-xs uppercase"
                  >
                    Fechar
                  </button>
                </div>
                {onOpenPrinterGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTestPrintModal(false);
                      onOpenPrinterGuide();
                    }}
                    className="w-full min-h-[44px] rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A] font-sans font-semibold text-xs flex items-center justify-center gap-1.5"
                  >
                    <HandHelping className="w-4 h-4" />
                    <span>Abrir Passo a Passo da Impressora</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      <BatchRouteDispatchModal
        isOpen={showBatchDispatchModal}
        orders={
          selectedBatchDeliveryOrders.length > 0
            ? selectedBatchDeliveryOrders
            : readyDeliveryOrders
        }
        couriers={couriers}
        menuItems={menuItems}
        storeSettings={storeSettings}
        onClose={() => setShowBatchDispatchModal(false)}
        onDispatched={(count, courierName) => {
          setSelectedOrderKeys([]);
          setBatchRouteFeedback(
            `Rota com ${count} ${count === 1 ? 'entrega' : 'entregas'} despachada para ${courierName}!`
          );
        }}
        onSyncNeeded={onSyncNeeded}
      />

      {isAdmin && (
        <ResetFirstSaleModal
          isOpen={showResetFirstSaleModal}
          ordersCount={orders.length}
          currentUser={currentUser}
          onConnectGoogle={onConnectGoogle}
          onClose={() => setShowResetFirstSaleModal(false)}
          onCompleted={(summary) => {
            setSelectedOrderKeys([]);
            setConfirmDeleteSelected(false);
            setDeleteNeedsGoogleAuth(false);
            setCancelFeedback(summary);
          }}
        />
      )}
    </div>
  );
};

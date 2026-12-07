import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CalendarClock,
  Check,
  ChefHat,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  CupSoda,
  Eye,
  Flame,
  History,
  MessageCircle,
  PackageCheck,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AssembledDish,
  CompletedOrder,
  MenuItemRecord,
  OrderWorkflowStatus,
  SelectedPortion,
} from '../../types/order';
import {
  deductStockForOrderIfNeeded,
  restoreStockForCancelledOrderIfNeeded,
  updateMenuItemShiftStock,
  updateOrderWorkflow,
} from '../../services/firestoreService';
import {
  LOW_STOCK_THRESHOLD,
  StockShift,
  getActiveStorefrontShift,
  getShiftLabel,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import { VerticalOverflowMenu } from './PortalReadingBar';
import { KitchenOpeningAndZeroWasteBar } from './NordicEntityUpgradesWidgets';
import {
  getTodayDateKey,
  normalizeWhatsappDigitsForWaMe,
} from '../../data/catalog';
import {
  ShiftStockEventRecord,
  buildShiftQuotaRecommendations,
} from '../../utils/shiftStockEventsLog';

const KDS_COUNTER_MODE_KEY = 'fs_kds_counter_mode_v1';
const KDS_OVERDUE_SOUND_KEY = 'fs_kds_overdue_sound_v1';
const KDS_RESTOCK_SOUND_KEY = 'fs_kds_restock_sound_v1';
const KDS_PREP11H_STORAGE_PREFIX = 'fs_kds_prep11h_v1_';
const KDS_CLOSING_SENT_PREFIX = 'fs_kds_closing_sent_v1_';
const OVERDUE_THRESHOLD_MINUTES = 20;
const OVERDUE_REPEAT_COOLDOWN_MS = 5 * 60 * 1000;

const WEEKDAY_NAMES_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export interface KdsRestockAlert {
  id: string;
  itemId: string;
  itemName: string;
  category: MenuItemRecord['category'];
  newQuantity?: number;
  reason: 'reativado' | 'reabastecido';
  detectedAtMs: number;
}

interface KitchenPanelTabProps {
  orders: CompletedOrder[];
  menuItems?: MenuItemRecord[];
  storeName?: string;
  directorWhatsappDigits?: string;
  restockAlerts?: KdsRestockAlert[];
  shiftStockEvents?: ShiftStockEventRecord[];
  onDismissRestockAlert?: (alertId: string) => void;
  onClearRestockAlerts?: () => void;
  onClearShiftStockEvents?: () => void;
  onNotifyItemReactivated?: (itemName: string, detail?: string) => void;
  onOpenCatalog?: () => void;
  onSyncNeeded: () => void;
}

function readBoolStorage(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function playDiscreetOverdueChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.09, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Discreet two-note warm kitchen bell (A5 -> E5)
    playTone(880, 0, 0.22);
    playTone(659.25, 0.24, 0.28);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 700);
  } catch {
    // Web Audio blocked or unavailable
  }
}

function playDiscreetRestockChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.085, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Distinct ascending 3-note chime (C5 -> E5 -> G5) signaling item back in stock
    playTone(523.25, 0, 0.16);
    playTone(659.25, 0.14, 0.16);
    playTone(783.99, 0.28, 0.28);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 750);
  } catch {
    // Web Audio blocked or unavailable
  }
}

function formatCategoryBadge(category: MenuItemRecord['category']): string {
  if (category === 'prato') return 'Almoço';
  if (category === 'bebida') return 'Bebida';
  return 'Porção';
}

function parseDishSummary(d: unknown): {
  dishName: string;
  riceName: string;
  garnishName: string;
  accompaniments: string[];
  notes: string;
} {
  const rec = d as Record<string, unknown>;
  if (rec.dish && typeof rec.dish === 'object') {
    const assembled = d as AssembledDish;
    return {
      dishName: assembled.dish.name,
      riceName: assembled.rice?.name || '',
      garnishName: assembled.garnish?.name || '',
      accompaniments: (assembled.accompaniments || []).map((a) => a.name),
      notes: assembled.notes || '',
    };
  }
  return {
    dishName: String(rec.dishName || 'Prato'),
    riceName: String(rec.riceName || ''),
    garnishName: String(rec.garnishName || ''),
    accompaniments: Array.isArray(rec.accompaniments) ? (rec.accompaniments as string[]) : [],
    notes: String(rec.notes || ''),
  };
}

function parsePortionSummary(p: unknown): { name: string; quantity: number } {
  const rec = p as Record<string, unknown>;
  if (rec.item && typeof rec.item === 'object') {
    const sp = p as SelectedPortion;
    return { name: sp.item.name, quantity: sp.quantity };
  }
  return { name: String(rec.name || 'Porção'), quantity: Number(rec.quantity || 1) };
}

export const KitchenPanelTab: React.FC<KitchenPanelTabProps> = ({
  orders,
  menuItems = [],
  storeName = 'Farofa Suburbana',
  directorWhatsappDigits = '',
  restockAlerts = [],
  shiftStockEvents = [],
  onDismissRestockAlert,
  onClearRestockAlerts,
  onClearShiftStockEvents,
  onNotifyItemReactivated,
  onOpenCatalog,
  onSyncNeeded,
}) => {
  const [closingCopied, setClosingCopied] = useState(false);
  const [counterMode, setCounterMode] = useState<boolean>(() =>
    readBoolStorage(KDS_COUNTER_MODE_KEY, false)
  );
  const [overdueSoundEnabled, setOverdueSoundEnabled] = useState<boolean>(() =>
    readBoolStorage(KDS_OVERDUE_SOUND_KEY, true)
  );
  const [restockSoundEnabled, setRestockSoundEnabled] = useState<boolean>(() =>
    readBoolStorage(KDS_RESTOCK_SOUND_KEY, true)
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [selectedStockShift, setSelectedStockShift] = useState<StockShift>(() =>
    getActiveStorefrontShift()
  );
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [stockFeedback, setStockFeedback] = useState<string | null>(null);
  const [kdsSubView, setKdsSubView] = useState<string>('kds-quadro');
  const todayKey = getTodayDateKey();
  const [prep11hDoneMap, setPrep11hDoneMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`${KDS_PREP11H_STORAGE_PREFIX}${todayKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const [closingSentToday, setClosingSentToday] = useState<boolean>(() =>
    readBoolStorage(`${KDS_CLOSING_SENT_PREFIX}${todayKey}`, false)
  );
  const lastAlertedMapRef = useRef<Map<string, number>>(new Map());
  const announcedRestockIdsRef = useRef<Set<string>>(new Set());

  const markClosingSentToday = () => {
    setClosingSentToday(true);
    try {
      localStorage.setItem(`${KDS_CLOSING_SENT_PREFIX}${todayKey}`, 'true');
    } catch {
      // ignore storage errors
    }
  };

  const togglePrep11hCheck = (checkId: string) => {
    setPrep11hDoneMap((prev) => {
      const next = { ...prev, [checkId]: !prev[checkId] };
      try {
        localStorage.setItem(`${KDS_PREP11H_STORAGE_PREFIX}${todayKey}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Compute 11h00 Pre-Prep Targets from the last 2 occurrences of today's weekday (or 14d fallback)
  const weekdayPrepPlan = useMemo(() => {
    const now = new Date();
    const weekdayIdx = now.getDay();
    const weekdayName = WEEKDAY_NAMES_PT[weekdayIdx];
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const fourteenDaysAgo = startOfToday - 14 * 24 * 60 * 60 * 1000;

    const validHistory = orders.filter(
      (o) => !o.isTestOrder && o.workflowStatus !== 'cancelado'
    );

    const resolveOrderMs = (o: CompletedOrder): number | null => {
      if (typeof o.createdAtMs === 'number' && Number.isFinite(o.createdAtMs)) {
        return o.createdAtMs;
      }
      if (o.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(o.dateKey)) {
        const [y, m, d] = o.dateKey.split('-').map(Number);
        return new Date(y, m - 1, d, 12, 0, 0).getTime();
      }
      return null;
    };

    const sameWeekdayDates = new Set<string>();
    const sameWeekdayOrders: CompletedOrder[] = [];
    const fallbackDates = new Set<string>();
    const fallbackOrders: CompletedOrder[] = [];

    validHistory.forEach((o) => {
      const ms = resolveOrderMs(o);
      if (ms === null || ms < fourteenDaysAgo || ms >= startOfToday) return;
      const dt = new Date(ms);
      const dk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      fallbackDates.add(dk);
      fallbackOrders.push(o);
      if (dt.getDay() === weekdayIdx) {
        sameWeekdayDates.add(dk);
        sameWeekdayOrders.push(o);
      }
    });

    const usingSameWeekday = sameWeekdayDates.size > 0;
    const sampleOrders = usingSameWeekday ? sameWeekdayOrders : fallbackOrders;
    const sampleDaysCount = Math.max(
      1,
      usingSameWeekday ? sameWeekdayDates.size : fallbackDates.size
    );

    const proteinTotals = new Map<string, number>();
    const beverageTotals = new Map<string, number>();
    let totalDishes = 0;
    let totalBeverages = 0;

    sampleOrders.forEach((ord) => {
      (ord.dishes || []).forEach((d) => {
        const info = parseDishSummary(d);
        totalDishes += 1;
        proteinTotals.set(info.dishName, (proteinTotals.get(info.dishName) || 0) + 1);
      });

      let sawBevInPortions = false;
      (ord.portions || []).forEach((p) => {
        const cat = String(p.item?.category || '').toLowerCase();
        const name = p.item?.name || 'Bebida';
        const isBev =
          cat === 'bebidas' ||
          cat === 'bebida' ||
          /\b(coca|guaran[aá]|fanta|sprite|suco|refri|[aá]gua|h2oh|matte|lata|600ml|2l)\b/i.test(
            name
          );
        if (isBev) {
          sawBevInPortions = true;
          const q = Math.max(1, Number(p.quantity) || 1);
          totalBeverages += q;
          beverageTotals.set(name, (beverageTotals.get(name) || 0) + q);
        }
      });

      if (!sawBevInPortions && Array.isArray(ord.beverages)) {
        ord.beverages.forEach((b) => {
          const name = b.item?.name || 'Bebida';
          const q = Math.max(1, Number(b.quantity) || 1);
          totalBeverages += q;
          beverageTotals.set(name, (beverageTotals.get(name) || 0) + q);
        });
      }
    });

    const topProteins = Array.from(proteinTotals.entries())
      .map(([name, sum]) => ({
        id: `prot-${name.toLowerCase()}`,
        name,
        targetQty: Math.max(2, Math.ceil((sum / sampleDaysCount) * 1.1)),
      }))
      .sort((a, b) => b.targetQty - a.targetQty)
      .slice(0, 4);

    const topBeverages = Array.from(beverageTotals.entries())
      .map(([name, sum]) => ({
        id: `bev-${name.toLowerCase()}`,
        name,
        targetQty: Math.max(4, Math.ceil((sum / sampleDaysCount) * 1.15)),
      }))
      .sort((a, b) => b.targetQty - a.targetQty)
      .slice(0, 3);

    return {
      weekdayName,
      basisLabel: usingSameWeekday
        ? `Média das últimas ${sameWeekdayDates.size} ${weekdayName}(s)`
        : fallbackDates.size > 0
          ? `Base: média dos últimos ${fallbackDates.size} dia(s)`
          : 'Base inicial sugerida (sem histórico anterior)',
      totalProteinsTarget:
        totalDishes > 0 ? Math.max(10, Math.ceil((totalDishes / sampleDaysCount) * 1.1)) : 20,
      totalBeveragesTarget:
        totalBeverages > 0
          ? Math.max(8, Math.ceil((totalBeverages / sampleDaysCount) * 1.15))
          : 15,
      topProteins,
      topBeverages,
    };
  }, [orders]);

  const shiftQuotaRecommendations = useMemo(
    () => buildShiftQuotaRecommendations(shiftStockEvents),
    [shiftStockEvents]
  );

  const closingSummaryData = useMemo(() => {
    const [yyyy, mm, dd] = todayKey.split('-');
    const dateBr = yyyy && mm && dd ? `${dd}/${mm}/${yyyy}` : todayKey;
    const stockoutCount = shiftStockEvents.filter((e) => e.eventType === 'esgotou').length;
    const pausedCount = shiftStockEvents.filter((e) => e.eventType === 'pausado').length;
    const restockCount = shiftStockEvents.filter(
      (e) => e.eventType === 'reabastecido' || e.eventType === 'reativado'
    ).length;
    const todayOrdersCount = orders.filter((o) => {
      if (o.workflowStatus === 'cancelado') return false;
      const d = new Date(o.createdAtMs || 0);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return key === todayKey;
    }).length;

    const lines: string[] = [
      `*FECHAMENTO DE TURNO · ${storeName.toUpperCase()}*`,
      `Data: ${dateBr} (${WEEKDAY_NAMES_PT[new Date().getDay()]}) · Turno: ${getShiftLabel(selectedStockShift)}`,
      `Pedidos contabilizados hoje: ${todayOrdersCount}`,
      '',
    ];

    if (shiftStockEvents.length === 0) {
      lines.push('Turno encerrado sem rupturas, pausas ou falta de estoque registradas.');
    } else {
      lines.push(
        `Resumo de Estoque: ${stockoutCount} esgotamento(s) · ${pausedCount} pausa(s) · ${restockCount} reposição(ões)`
      );
      if (shiftQuotaRecommendations.length > 0) {
        lines.push('');
        lines.push('*COTAS SUGERIDAS PARA AMANHÃ:*');
        shiftQuotaRecommendations.forEach((rec) => {
          const extraTxt =
            rec.suggestedExtraUnits > 0
              ? ` (+${rec.suggestedExtraUnits} un.)`
              : '';
          lines.push(`• ${rec.itemName}${extraTxt}: ${rec.summaryText}`);
        });
      }
      lines.push('');
      lines.push('*LINHA DO TEMPO DO TURNO:*');
      shiftStockEvents.slice(0, 20).forEach((ev) => {
        const label =
          ev.eventType === 'esgotou'
            ? 'ESGOTOU'
            : ev.eventType === 'pausado'
              ? 'PAUSADO'
              : ev.eventType === 'reabastecido'
                ? 'REABASTECIDO'
                : 'REATIVADO';
        const qtyTxt =
          typeof ev.quantityAfter === 'number' ? ` (${ev.quantityAfter} un.)` : '';
        lines.push(`• ${ev.timeLabel} · [${label}] ${ev.itemName}${qtyTxt}`);
      });
    }

    const closingWhatsappText = lines.join('\n');
    const waDigits = normalizeWhatsappDigitsForWaMe(directorWhatsappDigits);
    const directorWaUrl = waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(closingWhatsappText)}`
      : `https://wa.me/?text=${encodeURIComponent(closingWhatsappText)}`;

    return {
      stockoutCount,
      pausedCount,
      restockCount,
      todayOrdersCount,
      closingWhatsappText,
      directorWaUrl,
    };
  }, [
    todayKey,
    shiftStockEvents,
    orders,
    storeName,
    selectedStockShift,
    shiftQuotaRecommendations,
    directorWhatsappDigits,
  ]);

  const nowDate = new Date(nowMs);
  const isPastClosingReminderTime =
    nowDate.getHours() > 14 || (nowDate.getHours() === 14 && nowDate.getMinutes() >= 30);
  const showEndOfShiftReminder =
    isPastClosingReminderTime &&
    !closingSentToday &&
    (closingSummaryData.stockoutCount > 0 || closingSummaryData.pausedCount > 0);

  // Play optional ascending chime whenever a newly synchronized restock alert arrives
  useEffect(() => {
    if (restockAlerts.length === 0) return;
    let hasNewAlert = false;
    restockAlerts.forEach((alert) => {
      if (!announcedRestockIdsRef.current.has(alert.id)) {
        announcedRestockIdsRef.current.add(alert.id);
        hasNewAlert = true;
      }
    });
    if (hasNewAlert && restockSoundEnabled) {
      playDiscreetRestockChime();
    }
  }, [restockAlerts, restockSoundEnabled]);

  const restockedItemNameSet = useMemo(() => {
    const set = new Set<string>();
    restockAlerts.forEach((a) => {
      set.add(a.itemName.trim().toLowerCase());
    });
    return set;
  }, [restockAlerts]);

  // Live 30s ticker so elapsed minutes and overdue alerts update automatically
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const toggleCounterMode = () => {
    setCounterMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(KDS_COUNTER_MODE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleOverdueSound = () => {
    setOverdueSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(KDS_OVERDUE_SOUND_KEY, String(next));
      } catch {
        // ignore
      }
      if (next) {
        playDiscreetOverdueChime();
      }
      return next;
    });
  };

  const toggleRestockSound = () => {
    setRestockSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(KDS_RESTOCK_SOUND_KEY, String(next));
      } catch {
        // ignore
      }
      if (next) {
        playDiscreetRestockChime();
      }
      return next;
    });
  };

  const activeKitchenOrders = useMemo(
    () =>
      orders
        .filter((o) => {
          const wf = o.workflowStatus || 'recebido';
          return wf === 'recebido' || wf === 'em_preparo' || wf === 'pronto';
        })
        .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)),
    [orders]
  );

  const openScheduledKitchenOrders = useMemo(
    () => activeKitchenOrders.filter((o) => Boolean(o.schedule?.isScheduled)),
    [activeKitchenOrders]
  );

  // Overdue orders (>= 20 min in 'recebido' or 'em_preparo')
  const overdueOrderKeys = useMemo(() => {
    const keys: string[] = [];
    activeKitchenOrders.forEach((order) => {
      const wf = order.workflowStatus || 'recebido';
      if (wf !== 'recebido' && wf !== 'em_preparo') return;
      if (!order.createdAtMs) return;
      const elapsedMin = Math.max(0, Math.floor((nowMs - order.createdAtMs) / 60000));
      if (elapsedMin >= OVERDUE_THRESHOLD_MINUTES) {
        keys.push(order.id || order.orderNumber);
      }
    });
    return keys;
  }, [activeKitchenOrders, nowMs]);

  // Trigger discreet chime when an order crosses 20 min (and every 5 min while still overdue)
  useEffect(() => {
    const map = lastAlertedMapRef.current;
    const activeSet = new Set(overdueOrderKeys);

    // Clean up resolved orders
    Array.from(map.keys()).forEach((k) => {
      if (!activeSet.has(k)) map.delete(k);
    });

    if (!overdueSoundEnabled || overdueOrderKeys.length === 0) return;

    let shouldChime = false;
    overdueOrderKeys.forEach((key) => {
      const last = map.get(key);
      if (last === undefined || nowMs - last >= OVERDUE_REPEAT_COOLDOWN_MS) {
        map.set(key, nowMs);
        shouldChime = true;
      }
    });

    if (shouldChime) {
      playDiscreetOverdueChime();
    }
  }, [overdueOrderKeys, overdueSoundEnabled, nowMs]);

  // Aggregated Prep Totals for the Cook + Kitchen Assistant
  const prepTotals = useMemo(() => {
    const counts: Record<string, number> = {};
    activeKitchenOrders
      .filter((o) => (o.workflowStatus || 'recebido') !== 'pronto' && !o.isTestOrder)
      .forEach((o) => {
        o.dishes.forEach((d) => {
          const info = parseDishSummary(d);
          counts[info.dishName] = (counts[info.dishName] || 0) + 1;
          if (info.riceName && !info.riceName.includes('NÃO QUERO')) {
            counts[info.riceName] = (counts[info.riceName] || 0) + 1;
          }
          if (info.garnishName && !info.garnishName.includes('NÃO QUERO')) {
            counts[info.garnishName] = (counts[info.garnishName] || 0) + 1;
          }
        });
      });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [activeKitchenOrders]);

  const lowStockMenuItems = useMemo(() => {
    const categoryOrder: Record<MenuItemRecord['category'], number> = {
      prato: 0,
      porcao: 1,
      bebida: 2,
    };
    return menuItems
      .filter((m) => {
        if (m.active === false) return false;
        const effectiveQty = resolveEffectiveItemStock(m, selectedStockShift);
        return typeof effectiveQty === 'number' && effectiveQty <= LOW_STOCK_THRESHOLD;
      })
      .sort((a, b) => {
        const qa = resolveEffectiveItemStock(a, selectedStockShift) ?? 0;
        const qb = resolveEffectiveItemStock(b, selectedStockShift) ?? 0;
        if (qa !== qb) return qa - qb;
        return (categoryOrder[a.category] ?? 9) - (categoryOrder[b.category] ?? 9);
      });
  }, [menuItems, selectedStockShift]);

  const handleQuickRestock = async (item: MenuItemRecord, delta: number) => {
    setUpdatingItemId(item.id);
    setStockFeedback(null);
    try {
      const currentQty = resolveEffectiveItemStock(item, selectedStockShift) ?? 0;
      const nextQty = Math.max(0, currentQty + delta);
      if (selectedStockShift === 'domingo') {
        await updateMenuItemShiftStock(item.id, { sundayQuantity: nextQty });
      } else {
        await updateMenuItemShiftStock(item.id, { quantity: nextQty });
      }
      if (currentQty === 0 && nextQty > 0) {
        onNotifyItemReactivated?.(
          item.name,
          `Reabastecido na cozinha (${getShiftLabel(selectedStockShift)}) para ${nextQty} un.`
        );
      }
      setStockFeedback(`${item.name}: estoque (${getShiftLabel(selectedStockShift)}) atualizado para ${nextQty} un.`);
    } catch {
      setStockFeedback(`Erro ao atualizar estoque de ${item.name}. Verifique sua conexão.`);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleQuickPauseItem = async (item: MenuItemRecord) => {
    setUpdatingItemId(item.id);
    setStockFeedback(null);
    try {
      await updateMenuItemShiftStock(item.id, { active: false });
      setStockFeedback(`${item.name} pausado na vitrine.`);
    } catch {
      setStockFeedback(`Erro ao pausar ${item.name}. Verifique sua conexão.`);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleAdvance = async (order: CompletedOrder, next: OrderWorkflowStatus) => {
    if (!order.id) return;
    const res = await updateOrderWorkflow(order.id, { status: next });
    if (next === 'em_preparo' || next === 'pronto') {
      await deductStockForOrderIfNeeded(order, menuItems);
    } else if (next === 'cancelado') {
      await restoreStockForCancelledOrderIfNeeded(order, menuItems);
    }
    if (!res.synced) onSyncNeeded();
  };

  const columns: { status: OrderWorkflowStatus; title: string; accent: string }[] = [
    { status: 'recebido', title: 'Na Fila (Recebidos)', accent: 'border-[#2D1C15]/10 text-[#2D1C15]' },
    { status: 'em_preparo', title: 'No Fogo / Montagem', accent: 'border-[#2D1C15]/10 text-[#2D1C15]' },
    { status: 'pronto', title: 'Prontos p/ Despacho', accent: 'border-[#2D1C15]/10 text-[#3E482A]' },
  ];

  const receivedCount = activeKitchenOrders.filter(
    (o) => (o.workflowStatus || 'recebido') === 'recebido'
  ).length;
  const prepCount = activeKitchenOrders.filter(
    (o) => (o.workflowStatus || 'recebido') === 'em_preparo'
  ).length;
  const readyCount = activeKitchenOrders.filter(
    (o) => (o.workflowStatus || 'recebido') === 'pronto'
  ).length;

  const prepChecklistIds = [
    ...weekdayPrepPlan.topProteins.map((p) => p.id),
    ...weekdayPrepPlan.topBeverages.map((b) => b.id),
    'prep-freezer-ok',
  ];
  const prepDoneCount = prepChecklistIds.filter((id) => Boolean(prep11hDoneMap[id])).length;

  const kdsJumpItems = [
    {
      id: 'kds-quadro',
      label: 'Quadro KDS',
      count: activeKitchenOrders.length,
    },
    {
      id: 'kds-preparo',
      label: 'Pré-Preparo 11h',
      badge: `${prepDoneCount}/${prepChecklistIds.length}`,
    },
    {
      id: 'kds-resumo',
      label: 'Resumo & Balcão',
      count: receivedCount + prepCount,
      badge: overdueOrderKeys.length > 0 ? `${overdueOrderKeys.length} >${OVERDUE_THRESHOLD_MINUTES}m` : undefined,
      tone: overdueOrderKeys.length > 0 ? ('alert' as const) : ('default' as const),
    },
    ...(lowStockMenuItems.length > 0 || stockFeedback
      ? [
          {
            id: 'kds-estoque',
            label: 'Estoque Baixo',
            count: lowStockMenuItems.length,
            tone: lowStockMenuItems.length > 0 ? ('alert' as const) : ('default' as const),
          },
        ]
      : []),
    {
      id: 'kds-fechamento',
      label: 'Fechamento Turno',
      count: shiftStockEvents.length,
      tone: shiftQuotaRecommendations.length > 0 ? ('alert' as const) : ('default' as const),
    },
    {
      id: 'todos',
      label: 'Ver Tudo',
    },
  ];

  const showKdsPreparo = kdsSubView === 'kds-preparo' || kdsSubView === 'todos';
  const showKdsResumo = kdsSubView === 'kds-resumo' || kdsSubView === 'todos';
  const showKdsEstoque = kdsSubView === 'kds-estoque' || kdsSubView === 'todos';
  const showKdsFechamento = kdsSubView === 'kds-fechamento' || kdsSubView === 'todos';
  const showKdsQuadro = kdsSubView === 'kds-quadro' || kdsSubView === 'todos';

  return (
    <div className="space-y-4">
      <SubsectionJumpBar
        title="Cozinha (KDS)"
        activeId={kdsSubView}
        onSelect={setKdsSubView}
        allowCollapseActive
        items={kdsJumpItems}
      />

      <KitchenOpeningAndZeroWasteBar />

      {/* Suggestion #6: Morning / Off-Hours Scheduled Orders Alert on KDS */}
      {openScheduledKitchenOrders.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#FBF0CE]/90 border border-[#F0B41E]/80 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <CalendarClock className="w-5 h-5 text-[#7A5404] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                Pedidos Agendados na Fila da Cozinha:{' '}
                <span className="font-price">{openScheduledKitchenOrders.length}</span>
              </p>
              <p className="text-xs text-[#4F362B] leading-snug mt-0.5">
                Janelas:{' '}
                <strong className="text-[#2D1C15]">
                  {Array.from(
                    new Set(
                      openScheduledKitchenOrders
                        .map((o) => o.schedule?.scheduledWindow)
                        .filter(Boolean)
                    )
                  )
                    .slice(0, 3)
                    .join(' · ') || '11:00 às 14:00'}
                </strong>{' '}
                · Comece o pré-preparo prioritário para sair quentinho no horário combinado.
              </p>
            </div>
          </div>
          {kdsSubView !== 'kds-quadro' && kdsSubView !== 'todos' && (
            <button
              type="button"
              onClick={() => setKdsSubView('kds-quadro')}
              className="min-h-[36px] px-3 rounded-[6px] bg-[#2D1C15] text-[#F0B41E] text-[11px] font-bold uppercase tracking-wider shrink-0 transition-colors"
            >
              Ver Quadro
            </button>
          )}
        </div>
      )}

      {/* 14h30+ End-of-Shift Closing Reminder Banner (Non-Pulsing) */}
      {showEndOfShiftReminder && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#FAF6EA] border border-[#F0B41E]/70 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-[#2D1C15]">
              <Clock className="w-4 h-4 text-[#B8820A] shrink-0" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Lembrete de Fechamento · 14h30
              </span>
            </div>
            <p className="text-xs text-[#6B4D3E] leading-snug">
              Hoje houve{' '}
              <strong className="text-[#2D1C15]">
                {closingSummaryData.stockoutCount} esgotamento(s)
              </strong>{' '}
              e{' '}
              <strong className="text-[#2D1C15]">
                {closingSummaryData.pausedCount} pausa(s)
              </strong>
              . Envie o resumo do turno para a Diretoria calibrar as cotas de amanhã.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setKdsSubView('kds-fechamento')}
              className="min-h-[36px] px-3 rounded-[6px] bg-[#FFFFFF] hover:bg-[#F3ECE0] border border-[#2D1C15]/16 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider transition-colors"
            >
              Abrir Fechamento
            </button>
            <a
              href={closingSummaryData.directorWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={markClosingSentToday}
              className="min-h-[36px] px-3 rounded-[6px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
              <span>WhatsApp Diretor</span>
            </a>
            <button
              type="button"
              onClick={markClosingSentToday}
              className="min-h-[36px] px-3 rounded-[6px] text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#EFE7DC] transition-colors"
            >
              Já enviei
            </button>
          </div>
        </div>
      )}

      {/* Synchronized Restock Alert Banner (Real-Time from Catalog / Quick Pause) */}
      {restockAlerts.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#EEF3EB] border border-[#3E482A]/35 border-l-4 border-l-[#F0B41E] rounded-xl p-3.5 space-y-2.5 shadow-[0_2px_10px_rgba(45,28,21,0.06)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#2D1C15]">
              <PackageCheck className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Reabastecimento Sincronizado · Voltou à Vitrine ({restockAlerts.length})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleRestockSound}
                aria-pressed={restockSoundEnabled}
                title="Ativar ou silenciar aviso sonoro quando um item esgotado voltar à venda"
                className={`min-h-[36px] px-2.5 rounded-[6px] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors border ${
                  restockSoundEnabled
                    ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                    : 'bg-[#FFFFFF] text-[#6B4D3E] border-[#2D1C15]/15 hover:bg-[#F8F2EA]'
                }`}
              >
                {restockSoundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Som: {restockSoundEnabled ? 'On' : 'Mudo'}</span>
              </button>
              {onClearRestockAlerts && (
                <button
                  type="button"
                  onClick={onClearRestockAlerts}
                  className="min-h-[36px] px-3 rounded-[6px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/16 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider transition-colors"
                >
                  Ciente · Limpar
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {restockAlerts.map((alert) => {
              const hhmm = new Date(alert.detectedAtMs).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={alert.id}
                  className="bg-[#FFFFFF] border border-[#3E482A]/25 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded-[2px] bg-[#F0B41E] text-[#2D1C15] text-[9.5px] font-black uppercase tracking-wider">
                        {alert.reason === 'reabastecido' ? 'Reabastecido' : 'Reativado'}
                      </span>
                      <span className="text-[10px] font-semibold text-[#6B4D3E]">
                        {formatCategoryBadge(alert.category)} · {hhmm}
                      </span>
                    </div>
                    <p className="font-bold text-xs text-[#2D1C15] truncate mt-0.5">
                      {alert.itemName}
                    </p>
                    <p className="font-price text-[11px] font-semibold text-[#3E482A]">
                      {typeof alert.newQuantity === 'number'
                        ? `Disponível agora: ${alert.newQuantity} un.`
                        : 'Liberado para venda na vitrine'}
                    </p>
                  </div>
                  {onDismissRestockAlert && (
                    <button
                      type="button"
                      onClick={() => onDismissRestockAlert(alert.id)}
                      aria-label={`Marcar ciência de ${alert.itemName}`}
                      title="Marcar ciente"
                      className="min-h-[44px] min-w-[44px] rounded-[3px] text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#F8F2EA] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick 11h00 Pre-Prep Checklist Based on Weekday Peak Average (Last 2 Weeks) */}
      {showKdsPreparo && (
        <section
          id="kds-preparo"
          aria-label="Checklist de pré-preparo às 11h00"
          className="scroll-mt-4 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Pré-Preparo 11h00 · {weekdayPrepPlan.weekdayName}</span>
              </h3>
              <p className="text-[11px] text-[#6B4D3E]">
                {weekdayPrepPlan.basisLabel} · Meta estimada:{' '}
                <strong className="font-price text-[#2D1C15]">
                  {weekdayPrepPlan.totalProteinsTarget} marmitas
                </strong>{' '}
                e{' '}
                <strong className="font-price text-[#2D1C15]">
                  {weekdayPrepPlan.totalBeveragesTarget} bebidas geladas
                </strong>
              </p>
            </div>
            <span className="font-price text-xs font-bold px-2.5 py-1 rounded-[3px] bg-[#EEF3EB] text-[#3E482A]">
              {prepDoneCount}/{prepChecklistIds.length} prontos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Proteínas */}
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1">
                <ChefHat className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>Proteínas Prioritárias</span>
              </p>
              {weekdayPrepPlan.topProteins.length === 0 ? (
                <p className="text-xs text-[#6B4D3E]">
                  Sem histórico anterior neste dia — siga a cota padrão de abertura.
                </p>
              ) : (
                weekdayPrepPlan.topProteins.map((prot) => {
                  const checked = Boolean(prep11hDoneMap[prot.id]);
                  return (
                    <button
                      key={prot.id}
                      type="button"
                      onClick={() => togglePrep11hCheck(prot.id)}
                      aria-pressed={checked}
                      className={`w-full min-h-[44px] px-3 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                        checked
                          ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A]'
                          : 'bg-[#FBF7F0] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#F3ECE0]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                              : 'border-[#2D1C15]/30 bg-[#FFFFFF]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className={`text-xs font-bold truncate ${checked ? 'line-through opacity-80' : ''}`}>
                          {prot.name}
                        </span>
                      </span>
                      <span className="font-price text-xs font-extrabold shrink-0">
                        ~{prot.targetQty} un.
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Bebidas Geladas */}
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1">
                <CupSoda className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>Bebidas Geladas (Freezer antes das 11h)</span>
              </p>
              {weekdayPrepPlan.topBeverages.map((bev) => {
                const checked = Boolean(prep11hDoneMap[bev.id]);
                return (
                  <button
                    key={bev.id}
                    type="button"
                    onClick={() => togglePrep11hCheck(bev.id)}
                    aria-pressed={checked}
                    className={`w-full min-h-[44px] px-3 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                      checked
                        ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A]'
                        : 'bg-[#FBF7F0] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#F3ECE0]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                            : 'border-[#2D1C15]/30 bg-[#FFFFFF]'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <span className={`text-xs font-bold truncate ${checked ? 'line-through opacity-80' : ''}`}>
                        {bev.name}
                      </span>
                    </span>
                    <span className="font-price text-xs font-extrabold shrink-0">
                      ~{bev.targetQty} un.
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => togglePrep11hCheck('prep-freezer-ok')}
                aria-pressed={Boolean(prep11hDoneMap['prep-freezer-ok'])}
                className={`w-full min-h-[44px] px-3 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                  prep11hDoneMap['prep-freezer-ok']
                    ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A]'
                    : 'bg-[#FBF7F0] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#F3ECE0]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 ${
                      prep11hDoneMap['prep-freezer-ok']
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'border-[#2D1C15]/30 bg-[#FFFFFF]'
                    }`}
                  >
                    {prep11hDoneMap['prep-freezer-ok'] && <Check className="w-3 h-3" />}
                  </span>
                  <span className="text-xs font-bold">
                    Freezer abastecido e gelado (meta {weekdayPrepPlan.totalBeveragesTarget} un.)
                  </span>
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* End-of-Shift Stockout, Pause & Restock Closing Summary */}
      {showKdsFechamento && (() => {
        const { closingWhatsappText, directorWaUrl } = closingSummaryData;

        const handleCopyClosingSummary = async () => {
          try {
            await navigator.clipboard.writeText(closingWhatsappText);
            setClosingCopied(true);
            markClosingSentToday();
            window.setTimeout(() => setClosingCopied(false), 2400);
          } catch {
            // Clipboard blocked; WhatsApp link remains directly usable
          }
        };

        return (
        <section
          id="kds-fechamento"
          aria-label="Resumo de pausas e reabastecimentos no fechamento do turno"
          className="scroll-mt-4 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Fechamento do Turno · Pausas &amp; Reabastecimentos</span>
              </h3>
              <p className="text-[11px] text-[#6B4D3E]">
                Horários em que itens esgotaram, pausaram ou voltaram hoje para calibrar as cotas de amanhã.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyClosingSummary()}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] inline-flex items-center gap-1.5 transition-colors"
              >
                {closingCopied ? (
                  <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                )}
                <span>{closingCopied ? 'Copiado' : 'Copiar'}</span>
              </button>
              <a
                href={directorWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={markClosingSentToday}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                <span>WhatsApp Diretor</span>
              </a>
              {shiftStockEvents.length > 0 && onClearShiftStockEvents && (
                <button
                  type="button"
                  onClick={onClearShiftStockEvents}
                  className="min-h-[44px] px-2.5 rounded-[3px] text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#FBF7F0] inline-flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Zerar</span>
                </button>
              )}
            </div>
          </div>

          {shiftStockEvents.length === 0 ? (
            <p className="text-xs text-[#6B4D3E] py-2">
              Nenhuma falta, pausa ou reabastecimento registrado no turno de hoje até o momento.
            </p>
          ) : (
            <div className="space-y-3">
              {shiftQuotaRecommendations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#3E482A]">
                    Ajuste Sugerido de Cota para Amanhã
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {shiftQuotaRecommendations.map((rec) => {
                      const liveItem = menuItems.find((m) => m.id === rec.itemId);
                      const isBusy = updatingItemId === rec.itemId;
                      return (
                        <div
                          key={rec.itemId}
                          className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#2D1C15] truncate">
                              {rec.itemName}
                            </p>
                            <p className="text-[11px] text-[#6B4D3E] leading-snug">
                              {rec.summaryText}
                            </p>
                          </div>
                          {liveItem && rec.suggestedExtraUnits > 0 && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickRestock(liveItem, rec.suggestedExtraUnits)}
                              className="min-h-[44px] px-2.5 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] font-price text-[11px] font-bold shrink-0"
                            >
                              +{rec.suggestedExtraUnits} un.
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  Linha do Tempo do Turno ({shiftStockEvents.length})
                </p>
                <div className="divide-y divide-[#2D1C15]/8 max-h-52 overflow-y-auto">
                  {shiftStockEvents.slice(0, 20).map((ev) => (
                    <div
                      key={ev.id}
                      className="py-1.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] font-bold text-[#6B4D3E] shrink-0">
                          {ev.timeLabel}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-[2px] text-[9.5px] font-black uppercase tracking-wider shrink-0 ${
                            ev.eventType === 'esgotou' || ev.eventType === 'pausado'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-[#EEF3EB] text-[#3E482A]'
                          }`}
                        >
                          {ev.eventType === 'esgotou'
                            ? 'Esgotou'
                            : ev.eventType === 'pausado'
                              ? 'Pausado'
                              : ev.eventType === 'reabastecido'
                                ? 'Reabastecido'
                                : 'Reativado'}
                        </span>
                        <span className="font-semibold text-[#2D1C15] truncate">
                          {ev.itemName}
                        </span>
                      </div>
                      {typeof ev.quantityAfter === 'number' && (
                        <span className="font-price text-[11px] font-semibold text-[#6B4D3E] shrink-0">
                          {ev.quantityAfter} un.
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
        );
      })()}

      {/* Live Kitchen Prep Counter Banner + Counter Mode & 20m Alert Controls */}
      {showKdsResumo && (
      <div
        id="kds-resumo"
        className={`scroll-mt-4 bg-[#FFFFFF] rounded-xl p-3.5 space-y-2.5 ${
          counterMode ? 'border-2 border-[#2D1C15]' : 'border border-[#2D1C15]/10'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#2D1C15]/10">
          <div className="flex items-center gap-2 text-[#2D1C15] font-bold text-xs uppercase tracking-wider">
            <ChefHat className="w-4 h-4 text-[#3E482A]" />
            <span>Resumo de Produção Ativa · 10h às 15h</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-price text-xs font-semibold text-[#6B4D3E]">
              {activeKitchenOrders.filter((o) => o.workflowStatus !== 'pronto').length} em produção
            </span>

            {overdueOrderKeys.length > 0 && (
              <span className="font-price text-[11px] font-bold px-2 py-0.5 rounded-[2px] bg-red-100 text-red-800 border border-red-300">
                {overdueOrderKeys.length} acima de {OVERDUE_THRESHOLD_MINUTES}m
              </span>
            )}

            <VerticalOverflowMenu
              title="Cozinha · Acessibilidade & Sons"
              triggerAriaLabel="Opções de acessibilidade e alertas sonoros da cozinha"
            >
              {(closeMenu) => (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      toggleCounterMode();
                      closeMenu();
                    }}
                    aria-pressed={counterMode}
                    title="Amplia em +15% a leitura das comandas para bancada quente (10h às 15h)"
                    className={`w-full min-h-[44px] px-3 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      counterMode
                        ? 'bg-[#2D1C15] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Eye className="w-4 h-4 shrink-0" />
                      <span className="truncate">Leitura Balcão +15%</span>
                    </span>
                    <span className="text-[10px] font-bold uppercase shrink-0">
                      {counterMode ? 'Ativo' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleOverdueSound}
                    aria-pressed={overdueSoundEnabled}
                    title="Alerta sonoro discreto quando um pedido ultrapassar 20 minutos na fila ou no fogo"
                    className={`w-full min-h-[44px] px-3 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      overdueSoundEnabled
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      {overdueSoundEnabled ? (
                        <Bell className="w-4 h-4 shrink-0" />
                      ) : (
                        <BellOff className="w-4 h-4 shrink-0" />
                      )}
                      <span className="truncate">Alerta Sonoro 20m</span>
                    </span>
                    <span className="text-[10px] font-bold uppercase shrink-0">
                      {overdueSoundEnabled ? 'On' : 'Mudo'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleRestockSound}
                    aria-pressed={restockSoundEnabled}
                    title="Alerta sonoro opcional na cozinha quando um prato esgotado voltar a ficar disponível"
                    className={`w-full min-h-[44px] px-3 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      restockSoundEnabled
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      {restockSoundEnabled ? (
                        <Volume2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <VolumeX className="w-4 h-4 shrink-0" />
                      )}
                      <span className="truncate">Som de Reposição</span>
                    </span>
                    <span className="text-[10px] font-bold uppercase shrink-0">
                      {restockSoundEnabled ? 'On' : 'Mudo'}
                    </span>
                  </button>
                </div>
              )}
            </VerticalOverflowMenu>
          </div>
        </div>

        {prepTotals.length === 0 ? (
          <p className="text-xs text-[#6B4D3E]">Nenhum item pendente de preparo no momento.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {prepTotals.map(([label, qty]) => (
              <span
                key={label}
                className={`px-2.5 py-1 rounded-[3px] bg-[#F8F2EA] border font-medium text-[#2D1C15] ${
                  counterMode
                    ? 'border-[#2D1C15]/25 text-sm'
                    : 'border-[#2D1C15]/10 text-xs'
                }`}
              >
                <strong className="font-price font-bold text-[#3E482A]">{qty}x</strong> {label}
              </span>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Low Stock Kitchen Alert (Items <= 3 units by active shift) */}
      {showKdsEstoque && (lowStockMenuItems.length > 0 || stockFeedback) && (
        <div
          id="kds-estoque"
          role="region"
          aria-label="Alerta de estoque baixo na vitrine"
          className="scroll-mt-4 bg-[#FFFFFF] border border-[#C4922E]/45 rounded-xl p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
            <div className="flex items-center gap-2 text-[#2D1C15] font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-[#C4922E]" />
              <span>
                Alerta de Estoque Baixo · {getShiftLabel(selectedStockShift)} (
                <span className="font-price">{lowStockMenuItems.length}</span>)
              </span>
            </div>
            <div
              className={`grid gap-1.5 w-full sm:w-auto ${
                onOpenCatalog ? 'grid-cols-2 sm:grid-cols-3 sm:min-w-[390px]' : 'grid-cols-2 sm:min-w-[260px]'
              }`}
            >
              {(['almoco', 'domingo'] as const).map((shift) => (
                <button
                  key={shift}
                  type="button"
                  onClick={() => setSelectedStockShift(shift)}
                  className={`w-full min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center transition-colors ${
                    selectedStockShift === shift
                      ? 'bg-[#2D1C15] text-[#FAF6EA] border border-[#2D1C15]'
                      : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/15 hover:bg-[#EFE7DC]'
                  }`}
                >
                  <span className="truncate">
                    {shift === 'almoco' ? 'Turno Almoço' : 'Turno Domingo'}
                  </span>
                </button>
              ))}
              {onOpenCatalog && (
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="col-span-2 sm:col-span-1 w-full min-w-0 min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[11px] font-semibold uppercase tracking-wider text-[#2D1C15] flex items-center justify-center"
                >
                  <span className="truncate">Gerenciar Cardápio</span>
                </button>
              )}
            </div>
          </div>

          {stockFeedback && (
            <p className="text-[11px] font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 rounded-md px-2.5 py-1.5">
              {stockFeedback}
            </p>
          )}

          {lowStockMenuItems.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {lowStockMenuItems.map((item) => {
                const qty = resolveEffectiveItemStock(item, selectedStockShift) ?? 0;
                const isBusy = updatingItemId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg px-3 py-2 flex items-center justify-between gap-2 border ${
                      qty === 0
                        ? 'bg-red-50/75 border-red-300'
                        : 'bg-[#FBF0CE]/55 border-[#C4922E]/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-[#2D1C15] truncate">
                        {item.name}
                      </p>
                      <p
                        className={`font-price text-[11px] font-semibold ${
                          qty === 0 ? 'text-red-800' : 'text-[#7A4F10]'
                        }`}
                      >
                        {qty === 0
                          ? 'ESGOTADO (0 un)'
                          : qty === 1
                            ? 'Resta apenas 1 un'
                            : `Restam ${qty} un`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickRestock(item, 5)}
                        title={`Repor +5 unidades de ${item.name}`}
                        className="min-h-[34px] px-2.5 py-1 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] font-price text-[11px] font-bold inline-flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" />
                        <span>5</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickPauseItem(item)}
                        title={`Pausar ${item.name} na vitrine`}
                        className="min-h-[34px] px-2 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] disabled:opacity-50 text-[#2D1C15] text-[10px] font-semibold uppercase"
                      >
                        Pausar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3-Column KDS Board (Open by default — Focus-First) */}
      {showKdsQuadro && (
      <div id="kds-quadro" className="grid grid-cols-1 lg:grid-cols-3 gap-3 scroll-mt-4">
        {columns.map((col) => {
          const colOrders = activeKitchenOrders.filter(
            (o) => (o.workflowStatus || 'recebido') === col.status
          );
          return (
            <div
              key={col.status}
              id={`kds-col-${col.status}`}
              className={`scroll-mt-4 bg-[#FFFFFF] rounded-xl p-3 space-y-2.5 ${
                counterMode ? 'border-2 border-[#2D1C15]/25' : 'border border-[#2D1C15]/10'
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-2 ${col.accent}`}>
                <h3
                  className={`font-brand-impact tracking-wide uppercase ${
                    counterMode ? 'text-lg' : 'text-base'
                  }`}
                >
                  {col.title}
                </h3>
                <span className="font-price px-2 py-0.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/10 text-xs font-bold text-[#2D1C15]">
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <p className="text-xs text-[#6B4D3E] py-8 text-center">Fila vazia</p>
              ) : (
                colOrders.map((order) => {
                  const elapsedMin = order.createdAtMs
                    ? Math.max(0, Math.floor((nowMs - order.createdAtMs) / 60000))
                    : 0;
                  const isUrgentTime =
                    elapsedMin >= OVERDUE_THRESHOLD_MINUTES && col.status !== 'pronto';

                  return (
                    <div
                      key={order.id || order.orderNumber}
                      className={`rounded-lg p-3 space-y-2.5 ${
                        counterMode
                          ? isUrgentTime
                            ? 'bg-[#FFFFFF] border-2 border-red-600'
                            : 'bg-[#FFFFFF] border-2 border-[#2D1C15]/30'
                          : isUrgentTime
                            ? 'bg-[#F8F2EA] border border-red-400'
                            : 'bg-[#F8F2EA] border border-[#2D1C15]/12'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#2D1C15]/10">
                        <div className="min-w-0">
                          <span
                            className={`font-price font-bold text-[#2D1C15] ${
                              counterMode ? 'text-lg' : 'text-base'
                            }`}
                          >
                            {order.orderNumber}
                          </span>
                          <span
                            className={`ml-2 font-bold text-[#2D1C15] truncate ${
                              counterMode ? 'text-sm' : 'text-xs'
                            }`}
                          >
                            {order.customerName}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-price font-bold px-1.5 py-0.5 rounded-[2px] ${
                            counterMode ? 'text-xs' : 'text-[11px]'
                          } ${
                            isUrgentTime
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : 'text-[#6B4D3E]'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {elapsedMin}m
                        </span>
                      </div>

                      {order.isTestOrder && (
                        <div
                          className={`rounded-[3px] bg-[#F0B41E] text-[#2D1C15] border border-[#2D1C15]/30 px-2.5 py-1.5 font-black tracking-wide uppercase ${
                            counterMode ? 'text-xs' : 'text-[11px]'
                          }`}
                        >
                          [TESTE] TREINAMENTO · NÃO PRODUZIR / NÃO BAIXA ESTOQUE
                        </div>
                      )}

                      {order.schedule?.isScheduled && (
                        <div
                          className={`rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] px-2.5 py-1.5 font-bold tracking-wide uppercase ${
                            counterMode ? 'text-xs' : 'text-[11px]'
                          }`}
                        >
                          AGENDADO · {order.schedule.kdsBadgeText}
                        </div>
                      )}

                      {order.sharedDeliveryBatchId && (
                        <div
                          className={`rounded-[3px] bg-[#EEF3EB] text-[#2D1C15] border border-[#3E482A]/35 px-2.5 py-1.5 font-extrabold tracking-wide ${
                            counterMode ? 'text-xs' : 'text-[11px]'
                          }`}
                        >
                          <span className="text-[#3E482A] uppercase">
                            LOTE {order.sharedDeliveryBatchId}
                          </span>
                          {' · '}
                          <span>
                            {order.sharedDeliveryCompanyName || 'Entrega Compartilhada'}
                          </span>
                          {order.sharedDeliverySector && (
                            <span className="text-[#3E482A]">
                              {' '}· Setor: {order.sharedDeliverySector}
                            </span>
                          )}
                          <span className="block text-[10px] font-semibold text-[#4F362B] mt-0.5">
                            Embalar identificado para sair junto na mesma entrega
                          </span>
                        </div>
                      )}

                      <div className={`space-y-2 ${counterMode ? 'text-sm' : 'text-xs'}`}>
                        {order.dishes.map((d, idx) => {
                          const info = parseDishSummary(d);
                          const hasNoRice =
                            info.riceName.toUpperCase().includes('NÃO QUERO') ||
                            info.riceName.toUpperCase().includes('SEM ');
                          const hasNoGarnish =
                            info.garnishName.toUpperCase().includes('NÃO QUERO') ||
                            info.garnishName.toUpperCase().includes('SEM ');

                          return (
                            <div
                              key={idx}
                              className={`rounded-md p-2.5 space-y-1 ${
                                counterMode
                                  ? 'bg-[#F8F2EA] border border-[#2D1C15]/20'
                                  : 'bg-[#FFFFFF] border border-[#2D1C15]/10'
                              }`}
                            >
                              <p
                                className={`font-extrabold text-[#2D1C15] ${
                                  counterMode ? 'text-[15px]' : 'text-[13px]'
                                }`}
                              >
                                <span className="font-price text-[#3E482A]">#{idx + 1}</span>{' '}
                                {info.dishName}
                                {restockedItemNameSet.has(info.dishName.trim().toLowerCase()) && (
                                  <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded-[2px] bg-[#F0B41E] text-[#2D1C15] text-[9px] font-black uppercase tracking-wider align-middle">
                                    Reabastecido
                                  </span>
                                )}
                              </p>
                              <p className="text-[#2D1C15]/85 leading-snug">
                                <strong className="text-[#2D1C15]">Arroz:</strong>{' '}
                                <span
                                  className={
                                    hasNoRice
                                      ? 'bg-[#2D1C15] text-[#FAF6EA] px-1 py-0.5 font-bold uppercase text-[11px]'
                                      : ''
                                  }
                                >
                                  {info.riceName}
                                </span>{' '}
                                · <strong className="text-[#2D1C15]">Guarn:</strong>{' '}
                                <span
                                  className={
                                    hasNoGarnish
                                      ? 'bg-[#2D1C15] text-[#FAF6EA] px-1 py-0.5 font-bold uppercase text-[11px]'
                                      : ''
                                  }
                                >
                                  {info.garnishName}
                                </span>
                              </p>
                              <p className="text-[#2D1C15]/85 leading-snug">
                                <strong className="text-[#2D1C15]">Acomp:</strong>{' '}
                                {info.accompaniments.length > 0
                                  ? info.accompaniments.join(', ')
                                  : 'Sem acompanhamentos'}
                              </p>
                              {info.notes && (
                                <p
                                  className={`text-[#2D1C15] font-extrabold uppercase bg-[#F0B41E]/40 border border-[#2D1C15]/30 px-2 py-1 rounded-[2px] mt-1 tracking-wide ${
                                    counterMode ? 'text-xs' : 'text-[11px]'
                                  }`}
                                >
                                  ATENÇÃO OBS: {info.notes}
                                </p>
                              )}
                            </div>
                          );
                        })}

                        {[...(order.portions || []), ...(order.beverages || [])].map((p, idx) => {
                          const info = parsePortionSummary(p);
                          return (
                            <div
                              key={idx}
                              className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-[3px] px-2.5 py-1.5 text-[#2D1C15] font-semibold"
                            >
                              <span className="font-price font-bold text-[#3E482A]">
                                {info.quantity}x
                              </span>{' '}
                              {info.name}
                              {restockedItemNameSet.has(info.name.trim().toLowerCase()) && (
                                <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded-[2px] bg-[#F0B41E] text-[#2D1C15] text-[9px] font-black uppercase tracking-wider align-middle">
                                  Reabastecido
                                </span>
                              )}
                            </div>
                          );
                        })}

                        {order.portionsNotes && (
                          <p
                            className={`text-[#2D1C15] font-extrabold uppercase bg-[#F0B41E]/40 border border-[#2D1C15]/30 px-2 py-1 rounded-[2px] ${
                              counterMode ? 'text-xs' : 'text-[11px]'
                            }`}
                          >
                            OBS PORÇÕES/BEBIDAS: {order.portionsNotes}
                          </p>
                        )}

                        {order.customerPreferencesNote && (
                          <p
                            className={`text-[#2D1C15] font-extrabold uppercase bg-[#F0B41E]/40 border border-[#2D1C15]/30 px-2 py-1 rounded-[2px] ${
                              counterMode ? 'text-xs' : 'text-[11px]'
                            }`}
                          >
                            RESTRIÇÃO: {order.customerPreferencesNote}
                          </p>
                        )}

                        <div
                          className={`flex items-center justify-between pt-1 border-t border-[#2D1C15]/10 text-[#6B4D3E] ${
                            counterMode ? 'text-xs' : 'text-[11px]'
                          }`}
                        >
                          <span>
                            Talher:{' '}
                            <strong className="text-[#2D1C15]">
                              {order.cutlery.toUpperCase()}
                            </strong>
                          </span>
                          <span className="font-bold text-[#2D1C15]">
                            {order.serviceType === 'entregar' ? 'ENTREGA' : 'BALCÃO'}
                          </span>
                        </div>
                      </div>

                      {col.status === 'recebido' && (
                        <button
                          type="button"
                          onClick={() => handleAdvance(order, 'em_preparo')}
                          className={`w-full bg-[#2D1C15] hover:bg-[#3B261D] text-[#FAF6EA] font-semibold uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors ${
                            counterMode ? 'min-h-[50px] text-[13px]' : 'min-h-[46px] text-xs'
                          }`}
                        >
                          <Flame className="w-4 h-4 text-[#F0B41E]" />
                          Iniciar Preparo
                        </button>
                      )}

                      {col.status === 'em_preparo' && (
                        <button
                          type="button"
                          onClick={() => handleAdvance(order, 'pronto')}
                          className={`w-full bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] font-semibold uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors ${
                            counterMode ? 'min-h-[50px] text-[13px]' : 'min-h-[46px] text-xs'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Marcar como Pronto
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};

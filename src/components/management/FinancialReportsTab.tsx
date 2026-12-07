import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Award,
  BarChart3,
  BookOpen,
  CalendarRange,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Lock,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CompletedOrder,
  Courier,
  FinancialEntry,
  MenuItemRecord,
  StoreSettings,
  SupplyItem,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import { isAuthorizedDeveloperEmail } from '../../data/developer';
import {
  deleteFinancialEntry,
  saveFinancialEntry,
  updateSupplyStock,
} from '../../services/firestoreService';
import { MotorcycleIcon } from '../MotorcycleIcon';
import { CourierShiftSettlementModal } from './CourierShiftSettlementModal';
import { computeOrderDeliveryMinutes } from '../../utils/courierMetrics';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import { VerticalOverflowMenu } from './PortalReadingBar';
import { AdminPaymentsOrganizerPanel } from './AdminPaymentsOrganizerPanel';
import { ProfitabilityCalculatorPanel } from './ProfitabilityCalculatorPanel';
import { ResetFirstSaleModal } from './ResetFirstSaleModal';
import { CashierSplitCalculatorAndNotesPanel } from './CashierSplitCalculatorAndNotesPanel';
import { AdminLagomDailyBriefAndPeakAlert } from './NordicEntityUpgradesWidgets';
import {
  parseBoundedCurrency,
  sanitizeSingleLine,
  sanitizeSpreadsheetCell,
} from '../../utils/inputValidation';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface FinancialReportsTabProps {
  orders: CompletedOrder[];
  couriers?: Courier[];
  financialEntries: FinancialEntry[];
  supplyItems?: SupplyItem[];
  menuItems?: MenuItemRecord[];
  storeSettings: StoreSettings;
  currentUser: User | null;
  isAdmin: boolean;
  onSyncNeeded: () => void;
  onConnectGoogle?: () => Promise<void> | void;
  onOpenFinancialGuide?: () => void;
  simulationTopic?: string | null;
  onClearSimulationTopic?: () => void;
}

const EXPENSE_CATEGORIES = [
  'Insumos / Mercado',
  'Carnes & Proteínas',
  'Embalagens',
  'Gás / Energia',
  'Diária Entregador',
  'Diária Cozinha / Caixa',
  'Outros Custos',
];

const INCOME_CATEGORIES = [
  'Reforço de Caixa',
  'Venda Balcão Avulsa',
  'Encomenda / Evento',
  'Outras Entradas',
];

export const FinancialReportsTab: React.FC<FinancialReportsTabProps> = ({
  orders,
  couriers = [],
  financialEntries,
  supplyItems = [],
  menuItems = [],
  storeSettings,
  currentUser,
  isAdmin,
  onSyncNeeded,
  onConnectGoogle,
  onOpenFinancialGuide,
  simulationTopic,
  onClearSimulationTopic,
}) => {
  const todayKey = getTodayDateKey();
  const [financeSubView, setFinanceSubView] = useState<
    'resumo' | 'caixa_notas' | 'calculadora' | 'pagamentos' | 'caixa' | 'todos' | ''
  >(simulationTopic ? 'calculadora' : 'resumo');

  useEffect(() => {
    if (simulationTopic) {
      setFinanceSubView('calculadora');
    }
  }, [simulationTopic]);
  const [filterMode, setFilterMode] = useState<'hoje' | 'mes' | 'data' | 'todos'>('hoje');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedMonth, setSelectedMonth] = useState(() => todayKey.slice(0, 7));
  const [weeklyCopied, setWeeklyCopied] = useState(false);

  // Manual entry form
  const [entryType, setEntryType] = useState<'entrada' | 'saida'>('saida');
  const [category, setCategory] = useState('Insumos / Mercado');
  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'pix' | 'dinheiro' | 'cartao' | 'outro'
  >('pix');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showShiftReportModal, setShowShiftReportModal] = useState(false);
  const [showCourierSettlementModal, setShowCourierSettlementModal] = useState(false);
  const [showResetFirstSaleModal, setShowResetFirstSaleModal] = useState(false);
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(null);

  // Feature 3: Owner Password Guard for Financial Exports (CSV & 80mm)
  const isDeveloperBypass = Boolean(
    currentUser?.emailVerified && isAuthorizedDeveloperEmail(currentUser.email)
  );
  const [ownerExportUnlocked, setOwnerExportUnlocked] = useState(false);
  const [pendingProtectedAction, setPendingProtectedAction] = useState<
    'csv' | 'print80mm' | null
  >(null);
  const [ownerPasswordInput, setOwnerPasswordInput] = useState('');
  const [verifyingOwnerPassword, setVerifyingOwnerPassword] = useState(false);
  const [ownerPasswordError, setOwnerPasswordError] = useState<string | null>(null);

  // Feature 4: 1-Click Daily Cash Closing Modal + Thermal Roll Swap Check
  const [showDailyCloseModal, setShowDailyCloseModal] = useState(false);
  const [copiedDailySummary, setCopiedDailySummary] = useState(false);
  const [savingThermalSwap, setSavingThermalSwap] = useState(false);
  const [thermalSwapNotice, setThermalSwapNotice] = useState<string | null>(null);

  const thermalRollItem = useMemo(
    () =>
      supplyItems.find(
        (item) =>
          item.id === 'desc-bobina-termica' ||
          item.name.toLowerCase().includes('bobina térmica') ||
          item.name.toLowerCase().includes('bobina termica')
      ) || null,
    [supplyItems]
  );
  const thermalRollsCount = thermalRollItem ? Math.max(0, thermalRollItem.currentStock) : 0;
  const isThermalRollLow = thermalRollItem !== null && thermalRollsCount <= 3;

  const handleRegisterThermalSwap = async (rollsUsed: number) => {
    if (!thermalRollItem) return;
    if (rollsUsed <= 0) {
      setThermalSwapNotice('Conferido: nenhuma bobina trocada hoje.');
      return;
    }
    setSavingThermalSwap(true);
    setThermalSwapNotice(null);
    try {
      const nextStock = Math.max(0, thermalRollItem.currentStock - rollsUsed);
      await updateSupplyStock(thermalRollItem.id, nextStock);
      setThermalSwapNotice(
        `Baixa registrada (-${rollsUsed} ${rollsUsed === 1 ? 'rolo' : 'rolos'}). Restam ${nextStock} rolo(s) em estoque.`
      );
    } catch {
      setThermalSwapNotice('Não foi possível atualizar o estoque de bobina agora.');
    } finally {
      setSavingThermalSwap(false);
    }
  };

  useEffect(() => {
    const anyModalOpen =
      showShiftReportModal || Boolean(pendingProtectedAction) || showDailyCloseModal;
    if (!anyModalOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowShiftReportModal(false);
        setPendingProtectedAction(null);
        setShowDailyCloseModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showShiftReportModal, pendingProtectedAction, showDailyCloseModal]);

  const ignoredTestOrdersCount = useMemo(
    () => orders.filter((o) => o.isTestOrder).length,
    [orders]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.workflowStatus === 'cancelado' || o.isTestOrder) return false;
      if (filterMode === 'todos') return true;
      const dKey = o.dateKey || todayKey;
      if (filterMode === 'mes') return dKey.startsWith(selectedMonth);
      const target = filterMode === 'hoje' ? todayKey : selectedDate;
      return dKey === target;
    });
  }, [orders, filterMode, todayKey, selectedDate, selectedMonth]);

  const filteredEntries = useMemo(() => {
    return financialEntries.filter((e) => {
      if (filterMode === 'todos') return true;
      if (filterMode === 'mes') return (e.dateKey || '').startsWith(selectedMonth);
      const target = filterMode === 'hoje' ? todayKey : selectedDate;
      return e.dateKey === target;
    });
  }, [financialEntries, filterMode, todayKey, selectedDate, selectedMonth]);

  // Suggestion #9: Automatic Mon–Sat Weekly Summary vs. Previous Week
  const weeklySummary = useMemo(() => {
    const [yStr, mStr, dStr] = todayKey.split('-');
    const todayUtc = new Date(
      Date.UTC(Number(yStr) || 2026, (Number(mStr) || 1) - 1, Number(dStr) || 1)
    );
    const weekday = todayUtc.getUTCDay(); // 0=Sun..6=Sat
    // If today is Sunday, show the Mon–Sat week that just closed (6 days ago -> yesterday)
    const daysSinceMonday = weekday === 0 ? 6 : weekday - 1;
    const mondayUtc = new Date(todayUtc.getTime() - daysSinceMonday * 86_400_000);
    const saturdayUtc = new Date(mondayUtc.getTime() + 5 * 86_400_000);
    const prevMondayUtc = new Date(mondayUtc.getTime() - 7 * 86_400_000);
    const prevSaturdayUtc = new Date(prevMondayUtc.getTime() + 5 * 86_400_000);

    const toIso = (dt: Date) =>
      `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
        dt.getUTCDate()
      ).padStart(2, '0')}`;
    const toBr = (dt: Date) =>
      `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(
        2,
        '0'
      )}`;

    const curStart = toIso(mondayUtc);
    const curEnd = toIso(saturdayUtc);
    const prevStart = toIso(prevMondayUtc);
    const prevEnd = toIso(prevSaturdayUtc);

    const validOrders = orders.filter(
      (o) => o.workflowStatus !== 'cancelado' && !o.isTestOrder
    );
    const currentWeekOrders = validOrders.filter((o) => {
      const k = o.dateKey || todayKey;
      return k >= curStart && k <= curEnd;
    });
    const prevWeekOrders = validOrders.filter((o) => {
      const k = o.dateKey || todayKey;
      return k >= prevStart && k <= prevEnd;
    });

    const curRevenue = currentWeekOrders.reduce((s, o) => s + o.total, 0);
    const prevRevenue = prevWeekOrders.reduce((s, o) => s + o.total, 0);
    const revenueDeltaPct =
      prevRevenue > 0
        ? Math.round(((curRevenue - prevRevenue) / prevRevenue) * 100)
        : null;

    let totalMarmitas = 0;
    const dishMap = new Map<string, number>();
    const deliveryDurations: number[] = [];

    currentWeekOrders.forEach((o) => {
      (o.dishes || []).forEach((d) => {
        totalMarmitas += 1;
        const name = d.dish?.name || 'Prato';
        dishMap.set(name, (dishMap.get(name) || 0) + 1);
      });
      const mins = computeOrderDeliveryMinutes(o);
      if (mins !== null && mins > 0 && mins <= 180) {
        deliveryDurations.push(mins);
      }
    });

    const topDishEntry = Array.from(dishMap.entries()).sort((a, b) => b[1] - a[1])[0];
    const avgDeliveryMinutes =
      deliveryDurations.length > 0
        ? Math.round(
            deliveryDurations.reduce((a, b) => a + b, 0) / deliveryDurations.length
          )
        : null;

    const rangeLabel = `Seg ${toBr(mondayUtc)} a Sáb ${toBr(saturdayUtc)}`;
    const deltaLabel =
      revenueDeltaPct !== null
        ? `${revenueDeltaPct >= 0 ? '+' : ''}${revenueDeltaPct}% vs. semana anterior (${formatBRL(prevRevenue)})`
        : prevWeekOrders.length === 0
          ? 'Sem base na semana anterior'
          : 'Estável';

    const reportText = [
      `*RESUMO SEMANAL · ${storeSettings.storeName.toUpperCase()}*`,
      `Período: ${rangeLabel}`,
      `Faturamento bruto: *${formatBRL(curRevenue)}* (${deltaLabel})`,
      `Pedidos válidos: *${currentWeekOrders.length}* · Marmitas: *${totalMarmitas}*`,
      `Prato campeão: *${topDishEntry ? `${topDishEntry[0]} (${topDishEntry[1]}x)` : 'Ainda sem vendas'}*`,
      `Tempo médio de entrega: *${avgDeliveryMinutes !== null ? `${avgDeliveryMinutes} min` : 'Sem entregas medidas'}*`,
    ].join('\n');

    const ownerDigits = String(storeSettings.ownerPhone || storeSettings.whatsappDigits || '').replace(/\D/g, '');
    const waPhone = ownerDigits.length >= 10 ? (ownerDigits.startsWith('55') ? ownerDigits : `55${ownerDigits}`) : '';
    const whatsappUrl = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(reportText)}`
      : `https://wa.me/?text=${encodeURIComponent(reportText)}`;

    return {
      rangeLabel,
      curRevenue,
      prevRevenue,
      revenueDeltaPct,
      deltaLabel,
      ordersCount: currentWeekOrders.length,
      totalMarmitas,
      championDishName: topDishEntry?.[0] || null,
      championDishQty: topDishEntry?.[1] || 0,
      avgDeliveryMinutes,
      reportText,
      whatsappUrl,
    };
  }, [orders, todayKey, storeSettings.storeName, storeSettings.ownerPhone, storeSettings.whatsappDigits]);

  const metrics = useMemo(() => {
    const ordersRevenue = filteredOrders.reduce((s, o) => s + o.total, 0);
    const deliveryFeesTotal = filteredOrders.reduce((s, o) => s + o.deliveryFee, 0);
    const manualIn = filteredEntries
      .filter((e) => e.type === 'entrada')
      .reduce((s, e) => s + e.amount, 0);
    const manualOut = filteredEntries
      .filter((e) => e.type === 'saida')
      .reduce((s, e) => s + e.amount, 0);

    const totalRevenue = ordersRevenue + manualIn;
    const netBalance = totalRevenue - manualOut;
    const avgTicket =
      filteredOrders.length > 0 ? ordersRevenue / filteredOrders.length : 0;

    const byPayment = {
      pix: filteredOrders
        .filter((o) => o.paymentMethod === 'pix')
        .reduce((s, o) => s + o.total, 0),
      dinheiro: filteredOrders
        .filter((o) => o.paymentMethod === 'dinheiro')
        .reduce((s, o) => s + o.total, 0),
      cartao: filteredOrders
        .filter((o) => o.paymentMethod === 'cartao')
        .reduce((s, o) => s + o.total, 0),
    };

    const bySource = {
      online: filteredOrders.filter((o) => !o.source || o.source === 'online').length,
      whatsapp: filteredOrders.filter((o) => o.source === 'whatsapp').length,
      balcao: filteredOrders.filter((o) => o.source === 'balcao').length,
    };

    const byPaymentCounts = {
      pix: filteredOrders.filter((o) => o.paymentMethod === 'pix').length,
      dinheiro: filteredOrders.filter((o) => o.paymentMethod === 'dinheiro').length,
      cartao: filteredOrders.filter((o) => o.paymentMethod === 'cartao').length,
    };

    let totalMarmitas = 0;
    let totalPorcoes = 0;
    let totalBebidas = 0;
    const dishCounts = new Map<string, number>();

    filteredOrders.forEach((order) => {
      (order.dishes || []).forEach((d) => {
        totalMarmitas += 1;
        const dishName = d.dish?.name || 'Prato';
        dishCounts.set(dishName, (dishCounts.get(dishName) || 0) + 1);
      });
      (order.portions || []).forEach((p) => {
        const qty = Number(p.quantity) || 0;
        if (p.item?.category === 'bebidas') {
          totalBebidas += qty;
        } else {
          totalPorcoes += qty;
        }
      });
    });

    const topDishes = Array.from(dishCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const capacityTarget = Math.max(1, storeSettings.dailyCapacityTarget || 180);
    const capacityPct = Math.min(
      100,
      Math.round((filteredOrders.length / capacityTarget) * 100)
    );

    return {
      ordersCount: filteredOrders.length,
      ordersRevenue,
      deliveryFeesTotal,
      manualIn,
      manualOut,
      totalRevenue,
      netBalance,
      avgTicket,
      byPayment,
      byPaymentCounts,
      bySource,
      totalMarmitas,
      totalPorcoes,
      totalBebidas,
      topDishes,
      capacityTarget,
      capacityPct,
    };
  }, [filteredOrders, filteredEntries, storeSettings.dailyCapacityTarget]);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const cleanDescription = sanitizeSingleLine(description, 240);
    const parsedAmount = parseBoundedCurrency(amountStr, 0.01, 100000);
    if (!cleanDescription || parsedAmount === null) {
      setFeedback({
        type: 'err',
        text: 'Informe descrição (até 240 caracteres) e valor válido entre R$ 0,01 e R$ 100.000,00.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const targetDate = filterMode === 'data' ? selectedDate : todayKey;
      const res = await saveFinancialEntry({
        id: `fin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: entryType,
        category,
        description: cleanDescription,
        amount: parsedAmount,
        paymentMethod,
        dateKey: targetDate,
        createdByUid: currentUser.uid,
      });
      setDescription('');
      setAmountStr('');
      setFeedback({
        type: 'ok',
        text: res.synced
          ? 'Lançamento registrado no caixa.'
          : 'Salvo offline — será sincronizado ao reconectar.',
      });
      if (!res.synced) onSyncNeeded();
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Tipo',
      'Referência',
      'Data',
      'Categoria/Atendimento',
      'Descrição/Cliente',
      'Pagamento',
      'Valor (R$)',
    ];
    const rows: string[][] = [];

    filteredOrders.forEach((o) => {
      rows.push([
        'Pedido',
        o.orderNumber,
        o.dateKey || todayKey,
        o.serviceType === 'entregar' ? 'Entrega' : 'Retirada',
        o.customerName,
        o.paymentMethod.toUpperCase(),
        o.total.toFixed(2),
      ]);
    });

    filteredEntries.forEach((entry) => {
      rows.push([
        entry.type === 'entrada' ? 'Entrada Manual' : 'Saída / Despesa',
        entry.id,
        entry.dateKey,
        entry.category,
        entry.description,
        entry.paymentMethod.toUpperCase(),
        (entry.type === 'saida' ? -entry.amount : entry.amount).toFixed(2),
      ]);
    });

    // Summary totals footer rows for accounting spreadsheet clarity
    rows.push(['', '', '', '', '', '', '']);
    rows.push([
      'RESUMO',
      'PEDIDOS',
      filterMode === 'mes' ? selectedMonth : filterMode === 'data' ? selectedDate : todayKey,
      `${filteredOrders.length} pedidos`,
      'Receita Bruta de Pedidos',
      'TOTAL',
      metrics.ordersRevenue.toFixed(2),
    ]);
    rows.push([
      'RESUMO',
      'ENTRADAS',
      filterMode === 'mes' ? selectedMonth : filterMode === 'data' ? selectedDate : todayKey,
      'Caixa',
      'Entradas Manuais',
      'TOTAL',
      metrics.manualIn.toFixed(2),
    ]);
    rows.push([
      'RESUMO',
      'SAIDAS',
      filterMode === 'mes' ? selectedMonth : filterMode === 'data' ? selectedDate : todayKey,
      'Despesas',
      'Saídas / Despesas',
      'TOTAL',
      (-metrics.manualOut).toFixed(2),
    ]);
    rows.push([
      'RESUMO',
      'SALDO',
      filterMode === 'mes' ? selectedMonth : filterMode === 'data' ? selectedDate : todayKey,
      'Fechamento',
      'Saldo Líquido do Período',
      'LÍQUIDO',
      metrics.netBalance.toFixed(2),
    ]);

    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map((cols) =>
          cols
            .map((c) => `"${sanitizeSpreadsheetCell(c).replace(/"/g, '""')}"`)
            .join(';')
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix =
      filterMode === 'mes'
        ? selectedMonth
        : filterMode === 'data'
          ? selectedDate
          : filterMode === 'todos'
            ? 'historico_completo'
            : todayKey;
    link.download = `farofa_suburbana_financeiro_${suffix}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const requestProtectedExport = (action: 'csv' | 'print80mm') => {
    if (isDeveloperBypass || ownerExportUnlocked) {
      if (action === 'csv') handleExportCsv();
      else setShowShiftReportModal(true);
      return;
    }
    setOwnerPasswordInput('');
    setOwnerPasswordError(null);
    setPendingProtectedAction(action);
  };

  const handleConfirmOwnerPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingProtectedAction || !ownerPasswordInput.trim()) {
      setOwnerPasswordError('Digite a senha do Administrador.');
      return;
    }
    setVerifyingOwnerPassword(true);
    setOwnerPasswordError(null);
    try {
      const resp = await fetch('/api/admin/verify-owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: ownerPasswordInput }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        authorized?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.authorized) {
        setOwnerPasswordError(data.error || 'Senha incorreta. Tente novamente.');
        return;
      }
      const nextAction = pendingProtectedAction;
      setOwnerExportUnlocked(true);
      setPendingProtectedAction(null);
      setOwnerPasswordInput('');
      if (nextAction === 'csv') {
        handleExportCsv();
      } else {
        setShowShiftReportModal(true);
      }
    } catch {
      setOwnerPasswordError('Erro de conexão ao validar a senha. Tente novamente.');
    } finally {
      setVerifyingOwnerPassword(false);
    }
  };

  // Consolidated Today Closing Metrics (always strictly for todayKey, excluding cancelled & test orders)
  const todayClosing = useMemo(() => {
    const todayOrders = orders.filter(
      (o) =>
        o.workflowStatus !== 'cancelado' &&
        !o.isTestOrder &&
        (o.dateKey || todayKey) === todayKey
    );
    const todayEntries = financialEntries.filter((e) => e.dateKey === todayKey);

    const ordersRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
    const deliveryFees = todayOrders.reduce((s, o) => s + o.deliveryFee, 0);
    const manualIn = todayEntries
      .filter((e) => e.type === 'entrada')
      .reduce((s, e) => s + e.amount, 0);
    const manualOut = todayEntries
      .filter((e) => e.type === 'saida')
      .reduce((s, e) => s + e.amount, 0);
    const pixTotal = todayOrders
      .filter((o) => o.paymentMethod === 'pix')
      .reduce((s, o) => s + o.total, 0);
    const cashTotal = todayOrders
      .filter((o) => o.paymentMethod === 'dinheiro')
      .reduce((s, o) => s + o.total, 0);
    const cashChangeCarried = todayOrders
      .filter((o) => o.paymentMethod === 'dinheiro')
      .reduce((s, o) => {
        const changeFor = Number(o.changeFor || 0);
        if (changeFor > o.total) {
          return s + (changeFor - o.total);
        }
        return s;
      }, 0);
    const cardTotal = todayOrders
      .filter((o) => o.paymentMethod === 'cartao')
      .reduce((s, o) => s + o.total, 0);
    const marmitasCount = todayOrders.reduce((s, o) => s + (o.dishes?.length || 0), 0);
    const netBalance = ordersRevenue + manualIn - manualOut;

    // Automatic per-courier settlement summary for immediate shift closing
    const courierMap = new Map<
      string,
      {
        name: string;
        deliveries: number;
        feesTotal: number;
        cashCollected: number;
        changeCarried: number;
        durationSum: number;
        timedRuns: number;
      }
    >();
    todayOrders
      .filter((o) => o.serviceType === 'entregar')
      .forEach((o) => {
        const key = o.courierId || o.courierName || 'sem-entregador';
        const matchedCourier = couriers.find((c) => c.id === o.courierId);
        const label =
          matchedCourier?.name ||
          o.courierName?.trim() ||
          'Sem motociclista atribuído';
        const current = courierMap.get(key) || {
          name: label,
          deliveries: 0,
          feesTotal: 0,
          cashCollected: 0,
          changeCarried: 0,
          durationSum: 0,
          timedRuns: 0,
        };
        current.deliveries += 1;
        current.feesTotal += Number(o.deliveryFee || 0);
        const durationMin = computeOrderDeliveryMinutes(o);
        if (durationMin !== null) {
          current.durationSum += durationMin;
          current.timedRuns += 1;
        }
        if (o.paymentMethod === 'dinheiro') {
          current.cashCollected += Number(o.total || 0);
          const changeFor = Number(o.changeFor || 0);
          if (changeFor > o.total) {
            current.changeCarried += changeFor - o.total;
          }
        }
        courierMap.set(key, current);
      });
    const courierBreakdown = Array.from(courierMap.values())
      .map((item) => ({
        ...item,
        avgDeliveryMinutes:
          item.timedRuns > 0 ? Math.round(item.durationSum / item.timedRuns) : null,
      }))
      .sort((a, b) => b.feesTotal - a.feesTotal);

    const summaryText = [
      `*FECHAMENTO DE CAIXA & REPASSE — ${storeSettings.storeName.toUpperCase()}*`,
      `Data: ${todayKey.split('-').reverse().join('/')} · ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
      ``,
      `*PRODUÇÃO DO DIA*`,
      `• Pedidos válidos: ${todayOrders.length}`,
      `• Marmitas produzidas: ${marmitasCount}`,
      ``,
      `*RECEBIMENTOS & TROCO*`,
      `• PIX: ${formatBRL(pixTotal)}`,
      `• Cartão: ${formatBRL(cardTotal)}`,
      `• Dinheiro (Vendas): ${formatBRL(cashTotal)}`,
      `• Troco levado na rua: ${formatBRL(cashChangeCarried)}`,
      `• Taxas de entrega (total): ${formatBRL(deliveryFees)}`,
      ...(courierBreakdown.length > 0
        ? [
            ``,
            `*REPASSE POR MOTOBOY (TAXAS DO TURNO)*`,
            ...courierBreakdown.map(
              (cb) =>
                `• ${cb.name}: ${cb.deliveries} ent. · Taxas ${formatBRL(cb.feesTotal)}${
                  cb.avgDeliveryMinutes !== null
                    ? ` · Tempo médio ${cb.avgDeliveryMinutes} min`
                    : ''
                }${
                  cb.cashCollected > 0
                    ? ` · Dinheiro em mãos ${formatBRL(cb.cashCollected)}`
                    : ''
                }`
            ),
          ]
        : []),
      ``,
      `*CAIXA CONSOLIDADO*`,
      `• Receita Pedidos: ${formatBRL(ordersRevenue)}`,
      `• Entradas Manuais: +${formatBRL(manualIn)}`,
      `• Saídas / Despesas: -${formatBRL(manualOut)}`,
      `• *SALDO LÍQUIDO DO DIA: ${formatBRL(netBalance)}*`,
      ...(thermalRollItem
        ? [
            ``,
            `*BOBINA TÉRMICA 80MM*`,
            `• Restante em estoque: ${thermalRollsCount} rolo(s) (≈ ${(thermalRollsCount * 130).toLocaleString('pt-BR')} comandas)${
              isThermalRollLow ? ' ⚠️ COMPRAR CAIXA!' : ''
            }`,
          ]
        : []),
    ].join('\n');

    const rawOwnerPhone = (
      storeSettings.ownerPhone ||
      storeSettings.whatsappDigits ||
      ''
    ).replace(/\D/g, '');
    const ownerWaDigits =
      rawOwnerPhone.length >= 10
        ? rawOwnerPhone.startsWith('55')
          ? rawOwnerPhone
          : `55${rawOwnerPhone}`
        : storeSettings.whatsappDigits;

    return {
      ordersCount: todayOrders.length,
      marmitasCount,
      ordersRevenue,
      deliveryFees,
      manualIn,
      manualOut,
      pixTotal,
      cashTotal,
      cashChangeCarried,
      cardTotal,
      netBalance,
      courierBreakdown,
      summaryText,
      ownerWhatsappUrl: `https://wa.me/${ownerWaDigits}?text=${encodeURIComponent(summaryText)}`,
    };
  }, [
    orders,
    couriers,
    financialEntries,
    todayKey,
    storeSettings,
    thermalRollItem,
    thermalRollsCount,
    isThermalRollLow,
  ]);

  const handleCopyDailySummary = async () => {
    try {
      await navigator.clipboard.writeText(todayClosing.summaryText);
      setCopiedDailySummary(true);
      window.setTimeout(() => setCopiedDailySummary(false), 2500);
    } catch {
      setFeedback({ type: 'err', text: 'Não foi possível copiar automaticamente.' });
    }
  };

  return (
    <div className="space-y-4 font-brand-sans">
      {/* Period Filters + CSV Export (Symmetrical Grids) */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
            <button
              type="button"
              onClick={() => setFilterMode('hoje')}
              className={`w-full min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider leading-tight flex items-center justify-center text-center transition-colors ${
                filterMode === 'hoje'
                  ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                  : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
              }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('mes')}
              className={`w-full min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider leading-tight flex items-center justify-center text-center transition-colors ${
                filterMode === 'mes'
                  ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                  : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
              }`}
            >
              Mensal
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('data')}
              className={`w-full min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider leading-tight flex items-center justify-center text-center transition-colors ${
                filterMode === 'data'
                  ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                  : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
              }`}
            >
              Por Data
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('todos')}
              className={`w-full min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider leading-tight flex items-center justify-center text-center transition-colors ${
                filterMode === 'todos'
                  ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                  : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
              }`}
            >
              Todo Histórico
            </button>
          </div>

          {filterMode === 'mes' && (
            <input
              type="month"
              aria-label="Selecionar mês do relatório financeiro"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price shrink-0"
            />
          )}

          {filterMode === 'data' && (
            <input
              type="date"
              aria-label="Selecionar data do relatório financeiro"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[44px] px-3 py-1.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price shrink-0"
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowDailyCloseModal(true)}
            className="flex-1 sm:flex-none min-h-[44px] px-4 py-1.5 rounded-[3px] bg-[#F0B41E] hover:brightness-95 text-[#2D1C15] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shadow-sm transition-all"
          >
            <CheckCircle2 className="w-4 h-4 text-[#2D1C15] shrink-0" />
            <span className="truncate">Fechar Caixa</span>
          </button>

          <VerticalOverflowMenu
            title="Financeiro · Ferramentas & Exportar"
            triggerAriaLabel="Ferramentas secundárias, relatórios e exportação financeira"
          >
            {(closeMenu) => (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowCourierSettlementModal(true);
                    closeMenu();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  <MotorcycleIcon className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span className="truncate">Repasse Motoboys</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    requestProtectedExport('print80mm');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  {!isDeveloperBypass && !ownerExportUnlocked ? (
                    <Lock className="w-4 h-4 text-[#9A6700] shrink-0" />
                  ) : (
                    <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                  )}
                  <span className="truncate">Imprimir Fechamento 80mm</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    requestProtectedExport('csv');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  {!isDeveloperBypass && !ownerExportUnlocked ? (
                    <Lock className="w-4 h-4 text-[#9A6700] shrink-0" />
                  ) : (
                    <Download className="w-4 h-4 text-[#3E482A] shrink-0" />
                  )}
                  <span className="truncate">
                    {filterMode === 'mes' ? 'Planilha Mês (CSV)' : 'Exportar CSV'}
                  </span>
                </button>

                {onOpenFinancialGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      onOpenFinancialGuide();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-md bg-[#EEF3EB] hover:bg-[#E1EAD9] text-[#3E482A] text-xs font-semibold flex items-center gap-2 transition-colors"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span className="truncate">Guia Financeiro & Sabedoria</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      setShowResetFirstSaleModal(true);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-md bg-[#FEF2F2] hover:bg-red-100 text-[#991B1B] text-xs font-semibold flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span className="truncate">Zerar Pedidos e Ganhos (1ª Venda)</span>
                  </button>
                )}
              </div>
            )}
          </VerticalOverflowMenu>
        </div>
      </div>

      {ignoredTestOrdersCount > 0 && (
        <div className="bg-[#FBF0CE]/70 border border-[#2D1C15]/15 rounded-xl px-3.5 py-2 text-[11px] font-semibold text-[#2D1C15]">
          Modo Treinamento ativo:{' '}
          <strong className="font-price">{ignoredTestOrdersCount}</strong> pedido(s) marcado(s) como{' '}
          <strong>[TESTE]</strong> foram automaticamente excluídos deste relatório financeiro.
        </div>
      )}

      {/* Panoramic Subsection Switcher (Financeiro — Symmetrical 6-item grid) */}
      <SubsectionJumpBar
        title="Financeiro"
        activeId={financeSubView}
        allowCollapseActive
        onSelect={(id) =>
          setFinanceSubView(
            id as 'resumo' | 'caixa_notas' | 'calculadora' | 'pagamentos' | 'caixa' | 'todos' | ''
          )
        }
        items={[
          { id: 'resumo', label: 'Resumo & Metas' },
          { id: 'caixa_notas', label: 'Caixa & Notas' },
          { id: 'calculadora', label: 'Custos & Lucros' },
          {
            id: 'pagamentos',
            label: 'Pagamentos',
            count: financialEntries.filter(
              (e) => e.type === 'saida' && (e.paymentStatus || 'pago') !== 'pago'
            ).length,
            tone: financialEntries.some(
              (e) =>
                e.type === 'saida' &&
                (e.paymentStatus || 'pago') !== 'pago' &&
                (e.dueDate || e.dateKey) <= todayKey
            )
              ? 'alert'
              : 'default',
          },
          {
            id: 'caixa',
            label: 'Lançar / Extrato',
            count: filteredEntries.length,
          },
          { id: 'todos', label: 'Ver Tudo' },
        ]}
      />

      {/* Entidades 05 & 07 — Resumo Diário Lagom (4 Números) + Alerta Dia de Pico + R$ 0 */}
      {(financeSubView === 'todos' || financeSubView === 'resumo') && (
        <AdminLagomDailyBriefAndPeakAlert
          todayOrdersCount={filteredOrders.length}
          todayRevenue={metrics.ordersRevenue}
          avgTicket={metrics.avgTicket}
          topDishLabel={weeklySummary.championDishName || 'Aguardando pedidos'}
          topDishQty={weeklySummary.championDishQty}
          onOpenCashierTools={() => setFinanceSubView('caixa_notas')}
        />
      )}

      {/* Calculadora de Caixa (PIX · Dinheiro/Troco · Crédito · Débito · Voucher) + Bloco de Notas */}
      {(financeSubView === 'todos' || financeSubView === 'caixa_notas') && (
        <CashierSplitCalculatorAndNotesPanel />
      )}

      {/* Real-Time Editable Cost & Profit Calculator */}
      {(financeSubView === 'todos' || financeSubView === 'calculadora') && (
        <ProfitabilityCalculatorPanel
          suggestedAvgTicket={metrics.avgTicket}
          menuItems={menuItems}
          isAdmin={isAdmin}
          currentUserUid={currentUser?.uid}
          currentUserEmail={currentUser?.email}
          simulationTopic={simulationTopic}
          onClearSimulationTopic={onClearSimulationTopic}
        />
      )}

      {/* Suggestion #9: Automatic Mon–Sat Weekly Summary */}
      {(financeSubView === 'todos' || financeSubView === 'resumo') && (
        <section
          aria-label="Resumo Semanal Automático de Segunda a Sábado"
          className="bg-[#FFFDF7] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarRange className="w-4 h-4 text-[#3E482A] shrink-0" />
              <div className="min-w-0">
                <h3 className="font-brand-impact text-base text-[#2D1C15] uppercase tracking-wide">
                  Resumo Semanal Automático (Seg–Sáb)
                </h3>
                <p className="text-[11px] text-[#6B4D3E]">
                  {weeklySummary.rangeLabel} · comparativo direto com a semana anterior
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(weeklySummary.reportText);
                    setWeeklyCopied(true);
                    window.setTimeout(() => setWeeklyCopied(false), 3000);
                  } catch {
                    setFeedback({
                      type: 'err',
                      text: 'Não foi possível copiar o resumo semanal automaticamente.',
                    });
                  }
                }}
                className="min-h-[40px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                {weeklyCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
              <a
                href={weeklySummary.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#F0B41E]" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Faturamento da Semana
              </p>
              <p className="font-price font-bold text-xl text-[#2D1C15] mt-0.5 tabular-nums">
                {formatBRL(weeklySummary.curRevenue)}
              </p>
              <p
                className={`text-[11px] font-semibold mt-0.5 ${
                  weeklySummary.revenueDeltaPct !== null && weeklySummary.revenueDeltaPct < 0
                    ? 'text-red-700'
                    : 'text-[#3E482A]'
                }`}
              >
                {weeklySummary.deltaLabel}
              </p>
            </div>

            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-[#B8820A]" />
                <span>Prato Campeão</span>
              </p>
              <p className="text-sm font-bold text-[#2D1C15] mt-1 truncate">
                {weeklySummary.championDishName || 'Sem vendas na semana'}
              </p>
              <p className="text-[11px] text-[#6B4D3E] font-price mt-0.5">
                {weeklySummary.championDishQty > 0
                  ? `${weeklySummary.championDishQty} un · ${weeklySummary.totalMarmitas} marmitas totais`
                  : `${weeklySummary.ordersCount} pedido(s) válido(s)`}
              </p>
            </div>

            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>Tempo Médio de Entrega</span>
              </p>
              <p className="font-price font-bold text-xl text-[#2D1C15] mt-0.5 tabular-nums">
                {weeklySummary.avgDeliveryMinutes !== null
                  ? `${weeklySummary.avgDeliveryMinutes} min`
                  : '—'}
              </p>
              <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                {weeklySummary.ordersCount} pedido(s) válido(s) no período
              </p>
            </div>
          </div>
        </section>
      )}

      {/* KPI Cards */}
      {(financeSubView === 'todos' || financeSubView === 'resumo') && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#FFFFFF] border border-[#3E482A]/30 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-[#3E482A] text-[11px] font-bold uppercase tracking-wider">
            <span>Receita Pedidos</span>
            <ArrowUpCircle className="w-4 h-4" />
          </div>
          <p className="font-price font-bold text-2xl text-[#2D1C15] mt-1">
            {formatBRL(metrics.ordersRevenue)}
          </p>
          <p className="text-[11px] text-[#6B4D3E] font-price">
            {metrics.ordersCount} pedidos • Ticket: {formatBRL(metrics.avgTicket)}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-red-200 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-red-700 text-[11px] font-bold uppercase tracking-wider">
            <span>Saídas / Despesas</span>
            <ArrowDownCircle className="w-4 h-4" />
          </div>
          <p className="font-price font-bold text-2xl text-[#2D1C15] mt-1">
            {formatBRL(metrics.manualOut)}
          </p>
          <p className="text-[11px] text-[#6B4D3E] font-price">
            Entradas extras: {formatBRL(metrics.manualIn)}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider">
            <span>Saldo Líquido</span>
            <Wallet className="w-4 h-4 text-[#3E482A]" />
          </div>
          <p
            className={`font-price font-bold text-2xl mt-1 ${
              metrics.netBalance >= 0 ? 'text-[#3E482A]' : 'text-red-700'
            }`}
          >
            {formatBRL(metrics.netBalance)}
          </p>
          <p className="text-[11px] text-[#6B4D3E] font-price">
            Pratos/extras: {formatBRL(Math.max(0, metrics.ordersRevenue - metrics.deliveryFeesTotal))} · Taxas: {formatBRL(metrics.deliveryFeesTotal)}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-[#6B4D3E] text-[11px] font-bold uppercase tracking-wider">
            <span>Meta Diária ({metrics.capacityTarget})</span>
            <BarChart3 className="w-4 h-4 text-[#3E482A]" />
          </div>
          <p className="font-price font-bold text-2xl text-[#2D1C15] mt-1">
            {metrics.ordersCount} / {metrics.capacityTarget}{' '}
            <span className="text-xs font-semibold text-[#3E482A]">({metrics.capacityPct}%)</span>
          </p>
          <progress
            max={100}
            value={metrics.capacityPct}
            aria-label="Progresso da meta diária"
            className="w-full h-2 mt-1.5 appearance-none overflow-hidden rounded-full bg-[#F8F2EA] [&::-webkit-progress-bar]:bg-[#F8F2EA] [&::-webkit-progress-value]:bg-[#3E482A] [&::-moz-progress-bar]:bg-[#3E482A]"
          />
        </div>
      </div>
      )}

      {/* Payment Organization & Detailed Reconciliation */}
      {(financeSubView === 'todos' || financeSubView === 'pagamentos') && (
        <AdminPaymentsOrganizerPanel
          financialEntries={financialEntries}
          orders={filteredOrders}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onSyncNeeded={onSyncNeeded}
        />
      )}

      {/* Add Manual Financial Entry + History */}
      {(financeSubView === 'todos' || financeSubView === 'caixa') && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <form
          onSubmit={handleAddEntry}
          className="lg:col-span-5 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]"
        >
          <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase">
            Lançar Movimentação no Caixa
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEntryType('saida');
                setCategory(EXPENSE_CATEGORIES[0]);
              }}
              className={`min-h-[44px] py-2 rounded-[3px] text-xs font-semibold uppercase tracking-wider transition-colors ${
                entryType === 'saida'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
              }`}
            >
              Saída / Despesa
            </button>
            <button
              type="button"
              onClick={() => {
                setEntryType('entrada');
                setCategory(INCOME_CATEGORIES[0]);
              }}
              className={`min-h-[44px] py-2 rounded-[3px] text-xs font-semibold uppercase tracking-wider transition-colors ${
                entryType === 'entrada'
                  ? 'bg-[#3E482A] text-[#FAF6EA] shadow-sm'
                  : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
              }`}
            >
              Entrada Extra
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
              >
                {(entryType === 'saida' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Meio
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(
                    e.target.value as 'pix' | 'dinheiro' | 'cartao' | 'outro'
                  )
                }
                className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
              >
                <option value="pix">PIX</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="cartao">Cartão</option>
                <option value="outro">Outro</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Descrição *
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Compra de frango e arroz, diária motoboy..."
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Valor (R$) *
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price"
            />
          </div>

          {feedback && (
            <p
              className={`text-xs font-bold rounded-lg px-2.5 py-1.5 border ${
                feedback.type === 'err'
                  ? 'text-red-800 bg-red-50 border-red-200'
                  : 'text-[#3E482A] bg-[#EEF3EB] border-[#3E482A]/25'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-quiet-primary w-full min-h-[44px] py-2.5 disabled:opacity-60 font-brand-sans text-xs flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : 'Registrar Lançamento'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-2.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between">
            <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase">
              Lançamentos Manuais (<span className="font-price">{filteredEntries.length}</span>)
            </h3>
          </div>

          {filteredEntries.length === 0 ? (
            <p className="text-xs text-[#6B4D3E] py-8 text-center">
              Nenhuma entrada ou despesa manual registrada para o período selecionado.
            </p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {filteredEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase ${
                          entry.type === 'entrada'
                            ? 'bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A]'
                            : 'bg-red-50 border border-red-200 text-red-800'
                        }`}
                      >
                        {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                      </span>
                      <span className="text-[#6B4D3E] text-[11px]">{entry.category}</span>
                      <span className="font-price text-[#6B4D3E]/70 text-[10px]">{entry.dateKey}</span>
                    </div>
                    <p className="font-bold text-[#2D1C15] mt-0.5 truncate">{entry.description}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-price font-bold text-sm ${
                        entry.type === 'entrada' ? 'text-[#3E482A]' : 'text-red-700'
                      }`}
                    >
                      {entry.type === 'saida' ? '-' : '+'}
                      {formatBRL(entry.amount)}
                    </span>
                    {isAdmin && (
                      confirmDeleteEntryId === entry.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEntryId(null)}
                            className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[#2D1C15] text-xs font-bold"
                          >
                            Não
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteFinancialEntry(entry.id);
                              setConfirmDeleteEntryId(null);
                            }}
                            className="min-h-[44px] px-3 rounded-[3px] bg-red-600 text-white text-xs font-bold"
                          >
                            Apagar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEntryId(entry.id)}
                          title="Excluir lançamento"
                          aria-label={`Excluir ${entry.description}`}
                          className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FFFFFF] border border-red-200 text-red-700 hover:bg-red-50 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
      {/* 80mm Thermal Shift Closing Report Modal */}
      {showShiftReportModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowShiftReportModal(false);
            }}
          >
            <div className="comanda-print-root w-full max-w-sm bg-white text-neutral-900 rounded-2xl p-5 space-y-3 shadow-2xl font-mono text-xs">
            <div className="text-center border-b-2 border-dashed border-neutral-800 pb-2.5">
              {/* Twin Olive Bud Monochrome Thermal Mark */}
              <svg
                viewBox="0 0 48 16"
                className="w-10 h-3.5 mx-auto mb-1 text-neutral-900"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M24 14 V9" />
                <path d="M24 10 C19 8 15 6 11 4 C14 9 18 11 24 10 Z" />
                <path d="M24 10 C29 8 33 6 37 4 C34 9 30 11 24 10 Z" />
              </svg>
              <p className="font-black text-sm uppercase tracking-wide">
                {storeSettings.storeName}
              </p>
              <p className="text-[11px] font-bold uppercase mt-0.5">
                FECHAMENTO DE TURNO (80MM)
              </p>
              <p className="text-[10px] mt-0.5">
                Período:{' '}
                {filterMode === 'hoje'
                  ? `Hoje (${todayKey})`
                  : filterMode === 'data'
                    ? selectedDate
                    : 'Todo o Histórico'}
              </p>
              <p className="text-[10px]">
                Emitido em: {new Date().toLocaleString('pt-BR')}
              </p>
            </div>

            {/* Production Volume */}
            <div className="border-b border-dashed border-neutral-500 pb-2 space-y-1">
              <p className="font-bold uppercase">PRODUÇÃO DO EXPEDIENTE</p>
              <div className="flex justify-between">
                <span>Pedidos válidos:</span>
                <strong>{metrics.ordersCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Total de Marmitas:</span>
                <strong>{metrics.totalMarmitas}</strong>
              </div>
              <div className="flex justify-between">
                <span>Porções / Adicionais:</span>
                <strong>{metrics.totalPorcoes}</strong>
              </div>
              <div className="flex justify-between">
                <span>Bebidas:</span>
                <strong>{metrics.totalBebidas}</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-dotted border-neutral-400">
                <span>Ticket Médio:</span>
                <strong>{formatBRL(metrics.avgTicket)}</strong>
              </div>
            </div>

            {/* Top Dishes Breakdown */}
            {metrics.topDishes.length > 0 && (
              <div className="border-b border-dashed border-neutral-500 pb-2 space-y-0.5">
                <p className="font-bold uppercase mb-1">SAÍDA POR PRATO</p>
                {metrics.topDishes.map(([dishName, count]) => (
                  <div key={dishName} className="flex justify-between gap-2 text-[11px]">
                    <span className="truncate">{dishName}</span>
                    <strong className="shrink-0">{count}x</strong>
                  </div>
                ))}
              </div>
            )}

            {/* Revenue by Payment Method */}
            <div className="border-b border-dashed border-neutral-500 pb-2 space-y-1">
              <p className="font-bold uppercase">FATURAMENTO POR PAGAMENTO</p>
              <div className="flex justify-between">
                <span>PIX ({metrics.byPaymentCounts.pix} ped.):</span>
                <strong>{formatBRL(metrics.byPayment.pix)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Dinheiro ({metrics.byPaymentCounts.dinheiro} ped.):</span>
                <strong>{formatBRL(metrics.byPayment.dinheiro)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Cartão ({metrics.byPaymentCounts.cartao} ped.):</span>
                <strong>{formatBRL(metrics.byPayment.cartao)}</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-dotted border-neutral-400">
                <span>Canais (Onl/Wpp/Balc):</span>
                <strong>
                  {metrics.bySource.online}/{metrics.bySource.whatsapp}/
                  {metrics.bySource.balcao}
                </strong>
              </div>
            </div>

            {/* Cash Summary */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Receita de Pedidos:</span>
                <span>{formatBRL(metrics.ordersRevenue)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxas de Entrega:</span>
                <span>{formatBRL(metrics.deliveryFeesTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Entradas Extras:</span>
                <span>+{formatBRL(metrics.manualIn)}</span>
              </div>
              <div className="flex justify-between">
                <span>Saídas / Despesas:</span>
                <span>-{formatBRL(metrics.manualOut)}</span>
              </div>
              <div className="flex justify-between font-black text-sm pt-1.5 border-t-2 border-dashed border-neutral-800">
                <span>SALDO LÍQUIDO:</span>
                <span>{formatBRL(metrics.netBalance)}</span>
              </div>
            </div>

            <div className="print:hidden flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-sans font-bold uppercase text-xs flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir 80mm</span>
              </button>
              <button
                type="button"
                onClick={() => setShowShiftReportModal(false)}
                className="px-3 py-2.5 rounded-[3px] bg-neutral-200 text-neutral-900 font-sans font-bold uppercase text-xs flex items-center justify-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>Fechar</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Owner Password Guard Modal for CSV & 80mm Exports */}
      {pendingProtectedAction &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmação de senha do proprietário para exportação financeira"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPendingProtectedAction(null);
            }}
          >
            <form
              onSubmit={handleConfirmOwnerPassword}
              className="w-full max-w-sm bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2D1C15]"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#2D1C15]/10 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#3E482A] shrink-0" />
                  <div>
                    <h3 className="font-brand-impact text-lg uppercase leading-tight">
                      Confirmação do Dono
                    </h3>
                    <p className="text-[11px] text-[#6B4D3E]">
                      {pendingProtectedAction === 'csv'
                        ? 'Digite a senha do Administrador para exportar o CSV financeiro.'
                        : 'Digite a senha do Administrador para emitir o Fechamento 80mm.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingProtectedAction(null)}
                  aria-label="Fechar confirmação de senha"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase text-[#6B4D3E]">
                  Senha do Administrador
                </label>
                <input
                  type="password"
                  autoFocus
                  value={ownerPasswordInput}
                  onChange={(e) => setOwnerPasswordInput(e.target.value)}
                  placeholder="Digite a senha de proteção"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/20 text-sm text-[#2D1C15]"
                />
              </div>

              {ownerPasswordError && (
                <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {ownerPasswordError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPendingProtectedAction(null)}
                  className="min-h-[44px] rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs font-bold uppercase text-[#2D1C15]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={verifyingOwnerPassword}
                  className="btn-quiet-primary min-h-[44px] text-xs font-bold uppercase disabled:opacity-50"
                >
                  {verifyingOwnerPassword ? 'Validando...' : 'Liberar'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* 1-Click Daily Cash Closing Modal */}
      {showDailyCloseModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Fechar Caixa do Dia"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDailyCloseModal(false);
            }}
          >
            <div className="w-full max-w-md bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2D1C15] my-auto">
              <div className="flex items-start justify-between gap-2 border-b border-[#2D1C15]/10 pb-3">
                <div>
                  <h3 className="font-brand-impact text-xl uppercase leading-tight">
                    Fechamento do Caixa — Hoje
                  </h3>
                  <p className="text-[11px] text-[#6B4D3E]">
                    Resumo consolidado de {todayKey.split('-').reverse().join('/')} (exclui cancelados e [TESTE])
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDailyCloseModal(false)}
                  aria-label="Fechar modal fechamento do caixa"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#F8F2EA] rounded-lg p-2.5 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">Pedidos / Marmitas</p>
                  <p className="font-price font-bold text-base text-[#2D1C15] mt-0.5">
                    {todayClosing.ordersCount} ped. · {todayClosing.marmitasCount} marm.
                  </p>
                </div>
                <div className="bg-[#EEF3EB] rounded-lg p-2.5 border border-[#3E482A]/25">
                  <p className="text-[#3E482A] font-bold">Saldo Líquido</p>
                  <p className="font-price font-bold text-base text-[#3E482A] mt-0.5">
                    {formatBRL(todayClosing.netBalance)}
                  </p>
                </div>
              </div>

              <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B4D3E]">PIX</span>
                  <strong className="font-price">{formatBRL(todayClosing.pixTotal)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B4D3E]">Dinheiro (Vendas)</span>
                  <strong className="font-price">{formatBRL(todayClosing.cashTotal)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B4D3E]">Troco levado na rua</span>
                  <strong className="font-price text-[#9A6E00]">
                    {formatBRL(todayClosing.cashChangeCarried)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B4D3E]">Cartão</span>
                  <strong className="font-price">{formatBRL(todayClosing.cardTotal)}</strong>
                </div>
                <div className="flex justify-between border-t border-[#2D1C15]/10 pt-1.5">
                  <span className="text-[#6B4D3E]">Taxas de entrega (total)</span>
                  <strong className="font-price">{formatBRL(todayClosing.deliveryFees)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B4D3E]">Entradas extras</span>
                  <strong className="font-price text-[#3E482A]">+{formatBRL(todayClosing.manualIn)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B4D3E]">Saídas / Despesas</span>
                  <strong className="font-price text-red-700">-{formatBRL(todayClosing.manualOut)}</strong>
                </div>
              </div>

              {/* Automatic Per-Courier Settlement Preview */}
              {todayClosing.courierBreakdown.length > 0 && (
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                      <MotorcycleIcon className="w-4 h-4 text-[#3E482A]" />
                      <span>Repasse por Motoboy</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDailyCloseModal(false);
                        setShowCourierSettlementModal(true);
                      }}
                      className="min-h-[36px] px-2 text-[11px] font-bold text-[#3E482A] underline underline-offset-2 hover:text-[#2D1C15]"
                    >
                      Acerto Detalhado
                    </button>
                  </div>
                  <div className="divide-y divide-[#2D1C15]/8">
                    {todayClosing.courierBreakdown.map((cb) => (
                      <div
                        key={cb.name}
                        className="py-1.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#2D1C15] truncate">{cb.name}</p>
                          <p className="text-[10.5px] text-[#6B4D3E] font-price">
                            {cb.deliveries} {cb.deliveries === 1 ? 'entrega' : 'entregas'}
                            {cb.avgDeliveryMinutes !== null
                              ? ` · Tempo médio: ${cb.avgDeliveryMinutes} min`
                              : ''}
                            {cb.cashCollected > 0
                              ? ` · Dinheiro: ${formatBRL(cb.cashCollected)}`
                              : ''}
                          </p>
                        </div>
                        <span className="font-price font-extrabold text-[#3E482A] shrink-0">
                          {formatBRL(cb.feesTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick 80mm Thermal Roll Swap Conference */}
              {thermalRollItem && (
                <div
                  className={`rounded-xl p-3.5 border space-y-2.5 text-xs ${
                    isThermalRollLow
                      ? 'bg-[#FBF0CE] border-[#F0B41E]'
                      : 'bg-[#FBF7F0] border-[#2D1C15]/14'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[#2D1C15]">
                          Conferência de Bobina 80mm
                        </p>
                        <p className="text-[11px] text-[#6B4D3E]">
                          Estoque atual:{' '}
                          <strong className="font-price text-[#2D1C15]">
                            {thermalRollsCount} {thermalRollsCount === 1 ? 'rolo' : 'rolos'}
                          </strong>{' '}
                          (≈ {(thermalRollsCount * 130).toLocaleString('pt-BR')} comandas)
                        </p>
                      </div>
                    </div>
                    {isThermalRollLow && (
                      <span className="px-2 py-0.5 rounded-[2px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-bold uppercase shrink-0">
                        Repor!
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-[#4F362B] font-medium">
                    Trocou alguma bobina na impressora hoje? Dê baixa em 1 toque:
                  </p>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { used: 0, label: '0 troca' },
                      { used: 1, label: '-1 rolo' },
                      { used: 2, label: '-2 rolos' },
                      { used: 3, label: '-3 rolos' },
                    ].map((opt) => (
                      <button
                        key={opt.used}
                        type="button"
                        disabled={
                          savingThermalSwap ||
                          (opt.used > 0 && thermalRollsCount <= 0)
                        }
                        onClick={() => void handleRegisterThermalSwap(opt.used)}
                        className={`min-h-[44px] px-2 rounded-[3px] border text-xs font-bold transition-colors disabled:opacity-40 ${
                          opt.used === 0
                            ? 'bg-[#FFFFFF] border-[#2D1C15]/18 text-[#2D1C15] hover:bg-[#EFE7DC]'
                            : 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA] hover:brightness-110'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {thermalSwapNotice && (
                    <p className="text-[11px] font-bold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-2.5 py-1.5">
                      {thermalSwapNotice}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopyDailySummary()}
                  className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#2D1C15] hover:bg-[#3B261D] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  {copiedDailySummary ? (
                    <Check className="w-4 h-4 text-[#F0B41E]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedDailySummary ? 'Resumo Copiado!' : 'Copiar Resumo'}</span>
                </button>

                <a
                  href={todayClosing.ownerWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#25D366] hover:brightness-105 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp do Dono</span>
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}

      <CourierShiftSettlementModal
        isOpen={showCourierSettlementModal}
        orders={filteredOrders}
        couriers={couriers}
        financialEntries={financialEntries}
        storeSettings={storeSettings}
        dateKey={filterMode === 'data' ? selectedDate : todayKey}
        periodLabel={
          filterMode === 'hoje'
            ? `Hoje (${todayKey})`
            : filterMode === 'data'
              ? selectedDate
              : 'Todo o Histórico'
        }
        currentUser={currentUser}
        onClose={() => setShowCourierSettlementModal(false)}
        onSyncNeeded={onSyncNeeded}
      />

      {isAdmin && (
        <ResetFirstSaleModal
          isOpen={showResetFirstSaleModal}
          ordersCount={orders.length}
          financialEntriesCount={financialEntries.length}
          currentUser={currentUser}
          onConnectGoogle={onConnectGoogle}
          onClose={() => setShowResetFirstSaleModal(false)}
          onCompleted={(summary) => {
            setFeedback({ type: 'ok', text: summary });
          }}
        />
      )}
    </div>
  );
};

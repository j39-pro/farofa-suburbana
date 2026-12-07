import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  QrCode,
  Search,
  Ticket,
  Wallet,
  X,
} from 'lucide-react';
import { CompletedOrder } from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import { addDaysToDateKey } from '../../data/siteCms';
import { updateOrderWorkflow } from '../../services/firestoreService';

export type PaymentMethodFilter =
  | 'todos'
  | 'pix'
  | 'debito'
  | 'credito'
  | 'dinheiro'
  | 'voucher';
export type PaymentStatusFilter = 'todos' | 'pagos' | 'pendentes';
export type PaymentPeriodFilter = 'hoje' | '7d' | 'todos';

export function resolveOrderDateKey(order: CompletedOrder): string {
  if (order.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(order.dateKey)) {
    return order.dateKey;
  }
  const ms =
    typeof order.createdAtMs === 'number' && Number.isFinite(order.createdAtMs)
      ? order.createdAtMs
      : Date.parse(order.createdAt);
  if (!Number.isFinite(ms)) return '';
  const dt = new Date(ms);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isOrderPaymentPaid(order: CompletedOrder): boolean {
  return Boolean(order.paymentConfirmed || order.pixPaid);
}

export function isOrderBillable(order: CompletedOrder): boolean {
  return order.workflowStatus !== 'cancelado' && !order.isTestOrder;
}

export function resolvePaymentBucket(
  order: CompletedOrder
): 'pix' | 'debito' | 'credito' | 'dinheiro' | 'voucher' {
  if (order.paymentMethod === 'pix') return 'pix';
  if (order.paymentMethod === 'dinheiro') return 'dinheiro';
  if (order.cardSubType === 'voucher') return 'voucher';
  if (order.cardSubType === 'debito') return 'debito';
  return 'credito';
}

function getPaymentMethodDisplayLabel(order: CompletedOrder): string {
  if (order.paymentMethod === 'pix') return 'PIX';
  if (order.paymentMethod === 'dinheiro') return 'Dinheiro';
  if (order.cardSubType === 'voucher') return 'Voucher';
  if (order.cardSubType === 'debito') return 'Débito';
  return 'Crédito';
}

function formatOrderTime(order: CompletedOrder): string {
  const ms =
    typeof order.createdAtMs === 'number' && Number.isFinite(order.createdAtMs)
      ? order.createdAtMs
      : Date.parse(order.createdAt);
  if (!Number.isFinite(ms)) return '';
  const dt = new Date(ms);
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

export interface TodayPaymentSummary {
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  paidTotal: number;
  pendingTotal: number;
  grossTotal: number;
}

export function computeTodayPaymentSummary(
  orders: CompletedOrder[],
  todayKey: string = getTodayDateKey()
): TodayPaymentSummary {
  let totalCount = 0;
  let paidCount = 0;
  let pendingCount = 0;
  let paidTotal = 0;
  let pendingTotal = 0;

  for (const order of orders) {
    if (!isOrderBillable(order)) continue;
    if (resolveOrderDateKey(order) !== todayKey) continue;
    const amount = Number(order.total) || 0;
    totalCount += 1;
    if (isOrderPaymentPaid(order)) {
      paidCount += 1;
      paidTotal += amount;
    } else {
      pendingCount += 1;
      pendingTotal += amount;
    }
  }

  return {
    totalCount,
    paidCount,
    pendingCount,
    paidTotal,
    pendingTotal,
    grossTotal: paidTotal + pendingTotal,
  };
}

interface AdminPaymentsQuickPanelProps {
  orders: CompletedOrder[];
  onOpenFullOrders?: () => void;
  onClose?: () => void;
}

const PERIOD_OPTIONS: Array<{ id: PaymentPeriodFilter; label: string }> = [
  { id: 'hoje', label: 'Hoje' },
  { id: '7d', label: '7 dias' },
  { id: 'todos', label: 'Todos' },
];

export const AdminPaymentsQuickPanel: React.FC<AdminPaymentsQuickPanelProps> = ({
  orders,
  onOpenFullOrders,
  onClose,
}) => {
  const [period, setPeriod] = useState<PaymentPeriodFilter>('hoje');
  const [methodFilter, setMethodFilter] = useState<PaymentMethodFilter>('todos');
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(15);
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const todayKey = getTodayDateKey();
  const sevenDaysAgoKey = useMemo(() => addDaysToDateKey(todayKey, -6), [todayKey]);

  const { periodOrders, canceledCount } = useMemo(() => {
    const active: CompletedOrder[] = [];
    let canceled = 0;

    for (const order of orders) {
      if (order.isTestOrder) continue;
      const dk = resolveOrderDateKey(order);
      const inPeriod =
        period === 'todos' ||
        (period === 'hoje' && dk === todayKey) ||
        (period === '7d' && dk >= sevenDaysAgoKey && dk <= todayKey);
      if (!inPeriod) continue;

      if (order.workflowStatus === 'cancelado') {
        canceled += 1;
        continue;
      }
      active.push(order);
    }

    active.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    return { periodOrders: active, canceledCount: canceled };
  }, [orders, period, todayKey, sevenDaysAgoKey]);

  const methodStats = useMemo(() => {
    const stats = {
      todos: { count: 0, total: 0, paidTotal: 0, pendingCount: 0 },
      pix: { count: 0, total: 0, paidTotal: 0, pendingCount: 0 },
      debito: { count: 0, total: 0, paidTotal: 0, pendingCount: 0 },
      credito: { count: 0, total: 0, paidTotal: 0, pendingCount: 0 },
      dinheiro: { count: 0, total: 0, paidTotal: 0, pendingCount: 0 },
      voucher: { count: 0, total: 0, paidTotal: 0, pendingCount: 0 },
    };

    for (const order of periodOrders) {
      const bucket = resolvePaymentBucket(order);
      const amount = Number(order.total) || 0;
      const paid = isOrderPaymentPaid(order);
      stats.todos.count += 1;
      stats.todos.total += amount;
      stats[bucket].count += 1;
      stats[bucket].total += amount;
      if (paid) {
        stats.todos.paidTotal += amount;
        stats[bucket].paidTotal += amount;
      } else {
        stats.todos.pendingCount += 1;
        stats[bucket].pendingCount += 1;
      }
    }

    return stats;
  }, [periodOrders]);

  const methodScopedOrders = useMemo(() => {
    if (methodFilter === 'todos') return periodOrders;
    return periodOrders.filter((o) => resolvePaymentBucket(o) === methodFilter);
  }, [periodOrders, methodFilter]);

  const balanceMetrics = useMemo(() => {
    let paidCount = 0;
    let pendingCount = 0;
    let paidTotal = 0;
    let pendingTotal = 0;

    for (const order of methodScopedOrders) {
      const amount = Number(order.total) || 0;
      if (isOrderPaymentPaid(order)) {
        paidCount += 1;
        paidTotal += amount;
      } else {
        pendingCount += 1;
        pendingTotal += amount;
      }
    }

    return {
      totalCount: methodScopedOrders.length,
      paidCount,
      pendingCount,
      paidTotal,
      pendingTotal,
      grossTotal: paidTotal + pendingTotal,
    };
  }, [methodScopedOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return methodScopedOrders.filter((order) => {
      const paid = isOrderPaymentPaid(order);
      if (statusFilter === 'pagos' && !paid) return false;
      if (statusFilter === 'pendentes' && paid) return false;
      if (q) {
        const hay = `${order.orderNumber} ${order.customerName} ${getPaymentMethodDisplayLabel(order)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [methodScopedOrders, statusFilter, searchQuery]);

  const visibleOrders = useMemo(
    () => filteredOrders.slice(0, visibleLimit),
    [filteredOrders, visibleLimit]
  );

  const handleTogglePaymentStatus = async (order: CompletedOrder) => {
    if (!order.id) return;
    const currentlyPaid = isOrderPaymentPaid(order);
    const nextPaid = !currentlyPaid;

    setSavingOrderId(order.id);
    setFeedback(null);
    try {
      await updateOrderWorkflow(order.id, {
        paymentConfirmed: nextPaid,
        ...(order.paymentMethod === 'pix'
          ? {
              pixPaid: nextPaid,
              pixVerificationStatus: nextPaid
                ? 'confirmado_manual'
                : 'aguardando_confirmacao',
            }
          : {}),
      });
      setFeedback({
        type: 'ok',
        text: nextPaid
          ? `Pedido #${order.orderNumber} (${order.customerName}) confirmado como PAGO.`
          : `Pedido #${order.orderNumber} (${order.customerName}) marcado como PENDENTE.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível atualizar o status de pagamento.',
      });
    } finally {
      setSavingOrderId(null);
    }
  };

  // Mathematically symmetrical 6-card grid: Todos, PIX, Débito, Crédito, Dinheiro, Voucher
  const methodCards: Array<{
    id: PaymentMethodFilter;
    label: string;
    count: number;
    total: number;
    pendingCount: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'todos',
      label: 'Todos',
      count: methodStats.todos.count,
      total: methodStats.todos.total,
      pendingCount: methodStats.todos.pendingCount,
      icon: <Wallet className="w-3 h-3 shrink-0" />,
    },
    {
      id: 'pix',
      label: 'PIX',
      count: methodStats.pix.count,
      total: methodStats.pix.total,
      pendingCount: methodStats.pix.pendingCount,
      icon: <QrCode className="w-3 h-3 shrink-0" />,
    },
    {
      id: 'debito',
      label: 'Débito',
      count: methodStats.debito.count,
      total: methodStats.debito.total,
      pendingCount: methodStats.debito.pendingCount,
      icon: <CreditCard className="w-3 h-3 shrink-0" />,
    },
    {
      id: 'credito',
      label: 'Crédito',
      count: methodStats.credito.count,
      total: methodStats.credito.total,
      pendingCount: methodStats.credito.pendingCount,
      icon: <CreditCard className="w-3 h-3 shrink-0" />,
    },
    {
      id: 'dinheiro',
      label: 'Dinheiro',
      count: methodStats.dinheiro.count,
      total: methodStats.dinheiro.total,
      pendingCount: methodStats.dinheiro.pendingCount,
      icon: <Banknote className="w-3 h-3 shrink-0" />,
    },
    {
      id: 'voucher',
      label: 'Voucher',
      count: methodStats.voucher.count,
      total: methodStats.voucher.total,
      pendingCount: methodStats.voucher.pendingCount,
      icon: <Ticket className="w-3 h-3 shrink-0" />,
    },
  ];

  return (
    <div className="pt-2.5 mt-1 border-t border-[#2D1C15]/12 space-y-2.5 font-brand-sans">
      {/* Compact 1-line Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Wallet className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
            Pagamentos &amp; Saldo
          </h3>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div
            role="group"
            aria-label="Período dos pagamentos"
            className="inline-grid grid-cols-3 rounded-[4px] border border-[#2D1C15]/15 bg-[#F8F2EA] p-0.5"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPeriod(opt.id);
                    setVisibleLimit(15);
                  }}
                  className={`min-h-[26px] px-2 rounded-[3px] text-[10.5px] font-bold transition-colors ${
                    active
                      ? 'bg-[#2D1C15] text-[#FAF6EA]'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {onOpenFullOrders && (
            <button
              type="button"
              onClick={onOpenFullOrders}
              aria-label="Abrir tela completa de pedidos"
              title="Abrir pedidos"
              className="w-7 h-7 rounded-[4px] border border-[#2D1C15]/15 bg-[#FFFFFF] hover:bg-[#F8F2EA] text-[#3E482A] flex items-center justify-center transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel de pagamentos"
              title="Fechar"
              className="w-7 h-7 rounded-[4px] border border-[#2D1C15]/15 bg-[#FFFFFF] hover:bg-[#F8F2EA] text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Symmetrical 3-Column Live Balance Strip */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 px-2.5 py-1.5">
          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#3E482A]">
            Recebido
          </p>
          <p className="font-price tabular-nums text-xs sm:text-sm font-extrabold text-[#2D1C15] leading-tight mt-0.5">
            {formatBRL(balanceMetrics.paidTotal)}
          </p>
          <p className="font-price tabular-nums text-[10px] font-semibold text-[#3E482A]">
            {balanceMetrics.paidCount} pago{balanceMetrics.paidCount === 1 ? '' : 's'}
          </p>
        </div>

        <div
          className={`rounded-lg border px-2.5 py-1.5 ${
            balanceMetrics.pendingCount > 0
              ? 'bg-[#FFF8E6] border-[#F0B41E]/55'
              : 'bg-[#FAF6EA] border-[#2D1C15]/12'
          }`}
        >
          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#8F5B00]">
            Pendente
          </p>
          <p className="font-price tabular-nums text-xs sm:text-sm font-extrabold text-[#2D1C15] leading-tight mt-0.5">
            {formatBRL(balanceMetrics.pendingTotal)}
          </p>
          <p className="font-price tabular-nums text-[10px] font-semibold text-[#8F5B00]">
            {balanceMetrics.pendingCount} pend.
          </p>
        </div>

        <div className="rounded-lg bg-[#2D1C15] border border-[#2D1C15] px-2.5 py-1.5 text-[#FAF6EA]">
          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#F0B41E]">
            Saldo Total
          </p>
          <p className="font-price tabular-nums text-xs sm:text-sm font-extrabold text-[#FAF6EA] leading-tight mt-0.5">
            {formatBRL(balanceMetrics.grossTotal)}
          </p>
          <p className="font-price tabular-nums text-[10px] font-medium text-[#FAF6EA]/75">
            {balanceMetrics.totalCount} ped.
          </p>
        </div>
      </div>

      {/* Symmetrical 6-Column Compact Payment Method Grid (Todos, PIX, Débito, Crédito, Dinheiro, Voucher) */}
      <div className="space-y-1">
        {canceledCount > 0 && (
          <div className="flex justify-end text-[10px] text-[#6B4D3E] font-price tabular-nums">
            {canceledCount} cancelado{canceledCount === 1 ? '' : 's'} fora do saldo
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1">
          {methodCards.map((card) => {
            const active = methodFilter === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setMethodFilter(card.id);
                  setVisibleLimit(15);
                }}
                aria-pressed={active}
                className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                  active
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE6D8]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide truncate ${
                      active ? 'text-[#FAF6EA]' : 'text-[#2D1C15]'
                    }`}
                  >
                    <span className={active ? 'text-[#F0B41E]' : 'text-[#3E482A]'}>
                      {card.icon}
                    </span>
                    <span className="truncate">{card.label}</span>
                  </span>
                  <span
                    className={`font-price tabular-nums text-[10px] font-extrabold shrink-0 ${
                      active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                    }`}
                  >
                    {card.count}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-1 mt-0.5">
                  <p
                    className={`font-price tabular-nums text-[11px] font-extrabold truncate ${
                      active ? 'text-[#FAF6EA]' : 'text-[#2D1C15]'
                    }`}
                  >
                    {formatBRL(card.total)}
                  </p>
                  {card.pendingCount > 0 && (
                    <span
                      className={`text-[9.5px] font-price tabular-nums font-bold shrink-0 ${
                        active ? 'text-[#F0B41E]' : 'text-[#8F5B00]'
                      }`}
                    >
                      {card.pendingCount}p
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Status Filter + Instant Search */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
        <div
          role="group"
          aria-label="Filtrar por situação do pagamento"
          className="grid grid-cols-3 gap-1 sm:w-[250px] shrink-0"
        >
          {(
            [
              { id: 'todos', label: 'Todos', count: balanceMetrics.totalCount },
              { id: 'pagos', label: 'Pagos', count: balanceMetrics.paidCount },
              { id: 'pendentes', label: 'Pend.', count: balanceMetrics.pendingCount },
            ] as const
          ).map((st) => {
            const active = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStatusFilter(st.id);
                  setVisibleLimit(15);
                }}
                className={`min-h-[30px] px-1.5 rounded-[4px] border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                }`}
              >
                <span>{st.label}</span>
                <span
                  className={`font-price tabular-nums ${
                    active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {st.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[#6B4D3E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar cliente ou nº do pedido..."
            aria-label="Buscar pedido nos pagamentos"
            className="w-full min-h-[30px] pl-8 pr-3 rounded-[4px] border border-[#2D1C15]/16 bg-[#FFFFFF] text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none focus:border-[#3E482A]"
          />
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
            title="Fechar"
            className="text-current opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Natural-Flow High-Density Payment Rows (Compact Icon-Only Confirm Toggle) */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#2D1C15]/18 bg-[#FAF6EA]/60 px-4 py-4 text-center space-y-0.5">
          <p className="text-xs font-bold text-[#2D1C15]">
            Nenhum pagamento encontrado neste filtro.
          </p>
          <p className="text-[11px] text-[#6B4D3E]">
            {period === 'hoje'
              ? 'Assim que os pedidos do turno entrarem, o saldo aparece aqui ao vivo.'
              : 'Tente limpar a busca ou trocar a forma de pagamento.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-lg bg-[#FFFFFF] overflow-hidden">
          {visibleOrders.map((order) => {
            const paid = isOrderPaymentPaid(order);
            const busy = savingOrderId === order.id;
            const timeLabel = formatOrderTime(order);
            const methodLabel = getPaymentMethodDisplayLabel(order);
            const changeHint =
              order.paymentMethod === 'dinheiro' && order.needsChange && order.changeFor
                ? ` · Troco p/ ${order.changeFor}`
                : '';

            return (
              <div
                key={order.id || order.orderNumber}
                className="px-2.5 py-2 flex items-center justify-between gap-2 hover:bg-[#FAF6EA]/65 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-price tabular-nums text-[11px] font-extrabold text-[#3E482A] shrink-0">
                      #{order.orderNumber}
                    </span>
                    <span className="text-xs font-extrabold text-[#2D1C15] truncate">
                      {order.customerName}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#6B4D3E] truncate">
                    <span className="font-semibold text-[#2D1C15]">{methodLabel}</span>
                    {timeLabel ? ` · ${timeLabel}` : ''}
                    {` · ${order.serviceType === 'retirar' ? 'Retirada' : 'Entrega'}`}
                    {changeHint}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="block font-price tabular-nums text-xs font-extrabold text-[#2D1C15] leading-tight">
                      {formatBRL(order.total)}
                    </span>
                    <span
                      className={`block text-[9.5px] font-bold uppercase tracking-wider leading-tight ${
                        paid ? 'text-[#3E482A]' : 'text-[#8F5B00]'
                      }`}
                    >
                      {paid ? 'Pago' : 'Pendente'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={busy || !order.id}
                    onClick={() => void handleTogglePaymentStatus(order)}
                    aria-label={
                      paid
                        ? `Marcar pedido #${order.orderNumber} como pendente`
                        : `Confirmar pedido #${order.orderNumber} como pago`
                    }
                    title={
                      paid
                        ? 'Pago (toque para voltar para pendente)'
                        : 'Confirmar pagamento recebido'
                    }
                    className={`w-8 h-8 rounded-[5px] border flex items-center justify-center transition-colors disabled:opacity-50 shrink-0 ${
                      paid
                        ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A] hover:bg-[#E2ECDC]'
                        : 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA] hover:bg-[#4B5733]'
                    }`}
                  >
                    {busy ? (
                      <span className="text-[10px] font-bold">…</span>
                    ) : paid ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredOrders.length > visibleLimit && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + 20)}
            className="min-h-[30px] px-3 rounded-[4px] border border-[#2D1C15]/16 bg-[#FAF6EA] hover:bg-[#EFE6D8] text-[11px] font-bold text-[#2D1C15]"
          >
            Ver mais ({filteredOrders.length - visibleLimit})
          </button>
        </div>
      )}
    </div>
  );
};

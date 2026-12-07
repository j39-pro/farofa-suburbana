import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  Copy,
  MessageCircle,
  PackageX,
  X,
} from 'lucide-react';
import {
  CompletedOrder,
  Courier,
  MenuItemRecord,
  StoreSettings,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface ShiftClosingSummaryModalProps {
  isOpen: boolean;
  orders: CompletedOrder[];
  couriers: Courier[];
  menuItems: MenuItemRecord[];
  storeSettings: StoreSettings;
  onClose: () => void;
}

export const ShiftClosingSummaryModal: React.FC<ShiftClosingSummaryModalProps> = ({
  isOpen,
  orders,
  couriers,
  menuItems,
  storeSettings,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const todayKey = getTodayDateKey();

  const summary = useMemo(() => {
    const todayOrders = orders.filter(
      (o) => (o.dateKey || todayKey) === todayKey && !o.isTestOrder
    );
    const validOrders = todayOrders.filter((o) => o.workflowStatus !== 'cancelado');
    const cancelledOrders = todayOrders.filter((o) => o.workflowStatus === 'cancelado');
    const testOrdersToday = orders.filter(
      (o) => (o.dateKey || todayKey) === todayKey && Boolean(o.isTestOrder)
    );
    const openOrders = validOrders.filter((o) => o.workflowStatus !== 'entregue');

    let grossTotal = 0;
    let totalDishes = 0;
    let totalPortions = 0;
    let deliveryCount = 0;
    let pickupCount = 0;
    let totalDeliveryFees = 0;

    let pixTotal = 0;
    let pixCount = 0;
    let pixPendingCount = 0;
    let cashTotal = 0;
    let cashCount = 0;
    let cardTotal = 0;
    let cardCount = 0;

    const courierMap = new Map<
      string,
      { name: string; deliveries: number; fees: number }
    >();

    for (const order of validOrders) {
      grossTotal += Number(order.total) || 0;
      totalDishes += Array.isArray(order.dishes) ? order.dishes.length : 0;
      totalPortions +=
        (Array.isArray(order.portions)
          ? order.portions.reduce((acc, p) => acc + (p.quantity || 1), 0)
          : 0) +
        (Array.isArray(order.beverages)
          ? order.beverages.reduce((acc, b) => acc + (b.quantity || 1), 0)
          : 0);

      if (order.serviceType === 'entregar') {
        deliveryCount += 1;
        const fee = Number(order.deliveryFee) || 0;
        totalDeliveryFees += fee;
        const courierName =
          order.courierName?.trim() ||
          couriers.find((c) => c.id === order.courierId)?.name ||
          'Sem motociclista atribuído';
        const existing = courierMap.get(courierName) || {
          name: courierName,
          deliveries: 0,
          fees: 0,
        };
        existing.deliveries += 1;
        existing.fees += fee;
        courierMap.set(courierName, existing);
      } else {
        pickupCount += 1;
      }

      if (order.paymentMethod === 'pix') {
        pixCount += 1;
        pixTotal += Number(order.total) || 0;
        if (!order.paymentConfirmed && !order.pixPaid) {
          pixPendingCount += 1;
        }
      } else if (order.paymentMethod === 'dinheiro') {
        cashCount += 1;
        cashTotal += Number(order.total) || 0;
      } else {
        cardCount += 1;
        cardTotal += Number(order.total) || 0;
      }
    }

    const pausedOrZeroItems = menuItems.filter(
      (m) => m.active === false || (typeof m.quantity === 'number' && m.quantity <= 0)
    );

    const courierBreakdown = Array.from(courierMap.values()).sort(
      (a, b) => b.deliveries - a.deliveries
    );

    const todayLabelBr = (() => {
      const [y, m, d] = todayKey.split('-');
      return y && m && d ? `${d}/${m}/${y}` : todayKey;
    })();

    const lines: string[] = [
      `*FECHAMENTO DO TURNO (10h às 15h) — ${storeSettings.storeName}*`,
      `Data: ${todayLabelBr}`,
      '',
      `*RESUMO GERAL*`,
      `• Pedidos válidos: ${validOrders.length} (${totalDishes} prato(s), ${totalPortions} porção/bebida)`,
      `• Entregas: ${deliveryCount} | Retirada balcão: ${pickupCount}`,
      `• Faturamento bruto: ${formatBRL(grossTotal)}`,
      `• Taxas de entrega somadas: ${formatBRL(totalDeliveryFees)}`,
      ...(cancelledOrders.length > 0 ? [`• Cancelados: ${cancelledOrders.length}`] : []),
      ...(openOrders.length > 0
        ? [`• Atenção: ${openOrders.length} pedido(s) ainda não marcados como entregues`]
        : []),
      '',
      `*POR FORMA DE PAGAMENTO*`,
      `• Pix: ${pixCount} pedido(s) — ${formatBRL(pixTotal)}${
        pixPendingCount > 0 ? ` (${pixPendingCount} sem confirmação)` : ''
      }`,
      `• Dinheiro: ${cashCount} pedido(s) — ${formatBRL(cashTotal)}`,
      `• Cartão: ${cardCount} pedido(s) — ${formatBRL(cardTotal)}`,
    ];

    if (courierBreakdown.length > 0) {
      lines.push('', `*MOTOCICLISTAS NO TURNO*`);
      for (const c of courierBreakdown) {
        lines.push(`• ${c.name}: ${c.deliveries} entrega(s) (${formatBRL(c.fees)})`);
      }
    }

    if (pausedOrZeroItems.length > 0) {
      lines.push(
        '',
        `*ITENS PAUSADOS / ZERADOS (${pausedOrZeroItems.length})*`,
        ...pausedOrZeroItems.slice(0, 8).map((item) => `• ${item.name}`)
      );
    }

    return {
      todayLabelBr,
      validCount: validOrders.length,
      cancelledCount: cancelledOrders.length,
      testCount: testOrdersToday.length,
      openOrdersCount: openOrders.length,
      grossTotal,
      totalDishes,
      totalPortions,
      deliveryCount,
      pickupCount,
      totalDeliveryFees,
      pixTotal,
      pixCount,
      pixPendingCount,
      cashTotal,
      cashCount,
      cardTotal,
      cardCount,
      courierBreakdown,
      pausedOrZeroItems,
      whatsappText: lines.join('\n'),
    };
  }, [orders, couriers, menuItems, storeSettings.storeName, todayKey]);

  if (!isOpen || typeof document === 'undefined') return null;

  const directorDigits = (() => {
    const raw = (storeSettings.whatsappDigits || '').replace(/\D/g, '');
    if (!raw) return '';
    return raw.startsWith('55') ? raw : `55${raw}`;
  })();

  const whatsappUrl = directorDigits
    ? `https://wa.me/${directorDigits}?text=${encodeURIComponent(summary.whatsappText)}`
    : `https://wa.me/?text=${encodeURIComponent(summary.whatsappText)}`;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary.whatsappText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shift-closing-modal-title"
      className="fixed inset-0 z-[125] bg-[#2D1C15]/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[92dvh] bg-[#FAF6EA] border border-[#2D1C15]/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#2D1C15]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#FFFFFF] border-b border-[#2D1C15]/12 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClipboardCheck className="w-5 h-5 text-[#3E482A] shrink-0" />
            <div className="min-w-0">
              <h2
                id="shift-closing-modal-title"
                className="font-brand-impact text-base sm:text-lg uppercase tracking-wide text-[#2D1C15] truncate"
              >
                Fechamento do Turno · 10h às 15h
              </h2>
              <p className="text-[11px] text-[#6B4D3E]">
                Consolidado automático de {summary.todayLabelBr} (exclui pedidos [TESTE])
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar resumo de fechamento"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#F8F2EA] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Alerts if pending orders or unconfirmed Pix */}
          {(summary.openOrdersCount > 0 || summary.pixPendingCount > 0 || summary.testCount > 0) && (
            <div className="rounded-xl bg-[#FBF0CE] border border-[#F0B41E]/60 px-3.5 py-2.5 text-xs text-[#2D1C15] space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-[#9A6A08] shrink-0" />
                <span>Pontos de atenção antes de encerrar:</span>
              </div>
              {summary.openOrdersCount > 0 && (
                <p>
                  · <strong className="font-price">{summary.openOrdersCount}</strong> pedido(s) ainda
                  em andamento (não marcados como entregues).
                </p>
              )}
              {summary.pixPendingCount > 0 && (
                <p>
                  · <strong className="font-price">{summary.pixPendingCount}</strong> pedido(s) Pix
                  sem confirmação marcada.
                </p>
              )}
              {summary.testCount > 0 && (
                <p>
                  · <strong className="font-price">{summary.testCount}</strong> pedido(s) [TESTE]
                  ignorados neste caixa.
                </p>
              )}
            </div>
          )}

          {/* Core KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Faturamento Bruto
              </p>
              <p className="font-price text-lg sm:text-xl font-extrabold text-[#3E482A] mt-0.5 tabular-nums">
                {formatBRL(summary.grossTotal)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Pedidos / Marmitas
              </p>
              <p className="font-price text-lg sm:text-xl font-extrabold text-[#2D1C15] mt-0.5 tabular-nums">
                {summary.validCount} <span className="text-xs font-semibold text-[#6B4D3E]">({summary.totalDishes} pratos)</span>
              </p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3 col-span-2 sm:col-span-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Entregas / Balcão
              </p>
              <p className="font-price text-base sm:text-lg font-extrabold text-[#2D1C15] mt-0.5 tabular-nums">
                {summary.deliveryCount} / {summary.pickupCount}
              </p>
              <p className="text-[10px] text-[#6B4D3E] font-price tabular-nums">
                Taxas: {formatBRL(summary.totalDeliveryFees)}
              </p>
            </div>
          </div>

          {/* Payment Method Breakdown */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Conferência por Forma de Pagamento
            </p>
            <div className="divide-y divide-[#2D1C15]/8 text-xs">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="font-semibold text-[#2D1C15]">
                  Pix (<span className="font-price">{summary.pixCount}</span>)
                </span>
                <span className="font-price font-bold text-[#3E482A] tabular-nums">
                  {formatBRL(summary.pixTotal)}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="font-semibold text-[#2D1C15]">
                  Dinheiro (<span className="font-price">{summary.cashCount}</span>)
                </span>
                <span className="font-price font-bold text-[#2D1C15] tabular-nums">
                  {formatBRL(summary.cashTotal)}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="font-semibold text-[#2D1C15]">
                  Cartão (<span className="font-price">{summary.cardCount}</span>)
                </span>
                <span className="font-price font-bold text-[#2D1C15] tabular-nums">
                  {formatBRL(summary.cardTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Couriers Breakdown */}
          {summary.courierBreakdown.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Repasse / Entregas por Motociclista
              </p>
              <div className="divide-y divide-[#2D1C15]/8 text-xs">
                {summary.courierBreakdown.map((c) => (
                  <div key={c.name} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2D1C15] truncate">{c.name}</span>
                    <span className="font-price text-[#55643A] font-bold shrink-0 tabular-nums">
                      {c.deliveries} entrega(s) · {formatBRL(c.fees)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Paused / Zero Stock Items */}
          {summary.pausedOrZeroItems.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1.5">
                <PackageX className="w-3.5 h-3.5 text-[#9A6A08]" />
                <span>Itens Pausados ou Zerados ({summary.pausedOrZeroItems.length})</span>
              </p>
              <p className="text-xs text-[#4F362B] leading-relaxed">
                {summary.pausedOrZeroItems.map((i) => i.name).join(' · ')}
              </p>
            </div>
          )}
        </div>

        {/* Footer 1-Tap Actions */}
        <div className="px-4 sm:px-5 py-3 bg-[#FFFFFF] border-t border-[#2D1C15]/12 grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="min-h-[46px] px-4 rounded-[3px] border border-[#2D1C15]/20 bg-[#F8F2EA] hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#3E482A]" />
                <span>Resumo Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#6B4D3E]" />
                <span>Copiar Resumo</span>
              </>
            )}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Enviar no WhatsApp</span>
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PackageX,
  ShoppingBag,
  X,
} from 'lucide-react';
import { MenuItemRecord } from '../types/order';
import {
  formatLowStockWarningLabel,
  getActiveStorefrontShift,
  isItemLowStockForShift,
  resolveEffectiveItemStock,
} from '../utils/shiftStock';

interface OrderSuccessBanner {
  orderNumber: string;
  customerName: string;
  createdAtMs: number;
}

interface StoreNotificationsProps {
  menuItems: MenuItemRecord[];
  recentOrderSuccess: OrderSuccessBanner | null;
  onDismissOrderSuccess: () => void;
  onViewOrder?: () => void;
}

export const StoreNotifications: React.FC<StoreNotificationsProps> = ({
  menuItems,
  recentOrderSuccess,
  onDismissOrderSuccess,
  onViewOrder,
}) => {
  const [stockExpanded, setStockExpanded] = useState(false);
  const [stockDismissedKey, setStockDismissedKey] = useState<string>('');

  const stockIssues = useMemo(() => {
    const activeShift = getActiveStorefrontShift();
    const outOfStock = menuItems.filter((m) => {
      if (!m.active) return false;
      const eff = resolveEffectiveItemStock(m, activeShift);
      return typeof eff === 'number' && eff === 0;
    });
    const lowStock = menuItems.filter((m) =>
      isItemLowStockForShift(m, activeShift)
    );
    const paused = menuItems.filter((m) => !m.active);
    const signature = [
      outOfStock.map((i) => `${i.id}:0`).join(','),
      lowStock
        .map((i) => `${i.id}:${resolveEffectiveItemStock(i, activeShift) ?? ''}`)
        .join(','),
      paused.map((i) => `${i.id}:off`).join(','),
    ].join('|');

    return {
      activeShift,
      outOfStock,
      lowStock,
      paused,
      totalCount: outOfStock.length + lowStock.length + paused.length,
      signature,
    };
  }, [menuItems]);

  const showStockAlert =
    stockIssues.totalCount > 0 && stockDismissedKey !== stockIssues.signature;

  if (!recentOrderSuccess && !showStockAlert) return null;

  return (
    <div
      className="w-full space-y-2 mb-2.5 text-left"
      aria-live="polite"
      aria-label="Notificações da loja"
    >
      {/* Order Sent Successfully Notification (Olive Moss brand harmony) */}
      {recentOrderSuccess && (
        <div className="bg-[#EAEFE2] border border-[#465032]/25 rounded-[20px] px-4 py-3 shadow-[0_6px_18px_rgba(70,80,50,0.1)] flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#465032] text-[#FDF7ED] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-brand-sans font-black text-xs sm:text-sm text-[#2D1C15] uppercase tracking-wide">
                Pedido {recentOrderSuccess.orderNumber} enviado com sucesso!
              </p>
              <p className="font-brand-sans text-xs text-[#465032] font-semibold mt-0.5 leading-snug">
                {recentOrderSuccess.customerName
                  ? `Recebemos direitinho, ${recentOrderSuccess.customerName}.`
                  : 'Recebemos seu pedido direitinho.'}{' '}
                Acompanhe o andamento em Meus Pedidos.
              </p>
              {onViewOrder && (
                <button
                  type="button"
                  onClick={onViewOrder}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#465032] text-[#FDF7ED] font-brand-sans font-bold text-[11px] uppercase hover:brightness-110 active:scale-95 transition-all"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Ver Pedido</span>
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissOrderSuccess}
            aria-label="Fechar notificação de pedido enviado"
            className="w-8 h-8 rounded-full bg-[#FDF7ED] text-[#465032] flex items-center justify-center shrink-0 hover:bg-white shadow-2xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Stock Pendencies Notification */}
      {showStockAlert && (
        <div className="bg-[#FFFFFF] border border-[#F0B41E]/40 rounded-[20px] px-4 py-3 shadow-[0_6px_18px_rgba(45,28,21,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStockExpanded((v) => !v)}
              className="flex-1 flex items-center gap-2.5 text-left min-w-0 min-h-[36px]"
            >
              <div className="w-8 h-8 rounded-full bg-[#FBF0CE] text-[#2D1C15] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-[#2D1C15]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-brand-sans font-extrabold text-xs sm:text-[13px] text-[#2D1C15] truncate">
                  Aviso de estoque ({stockIssues.totalCount}{' '}
                  {stockIssues.totalCount === 1 ? 'pendência' : 'pendências'})
                </p>
                <p className="font-brand-sans text-[11px] text-[#6B4D3E] font-medium truncate">
                  {stockIssues.outOfStock.length > 0
                    ? `${stockIssues.outOfStock.length} esgotado(s)`
                    : ''}
                  {stockIssues.outOfStock.length > 0 && stockIssues.lowStock.length > 0
                    ? ' • '
                    : ''}
                  {stockIssues.lowStock.length > 0
                    ? `${stockIssues.lowStock.length} com poucas unidades`
                    : ''}
                  {(stockIssues.outOfStock.length > 0 || stockIssues.lowStock.length > 0) &&
                  stockIssues.paused.length > 0
                    ? ' • '
                    : ''}
                  {stockIssues.paused.length > 0
                    ? `${stockIssues.paused.length} pausado(s)`
                    : ''}
                </p>
              </div>
              <span className="text-[#4F362B] shrink-0">
                {stockExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStockDismissedKey(stockIssues.signature)}
              aria-label="Ocultar aviso de estoque"
              className="w-8 h-8 rounded-full bg-[#F8F1E7] text-[#4F362B] flex items-center justify-center shrink-0 hover:bg-[#F5EDE3]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {stockExpanded && (
            <div className="mt-2.5 pt-2.5 border-t border-[#2D1C15]/8 space-y-1.5 text-xs font-brand-sans">
              {stockIssues.outOfStock.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-red-900 bg-red-50/80 rounded-xl px-3 py-1.5"
                >
                  <span className="flex items-center gap-1.5 font-bold truncate">
                    <PackageX className="w-3.5 h-3.5 shrink-0 text-red-700" />
                    {item.name}
                  </span>
                  <span className="font-extrabold uppercase text-[10px] shrink-0">
                    Esgotado
                  </span>
                </div>
              ))}
              {stockIssues.lowStock.map((item) => {
                const effQty = resolveEffectiveItemStock(
                  item,
                  stockIssues.activeShift
                );
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-[#2D1C15] bg-[#FDF7ED] rounded-xl px-3 py-1.5"
                  >
                    <span className="font-bold truncate">{item.name}</span>
                    <span className="font-extrabold text-[11px] text-[#465032] shrink-0">
                      {typeof effQty === 'number'
                        ? formatLowStockWarningLabel(effQty)
                        : 'Últimas unidades'}
                    </span>
                  </div>
                );
              })}
              {stockIssues.paused.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-[#6B4D3E] bg-[#F8F1E7] rounded-xl px-3 py-1.5"
                >
                  <span className="font-semibold truncate">{item.name}</span>
                  <span className="font-bold uppercase text-[10px] shrink-0">
                    Indisponível agora
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

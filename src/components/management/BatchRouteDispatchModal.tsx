import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  Navigation,
  X,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import {
  CompletedOrder,
  Courier,
  MenuItemRecord,
  StoreSettings,
} from '../../types/order';
import { formatBRL } from '../../data/catalog';
import {
  STORE_HUB_ADDRESS,
  buildCourierWhatsappUrl,
  buildGroupedDeliveryRoute,
} from '../../utils/deliveryBatchRoute';
import {
  deductStockForOrderIfNeeded,
  updateCourierStatus,
  updateOrderWorkflow,
} from '../../services/firestoreService';

import { getTodayDateKey } from '../../data/catalog';
import {
  buildCourierShiftMetrics,
  pickNextAvailableCourier,
} from '../../utils/courierMetrics';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface BatchRouteDispatchModalProps {
  isOpen: boolean;
  orders: CompletedOrder[];
  allShiftOrders?: CompletedOrder[];
  couriers: Courier[];
  menuItems?: MenuItemRecord[];
  storeSettings: StoreSettings;
  onClose: () => void;
  onDispatched: (count: number, courierName: string) => void;
  onSyncNeeded: () => void;
}

export const BatchRouteDispatchModal: React.FC<BatchRouteDispatchModalProps> = ({
  isOpen,
  orders,
  allShiftOrders = [],
  couriers,
  menuItems = [],
  storeSettings,
  onClose,
  onDispatched,
  onSyncNeeded,
}) => {
  const [includeInRouteCouriers, setIncludeInRouteCouriers] = useState(false);

  const metricsMap = useMemo(
    () => buildCourierShiftMetrics(allShiftOrders, couriers, getTodayDateKey()),
    [allShiftOrders, couriers]
  );

  const availableCouriers = useMemo(
    () =>
      [...couriers]
        .filter((c) => c.active && c.status === 'disponivel')
        .sort((a, b) => {
          const mA = metricsMap.get(a.id)?.deliveredCount || 0;
          const mB = metricsMap.get(b.id)?.deliveredCount || 0;
          if (mA !== mB) return mA - mB;
          return a.name.localeCompare(b.name, 'pt-BR');
        }),
    [couriers, metricsMap]
  );

  const activeCouriers = useMemo(() => {
    if (!includeInRouteCouriers) return availableCouriers;
    return [...couriers]
      .filter((c) => c.active && c.status !== 'folga')
      .sort((a, b) => {
        const rank = (s: Courier['status']) => (s === 'disponivel' ? 0 : 1);
        return rank(a.status) - rank(b.status);
      });
  }, [couriers, availableCouriers, includeInRouteCouriers]);

  const [selectedCourierId, setSelectedCourierId] = useState<string>('');
  const [copiedRoute, setCopiedRoute] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCopiedRoute(false);
    const defaultCourier =
      pickNextAvailableCourier(couriers, metricsMap) || activeCouriers[0];
    setSelectedCourierId(defaultCourier?.id || '');
  }, [isOpen, couriers, metricsMap, activeCouriers]);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dispatching) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, dispatching, onClose]);

  const selectedCourier = useMemo(
    () => activeCouriers.find((c) => c.id === selectedCourierId) || null,
    [activeCouriers, selectedCourierId]
  );

  const hubAddress = storeSettings.address?.trim() || STORE_HUB_ADDRESS;

  const routePlan = useMemo(
    () => buildGroupedDeliveryRoute(orders, selectedCourier, hubAddress),
    [orders, selectedCourier, hubAddress]
  );

  const courierWhatsappUrl = useMemo(
    () => buildCourierWhatsappUrl(selectedCourier, routePlan.whatsappCourierText),
    [selectedCourier, routePlan.whatsappCourierText]
  );

  if (!isOpen || orders.length === 0) return null;

  const handleCopyRoute = async () => {
    try {
      await navigator.clipboard.writeText(routePlan.whatsappCourierText);
      setCopiedRoute(true);
      window.setTimeout(() => setCopiedRoute(false), 2600);
    } catch {
      setErrorMsg('Não foi possível copiar automaticamente. Use o botão do WhatsApp.');
    }
  };

  const handleConfirmBatchDispatch = async () => {
    if (!selectedCourier) {
      setErrorMsg('Selecione um motoboy ativo para confirmar o despacho.');
      return;
    }
    if (routePlan.stops.length === 0) {
      setErrorMsg('Nenhum pedido de entrega válido neste lote.');
      return;
    }

    setDispatching(true);
    setErrorMsg(null);
    let needsSync = false;

    try {
      for (const stop of routePlan.stops) {
        if (!stop.order.id) continue;
        const wf = stop.order.workflowStatus || 'recebido';
        if (wf === 'entregue' || wf === 'cancelado') continue;

        const res = await updateOrderWorkflow(stop.order.id, {
          status: 'saiu_entrega',
          courierId: selectedCourier.id,
          courierName: selectedCourier.name,
          outForDeliveryAtMs: Date.now(),
          confirmedByTeam: true,
        });
        if (!res.synced) needsSync = true;

        if (menuItems.length > 0) {
          await deductStockForOrderIfNeeded(stop.order, menuItems);
        }
      }

      await updateCourierStatus(selectedCourier.id, 'em_rota');
      if (needsSync) onSyncNeeded();
      onDispatched(routePlan.stops.length, selectedCourier.name);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro ao registrar saída do lote. Tente novamente.'
      );
    } finally {
      setDispatching(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-route-modal-title"
      onClick={() => {
        if (!dispatching) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#FBF7F0] border border-[#2D1C15]/20 rounded-xl shadow-2xl p-4 sm:p-5 space-y-4 font-brand-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#2D1C15]/10 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3E482A]">
              <Navigation className="w-3.5 h-3.5" />
              <span>Despacho em Lote · Rota Agrupada por Corredor</span>
            </div>
            <h2
              id="batch-route-modal-title"
              className="font-brand-impact text-xl sm:text-2xl text-[#2D1C15] tracking-wide uppercase mt-0.5"
            >
              Rota com <span className="font-price">{routePlan.stops.length}</span>{' '}
              {routePlan.stops.length === 1 ? 'Entrega' : 'Entregas'}
            </h2>
            <p className="text-xs text-[#6B4D3E]">
              Saída: <strong className="text-[#2D1C15]">{hubAddress}</strong>
            </p>
          </div>
          <button
            type="button"
            disabled={dispatching}
            onClick={onClose}
            aria-label="Fechar despacho em lote"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corridor & Neighborhood Summary Chips */}
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#6B4D3E]">
              Agrupamento por Bairros Vizinhos
            </span>
            <div className="flex flex-wrap items-center gap-3 font-price font-bold text-[#2D1C15]">
              <span>Taxas: {formatBRL(routePlan.totalDeliveryFees)}</span>
              {routePlan.totalCashToCollect > 0 && (
                <span className="text-[#3E482A]">
                  Dinheiro a receber: {formatBRL(routePlan.totalCashToCollect)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {routePlan.neighborhoodGroups.map((group) => (
              <span
                key={`${group.corridorLabel}-${group.neighborhood}`}
                className="px-2.5 py-1 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[11px] font-semibold text-[#2D1C15]"
              >
                <strong>{group.neighborhood}</strong> ·{' '}
                <span className="font-price">
                  {group.count} {group.count === 1 ? 'parada' : 'paradas'}
                </span>{' '}
                <span className="text-[#6B4D3E]">
                  ({group.stopIndices.map((i) => `#${i}`).join(', ')})
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Critical Change Alerts (#F0B41E restricted strictly to critical alerts) */}
        {routePlan.changeAlerts.length > 0 && (
          <div className="bg-[#FBF0CE] border border-[#F0B41E] rounded-xl p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              <AlertTriangle className="w-4 h-4 text-[#2D1C15] shrink-0" />
              <span>Atenção ao Troco na Saída ({routePlan.changeAlerts.length})</span>
            </div>
            <div className="space-y-1 text-xs text-[#2D1C15]">
              {routePlan.changeAlerts.map((al) => (
                <p key={al.orderNumber} className="font-price font-semibold">
                  · Parada #{al.stopIndex} ({al.orderNumber}): Troco p/ R$ {al.changeFor}
                  {typeof al.changeAmount === 'number'
                    ? ` — Levar ${formatBRL(al.changeAmount)}`
                    : ''}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Courier Selection (Filtered to available shift couriers by default) */}
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Motociclistas Disponíveis no Turno ({activeCouriers.length})
            </p>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2D1C15] cursor-pointer">
              <input
                type="checkbox"
                checked={includeInRouteCouriers}
                onChange={(e) => setIncludeInRouteCouriers(e.target.checked)}
                className="w-4 h-4 accent-[#3E482A]"
              />
              <span>Incluir quem já está Em Rota</span>
            </label>
          </div>
          {activeCouriers.length === 0 ? (
            <p className="text-xs text-red-700 font-semibold">
              Nenhum motociclista disponível no momento (em rota ou de folga). Libere um motociclista ou marque a opção acima para acumular rota.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeCouriers.map((c) => {
                const isSelected = c.id === selectedCourierId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCourierId(c.id)}
                    className={`min-h-[46px] px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                        : 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#EFE7DC]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MotorcycleIcon className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{c.name}</p>
                        <p
                          className={`text-[10px] ${
                            isSelected ? 'text-[#FAF6EA]/80' : 'text-[#6B4D3E]'
                          }`}
                        >
                          {c.plate ? `Placa ${c.plate}` : 'Motoboy ativo'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase shrink-0 ${
                        isSelected
                          ? 'bg-[#FAF6EA] text-[#3E482A]'
                          : c.status === 'disponivel'
                            ? 'bg-[#EEF3EB] text-[#3E482A]'
                            : 'bg-[#FFFFFF] text-[#6B4D3E]'
                      }`}
                    >
                      {c.status === 'disponivel'
                        ? 'Livre'
                        : c.status === 'em_rota'
                          ? 'Em Rota'
                          : 'Folga'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Ordered Route Stops */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Ordem Sugerida de Paradas ({routePlan.stops.length})
          </p>
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {routePlan.stops.map((stop) => (
              <div
                key={stop.order.id || stop.order.orderNumber}
                className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-price font-bold text-xs px-2 py-0.5 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA]">
                      PARADA #{stop.stopIndex}
                    </span>
                    <span className="font-price font-bold text-sm text-[#2D1C15]">
                      {stop.order.orderNumber}
                    </span>
                    <span className="text-xs font-bold text-[#2D1C15]">
                      · {stop.order.customerName}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#6B4D3E]">
                    {stop.corridor.corridorLabel}
                  </span>
                </div>

                <p className="text-xs text-[#2D1C15] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                  <span>
                    <strong>{stop.neighborhoodDisplay}:</strong> {stop.addressDisplay}
                  </span>
                </p>

                {stop.order.address.deliveryNotes && (
                  <p className="text-[11px] text-[#6B4D3E]">
                    Ref/Obs: {stop.order.address.deliveryNotes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#2D1C15]/10 text-[11px]">
                  <span
                    className={`font-price font-bold px-2 py-0.5 rounded-[2px] ${
                      stop.needsChangeAlert
                        ? 'bg-[#F0B41E]/40 text-[#2D1C15] border border-[#2D1C15]/25'
                        : 'bg-[#F8F2EA] text-[#2D1C15]'
                    }`}
                  >
                    {stop.paymentAlert}
                  </span>
                  {stop.order.cutlery === 'sim' && (
                    <span className="font-bold uppercase text-[#3E482A]">
                      Enviar talher
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg px-3 py-2 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Maps + Copy + WhatsApp Courier Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <a
            href={routePlan.multiStopMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
          >
            <Navigation className="w-4 h-4 text-[#3E482A]" />
            <span>Rota Maps</span>
          </a>

          <button
            type="button"
            onClick={handleCopyRoute}
            className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
          >
            {copiedRoute ? (
              <>
                <Check className="w-4 h-4 text-[#3E482A]" />
                <span>Rota Copiada!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#6B4D3E]" />
                <span>Copiar Rota</span>
              </>
            )}
          </button>

          <a
            href={courierWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#25D366] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Motoboy</span>
          </a>
        </div>

        {/* Confirm Batch Dispatch */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
          <button
            type="button"
            disabled={dispatching}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#F8F2EA] text-xs font-semibold uppercase tracking-wider text-[#2D1C15]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={dispatching || !selectedCourier || routePlan.stops.length === 0}
            onClick={handleConfirmBatchDispatch}
            className="btn-quiet-primary min-h-[46px] px-5 py-2.5 text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-45"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {dispatching
                ? 'Despachando Lote...'
                : `Confirmar Saída do Lote (${routePlan.stops.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

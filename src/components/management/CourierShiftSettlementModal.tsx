import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Printer,
  Wallet,
  X,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import {
  CompletedOrder,
  Courier,
  FinancialEntry,
  StoreSettings,
} from '../../types/order';
import { formatBRL } from '../../data/catalog';
import {
  saveFinancialEntry,
  updateCourierStatus,
} from '../../services/firestoreService';
import { computeOrderDeliveryMinutes } from '../../utils/courierMetrics';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface CourierShiftSettlementModalProps {
  isOpen: boolean;
  orders: CompletedOrder[];
  couriers: Courier[];
  financialEntries: FinancialEntry[];
  storeSettings: StoreSettings;
  dateKey: string;
  periodLabel: string;
  currentUser: User | null;
  onClose: () => void;
  onSyncNeeded: () => void;
}

interface CourierSettlementRow {
  key: string;
  courier: Courier | null;
  courierName: string;
  plate: string;
  deliveriesCount: number;
  inRouteCount: number;
  avgDeliveryMinutes: number | null;
  timedRunsCount: number;
  feesEarned: number;
  cashCollected: number;
  changeCarriedOut: number;
  pixAndCardTotal: number;
  netCashAfterFees: number;
  alreadySettled: boolean;
}

export const CourierShiftSettlementModal: React.FC<CourierShiftSettlementModalProps> = ({
  isOpen,
  orders,
  couriers,
  financialEntries,
  storeSettings,
  dateKey,
  periodLabel,
  currentUser,
  onClose,
  onSyncNeeded,
}) => {
  const [includeInRoute, setIncludeInRoute] = useState(false);
  const [settlingKey, setSettlingKey] = useState<string | null>(null);
  const [settlingAll, setSettlingAll] = useState(false);
  const [printMode, setPrintMode] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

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

  const rows = useMemo<CourierSettlementRow[]>(() => {
    const validDeliveryOrders = orders.filter((o) => {
      if (o.serviceType !== 'entregar') return false;
      if (o.workflowStatus === 'cancelado') return false;
      if (includeInRoute) {
        return o.workflowStatus === 'entregue' || o.workflowStatus === 'saiu_entrega';
      }
      return o.workflowStatus === 'entregue';
    });

    const courierMap = new Map<string, Courier>(couriers.map((c) => [c.id, c]));
    const bucketMap = new Map<string, CompletedOrder[]>();

    for (const c of couriers.filter((item) => item.active)) {
      bucketMap.set(c.id, []);
    }

    for (const order of validDeliveryOrders) {
      const key = order.courierId ? order.courierId : '__unassigned__';
      const existing = bucketMap.get(key) || [];
      existing.push(order);
      bucketMap.set(key, existing);
    }

    const result: CourierSettlementRow[] = [];

    for (const [key, list] of bucketMap.entries()) {
      const courier = key === '__unassigned__' ? null : courierMap.get(key) || null;
      if (key === '__unassigned__' && list.length === 0) continue;

      const courierName =
        courier?.name ||
        list[0]?.courierName ||
        (key === '__unassigned__' ? 'Entregas sem Motoboy Vinculado' : 'Motoboy');

      const feesEarned = list.reduce((sum, o) => sum + Number(o.deliveryFee || 0), 0);
      const cashCollected = list
        .filter((o) => o.paymentMethod === 'dinheiro')
        .reduce((sum, o) => sum + Number(o.total || 0), 0);
      const changeCarriedOut = list
        .filter((o) => o.paymentMethod === 'dinheiro' && o.needsChange)
        .reduce((sum, o) => sum + Number(o.changeAmount || 0), 0);
      const pixAndCardTotal = list
        .filter((o) => o.paymentMethod !== 'dinheiro')
        .reduce((sum, o) => sum + Number(o.total || 0), 0);
      const inRouteCount = orders.filter(
        (o) =>
          o.courierId === key &&
          o.serviceType === 'entregar' &&
          o.workflowStatus === 'saiu_entrega'
      ).length;

      const markerPrefix = `Repasse Motoboy: ${courierName}`;
      const alreadySettled =
        courier !== null &&
        financialEntries.some(
          (entry) =>
            entry.type === 'saida' &&
            entry.dateKey === dateKey &&
            entry.description.includes(markerPrefix)
        );

      const durations = list
        .map((o) => computeOrderDeliveryMinutes(o))
        .filter((m): m is number => m !== null);
      const avgDeliveryMinutes =
        durations.length > 0
          ? Math.round(durations.reduce((s, m) => s + m, 0) / durations.length)
          : null;

      result.push({
        key,
        courier,
        courierName,
        plate: courier?.plate || '',
        deliveriesCount: list.length,
        inRouteCount,
        avgDeliveryMinutes,
        timedRunsCount: durations.length,
        feesEarned,
        cashCollected,
        changeCarriedOut,
        pixAndCardTotal,
        netCashAfterFees: cashCollected - feesEarned,
        alreadySettled,
      });
    }

    return result.sort((a, b) => {
      if (b.deliveriesCount !== a.deliveriesCount) {
        return b.deliveriesCount - a.deliveriesCount;
      }
      return a.courierName.localeCompare(b.courierName, 'pt-BR');
    });
  }, [orders, couriers, financialEntries, dateKey, includeInRoute]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        deliveries: acc.deliveries + r.deliveriesCount,
        fees: acc.fees + r.feesEarned,
        cash: acc.cash + r.cashCollected,
        pixCard: acc.pixCard + r.pixAndCardTotal,
      }),
      { deliveries: 0, fees: 0, cash: 0, pixCard: 0 }
    );
  }, [rows]);

  const pendingSettleRows = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.courier !== null &&
          !r.alreadySettled &&
          r.deliveriesCount > 0 &&
          r.feesEarned > 0
      ),
    [rows]
  );

  const settleSingleCourier = async (row: CourierSettlementRow) => {
    if (!currentUser || !row.courier || row.alreadySettled) return;
    if (row.feesEarned <= 0) {
      setFeedback({
        type: 'err',
        text: `${row.courierName} não possui taxas acumuladas para lançar no caixa.`,
      });
      return;
    }
    setSettlingKey(row.key);
    setFeedback(null);
    try {
      const res = await saveFinancialEntry({
        id: `repasse-${row.courier.id}-${dateKey}-${Date.now().toString(36)}`,
        type: 'saida',
        category: 'Diária Entregador',
        description: `Repasse Motoboy: ${row.courierName} (${row.deliveriesCount} entr. · ${dateKey})`,
        amount: Math.round(row.feesEarned * 100) / 100,
        paymentMethod: 'dinheiro',
        dateKey,
        createdByUid: currentUser.uid,
      });
      if (row.courier.status === 'em_rota' && row.inRouteCount === 0) {
        await updateCourierStatus(row.courier.id, 'disponivel');
      }
      if (!res.synced) onSyncNeeded();
      setFeedback({
        type: 'ok',
        text: `Repasse de ${formatBRL(row.feesEarned)} para ${row.courierName} registrado no caixa.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: `Não foi possível registrar o repasse de ${row.courierName}.`,
      });
    } finally {
      setSettlingKey(null);
    }
  };

  const handleSettleAllPending = async () => {
    if (!currentUser || pendingSettleRows.length === 0) return;
    setSettlingAll(true);
    setFeedback(null);
    let count = 0;
    let totalAmount = 0;
    let needsSync = false;
    try {
      for (const row of pendingSettleRows) {
        if (!row.courier) continue;
        const res = await saveFinancialEntry({
          id: `repasse-${row.courier.id}-${dateKey}-${Date.now().toString(36)}-${count}`,
          type: 'saida',
          category: 'Diária Entregador',
          description: `Repasse Motoboy: ${row.courierName} (${row.deliveriesCount} entr. · ${dateKey})`,
          amount: Math.round(row.feesEarned * 100) / 100,
          paymentMethod: 'dinheiro',
          dateKey,
          createdByUid: currentUser.uid,
        });
        if (row.courier.status === 'em_rota' && row.inRouteCount === 0) {
          await updateCourierStatus(row.courier.id, 'disponivel');
        }
        if (!res.synced) needsSync = true;
        count += 1;
        totalAmount += row.feesEarned;
      }
      if (needsSync) onSyncNeeded();
      setFeedback({
        type: 'ok',
        text: `Fechamento em lote concluído: ${count} motoboy(s), total ${formatBRL(totalAmount)} lançado no caixa.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Erro durante o lançamento em lote dos repasses.',
      });
    } finally {
      setSettlingAll(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="courier-settlement-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {printMode ? (
        <div className="comanda-print-root w-full max-w-sm bg-white text-neutral-900 rounded-2xl p-5 space-y-3 shadow-2xl font-mono text-xs my-auto">
          <div className="text-center border-b-2 border-dashed border-neutral-800 pb-2.5">
            <p className="font-black text-sm uppercase tracking-wide">
              {storeSettings.storeName}
            </p>
            <p className="text-[11px] font-bold uppercase mt-0.5">
              RECIBO DE REPASSE MOTOBOYS (80MM)
            </p>
            <p className="text-[10px] mt-0.5">Período: {periodLabel}</p>
            <p className="text-[10px]">
              Emitido: {new Date().toLocaleString('pt-BR')}
            </p>
          </div>

          <div className="space-y-2.5">
            {rows.filter((r) => r.deliveriesCount > 0).length === 0 ? (
              <p className="text-center py-4 text-[11px]">
                Nenhuma entrega concluída no período.
              </p>
            ) : (
              rows
                .filter((r) => r.deliveriesCount > 0)
                .map((r) => (
                  <div
                    key={r.key}
                    className="border-b border-dashed border-neutral-400 pb-2 space-y-0.5"
                  >
                    <p className="font-black uppercase">
                      {r.courierName} {r.plate ? `(${r.plate})` : ''}
                    </p>
                    <div className="flex justify-between">
                      <span>Entregas ({r.deliveriesCount}x):</span>
                      <strong>{formatBRL(r.feesEarned)}</strong>
                    </div>
                    {r.avgDeliveryMinutes !== null && (
                      <div className="flex justify-between">
                        <span>Tempo médio ({r.timedRunsCount}x):</span>
                        <span>{r.avgDeliveryMinutes} min</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Dinheiro na rua:</span>
                      <span>{formatBRL(r.cashCollected)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>PIX / Cartão entregue:</span>
                      <span>{formatBRL(r.pixAndCardTotal)}</span>
                    </div>
                    <div className="flex justify-between font-bold pt-0.5">
                      <span>
                        {r.netCashAfterFees >= 0
                          ? 'Acertar p/ Loja (Dinheiro - Taxas):'
                          : 'Loja Completa p/ Motoboy:'}
                      </span>
                      <strong>{formatBRL(Math.abs(r.netCashAfterFees))}</strong>
                    </div>
                    <p className="text-[10px] pt-2">Assinatura: ________________________</p>
                  </div>
                ))
            )}
          </div>

          <div className="border-t-2 border-dashed border-neutral-800 pt-2 space-y-0.5">
            <div className="flex justify-between font-black">
              <span>TOTAL ENTREGAS:</span>
              <span>{totals.deliveries}</span>
            </div>
            <div className="flex justify-between font-black">
              <span>TOTAL TAXAS REPASSE:</span>
              <span>{formatBRL(totals.fees)}</span>
            </div>
            <div className="flex justify-between">
              <span>TOTAL DINHEIRO RUA:</span>
              <span>{formatBRL(totals.cash)}</span>
            </div>
          </div>

          <div className="print:hidden flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 min-h-[44px] py-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-sans font-bold uppercase text-xs flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir 80mm</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintMode(false)}
              className="px-3 min-h-[44px] py-2 rounded-[3px] bg-neutral-200 text-neutral-900 font-sans font-bold uppercase text-xs"
            >
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-3xl bg-[#FBF7F0] border border-[#2D1C15]/15 rounded-xl shadow-2xl overflow-hidden my-auto font-brand-sans text-[#2D1C15]">
          {/* Header */}
          <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-[#EEF3EB] border border-[#3E482A]/20 text-[#3E482A] flex items-center justify-center shrink-0">
                <MotorcycleIcon className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="courier-settlement-title"
                  className="font-brand-impact text-lg sm:text-xl tracking-wide uppercase text-[#2D1C15] leading-tight"
                >
                  FECHAMENTO & REPASSE DE MOTOBOYS
                </h2>
                <p className="text-xs text-[#6B4D3E]">
                  Período: <strong className="text-[#2D1C15]">{periodLabel}</strong> · Data de caixa:{' '}
                  <span className="font-price">{dateKey}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela de repasse"
              className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 space-y-3.5 max-h-[78vh] overflow-y-auto">
            {/* Summary Strip + Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  Entregas
                </p>
                <p className="font-price font-bold text-lg text-[#2D1C15]">
                  {totals.deliveries}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#3E482A]/25 rounded-lg p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#3E482A]">
                  Total Taxas (Repasse)
                </p>
                <p className="font-price font-bold text-lg text-[#3E482A]">
                  {formatBRL(totals.fees)}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  Dinheiro na Rua
                </p>
                <p className="font-price font-bold text-lg text-[#2D1C15]">
                  {formatBRL(totals.cash)}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  PIX / Cartão Rua
                </p>
                <p className="font-price font-bold text-lg text-[#2D1C15]">
                  {formatBRL(totals.pixCard)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D1C15] cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={includeInRoute}
                  onChange={(e) => setIncludeInRoute(e.target.checked)}
                  className="w-4 h-4 accent-[#3E482A]"
                />
                <span>Incluir pedidos ainda "Em Rota" na prévia</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintMode(true)}
                  className="min-h-[44px] px-3 py-2 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-xs font-semibold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-[#3E482A]" />
                  <span>Recibo 80mm</span>
                </button>

                {pendingSettleRows.length > 1 && (
                  <button
                    type="button"
                    disabled={settlingAll}
                    onClick={handleSettleAllPending}
                    className="btn-quiet-primary min-h-[44px] px-3.5 py-2 text-xs uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>
                      {settlingAll
                        ? 'Lançando...'
                        : `Fechar Todos (${pendingSettleRows.length})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className={`rounded-lg px-3 py-2 text-xs font-bold border ${
                  feedback.type === 'ok'
                    ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                    : 'bg-red-50 border-red-300 text-red-800'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Per-Courier Cards */}
            {rows.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-6 text-center text-xs text-[#6B4D3E]">
                Nenhum entregador ativo ou corrida registrada para este período.
              </div>
            ) : (
              <div className="space-y-2.5">
                {rows.map((row) => (
                  <div
                    key={row.key}
                    className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
                      <div className="flex items-center gap-2">
                        <MotorcycleIcon className="w-5 h-5 text-[#3E482A]" />
                        <div>
                          <h3 className="font-bold text-sm text-[#2D1C15]">
                            {row.courierName}
                            {row.plate ? ` · ${row.plate}` : ''}
                          </h3>
                          <p className="text-[11px] text-[#6B4D3E]">
                            <strong className="font-price text-[#2D1C15]">
                              {row.deliveriesCount}
                            </strong>{' '}
                            entrega(s) contabilizada(s)
                            {row.avgDeliveryMinutes !== null && (
                              <span className="font-price font-semibold text-[#3E482A]">
                                {' '}
                                · Tempo médio {row.avgDeliveryMinutes} min
                              </span>
                            )}
                            {row.inRouteCount > 0 && (
                              <span className="text-orange-800 font-semibold">
                                {' '}
                                · {row.inRouteCount} ainda em rota
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      {row.alreadySettled ? (
                        <span className="px-2.5 py-1 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] text-[11px] font-bold uppercase inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Repasse Lançado ✓</span>
                        </span>
                      ) : row.courier ? (
                        <button
                          type="button"
                          disabled={
                            settlingKey === row.key ||
                            settlingAll ||
                            row.feesEarned <= 0
                          }
                          onClick={() => settleSingleCourier(row)}
                          className="btn-quiet-primary min-h-[44px] px-3.5 py-2 text-xs uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-45"
                        >
                          <Wallet className="w-4 h-4" />
                          <span>
                            {settlingKey === row.key
                              ? 'Registrando...'
                              : `Lançar Repasse (${formatBRL(row.feesEarned)})`}
                          </span>
                        </button>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="bg-[#F8F2EA] rounded-lg p-2 border border-[#2D1C15]/10">
                        <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                          Taxas Ganhas
                        </p>
                        <p className="font-price font-bold text-sm text-[#3E482A]">
                          {formatBRL(row.feesEarned)}
                        </p>
                      </div>
                      <div className="bg-[#F8F2EA] rounded-lg p-2 border border-[#2D1C15]/10">
                        <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                          Dinheiro Recebido
                        </p>
                        <p className="font-price font-bold text-sm text-[#2D1C15]">
                          {formatBRL(row.cashCollected)}
                        </p>
                      </div>
                      <div className="bg-[#F8F2EA] rounded-lg p-2 border border-[#2D1C15]/10">
                        <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                          Trocos Levados
                        </p>
                        <p className="font-price font-bold text-sm text-[#2D1C15]">
                          {formatBRL(row.changeCarriedOut)}
                        </p>
                      </div>
                      <div
                        className={`rounded-lg p-2 border ${
                          row.netCashAfterFees >= 0
                            ? 'bg-[#EEF3EB] border-[#3E482A]/25'
                            : 'bg-[#FBF0CE] border-[#2D1C15]/20'
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                          {row.netCashAfterFees >= 0
                            ? 'Devolver à Loja'
                            : 'Loja Paga Dif.'}
                        </p>
                        <p className="font-price font-bold text-sm text-[#2D1C15]">
                          {formatBRL(Math.abs(row.netCashAfterFees))}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

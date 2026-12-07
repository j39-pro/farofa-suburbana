import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  Package,
  RotateCcw,
  UtensilsCrossed,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import {
  Courier,
  DeliveryZone,
  MenuItemRecord,
  PratoDiaSchedule,
  StoreSettings,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  resetShiftStockToQuotas,
  updateCourierStatus,
  updateMenuItemShiftStock,
} from '../../services/firestoreService';
import {
  getActiveStorefrontShift,
  isItemLowStockForShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import type { PreLaunchNavTarget } from './PreLaunchChecklistPanel';

interface ShiftOpeningState {
  dateKey: string;
  pratoDiaOk: boolean;
  criticalStockOk: boolean;
  couriersOk: boolean;
  deliveryFeesOk: boolean;
  confirmedAtTime?: string;
}

const STORAGE_KEY = 'farofa_shift_opening_1030_v1';

function loadTodayOpeningState(todayKey: string): ShiftOpeningState {
  const fallback: ShiftOpeningState = {
    dateKey: todayKey,
    pratoDiaOk: false,
    criticalStockOk: false,
    couriersOk: false,
    deliveryFeesOk: false,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ShiftOpeningState>;
    if (parsed.dateKey !== todayKey) return fallback;
    return {
      dateKey: todayKey,
      pratoDiaOk: Boolean(parsed.pratoDiaOk),
      criticalStockOk: Boolean(parsed.criticalStockOk),
      couriersOk: Boolean(parsed.couriersOk),
      deliveryFeesOk: Boolean(parsed.deliveryFeesOk),
      confirmedAtTime: typeof parsed.confirmedAtTime === 'string' ? parsed.confirmedAtTime : undefined,
    };
  } catch {
    return fallback;
  }
}

interface ShiftOpeningChecklistPanelProps {
  storeSettings: StoreSettings;
  menuItems: MenuItemRecord[];
  deliveryZones: DeliveryZone[];
  pratoDiaSchedules: PratoDiaSchedule[];
  couriers: Courier[];
  onNavigateTab?: (tabId: PreLaunchNavTarget) => void;
}

/**
 * Checklist Rápido de Abertura do Turno (10h30) — 1 tela prática antes do pico das 11h.
 * Confirma em 1 toque: Prato do Dia ativo, estoque inicial crítico, entregadores escalados e taxa do dia.
 */
export const ShiftOpeningChecklistPanel: React.FC<ShiftOpeningChecklistPanelProps> = ({
  storeSettings,
  menuItems,
  deliveryZones,
  pratoDiaSchedules,
  couriers,
  onNavigateTab,
}) => {
  const todayKey = getTodayDateKey();
  const activeShift = getActiveStorefrontShift();
  const [state, setState] = useState<ShiftOpeningState>(() => loadTodayOpeningState(todayKey));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const persist = (next: ShiftOpeningState) => {
    setState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    }
  };

  const pratoDoDiaItem = useMemo(
    () =>
      menuItems.find((m) => m.id === 'prato-do-dia') ||
      menuItems.find((m) => m.isSpecial && m.category === 'prato') ||
      null,
    [menuItems]
  );

  const activePratoSchedule = useMemo(() => {
    const todayDow = new Date().getDay();
    return (
      pratoDiaSchedules.find(
        (s) =>
          s.active &&
          s.startDate <= todayKey &&
          s.endDate >= todayKey &&
          (!s.daysOfWeek || s.daysOfWeek.length === 0 || s.daysOfWeek.includes(todayDow))
      ) || null
    );
  }, [pratoDiaSchedules, todayKey]);

  const criticalItems = useMemo(
    () =>
      menuItems.filter(
        (m) =>
          m.active !== false &&
          (isItemLowStockForShift(m, activeShift) ||
            (resolveEffectiveItemStock(m, activeShift) ?? 1) === 0)
      ),
    [menuItems, activeShift]
  );

  const activeCouriers = useMemo(() => couriers.filter((c) => c.active), [couriers]);
  const scheduledCouriersCount = useMemo(
    () => activeCouriers.filter((c) => c.status !== 'folga').length,
    [activeCouriers]
  );
  const activeZonesCount = useMemo(
    () => deliveryZones.filter((z) => z.active).length,
    [deliveryZones]
  );

  const stepsDone = [
    state.pratoDiaOk,
    state.criticalStockOk,
    state.couriersOk,
    state.deliveryFeesOk,
  ].filter(Boolean).length;

  const handleBoostStock = async (item: MenuItemRecord) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const current = resolveEffectiveItemStock(item, activeShift) ?? 0;
      await updateMenuItemShiftStock(
        item.id,
        activeShift === 'domingo'
          ? { sundayQuantity: current + 10, active: true }
          : { quantity: current + 10, active: true }
      );
      setFeedback({ type: 'ok', text: `+10 unidades adicionadas em ${item.name}.` });
    } catch {
      setFeedback({ type: 'err', text: `Não foi possível atualizar o estoque de ${item.name}.` });
    } finally {
      setBusyId(null);
    }
  };

  const handleResetAllQuotas = async () => {
    setBusyId('reset-quotas');
    setFeedback(null);
    try {
      const count = await resetShiftStockToQuotas(menuItems, activeShift);
      setFeedback({
        type: 'ok',
        text: `Cotas iniciais restauradas (${count} itens atualizados).`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Não foi possível restaurar as cotas agora.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCourierShift = async (courier: Courier) => {
    setBusyId(courier.id);
    setFeedback(null);
    try {
      const nextStatus = courier.status === 'folga' ? 'disponivel' : 'folga';
      await updateCourierStatus(courier.id, nextStatus);
      setFeedback({
        type: 'ok',
        text: `${courier.name} marcado como ${
          nextStatus === 'disponivel' ? 'Escalado (Disponível)' : 'Folga hoje'
        }.`,
      });
    } catch {
      setFeedback({ type: 'err', text: `Não foi possível alterar a escala de ${courier.name}.` });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmFullOpening = () => {
    const timeStr = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    persist({
      dateKey: todayKey,
      pratoDiaOk: true,
      criticalStockOk: true,
      couriersOk: true,
      deliveryFeesOk: true,
      confirmedAtTime: timeStr,
    });
    setFeedback({
      type: 'ok',
      text: `Abertura do turno confirmada às ${timeStr}. Operação liberada para o pico das 11h!`,
    });
  };

  return (
    <section
      aria-label="Checklist Rápido de Abertura do Turno 10h30"
      className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3.5 font-brand-sans shadow-[0_2px_8px_rgba(45,28,21,0.03)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-3">
        <div className="min-w-0">
          <h3 className="font-brand-impact text-base sm:text-lg text-[#2D1C15] uppercase tracking-wide flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Abertura Rápida do Turno (10h30)</span>
          </h3>
          <p className="text-xs text-[#6B4D3E]">
            Conferência em 1 tela antes das 11h · {todayKey.split('-').reverse().join('/')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-xs font-mono tabular-nums font-bold px-2.5 py-1 rounded-[3px] border ${
              stepsDone === 4
                ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                : 'bg-[#FAF6EA] border-[#F0B41E]/50 text-[#7A5404]'
            }`}
          >
            {stepsDone}/4 prontos
          </span>
          {stepsDone > 0 && (
            <button
              type="button"
              onClick={() =>
                persist({
                  dateKey: todayKey,
                  pratoDiaOk: false,
                  criticalStockOk: false,
                  couriersOk: false,
                  deliveryFeesOk: false,
                })
              }
              title="Reiniciar conferência de hoje"
              aria-label="Reiniciar conferência de hoje"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[3px] border border-[#2D1C15]/15 bg-[#FBF7F0] text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg px-3 py-2 text-xs font-semibold border ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 4 Compact Operational Blocks in a 2x2 Grid (Fits in 1 Screen) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* 1. Prato do Dia Ativo */}
        <div
          className={`rounded-xl border p-3 space-y-2.5 ${
            state.pratoDiaOk
              ? 'bg-[#EEF3EB]/55 border-[#3E482A]/30'
              : 'bg-[#FBF7F0] border-[#2D1C15]/14'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2D1C15] inline-flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>1. Prato do Dia Ativo</span>
              </p>
              <p className="text-xs text-[#4F362B] mt-1 font-semibold truncate">
                {activePratoSchedule?.title || pratoDoDiaItem?.name || 'Sem Prato do Dia ativo'}
              </p>
              <p className="text-[11px] text-[#6B4D3E] truncate">
                {activePratoSchedule
                  ? `Agenda ativa · ${formatBRL(activePratoSchedule.price)}`
                  : pratoDoDiaItem
                    ? `${pratoDoDiaItem.active ? 'Visível na vitrine' : 'Pausado'} · ${formatBRL(pratoDoDiaItem.price)}`
                    : 'Configure no Cardápio antes das 11h'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => persist({ ...state, pratoDiaOk: !state.pratoDiaOk })}
              aria-pressed={state.pratoDiaOk}
              className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                state.pratoDiaOk
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/18 text-[#2D1C15] hover:bg-[#F3ECE0]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{state.pratoDiaOk ? 'OK' : 'Confirmar'}</span>
            </button>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('cardapio')}
              className="text-[11px] font-bold text-[#3E482A] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Abrir Cardápio / Agenda</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 2. Estoque Inicial Crítico */}
        <div
          className={`rounded-xl border p-3 space-y-2.5 ${
            state.criticalStockOk
              ? 'bg-[#EEF3EB]/55 border-[#3E482A]/30'
              : criticalItems.length > 0
                ? 'bg-[#FFF9EC] border-[#F0B41E]/60'
                : 'bg-[#FBF7F0] border-[#2D1C15]/14'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2D1C15] inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>2. Estoque Inicial Crítico</span>
              </p>
              <p className="text-[11px] text-[#6B4D3E] mt-1">
                {criticalItems.length === 0
                  ? 'Nenhum item crítico (<= 3 un.) no turno atual.'
                  : `${criticalItems.length} item(ns) com estoque baixo ou zerado.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => persist({ ...state, criticalStockOk: !state.criticalStockOk })}
              aria-pressed={state.criticalStockOk}
              className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                state.criticalStockOk
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/18 text-[#2D1C15] hover:bg-[#F3ECE0]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{state.criticalStockOk ? 'OK' : 'Confirmar'}</span>
            </button>
          </div>

          {criticalItems.length > 0 && (
            <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
              {criticalItems.slice(0, 4).map((item) => {
                const qty = resolveEffectiveItemStock(item, activeShift) ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="truncate font-semibold text-[#2D1C15]">
                      {item.name} (<span className="font-mono text-red-700">{qty}</span>)
                    </span>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleBoostStock(item)}
                      className="min-h-[34px] px-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-bold shrink-0 disabled:opacity-50"
                    >
                      {busyId === item.id ? '...' : '+10'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            disabled={busyId === 'reset-quotas'}
            onClick={() => void handleResetAllQuotas()}
            className="text-[11px] font-bold text-[#3E482A] hover:underline disabled:opacity-50"
          >
            {busyId === 'reset-quotas' ? 'Restaurando cotas...' : 'Repor cotas diárias do almoço'}
          </button>
        </div>

        {/* 3. Entregadores Escalados */}
        <div
          className={`rounded-xl border p-3 space-y-2.5 ${
            state.couriersOk
              ? 'bg-[#EEF3EB]/55 border-[#3E482A]/30'
              : 'bg-[#FBF7F0] border-[#2D1C15]/14'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2D1C15] inline-flex items-center gap-1.5">
                <MotorcycleIcon className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>3. Entregadores Escalados</span>
              </p>
              <p className="text-[11px] text-[#6B4D3E] mt-1">
                <strong className="font-mono text-[#2D1C15]">{scheduledCouriersCount}</strong> de{' '}
                {activeCouriers.length} motoboy(s) escalado(s) hoje.
              </p>
            </div>
            <button
              type="button"
              onClick={() => persist({ ...state, couriersOk: !state.couriersOk })}
              aria-pressed={state.couriersOk}
              className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                state.couriersOk
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/18 text-[#2D1C15] hover:bg-[#F3ECE0]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{state.couriersOk ? 'OK' : 'Confirmar'}</span>
            </button>
          </div>

          {activeCouriers.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {activeCouriers.map((c) => {
                const onDuty = c.status !== 'folga';
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => void handleToggleCourierShift(c)}
                    className={`min-h-[40px] px-2.5 rounded-[3px] border text-[11px] font-bold transition-colors ${
                      onDuty
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#6B4D3E]'
                    }`}
                  >
                    {c.name.split(' ')[0]} · {onDuty ? 'Escalado' : 'Folga'}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-[#9A6700] inline-flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Cadastre entregadores na aba Motoboys.</span>
            </p>
          )}
        </div>

        {/* 4. Taxa de Entrega do Dia */}
        <div
          className={`rounded-xl border p-3 space-y-2.5 ${
            state.deliveryFeesOk
              ? 'bg-[#EEF3EB]/55 border-[#3E482A]/30'
              : 'bg-[#FBF7F0] border-[#2D1C15]/14'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2D1C15] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>4. Taxa de Entrega do Dia</span>
              </p>
              <p className="text-xs font-bold text-[#2D1C15] mt-1 font-price tabular-nums">
                Padrão: {formatBRL(storeSettings.defaultDeliveryFee || 0)}
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                {activeZonesCount} bairro(s) ativo(s) · Horário: {storeSettings.hours || 'Não definido'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => persist({ ...state, deliveryFeesOk: !state.deliveryFeesOk })}
              aria-pressed={state.deliveryFeesOk}
              className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                state.deliveryFeesOk
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/18 text-[#2D1C15] hover:bg-[#F3ECE0]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{state.deliveryFeesOk ? 'OK' : 'Confirmar'}</span>
            </button>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('bairros')}
              className="text-[11px] font-bold text-[#3E482A] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Revisar Bairros &amp; Taxas</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom 1-Tap Full Turn Confirmation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#2D1C15]/10">
        {state.confirmedAtTime ? (
          <p className="text-xs font-bold text-[#3E482A] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Turno aberto e conferido hoje às {state.confirmedAtTime}.</span>
          </p>
        ) : (
          <p className="text-xs text-[#6B4D3E]">
            Revise os 4 blocos acima ou confirme tudo em 1 toque antes das 11h.
          </p>
        )}

        <button
          type="button"
          onClick={handleConfirmFullOpening}
          className="btn-quiet-primary min-h-[44px] px-4 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F0B41E]" />
          <span>{state.confirmedAtTime ? 'Reconfirmar Turno' : 'Confirmar Abertura (10h30)'}</span>
        </button>
      </div>
    </section>
  );
};

export default ShiftOpeningChecklistPanel;

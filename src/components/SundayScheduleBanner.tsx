import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Trash2,
} from 'lucide-react';
import {
  MONDAY_OPENING_SLOTS,
  getNextOpeningDayInfo,
  getStoreOperatingStatus,
} from '../utils/sundaySchedule';

interface SundayScheduleBannerProps {
  isScheduledForMonday: boolean;
  selectedSlotId: string;
  onToggleSchedule: (enabled: boolean) => void;
  onSelectSlot: (slotId: string) => void;
  onConfirmSchedule?: (slotLabel: string, dayLabel: string) => void;
  confirmCtaLabel?: string;
  onDismiss?: () => void;
  onBackToHome?: () => void;
  forcePreviewOnNonSunday?: boolean;
  defaultExpanded?: boolean;
  hasOrderItems?: boolean;
}

export const SundayScheduleBanner: React.FC<SundayScheduleBannerProps> = ({
  isScheduledForMonday,
  selectedSlotId,
  onToggleSchedule,
  onSelectSlot,
  onConfirmSchedule,
  confirmCtaLabel,
  onDismiss,
  forcePreviewOnNonSunday = false,
  defaultExpanded = false,
  hasOrderItems = false,
}) => {
  const [recentActionFeedback, setRecentActionFeedback] = useState<string | null>(null);
  const [internalExpanded, setInternalExpanded] = useState(
    Boolean(onDismiss) || defaultExpanded
  );
  const operatingStatus = getStoreOperatingStatus();
  const showBanner = forcePreviewOnNonSunday || !operatingStatus.isOpen;

  useEffect(() => {
    if (!recentActionFeedback) return;
    const timer = window.setTimeout(() => setRecentActionFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [recentActionFeedback]);

  if (!showBanner) return null;

  const nextOpening = getNextOpeningDayInfo();
  const resolvedSlot =
    MONDAY_OPENING_SLOTS.find((item) => item.id === selectedSlotId) ??
    MONDAY_OPENING_SLOTS[0];

  const handleCollapse = () => {
    if (onDismiss) {
      onDismiss();
    } else {
      setInternalExpanded(false);
    }
  };

  const handleToggle = () => {
    const nextEnabled = !isScheduledForMonday;
    onToggleSchedule(nextEnabled);
    if (nextEnabled) {
      setRecentActionFeedback(
        `Janela ${resolvedSlot.startTime}–${resolvedSlot.endTime} pré-selecionada para ${nextOpening.fullLabel}. Conclua o pedido completo para confirmar.`
      );
    } else {
      setRecentActionFeedback('Pré-agendamento removido.');
    }
  };

  const handleRemoveSchedule = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSchedule(false);
    setRecentActionFeedback('Pré-agendamento removido.');
  };

  const handlePickSlot = (slotId: string) => {
    const picked =
      MONDAY_OPENING_SLOTS.find((item) => item.id === slotId) ?? MONDAY_OPENING_SLOTS[0];
    onSelectSlot(picked.id);
    setRecentActionFeedback(
      `Horário ${picked.startTime} às ${picked.endTime} pré-selecionado. O agendamento só é confirmado ao enviar o pedido completo.`
    );
  };

  const handleSavePreferenceAndContinue = () => {
    const windowLabel = `${resolvedSlot.startTime} às ${resolvedSlot.endTime}`;
    if (!isScheduledForMonday) {
      onToggleSchedule(true);
    }
    onSelectSlot(resolvedSlot.id);
    setRecentActionFeedback(
      `Janela ${windowLabel} salva para ${nextOpening.fullLabel}. Conclua e envie o pedido completo para confirmar.`
    );
    if (onConfirmSchedule) {
      onConfirmSchedule(windowLabel, nextOpening.fullLabel);
    }
    handleCollapse();
  };

  if (!onDismiss && !internalExpanded) {
    return (
      <section
        aria-label="Aviso de horário de funcionamento e pré-agendamento"
        className={`w-full rounded-[12px] border transition-colors ${
          isScheduledForMonday
            ? 'border-[#3E482A]/30 bg-[#EEF3EB]/85'
            : 'border-[#E5A928]/50 bg-[#FDF7ED]/95'
        }`}
      >
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setInternalExpanded(true)}
            aria-expanded={false}
            aria-label="Abrir aviso de horário e pré-agendamento"
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
          >
            <CalendarClock
              className={`h-4 w-4 shrink-0 ${
                isScheduledForMonday ? 'text-[#3E482A]' : 'text-[#8A5A10]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-brand-sans text-xs font-extrabold text-[#2D1C15] truncate">
                {isScheduledForMonday
                  ? `Pré-agendamento: ${nextOpening.relativePrefix} · ${resolvedSlot.startTime}–${resolvedSlot.endTime}`
                  : nextOpening.isSundayNow
                    ? 'Domingo · Folga da Cozinha'
                    : 'Fora do horário · 10h às 15h'}
              </p>
              <p className="font-brand-sans text-[11px] text-[#5A3E31] truncate">
                {isScheduledForMonday
                  ? 'Confirmado somente ao finalizar o pedido completo'
                  : 'Escolha o horário e conclua o pedido para agendar'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {isScheduledForMonday && (
              <button
                type="button"
                onClick={handleRemoveSchedule}
                aria-label="Excluir pré-agendamento"
                title="Excluir pré-agendamento"
                className="w-8 h-8 rounded-[8px] border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setInternalExpanded(true)}
              aria-expanded={false}
              aria-label="Expandir opções de horário"
              className="w-8 h-8 rounded-[8px] border border-[#2D1C15]/12 bg-[#FFFFFF]/80 text-[#2D1C15] flex items-center justify-center shrink-0"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Aviso de horário de funcionamento e pré-agendamento"
      className="w-full rounded-[16px] border border-[#E5A928]/65 bg-[#FDF7ED] p-4 text-[#2D1C15] shadow-xs"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2D1C15] text-[#F0B41E]">
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-brand-condensed text-sm sm:text-base font-bold uppercase tracking-wide text-[#2D1C15]">
            {nextOpening.isSundayNow
              ? 'Hoje é Domingo • Pré-agendamento'
              : 'Fora do Horário • Pré-agendamento'}
          </h3>
          <p className="mt-1 font-brand-sans text-xs font-medium leading-relaxed text-[#3B261D]">
            Nosso atendimento funciona de <strong>Segunda a Sábado, das 10:00 às 15:00</strong>.
            Você pode escolher sua janela de entrega/retirada (<strong>11:00 às 14:00</strong> para{' '}
            <strong>{nextOpening.fullLabel}</strong>), mas o{' '}
            <strong>agendamento só é confirmado ao concluir e enviar o pedido completo</strong>.
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          aria-pressed={isScheduledForMonday}
          className={`flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-[6px] px-4 py-2 font-brand-sans text-xs font-extrabold uppercase tracking-wide transition-all active:scale-[0.99] ${
            isScheduledForMonday
              ? 'bg-[#3E482A] text-[#FAF6EA]'
              : 'bg-[#2D1C15] text-[#F0B41E] hover:bg-[#3B261D]'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isScheduledForMonday
              ? `Pré-agendado: ${nextOpening.fullLabel}`
              : `Pré-agendar para ${nextOpening.fullLabel}`}
          </span>
        </button>

        {isScheduledForMonday && (
          <button
            type="button"
            onClick={handleRemoveSchedule}
            aria-label="Excluir pré-agendamento"
            title="Excluir pré-agendamento"
            className="w-11 h-11 shrink-0 rounded-[6px] border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 flex items-center justify-center transition-colors active:scale-95"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {isScheduledForMonday && (
        <div className="mt-3 rounded-[12px] border border-[#2D1C15]/12 bg-[#FFFFFF] p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2D1C15]">
            <Clock className="h-4 w-4 text-[#3E482A] shrink-0" aria-hidden="true" />
            <span>Escolha sua janela de entrega/retirada (11:00 às 14:00):</span>
          </div>

          <div
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            role="radiogroup"
            aria-label="Horários disponíveis de 11h às 14h"
          >
            {MONDAY_OPENING_SLOTS.map((slot) => {
              const selected = resolvedSlot.id === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handlePickSlot(slot.id)}
                  className={`min-h-[42px] rounded-[8px] border px-3 py-2 text-left font-brand-sans text-xs font-bold transition-all active:scale-[0.98] flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-[#3E482A] bg-[#EEF3EB] text-[#2D1C15] ring-1 ring-[#3E482A]'
                      : 'border-[#2D1C15]/15 bg-white text-[#4F362B] hover:bg-[#F5EDE3]'
                  }`}
                >
                  <span className="tabular-nums">{slot.label}</span>
                  {selected && (
                    <CheckCircle2 className="h-4 w-4 text-[#3E482A] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <p className="font-brand-sans text-[11px] font-semibold text-[#5A3E31] bg-[#FDF7ED] border border-[#E5A928]/35 rounded-[8px] px-3 py-2">
            Atenção: escolher o horário não reserva o pedido. O agendamento só é confirmado após
            montar os itens, preencher seus dados e enviar o pedido completo.
          </p>

          {recentActionFeedback && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[8px] border border-[#3E482A]/25 bg-[#EEF3EB] px-3 py-2 flex items-center gap-2 text-left"
            >
              <Clock className="h-4 w-4 text-[#3E482A] shrink-0" aria-hidden="true" />
              <p className="font-brand-sans text-xs font-bold text-[#2D1C15]">
                {recentActionFeedback}
              </p>
            </div>
          )}

          {(onConfirmSchedule || onDismiss) && (
            <button
              type="button"
              onClick={handleSavePreferenceAndContinue}
              data-narrate={
                confirmCtaLabel ||
                (hasOrderItems
                  ? 'Salvar horário e continuar pedido'
                  : 'Salvar horário e montar pedido')
              }
              className="w-full min-h-[44px] px-4 py-2 rounded-[6px] bg-[#3E482A] hover:brightness-110 active:scale-[0.99] text-[#FAF6EA] font-brand-sans text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>
                {confirmCtaLabel ||
                  (hasOrderItems
                    ? 'Salvar Horário e Continuar Pedido'
                    : 'Salvar Horário e Montar Pedido')}
              </span>
              <ChevronRight className="h-4 w-4 text-[#F0B41E] stroke-[2.4] shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {!isScheduledForMonday && recentActionFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2.5 rounded-[8px] border border-[#2D1C15]/15 bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#4F362B]"
        >
          {recentActionFeedback}
        </div>
      )}

      {/* Clean Bottom Collapse Button (^) */}
      <div className="mt-3 pt-2 border-t border-[#2D1C15]/10 flex justify-center">
        <button
          type="button"
          onClick={handleCollapse}
          aria-expanded={true}
          aria-label="Recolher aviso de horário"
          data-narrate="Recolher aviso de horário"
          className="w-full min-h-[38px] rounded-[8px] hover:bg-[#2D1C15]/6 text-[#4F362B] font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-95"
        >
          <ChevronUp className="h-4 w-4 text-[#3E482A]" aria-hidden="true" />
          <span>Recolher</span>
        </button>
      </div>
    </section>
  );
};

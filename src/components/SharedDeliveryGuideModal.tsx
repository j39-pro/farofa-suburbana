import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  Link2,
  Share2,
  Users,
  X,
} from 'lucide-react';
import {
  DeliveryZone,
  SharedDeliveryBatchRecord,
  SharedDeliveryConfig,
  SharedDeliveryPartnerCompany,
  StoreSettings,
} from '../types/order';
import { BRAND_SEAL_LOGO_URL, formatBRL, getTodayDateKey } from '../data/catalog';
import {
  buildPartnerDailyBatchCode,
  computePartnerCutoffMs,
  evaluateBatchJoinEligibility,
  getRemainingMinutesLabel,
  normalizeSharedBatchCode,
  sanitizeSharedDeliveryConfig,
} from '../utils/sharedDelivery';
import { getSharedDeliveryBatch } from '../services/firestoreService';
import { lockBodyScroll } from '../utils/bodyScrollLock';
import type { SharedDeliveryFormPatch } from './SharedDeliveryCheckoutBox';

interface SharedDeliveryGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeSettings: StoreSettings;
  deliveryZones: DeliveryZone[];
  mode: 'none' | 'create_room' | 'join_batch' | 'partner_company';
  batchId: string;
  companyName: string;
  activeBatch: SharedDeliveryBatchRecord | null;
  dishesCountInCart: number;
  activeItemsCount: number;
  onPatchForm: (patch: SharedDeliveryFormPatch) => void;
  onBatchLoaded: (batch: SharedDeliveryBatchRecord | null) => void;
  onProceedAfterActivate: (toastMessage: string) => void;
}

export const SharedDeliveryGuideModal: React.FC<
  SharedDeliveryGuideModalProps
> = ({
  isOpen,
  onClose,
  storeSettings,
  deliveryZones,
  mode,
  batchId,
  companyName,
  activeBatch,
  dishesCountInCart,
  activeItemsCount,
  onPatchForm,
  onBatchLoaded,
  onProceedAfterActivate,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const config: SharedDeliveryConfig = useMemo(
    () => sanitizeSharedDeliveryConfig(storeSettings.sharedDeliveryConfig),
    [storeSettings.sharedDeliveryConfig]
  );

  const activePartners = useMemo(
    () => config.partnerCompanies.filter((p) => p.active),
    [config.partnerCompanies]
  );

  useEffect(() => {
    if (!isOpen) {
      setLookupError('');
      return;
    }
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined' || !config.enabled) return null;

  const isActive = mode !== 'none';

  const feeRuleHeadline =
    config.defaultFeeMode === 'organizador_paga_colegas_gratis'
      ? 'Organizador paga a taxa normal · Amigos entram com entrega GRÁTIS'
      : config.defaultFeeMode === 'gratis_por_meta'
        ? `Taxa reduzida (${formatBRL(config.defaultCollaborativeFee)}) · Grátis a partir de ${config.defaultFreeGoalMinParticipants} pessoas`
        : config.defaultCollaborativeFee === 0
          ? 'Taxa colaborativa GRÁTIS por pessoa nesta modalidade'
          : `Taxa colaborativa fixa de ${formatBRL(config.defaultCollaborativeFee)} por pessoa`;

  const handleOpenRoomNow = () => {
    setLookupError('');
    onBatchLoaded(null);
    onPatchForm({
      serviceType: 'entregar',
      sharedDeliveryMode: 'create_room',
      sharedDeliveryBatchId: '',
      sharedDeliveryPartnerCompanyId: '',
    });
    onClose();
    onProceedAfterActivate(
      activeItemsCount > 0
        ? 'Sala de entrega compartilhada ativada! Preencha o endereço e finalize para gerar o link.'
        : 'Sala ativada! Monte sua marmita e ao finalizar você recebe o link para enviar aos amigos.'
    );
  };

  const handleJoinByCode = async () => {
    const code = normalizeSharedBatchCode(codeInput);
    if (!code || code.length < 4) {
      setLookupError('Digite o código do lote (ex.: LOTE-4F9A).');
      return;
    }
    setLookupBusy(true);
    setLookupError('');
    try {
      const batch = await getSharedDeliveryBatch(code);
      if (!batch) {
        setLookupError('Código não encontrado. Confira com seu amigo ou colega.');
        return;
      }
      const check = evaluateBatchJoinEligibility(
        batch,
        Math.max(1, dishesCountInCart)
      );
      if (!check.eligible) {
        setLookupError(check.reason || 'Não foi possível entrar neste lote.');
        return;
      }
      onBatchLoaded(batch);
      onPatchForm({
        serviceType: 'entregar',
        zoneId: batch.zoneId || 'outro',
        locationId: batch.locationId || 'outro',
        neighborhood: batch.neighborhood,
        street: batch.street,
        number: batch.number || '',
        reference: batch.reference || '',
        sharedDeliveryMode: 'join_batch',
        sharedDeliveryBatchId: batch.id,
        sharedDeliveryPartnerCompanyId: batch.partnerCompanyId || '',
        sharedDeliveryCompanyName: batch.companyLabel,
      });
      setCodeInput('');
      onClose();
      onProceedAfterActivate(
        `Você entrou na entrega compartilhada de ${batch.companyLabel}! Endereço preenchido.`
      );
    } catch {
      setLookupError('Erro ao consultar o lote. Tente novamente.');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSelectPartner = (partner: SharedDeliveryPartnerCompany) => {
    setLookupError('');
    const cutoffMs = computePartnerCutoffMs(partner.cutoffHour);
    if (Date.now() > cutoffMs) {
      setLookupError(
        `O horário de corte de hoje para ${partner.name} (${partner.cutoffHour}) já encerrou.`
      );
      return;
    }
    const dailyCode = buildPartnerDailyBatchCode(partner.id, getTodayDateKey());
    const matchedZone = deliveryZones.find(
      (z) => z.id === partner.zoneId || z.neighborhood === partner.neighborhood
    );
    onBatchLoaded(null);
    onPatchForm({
      serviceType: 'entregar',
      zoneId: matchedZone?.id || partner.zoneId || 'outro',
      locationId: partner.locationId || 'outro',
      neighborhood: matchedZone?.neighborhood || partner.neighborhood,
      street: partner.street,
      number: partner.number || '',
      reference: partner.reference || '',
      sharedDeliveryMode: 'partner_company',
      sharedDeliveryBatchId: dailyCode,
      sharedDeliveryPartnerCompanyId: partner.id,
      sharedDeliveryCompanyName: partner.name,
    });
    onClose();
    onProceedAfterActivate(
      `Entrega compartilhada selecionada: ${partner.name} (corte ${partner.cutoffHour}).`
    );
  };

  const handleLeaveSharedDelivery = () => {
    setLookupError('');
    onBatchLoaded(null);
    onPatchForm({
      sharedDeliveryMode: 'none',
      sharedDeliveryBatchId: '',
      sharedDeliveryPartnerCompanyId: '',
      sharedDeliveryCompanyName: '',
      sharedDeliverySector: '',
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#2D1C15]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shared-delivery-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FFFFFF] text-[#2D1C15] rounded-[22px] border border-[#2D1C15]/10 shadow-[0_24px_60px_rgba(45,28,21,0.24)] overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FAF6EA] px-4 py-3.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#2D1C15]/8">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="shared-delivery-guide-title"
                className="font-brand-impact text-base sm:text-lg tracking-wide text-[#2D1C15] uppercase leading-tight"
              >
                ENTREGA COMPARTILHADA
              </h2>
              <p className="font-brand-sans text-[11px] font-semibold text-[#6B4D3E]">
                Para amigos, vizinhos, família ou colegas de trabalho
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar entrega compartilhada"
            className="min-h-[38px] min-w-[38px] bg-transparent text-[#2D1C15] hover:text-[#3E482A] flex items-center justify-center active:scale-95 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="relative overflow-y-auto p-4 sm:p-5 space-y-4 font-brand-sans text-sm text-[#2D1C15] bg-[#FDF7ED]">
          <img
            src={BRAND_SEAL_LOGO_URL}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-52 h-52 object-contain opacity-[0.045] grayscale-[15%]"
          />

          {/* Active status banner if already participating */}
          {isActive && (
            <div className="relative z-10 rounded-2xl border border-[#3E482A]/35 bg-[#EEF3EB] p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {mode === 'create_room'
                        ? 'Você está abrindo uma sala compartilhada'
                        : 'Você já está em uma entrega compartilhada'}
                    </span>
                  </p>
                  <p className="text-xs font-bold text-[#2D1C15]">
                    {mode === 'create_room'
                      ? companyName || 'O endereço e o link serão gerados ao finalizar seu pedido'
                      : companyName || activeBatch?.companyLabel || batchId}
                  </p>
                  {activeBatch?.closesAtMs && (
                    <p className="text-[11px] font-semibold text-[#4F362B] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#3E482A]" />
                      <span>{getRemainingMinutesLabel(activeBatch.closesAtMs)}</span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLeaveSharedDelivery}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] shrink-0"
                >
                  Sair
                </button>
              </div>
            </div>
          )}

          {/* Section 1: Progressive 3-step explanation */}
          <div className="relative z-10 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/10 p-3.5 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#3E482A]">
              Como funciona em 3 passos simples
            </p>
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#3E482A] text-[#FAF6EA] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#2D1C15]">
                    Uma pessoa abre a sala no próprio pedido
                  </p>
                  <p className="text-[11.5px] text-[#4F362B] leading-snug">
                    Serve para amigos, família, vizinhos do prédio ou colegas de empresa no mesmo endereço.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#3E482A] text-[#FAF6EA] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#2D1C15]">
                    Envia o link ou código no WhatsApp
                  </p>
                  <p className="text-[11.5px] text-[#4F362B] leading-snug">
                    Quem clicar no link já entra com o endereço preenchido e travado para ir na mesma viagem.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#3E482A] text-[#FAF6EA] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#2D1C15]">
                    Cada um monta a própria marmita e paga separado
                  </p>
                  <p className="text-[11.5px] text-[#4F362B] leading-snug">
                    Ninguém precisa juntar dinheiro nem cobrar Pix de amigo depois. Tudo chega quentinho junto.
                  </p>
                </div>
              </div>
            </div>

            {/* Live ADM rule highlight */}
            <div className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/10 px-3 py-2 space-y-0.5">
              <p className="text-[11.5px] font-extrabold text-[#3E482A]">
                {feeRuleHeadline}
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                Janela de até <strong>{config.defaultWindowMinutes} min</strong> para amigos entrarem · limite de{' '}
                <strong>{config.defaultMaxDishesPerBatch} marmitas</strong> por bag térmica.
              </p>
            </div>
          </div>

          {/* Section 2: Immediate Actions */}
          <div className="relative z-10 space-y-3">
            {/* Action A: Create Room */}
            {config.allowOnDemandRooms && (
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#3E482A]/25 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-[#EEF3EB] text-[#3E482A] flex items-center justify-center shrink-0">
                    <Share2 className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-[#2D1C15]">
                      Quero abrir uma entrega compartilhada
                    </p>
                    <p className="text-[11.5px] text-[#4F362B] leading-snug">
                      Você monta seu pedido normalmente e, ao confirmar, já recebe o botão pronto para convidar seus amigos no WhatsApp.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenRoomNow}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#3E482A] hover:bg-[#2F3720] text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 active:scale-[0.985] transition-all"
                >
                  <Link2 className="w-4 h-4 shrink-0" />
                  <span>
                    {activeItemsCount > 0
                      ? 'Ativar sala e ir para o endereço'
                      : 'Abrir sala e montar meu pedido'}
                  </span>
                </button>
              </div>
            )}

            {/* Action B: Join a friend's batch with code */}
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-3.5 space-y-2">
              <p className="text-xs font-extrabold text-[#2D1C15]">
                Recebeu um código de um amigo ou colega?
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                Digite o código do lote para travar o mesmo endereço e montar sua marmita.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleJoinByCode();
                  }}
                  placeholder="Ex.: LOTE-4F9A"
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#2D1C15]/18 bg-[#FAF6EA] font-mono text-xs font-bold text-[#2D1C15] uppercase focus:outline-none focus:border-[#3E482A]"
                />
                <button
                  type="button"
                  disabled={lookupBusy}
                  onClick={handleJoinByCode}
                  className="px-4 py-2.5 rounded-xl bg-[#2D1C15] hover:bg-[#3E271E] text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider disabled:opacity-60 shrink-0"
                >
                  {lookupBusy ? 'Buscando...' : 'Entrar'}
                </button>
              </div>
            </div>

            {/* Action C: Partner Companies (when configured by ADM) */}
            {config.allowPartnerCompanies && activePartners.length > 0 && (
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-3.5 space-y-2">
                <p className="text-xs font-extrabold text-[#2D1C15]">
                  Empresas e pontos parceiros cadastrados
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activePartners.map((partner) => (
                    <button
                      key={partner.id}
                      type="button"
                      onClick={() => handleSelectPartner(partner)}
                      className="text-left p-2.5 rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 hover:border-[#3E482A] flex items-start gap-2 transition-colors"
                    >
                      <Building2 className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#2D1C15]">
                          {partner.name}
                        </p>
                        <p className="text-[10.5px] text-[#6B4D3E]">
                          Corte {partner.cutoffHour} · {partner.neighborhood}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {lookupError && (
              <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {lookupError}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

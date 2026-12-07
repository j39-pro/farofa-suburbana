import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  Share2,
  Users,
  X,
} from 'lucide-react';
import {
  CompletedOrder,
  DeliveryZone,
  SharedDeliveryBatchRecord,
  SharedDeliveryConfig,
  SharedDeliveryPartnerCompany,
  StoreSettings,
} from '../types/order';
import { formatBRL, getTodayDateKey } from '../data/catalog';
import {
  buildDirectWhatsappUrl,
  buildPartnerDailyBatchCode,
  buildSharedDeliveryBatchUrl,
  buildSharedDeliveryWhatsappMessage,
  computePartnerCutoffMs,
  evaluateBatchJoinEligibility,
  formatTimeHHMM,
  getRemainingMinutesLabel,
  normalizeSharedBatchCode,
  resolveSharedDeliveryFee,
  sanitizeSharedDeliveryConfig,
} from '../utils/sharedDelivery';
import {
  getSharedDeliveryBatch,
  subscribeSharedDeliveryBatch,
} from '../services/firestoreService';

export interface SharedDeliveryFormPatch {
  serviceType?: 'entregar' | 'retirar';
  zoneId?: string;
  locationId?: string;
  neighborhood?: string;
  street?: string;
  number?: string;
  reference?: string;
  sharedDeliveryMode?: 'none' | 'create_room' | 'join_batch' | 'partner_company';
  sharedDeliveryBatchId?: string;
  sharedDeliveryPartnerCompanyId?: string;
  sharedDeliveryCompanyName?: string;
  sharedDeliverySector?: string;
}

interface SharedDeliveryCheckoutBoxProps {
  storeSettings: StoreSettings;
  deliveryZones: DeliveryZone[];
  mode: 'none' | 'create_room' | 'join_batch' | 'partner_company';
  batchId: string;
  partnerCompanyId: string;
  companyName: string;
  sector: string;
  activeBatch: SharedDeliveryBatchRecord | null;
  dishesCountInCart: number;
  baseZoneFee: number;
  onPatchForm: (patch: SharedDeliveryFormPatch) => void;
  onBatchLoaded?: (batch: SharedDeliveryBatchRecord | null) => void;
}

export const SharedDeliveryCheckoutBox: React.FC<
  SharedDeliveryCheckoutBoxProps
> = ({
  storeSettings,
  deliveryZones,
  mode,
  batchId,
  partnerCompanyId,
  companyName,
  sector,
  activeBatch,
  dishesCountInCart,
  baseZoneFee,
  onPatchForm,
  onBatchLoaded,
}) => {
  const config: SharedDeliveryConfig = useMemo(
    () => sanitizeSharedDeliveryConfig(storeSettings.sharedDeliveryConfig),
    [storeSettings.sharedDeliveryConfig]
  );

  const [expanded, setExpanded] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const activePartners = useMemo(
    () => config.partnerCompanies.filter((p) => p.active),
    [config.partnerCompanies]
  );

  const selectedPartner: SharedDeliveryPartnerCompany | null = useMemo(() => {
    if (!partnerCompanyId) return null;
    return activePartners.find((p) => p.id === partnerCompanyId) || null;
  }, [activePartners, partnerCompanyId]);

  if (!config.enabled) return null;

  const isLockedDestination =
    mode === 'join_batch' || mode === 'partner_company';

  const handleLeaveSharedDelivery = () => {
    setLookupError('');
    if (onBatchLoaded) onBatchLoaded(null);
    onPatchForm({
      sharedDeliveryMode: 'none',
      sharedDeliveryBatchId: '',
      sharedDeliveryPartnerCompanyId: '',
      sharedDeliveryCompanyName: '',
      sharedDeliverySector: '',
    });
  };

  const handleSelectPartner = (partner: SharedDeliveryPartnerCompany) => {
    setLookupError('');
    const cutoffMs = computePartnerCutoffMs(partner.cutoffHour);
    if (Date.now() > cutoffMs) {
      setLookupError(
        `O corte de hoje para ${partner.name} (${partner.cutoffHour}) já encerrou.`
      );
      return;
    }
    const dailyCode = buildPartnerDailyBatchCode(partner.id, getTodayDateKey());
    const matchedZone = deliveryZones.find(
      (z) => z.id === partner.zoneId || z.neighborhood === partner.neighborhood
    );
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
    setExpanded(false);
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
      if (onBatchLoaded) onBatchLoaded(batch);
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
      setExpanded(false);
    } catch {
      setLookupError('Erro ao consultar lote. Tente novamente.');
    } finally {
      setLookupBusy(false);
    }
  };

  // --- ACTIVE LOCKED STATE (Joined a colleague's batch or Partner Company) ---
  if (isLockedDestination) {
    const effMode =
      activeBatch?.feeMode ||
      selectedPartner?.feeMode ||
      config.defaultFeeMode;
    const effCollabFee =
      activeBatch?.collaborativeFee ??
      (typeof selectedPartner?.collaborativeFee === 'number'
        ? selectedPartner.collaborativeFee
        : undefined) ??
      config.defaultCollaborativeFee;
    const effFreeGoal =
      activeBatch?.freeGoalMinParticipants ??
      config.defaultFreeGoalMinParticipants;
    const effMaxDishes =
      activeBatch?.maxDishes ??
      selectedPartner?.maxDishesPerBatch ??
      config.defaultMaxDishesPerBatch;
    const effZoneFee = activeBatch?.baseZoneFee ?? baseZoneFee;
    const role: 'organizador' | 'participante' =
      mode === 'join_batch' || (activeBatch && activeBatch.participantsCount >= 1)
        ? 'participante'
        : 'organizador';
    const feePreview = resolveSharedDeliveryFee({
      feeMode: effMode,
      baseZoneFee: effZoneFee,
      collaborativeFee: effCollabFee,
      freeGoalMinParticipants: effFreeGoal,
      role,
      currentParticipantsCount: activeBatch?.participantsCount || 0,
      companyLabel:
        companyName ||
        activeBatch?.companyLabel ||
        selectedPartner?.name ||
        'Entrega Compartilhada',
    });
    const cutoffMs =
      activeBatch?.closesAtMs ||
      (selectedPartner ? computePartnerCutoffMs(selectedPartner.cutoffHour) : 0);

    return (
      <div className="rounded-2xl border border-[#3E482A]/30 bg-[#EEF3EB] p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                <Users className="w-3.5 h-3.5" />
                Entrega Compartilhada Ativa
              </span>
              {batchId && (
                <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#2D1C15] text-[#FAF6EA]">
                  {batchId}
                </span>
              )}
            </div>
            <p className="text-sm font-extrabold text-[#2D1C15]">
              {companyName || activeBatch?.companyLabel || selectedPartner?.name}
            </p>
            <p className="text-[11px] text-[#4F362B] inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-[#3E482A] shrink-0" />
              <span>
                Endereço travado para entrega única ·{' '}
                {activeBatch?.street || selectedPartner?.street}
                {(activeBatch?.number || selectedPartner?.number)
                  ? `, ${activeBatch?.number || selectedPartner?.number}`
                  : ''}{' '}
                ({activeBatch?.neighborhood || selectedPartner?.neighborhood})
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleLeaveSharedDelivery}
            className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] shrink-0"
          >
            Sair
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#2D1C15] bg-[#FFFFFF]/80 rounded-xl px-3 py-2">
          <span className="text-[#3E482A] font-extrabold">
            {feePreview.fee === 0
              ? 'Taxa: GRÁTIS'
              : `Sua taxa: ${formatBRL(feePreview.fee)}`}
          </span>
          {activeBatch && (
            <>
              <span>·</span>
              <span>
                {activeBatch.participantsCount} pessoa
                {activeBatch.participantsCount === 1 ? '' : 's'} no lote
              </span>
              <span>·</span>
              <span>
                Bag: {activeBatch.dishesCount}/{effMaxDishes}
              </span>
            </>
          )}
          {cutoffMs > 0 && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#6B4D3E]">
                <Clock className="w-3 h-3" />
                {getRemainingMinutesLabel(cutoffMs)}
              </span>
            </>
          )}
        </div>

        {/* Sector / Apartment / Reference input */}
        <div className="space-y-1">
          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
            Seu Apto, Casa, Setor ou Referência (para identificação na entrega)
          </label>
          <input
            type="text"
            value={sector}
            onChange={(e) =>
              onPatchForm({ sharedDeliverySector: e.target.value.slice(0, 80) })
            }
            placeholder="Ex.: Apto 204, Casa 2, Recepção, RH, Sala 4..."
            className="w-full px-3 py-2.5 rounded-xl border border-[#3E482A]/30 bg-[#FFFFFF] text-xs sm:text-sm font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
          />
        </div>
      </div>
    );
  }

  // --- ACTIVE CREATE ROOM STATE (Modo A Organizer) ---
  if (mode === 'create_room') {
    const feePreview = resolveSharedDeliveryFee({
      feeMode: config.defaultFeeMode,
      baseZoneFee,
      collaborativeFee: config.defaultCollaborativeFee,
      freeGoalMinParticipants: config.defaultFreeGoalMinParticipants,
      role: 'organizador',
      currentParticipantsCount: 0,
      companyLabel: companyName || 'Seu Local',
    });
    return (
      <div className="rounded-2xl border border-[#3E482A]/30 bg-[#EEF3EB] p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Abrindo Sala de Entrega Compartilhada
            </p>
            <p className="text-xs text-[#2D1C15] mt-0.5 leading-snug">
              Preencha o endereço de entrega logo abaixo. Ao confirmar, você
              recebe o link para enviar no WhatsApp para amigos, vizinhos ou
              colegas (aberto por{' '}
              <strong>{config.defaultWindowMinutes} min</strong> · máx.{' '}
              {config.defaultMaxDishesPerBatch} marmitas).
            </p>
          </div>
          <button
            type="button"
            onClick={handleLeaveSharedDelivery}
            className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#6B4D3E] hover:text-[#2D1C15]"
            aria-label="Cancelar sala compartilhada"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#4F362B] mb-1">
              Nome do Local, Grupo ou Empresa
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) =>
                onPatchForm({
                  sharedDeliveryCompanyName: e.target.value.slice(0, 100),
                })
              }
              placeholder="Ex.: Casa do João, Condomínio Sol, Clínica..."
              className="w-full px-3 py-2 rounded-xl border border-[#3E482A]/25 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#4F362B] mb-1">
              Seu Apto, Casa ou Setor
            </label>
            <input
              type="text"
              value={sector}
              onChange={(e) =>
                onPatchForm({
                  sharedDeliverySector: e.target.value.slice(0, 80),
                })
              }
              placeholder="Ex.: Apto 204, Portaria, Sala 4..."
              className="w-full px-3 py-2 rounded-xl border border-[#3E482A]/25 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
            />
          </div>
        </div>

        <p className="text-[11px] font-semibold text-[#3E482A]">
          {feePreview.explanation}
        </p>
      </div>
    );
  }

  // --- COLLAPSED / INVITE ENTRY CARD ---
  return (
    <div className="rounded-2xl border border-[#2D1C15]/12 bg-[#FAF6EA]/80 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex-1 text-left flex items-center gap-2.5"
        >
          <span className="w-8 h-8 rounded-xl bg-[#3E482A]/12 text-[#3E482A] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-[#2D1C15]">
              Pedindo com amigos ou no trabalho? Compartilhe a entrega
            </p>
            <p className="text-[11px] text-[#6B4D3E]">
              Cada pessoa monta e paga a própria marmita em uma única viagem
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-extrabold text-[#2D1C15] hover:border-[#3E482A] shrink-0"
        >
          {expanded ? 'Fechar' : 'Escolher'}
        </button>
      </div>

      {expanded && (
        <div className="pt-2 border-t border-[#2D1C15]/10 space-y-3">
          {/* Option 1: Join via Code */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Entrar no lote de um amigo ou colega (código)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Ex.: LOTE-4F9A"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] font-mono text-xs font-bold text-[#2D1C15] uppercase"
              />
              <button
                type="button"
                disabled={lookupBusy}
                onClick={handleJoinByCode}
                className="px-3.5 py-2 rounded-xl bg-[#3E482A] text-[#FAF6EA] text-xs font-bold hover:bg-[#2F3720] disabled:opacity-60 shrink-0"
              >
                {lookupBusy ? 'Buscando...' : 'Entrar'}
              </button>
            </div>
          </div>

          {/* Option 2: Partner Companies */}
          {config.allowPartnerCompanies && activePartners.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Empresas parceiras cadastradas
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {activePartners.map((partner) => (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => handleSelectPartner(partner)}
                    className="text-left p-2.5 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] flex items-start gap-2 transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#2D1C15]">
                        {partner.name}
                      </p>
                      <p className="text-[10px] text-[#6B4D3E]">
                        Corte {partner.cutoffHour} · {partner.neighborhood}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Option 3: Open On-Demand Room */}
          {config.allowOnDemandRooms && (
            <button
              type="button"
              onClick={() => {
                setLookupError('');
                onPatchForm({
                  serviceType: 'entregar',
                  sharedDeliveryMode: 'create_room',
                });
                setExpanded(false);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-[#2D1C15] text-[#FAF6EA] text-xs font-bold hover:bg-[#3E271E] inline-flex items-center justify-center gap-2"
            >
              <Link2 className="w-4 h-4" />
              <span>Abrir nova sala para amigos ou colegas</span>
            </button>
          )}

          {lookupError && (
            <p className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {lookupError}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface SharedDeliveryPostOrderCardProps {
  order: CompletedOrder;
  storeSettings: StoreSettings;
}

export const SharedDeliveryPostOrderCard: React.FC<
  SharedDeliveryPostOrderCardProps
> = ({ order, storeSettings }) => {
  const [liveBatch, setLiveBatch] = useState<SharedDeliveryBatchRecord | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const batchId = order.sharedDeliveryBatchId || '';

  useEffect(() => {
    if (!batchId) return;
    const unsub = subscribeSharedDeliveryBatch(batchId, setLiveBatch);
    return () => unsub();
  }, [batchId]);

  if (!batchId) return null;

  const shareUrl = buildSharedDeliveryBatchUrl(batchId, storeSettings.publicAppUrl);
  const companyLabel =
    order.sharedDeliveryCompanyName ||
    liveBatch?.companyLabel ||
    order.address.street ||
    'Nosso Endereço';

  const cutoffText = liveBatch?.closesAtMs
    ? `até ${formatTimeHHMM(liveBatch.closesAtMs)} — ${getRemainingMinutesLabel(liveBatch.closesAtMs)}`
    : 'por tempo limitado';

  const feeSummary =
    liveBatch?.feeMode === 'organizador_paga_colegas_gratis'
      ? 'quem entrar pelo link tem entrega GRÁTIS'
      : liveBatch?.feeMode === 'gratis_por_meta'
        ? `entrega GRÁTIS a partir de ${liveBatch.freeGoalMinParticipants} pessoas`
        : liveBatch
          ? `taxa colaborativa ${liveBatch.collaborativeFee === 0 ? 'GRÁTIS' : formatBRL(liveBatch.collaborativeFee)} por pessoa`
          : 'taxa colaborativa reduzida';

  const inviteMsg = buildSharedDeliveryWhatsappMessage({
    storeName: storeSettings.storeName,
    companyLabel,
    batchCode: batchId,
    shareUrl,
    cutoffText,
    feeSummary,
  });
  const waLink = buildDirectWhatsappUrl(inviteMsg);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // ignore clipboard fallback
    }
  };

  return (
    <div className="relative z-10 rounded-2xl border border-[#3E482A]/35 bg-[#EEF3EB] p-4 space-y-3 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[#3E482A] font-brand-sans font-black text-xs uppercase tracking-wider">
          <Users className="w-4 h-4" />
          <span>Convide Amigos ou Colegas para esta Entrega</span>
        </div>
        <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#2D1C15] text-[#FAF6EA]">
          {batchId}
        </span>
      </div>

      <p className="font-brand-sans text-xs text-[#2D1C15] leading-relaxed">
        Mande no WhatsApp para seus amigos, vizinhos ou grupo do trabalho! Quem
        pedir pelo link entra em <strong>{companyLabel}</strong> com o endereço
        já preenchido e paga a própria marmita direto no app.
      </p>

      {liveBatch && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-[#2D1C15] bg-[#FFFFFF]/80 rounded-xl px-3 py-2">
          <span>
            {liveBatch.participantsCount} participante
            {liveBatch.participantsCount === 1 ? '' : 's'}
          </span>
          <span>·</span>
          <span>
            Bag: {liveBatch.dishesCount}/{liveBatch.maxDishes} marmitas
          </span>
          <span>·</span>
          <span className="text-[#3E482A]">
            {getRemainingMinutesLabel(liveBatch.closesAtMs)}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <a
          href={waLink.href}
          target={waLink.isMobile ? undefined : '_blank'}
          rel={waLink.isMobile ? undefined : 'noopener noreferrer'}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#3E482A] hover:bg-[#2F3720] text-[#FAF6EA] font-brand-sans text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span>Convidar no WhatsApp</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleCopyLink}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#3E482A]/25 text-[#2D1C15] font-brand-sans text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
        >
          {copiedLink ? (
            <>
              <Check className="w-4 h-4 text-[#3E482A]" />
              <span>Link Copiado!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-[#3E482A]" />
              <span>Copiar Link do Lote</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

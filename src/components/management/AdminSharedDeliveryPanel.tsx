import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Building2,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Share2,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import {
  DeliveryLocation,
  DeliveryZone,
  SharedDeliveryBatchRecord,
  SharedDeliveryConfig,
  SharedDeliveryFeeMode,
  SharedDeliveryPartnerCompany,
  StoreSettings,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  buildDirectWhatsappUrl,
  buildPartnerCompanyFixedUrl,
  buildSharedDeliveryBatchUrl,
  buildSharedDeliveryWhatsappMessage,
  DEFAULT_SHARED_DELIVERY_CONFIG,
  getRemainingMinutesLabel,
  resolveSharedDeliveryFee,
  sanitizePartnerCompany,
  sanitizeSharedDeliveryConfig,
  SHARED_DELIVERY_FEE_MODE_LABELS,
} from '../../utils/sharedDelivery';
import {
  saveSharedDeliveryConfig,
  subscribeTodaySharedDeliveryBatchesForStaff,
  updateSharedDeliveryBatchStatus,
} from '../../services/firestoreService';

interface AdminSharedDeliveryPanelProps {
  storeSettings: StoreSettings;
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  currentUserUid?: string;
  onFeedback?: (msg: { type: 'ok' | 'err'; text: string } | null) => void;
}

type SharedSubLayer = 'regras' | 'parceiras' | 'lotes';

function slugPartnerId(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return base || `empresa-${Date.now().toString(36)}`;
}

export const AdminSharedDeliveryPanel: React.FC<AdminSharedDeliveryPanelProps> = ({
  storeSettings,
  deliveryZones,
  deliveryLocations,
  currentUserUid = 'admin',
  onFeedback,
}) => {
  const persistedConfig = useMemo(
    () =>
      sanitizeSharedDeliveryConfig(
        storeSettings.sharedDeliveryConfig || DEFAULT_SHARED_DELIVERY_CONFIG
      ),
    [storeSettings.sharedDeliveryConfig]
  );

  const [layer, setLayer] = useState<SharedSubLayer>('regras');
  const [draft, setDraft] = useState<SharedDeliveryConfig>(persistedConfig);
  const [collabFeeInput, setCollabFeeInput] = useState<string>(
    persistedConfig.defaultCollaborativeFee.toFixed(2).replace('.', ',')
  );
  const [savingConfig, setSavingConfig] = useState(false);

  // --- Partner company editor state ---
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pZoneId, setPZoneId] = useState(deliveryZones[0]?.id || '');
  const [pStreet, setPStreet] = useState('');
  const [pNumber, setPNumber] = useState('');
  const [pReference, setPReference] = useState('');
  const [pCutoffHour, setPCutoffHour] = useState('11:30');
  const [pDeliverySlot, setPDeliverySlot] = useState('12:00 – 12:40');
  const [pMaxDishes, setPMaxDishes] = useState('10');
  const [pFeeMode, setPFeeMode] = useState<'padrao' | SharedDeliveryFeeMode>('padrao');
  const [pCustomFee, setPCustomFee] = useState('');
  const [pActive, setPActive] = useState(true);
  const [savingPartner, setSavingPartner] = useState(false);

  // --- Today's live batches ---
  const [todayBatches, setTodayBatches] = useState<SharedDeliveryBatchRecord[]>([]);
  const [busyBatchId, setBusyBatchId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingQrId, setDownloadingQrId] = useState<string | null>(null);
  const [confirmDeletePartnerId, setConfirmDeletePartnerId] = useState<string | null>(
    null
  );

  useEffect(() => {
    setDraft(persistedConfig);
    setCollabFeeInput(
      persistedConfig.defaultCollaborativeFee.toFixed(2).replace('.', ',')
    );
  }, [persistedConfig]);

  useEffect(() => {
    const unsub = subscribeTodaySharedDeliveryBatchesForStaff(
      getTodayDateKey(),
      setTodayBatches
    );
    return () => unsub();
  }, []);

  const officialAppUrl = storeSettings.publicAppUrl;

  const existingCompanyLocations = useMemo(
    () =>
      deliveryLocations.filter(
        (loc) => loc.active && loc.locationType === 'empresa'
      ),
    [deliveryLocations]
  );

  const sampleZoneFee = useMemo(() => {
    const activeWithFee = deliveryZones.find((z) => z.active && z.fee > 0);
    return activeWithFee?.fee ?? Math.max(5, storeSettings.defaultDeliveryFee || 6);
  }, [deliveryZones, storeSettings.defaultDeliveryFee]);

  const parsedCollabFee = useMemo(() => {
    const n = Number(collabFeeInput.replace(',', '.'));
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  }, [collabFeeInput]);

  const previewOrganizer = useMemo(
    () =>
      resolveSharedDeliveryFee({
        feeMode: draft.defaultFeeMode,
        baseZoneFee: sampleZoneFee,
        collaborativeFee: parsedCollabFee,
        freeGoalMinParticipants: draft.defaultFreeGoalMinParticipants,
        role: 'organizador',
        currentParticipantsCount: 0,
        companyLabel: 'Empresa Exemplo',
      }),
    [
      draft.defaultFeeMode,
      draft.defaultFreeGoalMinParticipants,
      parsedCollabFee,
      sampleZoneFee,
    ]
  );

  const previewColleague = useMemo(
    () =>
      resolveSharedDeliveryFee({
        feeMode: draft.defaultFeeMode,
        baseZoneFee: sampleZoneFee,
        collaborativeFee: parsedCollabFee,
        freeGoalMinParticipants: draft.defaultFreeGoalMinParticipants,
        role: 'participante',
        currentParticipantsCount: 1,
        companyLabel: 'Empresa Exemplo',
      }),
    [
      draft.defaultFeeMode,
      draft.defaultFreeGoalMinParticipants,
      parsedCollabFee,
      sampleZoneFee,
    ]
  );

  const notify = (type: 'ok' | 'err', text: string) => {
    if (onFeedback) onFeedback({ type, text });
  };

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notify('ok', `${label} copiado.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      notify('err', 'Não foi possível copiar automaticamente.');
    }
  };

  const handleSaveGlobalRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const nextConfig: SharedDeliveryConfig = sanitizeSharedDeliveryConfig({
        ...draft,
        defaultCollaborativeFee: parsedCollabFee,
      });
      await saveSharedDeliveryConfig(storeSettings, nextConfig, currentUserUid);
      notify('ok', 'Regras e taxas da Entrega Compartilhada salvas com sucesso.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao salvar regras.';
      notify('err', msg);
    } finally {
      setSavingConfig(false);
    }
  };

  const resetPartnerForm = () => {
    setEditingPartnerId(null);
    setPName('');
    setPZoneId(deliveryZones[0]?.id || '');
    setPStreet('');
    setPNumber('');
    setPReference('');
    setPCutoffHour('11:30');
    setPDeliverySlot('12:00 – 12:40');
    setPMaxDishes(String(draft.defaultMaxDishesPerBatch));
    setPFeeMode('padrao');
    setPCustomFee('');
    setPActive(true);
  };

  const startEditPartner = (partner: SharedDeliveryPartnerCompany) => {
    setEditingPartnerId(partner.id);
    setPName(partner.name);
    setPZoneId(partner.zoneId || deliveryZones[0]?.id || '');
    setPStreet(partner.street);
    setPNumber(partner.number || '');
    setPReference(partner.reference || '');
    setPCutoffHour(partner.cutoffHour || '11:30');
    setPDeliverySlot(partner.deliverySlotLabel || '12:00 – 12:40');
    setPMaxDishes(
      String(partner.maxDishesPerBatch || draft.defaultMaxDishesPerBatch)
    );
    setPFeeMode(partner.feeMode || 'padrao');
    setPCustomFee(
      typeof partner.collaborativeFee === 'number'
        ? partner.collaborativeFee.toFixed(2).replace('.', ',')
        : ''
    );
    setPActive(partner.active);
    setShowPartnerForm(true);
  };

  const prefillFromCompanyLocation = (loc: DeliveryLocation) => {
    setEditingPartnerId(null);
    setPName(loc.name);
    setPZoneId(loc.zoneId || deliveryZones[0]?.id || '');
    setPStreet(loc.name);
    setPNumber(loc.defaultNumber || '');
    setPReference(loc.reference || loc.courierGuidance || 'Portaria principal');
    setPCutoffHour('11:30');
    setPDeliverySlot('12:00 – 12:40');
    setPMaxDishes(String(draft.defaultMaxDishesPerBatch));
    setPFeeMode('padrao');
    setPCustomFee('');
    setPActive(true);
    setShowPartnerForm(true);
  };

  const handleSavePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = pName.trim();
    const cleanStreet = pStreet.trim();
    if (!cleanName || !cleanStreet) {
      notify('err', 'Informe o nome da empresa e o endereço de entrega.');
      return;
    }
    const zone = deliveryZones.find((z) => z.id === pZoneId);
    const parsedOverrideFee =
      pCustomFee.trim() !== '' && Number.isFinite(Number(pCustomFee.replace(',', '.')))
        ? Math.max(0, Math.min(100, Number(pCustomFee.replace(',', '.'))))
        : null;

    const partnerId = editingPartnerId || slugPartnerId(cleanName);
    const nextPartner = sanitizePartnerCompany(
      {
        id: partnerId,
        name: cleanName,
        zoneId: zone?.id || pZoneId,
        neighborhood: zone?.neighborhood || 'Bairro',
        street: cleanStreet,
        number: pNumber.trim(),
        reference: pReference.trim(),
        cutoffHour: pCutoffHour.trim() || '11:30',
        deliverySlotLabel: pDeliverySlot.trim() || '12:00 – 12:40',
        maxDishesPerBatch: Number(pMaxDishes) || draft.defaultMaxDishesPerBatch,
        feeMode: pFeeMode === 'padrao' ? undefined : pFeeMode,
        collaborativeFee: parsedOverrideFee,
        active: pActive,
      },
      draft.partnerCompanies.length
    );

    if (!nextPartner) {
      notify('err', 'Dados da empresa parceira inválidos.');
      return;
    }

    const exists = draft.partnerCompanies.some((c) => c.id === nextPartner.id);
    const nextList = exists
      ? draft.partnerCompanies.map((c) => (c.id === nextPartner.id ? nextPartner : c))
      : [nextPartner, ...draft.partnerCompanies].slice(0, 40);

    setSavingPartner(true);
    try {
      const nextConfig: SharedDeliveryConfig = sanitizeSharedDeliveryConfig({
        ...draft,
        defaultCollaborativeFee: parsedCollabFee,
        partnerCompanies: nextList,
      });
      await saveSharedDeliveryConfig(storeSettings, nextConfig, currentUserUid);
      setShowPartnerForm(false);
      resetPartnerForm();
      notify('ok', `Empresa parceira "${nextPartner.name}" salva.`);
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'Erro ao salvar empresa parceira.'
      );
    } finally {
      setSavingPartner(false);
    }
  };

  const handleTogglePartnerActive = async (partner: SharedDeliveryPartnerCompany) => {
    const nextList = draft.partnerCompanies.map((c) =>
      c.id === partner.id ? { ...c, active: !c.active } : c
    );
    try {
      await saveSharedDeliveryConfig(
        storeSettings,
        sanitizeSharedDeliveryConfig({
          ...draft,
          defaultCollaborativeFee: parsedCollabFee,
          partnerCompanies: nextList,
        }),
        currentUserUid
      );
      notify(
        'ok',
        `${partner.name} ${!partner.active ? 'ativada' : 'pausada'}.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao atualizar empresa.');
    }
  };

  const handleDeletePartner = async (partnerId: string) => {
    const nextList = draft.partnerCompanies.filter((c) => c.id !== partnerId);
    try {
      await saveSharedDeliveryConfig(
        storeSettings,
        sanitizeSharedDeliveryConfig({
          ...draft,
          defaultCollaborativeFee: parsedCollabFee,
          partnerCompanies: nextList,
        }),
        currentUserUid
      );
      setConfirmDeletePartnerId(null);
      notify('ok', 'Empresa parceira removida.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao remover empresa.');
    }
  };

  const handleDownloadPartnerQrPoster = async (
    partner: SharedDeliveryPartnerCompany
  ) => {
    setDownloadingQrId(partner.id);
    try {
      const url = buildPartnerCompanyFixedUrl(partner.id, officialAppUrl);
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 560,
        margin: 2,
        color: { dark: '#2D1C15', light: '#FFFFFF' },
      });

      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas indisponível.');

      // Warm Scandinavian paper background
      ctx.fillStyle = '#FAF6EA';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle architectural frame
      ctx.strokeStyle = 'rgba(45, 28, 21, 0.14)';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, 984, 1254);

      // Top olive accent bar
      ctx.fillStyle = '#3E482A';
      ctx.fillRect(48, 48, 984, 16);

      // Brand header
      ctx.fillStyle = '#3E482A';
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FAROFA SUBURBANA · ENTREGA COMPARTILHADA', 540, 126);

      // Company Title
      ctx.fillStyle = '#2D1C15';
      ctx.font = '800 54px Georgia, serif';
      ctx.fillText(partner.name.slice(0, 28), 540, 206);

      // Subtitle / Cutoff
      ctx.fillStyle = '#6B4D3E';
      ctx.font = '600 28px Inter, system-ui, sans-serif';
      ctx.fillText(
        `Pedidos até ${partner.cutoffHour} · Entrega ${partner.deliverySlotLabel}`,
        540,
        258
      );

      // White card behind QR
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(220, 310, 640, 640);
      ctx.strokeStyle = 'rgba(45, 28, 21, 0.12)';
      ctx.lineWidth = 3;
      ctx.strokeRect(220, 310, 640, 640);

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 260, 350, 560, 560);
          resolve();
        };
        img.onerror = () => reject(new Error('Falha ao desenhar QR Code.'));
        img.src = qrDataUrl;
      });

      // Instructions block
      ctx.fillStyle = '#2D1C15';
      ctx.font = '700 32px Inter, system-ui, sans-serif';
      ctx.fillText('Aponte a câmera e monte sua marmita', 540, 1026);

      const effectiveMode = partner.feeMode || draft.defaultFeeMode;
      const effectiveFee =
        typeof partner.collaborativeFee === 'number'
          ? partner.collaborativeFee
          : parsedCollabFee;
      const feeLine =
        effectiveMode === 'taxa_colaborativa_fixa'
          ? `Taxa colaborativa: ${effectiveFee === 0 ? 'GRÁTIS' : formatBRL(effectiveFee)} por pessoa`
          : effectiveMode === 'organizador_paga_colegas_gratis'
            ? '1º pedido abre o lote · Colegas entram com entrega grátis'
            : `Entrega grátis para o grupo a partir de ${draft.defaultFreeGoalMinParticipants} colegas`;

      ctx.fillStyle = '#3E482A';
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      ctx.fillText(feeLine, 540, 1082);

      ctx.fillStyle = '#6B4D3E';
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      ctx.fillText(
        '1. Escaneie o QR · 2. Informe Nome e Setor · 3. Pague sua parte no app',
        540,
        1148
      );

      ctx.fillStyle = '#2D1C15';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText(
        `Entrega consolidada: ${partner.street}${partner.number ? `, ${partner.number}` : ''} · ${partner.neighborhood}`,
        540,
        1212
      );

      ctx.fillStyle = '#8A6F5E';
      ctx.font = '500 20px Inter, system-ui, sans-serif';
      ctx.fillText(
        `${storeSettings.whatsapp} · ${storeSettings.instagram}`,
        540,
        1264
      );

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `cartaz-entrega-compartilhada-${partner.id}.png`;
      a.click();
      notify('ok', `Cartaz QR de "${partner.name}" baixado.`);
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'Erro ao gerar cartaz QR.'
      );
    } finally {
      setDownloadingQrId(null);
    }
  };

  const handleBatchStatusChange = async (
    batch: SharedDeliveryBatchRecord,
    nextStatus: 'aberto' | 'fechado'
  ) => {
    setBusyBatchId(batch.id);
    try {
      await updateSharedDeliveryBatchStatus(batch.id, nextStatus);
      notify(
        'ok',
        `Lote ${batch.id} ${nextStatus === 'fechado' ? 'fechado' : 'reaberto'}.`
      );
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'Erro ao atualizar lote.'
      );
    } finally {
      setBusyBatchId(null);
    }
  };

  const activeBatchesCount = todayBatches.filter((b) => b.status === 'aberto').length;

  return (
    <div className="space-y-4">
      {/* Header & Progressive Sub-Navigation */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#3E482A]/10 text-[#3E482A]">
                <Users className="w-4 h-4" />
              </span>
              <h3 className="text-base font-extrabold text-[#2D1C15] tracking-tight">
                Entrega Compartilhada · Empresas &amp; Colegas
              </h3>
            </div>
            <p className="text-xs text-[#6B4D3E] max-w-2xl leading-relaxed">
              Permita que colegas da mesma empresa façam pedidos individuais e paguem
              separados, consolidando tudo em uma única viagem do entregador. Taxas e
              regras podem ser editadas aqui a qualquer momento.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                draft.enabled
                  ? 'bg-[#3E482A]/10 text-[#3E482A] border-[#3E482A]/25'
                  : 'bg-[#FAF6EA] text-[#6B4D3E] border-[#2D1C15]/15'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  draft.enabled ? 'bg-[#3E482A]' : 'bg-[#6B4D3E]/50'
                }`}
              />
              {draft.enabled ? 'Sistema Ativo' : 'Sistema Pausado'}
            </span>
          </div>
        </div>

        {/* 3-Step Progressive Hierarchy Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            {
              id: 'regras' as const,
              num: '01',
              title: 'Regras & Taxas',
              desc: 'Modelo de cobrança e limites',
            },
            {
              id: 'parceiras' as const,
              num: '02',
              title: `Empresas Parceiras (${draft.partnerCompanies.length})`,
              desc: 'Link fixo, WhatsApp e Cartaz QR',
            },
            {
              id: 'lotes' as const,
              num: '03',
              title: `Lotes de Hoje (${activeBatchesCount} aberto${activeBatchesCount === 1 ? '' : 's'})`,
              desc: 'Salas ativas e fechamento rápido',
            },
          ].map((item) => {
            const active = layer === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayer(item.id)}
                className={`text-left rounded-xl p-3 border transition-all ${
                  active
                    ? 'bg-[#FAF6EA] border-[#2D1C15] shadow-xs'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:border-[#2D1C15]/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A]">
                    {item.num}
                  </span>
                  {active && (
                    <span className="w-2 h-2 rounded-full bg-[#3E482A]" />
                  )}
                </div>
                <p className="text-xs font-extrabold text-[#2D1C15] mt-1">
                  {item.title}
                </p>
                <p className="text-[11px] text-[#6B4D3E] mt-0.5">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* LAYER 01: REGRAS & TAXAS */}
      {layer === 'regras' && (
        <form
          onSubmit={handleSaveGlobalRules}
          className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 sm:p-5 space-y-5"
        >
          {/* Activation Switches */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#2D1C15]/12 bg-[#FAF6EA]/60 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 accent-[#3E482A]"
              />
              <div>
                <p className="text-xs font-bold text-[#2D1C15]">
                  Ativar Entrega Compartilhada
                </p>
                <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                  Exibe a opção no checkout e libera links de convite.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#2D1C15]/12 bg-[#FFFFFF] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.allowOnDemandRooms}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    allowOnDemandRooms: e.target.checked,
                  }))
                }
                className="mt-0.5 h-4 w-4 accent-[#3E482A]"
              />
              <div>
                <p className="text-xs font-bold text-[#2D1C15]">
                  Modo A · Salas Sob Demanda
                </p>
                <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                  Qualquer cliente abre uma sala e manda o link no grupo do trabalho.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#2D1C15]/12 bg-[#FFFFFF] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.allowPartnerCompanies}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    allowPartnerCompanies: e.target.checked,
                  }))
                }
                className="mt-0.5 h-4 w-4 accent-[#3E482A]"
              />
              <div>
                <p className="text-xs font-bold text-[#2D1C15]">
                  Modo B · Empresas Parceiras
                </p>
                <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                  Empresas recorrentes com endereço travado, corte diário e QR na copa.
                </p>
              </div>
            </label>
          </div>

          {/* Fee Mode Selection */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                Modelo Padrão de Taxa de Entrega
              </h4>
              <span className="text-[11px] text-[#6B4D3E]">
                Editável a qualquer momento · Vale para novos lotes
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(
                [
                  'taxa_colaborativa_fixa',
                  'organizador_paga_colegas_gratis',
                  'gratis_por_meta',
                ] as SharedDeliveryFeeMode[]
              ).map((mode) => {
                const info = SHARED_DELIVERY_FEE_MODE_LABELS[mode];
                const selected = draft.defaultFeeMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, defaultFeeMode: mode }))
                    }
                    className={`text-left p-3.5 rounded-xl border transition-all ${
                      selected
                        ? 'bg-[#FAF6EA] border-[#3E482A] ring-1 ring-[#3E482A]/30'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:border-[#2D1C15]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#2D1C15]">
                        {info.label}
                      </span>
                      {selected && (
                        <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] mt-1 leading-relaxed">
                      {info.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Fee & Operational Guardrails */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Taxa Colaborativa (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={collabFeeInput}
                onChange={(e) => setCollabFeeInput(e.target.value)}
                placeholder="2,00"
                className="w-full px-3 py-2.5 rounded-xl border border-[#2D1C15]/18 bg-[#FAF6EA]/40 text-sm font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
              />
              <p className="text-[10px] text-[#6B4D3E]">
                Valor por pessoa no modelo colaborativo (pode ser 0,00).
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Meta p/ Entrega Grátis
              </label>
              <input
                type="number"
                min={2}
                max={30}
                value={draft.defaultFreeGoalMinParticipants}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultFreeGoalMinParticipants: Math.max(
                      2,
                      Math.min(30, Number(e.target.value) || 2)
                    ),
                  }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#2D1C15]/18 bg-[#FAF6EA]/40 text-sm font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
              />
              <p className="text-[10px] text-[#6B4D3E]">
                Participantes no lote para zerar a taxa (Modo Grátis por Meta).
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Janela Sob Demanda (min)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={draft.defaultWindowMinutes}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultWindowMinutes: Math.max(
                      5,
                      Math.min(120, Number(e.target.value) || 20)
                    ),
                  }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#2D1C15]/18 bg-[#FAF6EA]/40 text-sm font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
              />
              <p className="text-[10px] text-[#6B4D3E]">
                Tempo que a sala fica aberta para colegas após o 1º pedido.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Limite da Bag (marmitas)
              </label>
              <input
                type="number"
                min={2}
                max={25}
                value={draft.defaultMaxDishesPerBatch}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultMaxDishesPerBatch: Math.max(
                      2,
                      Math.min(25, Number(e.target.value) || 10)
                    ),
                  }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#2D1C15]/18 bg-[#FAF6EA]/40 text-sm font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
              />
              <p className="text-[10px] text-[#6B4D3E]">
                Trava de segurança para 1 entregador levar o lote inteiro.
              </p>
            </div>
          </div>

          {/* Live Fee Simulation */}
          <div className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                Simulação ao vivo · Bairro exemplo ({formatBRL(sampleZoneFee)})
              </p>
              <p className="text-xs text-[#2D1C15]">
                <strong>1º pedido (Organizador):</strong>{' '}
                {previewOrganizer.fee === 0
                  ? 'Grátis'
                  : formatBRL(previewOrganizer.fee)}{' '}
                · <strong>Colega entrando:</strong>{' '}
                {previewColleague.fee === 0
                  ? 'Grátis'
                  : formatBRL(previewColleague.fee)}
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                {previewColleague.explanation}
              </p>
            </div>
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3E482A] text-[#FAF6EA] text-xs font-extrabold hover:bg-[#2F3720] disabled:opacity-60 transition-colors shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{savingConfig ? 'Salvando...' : 'Salvar Regras e Taxas'}</span>
            </button>
          </div>
        </form>
      )}

      {/* LAYER 02: EMPRESAS PARCEIRAS */}
      {layer === 'parceiras' && (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold text-[#2D1C15]">
                  Empresas Parceiras com Link Fixo &amp; Cartaz QR
                </h4>
                <p className="text-xs text-[#6B4D3E] mt-0.5">
                  Cadastre uma vez. Os funcionários escaneiam o QR da copa ou clicam
                  no link fixo e o endereço já vem travado no app.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetPartnerForm();
                  setShowPartnerForm((v) => !v);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2D1C15] text-[#FAF6EA] text-xs font-bold hover:bg-[#3E271E] shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{showPartnerForm ? 'Fechar Formulário' : 'Nova Empresa Parceira'}</span>
              </button>
            </div>

            {/* Quick Import from existing Delivery Locations (type empresa) */}
            {existingCompanyLocations.length > 0 && !showPartnerForm && (
              <div className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/10 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  Importar rapidamente das Empresas já cadastradas em Ruas &amp; Locais
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {existingCompanyLocations.slice(0, 12).map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => prefillFromCompanyLocation(loc)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15] hover:border-[#3E482A]"
                    >
                      <Building2 className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>{loc.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Partner Form */}
            {showPartnerForm && (
              <form
                onSubmit={handleSavePartner}
                className="rounded-xl border border-[#2D1C15]/15 bg-[#FAF6EA]/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                    {editingPartnerId
                      ? 'Editar Empresa Parceira'
                      : 'Cadastrar Empresa Parceira'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Nome da Empresa *
                    </label>
                    <input
                      type="text"
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Ex.: Clínica São Jorge / Oficina Central"
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Bairro / Região *
                    </label>
                    <select
                      value={pZoneId}
                      onChange={(e) => setPZoneId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    >
                      {deliveryZones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.neighborhood} ({formatBRL(z.fee)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Endereço / Rua *
                    </label>
                    <input
                      type="text"
                      required
                      value={pStreet}
                      onChange={(e) => setPStreet(e.target.value)}
                      placeholder="Ex.: Av. Dom Hélder Câmara"
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Número
                    </label>
                    <input
                      type="text"
                      value={pNumber}
                      onChange={(e) => setPNumber(e.target.value)}
                      placeholder="Ex.: 1501"
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Ponto de Entrega / Portaria
                    </label>
                    <input
                      type="text"
                      value={pReference}
                      onChange={(e) => setPReference(e.target.value)}
                      placeholder="Ex.: Recepção térreo / Guarita lateral"
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                        Corte Diário
                      </label>
                      <input
                        type="time"
                        value={pCutoffHour}
                        onChange={(e) => setPCutoffHour(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-bold text-[#2D1C15]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                        Limite Bag
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={25}
                        value={pMaxDishes}
                        onChange={(e) => setPMaxDishes(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-bold text-[#2D1C15]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Previsão de Entrega
                    </label>
                    <input
                      type="text"
                      value={pDeliverySlot}
                      onChange={(e) => setPDeliverySlot(e.target.value)}
                      placeholder="12:00 – 12:40"
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Regra de Taxa (Opcional)
                    </label>
                    <select
                      value={pFeeMode}
                      onChange={(e) =>
                        setPFeeMode(
                          e.target.value as 'padrao' | SharedDeliveryFeeMode
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    >
                      <option value="padrao">Seguir padrão global</option>
                      <option value="taxa_colaborativa_fixa">
                        Taxa Colaborativa Fixa
                      </option>
                      <option value="organizador_paga_colegas_gratis">
                        1º Paga · Colegas Grátis
                      </option>
                      <option value="gratis_por_meta">
                        Entrega Grátis por Meta
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                      Taxa Própria R$ (Opcional)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={pCustomFee}
                      onChange={(e) => setPCustomFee(e.target.value)}
                      placeholder="Deixe vazio p/ usar padrão"
                      className="w-full px-3 py-2 rounded-xl border border-[#2D1C15]/18 bg-[#FFFFFF] text-xs font-semibold text-[#2D1C15]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D1C15]">
                    <input
                      type="checkbox"
                      checked={pActive}
                      onChange={(e) => setPActive(e.target.checked)}
                      className="accent-[#3E482A]"
                    />
                    <span>Empresa ativa para pedidos hoje</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPartnerForm(false);
                        resetPartnerForm();
                      }}
                      className="px-3.5 py-2 rounded-xl border border-[#2D1C15]/15 bg-[#FFFFFF] text-xs font-bold text-[#6B4D3E]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingPartner}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3E482A] text-[#FAF6EA] text-xs font-extrabold hover:bg-[#2F3720] disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {savingPartner ? 'Salvando...' : 'Salvar Empresa'}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Partner Companies List */}
            {draft.partnerCompanies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#2D1C15]/20 p-6 text-center space-y-1">
                <Building2 className="w-6 h-6 text-[#6B4D3E]/60 mx-auto" />
                <p className="text-xs font-bold text-[#2D1C15]">
                  Nenhuma empresa parceira cadastrada ainda
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  Cadastre as empresas onde você já entrega todos os dias para gerar
                  link fixo e cartaz QR.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {draft.partnerCompanies.map((partner) => {
                  const fixedUrl = buildPartnerCompanyFixedUrl(
                    partner.id,
                    officialAppUrl
                  );
                  const effMode = partner.feeMode || draft.defaultFeeMode;
                  const effFee =
                    typeof partner.collaborativeFee === 'number'
                      ? partner.collaborativeFee
                      : parsedCollabFee;
                  const inviteText = buildSharedDeliveryWhatsappMessage({
                    storeName: storeSettings.storeName,
                    companyLabel: partner.name,
                    batchCode: `EMPRESA ${partner.name.toUpperCase()}`,
                    shareUrl: fixedUrl,
                    cutoffText: `Corte diário às ${partner.cutoffHour} · Entrega ${partner.deliverySlotLabel}`,
                    feeSummary:
                      effMode === 'taxa_colaborativa_fixa'
                        ? `taxa colaborativa ${effFee === 0 ? 'GRÁTIS' : formatBRL(effFee)} por pessoa`
                        : effMode === 'organizador_paga_colegas_gratis'
                          ? '1º pedido abre o lote e colegas entram com entrega GRÁTIS'
                          : `entrega GRÁTIS a partir de ${draft.defaultFreeGoalMinParticipants} colegas`,
                  });
                  const waLink = buildDirectWhatsappUrl(inviteText);

                  return (
                    <div
                      key={partner.id}
                      className={`rounded-xl border p-4 space-y-3 ${
                        partner.active
                          ? 'bg-[#FFFFFF] border-[#2D1C15]/14'
                          : 'bg-[#FAF6EA]/60 border-[#2D1C15]/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-extrabold text-[#2D1C15]">
                              {partner.name}
                            </p>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                                partner.active
                                  ? 'bg-[#3E482A]/12 text-[#3E482A]'
                                  : 'bg-[#2D1C15]/10 text-[#6B4D3E]'
                              }`}
                            >
                              {partner.active ? 'Ativa' : 'Pausada'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                            {partner.street}
                            {partner.number ? `, ${partner.number}` : ''} ·{' '}
                            {partner.neighborhood}
                          </p>
                          {partner.reference && (
                            <p className="text-[11px] text-[#6B4D3E]/90">
                              Ponto: {partner.reference}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditPartner(partner)}
                            className="p-1.5 rounded-lg border border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#FAF6EA]"
                            title="Editar empresa"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePartnerActive(partner)}
                            className="p-1.5 rounded-lg border border-[#2D1C15]/12 text-[#6B4D3E] hover:bg-[#FAF6EA]"
                            title={partner.active ? 'Pausar empresa' : 'Reativar empresa'}
                          >
                            {partner.active ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePartnerId(partner.id)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                            title="Remover empresa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#2D1C15] bg-[#FAF6EA] rounded-lg px-2.5 py-2">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-[#3E482A]" />
                          Corte {partner.cutoffHour}
                        </span>
                        <span>·</span>
                        <span>Entrega {partner.deliverySlotLabel}</span>
                        <span>·</span>
                        <span>Bag máx. {partner.maxDishesPerBatch}</span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyText(`link-${partner.id}`, fixedUrl, 'Link fixo da empresa')
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2D1C15]/15 bg-[#FFFFFF] text-[11px] font-bold text-[#2D1C15] hover:bg-[#FAF6EA]"
                        >
                          {copiedKey === `link-${partner.id}` ? (
                            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copiar Link Fixo</span>
                        </button>

                        <a
                          href={waLink.href}
                          target={waLink.isMobile ? undefined : '_blank'}
                          rel={waLink.isMobile ? undefined : 'noopener noreferrer'}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold hover:bg-[#2F3720]"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Enviar no WhatsApp</span>
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </a>

                        <button
                          type="button"
                          disabled={downloadingQrId === partner.id}
                          onClick={() => handleDownloadPartnerQrPoster(partner)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3E482A]/30 bg-[#3E482A]/8 text-[11px] font-bold text-[#3E482A] hover:bg-[#3E482A]/15 disabled:opacity-60"
                        >
                          {downloadingQrId === partner.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <QrCode className="w-3.5 h-3.5" />
                          )}
                          <span>Baixar Cartaz QR</span>
                          <Download className="w-3 h-3" />
                        </button>
                      </div>

                      {confirmDeletePartnerId === partner.id && (
                        <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-red-900">
                            Remover {partner.name}?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePartnerId(null)}
                              className="px-2.5 py-1 rounded-md bg-white border border-red-200 text-[11px] font-bold text-red-800"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePartner(partner.id)}
                              className="px-2.5 py-1 rounded-md bg-red-700 text-white text-[11px] font-bold"
                            >
                              Confirmar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* LAYER 03: LOTES DE HOJE */}
      {layer === 'lotes' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-[#2D1C15]">
                Lotes Compartilhados de Hoje
              </h4>
              <p className="text-xs text-[#6B4D3E]">
                Acompanhe as salas abertas por clientes ou empresas parceiras. Você
                pode fechar um lote manualmente antes de despachar o entregador.
              </p>
            </div>
            <span className="text-xs font-bold text-[#3E482A] bg-[#FAF6EA] border border-[#2D1C15]/12 px-3 py-1.5 rounded-xl">
              {todayBatches.length} lote{todayBatches.length === 1 ? '' : 's'} hoje
            </span>
          </div>

          {todayBatches.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2D1C15]/20 p-6 text-center space-y-1">
              <Users className="w-6 h-6 text-[#6B4D3E]/60 mx-auto" />
              <p className="text-xs font-bold text-[#2D1C15]">
                Nenhum lote compartilhado aberto hoje ainda
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                Assim que um cliente abrir uma sala ou pedir pelo link de uma empresa
                parceira, o lote aparece aqui em tempo real.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {todayBatches.map((batch) => {
                const isOpen = batch.status === 'aberto';
                const pct = Math.min(
                  100,
                  Math.round((batch.dishesCount / Math.max(1, batch.maxDishes)) * 100)
                );
                const shareUrl = buildSharedDeliveryBatchUrl(
                  batch.id,
                  officialAppUrl
                );
                return (
                  <div
                    key={batch.id}
                    className="rounded-xl border border-[#2D1C15]/14 bg-[#FAF6EA]/40 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#2D1C15] text-[#FAF6EA]">
                          {batch.id}
                        </span>
                        <span className="text-sm font-extrabold text-[#2D1C15]">
                          {batch.companyLabel}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                            isOpen
                              ? 'bg-[#3E482A]/12 text-[#3E482A]'
                              : 'bg-[#2D1C15]/10 text-[#6B4D3E]'
                          }`}
                        >
                          {isOpen ? 'Aberto' : batch.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B4D3E]">
                        {batch.street}
                        {batch.number ? `, ${batch.number}` : ''} · {batch.neighborhood}{' '}
                        · Organizador: {batch.organizerFirstName}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#2D1C15]">
                        <span>
                          {batch.participantsCount} participante
                          {batch.participantsCount === 1 ? '' : 's'}
                        </span>
                        <span>·</span>
                        <span>
                          Bag: {batch.dishesCount}/{batch.maxDishes} marmitas ({pct}%)
                        </span>
                        <span>·</span>
                        <span className="text-[#3E482A]">
                          {getRemainingMinutesLabel(batch.closesAtMs)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(`batch-${batch.id}`, shareUrl, 'Link do lote')
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2D1C15]/15 bg-[#FFFFFF] text-[11px] font-bold text-[#2D1C15]"
                      >
                        {copiedKey === `batch-${batch.id}` ? (
                          <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copiar Link</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyBatchId === batch.id}
                        onClick={() =>
                          handleBatchStatusChange(
                            batch,
                            isOpen ? 'fechado' : 'aberto'
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                          isOpen
                            ? 'bg-[#2D1C15] text-[#FAF6EA]'
                            : 'bg-[#3E482A] text-[#FAF6EA]'
                        }`}
                      >
                        {isOpen ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Fechar Lote</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Reabrir</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

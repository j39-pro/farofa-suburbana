import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Edit3,
  Percent,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CustomerDeliveryBenefitMode,
  DeliveryFeeOverride,
  DeliveryLocation,
  DeliveryZone,
} from '../../types/order';
import { formatBRL } from '../../data/catalog';
import {
  comparePtBrAlpha,
  computeEffectiveFee,
  findDuplicateLocation,
  normalizeTextKey,
  slugifyAscii,
} from '../../data/deliveryCatalog';
import {
  deleteDeliveryFeeOverride,
  deleteDeliveryLocation,
  FeeAuditActor,
  saveDeliveryFeeOverride,
  saveDeliveryLocation,
} from '../../services/firestoreService';
import {
  DELIVERY_BENEFIT_MODE_LABELS,
  DELIVERY_BENEFIT_MODE_SHORT,
} from '../../utils/deliveryBenefits';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface CompanySectorsPanelProps {
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  currentActor?: FeeAuditActor;
  onFeedback: (msg: { type: 'ok' | 'err'; text: string }) => void;
}

export const CompanySectorsPanel: React.FC<CompanySectorsPanelProps> = ({
  deliveryZones,
  deliveryLocations,
  currentActor,
  onFeedback,
}) => {
  const defaultCompanyZoneId = useMemo(() => {
    const fiocruz = deliveryZones.find((z) => z.id === 'fiocruz');
    return fiocruz?.id || deliveryZones[0]?.id || 'fiocruz';
  }, [deliveryZones]);

  const zonesMap = useMemo(
    () => new Map(deliveryZones.map((z) => [z.id, z])),
    [deliveryZones]
  );

  const companyLocations = useMemo(
    () =>
      deliveryLocations.filter(
        (loc) => loc.locationType === 'empresa' || loc.zoneId === 'fiocruz'
      ),
    [deliveryLocations]
  );

  const knownCompanies = useMemo(() => {
    const set = new Set<string>(['Fiocruz']);
    companyLocations.forEach((loc) => {
      if (loc.classification?.trim()) set.add(loc.classification.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [companyLocations]);

  const [showEditorModal, setShowEditorModal] = useState(false);
  const [editingLoc, setEditingLoc] = useState<DeliveryLocation | null>(null);
  const [companyName, setCompanyName] = useState('Fiocruz');
  const [zoneId, setZoneId] = useState(defaultCompanyZoneId);
  const [sectorName, setSectorName] = useState('');
  const [subClassification, setSubClassification] = useState('');
  const [reference, setReference] = useState('');
  const [subSectors, setSubSectors] = useState<string[]>([]);
  const [subSectorDraft, setSubSectorDraft] = useState('');
  const [usesZoneDefaultFee, setUsesZoneDefaultFee] = useState(true);
  const [individualFeeStr, setIndividualFeeStr] = useState('3,00');
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState<string>('todas');
  const [quickSubDraftById, setQuickSubDraftById] = useState<Record<string, string>>({});
  const [savingQuickId, setSavingQuickId] = useState<string | null>(null);

  useEffect(() => {
    if (!showEditorModal) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setShowEditorModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showEditorModal, saving]);

  const filteredCompanyLocs = useMemo(() => {
    const q = normalizeTextKey(search);
    return companyLocations.filter((loc) => {
      const comp = (loc.classification || loc.neighborhood || 'Empresa').trim();
      if (companyFilter !== 'todas' && comp !== companyFilter) return false;
      if (!q) return true;
      return normalizeTextKey(
        `${comp} ${loc.name} ${loc.subClassification || ''} ${(loc.subSectors || []).join(' ')} ${(loc.aliases || []).join(' ')} ${(loc.ceps || []).join(' ')} ${loc.reference || ''}`
      ).includes(q);
    });
  }, [companyLocations, companyFilter, search]);

  const groupedByCompany = useMemo(() => {
    const map = new Map<string, DeliveryLocation[]>();
    for (const loc of filteredCompanyLocs) {
      const key = (loc.classification || loc.neighborhood || 'Empresa').trim();
      const arr = map.get(key) || [];
      arr.push(loc);
      map.set(key, arr);
    }
    return Array.from(map.entries())
      .map(([comp, sectors]) => [
        comp,
        sectors.slice().sort((a, b) => comparePtBrAlpha(a.name, b.name)),
      ] as [string, DeliveryLocation[]])
      .sort((a, b) => comparePtBrAlpha(a[0], b[0]));
  }, [filteredCompanyLocs]);

  const resetForm = () => {
    setEditingLoc(null);
    setSectorName('');
    setSubClassification('');
    setReference('');
    setSubSectors([]);
    setSubSectorDraft('');
    setUsesZoneDefaultFee(true);
    setIndividualFeeStr('3,00');
  };

  const openCreateModal = (preselectedCompany?: string, preselectedZoneId?: string) => {
    resetForm();
    if (preselectedCompany) setCompanyName(preselectedCompany);
    if (preselectedZoneId) setZoneId(preselectedZoneId);
    setShowEditorModal(true);
  };

  const handleAddSubSectorChip = () => {
    const clean = subSectorDraft.trim();
    if (!clean) return;
    if (subSectors.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubSectorDraft('');
      return;
    }
    setSubSectors((prev) => [...prev, clean].slice(0, 30));
    setSubSectorDraft('');
  };

  const startEditSector = (loc: DeliveryLocation) => {
    setEditingLoc(loc);
    setCompanyName(loc.classification || loc.neighborhood || 'Fiocruz');
    setZoneId(loc.zoneId);
    const prefix = loc.classification ? `${loc.classification} - ` : '';
    const rawSector =
      prefix && loc.name.startsWith(prefix) ? loc.name.slice(prefix.length) : loc.name;
    setSectorName(rawSector);
    setSubClassification(loc.subClassification || '');
    setReference(loc.reference || '');
    setSubSectors(loc.subSectors || []);
    setSubSectorDraft('');
    setUsesZoneDefaultFee(loc.usesZoneDefaultFee);
    setIndividualFeeStr(
      loc.individualFee != null ? String(loc.individualFee).replace('.', ',') : '3,00'
    );
    setShowEditorModal(true);
  };

  const handleSaveSector = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCompany = companyName.trim();
    const cleanSector = sectorName.trim();
    if (!cleanCompany || !cleanSector) {
      onFeedback({
        type: 'err',
        text: 'Informe o nome da empresa/instituição e o setor ou pavilhão.',
      });
      return;
    }

    const parentZone = zonesMap.get(zoneId) || deliveryZones[0];
    if (!parentZone) {
      onFeedback({ type: 'err', text: 'Selecione uma área/bairro válida.' });
      return;
    }

    const formattedName = cleanSector.toLowerCase().startsWith(cleanCompany.toLowerCase())
      ? cleanSector
      : `${cleanCompany} - ${cleanSector}`;

    const dup = findDuplicateLocation(
      deliveryLocations,
      parentZone.id,
      formattedName,
      'empresa',
      editingLoc?.id
    );
    if (dup) {
      onFeedback({
        type: 'err',
        text: `Setor duplicado ignorado: "${dup.name}" já está cadastrado.`,
      });
      return;
    }

    let individualFee: number | null = null;
    if (!usesZoneDefaultFee) {
      const parsed = Number(individualFeeStr.replace(',', '.'));
      if (Number.isNaN(parsed) || parsed < 0) {
        onFeedback({ type: 'err', text: 'Informe uma taxa individual válida (>= R$ 0,00).' });
        return;
      }
      individualFee = parsed;
    }

    const pendingSub = subSectorDraft.trim();
    const finalSubSectors = pendingSub
      ? Array.from(new Set([...subSectors, pendingSub])).slice(0, 30)
      : subSectors;

    const id =
      editingLoc?.id ||
      `loc-${parentZone.id}-${slugifyAscii(formattedName) || Date.now()}`;

    const record: DeliveryLocation = {
      id,
      zoneId: parentZone.id,
      neighborhood: parentZone.neighborhood,
      name: formattedName,
      reference: reference.trim(),
      ...(editingLoc?.ceps && editingLoc.ceps.length > 0 ? { ceps: editingLoc.ceps } : {}),
      ...(editingLoc?.aliases && editingLoc.aliases.length > 0 ? { aliases: editingLoc.aliases } : {}),
      ...(editingLoc?.defaultNumber ? { defaultNumber: editingLoc.defaultNumber } : {}),
      ...(editingLoc?.complexStructure ? { complexStructure: editingLoc.complexStructure } : {}),
      locationType: 'empresa',
      classification: cleanCompany,
      subClassification: subClassification.trim() || cleanSector,
      subSectors: finalSubSectors,
      usesZoneDefaultFee,
      individualFee,
      effectiveFee: computeEffectiveFee({ usesZoneDefaultFee, individualFee }, parentZone),
      active: editingLoc ? editingLoc.active : true,
      reviewPending: false,
      reviewNote: '',
    };

    setSaving(true);
    try {
      await saveDeliveryLocation(record, parentZone, {
        actor: currentActor,
        previousLocation: editingLoc,
      });
      onFeedback({
        type: 'ok',
        text: `Setor "${formattedName}" salvo (${finalSubSectors.length} subseção(ões) · taxa ${formatBRL(record.effectiveFee)}).`,
      });
      resetForm();
      setShowEditorModal(false);
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar setor da empresa.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddSubSector = async (loc: DeliveryLocation) => {
    const draft = (quickSubDraftById[loc.id] || '').trim();
    if (!draft) return;
    const current = loc.subSectors || [];
    if (current.some((s) => s.toLowerCase() === draft.toLowerCase())) {
      setQuickSubDraftById((prev) => ({ ...prev, [loc.id]: '' }));
      return;
    }
    const parentZone = zonesMap.get(loc.zoneId);
    setSavingQuickId(loc.id);
    try {
      await saveDeliveryLocation(
        {
          ...loc,
          subSectors: [...current, draft].slice(0, 30),
        },
        parentZone,
        { actor: currentActor, previousLocation: loc }
      );
      setQuickSubDraftById((prev) => ({ ...prev, [loc.id]: '' }));
      onFeedback({
        type: 'ok',
        text: `Subseção "${draft}" adicionada em ${loc.name}.`,
      });
    } finally {
      setSavingQuickId(null);
    }
  };

  const handleQuickRemoveSubSector = async (loc: DeliveryLocation, subToRemove: string) => {
    const parentZone = zonesMap.get(loc.zoneId);
    setSavingQuickId(loc.id);
    try {
      await saveDeliveryLocation(
        {
          ...loc,
          subSectors: (loc.subSectors || []).filter((s) => s !== subToRemove),
        },
        parentZone,
        { actor: currentActor, previousLocation: loc }
      );
    } finally {
      setSavingQuickId(null);
    }
  };

  const selectedZone = zonesMap.get(zoneId);

  return (
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3.5">
      {/* Full-Width Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#3E482A]" />
            <span>Empresas, Setores & Subseções</span>
            <span className="font-price text-xs font-semibold text-[#6B4D3E]">
              · {filteredCompanyLocs.length}
            </span>
          </h3>
          <p className="text-[11px] text-[#6B4D3E] mt-0.5">
            Organize setores e pavilhões (como Fiocruz · Bio-Manguinhos, ENSP, INI, IOC, COGIC, Expansão) com suas subseções.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="adm-btn adm-btn-primary shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo Setor</span>
        </button>
      </div>

      {/* Company Filter Strip + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2 border-t border-[#2D1C15]/8">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setCompanyFilter('todas')}
            className={`min-h-[32px] px-2.5 rounded-[3px] text-[11px] font-semibold whitespace-nowrap transition-colors ${
              companyFilter === 'todas'
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#F8F2EA] text-[#2D1C15] hover:bg-[#EFE5D8]'
            }`}
          >
            Todas <span className="font-price opacity-75 ml-1">{companyLocations.length}</span>
          </button>
          {knownCompanies.map((c) => {
            const count = companyLocations.filter(
              (l) => (l.classification || l.neighborhood || 'Empresa').trim() === c
            ).length;
            const active = companyFilter === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCompanyFilter(c)}
                className={`min-h-[32px] px-2.5 rounded-[3px] text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#F8F2EA] text-[#2D1C15] hover:bg-[#EFE5D8]'
                }`}
              >
                {c} <span className="font-price opacity-75 ml-1">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-md px-2.5 min-h-[36px] md:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar setor ou subseção..."
            className="w-full bg-transparent text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Full-Width Spacious Directory */}
      {groupedByCompany.length === 0 ? (
        <div className="bg-[#FAF6EA]/70 border border-[#2D1C15]/10 rounded-lg p-8 text-center space-y-2">
          <p className="text-xs text-[#6B4D3E]">
            Nenhum setor de empresa encontrado com os filtros atuais.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="adm-btn adm-btn-secondary"
          >
            <Plus className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Cadastrar Primeiro Setor</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByCompany.map(([company, sectors]) => (
            <div key={company} className="space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#2D1C15]/10">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#3E482A]" />
                  <h4 className="font-bold text-sm text-[#2D1C15]">{company}</h4>
                  <span className="text-[11px] font-price text-[#6B4D3E]">
                    · {sectors.length} setor{sectors.length === 1 ? '' : 'es'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateModal(company, sectors[0]?.zoneId)}
                  className="min-h-[30px] px-2.5 rounded-[3px] text-[11px] font-semibold text-[#3E482A] hover:bg-[#EEF3EB] transition-colors inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Setor em {company}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                {sectors.map((loc) => {
                  const parentZone = zonesMap.get(loc.zoneId);
                  const effFee = computeEffectiveFee(loc, parentZone);
                  const subs = loc.subSectors || [];
                  const draftVal = quickSubDraftById[loc.id] || '';
                  return (
                    <div
                      key={loc.id}
                      className="bg-[#FBF7F0]/60 border border-[#2D1C15]/10 rounded-lg p-3 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="font-bold text-sm text-[#2D1C15]">
                                {loc.name}
                              </span>
                              <span className="text-xs font-price font-bold text-[#3E482A]">
                                {formatBRL(effFee)}
                              </span>
                            </div>
                            {loc.reference && (
                              <p className="text-[11px] text-[#6B4D3E] mt-0.5">{loc.reference}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditSector(loc)}
                              className="min-h-[30px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 hover:bg-[#F6EFE6] text-[#2D1C15] text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3 text-[#3E482A]" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void deleteDeliveryLocation(loc.id).then(() =>
                                  onFeedback({
                                    type: 'ok',
                                    text: `Setor "${loc.name}" removido.`,
                                  })
                                );
                              }}
                              title="Excluir setor"
                              aria-label={`Excluir ${loc.name}`}
                              className="min-h-[30px] min-w-[30px] rounded-[3px] border border-red-200/80 text-red-700 hover:bg-red-50 flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Subsections list */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2D1C15]/8">
                          <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                            Subseções:
                          </span>
                          {subs.length === 0 ? (
                            <span className="text-[11px] text-[#6B4D3E]/65">
                              Nenhuma cadastrada
                            </span>
                          ) : (
                            subs.map((sub) => (
                              <span
                                key={sub}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 text-[11px] font-medium text-[#2D1C15]"
                              >
                                <span>{sub}</span>
                                <button
                                  type="button"
                                  disabled={savingQuickId === loc.id}
                                  onClick={() => void handleQuickRemoveSubSector(loc, sub)}
                                  className="text-[#6B4D3E] hover:text-red-700"
                                  aria-label={`Remover subseção ${sub}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Quick inline add subsector */}
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          value={draftVal}
                          onChange={(e) =>
                            setQuickSubDraftById((prev) => ({
                              ...prev,
                              [loc.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleQuickAddSubSector(loc);
                            }
                          }}
                          placeholder={`Adicionar subseção em ${loc.subClassification || loc.name}...`}
                          className="flex-1 min-h-[32px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/55 focus:outline-none focus:border-[#3E482A]"
                        />
                        <button
                          type="button"
                          disabled={savingQuickId === loc.id || !draftVal.trim()}
                          onClick={() => void handleQuickAddSubSector(loc)}
                          className="min-h-[32px] px-2.5 rounded-[3px] bg-[#3E482A] disabled:opacity-40 text-[#FAF6EA] text-[11px] font-semibold whitespace-nowrap"
                        >
                          + Subseção
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Editor: Cadastrar / Editar Setor */}
      {showEditorModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingLoc ? 'Editar setor de empresa' : 'Cadastrar setor em empresa'}
            className="fixed inset-0 z-[120] bg-[#2D1C15]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={() => {
              if (!saving) setShowEditorModal(false);
            }}
          >
            <form
              onSubmit={handleSaveSector}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-xl p-4 sm:p-5 space-y-3 shadow-2xl text-[#2D1C15] font-brand-sans"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#3E482A]" />
                  <span>{editingLoc ? 'Editar Setor' : 'Cadastrar Setor em Empresa'}</span>
                </h3>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowEditorModal(false)}
                  aria-label="Fechar"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Empresa / Instituição *
                </label>
                <input
                  type="text"
                  list="known-companies-datalist"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex: Fiocruz, Embratel, Senai..."
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
                <datalist id="known-companies-datalist">
                  {knownCompanies.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Setor / Pavilhão *
                  </label>
                  <input
                    type="text"
                    value={sectorName}
                    onChange={(e) => setSectorName(e.target.value)}
                    placeholder="Ex: COGIC, INI, IOC..."
                    className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Área / Bairro *
                  </label>
                  <select
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15]"
                  >
                    {[...deliveryZones]
                      .sort((a, b) => comparePtBrAlpha(a.neighborhood, b.neighborhood))
                      .map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.neighborhood} ({formatBRL(z.fee)})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Subseções deste setor (opcional)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={subSectorDraft}
                    onChange={(e) => setSubSectorDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubSectorChip();
                      }
                    }}
                    placeholder="Ex: Serralheria, Elétrica, Biblioteca..."
                    className="flex-1 px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubSectorChip}
                    className="adm-btn adm-btn-secondary"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Incluir</span>
                  </button>
                </div>
                {subSectors.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {subSectors.map((sub) => (
                      <span
                        key={sub}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[11px] font-medium text-[#2D1C15]"
                      >
                        <span>{sub}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSubSectors((prev) => prev.filter((item) => item !== sub))
                          }
                          className="text-[#6B4D3E] hover:text-red-700"
                          aria-label={`Remover ${sub}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Referência / Portaria (opcional)
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex: Portaria Av. Brasil, Pavilhão Mourisco..."
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div className="bg-[#F8F2EA]/80 border border-[#2D1C15]/10 rounded-lg p-3 space-y-1.5 text-xs">
                <label className="flex items-center gap-2 text-[#2D1C15] cursor-pointer">
                  <input
                    type="radio"
                    name="company-fee-mode"
                    checked={usesZoneDefaultFee}
                    onChange={() => setUsesZoneDefaultFee(true)}
                    className="accent-[#3E482A]"
                  />
                  <span>
                    Taxa padrão de {selectedZone?.neighborhood || 'área'} (
                    <strong className="font-price">{formatBRL(selectedZone?.fee ?? 3)}</strong>)
                  </span>
                </label>
                <label className="flex items-center gap-2 text-[#3E482A] font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="company-fee-mode"
                    checked={!usesZoneDefaultFee}
                    onChange={() => setUsesZoneDefaultFee(false)}
                    className="accent-[#3E482A]"
                  />
                  <span>Taxa individual para este setor</span>
                </label>
                {!usesZoneDefaultFee && (
                  <input
                    type="text"
                    inputMode="decimal"
                    value={individualFeeStr}
                    onChange={(e) => setIndividualFeeStr(e.target.value)}
                    placeholder="3,00"
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#FFFFFF] border border-[#3E482A]/35 text-xs text-[#2D1C15] font-price"
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowEditorModal(false)}
                  className="adm-btn adm-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="adm-btn adm-btn-primary"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Salvando...' : editingLoc ? 'Atualizar Setor' : 'Salvar Setor'}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};

interface CustomerDeliveryBenefitsPanelProps {
  overrides: DeliveryFeeOverride[];
  currentActor?: FeeAuditActor;
  onFeedback: (msg: { type: 'ok' | 'err'; text: string }) => void;
}

const REASON_PRESETS = [
  'Cliente diário · isento de taxa',
  'Mora próximo à loja · taxa desativada',
  'Rua grande · trecho próximo',
  'Desconto fidelidade',
];

export const CustomerDeliveryBenefitsPanel: React.FC<CustomerDeliveryBenefitsPanelProps> = ({
  overrides,
  currentActor,
  onFeedback,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DeliveryFeeOverride | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [mode, setMode] = useState<CustomerDeliveryBenefitMode>('isento');
  const [valueStr, setValueStr] = useState('0');
  const [reason, setReason] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!showModal) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setShowModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showModal, saving]);

  const filtered = useMemo(() => {
    const q = normalizeTextKey(search);
    if (!q) return overrides;
    return overrides.filter((item) =>
      normalizeTextKey(
        `${item.customerName} ${item.customerPhone} ${item.reason || ''} ${DELIVERY_BENEFIT_MODE_LABELS[item.mode]}`
      ).includes(q)
    );
  }, [overrides, search]);

  const resetForm = () => {
    setEditing(null);
    setCustomerName('');
    setCustomerPhone('');
    setMode('isento');
    setValueStr('0');
    setReason('');
    setActive(true);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const startEdit = (item: DeliveryFeeOverride) => {
    setEditing(item);
    setCustomerName(item.customerName);
    setCustomerPhone(item.customerPhone);
    setMode(item.mode);
    setValueStr(String(item.value ?? 0).replace('.', ','));
    setReason(item.reason || '');
    setActive(item.active);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedValue =
      mode === 'isento' ? 0 : Number(valueStr.replace(',', '.'));
    if (mode !== 'isento' && (Number.isNaN(parsedValue) || parsedValue < 0)) {
      onFeedback({ type: 'err', text: 'Informe um valor válido em reais (>= R$ 0,00).' });
      return;
    }

    setSaving(true);
    try {
      await saveDeliveryFeeOverride(
        {
          id: editing?.id,
          customerName,
          customerPhone,
          mode,
          value: parsedValue,
          reason,
          active,
          previousTokenHash: editing?.tokenHash,
        },
        currentActor
      );
      onFeedback({
        type: 'ok',
        text: `Regra de ${customerName.trim()} salva (${DELIVERY_BENEFIT_MODE_SHORT[mode]}). Aplicada automaticamente pelo WhatsApp no pedido.`,
      });
      resetForm();
      setShowModal(false);
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar regra do cliente.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: DeliveryFeeOverride) => {
    try {
      await saveDeliveryFeeOverride(
        {
          id: item.id,
          customerName: item.customerName,
          customerPhone: item.customerPhone,
          mode: item.mode,
          value: item.value,
          reason: item.reason,
          active: !item.active,
          previousTokenHash: item.tokenHash,
        },
        currentActor
      );
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao atualizar status.',
      });
    }
  };

  const handleDelete = async (item: DeliveryFeeOverride) => {
    try {
      await deleteDeliveryFeeOverride(item.id, item.tokenHash, item.phoneDigits);
      onFeedback({
        type: 'ok',
        text: `Regra de "${item.customerName}" removida.`,
      });
      if (editing?.id === item.id) resetForm();
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao remover regra.',
      });
    }
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3.5">
      {/* Header + Search + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
            <Percent className="w-4 h-4 text-[#3E482A]" />
            <span>Descontos & Isenções por Cliente</span>
            <span className="font-price text-xs font-semibold text-[#6B4D3E]">
              · {filtered.length}
            </span>
          </h3>
          <p className="text-[11px] text-[#6B4D3E] mt-0.5">
            Isente taxa para clientes diários ou vizinhos, defina taxa fixa em ruas longas ou dê desconto automático pelo WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-md px-2.5 min-h-[36px] sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente ou WhatsApp..."
              className="w-full bg-transparent text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="adm-btn adm-btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Regra</span>
          </button>
        </div>
      </div>

      {/* Full-Width List */}
      {filtered.length === 0 ? (
        <div className="bg-[#FAF6EA]/70 border border-[#2D1C15]/10 rounded-lg p-8 text-center space-y-2">
          <p className="text-xs text-[#6B4D3E]">
            Nenhum cliente cadastrado com isenção ou desconto ainda.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="adm-btn adm-btn-secondary"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Cadastrar Primeira Isenção / Desconto</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`border rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                item.active
                  ? 'bg-[#FBF7F0]/60 border-[#2D1C15]/10'
                  : 'bg-red-50/35 border-red-200/80 opacity-75'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-bold text-sm text-[#2D1C15]">
                    {item.customerName}
                  </span>
                  <span className="text-xs font-price text-[#6B4D3E]">
                    {item.customerPhone}
                  </span>
                  {!item.active && (
                    <span className="text-[11px] font-semibold text-red-700">
                      · Pausado
                    </span>
                  )}
                </div>
                <p className="text-xs flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      item.mode === 'isento' ? 'text-[#3E482A]' : 'text-[#9A6700]'
                    }`}
                  >
                    <Tag className="w-3 h-3 shrink-0" />
                    <span className="font-price">
                      {item.mode === 'isento'
                        ? 'Taxa Isenta · R$ 0,00'
                        : `${DELIVERY_BENEFIT_MODE_SHORT[item.mode]} · ${formatBRL(item.value)}`}
                    </span>
                  </span>
                  {item.reason && (
                    <span className="text-[#6B4D3E]">· {item.reason}</span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggleActive(item)}
                  className="min-h-[30px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 hover:bg-[#F6EFE6] text-[11px] font-semibold text-[#2D1C15]"
                >
                  {item.active ? 'Pausar' : 'Ativar'}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="min-h-[30px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 hover:bg-[#F6EFE6] text-[11px] font-semibold text-[#2D1C15] inline-flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3 text-[#3E482A]" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  title="Remover benefício"
                  aria-label={`Remover regra de ${item.customerName}`}
                  className="min-h-[30px] min-w-[30px] rounded-[3px] border border-red-200/80 text-red-700 hover:bg-red-50 flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Editor: Nova / Editar Regra */}
      {showModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Editar benefício do cliente' : 'Cadastrar desconto ou isenção de taxa'}
            className="fixed inset-0 z-[120] bg-[#2D1C15]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={() => {
              if (!saving) setShowModal(false);
            }}
          >
            <form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-xl p-4 sm:p-5 space-y-3 shadow-2xl text-[#2D1C15] font-brand-sans"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#3E482A]" />
                  <span>{editing ? 'Editar Benefício' : 'Desconto / Isenção de Taxa'}</span>
                </h3>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  aria-label="Fechar"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Nome do Cliente *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex: Dona Maria, Carlos..."
                    className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    WhatsApp (com DDD) *
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(21) 99999-9999"
                    className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] font-price placeholder:font-sans placeholder:text-[#6B4D3E]/60"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-[#6B4D3E]">
                  Tipo de Regra *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(
                    ['isento', 'taxa_fixa', 'desconto_taxa', 'desconto_pedido'] as CustomerDeliveryBenefitMode[]
                  ).map((option) => (
                    <label
                      key={option}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs cursor-pointer transition-colors ${
                        mode === option
                          ? 'bg-[#EEF3EB] border-[#3E482A]/50 text-[#2D1C15] font-semibold'
                          : 'bg-[#F8F2EA]/75 border-[#2D1C15]/10 text-[#6B4D3E]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="customer-benefit-mode"
                        checked={mode === option}
                        onChange={() => {
                          setMode(option);
                          if (option === 'isento') setValueStr('0');
                          else if (valueStr === '0' || !valueStr) setValueStr('2,00');
                        }}
                        className="accent-[#3E482A]"
                      />
                      <span className="leading-snug">{DELIVERY_BENEFIT_MODE_LABELS[option]}</span>
                    </label>
                  ))}
                </div>
              </div>

              {mode !== 'isento' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    {mode === 'taxa_fixa' ? 'Valor da Taxa Fixa (R$) *' : 'Valor do Desconto (R$) *'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={valueStr}
                    onChange={(e) => setValueStr(e.target.value)}
                    placeholder="2,00"
                    className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#3E482A]/40 text-xs text-[#2D1C15] font-price"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Motivo / Observação (opcional)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ex: Pede todos os dias, mora próximo..."
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {REASON_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReason(preset)}
                      className="px-2 py-1 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE5D8] border border-[#2D1C15]/10 text-[10.5px] text-[#6B4D3E]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#2D1C15] cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-[#3E482A] w-4 h-4"
                />
                <span>Regra ativa automaticamente no checkout</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="adm-btn adm-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="adm-btn adm-btn-primary"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Salvando...' : editing ? 'Atualizar Regra' : 'Salvar Regra'}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};

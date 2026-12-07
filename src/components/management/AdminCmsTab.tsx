import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FilePlus2,
  LayoutTemplate,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AccompanimentOption,
  CustomCheckoutField,
  GarnishOption,
  PresentationCoverId,
  RiceOption,
  SiteCmsConfig,
  SiteCmsSections,
  StoreSettings,
} from '../../types/order';
import { DEFAULT_SITE_CMS, mergeSiteCms } from '../../data/siteCms';
import {
  PRESENTATION_COVERS,
  PresentationCoverOption,
  resolvePresentationCover,
} from '../../data/presentationCovers';
import { saveSiteCms } from '../../services/firestoreService';
import { compressAdminImage } from '../../services/imageCompressionService';
import { auth } from '../../firebase';
import { StoreProfileAndPixForm } from './AdminControlTabs';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import {
  BACKDROP_TEMPLATES,
  BackdropTemplateId,
  getBackdropCssStyle,
  resolveBackdropTemplate,
} from '../../utils/backdropTemplates';

type CmsSubTab = 'loja' | 'textos' | 'arroz' | 'guarnicao' | 'acompanhamentos' | 'campos';

interface AdminCmsTabProps {
  siteCms: SiteCmsConfig;
  storeSettings?: StoreSettings;
  currentUser?: User | null;
  initialSubTab?: CmsSubTab;
  initialSubTabNonce?: number;
}

const SECTION_TEXT_FIELDS: {
  group: string;
  fields: { key: keyof SiteCmsSections; label: string }[];
}[] = [
  {
    group: 'Tela Inicial (Apresentação)',
    fields: [
      { key: 'presentationSlogan', label: 'Frase / Slogan Principal' },
      { key: 'presentationCtaLabel', label: 'Texto do Botão Principal' },
    ],
  },
  {
    group: 'Cardápio Principal',
    fields: [
      { key: 'menuTitle', label: 'Título do Cardápio' },
      { key: 'menuSubtitle', label: 'Subtítulo do Cardápio' },
      { key: 'menuAlmocoEyebrow', label: 'Etiqueta Almoço' },
      { key: 'menuAlmocoTitle', label: 'Título Card Almoço' },
      { key: 'menuAlmocoSubtitle', label: 'Descrição Card Almoço' },
      { key: 'menuPorcoesEyebrow', label: 'Etiqueta Porções' },
      { key: 'menuPorcoesTitle', label: 'Título Card Porções' },
      { key: 'menuPorcoesSubtitle', label: 'Descrição Card Porções' },
      { key: 'menuBebidasTitle', label: 'Título Card Bebidas' },
      { key: 'menuBebidasSubtitle', label: 'Descrição Card Bebidas' },
    ],
  },
  {
    group: 'Carrosséis de Pratos & Prato do Dia',
    fields: [
      { key: 'pratosTitle', label: 'Título Tela de Pratos' },
      { key: 'pratosSubtitle', label: 'Subtítulo Tela de Pratos' },
      { key: 'pratoDoDiaBadge', label: 'Selo do Prato do Dia' },
      { key: 'bovinoCarouselTitle', label: 'Título Carrossel 1 (Bovinas)' },
      { key: 'frangoCarouselTitle', label: 'Título Carrossel 2 (Frango)' },
      { key: 'peixeCarouselTitle', label: 'Título Carrossel 3 (Peixe)' },
      { key: 'outrosCarouselTitle', label: 'Título Carrossel Extras' },
    ],
  },
  {
    group: 'Etapas Arroz, Guarnição & Acompanhamentos',
    fields: [
      { key: 'arrozTitle', label: 'Título Etapa Arroz' },
      { key: 'arrozSubtitle', label: 'Descrição Padrão Arroz' },
      { key: 'guarnicaoTitle', label: 'Título Etapa Guarnição' },
      { key: 'guarnicaoSubtitle', label: 'Descrição Padrão Guarnição' },
      { key: 'acompanhamentosTitle', label: 'Título Acompanhamentos' },
      { key: 'acompanhamentosSubtitle', label: 'Subtítulo Acompanhamentos' },
      { key: 'acompanhamentosNotesLabel', label: 'Rótulo Observação do Prato' },
      { key: 'acompanhamentosNotesPlaceholder', label: 'Placeholder Observação do Prato' },
      { key: 'acompanhamentosConfirmLabel', label: 'Texto Botão Confirmar Prato' },
    ],
  },
  {
    group: 'Porções, Bebidas & Revisão',
    fields: [
      { key: 'porcoesTitle', label: 'Título Tela Porções' },
      { key: 'bebidasTitle', label: 'Título Tela Bebidas' },
      { key: 'porcoesSubtitle', label: 'Subtítulo Porções/Bebidas' },
      { key: 'porcoesNotesLabel', label: 'Rótulo Observação Porções' },
      { key: 'porcoesNotesPlaceholder', label: 'Placeholder Observação Porções' },
      { key: 'reviewTitle', label: 'Título Revisão do Pedido' },
      { key: 'reviewSubtitle', label: 'Subtítulo Revisão do Pedido' },
    ],
  },
  {
    group: 'Checkout & Dados do Cliente',
    fields: [
      { key: 'checkoutTitle', label: 'Título Finalizar Pedido' },
      { key: 'checkoutSubtitle', label: 'Subtítulo Finalizar Pedido' },
      { key: 'cutleryQuestion', label: 'Pergunta de Talheres' },
      { key: 'cutleryHelper', label: 'Instrução de Talheres' },
      { key: 'cutleryYesLabel', label: 'Botão Sim Talher' },
      { key: 'cutleryNoLabel', label: 'Botão Não Preciso' },
      { key: 'customerTitle', label: 'Título Dados do Cliente' },
      { key: 'customerSubtitle', label: 'Subtítulo Dados do Cliente' },
      { key: 'customerNameLabel', label: 'Rótulo Nome' },
      { key: 'customerNamePlaceholder', label: 'Placeholder Nome' },
      { key: 'customerPhoneLabel', label: 'Rótulo Telefone' },
      { key: 'customerPhonePlaceholder', label: 'Placeholder Telefone' },
      { key: 'serviceTitle', label: 'Título Forma de Atendimento' },
      { key: 'deliveryLabel', label: 'Texto Opção Entregar' },
      { key: 'pickupLabel', label: 'Texto Opção Retirar' },
      { key: 'paymentTitle', label: 'Título Forma de Pagamento' },
    ],
  },
];

export const AdminCmsTab: React.FC<AdminCmsTabProps> = ({
  siteCms,
  storeSettings,
  currentUser = null,
  initialSubTab,
  initialSubTabNonce,
}) => {
  const [draft, setDraft] = useState<SiteCmsConfig>(() => mergeSiteCms(siteCms));
  const [subTab, setSubTab] = useState<CmsSubTab>(initialSubTab || 'loja');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab && initialSubTabNonce) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab, initialSubTabNonce]);

  // Add new option / field states
  const [newOptName, setNewOptName] = useState('');
  const [newOptDesc, setNewOptDesc] = useState('');
  const [newOptEmoji, setNewOptEmoji] = useState('🍽️');
  const [newOptImage, setNewOptImage] = useState('');

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState('');
  const [newFieldStep, setNewFieldStep] = useState<'dados' | 'atendimento'>('dados');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  const [newTopPhrase, setNewTopPhrase] = useState('');
  const [newBottomPhrase, setNewBottomPhrase] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [openTextGroups, setOpenTextGroups] = useState<Record<number, boolean>>({ 0: true });
  const [zoomCover, setZoomCover] = useState<PresentationCoverOption | null>(null);

  const activeCover = resolvePresentationCover(draft.sections.presentationCoverId);
  const otherCovers = PRESENTATION_COVERS.filter((c) => c.id !== activeCover.id);
  const activeBackdrop = resolveBackdropTemplate(draft.sections.storefrontBackdropId);

  const handleSelectPresentationCover = async (coverId: PresentationCoverId) => {
    const nextDraft: SiteCmsConfig = {
      ...draft,
      sections: {
        ...draft.sections,
        presentationCoverId: coverId,
      },
    };
    setDraft(nextDraft);
    await handleSaveCms(nextDraft);
  };

  const handleSelectStorefrontBackdrop = async (backdropId: BackdropTemplateId) => {
    const nextDraft: SiteCmsConfig = {
      ...draft,
      sections: {
        ...draft.sections,
        storefrontBackdropId: backdropId,
      },
    };
    setDraft(nextDraft);
    await handleSaveCms(nextDraft);
  };

  const handleExpandAllTextGroups = () => {
    const next: Record<number, boolean> = {};
    SECTION_TEXT_FIELDS.forEach((_, idx) => {
      next[idx] = true;
    });
    setOpenTextGroups(next);
  };

  const handleCollapseAllTextGroups = () => {
    setOpenTextGroups({});
  };

  useEffect(() => {
    setDraft(mergeSiteCms(siteCms));
  }, [siteCms]);

  useEffect(() => {
    if (!zoomCover) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setZoomCover(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomCover]);

  const handleSaveCms = async (nextDraft: SiteCmsConfig = draft) => {
    setSaving(true);
    setMsg(null);
    try {
      const uid = auth.currentUser?.uid || 'admin';
      await saveSiteCms(nextDraft, uid);
      setMsg('Alterações publicadas ao vivo em todas as telas do site!');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Falha ao salvar CMS.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = async () => {
    setDraft(DEFAULT_SITE_CMS);
    await handleSaveCms(DEFAULT_SITE_CMS);
  };

  const updateSectionField = (key: keyof SiteCmsSections, value: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [key]: value,
      },
    }));
  };

  const handleUploadOptionImage = async (
    file: File | undefined,
    onDone: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const result = await compressAdminImage(file, { preset: 'option' });
      onDone(result.dataUrl);
      setMsg(`Imagem otimizada automaticamente (${result.summaryLabel}).`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Erro ao otimizar imagem.');
    }
  };

  const handleAddOption = (kind: 'arroz' | 'guarnicao' | 'acompanhamentos') => {
    if (!newOptName.trim()) return;
    const id = `${kind}-${Date.now()}`;
    if (kind === 'arroz') {
      const next: RiceOption = {
        id,
        name: newOptName.trim(),
        description: newOptDesc.trim(),
        emoji: newOptEmoji.trim() || '🍚',
        image: newOptImage.trim() || undefined,
        active: true,
      };
      setDraft((prev) => ({ ...prev, riceOptions: [...prev.riceOptions, next] }));
    } else if (kind === 'guarnicao') {
      const next: GarnishOption = {
        id,
        name: newOptName.trim(),
        description: newOptDesc.trim(),
        emoji: newOptEmoji.trim() || '🍽️',
        image: newOptImage.trim() || undefined,
        active: true,
      };
      setDraft((prev) => ({
        ...prev,
        garnishOptions: [...prev.garnishOptions, next],
      }));
    } else {
      const next: AccompanimentOption = {
        id,
        name: newOptName.trim(),
        description: newOptDesc.trim(),
        emoji: newOptEmoji.trim() || '🍲',
        image: newOptImage.trim() || '/assets/cropped/card_almoco.webp',
        active: true,
      };
      setDraft((prev) => ({
        ...prev,
        accompanimentOptions: [...prev.accompanimentOptions, next],
      }));
    }
    setNewOptName('');
    setNewOptDesc('');
    setNewOptImage('');
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldLabel.trim()) return;
    const nextField: CustomCheckoutField = {
      id: `cf-${Date.now()}`,
      step: newFieldStep,
      label: newFieldLabel.trim(),
      placeholder: newFieldPlaceholder.trim(),
      required: newFieldRequired,
      active: true,
    };
    setDraft((prev) => ({
      ...prev,
      customFields: [...prev.customFields, nextField],
    }));
    setNewFieldLabel('');
    setNewFieldPlaceholder('');
    setNewFieldRequired(false);
  };

  const renderOptionsManager = <
    T extends RiceOption | GarnishOption | AccompanimentOption,
  >(
    kind: 'arroz' | 'guarnicao' | 'acompanhamentos',
    items: T[],
    updateList: (next: T[]) => void
  ) => (
    <div className="space-y-4">
      <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-2.5 text-xs">
        <p className="font-bold uppercase text-[#2D1C15] flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-[#3E482A]" />
          <span>Adicionar Nova Opção</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={newOptName}
            onChange={(e) => setNewOptName(e.target.value)}
            placeholder="Nome da opção *"
            className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
          />
          <input
            type="text"
            value={newOptDesc}
            onChange={(e) => setNewOptDesc(e.target.value)}
            placeholder="Descrição curta (opcional)"
            className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newOptEmoji}
              onChange={(e) => setNewOptEmoji(e.target.value)}
              placeholder="Emoji"
              className="w-16 px-2 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-center text-[#2D1C15]"
            />
            <label className="px-2.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA] font-bold cursor-pointer inline-flex items-center gap-1">
              <Upload className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Foto</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleUploadOptionImage(e.target.files?.[0], setNewOptImage)
                }
              />
            </label>
            <button
              type="button"
              onClick={() => handleAddOption(kind)}
              className="btn-quiet-primary flex-1 px-3 py-2 font-brand-sans text-xs uppercase"
            >
              Adicionar
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((opt, idx) => (
          <div
            key={opt.id}
            className="bg-[#F8F2EA]/70 border border-[#2D1C15]/12 rounded-xl p-3 space-y-2 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {opt.image ? (
                  <img
                    src={opt.image}
                    alt={opt.name}
                    loading="lazy"
                    decoding="async"
                    className="w-10 h-10 rounded-lg object-cover border border-[#2D1C15]/15"
                  />
                ) : (
                  <span className="w-10 h-10 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/12 flex items-center justify-center text-xl">
                    {opt.emoji}
                  </span>
                )}
                <span className="font-bold text-[#2D1C15]">{opt.name}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <label className="px-2 py-1 rounded bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA] font-bold cursor-pointer inline-flex items-center gap-1 text-[10px]">
                  <Camera className="w-3 h-3 text-[#3E482A]" />
                  <span>Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadOptionImage(e.target.files?.[0], (url) => {
                        const copy = [...items];
                        copy[idx] = { ...opt, image: url };
                        updateList(copy);
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const copy = [...items];
                    copy[idx] = { ...opt, active: opt.active === false };
                    updateList(copy);
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${
                    opt.active !== false
                      ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                      : 'bg-red-50 border-red-300 text-red-700'
                  }`}
                >
                  {opt.active !== false ? 'Ativo' : 'Pausado'}
                </button>
                {confirmDeleteKey === `${kind}-${opt.id}` ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(null)}
                      className="px-2 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[10px] font-bold text-[#2D1C15]"
                    >
                      Não
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateList(items.filter((_, i) => i !== idx));
                        setConfirmDeleteKey(null);
                      }}
                      className="px-2 py-1 rounded-[3px] bg-red-600 text-white text-[10px] font-bold"
                    >
                      Apagar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteKey(`${kind}-${opt.id}`)}
                    className="p-1.5 rounded-[3px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                    aria-label={`Excluir ${opt.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={opt.name}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...opt, name: e.target.value };
                  updateList(copy);
                }}
                placeholder="Nome"
                className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
              />
              <input
                type="text"
                value={opt.description || ''}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...opt, description: e.target.value };
                  updateList(copy);
                }}
                placeholder="Descrição exibida ao cliente"
                className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 font-brand-sans">
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-brand-impact text-xl text-[#2D1C15] tracking-wide uppercase flex items-center gap-2">
              <LayoutTemplate className="w-5 h-5 text-[#3E482A]" />
              <span>Editor Total do Site (Títulos, Itens & Campos)</span>
            </h2>
            <p className="text-xs text-[#6B4D3E]">
              Somente o Administrador pode adicionar, editar ou excluir títulos, frases, opções do prato e campos do checkout.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:min-w-[340px]">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="w-full min-h-[44px] px-3 py-2 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE4D3] border border-[#2D1C15]/15 text-[#2D1C15] font-bold text-xs uppercase inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar Padrões</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveCms()}
              className="btn-quiet-primary w-full min-h-[44px] px-4 py-2 font-brand-sans text-xs uppercase inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{saving ? 'Publicando...' : 'Publicar Alterações'}</span>
            </button>
          </div>
        </div>

        {msg && (
          <div className="bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] rounded-xl px-3.5 py-2 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        {/* Symmetrical CMS Sub-Tabs Grid (6 items -> 2x3 mobile, 3x2 desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
          {(
            [
              ['loja', 'Capa, Loja & PIX', <LayoutTemplate className="w-4 h-4 shrink-0" />],
              ['textos', 'Títulos & Letreiros', <Edit3 className="w-4 h-4 shrink-0" />],
              ['arroz', `Arroz (${draft.riceOptions.length})`, null],
              ['guarnicao', `Guarnição (${draft.garnishOptions.length})`, null],
              [
                'acompanhamentos',
                `Acompanhamentos (${draft.accompanimentOptions.length})`,
                null,
              ],
              [
                'campos',
                `Campos Extras (${draft.customFields.length})`,
                <FilePlus2 className="w-4 h-4 shrink-0" />,
              ],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`w-full min-w-0 min-h-[44px] px-3 py-2 rounded-[3px] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-colors ${
                subTab === id
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FBF7F0] border-[#2D1C15]/16 text-[#2D1C15] hover:bg-[#EFE7DC]'
              }`}
            >
              {icon}
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* SUBTAB 0: Foto de Capa da Tela Inicial + Dados Cadastrais da Loja & PIX */}
      {subTab === 'loja' && (
        <div className="space-y-4">
          {/* Galeria de Capas da Tela Inicial (1 Ativa + Grade Simétrica 4 Opções) */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#3E482A]" />
                  <span>Foto de Capa da Tela Inicial</span>
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Escolha qual foto oficial aparece na entrada do app. A troca é publicada na hora para todos os clientes.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] text-[11px] font-bold uppercase tracking-wider">
                Ativa: {activeCover.shortLabel}
              </span>
            </div>

            {/* Destaque da Capa Ativa */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center p-3 rounded-xl bg-[#FBF7F0] border border-[#3E482A]/28">
              <button
                type="button"
                onClick={() => setZoomCover(activeCover)}
                className="md:col-span-5 block w-full rounded-[10px] overflow-hidden border border-[#2D1C15]/12 group text-left"
                title="Toque para ampliar a foto"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#EFE8DC]">
                  <img
                    src={activeCover.src}
                    alt={activeCover.alt}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
              </button>
              <div className="md:col-span-7 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Em exibição na tela inicial</span>
                </span>
                <h4 className="font-brand-header-title font-bold text-base sm:text-lg text-[#2D1C15] leading-snug">
                  {activeCover.title}
                </h4>
                <p className="text-xs text-[#4F362B] leading-relaxed">
                  {activeCover.description}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setZoomCover(activeCover)}
                    className="min-h-[36px] px-3 rounded-[4px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider transition-colors"
                  >
                    Ampliar foto
                  </button>
                </div>
              </div>
            </div>

            {/* Outras 4 Capas Disponíveis (Grade Simétrica 2x2 / 4x1) */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                Outras 4 capas prontas para alternar
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {otherCovers.map((cover) => (
                  <div
                    key={cover.id}
                    className="flex flex-col rounded-xl bg-[#FBF7F0] border border-[#2D1C15]/12 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setZoomCover(cover)}
                      className="block w-full aspect-[16/9] overflow-hidden bg-[#EFE8DC] group"
                      title={`Ampliar ${cover.title}`}
                    >
                      <img
                        src={cover.src}
                        alt={cover.alt}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                      />
                    </button>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-0.5">
                        <p className="font-bold text-xs text-[#2D1C15] leading-tight">
                          {cover.title}
                        </p>
                        <p className="text-[11px] text-[#6B4D3E] leading-snug line-clamp-2">
                          {cover.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSelectPresentationCover(cover.id)}
                        className="w-full min-h-[38px] px-2.5 rounded-[4px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider transition-all"
                      >
                        {saving ? 'Aplicando...' : 'Usar esta capa'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card: Fundo da Vitrine (Toalhas Caipira, Lisas & Texturas · R$ 0) */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#3E482A]" />
                  <span>Fundo da Vitrine — Toalhas &amp; Texturas (R$ 0)</span>
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Troque o fundo de todas as telas da vitrine em 1 toque sem pesar o app nem gastar créditos. Ideal para datas festivas (ex.: Toalha Caipira Mostarda).
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#3E482A]/10 border border-[#3E482A]/20 text-[11px] font-extrabold text-[#3E482A]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Ativo: {activeBackdrop.shortLabel}</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {BACKDROP_TEMPLATES.map((tpl) => {
                const isSelected = activeBackdrop.id === tpl.id;
                const categoryBadge =
                  tpl.category === 'quadriculada'
                    ? 'Quadriculada'
                    : tpl.category === 'lisa'
                      ? 'Toalha Lisa'
                      : 'Textura';
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSelectStorefrontBackdrop(tpl.id)}
                    className={`group flex flex-col rounded-xl overflow-hidden border text-left transition-all active:scale-[0.985] disabled:opacity-60 ${
                      isSelected
                        ? 'border-[#3E482A] ring-2 ring-[#3E482A]/35 bg-[#FBF7F0] shadow-xs'
                        : 'border-[#2D1C15]/14 hover:border-[#2D1C15]/35 bg-[#FFFFFF]'
                    }`}
                  >
                    <div
                      className="w-full h-14 relative border-b border-[#2D1C15]/10"
                      style={getBackdropCssStyle(tpl.id, 'swatch')}
                    >
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-[4px] bg-[#2D1C15]/80 text-[#FAF6EA] text-[9px] font-extrabold uppercase tracking-wider">
                        {categoryBadge}
                      </span>
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center shadow-xs">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2 space-y-0.5">
                      <p className="font-bold text-xs text-[#2D1C15] leading-tight truncate">
                        {tpl.label}
                      </p>
                      <p className="text-[10px] text-[#6B4D3E] leading-snug line-clamp-2">
                        {tpl.hint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {storeSettings && (
            <StoreProfileAndPixForm
              storeSettings={storeSettings}
              currentUser={currentUser}
            />
          )}

          {/* Modal de Visualização Ampliada da Foto de Capa */}
          {zoomCover && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Visualizar capa ${zoomCover.title}`}
              className="fixed inset-0 z-50 bg-[#2D1C15]/75 backdrop-blur-xs p-4 flex items-center justify-center"
              onClick={() => setZoomCover(null)}
            >
              <div
                className="relative w-full max-w-[760px] max-h-[92dvh] flex flex-col rounded-2xl bg-[#FAF6EA] border border-[#2D1C15]/18 overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setZoomCover(null)}
                  aria-label="Fechar visualização ampliada da capa"
                  className="absolute top-3 right-3 z-10 min-h-[40px] min-w-[40px] bg-transparent text-[#FAF6EA] hover:text-[#F0B41E] drop-shadow flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="overflow-y-auto flex-1">
                  <div className="aspect-[16/9] w-full bg-[#2D1C15]">
                    <img
                      src={zoomCover.src}
                      alt={zoomCover.alt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-brand-header-title font-bold text-base text-[#2D1C15]">
                        {zoomCover.title}
                      </h4>
                      <p className="text-xs text-[#4F362B] mt-0.5">
                        {zoomCover.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {zoomCover.id !== activeCover.id && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={async () => {
                            await handleSelectPresentationCover(zoomCover.id);
                            setZoomCover(null);
                          }}
                          className="min-h-[40px] px-4 rounded-[4px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider"
                        >
                          Usar esta capa
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setZoomCover(null)}
                        className="min-h-[38px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] text-xs font-bold uppercase tracking-wider transition-colors"
                      >
                        Fechar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'textos' && (
        <div className="space-y-4">
          <SubsectionJumpBar
            title="Visão panorâmica dos textos do site"
            items={[
              ...SECTION_TEXT_FIELDS.map((group, idx) => ({
                id: `cms-text-group-${idx}`,
                label: group.group,
                count: group.fields.length,
              })),
              { id: 'cms-letreiros-config', label: 'Letreiros & Agendamento' },
              { id: 'cms-letreiros-frases', label: 'Frases dos Letreiros' },
            ]}
            onSelect={(id) => {
              if (id.startsWith('cms-text-group-')) {
                const idxNum = Number(id.replace('cms-text-group-', ''));
                if (!Number.isNaN(idxNum)) {
                  setOpenTextGroups((prev) => ({ ...prev, [idxNum]: true }));
                }
              }
              window.setTimeout(() => {
                document.getElementById(id)?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }, 40);
            }}
            rightActions={
              <div className="flex items-center gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={handleExpandAllTextGroups}
                  className="min-h-[36px] bg-transparent text-[#3E482A] hover:underline underline-offset-4 font-semibold"
                >
                  Abrir todos
                </button>
                <span className="text-[#2D1C15]/25" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleCollapseAllTextGroups}
                  className="min-h-[36px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] font-semibold transition-colors"
                >
                  Recolher todos
                </button>
              </div>
            }
          />
          {SECTION_TEXT_FIELDS.map((group, idx) => {
            const expanded = Boolean(openTextGroups[idx]);
            return (
              <div
                key={group.group}
                id={`cms-text-group-${idx}`}
                className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl overflow-hidden shadow-[0_2px_8px_rgba(45,28,21,0.03)] scroll-mt-4"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setOpenTextGroups((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className={`w-full min-h-[54px] px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                    expanded
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FBF7F0] text-[#2D1C15] hover:bg-[#EFE7DC]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-brand-impact text-base sm:text-lg uppercase tracking-wider">
                      {group.group}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-[2px] text-xs font-semibold tabular-nums ${
                        expanded
                          ? 'bg-[#FFFFFF]/20 text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#6B4D3E]'
                      }`}
                    >
                      {group.fields.length} campos
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase shrink-0">
                    <span className="hidden sm:inline">
                      {expanded ? 'Recolher' : 'Abrir campos'}
                    </span>
                    {expanded ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </span>
                </button>

                {expanded && (
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                    {group.fields.map((f) => (
                      <div key={f.key}>
                        <label className="block text-xs font-bold text-[#6B4D3E] mb-1.5">
                          {f.label}
                        </label>
                        <input
                          type="text"
                          value={String(draft.sections[f.key] ?? '')}
                          onChange={(e) => updateSectionField(f.key, e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Marquee Visibility Toggle + Automated Promotional Schedule */}
          <div
            id="cms-letreiros-config"
            className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)] scroll-mt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-brand-impact text-base text-[#2D1C15] uppercase">
                  Exibição dos Letreiros Deslizantes
                </h3>
                <p className="font-brand-sans text-xs text-[#6B4D3E] mt-0.5">
                  Quando desativado, as barras de letreiro superior e inferior não aparecem na tela.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(draft.sections.showMarquees)}
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    sections: {
                      ...p.sections,
                      showMarquees: !p.sections.showMarquees,
                    },
                  }))
                }
                className={`min-h-[42px] px-5 rounded-lg font-brand-sans text-xs font-bold uppercase tracking-wider transition-colors ${
                  draft.sections.showMarquees
                    ? 'bg-[#3E482A] text-[#FAF6EA] shadow-xs'
                    : 'bg-[#F8F1E7] border border-[#2D1C15]/15 text-[#4F362B]'
                }`}
              >
                {draft.sections.showMarquees ? 'Ativado' : 'Desativado'}
              </button>
            </div>

            {/* Automated Promo Schedule (e.g., Sexta da Feijoada) */}
            <div className="pt-3 border-t border-[#2D1C15]/10 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-brand-sans font-extrabold text-[#2D1C15] uppercase">
                    Agendamento Automático Promocional
                  </p>
                  <p className="font-brand-sans text-[11px] text-[#6B4D3E]">
                    Ativa e desativa o letreiro sozinho nos dias e horários escolhidos (ex.: sexta de feijoada).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(draft.sections.marqueeSchedule?.enabled)}
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      sections: {
                        ...p.sections,
                        marqueeSchedule: {
                          enabled: !p.sections.marqueeSchedule?.enabled,
                          daysOfWeek: p.sections.marqueeSchedule?.daysOfWeek ?? [5],
                          startTime: p.sections.marqueeSchedule?.startTime ?? '10:00',
                          endTime: p.sections.marqueeSchedule?.endTime ?? '15:00',
                          promoPhrase:
                            p.sections.marqueeSchedule?.promoPhrase ??
                            'Hoje tem Feijoada Completa no capricho!',
                        },
                      },
                    }))
                  }
                  className={`min-h-[36px] px-4 rounded-lg font-brand-sans text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    draft.sections.marqueeSchedule?.enabled
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#F8F1E7] border border-[#2D1C15]/15 text-[#4F362B]'
                  }`}
                >
                  {draft.sections.marqueeSchedule?.enabled ? 'Agendado' : 'Desligado'}
                </button>
              </div>

              {draft.sections.marqueeSchedule?.enabled && (
                <div className="space-y-2.5 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3">
                  <div>
                    <span className="block font-bold text-[#2D1C15] mb-1.5">
                      Dias da Semana:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 1, label: 'Seg' },
                        { id: 2, label: 'Ter' },
                        { id: 3, label: 'Qua' },
                        { id: 4, label: 'Qui' },
                        { id: 5, label: 'Sex' },
                        { id: 6, label: 'Sáb' },
                        { id: 0, label: 'Dom' },
                      ].map((day) => {
                        const selected = (
                          draft.sections.marqueeSchedule?.daysOfWeek ?? [5]
                        ).includes(day.id);
                        return (
                          <button
                            key={day.id}
                            type="button"
                            onClick={() =>
                              setDraft((p) => {
                                const current = p.sections.marqueeSchedule?.daysOfWeek ?? [5];
                                const nextDays = current.includes(day.id)
                                  ? current.filter((d) => d !== day.id)
                                  : [...current, day.id];
                                return {
                                  ...p,
                                  sections: {
                                    ...p.sections,
                                    marqueeSchedule: {
                                      ...(p.sections.marqueeSchedule ?? {
                                        enabled: true,
                                        daysOfWeek: [5],
                                        startTime: '10:00',
                                        endTime: '15:00',
                                      }),
                                      daysOfWeek: nextDays,
                                    },
                                  },
                                };
                              })
                            }
                            className={`px-2.5 py-1.5 font-bold uppercase text-[11px] border transition-colors ${
                              selected
                                ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                : 'bg-[#FFFFFF] text-[#4F362B] border-[#2D1C15]/20'
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="block font-bold text-[#6B4D3E] mb-1">Início:</span>
                      <input
                        type="time"
                        value={draft.sections.marqueeSchedule?.startTime ?? '10:00'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            sections: {
                              ...p.sections,
                              marqueeSchedule: {
                                ...(p.sections.marqueeSchedule ?? {
                                  enabled: true,
                                  daysOfWeek: [5],
                                  startTime: '10:00',
                                  endTime: '15:00',
                                }),
                                startTime: e.target.value,
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                      />
                    </label>
                    <label className="block">
                      <span className="block font-bold text-[#6B4D3E] mb-1">Fim:</span>
                      <input
                        type="time"
                        value={draft.sections.marqueeSchedule?.endTime ?? '15:00'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            sections: {
                              ...p.sections,
                              marqueeSchedule: {
                                ...(p.sections.marqueeSchedule ?? {
                                  enabled: true,
                                  daysOfWeek: [5],
                                  startTime: '10:00',
                                  endTime: '15:00',
                                }),
                                endTime: e.target.value,
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="block font-bold text-[#6B4D3E] mb-1">
                      Frase promocional em destaque (opcional):
                    </span>
                    <input
                      type="text"
                      value={draft.sections.marqueeSchedule?.promoPhrase ?? ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          sections: {
                            ...p.sections,
                            marqueeSchedule: {
                              ...(p.sections.marqueeSchedule ?? {
                                enabled: true,
                                daysOfWeek: [5],
                                startTime: '10:00',
                                endTime: '15:00',
                              }),
                              promoPhrase: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Ex: Hoje tem Feijoada Completa no capricho!"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Top & Bottom Marquee Phrases */}
          <div
            id="cms-letreiros-frases"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 scroll-mt-4"
          >
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2.5 text-xs shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
              <h3 className="font-brand-impact text-base text-[#2D1C15] uppercase">
                Letreiro Superior (Faixa Escura)
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTopPhrase}
                  onChange={(e) => setNewTopPhrase(e.target.value)}
                  placeholder="Nova frase do letreiro..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newTopPhrase.trim()) return;
                    setDraft((p) => ({
                      ...p,
                      sections: {
                        ...p.sections,
                        topMarqueePhrases: [
                          ...p.sections.topMarqueePhrases,
                          newTopPhrase.trim(),
                        ],
                      },
                    }));
                    setNewTopPhrase('');
                  }}
                  className="btn-quiet-primary px-3 py-2 font-brand-sans text-xs uppercase"
                >
                  Adicionar
                </button>
              </div>
              <div className="space-y-1.5">
                {draft.sections.topMarqueePhrases.map((phrase, idx) => (
                  <div key={`${idx}-${phrase}`} className="flex gap-1.5">
                    <input
                      type="text"
                      value={phrase}
                      onChange={(e) => {
                        const copy = [...draft.sections.topMarqueePhrases];
                        copy[idx] = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          sections: { ...p.sections, topMarqueePhrases: copy },
                        }));
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]"
                    />
                    {confirmDeleteKey === `top-${idx}` ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[10px] font-bold text-[#2D1C15]"
                        >
                          Não
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft((p) => ({
                              ...p,
                              sections: {
                                ...p.sections,
                                topMarqueePhrases:
                                  p.sections.topMarqueePhrases.filter(
                                    (_, i) => i !== idx
                                  ),
                              },
                            }));
                            setConfirmDeleteKey(null);
                          }}
                          className="px-2 py-1 rounded-[3px] bg-red-600 text-white text-[10px] font-bold"
                        >
                          Apagar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`top-${idx}`)}
                        aria-label={`Remover frase superior ${idx + 1}`}
                        className="p-1.5 rounded-[3px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2.5 text-xs shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
              <h3 className="font-brand-impact text-base text-[#2D1C15] uppercase">
                Letreiro Inferior (Apresentação)
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBottomPhrase}
                  onChange={(e) => setNewBottomPhrase(e.target.value)}
                  placeholder="Nova frase do rodapé..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBottomPhrase.trim()) return;
                    setDraft((p) => ({
                      ...p,
                      sections: {
                        ...p.sections,
                        bottomMarqueePhrases: [
                          ...p.sections.bottomMarqueePhrases,
                          newBottomPhrase.trim(),
                        ],
                      },
                    }));
                    setNewBottomPhrase('');
                  }}
                  className="btn-quiet-primary px-3 py-2 font-brand-sans text-xs uppercase"
                >
                  Adicionar
                </button>
              </div>
              <div className="space-y-1.5">
                {draft.sections.bottomMarqueePhrases.map((phrase, idx) => (
                  <div key={`${idx}-${phrase}`} className="flex gap-1.5">
                    <input
                      type="text"
                      value={phrase}
                      onChange={(e) => {
                        const copy = [...draft.sections.bottomMarqueePhrases];
                        copy[idx] = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          sections: { ...p.sections, bottomMarqueePhrases: copy },
                        }));
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]"
                    />
                    {confirmDeleteKey === `bottom-${idx}` ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[10px] font-bold text-[#2D1C15]"
                        >
                          Não
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft((p) => ({
                              ...p,
                              sections: {
                                ...p.sections,
                                bottomMarqueePhrases:
                                  p.sections.bottomMarqueePhrases.filter(
                                    (_, i) => i !== idx
                                  ),
                              },
                            }));
                            setConfirmDeleteKey(null);
                          }}
                          className="px-2 py-1 rounded-[3px] bg-red-600 text-white text-[10px] font-bold"
                        >
                          Apagar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`bottom-${idx}`)}
                        aria-label={`Remover frase inferior ${idx + 1}`}
                        className="p-1.5 rounded-[3px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'arroz' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          {renderOptionsManager('arroz', draft.riceOptions, (next) =>
            setDraft((p) => ({ ...p, riceOptions: next }))
          )}
        </div>
      )}

      {subTab === 'guarnicao' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          {renderOptionsManager('guarnicao', draft.garnishOptions, (next) =>
            setDraft((p) => ({ ...p, garnishOptions: next }))
          )}
        </div>
      )}

      {subTab === 'acompanhamentos' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          {renderOptionsManager(
            'acompanhamentos',
            draft.accompanimentOptions,
            (next) => setDraft((p) => ({ ...p, accompanimentOptions: next }))
          )}
        </div>
      )}

      {subTab === 'campos' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)] text-xs">
          <form
            onSubmit={handleAddCustomField}
            className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-2.5"
          >
            <p className="font-bold uppercase text-[#2D1C15] flex items-center gap-1.5">
              <FilePlus2 className="w-4 h-4 text-[#3E482A]" />
              <span>Novo Campo Personalizado no Checkout</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="Rótulo (ex: CPF na Nota) *"
                className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
              />
              <input
                type="text"
                value={newFieldPlaceholder}
                onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                placeholder="Texto de exemplo..."
                className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
              />
              <select
                value={newFieldStep}
                onChange={(e) =>
                  setNewFieldStep(e.target.value as 'dados' | 'atendimento')
                }
                className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
              >
                <option value="dados">Etapa: Dados do Cliente</option>
                <option value="atendimento">Etapa: Atendimento/Entrega</option>
              </select>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 cursor-pointer text-[#2D1C15]">
                  <input
                    type="checkbox"
                    checked={newFieldRequired}
                    onChange={(e) => setNewFieldRequired(e.target.checked)}
                    className="accent-[#3E482A]"
                  />
                  <span>Obrigatório</span>
                </label>
                <button
                  type="submit"
                  className="btn-quiet-primary flex-1 py-2 px-3 font-brand-sans text-xs uppercase"
                >
                  Criar
                </button>
              </div>
            </div>
          </form>

          {draft.customFields.length === 0 ? (
            <p className="text-center text-[#6B4D3E] py-4">
              Nenhum campo extra criado ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {draft.customFields.map((field, idx) => (
                <div
                  key={field.id}
                  className="bg-[#F8F2EA]/70 border border-[#2D1C15]/12 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex-1 min-w-[200px] grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => {
                        const copy = [...draft.customFields];
                        copy[idx] = { ...field, label: e.target.value };
                        setDraft((p) => ({ ...p, customFields: copy }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                    />
                    <input
                      type="text"
                      value={field.placeholder}
                      onChange={(e) => {
                        const copy = [...draft.customFields];
                        copy[idx] = { ...field, placeholder: e.target.value };
                        setDraft((p) => ({ ...p, customFields: copy }));
                      }}
                      placeholder="Placeholder"
                      className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const copy = [...draft.customFields];
                        copy[idx] = { ...field, required: !field.required };
                        setDraft((p) => ({ ...p, customFields: copy }));
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${
                        field.required
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#6B4D3E]'
                      }`}
                    >
                      {field.required ? 'Obrigatório' : 'Opcional'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const copy = [...draft.customFields];
                        copy[idx] = { ...field, active: !field.active };
                        setDraft((p) => ({ ...p, customFields: copy }));
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${
                        field.active
                          ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                          : 'bg-red-50 border-red-300 text-red-700'
                      }`}
                    >
                      {field.active ? 'Ativo' : 'Oculto'}
                    </button>
                    {confirmDeleteKey === `field-${field.id}` ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[10px] font-bold text-[#2D1C15]"
                        >
                          Não
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft((p) => ({
                              ...p,
                              customFields: p.customFields.filter(
                                (_, i) => i !== idx
                              ),
                            }));
                            setConfirmDeleteKey(null);
                          }}
                          className="px-2 py-1 rounded-[3px] bg-red-600 text-white text-[10px] font-bold"
                        >
                          Apagar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`field-${field.id}`)}
                        aria-label={`Excluir campo ${field.label}`}
                        className="p-1.5 rounded-[3px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

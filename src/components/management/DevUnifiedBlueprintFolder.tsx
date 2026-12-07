import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Database,
  Download,
  FileText,
  FolderKanban,
  Palette,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { RichDocumentViewer } from './RichDocumentViewer';
import {
  PortableListExportModal,
  type PortableListExportPayload,
} from './PortableListExportModal';

export interface UnifiedSpecItem {
  name: string;
  detail: string;
  techOrFormat: string;
}

export interface UnifiedSpecSection {
  id: string;
  title: string;
  subtitle: string;
  items: UnifiedSpecItem[];
}

export interface UnifiedBlueprintPayload {
  masterPrompt: string;
  addressKitPrompt: string;
  checkoutFlowPrompt: string;
  specSections: UnifiedSpecSection[];
  fullSpecText: string;
  developerDossierMd: string;
  saasContractMd: string;
}

export type BlueprintLayerId =
  | 'comandos'
  | 'stack'
  | 'visual'
  | 'entidades'
  | 'dossie';

interface DevUnifiedBlueprintFolderProps {
  ipBlueprint: UnifiedBlueprintPayload | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  copiedId: string | null;
  onCopyText: (id: string, text: string, label: string) => void | Promise<void>;
  onDownloadTextFile: (filename: string, content: string, mime?: string) => void;
  developerBrand: string;
  initialLayer?: BlueprintLayerId;
}

type CommandSubTab = 'geral' | 'enderecos' | 'checkout';
type DossierSubTab = 'dossie' | 'contrato' | 'tudo';

const LAYER_META: Array<{
  id: BlueprintLayerId;
  step: string;
  label: string;
  shortDesc: string;
  activeClass: string;
  inactiveBorder: string;
  inactiveIcon: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'comandos',
    step: '01',
    label: 'Comandos & Kits',
    shortDesc: 'Mestre + Endereços + Pedido',
    activeClass: 'bg-[#B84A27] border-[#B84A27] text-[#FAF6EA]',
    inactiveBorder: 'border-l-[4px] border-l-[#B84A27] hover:bg-[#FDF1EC]',
    inactiveIcon: 'text-[#B84A27]',
    icon: <BookOpen className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'stack',
    step: '02',
    label: 'Stack & APIs',
    shortDesc: 'Tecnologias, servidor e build',
    activeClass: 'bg-[#B7791F] border-[#B7791F] text-[#FAF6EA]',
    inactiveBorder: 'border-l-[4px] border-l-[#B7791F] hover:bg-[#FDF7E4]',
    inactiveIcon: 'text-[#B7791F]',
    icon: <Cpu className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'visual',
    step: '03',
    label: 'Layout, Cores & Mídia',
    shortDesc: 'Escandinavo, fontes e fotos',
    activeClass: 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]',
    inactiveBorder: 'border-l-[4px] border-l-[#3E482A] hover:bg-[#EFF5EC]',
    inactiveIcon: 'text-[#3E482A]',
    icon: <Palette className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'entidades',
    step: '04',
    label: 'Entidades & Automações',
    shortDesc: '25 coleções e fluxos ao vivo',
    activeClass: 'bg-[#6B3FA0] border-[#6B3FA0] text-[#FAF6EA]',
    inactiveBorder: 'border-l-[4px] border-l-[#6B3FA0] hover:bg-[#F5F0FA]',
    inactiveIcon: 'text-[#6B3FA0]',
    icon: <Database className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'dossie',
    step: '05',
    label: 'Dossiê & Tudo em 1',
    shortDesc: 'Manual, contrato e pacote único',
    activeClass: 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]',
    inactiveBorder: 'border-l-[4px] border-l-[#2D1C15] hover:bg-[#F5EDE3]',
    inactiveIcon: 'text-[#2D1C15]',
    icon: <FileText className="w-4 h-4 shrink-0" />,
  },
];

function extractHexCodes(text: string): string[] {
  const matches = text.match(/#[0-9A-Fa-f]{6}\b/g);
  if (!matches) return [];
  return Array.from(new Set(matches)).slice(0, 5);
}

function formatSpecSectionsToText(sections: UnifiedSpecSection[]): string {
  return sections
    .map((sec) => {
      const header = `## ${sec.title}\n${sec.subtitle}\n`;
      const body = sec.items
        .map((item) => `- **${item.name}** [${item.techOrFormat}]: ${item.detail}`)
        .join('\n');
      return `${header}${body}`;
    })
    .join('\n\n');
}

export const DevUnifiedBlueprintFolder: React.FC<DevUnifiedBlueprintFolderProps> = ({
  ipBlueprint,
  isLoading,
  error,
  onRetry,
  copiedId,
  onCopyText,
  onDownloadTextFile,
  developerBrand,
  initialLayer = 'comandos',
}) => {
  const [activeLayer, setActiveLayer] = useState<BlueprintLayerId>(initialLayer);
  const [commandSubTab, setCommandSubTab] = useState<CommandSubTab>('geral');
  const [dossierSubTab, setDossierSubTab] = useState<DossierSubTab>('tudo');
  const [folderQuery, setFolderQuery] = useState('');
  const [openVisualSectionId, setOpenVisualSectionId] = useState<string>('cores');
  const [openEntitySectionId, setOpenEntitySectionId] = useState<string>('entidades');
  const [exportPayload, setExportPayload] = useState<PortableListExportPayload | null>(null);

  const dateStamp = new Date().toISOString().slice(0, 10);

  const unifiedAllInOneMarkdown = useMemo(() => {
    if (!ipBlueprint) return '';
    return [
      `# PASTA MESTRA COMPLETA — FAROFA SUBURBANA × ${developerBrand.toUpperCase()} (${dateStamp})`,
      '',
      '> Documento unificado contendo literalmente toda a arquitetura: Comando Mestre, Kits Reutilizáveis, Stack & APIs, Layout & Cores, 25 Entidades, Automações, Dossiê Técnico e Contrato SaaS.',
      '',
      '---',
      '',
      ipBlueprint.masterPrompt,
      '',
      '---',
      '',
      '# INVENTÁRIO TÉCNICO COMPLETO (7 PILARES PROGRESSIVOS)',
      '',
      ipBlueprint.fullSpecText,
      '',
      '---',
      '',
      '# KIT REUTILIZÁVEL 01 — ENDEREÇOS, BAIRROS & ESTILO',
      '',
      ipBlueprint.addressKitPrompt,
      '',
      '---',
      '',
      '# KIT REUTILIZÁVEL 02 — FLUXO FINALIZAR PEDIDO & PIX',
      '',
      ipBlueprint.checkoutFlowPrompt,
      '',
      '---',
      '',
      '# DOSSIÊ TÉCNICO COMPLETO J9 TEK',
      '',
      ipBlueprint.developerDossierMd,
      '',
      '---',
      '',
      '# CONTRATO & REPASSE SAAS',
      '',
      ipBlueprint.saasContractMd,
    ].join('\n');
  }, [ipBlueprint, developerBrand, dateStamp]);

  const sectionsById = useMemo(() => {
    const map = new Map<string, UnifiedSpecSection>();
    for (const sec of ipBlueprint?.specSections || []) {
      map.set(sec.id, sec);
    }
    return map;
  }, [ipBlueprint]);

  const stackSections = useMemo(
    () => (['stack'].map((id) => sectionsById.get(id)).filter(Boolean) as UnifiedSpecSection[]),
    [sectionsById]
  );

  const visualSections = useMemo(
    () =>
      (['cores', 'tipografia', 'medidas', 'arquivos']
        .map((id) => sectionsById.get(id))
        .filter(Boolean) as UnifiedSpecSection[]),
    [sectionsById]
  );

  const entitySections = useMemo(
    () =>
      (['entidades', 'mecanismos']
        .map((id) => sectionsById.get(id))
        .filter(Boolean) as UnifiedSpecSection[]),
    [sectionsById]
  );

  const searchResults = useMemo(() => {
    const q = folderQuery.trim().toLowerCase();
    if (!q || !ipBlueprint) return [];
    const results: Array<{
      sectionTitle: string;
      item: UnifiedSpecItem;
    }> = [];
    for (const sec of ipBlueprint.specSections) {
      for (const item of sec.items) {
        const hay = `${sec.title} ${sec.subtitle} ${item.name} ${item.detail} ${item.techOrFormat}`.toLowerCase();
        if (hay.includes(q)) {
          results.push({ sectionTitle: sec.title, item });
        }
      }
    }
    return results;
  }, [folderQuery, ipBlueprint]);

  const openPortableExport = (title: string, subtitle: string, text: string) => {
    setExportPayload({
      defaultTitle: title,
      subtitle,
      source: 'texto',
      plainText: text,
      whatsAppText: text,
    });
  };

  if (isLoading) {
    return (
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-xs font-bold text-[#6B4D3E]">
        Carregando Pasta Mestra protegida no servidor {developerBrand}...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-red-900">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 min-h-[40px] rounded-lg bg-[#2D1C15] text-[#F0B41E] text-xs font-extrabold uppercase"
        >
          Tentar Novamente
        </button>
      </div>
    );
  }

  if (!ipBlueprint) {
    return (
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-xs font-semibold text-[#6B4D3E]">
        Conteúdo da Pasta Mestra indisponível no momento.
      </div>
    );
  }

  const activeCommandConfig =
    commandSubTab === 'enderecos'
      ? {
          copyId: 'folder-cmd-enderecos',
          title: '01.2 · Kit Endereços, Bairros & Estilo Escandinavo',
          copyLabel: 'Kit Endereços & Estilo',
          fileName: `kit-enderecos-estilo-j9-${dateStamp}.md`,
          content: ipBlueprint.addressKitPrompt,
        }
      : commandSubTab === 'checkout'
        ? {
            copyId: 'folder-cmd-checkout',
            title: '01.3 · Kit Fluxo Finalizar Pedido & PIX',
            copyLabel: 'Kit Fluxo Finalizar Pedido',
            fileName: `kit-finalizar-pedido-j9-${dateStamp}.md`,
            content: ipBlueprint.checkoutFlowPrompt,
          }
        : {
            copyId: 'folder-cmd-mestre',
            title: '01.1 · Comando Mestre Definitivo (v8.4.0-j9)',
            copyLabel: 'Comando Mestre Definitivo',
            fileName: `comando-mestre-farofa-j9-${dateStamp}.md`,
            content: ipBlueprint.masterPrompt,
          };

  const activeDossierConfig =
    dossierSubTab === 'dossie'
      ? {
          copyId: 'folder-doc-dossie',
          title: '05.1 · Dossiê Técnico Completo J9 tek',
          copyLabel: 'Dossiê Técnico J9',
          fileName: `dossie-tecnico-j9-${dateStamp}.md`,
          content: ipBlueprint.developerDossierMd,
        }
      : dossierSubTab === 'contrato'
        ? {
            copyId: 'folder-doc-contrato',
            title: '05.2 · Contrato & Checklist de Repasse SaaS',
            copyLabel: 'Contrato SaaS J9',
            fileName: `contrato-saas-j9-${dateStamp}.md`,
            content: ipBlueprint.saasContractMd,
          }
        : {
            copyId: 'folder-doc-allinone',
            title: '05.3 · Pacote Completo Unificado (Tudo em 1 Arquivo)',
            copyLabel: 'Pasta Mestra Completa (Tudo em 1)',
            fileName: `pasta-mestra-completa-farofa-j9-${dateStamp}.md`,
            content: unifiedAllInOneMarkdown,
          };

  const renderSpecCards = (section: UnifiedSpecSection) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {section.items.map((item) => {
        const hexes = extractHexCodes(item.techOrFormat + ' ' + item.detail);
        const itemCopyId = `spec-item-${section.id}-${item.name}`;
        const itemText = `${item.name} [${item.techOrFormat}]\n${item.detail}`;
        return (
          <div
            key={item.name}
            className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-xl p-3 flex flex-col justify-between gap-2"
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-extrabold text-[#2D1C15] leading-snug break-words">
                  {item.name}
                </h4>
                <button
                  type="button"
                  onClick={() => void onCopyText(itemCopyId, itemText, item.name)}
                  title={`Copiar ${item.name}`}
                  aria-label={`Copiar ${item.name}`}
                  className="min-h-[28px] px-2 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/12 hover:bg-[#EFE6D8] text-[#4F362B] text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  {copiedId === itemCopyId ? (
                    <>
                      <Check className="w-3 h-3 text-[#3E482A]" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] font-mono text-[10px] font-bold break-all">
                  {item.techOrFormat}
                </span>
                {hexes.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    {hexes.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="w-3.5 h-3.5 rounded-[3px] border border-[#2D1C15]/25 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                )}
              </div>

              <p className="text-[11.5px] text-[#4F362B] leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-3.5 font-brand-sans">
      {/* Unified Folder Header: 1 Clear Title + All-in-One Actions */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#F6F1FA] border border-[#6B3FA0]/25 text-[#6B3FA0] flex items-center justify-center shrink-0">
            <FolderKanban className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15] leading-snug break-words">
              Pasta Mestra Unificada · Comandos, Stack, Layout &amp; 25 Entidades
            </h2>
            <p className="text-[11.5px] text-[#6B4D3E] leading-snug mt-0.5">
              Hierarquia intuitiva progressiva em 5 camadas · protegido no servidor {developerBrand}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              void onCopyText(
                'folder-all-in-one-top',
                unifiedAllInOneMarkdown,
                'Pasta Mestra Completa (Tudo em 1)'
              )
            }
            className="min-h-[40px] px-3.5 rounded-lg bg-[#2D1C15] hover:bg-[#3E271E] text-[#F0B41E] text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            {copiedId === 'folder-all-in-one-top' ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Copy className="w-4 h-4 shrink-0" />
            )}
            <span>{copiedId === 'folder-all-in-one-top' ? 'Tudo Copiado!' : 'Copiar Tudo'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              openPortableExport(
                `Pasta Mestra Farofa Suburbana — ${developerBrand}`,
                'Comandos, Stack, Layout, 25 Entidades, Automações e Dossiê',
                unifiedAllInOneMarkdown
              )
            }
            className="min-h-[40px] px-3.5 rounded-lg bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>Exportar Pasta</span>
          </button>
        </div>
      </div>

      {/* Instant Folder Search across all 7 architectural pillars */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={folderQuery}
          onChange={(e) => setFolderQuery(e.target.value)}
          placeholder="Buscar em toda a Pasta Mestra (ex: pix, firestore, tailwind, h-03, calculadora, insumos, 80mm, pwa)..."
          className="w-full min-h-[42px] pl-10 pr-10 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
        />
        {folderQuery.trim() && (
          <button
            type="button"
            onClick={() => setFolderQuery('')}
            aria-label="Limpar busca da Pasta Mestra"
            className="w-8 h-8 rounded-lg text-[#6B4D3E] hover:text-[#2D1C15] absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live Search Results Mode */}
      {folderQuery.trim() ? (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Resultados na Pasta Mestra ({searchResults.length})
            </p>
            <button
              type="button"
              onClick={() => setFolderQuery('')}
              className="text-xs font-bold text-[#3E482A] hover:underline"
            >
              Voltar às 5 camadas
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="text-xs text-[#6B4D3E] py-3">
              Nenhum item encontrado para &ldquo;{folderQuery}&rdquo;. Tente palavras como &ldquo;pix&rdquo;, &ldquo;cor&rdquo;, &ldquo;firestore&rdquo;, &ldquo;insumos&rdquo; ou &ldquo;80mm&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {searchResults.map(({ sectionTitle, item }) => {
                const copyKey = `search-${sectionTitle}-${item.name}`;
                return (
                  <div
                    key={copyKey}
                    className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-xl p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                          {sectionTitle}
                        </span>
                        <h4 className="text-xs font-extrabold text-[#2D1C15] leading-snug break-words">
                          {item.name}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void onCopyText(
                            copyKey,
                            `${item.name} [${item.techOrFormat}]\n${item.detail}`,
                            item.name
                          )
                        }
                        className="min-h-[28px] px-2 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/12 text-[10.5px] font-bold text-[#4F362B] inline-flex items-center gap-1 shrink-0"
                      >
                        {copiedId === copyKey ? (
                          <Check className="w-3 h-3 text-[#3E482A]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === copyKey ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                    <span className="inline-block px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] font-mono text-[10px] font-bold">
                      {item.techOrFormat}
                    </span>
                    <p className="text-[11.5px] text-[#4F362B] leading-relaxed">{item.detail}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Progressive 5-Layer Navigation Strip (Zero truncation, symmetrical heights) */}
          <div
            role="tablist"
            aria-label="Camadas progressivas da Pasta Mestra"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
          >
            {LAYER_META.map((layer) => {
              const active = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveLayer(layer.id)}
                  className={`h-full min-h-[58px] px-2.5 py-2 rounded-lg border text-left flex items-start gap-2 transition-colors ${
                    active
                      ? layer.activeClass
                      : `bg-[#FFFFFF] border-[#2D1C15]/14 text-[#2D1C15] ${layer.inactiveBorder}`
                  }`}
                >
                  <span className={`mt-0.5 shrink-0 ${active ? 'text-current' : layer.inactiveIcon}`}>
                    {layer.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold leading-snug break-words">
                      <span className="font-price tabular-nums opacity-75 mr-1">{layer.step}</span>
                      {layer.label}
                    </p>
                    <p
                      className={`text-[10.5px] leading-snug mt-0.5 ${
                        active ? 'opacity-85' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {layer.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* LAYER 01: COMANDOS & KITS */}
          {activeLayer === 'comandos' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F2EAE0]/80 border border-[#2D1C15]/10">
                {(
                  [
                    { id: 'geral', label: '01.1 · Comando Mestre Geral (v8.4)' },
                    { id: 'enderecos', label: '01.2 · Kit Endereços & Estilo' },
                    { id: 'checkout', label: '01.3 · Kit Finalizar Pedido' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setCommandSubTab(sub.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold leading-snug text-center transition-colors ${
                      commandSubTab === sub.id
                        ? 'bg-[#2D1C15] text-[#F0B41E] shadow-xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/70 hover:text-[#2D1C15]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15] leading-snug break-words">
                    {activeCommandConfig.title}
                  </h3>
                  <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                    Pronto para copiar e colar em qualquer chat ou novo projeto.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void onCopyText(
                        activeCommandConfig.copyId,
                        activeCommandConfig.content,
                        activeCommandConfig.copyLabel
                      )
                    }
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#2D1C15] hover:bg-[#3E271E] text-[#F0B41E] text-xs font-extrabold uppercase inline-flex items-center gap-1.5"
                  >
                    {copiedId === activeCommandConfig.copyId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === activeCommandConfig.copyId ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDownloadTextFile(activeCommandConfig.fileName, activeCommandConfig.content)
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#F0E6D6] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-extrabold uppercase inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>.MD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPortableExport(
                        activeCommandConfig.copyLabel,
                        `Farofa Suburbana · ${developerBrand}`,
                        activeCommandConfig.content
                      )
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[#EEF3EB] hover:bg-[#E1ECE0] border border-[#3E482A]/25 text-[#3E482A] text-xs font-extrabold uppercase inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp / DOC</span>
                  </button>
                </div>
              </div>

              <RichDocumentViewer
                markdown={activeCommandConfig.content}
                allowRawToggle
                emptyMessage="Comando indisponível no momento."
              />
            </div>
          )}

          {/* LAYER 02: STACK & APIS */}
          {activeLayer === 'stack' && (
            <div className="space-y-3">
              {stackSections.map((sec) => {
                const secText = formatSpecSectionsToText([sec]);
                return (
                  <div
                    key={sec.id}
                    className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15]">
                          {sec.title}
                        </h3>
                        <p className="text-[11px] text-[#6B4D3E] mt-0.5">{sec.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onCopyText('copy-layer-stack', secText, sec.title)}
                        className="min-h-[36px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/14 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        {copiedId === 'copy-layer-stack' ? (
                          <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                        )}
                        <span>{copiedId === 'copy-layer-stack' ? 'Copiado!' : 'Copiar Camada'}</span>
                      </button>
                    </div>
                    {renderSpecCards(sec)}
                  </div>
                );
              })}
            </div>
          )}

          {/* LAYER 03: LAYOUT, CORES, TIPOGRAFIA & MÍDIA */}
          {activeLayer === 'visual' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs font-bold text-[#4F362B]">
                  Toque em qualquer subcamada visual para expandir (padrão 80% Escandinavo / 20% Editorial):
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void onCopyText(
                      'copy-layer-visual',
                      formatSpecSectionsToText(visualSections),
                      'Layout, Cores, Tipografia e Mídia'
                    )
                  }
                  className="min-h-[34px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/14 hover:bg-[#FAF6EA] text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {copiedId === 'copy-layer-visual' ? (
                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                  )}
                  <span>{copiedId === 'copy-layer-visual' ? 'Copiado!' : 'Copiar Tudo Visual'}</span>
                </button>
              </div>

              {visualSections.map((sec) => {
                const isOpen = openVisualSectionId === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`bg-[#FFFFFF] border rounded-xl overflow-hidden transition-colors ${
                      isOpen ? 'border-[#3E482A]/35' : 'border-[#2D1C15]/12'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenVisualSectionId(isOpen ? '' : sec.id)}
                      className="w-full min-h-[50px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#FAF6EA] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15] leading-snug break-words">
                            {sec.title}
                          </h3>
                          <span className="font-price tabular-nums text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[#FAF6EA] border border-[#2D1C15]/12 text-[#4F362B]">
                            {sec.items.length} itens
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
                          {sec.subtitle}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#4F362B] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#2D1C15]/10">
                        {renderSpecCards(sec)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* LAYER 04: 25 ENTIDADES & AUTOMAÇÕES */}
          {activeLayer === 'entidades' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs font-bold text-[#4F362B]">
                  Mapa completo das 25 coleções Firestore e todas as automações operacionais:
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void onCopyText(
                      'copy-layer-entidades',
                      formatSpecSectionsToText(entitySections),
                      '25 Entidades e Automações'
                    )
                  }
                  className="min-h-[34px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/14 hover:bg-[#FAF6EA] text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {copiedId === 'copy-layer-entidades' ? (
                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                  )}
                  <span>
                    {copiedId === 'copy-layer-entidades' ? 'Copiado!' : 'Copiar Entidades & Fluxos'}
                  </span>
                </button>
              </div>

              {entitySections.map((sec) => {
                const isOpen = openEntitySectionId === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`bg-[#FFFFFF] border rounded-xl overflow-hidden transition-colors ${
                      isOpen ? 'border-[#6B3FA0]/35' : 'border-[#2D1C15]/12'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenEntitySectionId(isOpen ? '' : sec.id)}
                      className="w-full min-h-[50px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#FAF6EA] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15] leading-snug break-words">
                            {sec.title}
                          </h3>
                          <span className="font-price tabular-nums text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[#F6F1FA] border border-[#6B3FA0]/20 text-[#5A328B]">
                            {sec.items.length} blocos
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
                          {sec.subtitle}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#4F362B] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#2D1C15]/10">
                        {renderSpecCards(sec)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* LAYER 05: DOSSIÊ, CONTRATO & PACOTE COMPLETO TUDO EM 1 */}
          {activeLayer === 'dossie' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F2EAE0]/80 border border-[#2D1C15]/10">
                {(
                  [
                    { id: 'tudo', label: '05.3 · Pacote Completo (Tudo em 1)' },
                    { id: 'dossie', label: '05.1 · Dossiê Técnico J9' },
                    { id: 'contrato', label: '05.2 · Contrato & Repasse SaaS' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setDossierSubTab(sub.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold leading-snug text-center transition-colors ${
                      dossierSubTab === sub.id
                        ? 'bg-[#2D1C15] text-[#F0B41E] shadow-xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/70 hover:text-[#2D1C15]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15] leading-snug break-words">
                    {activeDossierConfig.title}
                  </h3>
                  <p className="text-[11px] text-[#6B4D3E] mt-0.5">
                    Expresse literalmente tudo do projeto em 1 único documento portátil.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void onCopyText(
                        activeDossierConfig.copyId,
                        activeDossierConfig.content,
                        activeDossierConfig.copyLabel
                      )
                    }
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#2D1C15] hover:bg-[#3E271E] text-[#F0B41E] text-xs font-extrabold uppercase inline-flex items-center gap-1.5"
                  >
                    {copiedId === activeDossierConfig.copyId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === activeDossierConfig.copyId ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDownloadTextFile(activeDossierConfig.fileName, activeDossierConfig.content)
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#F0E6D6] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-extrabold uppercase inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>.MD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPortableExport(
                        activeDossierConfig.copyLabel,
                        `Farofa Suburbana · ${developerBrand}`,
                        activeDossierConfig.content
                      )
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[#EEF3EB] hover:bg-[#E1ECE0] border border-[#3E482A]/25 text-[#3E482A] text-xs font-extrabold uppercase inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp / DOC</span>
                  </button>
                </div>
              </div>

              <RichDocumentViewer
                markdown={activeDossierConfig.content}
                allowRawToggle
                emptyMessage="Documento indisponível no momento."
              />
            </div>
          )}
        </>
      )}

      <PortableListExportModal
        isOpen={Boolean(exportPayload)}
        payload={exportPayload}
        onClose={() => setExportPayload(null)}
      />
    </div>
  );
};

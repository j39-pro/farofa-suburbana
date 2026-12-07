import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Copy,
  Download,
  ExternalLink,
  Images,
  Pencil,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { MenuItemRecord, PratoDiaSchedule } from '../../types/order';

const UnifiedMediaGallery = lazy(() =>
  import('./UnifiedMediaGallery').then((m) => ({
    default: m.UnifiedMediaGallery,
  }))
);
import {
  BEVERAGE_ITEMS,
  DISH_OPTIONS,
  PORTION_ITEMS,
  buildSeedMenuItems,
  formatBRL,
} from '../../data/catalog';
import {
  isBeverageCutout,
  resolveBeverageImage,
  resolveGenericBeverageName,
} from '../../data/beverageImages';
import { DEFAULT_FRIDAY_FEIJOADA_SCHEDULE } from '../../services/firestoreService';

type CatalogFilterTab = 'bebida' | 'prato' | 'porcao' | 'todos';

interface DevCatalogCardsGalleryProps {
  menuItems?: MenuItemRecord[];
  pratoDiaSchedules?: PratoDiaSchedule[];
  onEnterStorefrontEdit?: () => void;
  onOpenManagement?: () => void;
}

const BEVERAGE_GROUP_LABELS: Record<string, { label: string; order: number }> = {
  'latas-350ml': { label: 'Latas 350 ml', order: 1 },
  'garrafas-2l': { label: 'Garrafas 2 Litros', order: 2 },
  'sucos-500ml': { label: 'Sucos 500 ml', order: 3 },
  'outras-bebidas': { label: 'Outras Bebidas', order: 4 },
};

const PORTION_GROUP_LABELS: Record<string, { label: string; order: number }> = {
  proteinas: { label: 'Proteínas Avulsas', order: 1 },
  fritas: { label: 'Guarnições & Saladas', order: 2 },
  adicionais: { label: 'Adicionais', order: 3 },
};

const DISH_GROUP_LABELS: Record<string, { label: string; order: number }> = {
  'prato-do-dia': { label: 'Prato do Dia', order: 1 },
  bovino: { label: 'Bovinos', order: 2 },
  frango: { label: 'Frango', order: 3 },
  peixe: { label: 'Peixe', order: 4 },
  outro: { label: 'Outros Pratos', order: 5 },
};

function resolveItemSubLabel(item: MenuItemRecord): string {
  const key = (item.subCategory || '').trim().toLowerCase();
  if (item.category === 'bebida') {
    return BEVERAGE_GROUP_LABELS[key]?.label || 'Bebidas';
  }
  if (item.category === 'porcao') {
    return PORTION_GROUP_LABELS[key]?.label || 'Porções & Adicionais';
  }
  return DISH_GROUP_LABELS[key]?.label || 'Pratos Principais';
}

function resolveDisplayImage(item: MenuItemRecord): string {
  if (item.category === 'bebida') {
    return resolveBeverageImage(item.id, item.subCategory, item.image, item.name);
  }
  return item.image;
}

function resolveDisplayName(item: MenuItemRecord): string {
  if (item.category === 'bebida') {
    return resolveGenericBeverageName(item.id, item.name) || item.name;
  }
  return item.name;
}

export const DevCatalogCardsGallery: React.FC<DevCatalogCardsGalleryProps> = ({
  menuItems,
  pratoDiaSchedules,
  onEnterStorefrontEdit,
  onOpenManagement,
}) => {
  const [portalMode, setPortalMode] = useState<'cards' | 'galeria'>('cards');
  const [activeCategory, setActiveCategory] = useState<CatalogFilterTab>('bebida');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<{
    name: string;
    price: number;
    image: string;
    subLabel: string;
    description?: string;
    isCutout: boolean;
    id: string;
    promoBadge?: string;
  } | null>(null);

  // Merge live Firestore items with canonical catalog defaults so every drink/dish/portion is always present
  const resolvedItems = useMemo<MenuItemRecord[]>(() => {
    const seed = buildSeedMenuItems();
    const live = Array.isArray(menuItems) && menuItems.length > 0 ? menuItems : [];
    const byId = new Map<string, MenuItemRecord>();
    for (const s of seed) {
      byId.set(s.id, s);
    }
    for (const item of live) {
      byId.set(item.id, {
        ...item,
        name: resolveDisplayName(item),
        image: resolveDisplayImage(item),
      });
    }
    return Array.from(byId.values()).sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }, [menuItems]);

  const fridayFeijoadaSchedule = useMemo<PratoDiaSchedule>(() => {
    const matched = (pratoDiaSchedules || []).find(
      (s) =>
        s.id === DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id ||
        (s.title.toLowerCase().includes('feijoada') && s.daysOfWeek.includes(5))
    );
    return matched || DEFAULT_FRIDAY_FEIJOADA_SCHEDULE;
  }, [pratoDiaSchedules]);

  const counts = useMemo(() => {
    let bebidas = 0;
    let pratos = 0;
    let porcoes = 0;
    for (const item of resolvedItems) {
      if (item.category === 'bebida') bebidas += 1;
      else if (item.category === 'prato') pratos += 1;
      else porcoes += 1;
    }
    return {
      bebida: bebidas,
      prato: pratos,
      porcao: porcoes,
      todos: resolvedItems.length,
    };
  }, [resolvedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    return resolvedItems.filter((item) => {
      if (activeCategory !== 'todos' && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = `${item.name} ${item.description || ''} ${item.id} ${resolveItemSubLabel(item)} ${formatBRL(item.price)} ${item.promoBadge || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [resolvedItems, activeCategory, searchQuery]);

  // Group beverages by subcategory when viewing Bebidas for crystal-clear reading
  const groupedSections = useMemo(() => {
    if (activeCategory === 'bebida') {
      const map = new Map<string, MenuItemRecord[]>();
      for (const item of filteredItems) {
        const key = (item.subCategory || 'outras-bebidas').toLowerCase();
        const arr = map.get(key) || [];
        arr.push(item);
        map.set(key, arr);
      }
      return Array.from(map.entries())
        .sort(
          (a, b) =>
            (BEVERAGE_GROUP_LABELS[a[0]]?.order ?? 99) -
            (BEVERAGE_GROUP_LABELS[b[0]]?.order ?? 99)
        )
        .map(([key, items]) => ({
          id: key,
          title: BEVERAGE_GROUP_LABELS[key]?.label || 'Outras Bebidas',
          items,
        }));
    }

    if (activeCategory === 'porcao') {
      const map = new Map<string, MenuItemRecord[]>();
      for (const item of filteredItems) {
        const key = (item.subCategory || 'adicionais').toLowerCase();
        const arr = map.get(key) || [];
        arr.push(item);
        map.set(key, arr);
      }
      return Array.from(map.entries())
        .sort(
          (a, b) =>
            (PORTION_GROUP_LABELS[a[0]]?.order ?? 99) -
            (PORTION_GROUP_LABELS[b[0]]?.order ?? 99)
        )
        .map(([key, items]) => ({
          id: key,
          title: PORTION_GROUP_LABELS[key]?.label || 'Porções & Adicionais',
          items,
        }));
    }

    if (activeCategory === 'prato') {
      return [
        {
          id: 'pratos-vitrine',
          title: 'Pratos da Vitrine (Almoço)',
          items: filteredItems,
        },
      ];
    }

    // Todos
    const beverages = filteredItems.filter((i) => i.category === 'bebida');
    const dishes = filteredItems.filter((i) => i.category === 'prato');
    const portions = filteredItems.filter((i) => i.category === 'porcao');
    return [
      { id: 'all-bebidas', title: `Bebidas (${beverages.length})`, items: beverages },
      { id: 'all-pratos', title: `Pratos Principais (${dishes.length})`, items: dishes },
      {
        id: 'all-porcoes',
        title: `Porções & Adicionais (${portions.length})`,
        items: portions,
      },
    ].filter((sec) => sec.items.length > 0);
  }, [activeCategory, filteredItems]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyInventoryMarkdown = () => {
    const lines: string[] = [
      '# CATÁLOGO COMPLETO — FAROFA SUBURBANA (NOMES, VALORES E FOTOS)',
      '',
      '## BEBIDAS',
    ];
    for (const item of resolvedItems.filter((i) => i.category === 'bebida')) {
      lines.push(
        `- ${item.name} | ${formatBRL(item.price)} | ${resolveItemSubLabel(item)} | ${item.active ? 'Ativo' : 'Pausado'} | Foto: ${item.image}`
      );
    }
    lines.push('', '## PRATOS PRINCIPAIS');
    for (const item of resolvedItems.filter((i) => i.category === 'prato')) {
      lines.push(
        `- ${item.name} | ${formatBRL(item.price)} | ${item.description || '—'} | ${item.active ? 'Ativo' : 'Pausado'} | Foto: ${item.image}`
      );
    }
    lines.push(
      `- [PRÉ-AGENDADO TODAS AS SEXTAS] ${fridayFeijoadaSchedule.title} | ${formatBRL(fridayFeijoadaSchedule.price)} | ${fridayFeijoadaSchedule.description} | Foto: ${fridayFeijoadaSchedule.image}`
    );
    lines.push('', '## PORÇÕES & ADICIONAIS');
    for (const item of resolvedItems.filter((i) => i.category === 'porcao')) {
      lines.push(
        `- ${item.name} | ${formatBRL(item.price)} | ${resolveItemSubLabel(item)} | ${item.active ? 'Ativo' : 'Pausado'} | Foto: ${item.image}`
      );
    }
    void handleCopy('copy-all-catalog', lines.join('\n'));
  };

  const handleDownloadImage = (
    src: string,
    fileSlug: string,
    _isCutout = false
  ) => {
    const cleanSrc = src.trim();
    if (!cleanSrc) return;
    const ext = cleanSrc.split('?')[0].endsWith('.png')
      ? 'png'
      : cleanSrc.split('?')[0].endsWith('.jpg') || cleanSrc.split('?')[0].endsWith('.jpeg')
        ? 'jpg'
        : 'webp';
    const a = document.createElement('a');
    a.href = cleanSrc;
    a.download = `${fileSlug}.${ext}`;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filterButtons: { id: CatalogFilterTab; label: string; count: number }[] = [
    { id: 'bebida', label: 'Bebidas', count: counts.bebida },
    { id: 'prato', label: 'Pratos', count: counts.prato },
    { id: 'porcao', label: 'Porções', count: counts.porcao },
    { id: 'todos', label: 'Todos', count: counts.todos },
  ];

  const isLiveCloudCatalog = Boolean(menuItems && menuItems.length > 0);

  return (
    <div className="space-y-4">
      {/* Symmetrical 2-Button Mode Switch: Inventário de Cards | Galeria Oficial Completa */}
      <div
        role="tablist"
        aria-label="Modo de visualização do acervo DEV"
        className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#EFE6D8] border border-[#2D1C15]/12"
      >
        <button
          type="button"
          role="tab"
          aria-selected={portalMode === 'cards'}
          onClick={() => setPortalMode('cards')}
          className={`min-h-[40px] px-3 rounded-[6px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            portalMode === 'cards'
              ? 'bg-[#2D1C15] text-[#FAF6EA]'
              : 'text-[#2D1C15]/80 hover:bg-[#FFFFFF]/75'
          }`}
        >
          <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Cards &amp; Valores</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={portalMode === 'galeria'}
          onClick={() => setPortalMode('galeria')}
          className={`min-h-[40px] px-3 rounded-[6px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            portalMode === 'galeria'
              ? 'bg-[#2D1C15] text-[#FAF6EA]'
              : 'text-[#2D1C15]/80 hover:bg-[#FFFFFF]/75'
          }`}
        >
          <Images className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Galeria Completa</span>
        </button>
      </div>

      {portalMode === 'galeria' ? (
        <Suspense
          fallback={
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-xs text-[#6B4D3E]">
              Carregando Galeria Oficial...
            </div>
          }
        >
          <UnifiedMediaGallery
            menuItems={menuItems}
            pratoDiaSchedules={pratoDiaSchedules}
            onEnterStorefrontEdit={onEnterStorefrontEdit}
            onOpenManagement={onOpenManagement}
          />
        </Suspense>
      ) : (
        <>
      {/* Compact Header & Primary Action */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
              <UtensilsCrossed className="w-4 h-4 shrink-0" />
              <span>Inventário Visual de Cards, Fotos, Nomes e Valores</span>
            </p>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              {isLiveCloudCatalog
                ? 'Sincronizado em tempo real com o cardápio ativo da vitrine'
                : 'Base oficial sincronizada do catálogo'}{' '}
              · <strong className="text-[#2D1C15] tabular-nums">{counts.bebida}</strong> bebidas,{' '}
              <strong className="text-[#2D1C15] tabular-nums">{counts.prato}</strong> pratos (+ Feijoada das Sextas) e{' '}
              <strong className="text-[#2D1C15] tabular-nums">{counts.porcao}</strong> porções/adicionais.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyInventoryMarkdown}
              className="min-h-[38px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedId === 'copy-all-catalog' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Lista Copiada</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>Copiar Inventário</span>
                </>
              )}
            </button>
            {onEnterStorefrontEdit && (
              <button
                type="button"
                onClick={onEnterStorefrontEdit}
                className="min-h-[38px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/18 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>Editar na Vitrine</span>
              </button>
            )}
            {onOpenManagement && (
              <button
                type="button"
                onClick={onOpenManagement}
                className="min-h-[38px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/18 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>Cardápio ADM</span>
              </button>
            )}
          </div>
        </div>

        {/* Symmetrical 4-Column Category Selector + Search */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {filterButtons.map((btn) => {
            const active = activeCategory === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setActiveCategory(btn.id)}
                className={`min-h-[42px] px-3 rounded-[4px] border text-xs font-bold uppercase tracking-wider flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                <span className="truncate">{btn.label}</span>
                <span
                  className={`font-price tabular-nums text-[11px] font-extrabold ${
                    active ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar por nome, bebida, sabor, categoria ou preço (ex: coca, 2 litros, suco, guaravita, R$ 7,00)..."
            className="w-full min-h-[42px] pl-9 pr-9 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none focus:border-[#3E482A]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="w-8 h-8 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Recurring Friday Feijoada Spotlight when viewing Pratos or Todos */}
      {(activeCategory === 'prato' || activeCategory === 'todos') &&
        (!searchQuery.trim() ||
          `${fridayFeijoadaSchedule.title} ${fridayFeijoadaSchedule.description} sexta feijoada`
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())) && (
          <div className="bg-[#FFFFFF] border border-[#3E482A]/30 rounded-xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#2D1C15]/10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>Prato do Dia Pré-Agendado · Todas as Sextas-Feiras</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] font-price tabular-nums">
                {formatBRL(fridayFeijoadaSchedule.price)}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() =>
                  setLightboxItem({
                    id: fridayFeijoadaSchedule.id,
                    name: fridayFeijoadaSchedule.title,
                    price: fridayFeijoadaSchedule.price,
                    image: fridayFeijoadaSchedule.image,
                    subLabel: 'Pré-agendado · Todas as Sextas-feiras',
                    description: fridayFeijoadaSchedule.description,
                    isCutout: false,
                    promoBadge: fridayFeijoadaSchedule.promoBadge,
                  })
                }
                className="w-28 h-28 shrink-0 bg-[#FAF6EA] border border-[#2D1C15]/14 overflow-hidden cursor-zoom-in"
                title="Ampliar foto"
              >
                <img
                  src={fridayFeijoadaSchedule.image}
                  alt={fridayFeijoadaSchedule.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
              <div className="min-w-0 flex-1 space-y-1">
                {fridayFeijoadaSchedule.promoBadge && (
                  <span className="inline-block px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-bold uppercase tracking-wider">
                    {fridayFeijoadaSchedule.promoBadge}
                  </span>
                )}
                <p className="text-sm font-extrabold uppercase tracking-wide text-[#2D1C15]">
                  {fridayFeijoadaSchedule.title}
                </p>
                <p className="text-xs text-[#4F362B] leading-relaxed">
                  {fridayFeijoadaSchedule.description}
                </p>
                <p className="text-[11px] font-mono text-[#6B4D3E] break-all">
                  ID: {fridayFeijoadaSchedule.id} · Regra: Semanal (Sextas) · Foto:{' '}
                  {fridayFeijoadaSchedule.image}
                </p>
              </div>
              <div className="flex sm:flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadImage(fridayFeijoadaSchedule.image, 'feijoada-completa-sexta')
                  }
                  className="min-h-[36px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Baixar Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      fridayFeijoadaSchedule.id,
                      `${fridayFeijoadaSchedule.title} — ${formatBRL(fridayFeijoadaSchedule.price)}\n${fridayFeijoadaSchedule.description}\nFoto: ${fridayFeijoadaSchedule.image}`
                    )
                  }
                  className="min-h-[36px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#F8F2EA] text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                >
                  {copiedId === fridayFeijoadaSchedule.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Grouped Visual Cards Grid (Natural Page Flow, Zero Scroll Traps) */}
      {groupedSections.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center space-y-1">
          <p className="text-sm font-bold text-[#2D1C15]">
            Nenhum card encontrado para &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-xs text-[#6B4D3E]">
            Tente outro termo ou troque o filtro de categoria acima.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map((group) => (
            <section
              key={group.id}
              className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                  {group.title}
                </h4>
                <span className="text-[11px] font-bold text-[#6B4D3E] font-price tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'card' : 'cards'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {group.items.map((item) => {
                  const isBev = item.category === 'bebida';
                  const cutout =
                    isBev && isBeverageCutout(item.id, item.subCategory, item.name);
                  const subLabel = resolveItemSubLabel(item);
                  const imageSrc = resolveDisplayImage(item);
                  const displayName = resolveDisplayName(item);

                  return (
                    <article
                      key={item.id}
                      className={`border rounded-lg overflow-hidden flex flex-col justify-between transition-colors ${
                        item.active
                          ? 'bg-[#FFFFFF] border-[#2D1C15]/14'
                          : 'bg-[#F8F2EA]/70 border-[#2D1C15]/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-stretch gap-3 p-3">
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxItem({
                              id: item.id,
                              name: displayName,
                              price: item.price,
                              image: imageSrc,
                              subLabel,
                              description: item.description,
                              isCutout: cutout,
                              promoBadge: item.promoBadge,
                            })
                          }
                          className={`relative w-[96px] h-[96px] sm:w-[104px] sm:h-[104px] shrink-0 border border-[#2D1C15]/12 overflow-hidden cursor-zoom-in ${
                            cutout ? 'bg-[#FFFFFF] p-1.5' : 'bg-[#FAF6EA]'
                          }`}
                          title={`Ampliar foto de ${displayName}`}
                        >
                          <img
                            src={imageSrc}
                            alt={displayName}
                            className={`w-full h-full ${
                              cutout ? 'object-contain' : 'object-cover'
                            }`}
                            loading="lazy"
                          />
                        </button>

                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] truncate">
                                {subLabel}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                  item.active ? 'text-[#3E482A]' : 'text-[#B91C1C]'
                                }`}
                              >
                                {item.active ? 'Ativo' : 'Pausado'}
                              </span>
                            </div>

                            {item.promoBadge && (
                              <span className="inline-block px-1.5 py-0.5 rounded-[3px] bg-[#2D1C15] text-[#F0B41E] text-[9.5px] font-bold uppercase tracking-wider">
                                {item.promoBadge}
                              </span>
                            )}

                            <h5 className="text-xs sm:text-[13px] font-extrabold uppercase tracking-wide text-[#2D1C15] leading-snug">
                              {displayName}
                            </h5>

                            {item.description && (
                              <p className="text-[11px] text-[#4F362B] leading-snug">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-[#2D1C15]/8">
                            <span className="font-price tabular-nums text-sm font-extrabold text-[#2D1C15]">
                              {formatBRL(item.price)}
                            </span>
                            <span className="text-[10px] font-mono text-[#6B4D3E] truncate">
                              {item.id}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 border-t border-[#2D1C15]/10 bg-[#FAF6EA]/60">
                        <button
                          type="button"
                          onClick={() => void handleDownloadImage(imageSrc, item.id, cutout)}
                          className="min-h-[36px] px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] hover:bg-[#EFE7DC] inline-flex items-center justify-center gap-1.5 border-r border-[#2D1C15]/10 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                          <span>Foto</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              item.id,
                              `${displayName} — ${formatBRL(item.price)} (${subLabel})\nID: ${item.id}\nFoto: ${imageSrc}`
                            )
                          }
                          className="min-h-[36px] px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] hover:bg-[#EFE7DC] inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Compact Reference Summary Footer */}
      <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4F362B]">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span>
            Padrão oficial: {BEVERAGE_ITEMS.length} bebidas sem rótulo comercial,{' '}
            {DISH_OPTIONS.length} pratos principais + Feijoada toda sexta e {PORTION_ITEMS.length}{' '}
            porções/adicionais.
          </span>
        </span>
        <span className="font-mono text-[10.5px] text-[#6B4D3E]">
          resolveBeverageImage · catalog.ts
        </span>
      </div>

      {/* Clean Full-Photo Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="w-full max-w-md bg-[#FAF6EA] border border-[#2D1C15]/20 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#2D1C15]/12 bg-[#FFFFFF]">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  {lightboxItem.subLabel}
                </p>
                <p className="text-sm font-extrabold uppercase tracking-wide text-[#2D1C15] truncate">
                  {lightboxItem.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Fechar visualização"
                className="w-9 h-9 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] flex items-center justify-center text-[#2D1C15] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`relative w-full aspect-square flex items-center justify-center overflow-hidden ${
                lightboxItem.isCutout ? 'bg-[#FFFFFF] p-6' : 'bg-[#22140E]'
              }`}
            >
              <img
                src={lightboxItem.image}
                alt={lightboxItem.name}
                className={`w-full h-full ${
                  lightboxItem.isCutout ? 'object-contain' : 'object-cover'
                }`}
              />
            </div>

            <div className="p-4 space-y-2.5 bg-[#FFFFFF] border-t border-[#2D1C15]/12">
              <div className="flex items-center justify-between gap-2">
                <span className="font-price tabular-nums text-lg font-extrabold text-[#2D1C15]">
                  {formatBRL(lightboxItem.price)}
                </span>
                {lightboxItem.promoBadge && (
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-bold uppercase tracking-wider">
                    {lightboxItem.promoBadge}
                  </span>
                )}
              </div>
              {lightboxItem.description && (
                <p className="text-xs text-[#4F362B] leading-relaxed">
                  {lightboxItem.description}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void handleDownloadImage(
                      lightboxItem.image,
                      lightboxItem.id,
                      lightboxItem.isCutout
                    )
                  }
                  className="min-h-[40px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Baixar Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      `lb-${lightboxItem.id}`,
                      `${lightboxItem.name} — ${formatBRL(lightboxItem.price)}\nFoto: ${lightboxItem.image}`
                    )
                  }
                  className="min-h-[40px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/18 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                >
                  {copiedId === `lb-${lightboxItem.id}` ? (
                    <>
                      <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                      <span>Copiar Dados</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};

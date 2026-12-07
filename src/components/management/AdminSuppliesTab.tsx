import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRightLeft,
  Bell,
  BellOff,
  Bookmark,
  Building2,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  FileDown,
  MessageCircle,
  Minus,
  MoreHorizontal,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CnpjPurchasingGuideCard } from './CnpjPurchasingGuideCard';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import {
  PortableListExportModal,
  PortableListExportPayload,
  SupplierWhatsAppGroup,
} from './PortableListExportModal';
import {
  SavedPortableList,
  deleteSavedPortableList,
  loadSavedPortableLists,
} from '../../utils/portableListExport';
import { StoreSettings, SupplyCategory, SupplyItem } from '../../types/order';
import { formatBRL } from '../../data/catalog';
import {
  SUPPLY_CATEGORY_LABELS,
  SUPPLY_CATEGORY_ORDER,
  SUPPLY_SUBGROUPS_BY_CATEGORY,
  isSupplyBelowMin,
  loadSupplyMinAlertsEnabled,
  saveSupplyMinAlertsEnabled,
} from '../../data/suppliesCatalog';
import {
  deleteSupplyItem,
  saveSupplyItem,
  seedDefaultSuppliesIfEmpty,
  updateSupplyStock,
} from '../../services/firestoreService';
import {
  SUPPLY_UNIT_GROUPS,
  convertUnitPrice,
  convertUnitQuantity,
  findUnitDefinition,
  formatSupplyQty,
  getAutomaticConversionFactor,
  getConvertibleFamilyUnits,
  getQuickTargetUnits,
  getSuggestedManualEquivalence,
  normalizeUnitKey,
  roundSupplyNumber,
} from '../../utils/supplyUnits';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface AdminSuppliesTabProps {
  supplyItems: SupplyItem[];
  isLoading?: boolean;
  storeSettings?: StoreSettings;
  isAdmin: boolean;
  monthlyOrderCount?: number;
}

const SupplyListSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Carregando insumos"
    className="space-y-2.5 animate-pulse"
  >
    {[0, 1, 2].map((groupIdx) => (
      <div
        key={groupIdx}
        className="border border-[#2D1C15]/10 rounded-lg overflow-hidden bg-[#FFFFFF]"
      >
        <div className="min-h-[40px] px-3 py-2 bg-[#FAF6EA]/70 border-b border-[#2D1C15]/8 flex items-center justify-between">
          <div className="h-3.5 w-32 rounded bg-[#E7DFD1]" />
          <div className="h-3 w-10 rounded bg-[#EFEAE0]" />
        </div>
        <div className="divide-y divide-[#2D1C15]/8 px-3">
          {Array.from({ length: groupIdx === 0 ? 5 : 3 }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="min-h-[38px] py-2 flex items-center justify-between gap-3"
            >
              <div className="h-3.5 w-44 sm:w-64 rounded bg-[#EFEAE0]" />
              <div className="flex items-center gap-2 shrink-0">
                <div className="h-7 w-24 rounded bg-[#F3EFE6]" />
                <div className="h-7 w-7 rounded bg-[#F3EFE6]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

type ViewOrderMode = 'grouped' | 'alphabetical';

interface SupplyFormDraft {
  name: string;
  category: SupplyCategory;
  subGroup: string;
  unit: string;
  currentStockStr: string;
  minStockEnabled: boolean;
  minStockStr: string;
  supplier: string;
  lastPriceStr: string;
  notes: string;
}

function createEmptyDraft(defaultCategory: SupplyCategory): SupplyFormDraft {
  return {
    name: '',
    category: defaultCategory,
    subGroup: SUPPLY_SUBGROUPS_BY_CATEGORY[defaultCategory]?.[0] || '',
    unit: defaultCategory === 'descartaveis' ? 'un' : 'kg',
    currentStockStr: '0',
    minStockEnabled: false,
    minStockStr: '',
    supplier: '',
    lastPriceStr: '',
    notes: '',
  };
}

function createDraftFromItem(item: SupplyItem): SupplyFormDraft {
  const hasMin = item.minStock > 0;
  return {
    name: item.name,
    category: item.category,
    subGroup:
      item.subGroup || SUPPLY_SUBGROUPS_BY_CATEGORY[item.category]?.[0] || '',
    unit: item.unit,
    currentStockStr: String(item.currentStock),
    minStockEnabled: hasMin,
    minStockStr: hasMin ? String(item.minStock) : '',
    supplier: item.supplier || '',
    lastPriceStr:
      typeof item.lastPrice === 'number' && item.lastPrice > 0
        ? String(item.lastPrice)
        : '',
    notes: item.notes || '',
  };
}

function formatQty(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(value)
    ? String(value)
    : value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function getInitialLetter(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
  const first = normalized.charAt(0);
  return /^[A-Z]$/.test(first) ? first : '#';
}

export const AdminSuppliesTab: React.FC<AdminSuppliesTabProps> = ({
  supplyItems,
  isLoading = false,
  storeSettings,
  isAdmin,
}) => {
  const [filterCategory, setFilterCategory] = useState<'todos' | SupplyCategory>('todos');
  const [filterSubGroup, setFilterSubGroup] = useState<string>('todos');
  const [viewMode, setViewMode] = useState<ViewOrderMode>('grouped');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [minAlertsEnabled, setMinAlertsEnabled] = useState<boolean>(() =>
    loadSupplyMinAlertsEnabled()
  );
  const [confirmClearAllMins, setConfirmClearAllMins] = useState(false);
  const [alphaLetter, setAlphaLetter] = useState<string>('');
  const [visibleAlphaLimit, setVisibleAlphaLimit] = useState<number>(50);

  // Clean collapsible groups (first group open by default for fast initial scan)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    armazem: true,
  });

  // Top utility panels & Tools overflow menu (Ruas e Locais pattern)
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showCnpjGuide, setShowCnpjGuide] = useState(false);
  const [addDraft, setAddDraft] = useState<SupplyFormDraft>(() =>
    createEmptyDraft('armazem')
  );

  // Per-row inline interaction states (strictly 1 active row panel at a time)
  const [countingItemId, setCountingItemId] = useState<string | null>(null);
  const [countInputStr, setCountInputStr] = useState<string>('0');
  const [countUnit, setCountUnit] = useState<string>('un');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<SupplyFormDraft | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Inline Unit Converter state (inside Editar)
  const [showUnitConverter, setShowUnitConverter] = useState(false);
  const [convertTargetUnit, setConvertTargetUnit] = useState<string>('g');
  const [manualEquivStr, setManualEquivStr] = useState<string>('1');
  const [adjustPriceOnConvert, setAdjustPriceOnConvert] = useState(true);
  const [pendingUnitConversionPrompt, setPendingUnitConversionPrompt] = useState<{
    fromUnit: string;
    toUnit: string;
  } | null>(null);
  const [customUnitMode, setCustomUnitMode] = useState<'add' | 'edit' | null>(null);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedList, setCopiedList] = useState(false);
  const [showPrintChecklistModal, setShowPrintChecklistModal] = useState(false);

  // Unified 3-dot (⋮) popover menu key (strictly 1 open at a time: "sec:cat", "sub:cat::sg", "item:id")
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);

  // Contextual inline Add form inside a specific section or subsection
  const [inlineAddTarget, setInlineAddTarget] = useState<{
    scopeKey: string;
    category: SupplyCategory;
    subGroup: string;
    title: string;
  } | null>(null);

  // Contextual inline Subgroup Rename
  const [renamingSubGroup, setRenamingSubGroup] = useState<{
    category: SupplyCategory;
    oldName: string;
    nextName: string;
  } | null>(null);

  // Contextual Bulk Delete selection mode scoped to a section or subsection
  const [bulkDeleteScope, setBulkDeleteScope] = useState<{
    scopeKey: string;
    label: string;
    itemIds: string[];
  } | null>(null);
  const [selectedDeleteIds, setSelectedDeleteIds] = useState<string[]>([]);

  // Portable List Selection Mode ("Montar Lista" -> Confirmar -> Salvar / Exportar)
  const [listSelectionMode, setListSelectionMode] = useState(false);
  const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
  const [exportPayload, setExportPayload] =
    useState<PortableListExportPayload | null>(null);
  const [showSavedListsPanel, setShowSavedListsPanel] = useState(false);
  const [savedLists, setSavedLists] = useState<SavedPortableList[]>(() =>
    loadSavedPortableLists().filter((l) => l.source === 'insumos')
  );

  const refreshSavedLists = () => {
    setSavedLists(loadSavedPortableLists().filter((l) => l.source === 'insumos'));
  };

  // Close Tools popover or any 3-dot (⋮) menu on outside click or Escape
  useEffect(() => {
    if (!toolsMenuOpen && !openMenuKey) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (toolsMenuOpen && toolsMenuRef.current && !toolsMenuRef.current.contains(target as Node)) {
        setToolsMenuOpen(false);
      }
      if (openMenuKey && !target?.closest('[data-supply-menu-root="true"]')) {
        setOpenMenuKey(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToolsMenuOpen(false);
        setOpenMenuKey(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsMenuOpen, openMenuKey]);

  // Lock body scroll & close 80mm print modal on Escape
  useEffect(() => {
    if (!showPrintChecklistModal) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPrintChecklistModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showPrintChecklistModal]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleAlphaLimit(50);
  }, [filterCategory, filterSubGroup, onlyLowStock, searchQuery, alphaLetter, viewMode]);

  const itemsWithMinCount = useMemo(
    () =>
      supplyItems.filter((item) => item.active !== false && item.minStock > 0)
        .length,
    [supplyItems]
  );

  const lowStockItems = useMemo(
    () =>
      supplyItems.filter((item) => isSupplyBelowMin(item, minAlertsEnabled)),
    [supplyItems, minAlertsEnabled]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<SupplyCategory, number> = {
      armazem: 0,
      horta: 0,
      proteinas: 0,
      descartaveis: 0,
      limpeza: 0,
      outros: 0,
    };
    supplyItems.forEach((item) => {
      if (item.category in counts) {
        counts[item.category] += 1;
      }
    });
    return counts;
  }, [supplyItems]);

  // Subgroups available when a specific category is active
  const availableSubGroups = useMemo(() => {
    if (filterCategory === 'todos') return [];
    const countMap = new Map<string, number>();
    supplyItems.forEach((item) => {
      if (item.category === filterCategory) {
        const sg = item.subGroup?.trim() || 'Geral';
        countMap.set(sg, (countMap.get(sg) || 0) + 1);
      }
    });
    const preferredOrder = SUPPLY_SUBGROUPS_BY_CATEGORY[filterCategory] || [];
    return Array.from(countMap.entries())
      .sort(([a], [b]) => {
        const idxA = preferredOrder.indexOf(a);
        const idxB = preferredOrder.indexOf(b);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b, 'pt-BR');
      })
      .map(([name, count]) => ({ name, count }));
  }, [supplyItems, filterCategory]);

  const filteredItems = useMemo(() => {
    const q = searchQuery
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

    return supplyItems
      .filter((item) => {
        if (filterCategory !== 'todos' && item.category !== filterCategory) {
          return false;
        }
        if (
          filterSubGroup !== 'todos' &&
          (item.subGroup?.trim() || 'Geral') !== filterSubGroup
        ) {
          return false;
        }
        if (onlyLowStock && !isSupplyBelowMin(item, minAlertsEnabled)) {
          return false;
        }
        if (q) {
          const hay = `${item.name} ${item.subGroup || ''} ${item.supplier || ''} ${item.notes || ''}`
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [
    supplyItems,
    filterCategory,
    filterSubGroup,
    onlyLowStock,
    minAlertsEnabled,
    searchQuery,
  ]);

  // Available initial letters in A–Z mode
  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    filteredItems.forEach((item) => set.add(getInitialLetter(item.name)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [filteredItems]);

  const alphaFilteredItems = useMemo(() => {
    if (!alphaLetter) return filteredItems;
    return filteredItems.filter((item) => getInitialLetter(item.name) === alphaLetter);
  }, [filteredItems, alphaLetter]);

  const buildHierarchy = (itemsList: SupplyItem[]) => {
    const groups: {
      category: SupplyCategory;
      label: string;
      totalCount: number;
      lowCount: number;
      subGroups: { name: string; items: SupplyItem[] }[];
    }[] = [];

    SUPPLY_CATEGORY_ORDER.forEach((cat) => {
      const catItems = itemsList.filter((i) => i.category === cat);
      if (catItems.length === 0) return;

      const subMap = new Map<string, SupplyItem[]>();
      catItems.forEach((item) => {
        const sgName = item.subGroup?.trim() || 'Geral';
        const arr = subMap.get(sgName) || [];
        arr.push(item);
        subMap.set(sgName, arr);
      });

      const preferredOrder = SUPPLY_SUBGROUPS_BY_CATEGORY[cat] || [];
      const subGroups = Array.from(subMap.entries())
        .sort(([a], [b]) => {
          const idxA = preferredOrder.indexOf(a);
          const idxB = preferredOrder.indexOf(b);
          if (idxA !== -1 && idxB !== -1) return idxA - idxB;
          if (idxA !== -1) return -1;
          if (idxB !== -1) return 1;
          return a.localeCompare(b, 'pt-BR');
        })
        .map(([sgName, items]) => ({
          name: sgName,
          items: items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
        }));

      const lowCount = catItems.filter((item) =>
        isSupplyBelowMin(item, minAlertsEnabled)
      ).length;

      groups.push({
        category: cat,
        label: SUPPLY_CATEGORY_LABELS[cat],
        totalCount: catItems.length,
        lowCount,
        subGroups,
      });
    });

    return groups;
  };

  const groupedHierarchy = useMemo(
    () => buildHierarchy(filteredItems),
    [filteredItems, minAlertsEnabled]
  );

  const isAutoExpanded =
    Boolean(searchQuery.trim()) || onlyLowStock || filterCategory !== 'todos';

  const isGroupExpanded = (cat: SupplyCategory): boolean =>
    isAutoExpanded ? true : Boolean(openGroups[cat]);

  const allGroupsExpanded =
    groupedHierarchy.length > 0 &&
    groupedHierarchy.every((g) => isGroupExpanded(g.category));

  const toggleGroup = (cat: SupplyCategory) => {
    setOpenGroups((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleAllGroups = () => {
    if (allGroupsExpanded) {
      setOpenGroups({});
    } else {
      const next: Record<string, boolean> = {};
      SUPPLY_CATEGORY_ORDER.forEach((cat) => {
        next[cat] = true;
      });
      setOpenGroups(next);
    }
  };

  // Active SubsectionJumpBar ID (8 symmetrical items matching Ruas e Locais)
  const activeNavId = onlyLowStock
    ? 'baixo'
    : filterCategory === 'todos'
      ? 'todos'
      : filterCategory;

  const handleNavSelect = (id: string) => {
    setAlphaLetter('');
    if (id === 'baixo') {
      setOnlyLowStock(true);
      setFilterCategory('todos');
      setFilterSubGroup('todos');
      return;
    }
    if (id === 'todos' || id === '') {
      setOnlyLowStock(false);
      setFilterCategory('todos');
      setFilterSubGroup('todos');
      return;
    }
    const cat = id as SupplyCategory;
    setOnlyLowStock(false);
    setFilterCategory(cat);
    setFilterSubGroup('todos');
    setOpenGroups((prev) => ({ ...prev, [cat]: true }));
  };

  // Shopping list source: low stock items (if any), else filtered items
  const shoppingListItems = useMemo(
    () => (lowStockItems.length > 0 ? lowStockItems : filteredItems),
    [lowStockItems, filteredItems]
  );

  const shoppingListHierarchy = useMemo(
    () => buildHierarchy(shoppingListItems),
    [shoppingListItems, minAlertsEnabled]
  );

  const buildShoppingListText = () => {
    const lines: string[] = [
      `*LISTA DE COMPRAS — ${storeSettings?.storeName || 'FAROFA SUBURBANA'}*`,
      `Emitida em: ${new Date().toLocaleDateString('pt-BR')}`,
    ];

    shoppingListHierarchy.forEach((group) => {
      lines.push(`\n*${group.label.toUpperCase()}*`);
      group.subGroups.forEach((sg) => {
        lines.push(`_${sg.name}_`);
        sg.items.forEach((item) => {
          const deficit =
            minAlertsEnabled && item.minStock > 0
              ? Math.max(0, item.minStock - item.currentStock)
              : 0;
          const buyPart =
            deficit > 0 ? ` | Comprar: ${deficit} ${item.unit}` : '';
          const supplierPart = item.supplier ? ` | Forn: ${item.supplier}` : '';
          const pricePart =
            typeof item.lastPrice === 'number' && item.lastPrice > 0
              ? ` | Últ: ${formatBRL(item.lastPrice)}`
              : '';
          lines.push(
            `• ${item.name} (Atual: ${item.currentStock} ${item.unit}${buyPart}${supplierPart}${pricePart})`
          );
        });
      });
    });

    return lines.join('\n');
  };

  const openAddItem = () => {
    if (showAddPanel) {
      setShowAddPanel(false);
      return;
    }
    const nextCat = filterCategory === 'todos' ? 'armazem' : filterCategory;
    setAddDraft(createEmptyDraft(nextCat));
    setInlineAddTarget(null);
    setRenamingSubGroup(null);
    setBulkDeleteScope(null);
    setSelectedDeleteIds([]);
    setEditingItemId(null);
    setEditDraft(null);
    setCountingItemId(null);
    setConfirmDeleteId(null);
    setShowUnitConverter(false);
    setPendingUnitConversionPrompt(null);
    setCustomUnitMode(null);
    setShowCnpjGuide(false);
    setToolsMenuOpen(false);
    setOpenMenuKey(null);
    setShowAddPanel(true);
  };

  const openScopedAddItem = (
    category: SupplyCategory,
    subGroup: string,
    scopeKey: string,
    title: string,
    templateItem?: SupplyItem
  ) => {
    const baseDraft = createEmptyDraft(category);
    setAddDraft({
      ...baseDraft,
      category,
      subGroup: subGroup || baseDraft.subGroup,
      unit: templateItem?.unit || baseDraft.unit,
      supplier: templateItem?.supplier || '',
    });
    setShowAddPanel(false);
    setRenamingSubGroup(null);
    setBulkDeleteScope(null);
    setSelectedDeleteIds([]);
    setEditingItemId(null);
    setEditDraft(null);
    setCountingItemId(null);
    setConfirmDeleteId(null);
    setOpenMenuKey(null);
    setOpenGroups((prev) => ({ ...prev, [category]: true }));
    if (viewMode === 'alphabetical') {
      setInlineAddTarget(null);
      setShowAddPanel(true);
    } else {
      setInlineAddTarget({ scopeKey, category, subGroup, title });
    }
  };

  const openBulkDeleteMode = (scopeKey: string, label: string, items: SupplyItem[]) => {
    setOpenMenuKey(null);
    setInlineAddTarget(null);
    setRenamingSubGroup(null);
    setShowAddPanel(false);
    setEditingItemId(null);
    setEditDraft(null);
    setConfirmDeleteId(null);
    setBulkDeleteScope({
      scopeKey,
      label,
      itemIds: items.map((i) => i.id),
    });
    setSelectedDeleteIds([]);
  };

  const toggleSelectForDelete = (id: string) => {
    setSelectedDeleteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const enterListSelectionMode = (preselectIds?: string[], categoryToOpen?: SupplyCategory) => {
    setOpenMenuKey(null);
    setToolsMenuOpen(false);
    setBulkDeleteScope(null);
    setSelectedDeleteIds([]);
    setInlineAddTarget(null);
    setRenamingSubGroup(null);
    setShowAddPanel(false);
    setEditingItemId(null);
    setEditDraft(null);
    setConfirmDeleteId(null);
    if (categoryToOpen) {
      setOpenGroups((prev) => ({ ...prev, [categoryToOpen]: true }));
    }
    setListSelectionMode(true);
    if (preselectIds) {
      setSelectedListIds(preselectIds);
    }
  };

  const toggleSelectForList = (id: string) => {
    setSelectedListIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildPortableExportPayloadForItems = (
    itemsToExport: SupplyItem[],
    customTitle?: string
  ): PortableListExportPayload => {
    const storeName = storeSettings?.storeName || 'FAROFA SUBURBANA';
    const dateStr = new Date().toLocaleDateString('pt-BR');
    const hierarchy = buildHierarchy(itemsToExport);

    const waLines: string[] = [
      `*${(customTitle || 'LISTA DE INSUMOS').toUpperCase()} — ${storeName}*`,
      `Data: ${dateStr} · ${itemsToExport.length} ${itemsToExport.length === 1 ? 'item' : 'itens'}`,
    ];
    const txtLines: string[] = [
      `${customTitle || 'LISTA DE INSUMOS'} — ${storeName}`,
      `Data: ${dateStr} | ${itemsToExport.length} ${itemsToExport.length === 1 ? 'item' : 'itens'}`,
      '----------------------------------------',
    ];

    const csvHeaders = [
      'Seção',
      'Subseção',
      'Item',
      'Estoque Atual',
      'Mínimo',
      'Comprar (Sug.)',
      'Unidade',
      'Fornecedor',
      'Último Preço',
    ];
    const csvRows: string[][] = [];
    const quickNotesItems: { category: 'compras'; text: string }[] = [];

    hierarchy.forEach((group) => {
      waLines.push(`\n*${group.label.toUpperCase()}*`);
      txtLines.push(`\n[${group.label.toUpperCase()}]`);
      group.subGroups.forEach((sg) => {
        waLines.push(`_${sg.name}_`);
        txtLines.push(`  -- ${sg.name}`);
        sg.items.forEach((item) => {
          const hasMin = minAlertsEnabled && item.minStock > 0;
          const deficit = hasMin ? Math.max(0, item.minStock - item.currentStock) : 0;
          const buyPart = deficit > 0 ? ` · Comprar: ${formatQty(deficit)} ${item.unit}` : '';
          const supplierPart = item.supplier ? ` · ${item.supplier}` : '';
          const pricePart =
            typeof item.lastPrice === 'number' && item.lastPrice > 0
              ? ` · ${formatBRL(item.lastPrice)}`
              : '';
          waLines.push(
            `[ ] ${item.name} (${formatQty(item.currentStock)} ${item.unit}${buyPart}${supplierPart}${pricePart})`
          );
          txtLines.push(
            `  [ ] ${item.name} — Atual: ${formatQty(item.currentStock)} ${item.unit}${buyPart}${supplierPart}${pricePart}`
          );
          csvRows.push([
            group.label,
            sg.name,
            item.name,
            formatQty(item.currentStock),
            hasMin ? formatQty(item.minStock) : '',
            deficit > 0 ? formatQty(deficit) : '',
            item.unit,
            item.supplier || '',
            typeof item.lastPrice === 'number' && item.lastPrice > 0
              ? formatBRL(item.lastPrice)
              : '',
          ]);
          quickNotesItems.push({
            category: 'compras',
            text: `${item.name}${deficit > 0 ? ` (${formatQty(deficit)} ${item.unit})` : ` (${item.unit})`}${item.supplier ? ` — ${item.supplier}` : ''}`,
          });
        });
      });
    });

    // Optional per-supplier WhatsApp grouping
    const supplierMap = new Map<string, SupplyItem[]>();
    itemsToExport.forEach((item) => {
      const sup = item.supplier?.trim() || 'Sem fornecedor definido';
      const arr = supplierMap.get(sup) || [];
      arr.push(item);
      supplierMap.set(sup, arr);
    });
    const supplierGroups: SupplierWhatsAppGroup[] = Array.from(supplierMap.entries())
      .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
      .map(([supplier, list]) => {
        const lines = [
          `*PEDIDO / COTAÇÃO — ${storeName}*`,
          `Fornecedor: *${supplier}* (${dateStr})`,
          '',
          ...list.map((item) => {
            const deficit =
              minAlertsEnabled && item.minStock > 0
                ? Math.max(0, item.minStock - item.currentStock)
                : 0;
            const qtyText =
              deficit > 0
                ? `${formatQty(deficit)} ${item.unit}`
                : `${item.unit}`;
            return `[ ] ${item.name} — ${qtyText}`;
          }),
        ];
        return {
          supplier,
          count: list.length,
          whatsAppText: lines.join('\n'),
        };
      });

    return {
      defaultTitle: customTitle || `Lista de Insumos — ${dateStr}`,
      subtitle: `${itemsToExport.length} ${itemsToExport.length === 1 ? 'item selecionado' : 'itens selecionados'}`,
      source: 'insumos',
      plainText: txtLines.join('\n'),
      whatsAppText: waLines.join('\n'),
      csvHeaders,
      csvRows,
      itemIds: itemsToExport.map((i) => i.id),
      quickNotesItems,
      supplierGroups: supplierGroups.length > 1 ? supplierGroups : undefined,
    };
  };

  const handleConfirmSelectedList = () => {
    const selected = supplyItems.filter((item) => selectedListIds.includes(item.id));
    if (selected.length === 0) {
      setFeedback({ type: 'err', text: 'Selecione ao menos um item para montar a lista.' });
      return;
    }
    setExportPayload(buildPortableExportPayloadForItems(selected));
  };

  const handleConfirmBulkDelete = async () => {
    if (!isAdmin || selectedDeleteIds.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      await Promise.all(selectedDeleteIds.map((id) => deleteSupplyItem(id)));
      const deletedCount = selectedDeleteIds.length;
      setBulkDeleteScope(null);
      setSelectedDeleteIds([]);
      setFeedback({
        type: 'ok',
        text: `${deletedCount} ${deletedCount === 1 ? 'item excluído' : 'itens excluídos'}.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível excluir os itens selecionados agora.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRenameSubGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !renamingSubGroup) return;
    const nextName = renamingSubGroup.nextName.trim();
    if (!nextName) {
      setFeedback({ type: 'err', text: 'Informe o novo nome da subseção.' });
      return;
    }
    if (nextName === renamingSubGroup.oldName) {
      setRenamingSubGroup(null);
      return;
    }
    const affected = supplyItems.filter(
      (item) =>
        item.category === renamingSubGroup.category &&
        (item.subGroup?.trim() || 'Geral') === renamingSubGroup.oldName
    );
    if (affected.length === 0) {
      setRenamingSubGroup(null);
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await Promise.all(
        affected.map((item) => saveSupplyItem({ ...item, subGroup: nextName }))
      );
      if (filterSubGroup === renamingSubGroup.oldName) {
        setFilterSubGroup(nextName);
      }
      setRenamingSubGroup(null);
      setFeedback({
        type: 'ok',
        text: `Subseção renomeada para "${nextName}" (${affected.length} ${affected.length === 1 ? 'item' : 'itens'}).`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível renomear a subseção agora.',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleEditRow = (item: SupplyItem) => {
    if (editingItemId === item.id) {
      setEditingItemId(null);
      setCountingItemId(null);
      setEditDraft(null);
      setConfirmDeleteId(null);
      setShowUnitConverter(false);
      setPendingUnitConversionPrompt(null);
      setCustomUnitMode(null);
      return;
    }
    setShowAddPanel(false);
    setConfirmDeleteId(null);
    setShowUnitConverter(false);
    setPendingUnitConversionPrompt(null);
    setCustomUnitMode(findUnitDefinition(item.unit) ? null : 'edit');
    setEditingItemId(item.id);
    setCountingItemId(item.id);
    setCountUnit(normalizeUnitKey(item.unit));
    setCountInputStr(String(item.currentStock));
    setEditDraft(createDraftFromItem(item));
  };

  const openUnitConverterForDraft = (fromUnit: string, preferredTarget?: string) => {
    const normalizedFrom = normalizeUnitKey(fromUnit);
    const quick = getQuickTargetUnits(normalizedFrom);
    const target =
      preferredTarget && normalizeUnitKey(preferredTarget) !== normalizedFrom
        ? normalizeUnitKey(preferredTarget)
        : quick[0] || (normalizedFrom === 'kg' ? 'g' : 'kg');
    setConvertTargetUnit(target);
    const fromDef = findUnitDefinition(normalizedFrom);
    const toDef = findUnitDefinition(target);
    const inversePackage =
      fromDef && fromDef.family !== 'package' && toDef?.family === 'package';
    const suggested = inversePackage
      ? getSuggestedManualEquivalence(target, normalizedFrom)
      : getSuggestedManualEquivalence(normalizedFrom, target);
    setManualEquivStr(String(suggested));
    setAdjustPriceOnConvert(true);
    setPendingUnitConversionPrompt(null);
    setShowUnitConverter(true);
  };

  const selectConvertTarget = (fromUnit: string, nextTarget: string) => {
    const normFrom = normalizeUnitKey(fromUnit);
    const normTarget = normalizeUnitKey(nextTarget);
    setConvertTargetUnit(normTarget);
    const fromDef = findUnitDefinition(normFrom);
    const toDef = findUnitDefinition(normTarget);
    const inversePackage =
      fromDef && fromDef.family !== 'package' && toDef?.family === 'package';
    const suggested = inversePackage
      ? getSuggestedManualEquivalence(normTarget, normFrom)
      : getSuggestedManualEquivalence(normFrom, normTarget);
    setManualEquivStr(String(suggested));
  };

  const applyConversionToEditDraft = (
    fromUnit: string,
    toUnit: string,
    factor: number,
    scalePrice: boolean
  ) => {
    if (!editDraft || !Number.isFinite(factor) || factor <= 0) return;
    const currentNum = Math.max(
      0,
      Number(editDraft.currentStockStr.replace(',', '.')) || 0
    );
    const minNum = editDraft.minStockEnabled
      ? Math.max(0, Number(editDraft.minStockStr.replace(',', '.')) || 0)
      : 0;
    const priceNum = editDraft.lastPriceStr.trim()
      ? Number(editDraft.lastPriceStr.replace(',', '.'))
      : 0;

    const nextCurrent = convertUnitQuantity(currentNum, factor);
    const nextMin =
      editDraft.minStockEnabled && minNum > 0
        ? convertUnitQuantity(minNum, factor)
        : 0;
    const nextPriceStr =
      scalePrice && Number.isFinite(priceNum) && priceNum > 0
        ? String(convertUnitPrice(priceNum, factor))
        : editDraft.lastPriceStr;

    setEditDraft({
      ...editDraft,
      unit: normalizeUnitKey(toUnit),
      currentStockStr: String(nextCurrent),
      minStockStr: editDraft.minStockEnabled && nextMin > 0 ? String(nextMin) : '',
      lastPriceStr: nextPriceStr,
    });
    setShowUnitConverter(false);
    setPendingUnitConversionPrompt(null);
    setCustomUnitMode(null);
    setFeedback({
      type: 'ok',
      text: `Convertido de ${normalizeUnitKey(fromUnit)} para ${normalizeUnitKey(toUnit)} (${formatSupplyQty(currentNum)} ${normalizeUnitKey(fromUnit)} → ${formatSupplyQty(nextCurrent)} ${normalizeUnitKey(toUnit)}). Clique em Salvar para confirmar.`,
    });
  };

  const persistDraft = async (
    draft: SupplyFormDraft,
    existingItem: SupplyItem | null
  ) => {
    if (!isAdmin) return false;
    if (!draft.name.trim()) {
      setFeedback({ type: 'err', text: 'Informe o nome do insumo.' });
      return false;
    }

    const parsedCurrent = Math.max(
      0,
      Number(draft.currentStockStr.replace(',', '.')) || 0
    );
    const parsedMin = draft.minStockEnabled
      ? Math.max(0, Number(draft.minStockStr.replace(',', '.')) || 0)
      : 0;
    if (draft.minStockEnabled && parsedMin <= 0) {
      setFeedback({
        type: 'err',
        text: 'Informe um estoque mínimo maior que zero ou desative o alerta.',
      });
      return false;
    }
    const parsedPrice = draft.lastPriceStr.trim()
      ? Number(draft.lastPriceStr.replace(',', '.'))
      : undefined;

    setSaving(true);
    setFeedback(null);
    try {
      await saveSupplyItem({
        id: existingItem?.id || `insumo-${Date.now()}`,
        name: draft.name.trim(),
        category: draft.category,
        subGroup:
          draft.subGroup.trim() ||
          SUPPLY_SUBGROUPS_BY_CATEGORY[draft.category]?.[0] ||
          'Geral',
        unit: draft.unit.trim() || 'un',
        currentStock: parsedCurrent,
        minStock: parsedMin,
        supplier: draft.supplier.trim(),
        lastPrice:
          parsedPrice !== undefined && !Number.isNaN(parsedPrice) && parsedPrice >= 0
            ? parsedPrice
            : undefined,
        notes: draft.notes.trim(),
        active: true,
        sortOrder: existingItem?.sortOrder ?? supplyItems.length + 1,
      });
      setOpenGroups((prev) => ({ ...prev, [draft.category]: true }));
      if (parsedMin > 0 && !minAlertsEnabled) {
        setMinAlertsEnabled(true);
        saveSupplyMinAlertsEnabled(true);
      }
      setFeedback({
        type: 'ok',
        text: existingItem
          ? `"${draft.name.trim()}" atualizado.`
          : `"${draft.name.trim()}" adicionado ao estoque.`,
      });
      return true;
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível salvar o insumo agora. Verifique sua conexão.',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await persistDraft(addDraft, null);
    if (ok) {
      setShowAddPanel(false);
      setInlineAddTarget(null);
    }
  };

  const handleSaveEditedItem = async (e: React.FormEvent, item: SupplyItem) => {
    e.preventDefault();
    if (!editDraft) return;
    const ok = await persistDraft(editDraft, item);
    if (ok) {
      setEditingItemId(null);
      setCountingItemId(null);
      setEditDraft(null);
      setConfirmDeleteId(null);
    }
  };

  const handleDeleteFromEdit = async (item: SupplyItem) => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      await deleteSupplyItem(item.id);
      setEditingItemId(null);
      setCountingItemId(null);
      setEditDraft(null);
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `"${item.name}" excluído.` });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível excluir o insumo agora.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStepStock = async (item: SupplyItem, delta: number) => {
    const itemUnitNorm = normalizeUnitKey(item.unit);
    if (countingItemId === item.id && countUnit !== itemUnitNorm) {
      const currentInCountUnit = Math.max(
        0,
        Number(countInputStr.replace(',', '.')) || 0
      );
      const nextInCountUnit = Math.max(
        0,
        roundSupplyNumber(currentInCountUnit + delta)
      );
      setCountInputStr(String(nextInCountUnit));
      const toItemFactor = getAutomaticConversionFactor(countUnit, itemUnitNorm);
      if (toItemFactor) {
        const nextItemStock = convertUnitQuantity(nextInCountUnit, toItemFactor);
        setEditDraft((prev) =>
          prev ? { ...prev, currentStockStr: String(nextItemStock) } : prev
        );
        await updateSupplyStock(item.id, nextItemStock);
      }
      return;
    }

    const next = Math.max(0, roundSupplyNumber(item.currentStock + delta));
    if (countingItemId === item.id) {
      setCountInputStr(String(next));
      setEditDraft((prev) =>
        prev ? { ...prev, currentStockStr: String(next) } : prev
      );
    }
    await updateSupplyStock(item.id, next);
  };

  const handleSwitchCountUnit = (nextUnit: string) => {
    const currentNum = Math.max(
      0,
      Number(countInputStr.replace(',', '.')) || 0
    );
    const factor = getAutomaticConversionFactor(countUnit, nextUnit);
    if (factor) {
      setCountInputStr(String(convertUnitQuantity(currentNum, factor)));
    }
    setCountUnit(nextUnit);
  };

  const handleCommitExactCount = async (item: SupplyItem) => {
    const parsed = Math.max(
      0,
      Number(countInputStr.replace(',', '.')) || 0
    );
    const itemUnitNorm = normalizeUnitKey(item.unit);
    const toItemFactor =
      countUnit !== itemUnitNorm
        ? getAutomaticConversionFactor(countUnit, itemUnitNorm) ?? 1
        : 1;
    const normalized = convertUnitQuantity(parsed, toItemFactor);
    setSaving(true);
    try {
      await updateSupplyStock(item.id, normalized);
      setCountingItemId(null);
      setEditingItemId(null);
      setEditDraft(null);
      setFeedback({
        type: 'ok',
        text:
          countUnit !== itemUnitNorm
            ? `Contagem de "${item.name}" convertida (${formatSupplyQty(parsed)} ${countUnit} → ${formatSupplyQty(normalized)} ${item.unit}) e salva.`
            : `Contagem de "${item.name}" salva em ${formatQty(normalized)} ${item.unit}.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Erro ao salvar contagem. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedCatalog = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      const added = await seedDefaultSuppliesIfEmpty();
      setFeedback({
        type: 'ok',
        text:
          added > 0
            ? `${added} itens do catálogo base foram carregados.`
            : 'Todos os insumos padrão já estão cadastrados.',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível carregar o catálogo base agora.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMinAlerts = () => {
    const next = !minAlertsEnabled;
    setMinAlertsEnabled(next);
    saveSupplyMinAlertsEnabled(next);
    if (!next) {
      setOnlyLowStock(false);
    }
    setFeedback({
      type: 'ok',
      text: next
        ? 'Alertas de estoque mínimo e Repor ativados.'
        : 'Alertas de estoque mínimo e Repor desativados.',
    });
  };

  const handleClearAllMinStocks = async () => {
    if (!isAdmin) return;
    const targets = supplyItems.filter((item) => item.minStock > 0);
    if (targets.length === 0) {
      setConfirmClearAllMins(false);
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await Promise.all(
        targets.map((item) => saveSupplyItem({ ...item, minStock: 0 }))
      );
      setConfirmClearAllMins(false);
      setOnlyLowStock(false);
      setEditDraft((prev) =>
        prev ? { ...prev, minStockEnabled: false, minStockStr: '' } : prev
      );
      setFeedback({
        type: 'ok',
        text: `Mínimo removido de ${targets.length} ${targets.length === 1 ? 'item' : 'itens'}. Agora só aparece onde você ativar.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível zerar os mínimos agora. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShoppingList = async () => {
    if (shoppingListItems.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildShoppingListText());
      setCopiedList(true);
      setFeedback({
        type: 'ok',
        text: `Lista de compras copiada (${shoppingListItems.length} itens).`,
      });
      window.setTimeout(() => setCopiedList(false), 2400);
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível copiar automaticamente.',
      });
    }
  };

  const handleSendShoppingListWhatsApp = () => {
    if (shoppingListItems.length === 0) return;
    const text = encodeURIComponent(buildShoppingListText());
    const url = `https://wa.me/?text=${text}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const renderFormFields = (
    draft: SupplyFormDraft,
    onChange: (next: SupplyFormDraft) => void,
    datalistId: string,
    mode: 'add' | 'edit'
  ) => {
    const subGroupOptions = SUPPLY_SUBGROUPS_BY_CATEGORY[draft.category] || [];
    const inputClass =
      'w-full min-h-[36px] px-2.5 py-1.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/50 focus:outline-none focus:border-[#3E482A] transition-colors';
    const labelClass = 'block text-[11px] font-semibold text-[#5C4335] mb-1';

    const normalizedDraftUnit = normalizeUnitKey(draft.unit);
    const isKnownUnit = Boolean(findUnitDefinition(normalizedDraftUnit));
    const isCustomUnit = customUnitMode === mode || !isKnownUnit;
    const selectUnitValue = isCustomUnit ? '__custom__' : normalizedDraftUnit;

    // Live converter computation when mode === 'edit' and showUnitConverter is active
    const converterFromNorm = normalizedDraftUnit;
    const converterToNorm = normalizeUnitKey(convertTargetUnit);
    const autoFactor = getAutomaticConversionFactor(
      converterFromNorm,
      converterToNorm
    );
    const fromDef = findUnitDefinition(converterFromNorm);
    const toDef = findUnitDefinition(converterToNorm);
    const isInversePackageEquiv =
      autoFactor === null &&
      Boolean(fromDef && fromDef.family !== 'package' && toDef?.family === 'package');
    const parsedManualEquiv = Math.max(
      0,
      Number(manualEquivStr.replace(',', '.')) || 0
    );
    const effectiveConvertFactor =
      autoFactor !== null
        ? autoFactor
        : parsedManualEquiv > 0
          ? isInversePackageEquiv
            ? 1 / parsedManualEquiv
            : parsedManualEquiv
          : 0;

    const draftCurrentNum = Math.max(
      0,
      Number(draft.currentStockStr.replace(',', '.')) || 0
    );
    const draftMinNum = draft.minStockEnabled
      ? Math.max(0, Number(draft.minStockStr.replace(',', '.')) || 0)
      : 0;
    const draftPriceNum = draft.lastPriceStr.trim()
      ? Number(draft.lastPriceStr.replace(',', '.'))
      : 0;
    const previewCurrent =
      effectiveConvertFactor > 0
        ? convertUnitQuantity(draftCurrentNum, effectiveConvertFactor)
        : 0;
    const previewMin =
      effectiveConvertFactor > 0
        ? convertUnitQuantity(draftMinNum, effectiveConvertFactor)
        : 0;
    const previewPrice =
      effectiveConvertFactor > 0 && draftPriceNum > 0
        ? convertUnitPrice(draftPriceNum, effectiveConvertFactor)
        : 0;

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className={labelClass}>Nome do item</label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => onChange({ ...draft, name: e.target.value })}
              placeholder="Ex.: Açúcar, Carne seca, Luva..."
              maxLength={140}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Grupo</label>
            <select
              value={draft.category}
              onChange={(e) => {
                const nextCat = e.target.value as SupplyCategory;
                onChange({
                  ...draft,
                  category: nextCat,
                  subGroup: SUPPLY_SUBGROUPS_BY_CATEGORY[nextCat]?.[0] || '',
                });
              }}
              className={inputClass}
            >
              {SUPPLY_CATEGORY_ORDER.map((cat) => (
                <option key={cat} value={cat}>
                  {SUPPLY_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Subgrupo</label>
            <input
              type="text"
              list={datalistId}
              value={draft.subGroup}
              onChange={(e) => onChange({ ...draft, subGroup: e.target.value })}
              placeholder="Ex.: Grãos & Massas"
              maxLength={80}
              className={inputClass}
            />
            <datalist id={datalistId}>
              {subGroupOptions.map((sg) => (
                <option key={sg} value={sg} />
              ))}
            </datalist>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-[11px] font-semibold text-[#5C4335]">
                Unidade
              </label>
              {mode === 'edit' && (
                <button
                  type="button"
                  onClick={() => {
                    if (showUnitConverter) {
                      setShowUnitConverter(false);
                    } else {
                      openUnitConverterForDraft(draft.unit);
                    }
                  }}
                  className="text-[11px] font-semibold text-[#3E482A] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <ArrowRightLeft className="w-3 h-3 shrink-0" />
                  <span>{showUnitConverter ? 'Fechar conversor' : 'Converter'}</span>
                </button>
              )}
            </div>

            <select
              value={selectUnitValue}
              onChange={(e) => {
                const picked = e.target.value;
                if (picked === '__custom__') {
                  setCustomUnitMode(mode);
                  setPendingUnitConversionPrompt(null);
                  return;
                }
                const prevUnit = normalizeUnitKey(draft.unit);
                setCustomUnitMode(null);
                onChange({ ...draft, unit: picked });
                if (mode === 'edit' && prevUnit !== picked) {
                  const directFactor = getAutomaticConversionFactor(prevUnit, picked);
                  if (
                    directFactor &&
                    (draftCurrentNum > 0 || draftMinNum > 0 || draftPriceNum > 0)
                  ) {
                    setPendingUnitConversionPrompt({
                      fromUnit: prevUnit,
                      toUnit: picked,
                    });
                  } else {
                    setPendingUnitConversionPrompt(null);
                  }
                }
              }}
              className={inputClass}
            >
              {SUPPLY_UNIT_GROUPS.map((group) => (
                <optgroup key={group.family} label={group.label}>
                  {group.units.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value="__custom__">Outra unidade...</option>
            </select>

            {isCustomUnit && (
              <input
                type="text"
                value={draft.unit}
                onChange={(e) => onChange({ ...draft, unit: e.target.value })}
                placeholder="Digite a unidade (ex.: galão, balde)"
                maxLength={24}
                className={`${inputClass} mt-1.5`}
              />
            )}
          </div>

          <div>
            <label className={labelClass}>
              Estoque atual ({draft.unit || 'un'})
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={draft.currentStockStr}
              onChange={(e) =>
                onChange({ ...draft, currentStockStr: e.target.value })
              }
              className={`${inputClass} font-price tabular-nums`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-[11px] font-semibold text-[#5C4335]">
                Alerta de mínimo ({draft.unit || 'un'})
              </label>
              <button
                type="button"
                role="switch"
                aria-checked={draft.minStockEnabled}
                onClick={() =>
                  onChange({
                    ...draft,
                    minStockEnabled: !draft.minStockEnabled,
                    minStockStr: !draft.minStockEnabled ? draft.minStockStr : '',
                  })
                }
                className={`min-h-[22px] px-2 rounded-[4px] text-[10.5px] font-semibold border transition-colors whitespace-nowrap ${
                  draft.minStockEnabled
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FAF8F4] border-[#2D1C15]/16 text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                {draft.minStockEnabled ? 'Ativo' : 'Desativado'}
              </button>
            </div>
            {draft.minStockEnabled ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={draft.minStockStr}
                  onChange={(e) =>
                    onChange({ ...draft, minStockStr: e.target.value })
                  }
                  placeholder={`Ex.: 5 ${draft.unit || 'un'}`}
                  className={`${inputClass} font-price tabular-nums flex-1`}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      minStockEnabled: false,
                      minStockStr: '',
                    })
                  }
                  title="Remover estoque mínimo deste item"
                  aria-label="Remover estoque mínimo deste item"
                  className="min-h-[36px] px-2 rounded-md bg-[#FAF8F4] border border-[#2D1C15]/16 text-[#6B4D3E] hover:bg-red-50 hover:text-red-700 hover:border-red-200 inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...draft,
                    minStockEnabled: true,
                  })
                }
                className="w-full min-h-[36px] px-2.5 py-1.5 rounded-md bg-[#FAF8F4] border border-dashed border-[#2D1C15]/16 text-left text-[11.5px] text-[#6B4D3E] hover:border-[#3E482A]/45 hover:text-[#2D1C15] transition-colors"
              >
                Sem mínimo · clique para definir
              </button>
            )}
          </div>

          <div>
            <label className={labelClass}>Fornecedor</label>
            <input
              type="text"
              value={draft.supplier}
              onChange={(e) => onChange({ ...draft, supplier: e.target.value })}
              placeholder="Ex.: Atacadão, Ceasa"
              maxLength={100}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>
              Último preço (R$ / {draft.unit || 'un'})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={draft.lastPriceStr}
              onChange={(e) =>
                onChange({ ...draft, lastPriceStr: e.target.value })
              }
              placeholder="0,00"
              className={`${inputClass} font-price tabular-nums`}
            />
          </div>

          <div>
            <label className={labelClass}>Observação</label>
            <input
              type="text"
              value={draft.notes}
              onChange={(e) => onChange({ ...draft, notes: e.target.value })}
              placeholder="Marca preferida ou detalhe..."
              maxLength={300}
              className={inputClass}
            />
          </div>
        </div>

        {/* Auto-Conversion Prompt when user switches compatible unit directly in select */}
        {mode === 'edit' &&
          pendingUnitConversionPrompt &&
          !showUnitConverter && (() => {
            const { fromUnit, toUnit } = pendingUnitConversionPrompt;
            const factor = getAutomaticConversionFactor(fromUnit, toUnit);
            if (!factor) return null;
            const nextCur = convertUnitQuantity(draftCurrentNum, factor);
            const nextMin = convertUnitQuantity(draftMinNum, factor);
            return (
              <div className="rounded-lg bg-[#FFFFFF] border border-[#3E482A]/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#2D1C15]">
                  Converter números de <strong>{fromUnit}</strong> para{' '}
                  <strong>{toUnit}</strong>?{' '}
                  <span className="font-price tabular-nums text-[#3E482A] font-medium">
                    ({formatSupplyQty(draftCurrentNum)} {fromUnit} →{' '}
                    {formatSupplyQty(nextCur)} {toUnit}
                    {draft.minStockEnabled && draftMinNum > 0
                      ? ` · mín. ${formatSupplyQty(nextMin)} ${toUnit}`
                      : ''}
                    )
                  </span>
                </span>
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => setPendingUnitConversionPrompt(null)}
                    className="adm-btn adm-btn-secondary"
                  >
                    Só trocar unidade
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyConversionToEditDraft(fromUnit, toUnit, factor, true)
                    }
                    className="adm-btn adm-btn-primary"
                  >
                    Converter valores
                  </button>
                </div>
              </div>
            );
          })()}

        {/* Inline Unit Converter Panel (Exact + Package-to-Measure) */}
        {mode === 'edit' && showUnitConverter && (
          <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/12 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D1C15]">
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>
                  Converter de{' '}
                  <span className="font-price">{converterFromNorm}</span> para
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowUnitConverter(false)}
                aria-label="Fechar conversor de unidade"
                className="p-1 text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {getQuickTargetUnits(converterFromNorm).map((u) => {
                const active = converterToNorm === u;
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => selectConvertTarget(converterFromNorm, u)}
                    className={`min-h-[32px] px-2.5 rounded-[4px] text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FAF8F4] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {u}
                  </button>
                );
              })}

              <select
                value={converterToNorm}
                onChange={(e) =>
                  selectConvertTarget(converterFromNorm, e.target.value)
                }
                aria-label="Escolher unidade de destino"
                className="min-h-[32px] px-2 rounded-[4px] bg-[#FAF8F4] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
              >
                {SUPPLY_UNIT_GROUPS.map((group) => (
                  <optgroup key={group.family} label={group.label}>
                    {group.units
                      .filter((u) => u.value !== converterFromNorm)
                      .map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {autoFactor !== null ? (
              <p className="text-[11.5px] text-[#6B4D3E]">
                Conversão exata:{' '}
                <span className="font-price tabular-nums font-medium text-[#2D1C15]">
                  1 {converterFromNorm} = {formatSupplyQty(autoFactor)}{' '}
                  {converterToNorm}
                </span>
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#2D1C15]">
                <span>
                  Cada{' '}
                  <strong className="font-semibold">
                    1 {isInversePackageEquiv ? converterToNorm : converterFromNorm}
                  </strong>{' '}
                  equivale a
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={manualEquivStr}
                  onChange={(e) => setManualEquivStr(e.target.value)}
                  aria-label="Fator de equivalência entre unidades"
                  className="w-[82px] min-h-[32px] px-2 rounded-[4px] bg-[#FAF8F4] border border-[#2D1C15]/16 text-center font-price tabular-nums text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                />
                <strong className="font-semibold">
                  {isInversePackageEquiv ? converterFromNorm : converterToNorm}
                </strong>
              </div>
            )}

            {effectiveConvertFactor > 0 && converterToNorm !== converterFromNorm && (
              <div className="rounded-md bg-[#FAF8F4] px-2.5 py-2 space-y-1 text-[11.5px]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#2D1C15]">
                  <span>
                    Estoque:{' '}
                    <span className="font-price tabular-nums text-[#6B4D3E]">
                      {formatSupplyQty(draftCurrentNum)} {converterFromNorm}
                    </span>{' '}
                    →{' '}
                    <strong className="font-price tabular-nums font-semibold text-[#3E482A]">
                      {formatSupplyQty(previewCurrent)} {converterToNorm}
                    </strong>
                  </span>
                  {draft.minStockEnabled && draftMinNum > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#2D1C15]/20">
                        ·
                      </span>
                      <span>
                        Mínimo:{' '}
                        <span className="font-price tabular-nums text-[#6B4D3E]">
                          {formatSupplyQty(draftMinNum)} {converterFromNorm}
                        </span>{' '}
                        →{' '}
                        <strong className="font-price tabular-nums font-semibold text-[#2D1C15]">
                          {formatSupplyQty(previewMin)} {converterToNorm}
                        </strong>
                      </span>
                    </>
                  )}
                </div>

                {draftPriceNum > 0 && (
                  <label className="inline-flex items-center gap-2 text-[11.5px] text-[#5C4335] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={adjustPriceOnConvert}
                      onChange={(e) => setAdjustPriceOnConvert(e.target.checked)}
                      className="rounded border-[#2D1C15]/25 text-[#3E482A] focus:ring-[#3E482A]"
                    />
                    <span>
                      Ajustar último preço proporcionalmente (
                      <span className="font-price tabular-nums">
                        {formatBRL(draftPriceNum)}/{converterFromNorm} →{' '}
                        {formatBRL(previewPrice)}/{converterToNorm}
                      </span>
                      )
                    </span>
                  </label>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowUnitConverter(false)}
                className="adm-btn adm-btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  effectiveConvertFactor <= 0 || converterToNorm === converterFromNorm
                }
                onClick={() =>
                  applyConversionToEditDraft(
                    converterFromNorm,
                    converterToNorm,
                    effectiveConvertFactor,
                    adjustPriceOnConvert
                  )
                }
                className="adm-btn adm-btn-primary disabled:opacity-45"
              >
                Aplicar conversão
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSupplyRow = (item: SupplyItem, showCategoryHint: boolean) => {
    const hasMin = minAlertsEnabled && item.minStock > 0;
    const isLow = isSupplyBelowMin(item, minAlertsEnabled);
    const isEditing = editingItemId === item.id;
    const itemMenuKey = `item:${item.id}`;
    const isItemMenuOpen = openMenuKey === itemMenuKey;
    const isInBulkDelete = Boolean(
      bulkDeleteScope && bulkDeleteScope.itemIds.includes(item.id)
    );
    const isCheckedForDelete = selectedDeleteIds.includes(item.id);
    const isCheckedForList = listSelectionMode && selectedListIds.includes(item.id);
    const itemUnitNorm = normalizeUnitKey(item.unit);
    const familyUnits = getConvertibleFamilyUnits(itemUnitNorm);
    const parsedCountInput = Math.max(
      0,
      Number(countInputStr.replace(',', '.')) || 0
    );
    const toItemFactor =
      countUnit !== itemUnitNorm
        ? getAutomaticConversionFactor(countUnit, itemUnitNorm)
        : null;
    const convertedPreview = toItemFactor
      ? convertUnitQuantity(parsedCountInput, toItemFactor)
      : null;

    return (
      <div
        key={item.id}
        className={`transition-colors ${
          isEditing
            ? 'bg-[#FBF7F0] px-2.5 sm:px-3 py-2.5'
            : isCheckedForDelete
              ? 'px-2.5 sm:px-3 py-1.5 bg-red-50/70'
              : isCheckedForList
                ? 'px-2.5 sm:px-3 py-1.5 bg-[#EEF3EB]/80'
                : 'px-2.5 sm:px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#FBF7F0]/80'
        }`}
      >
        {/* Single-Line Panoramic Ledger Row (Ruas e Locais Standard) */}
        <div className="flex items-center justify-between gap-2">
          {/* Left: Optional Checkbox (Delete or List) + Status Dot + Item Name + Quiet Unboxed Inline Metadata */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isInBulkDelete && (
              <input
                type="checkbox"
                checked={isCheckedForDelete}
                onChange={() => toggleSelectForDelete(item.id)}
                aria-label={`Selecionar ${item.name} para excluir`}
                className="w-4 h-4 rounded border-[#2D1C15]/30 text-red-700 focus:ring-red-600 shrink-0 cursor-pointer"
              />
            )}
            {listSelectionMode && !isInBulkDelete && (
              <input
                type="checkbox"
                checked={isCheckedForList}
                onChange={() => toggleSelectForList(item.id)}
                aria-label={`Selecionar ${item.name} para a lista`}
                className="w-4 h-4 rounded border-[#3E482A]/40 accent-[#3E482A] shrink-0 cursor-pointer"
              />
            )}
            <span
              title={
                isLow
                  ? `Abaixo do mínimo (${formatQty(item.minStock)} ${item.unit}) — repor`
                  : hasMin
                    ? `Estoque em dia (mín. ${formatQty(item.minStock)} ${item.unit})`
                    : 'Sem alerta de mínimo definido'
              }
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isLow
                  ? 'bg-[#C4922E]'
                  : hasMin
                    ? 'bg-[#3E482A]'
                    : 'bg-[#2D1C15]/20'
              }`}
            />
            <button
              type="button"
              onClick={() =>
                listSelectionMode
                  ? toggleSelectForList(item.id)
                  : isInBulkDelete
                    ? toggleSelectForDelete(item.id)
                    : toggleEditRow(item)
              }
              title={[
                item.name,
                `Atual: ${formatQty(item.currentStock)} ${item.unit}`,
                hasMin ? `Mínimo: ${formatQty(item.minStock)} ${item.unit}` : null,
                item.supplier ? `Fornecedor: ${item.supplier}` : null,
                typeof item.lastPrice === 'number' && item.lastPrice > 0
                  ? `Último preço: ${formatBRL(item.lastPrice)}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              className="font-semibold text-[13px] text-[#2D1C15] hover:text-[#3E482A] text-left truncate"
            >
              {item.name}
            </button>

            {hasMin && (
              <span className="text-[11px] text-[#6B4D3E]/90 font-price tabular-nums shrink-0 hidden sm:inline">
                · mín. {formatQty(item.minStock)} {item.unit}
              </span>
            )}

            {showCategoryHint && (
              <span className="text-[11px] text-[#6B4D3E]/80 shrink-0 hidden md:inline">
                · {SUPPLY_CATEGORY_LABELS[item.category]}
              </span>
            )}

            {isLow && (
              <span className="text-[11px] text-[#8F6415] font-medium shrink-0 hidden md:inline">
                · Repor
              </span>
            )}

            {item.supplier && (
              <span className="text-[11px] text-[#6B4D3E]/80 truncate max-w-[140px] hidden lg:inline">
                · {item.supplier}
              </span>
            )}

            {typeof item.lastPrice === 'number' && item.lastPrice > 0 && (
              <span className="text-[11px] text-[#3E482A] font-medium font-price tabular-nums shrink-0 hidden xl:inline">
                · {formatBRL(item.lastPrice)}
              </span>
            )}
          </div>

          {/* Right: Compact Inline Stock Stepper + Edit Trigger */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center bg-[#FBF7F0] border border-[#2D1C15]/14 rounded-[4px] overflow-hidden">
              <button
                type="button"
                disabled={item.currentStock <= 0}
                onClick={() => void handleStepStock(item, -1)}
                aria-label={`Diminuir 1 ${item.unit} de ${item.name}`}
                title="Diminuir 1"
                className="h-[28px] w-[26px] inline-flex items-center justify-center text-[#4F362B] hover:bg-[#EFE6D8] hover:text-[#2D1C15] disabled:opacity-30 transition-colors"
              >
                <Minus className="w-3 h-3" />
              </button>

              <button
                type="button"
                onClick={() => toggleEditRow(item)}
                title={`Editar contagem de ${item.name}`}
                className={`min-w-[54px] h-[28px] px-1.5 border-x border-[#2D1C15]/10 bg-[#FFFFFF] hover:bg-[#FAF6EA] font-price tabular-nums text-[12px] font-semibold whitespace-nowrap transition-colors ${
                  isLow ? 'text-[#8F6415]' : 'text-[#2D1C15]'
                }`}
              >
                {formatQty(item.currentStock)}{' '}
                <span className="text-[10.5px] font-normal text-[#6B4D3E]">
                  {item.unit}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleStepStock(item, 1)}
                aria-label={`Aumentar 1 ${item.unit} de ${item.name}`}
                title="Aumentar 1"
                className="h-[28px] w-[26px] inline-flex items-center justify-center text-[#3E482A] hover:bg-[#EFE6D8] transition-colors"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div data-supply-menu-root="true" className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenMenuKey((prev) => (prev === itemMenuKey ? null : itemMenuKey))
                }
                aria-haspopup="menu"
                aria-expanded={isItemMenuOpen}
                aria-label={`Ações de ${item.name}`}
                title={`Ações de ${item.name}`}
                className={`h-[28px] w-[28px] rounded-[4px] inline-flex items-center justify-center transition-colors border ${
                  isItemMenuOpen || isEditing
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/14 text-[#4F362B] hover:bg-[#F6EFE6] hover:text-[#2D1C15]'
                }`}
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {isItemMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1 z-40 w-48 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg shadow-[0_12px_28px_rgba(45,28,21,0.16)] p-1 space-y-0.5 text-left"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenuKey(null);
                      toggleEditRow(item);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>{isEditing ? 'Fechar edição' : 'Editar / Contar'}</span>
                  </button>

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() =>
                          openScopedAddItem(
                            item.category,
                            item.subGroup?.trim() || 'Geral',
                            `sub:${item.category}::${item.subGroup?.trim() || 'Geral'}`,
                            `Novo item em ${item.subGroup?.trim() || SUPPLY_CATEGORY_LABELS[item.category]}`,
                            item
                          )
                        }
                        className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Adicionar aqui</span>
                      </button>

                      <div className="my-0.5 border-t border-[#2D1C15]/10" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuKey(null);
                          setConfirmDeleteId(item.id);
                        }}
                        className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-red-700 hover:bg-red-50 flex items-center gap-2 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Excluir item</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline Single-Item Delete Confirmation (triggered directly from ⋮ menu) */}
        {isAdmin && confirmDeleteId === item.id && !isEditing && (
          <div className="mt-2 pt-2 border-t border-red-200 flex flex-wrap items-center justify-between gap-2 bg-red-50/70 rounded-md px-2.5 py-2">
            <span className="text-xs font-semibold text-red-800">
              Excluir "{item.name}" do estoque?
            </span>
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="adm-btn adm-btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDeleteFromEdit(item)}
                className="min-h-[34px] px-3 rounded-[4px] bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {saving ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        )}

        {/* Inline Unified Edit & Exact Count Drawer */}
        {isEditing && (
          <div className="pt-2.5 mt-2 border-t border-[#2D1C15]/10 space-y-3">
            {/* 1. Contagem Exata & Troca de Unidade */}
            <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 p-2.5 sm:p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B4D3E]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <span className="font-semibold text-[#2D1C15]">
                    Contagem exata
                  </span>
                  {item.supplier && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.supplier}</span>
                    </>
                  )}
                  {typeof item.lastPrice === 'number' && item.lastPrice > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-price tabular-nums">
                        {formatBRL(item.lastPrice)}
                      </span>
                    </>
                  )}
                </div>

                {familyUnits.length > 1 && (
                  <div
                    role="tablist"
                    aria-label="Unidade de contagem"
                    className="inline-flex items-center p-0.5 rounded-md bg-[#F2EAE0] border border-[#2D1C15]/10 shrink-0"
                  >
                    {familyUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        role="tab"
                        aria-selected={countUnit === u}
                        onClick={() => handleSwitchCountUnit(u)}
                        className={`min-h-[26px] px-2 rounded-[3px] text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          countUnit === u
                            ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-[0_1px_2px_rgba(45,28,21,0.08)]'
                            : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCommitExactCount(item);
                }}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={parsedCountInput <= 0}
                    onClick={() => void handleStepStock(item, -1)}
                    aria-label="Diminuir 1"
                    className="min-h-[34px] w-[36px] rounded-[4px] bg-[#FAF8F4] border border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFEAE0] disabled:opacity-35 inline-flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={countInputStr}
                      onChange={(e) => setCountInputStr(e.target.value)}
                      aria-label={`Quantidade contada de ${item.name} em ${countUnit}`}
                      className="w-[78px] min-h-[34px] px-2 rounded-[4px] bg-[#FFFFFF] border border-[#3E482A]/40 text-center font-price tabular-nums text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                    />
                    <span className="text-xs font-medium text-[#6B4D3E]">
                      {countUnit}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleStepStock(item, 1)}
                    aria-label="Aumentar 1"
                    className="min-h-[34px] w-[36px] rounded-[4px] bg-[#FAF8F4] border border-[#2D1C15]/14 text-[#3E482A] hover:bg-[#EFEAE0] inline-flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>

                  {convertedPreview !== null && (
                    <span className="text-[11.5px] font-price tabular-nums text-[#3E482A] font-medium pl-1">
                      = {formatSupplyQty(convertedPreview)} {item.unit}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  {!isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemId(null);
                        setCountingItemId(null);
                        setEditDraft(null);
                      }}
                      className="adm-btn adm-btn-secondary"
                    >
                      Fechar
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="adm-btn adm-btn-primary disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Salvar contagem</span>
                  </button>
                </div>
              </form>
            </div>

            {/* 2. Edição de Cadastro & Exclusão (Admin) */}
            {isAdmin && editDraft && (
              <form
                onSubmit={(e) => void handleSaveEditedItem(e, item)}
                className="space-y-3"
              >
                {renderFormFields(
                  editDraft,
                  setEditDraft,
                  `supply-sg-edit-${item.id}`,
                  'edit'
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2D1C15]/10">
                  <div>
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-red-700">
                          Excluir este item?
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="adm-btn adm-btn-secondary"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleDeleteFromEdit(item)}
                          className="min-h-[34px] px-3 rounded-[4px] bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-semibold"
                        >
                          Confirmar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="min-h-[34px] px-2.5 rounded-[4px] text-xs font-semibold text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Excluir</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemId(null);
                        setCountingItemId(null);
                        setEditDraft(null);
                        setConfirmDeleteId(null);
                      }}
                      className="adm-btn adm-btn-secondary"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="adm-btn adm-btn-primary disabled:opacity-50"
                    >
                      {saving ? 'Salvando...' : 'Salvar alterações'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    );
  };

  const ledgerHeading = onlyLowStock
    ? 'Itens Abaixo do Mínimo'
    : filterCategory !== 'todos'
      ? SUPPLY_CATEGORY_LABELS[filterCategory]
      : 'Insumos Cadastrados';

  const visibleAlphaItems = alphaFilteredItems.slice(0, visibleAlphaLimit);
  const remainingAlphaCount = Math.max(
    0,
    alphaFilteredItems.length - visibleAlphaItems.length
  );

  return (
    <div id="supplies-sec-list" className="space-y-3.5 font-brand-sans">
      {/* 1. Compact Header Bar (Exact Ruas e Locais Pattern) */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="min-w-0">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Insumos & Estoque</span>
              </h2>
              <span className="text-xs text-[#6B4D3E] font-price tabular-nums">
                {supplyItems.length} {supplyItems.length === 1 ? 'item' : 'itens'}
                {minAlertsEnabled && lowStockItems.length > 0 && (
                  <>
                    {' · '}
                    <span className="text-[#8F6415] font-semibold">
                      {lowStockItems.length} para repor
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={openAddItem}
                aria-expanded={showAddPanel}
                className={
                  showAddPanel
                    ? 'adm-btn adm-btn-secondary'
                    : 'adm-btn adm-btn-primary'
                }
              >
                {showAddPanel ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Fechar</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Insumo</span>
                  </>
                )}
              </button>
            )}

            {/* Compact Overflow Menu for Compras, Impressão, Guia CNPJ & Catálogo Base */}
            <div ref={toolsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={toolsMenuOpen}
                className="adm-btn adm-btn-secondary"
              >
                <MoreHorizontal className="w-3.5 h-3.5 text-[#3E482A]" />
                <span className="hidden xs:inline">Ferramentas</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>

              {toolsMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 z-40 w-60 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg shadow-[0_12px_28px_rgba(45,28,21,0.14)] p-1.5 space-y-0.5 text-left"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => enterListSelectionMode()}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-semibold text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Montar Lista (Selecionar)</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={shoppingListItems.length === 0}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      setExportPayload(
                        buildPortableExportPayloadForItems(
                          shoppingListItems,
                          lowStockItems.length > 0
                            ? 'Lista de Reposição'
                            : 'Lista de Insumos'
                        )
                      );
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-45 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Exportar (.txt / .doc / .csv)</span>
                    </span>
                    <span className="font-price text-[11px] text-[#6B4D3E]">
                      {shoppingListItems.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      refreshSavedLists();
                      setShowSavedListsPanel((prev) => !prev);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Bookmark className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Listas Salvas</span>
                    </span>
                    <span className="font-price text-[11px] text-[#6B4D3E]">
                      {savedLists.length}
                    </span>
                  </button>

                  <div className="my-1 border-t border-[#2D1C15]/10" />

                  <button
                    type="button"
                    role="menuitem"
                    disabled={shoppingListItems.length === 0}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      void handleCopyShoppingList();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-45 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      {copiedList ? (
                        <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      )}
                      <span>
                        {copiedList ? 'Lista Copiada' : 'Copiar Lista Rápida'}
                      </span>
                    </span>
                    <span className="font-price text-[11px] text-[#6B4D3E]">
                      {shoppingListItems.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={shoppingListItems.length === 0}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      handleSendShoppingListWhatsApp();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-45 flex items-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Enviar Lista no WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      setShowPrintChecklistModal(true);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Imprimir Checklist 80mm</span>
                  </button>

                  <div className="my-1 border-t border-[#2D1C15]/10" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      handleToggleMinAlerts();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      {minAlertsEnabled ? (
                        <Bell className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      ) : (
                        <BellOff className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                      )}
                      <span>Alertas de mínimo / Repor</span>
                    </span>
                    <span
                      className={`text-[10.5px] font-semibold ${
                        minAlertsEnabled ? 'text-[#3E482A]' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {minAlertsEnabled ? 'Ativo' : 'Desativado'}
                    </span>
                  </button>

                  {isAdmin && itemsWithMinCount > 0 && (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={saving}
                      onClick={() => {
                        setToolsMenuOpen(false);
                        setConfirmClearAllMins(true);
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-50 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <X className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                        <span>Limpar mínimos definidos</span>
                      </span>
                      <span className="font-price text-[11px] text-[#6B4D3E]">
                        {itemsWithMinCount}
                      </span>
                    </button>
                  )}

                  <div className="my-1 border-t border-[#2D1C15]/10" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      setShowAddPanel(false);
                      setShowCnpjGuide((prev) => !prev);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>
                      {showCnpjGuide ? 'Ocultar Guia CNPJ' : 'Guia de Compras CNPJ'}
                    </span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={saving}
                      onClick={() => {
                        setToolsMenuOpen(false);
                        void handleSeedCatalog();
                      }}
                      className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] disabled:opacity-50 flex items-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Carregar Catálogo Base</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold border flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border-red-300 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
            className="text-[#6B4D3E] hover:text-[#2D1C15] p-0.5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quiet Inline Controls when Minimum Alerts are Active */}
      {isAdmin && minAlertsEnabled && itemsWithMinCount > 0 && !confirmClearAllMins && (
        <div className="rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/12 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5C4335]">
          <span>
            Alertas de mínimo ativos em{' '}
            <strong className="font-semibold text-[#2D1C15]">
              {itemsWithMinCount} {itemsWithMinCount === 1 ? 'item' : 'itens'}
            </strong>
            . Clique em qualquer item para editar ou remover o mínimo individual.
          </span>
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setConfirmClearAllMins(true)}
              className="min-h-[28px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/14 hover:bg-[#EFE7DA] text-[11px] font-semibold text-[#2D1C15]"
            >
              Zerar todos
            </button>
            <button
              type="button"
              onClick={handleToggleMinAlerts}
              className="min-h-[28px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/14 hover:bg-[#EFE7DA] text-[11px] font-semibold text-[#6B4D3E]"
            >
              Desativar alertas
            </button>
          </div>
        </div>
      )}

      {/* Inline Confirmation to Clear All Defined Minimums */}
      {isAdmin && confirmClearAllMins && itemsWithMinCount > 0 && (
        <div className="rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/14 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#2D1C15]">
            Remover o mínimo definido de{' '}
            <strong className="font-semibold">
              {itemsWithMinCount} {itemsWithMinCount === 1 ? 'item' : 'itens'}
            </strong>
            ? A contagem atual de estoque não será alterada.
          </span>
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setConfirmClearAllMins(false)}
              className="adm-btn adm-btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleClearAllMinStocks()}
              className="adm-btn adm-btn-primary disabled:opacity-50"
            >
              {saving ? 'Limpando...' : 'Confirmar limpeza'}
            </button>
          </div>
        </div>
      )}

      {/* On-Demand CNPJ Purchasing Guide */}
      {showCnpjGuide && (
        <CnpjPurchasingGuideCard
          compact
          onClose={() => setShowCnpjGuide(false)}
        />
      )}

      {/* Collapsible Add New Supply Form */}
      {isAdmin && showAddPanel && (
        <form
          id="supplies-sec-form"
          onSubmit={handleSaveNewItem}
          className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#2D1C15]">
              Cadastrar Novo Insumo
            </h3>
            <button
              type="button"
              onClick={() => setShowAddPanel(false)}
              aria-label="Fechar novo insumo"
              className="p-1 text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {renderFormFields(addDraft, setAddDraft, 'supply-sg-add', 'add')}

          <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#2D1C15]/10">
            <button
              type="button"
              onClick={() => setShowAddPanel(false)}
              className="adm-btn adm-btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="adm-btn adm-btn-primary disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Adicionar Insumo'}
            </button>
          </div>
        </form>
      )}

      {/* 2. Symmetrical Category Switcher (Exact Ruas e Locais Component) */}
      <SubsectionJumpBar
        activeId={activeNavId}
        onSelect={handleNavSelect}
        items={[
          { id: 'todos', label: 'Ver Tudo', count: supplyItems.length },
          ...(minAlertsEnabled && itemsWithMinCount > 0
            ? [
                {
                  id: 'baixo',
                  label: 'Repor / Baixo',
                  count: lowStockItems.length,
                  tone: (lowStockItems.length > 0 ? 'alert' : 'default') as
                    | 'alert'
                    | 'default',
                },
              ]
            : []),
          ...SUPPLY_CATEGORY_ORDER.map((cat) => ({
            id: cat,
            label: SUPPLY_CATEGORY_LABELS[cat],
            count: categoryCounts[cat],
          })),
        ]}
      />

      {/* Saved Portable Lists Drawer (On-Demand) */}
      {showSavedListsPanel && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#2D1C15] inline-flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Listas Salvas ({savedLists.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowSavedListsPanel(false)}
              aria-label="Fechar listas salvas"
              className="p-1 text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {savedLists.length === 0 ? (
            <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] rounded-lg px-3 py-3 text-center">
              Nenhuma lista salva ainda. Use <strong>Montar Lista</strong> para selecionar itens e salvar um modelo.
            </p>
          ) : (
            <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/10 rounded-lg overflow-hidden">
              {savedLists.map((saved) => (
                <div
                  key={saved.id}
                  className="px-3 py-2 bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#2D1C15] truncate">{saved.title}</p>
                    <p className="text-[11px] text-[#6B4D3E]">
                      Salva em {saved.createdAtLabel}
                      {saved.itemIds ? ` · ${saved.itemIds.length} itens` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {saved.itemIds && saved.itemIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowSavedListsPanel(false);
                          enterListSelectionMode(saved.itemIds);
                        }}
                        className="min-h-[30px] px-2.5 rounded-md bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15]"
                      >
                        Editar seleção
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExportPayload({
                          defaultTitle: saved.title,
                          subtitle: `Salva em ${saved.createdAtLabel}`,
                          source: saved.source,
                          plainText: saved.plainText,
                          whatsAppText: saved.whatsAppText,
                          csvHeaders: saved.csvHeaders,
                          csvRows: saved.csvRows,
                          itemIds: saved.itemIds,
                        })
                      }
                      className="min-h-[30px] px-2.5 rounded-md bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold"
                    >
                      Abrir / Enviar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteSavedPortableList(saved.id);
                        refreshSavedLists();
                      }}
                      aria-label={`Excluir ${saved.title}`}
                      className="p-1.5 rounded hover:bg-red-50 text-[#6B4D3E] hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Panoramic Single-Line Ledger Card (Ruas e Locais Standard — Natural Page Scroll) */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-2.5">
        {/* Active List Selection Bar ("Montar Lista" -> Confirmar) */}
        {listSelectionMode && (
          <div className="rounded-lg bg-[#EEF3EB] border border-[#3E482A]/30 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#2D1C15] inline-flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>
                Montar Lista · {selectedListIds.length}{' '}
                {selectedListIds.length === 1 ? 'selecionado' : 'selecionados'}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => {
                  const visibleIds = filteredItems.map((i) => i.id);
                  const allVisibleSelected =
                    visibleIds.length > 0 &&
                    visibleIds.every((id) => selectedListIds.includes(id));
                  if (allVisibleSelected) {
                    setSelectedListIds((prev) =>
                      prev.filter((id) => !visibleIds.includes(id))
                    );
                  } else {
                    setSelectedListIds((prev) =>
                      Array.from(new Set([...prev, ...visibleIds]))
                    );
                  }
                }}
                className="adm-btn adm-btn-secondary"
              >
                {filteredItems.length > 0 &&
                filteredItems.every((i) => selectedListIds.includes(i.id))
                  ? 'Desmarcar visíveis'
                  : 'Marcar visíveis'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setListSelectionMode(false);
                  setSelectedListIds([]);
                }}
                className="adm-btn adm-btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={selectedListIds.length === 0}
                onClick={handleConfirmSelectedList}
                className="adm-btn adm-btn-primary disabled:opacity-45"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirmar Lista ({selectedListIds.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Ledger Header + Search + Grupos/A–Z Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15]">
              {ledgerHeading}{' '}
              <span className="font-price tabular-nums text-xs font-semibold text-[#6B4D3E]">
                · {filteredItems.length} de {supplyItems.length}
              </span>
            </h3>
            <span className="text-[11px] text-[#6B4D3E]/85 hidden lg:inline-flex items-center gap-2">
              <span>−/+ Ajuste rápido</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MoreVertical className="w-3 h-3 text-[#3E482A]" /> Adicionar, editar ou excluir
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-2 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-md px-2.5 min-h-[34px] flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar insumo, fornecedor..."
                aria-label="Filtrar insumo"
                className="w-full bg-transparent text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Modo de exibição"
              className="inline-flex items-center p-0.5 rounded-md bg-[#F2EAE0]/90 border border-[#2D1C15]/10 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'grouped'}
                onClick={() => setViewMode('grouped')}
                className={`min-h-[30px] px-2.5 rounded-[3px] text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'grouped'
                    ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-[0_1px_2px_rgba(45,28,21,0.08)]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                Grupos
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'alphabetical'}
                onClick={() => setViewMode('alphabetical')}
                className={`min-h-[30px] px-2.5 rounded-[3px] text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                  viewMode === 'alphabetical'
                    ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-[0_1px_2px_rgba(45,28,21,0.08)]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                A–Z
              </button>
            </div>
          </div>
        </div>

        {/* Contextual Secondary Strip: Subgroups OR Expand/Collapse All OR A–Z Letter Jump */}
        {(availableSubGroups.length > 1 ||
          (viewMode === 'grouped' && !isAutoExpanded && groupedHierarchy.length > 1) ||
          (viewMode === 'alphabetical' && availableLetters.length > 4)) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 border-t border-[#2D1C15]/8">
            {availableSubGroups.length > 1 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto py-1 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterSubGroup('todos')}
                  className={`min-h-[28px] px-2.5 rounded-[3px] font-semibold transition-colors whitespace-nowrap ${
                    filterSubGroup === 'todos'
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#F8F2EA] text-[#5C4335] hover:bg-[#EFE5D8] hover:text-[#2D1C15]'
                  }`}
                >
                  Todos os subgrupos
                </button>
                {availableSubGroups.map((sg) => (
                  <button
                    key={sg.name}
                    type="button"
                    onClick={() => setFilterSubGroup(sg.name)}
                    className={`min-h-[28px] px-2.5 rounded-[3px] font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                      filterSubGroup === sg.name
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA] text-[#5C4335] hover:bg-[#EFE5D8] hover:text-[#2D1C15]'
                    }`}
                  >
                    <span>{sg.name}</span>
                    <span
                      className={`font-price tabular-nums text-[10.5px] ${
                        filterSubGroup === sg.name ? 'opacity-85' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {sg.count}
                    </span>
                  </button>
                ))}
              </div>
            ) : viewMode === 'alphabetical' && availableLetters.length > 4 ? (
              <div
                aria-label="Atalho por letra inicial"
                className="flex flex-wrap items-center gap-1 py-1"
              >
                <button
                  type="button"
                  onClick={() => setAlphaLetter('')}
                  className={`min-h-[26px] px-2 rounded-[3px] text-[11px] font-semibold transition-colors ${
                    alphaLetter === ''
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#F8F2EA] text-[#5C4335] hover:bg-[#EFE5D8]'
                  }`}
                >
                  Todas
                </button>
                {availableLetters.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() =>
                      setAlphaLetter((prev) => (prev === letter ? '' : letter))
                    }
                    className={`min-h-[26px] min-w-[26px] px-1.5 rounded-[3px] text-[11px] font-price font-semibold transition-colors ${
                      alphaLetter === letter
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA] text-[#5C4335] hover:bg-[#EFE5D8]'
                    }`}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[11.5px] text-[#6B4D3E] py-1">
                Clique em um grupo para abrir ou recolher os itens.
              </span>
            )}

            {viewMode === 'grouped' && !isAutoExpanded && groupedHierarchy.length > 1 && (
              <button
                type="button"
                onClick={toggleAllGroups}
                className="min-h-[28px] px-2.5 rounded-[3px] text-[11.5px] font-semibold text-[#3E482A] hover:bg-[#F6EFE6] transition-colors whitespace-nowrap ml-auto"
              >
                {allGroupsExpanded ? 'Recolher grupos' : 'Abrir todos'}
              </button>
            )}
          </div>
        )}

        {/* List Body — Natural Page Scroll (Zero Nested Scroll Traps) */}
        {isLoading && supplyItems.length === 0 ? (
          <SupplyListSkeleton />
        ) : filteredItems.length === 0 ? (
          <div className="py-10 text-center space-y-3 border border-[#2D1C15]/10 rounded-lg bg-[#FAF8F4]/50">
            <p className="text-xs font-medium text-[#6B4D3E]">
              Nenhum insumo encontrado neste filtro.
            </p>
            <div className="flex items-center justify-center gap-2">
              {(searchQuery || filterCategory !== 'todos' || onlyLowStock || alphaLetter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterCategory('todos');
                    setFilterSubGroup('todos');
                    setOnlyLowStock(false);
                    setAlphaLetter('');
                  }}
                  className="adm-btn adm-btn-secondary"
                >
                  Limpar filtros
                </button>
              )}
              {isAdmin && supplyItems.length === 0 && (
                <button
                  type="button"
                  onClick={() => void handleSeedCatalog()}
                  className="adm-btn adm-btn-primary"
                >
                  Carregar catálogo base (57 itens)
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'alphabetical' ? (
          <div className="space-y-2.5">
            <div className="border border-[#2D1C15]/10 rounded-lg divide-y divide-[#2D1C15]/8 bg-[#FFFFFF]">
              {visibleAlphaItems.map((item) => renderSupplyRow(item, true))}
            </div>
            {remainingAlphaCount > 0 && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleAlphaLimit((prev) => prev + 50)}
                  className="adm-btn adm-btn-secondary"
                >
                  Mostrar mais ({remainingAlphaCount} restantes)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {groupedHierarchy.map((group) => {
              const expanded = isGroupExpanded(group.category);
              const secScopeKey = `sec:${group.category}`;
              const isSecMenuOpen = openMenuKey === secScopeKey;
              const groupAllItems = group.subGroups.flatMap((sg) => sg.items);
              const isSecBulkDelete = bulkDeleteScope?.scopeKey === secScopeKey;

              return (
                <div
                  key={group.category}
                  className="border border-[#2D1C15]/10 rounded-lg bg-[#FFFFFF]"
                >
                  {/* Collapsible Category Header + 3-Dot Section Actions Menu */}
                  <div
                    className={`min-h-[40px] px-3 py-1.5 flex items-center justify-between gap-2 transition-colors ${
                      expanded
                        ? 'bg-[#FAF6EA]/80 border-b border-[#2D1C15]/10 rounded-t-lg'
                        : 'bg-[#FFFFFF] hover:bg-[#FBF7F0] rounded-lg'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => toggleGroup(group.category)}
                      className="flex-1 min-w-0 py-0.5 text-left flex items-center justify-between gap-2"
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#2D1C15] truncate">
                          {group.label}
                        </span>
                        <span className="text-xs text-[#6B4D3E] font-price tabular-nums shrink-0">
                          {group.totalCount}{' '}
                          {group.totalCount === 1 ? 'item' : 'itens'}
                        </span>
                        {group.lowCount > 0 && (
                          <span className="text-[11.5px] font-semibold text-[#8F6415] shrink-0">
                            · {group.lowCount} repor
                          </span>
                        )}
                      </div>
                      <span className="text-[#6B4D3E]/80 shrink-0">
                        {expanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {isAdmin && (
                      <div data-supply-menu-root="true" className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuKey((prev) =>
                              prev === secScopeKey ? null : secScopeKey
                            );
                          }}
                          aria-haspopup="menu"
                          aria-expanded={isSecMenuOpen}
                          aria-label={`Ações da seção ${group.label}`}
                          title={`Ações de ${group.label}`}
                          className={`h-[28px] w-[28px] rounded-[4px] inline-flex items-center justify-center border transition-colors ${
                            isSecMenuOpen
                              ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                              : 'bg-[#FFFFFF]/85 border-[#2D1C15]/14 text-[#4F362B] hover:bg-[#F6EFE6] hover:text-[#2D1C15]'
                          }`}
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {isSecMenuOpen && (
                          <div
                            role="menu"
                            className="absolute right-0 top-full mt-1 z-40 w-52 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg shadow-[0_12px_28px_rgba(45,28,21,0.16)] p-1 space-y-0.5 text-left"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() =>
                                openScopedAddItem(
                                  group.category,
                                  group.subGroups[0]?.name ||
                                    SUPPLY_SUBGROUPS_BY_CATEGORY[group.category]?.[0] ||
                                    'Geral',
                                  secScopeKey,
                                  `Novo item em ${group.label}`
                                )
                              }
                              className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Adicionar item aqui</span>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() =>
                                enterListSelectionMode(
                                  Array.from(
                                    new Set([
                                      ...selectedListIds,
                                      ...groupAllItems.map((i) => i.id),
                                    ])
                                  ),
                                  group.category
                                )
                              }
                              className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                            >
                              <CheckSquare className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Selecionar p/ lista</span>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuKey(null);
                                setOpenGroups((prev) => ({
                                  ...prev,
                                  [group.category]: true,
                                }));
                                if (groupAllItems[0]) {
                                  toggleEditRow(groupAllItems[0]);
                                }
                              }}
                              className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Editar itens da seção</span>
                            </button>

                            <div className="my-0.5 border-t border-[#2D1C15]/10" />

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenGroups((prev) => ({
                                  ...prev,
                                  [group.category]: true,
                                }));
                                openBulkDeleteMode(
                                  secScopeKey,
                                  group.label,
                                  groupAllItems
                                );
                              }}
                              className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-red-700 hover:bg-red-50 flex items-center gap-2 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Excluir itens...</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Inline Add Form for this Section */}
                  {isAdmin && inlineAddTarget?.scopeKey === secScopeKey && (
                    <form
                      onSubmit={handleSaveNewItem}
                      className="p-3 bg-[#FBF7F0] border-b border-[#2D1C15]/10 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2D1C15]">
                          {inlineAddTarget.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInlineAddTarget(null)}
                          aria-label="Fechar cadastro"
                          className="p-1 text-[#6B4D3E] hover:text-[#2D1C15]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {renderFormFields(
                        addDraft,
                        setAddDraft,
                        `supply-sg-sec-${group.category}`,
                        'add'
                      )}
                      <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[#2D1C15]/10">
                        <button
                          type="button"
                          onClick={() => setInlineAddTarget(null)}
                          className="adm-btn adm-btn-secondary"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={saving}
                          className="adm-btn adm-btn-primary disabled:opacity-50"
                        >
                          {saving ? 'Salvando...' : 'Adicionar'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Bulk Delete Bar for this Section */}
                  {isAdmin && isSecBulkDelete && bulkDeleteScope && (
                    <div className="px-3 py-2 bg-red-50/80 border-b border-red-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-red-800">
                        Marque os itens de {bulkDeleteScope.label} para excluir (
                        {selectedDeleteIds.length} selecionado
                        {selectedDeleteIds.length === 1 ? '' : 's'})
                      </span>
                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedDeleteIds(
                              selectedDeleteIds.length === bulkDeleteScope.itemIds.length
                                ? []
                                : [...bulkDeleteScope.itemIds]
                            )
                          }
                          className="adm-btn adm-btn-secondary"
                        >
                          {selectedDeleteIds.length === bulkDeleteScope.itemIds.length
                            ? 'Desmarcar'
                            : 'Marcar todos'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBulkDeleteScope(null);
                            setSelectedDeleteIds([]);
                          }}
                          className="adm-btn adm-btn-secondary"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={saving || selectedDeleteIds.length === 0}
                          onClick={() => void handleConfirmBulkDelete()}
                          className="min-h-[34px] px-3 rounded-[4px] bg-red-700 hover:bg-red-800 disabled:opacity-45 text-white text-xs font-semibold"
                        >
                          {saving
                            ? 'Excluindo...'
                            : `Excluir (${selectedDeleteIds.length})`}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Subgroups & Single-Line Ledger Rows */}
                  {expanded && (
                    <div>
                      {group.subGroups.map((sg, sgIdx) => {
                        const subScopeKey = `sub:${group.category}::${sg.name}`;
                        const isSubMenuOpen = openMenuKey === subScopeKey;
                        const isSubBulkDelete = bulkDeleteScope?.scopeKey === subScopeKey;
                        const isRenamingThisSub =
                          renamingSubGroup?.category === group.category &&
                          renamingSubGroup?.oldName === sg.name;

                        return (
                          <div key={sg.name}>
                            <div
                              className={`flex items-center justify-between gap-2 px-3 py-1 bg-[#FBF7F0]/90 text-[11px] font-semibold text-[#6B4D3E] border-b border-[#2D1C15]/8 ${
                                sgIdx > 0 ? 'border-t border-[#2D1C15]/10' : ''
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="truncate">{sg.name}</span>
                                <span className="font-price tabular-nums text-[#6B4D3E]/75 shrink-0">
                                  · {sg.items.length}
                                </span>
                              </div>

                              {isAdmin && (
                                <div data-supply-menu-root="true" className="relative shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenMenuKey((prev) =>
                                        prev === subScopeKey ? null : subScopeKey
                                      )
                                    }
                                    aria-haspopup="menu"
                                    aria-expanded={isSubMenuOpen}
                                    aria-label={`Ações da subseção ${sg.name}`}
                                    title={`Ações de ${sg.name}`}
                                    className={`h-[24px] w-[24px] rounded-[4px] inline-flex items-center justify-center transition-colors ${
                                      isSubMenuOpen
                                        ? 'bg-[#2D1C15] text-[#FAF6EA]'
                                        : 'text-[#6B4D3E] hover:bg-[#EFE6D8] hover:text-[#2D1C15]'
                                    }`}
                                  >
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </button>

                                  {isSubMenuOpen && (
                                    <div
                                      role="menu"
                                      className="absolute right-0 top-full mt-1 z-40 w-52 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg shadow-[0_12px_28px_rgba(45,28,21,0.16)] p-1 space-y-0.5 text-left font-normal"
                                    >
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() =>
                                          openScopedAddItem(
                                            group.category,
                                            sg.name,
                                            subScopeKey,
                                            `Novo item em ${sg.name}`
                                          )
                                        }
                                        className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                                      >
                                        <Plus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                                        <span>Adicionar item aqui</span>
                                      </button>

                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() =>
                                          enterListSelectionMode(
                                            Array.from(
                                              new Set([
                                                ...selectedListIds,
                                                ...sg.items.map((i) => i.id),
                                              ])
                                            ),
                                            group.category
                                          )
                                        }
                                        className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                                      >
                                        <CheckSquare className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                                        <span>Selecionar p/ lista</span>
                                      </button>

                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setOpenMenuKey(null);
                                          setInlineAddTarget(null);
                                          setBulkDeleteScope(null);
                                          setSelectedDeleteIds([]);
                                          setRenamingSubGroup({
                                            category: group.category,
                                            oldName: sg.name,
                                            nextName: sg.name,
                                          });
                                        }}
                                        className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                                      >
                                        <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                                        <span>Editar nome da subseção</span>
                                      </button>

                                      <div className="my-0.5 border-t border-[#2D1C15]/10" />

                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() =>
                                          openBulkDeleteMode(
                                            subScopeKey,
                                            sg.name,
                                            sg.items
                                          )
                                        }
                                        className="w-full min-h-[34px] px-2.5 rounded-[4px] text-xs font-medium text-red-700 hover:bg-red-50 flex items-center gap-2 transition-colors"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                        <span>Excluir itens...</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Inline Rename Subgroup Bar */}
                            {isAdmin && isRenamingThisSub && renamingSubGroup && (
                              <form
                                onSubmit={(e) => void handleConfirmRenameSubGroup(e)}
                                className="px-3 py-2 bg-[#FBF7F0] border-b border-[#2D1C15]/10 flex flex-wrap items-center gap-2"
                              >
                                <input
                                  type="text"
                                  value={renamingSubGroup.nextName}
                                  onChange={(e) =>
                                    setRenamingSubGroup({
                                      ...renamingSubGroup,
                                      nextName: e.target.value,
                                    })
                                  }
                                  placeholder="Novo nome da subseção"
                                  maxLength={80}
                                  className="flex-1 min-w-[180px] min-h-[34px] px-2.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                                />
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button
                                    type="button"
                                    onClick={() => setRenamingSubGroup(null)}
                                    className="adm-btn adm-btn-secondary"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={saving}
                                    className="adm-btn adm-btn-primary disabled:opacity-50"
                                  >
                                    {saving ? 'Salvando...' : 'Salvar nome'}
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Inline Add Form for this Subsection */}
                            {isAdmin && inlineAddTarget?.scopeKey === subScopeKey && (
                              <form
                                onSubmit={handleSaveNewItem}
                                className="p-3 bg-[#FBF7F0] border-b border-[#2D1C15]/10 space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-[#2D1C15]">
                                    {inlineAddTarget.title}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setInlineAddTarget(null)}
                                    aria-label="Fechar cadastro"
                                    className="p-1 text-[#6B4D3E] hover:text-[#2D1C15]"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                {renderFormFields(
                                  addDraft,
                                  setAddDraft,
                                  `supply-sg-sub-${group.category}-${sgIdx}`,
                                  'add'
                                )}
                                <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[#2D1C15]/10">
                                  <button
                                    type="button"
                                    onClick={() => setInlineAddTarget(null)}
                                    className="adm-btn adm-btn-secondary"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={saving}
                                    className="adm-btn adm-btn-primary disabled:opacity-50"
                                  >
                                    {saving ? 'Salvando...' : 'Adicionar'}
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Bulk Delete Bar for this Subsection */}
                            {isAdmin && isSubBulkDelete && bulkDeleteScope && (
                              <div className="px-3 py-2 bg-red-50/80 border-b border-red-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-red-800">
                                  Marque os itens de {bulkDeleteScope.label} para excluir (
                                  {selectedDeleteIds.length} selecionado
                                  {selectedDeleteIds.length === 1 ? '' : 's'})
                                </span>
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedDeleteIds(
                                        selectedDeleteIds.length ===
                                          bulkDeleteScope.itemIds.length
                                          ? []
                                          : [...bulkDeleteScope.itemIds]
                                      )
                                    }
                                    className="adm-btn adm-btn-secondary"
                                  >
                                    {selectedDeleteIds.length ===
                                    bulkDeleteScope.itemIds.length
                                      ? 'Desmarcar'
                                      : 'Marcar todos'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setBulkDeleteScope(null);
                                      setSelectedDeleteIds([]);
                                    }}
                                    className="adm-btn adm-btn-secondary"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    disabled={saving || selectedDeleteIds.length === 0}
                                    onClick={() => void handleConfirmBulkDelete()}
                                    className="min-h-[34px] px-3 rounded-[4px] bg-red-700 hover:bg-red-800 disabled:opacity-45 text-white text-xs font-semibold"
                                  >
                                    {saving
                                      ? 'Excluindo...'
                                      : `Excluir (${selectedDeleteIds.length})`}
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="divide-y divide-[#2D1C15]/8">
                              {sg.items.map((item) => renderSupplyRow(item, false))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 80mm Thermal Shopping Checklist Modal (Portal + ESC + Scroll Lock) */}
      {showPrintChecklistModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Lista de Compras 80mm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowPrintChecklistModal(false);
            }}
            className="fixed inset-0 z-[130] bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="comanda-print-root w-full max-w-sm bg-white text-neutral-900 rounded-2xl p-5 space-y-3 shadow-2xl font-mono text-xs max-h-[90dvh] overflow-y-auto">
              <div className="text-center border-b-2 border-dashed border-neutral-800 pb-2.5">
                <svg
                  viewBox="0 0 48 16"
                  className="w-10 h-3.5 mx-auto mb-1 text-neutral-900"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M24 14 V9" />
                  <path d="M24 10 C19 8 15 6 11 4 C14 9 18 11 24 10 Z" />
                  <path d="M24 10 C29 8 33 6 37 4 C34 9 30 11 24 10 Z" />
                </svg>
                <p className="font-black text-sm uppercase tracking-wide">
                  {storeSettings?.storeName || 'FAROFA SUBURBANA'}
                </p>
                <p className="text-[11px] font-bold uppercase mt-0.5">
                  LISTA DE COMPRAS / REPOSIÇÃO (80MM)
                </p>
                <p className="text-[10px] mt-0.5">
                  Emitida em: {new Date().toLocaleString('pt-BR')}
                </p>
                <p className="text-[10px]">
                  Total de itens: {shoppingListItems.length}
                </p>
              </div>

              {shoppingListHierarchy.length === 0 ? (
                <p className="text-center py-4 text-[11px]">
                  Nenhum item pendente para reposição.
                </p>
              ) : (
                <div className="space-y-3">
                  {shoppingListHierarchy.map((group) => (
                    <div
                      key={group.category}
                      className="border-b border-dashed border-neutral-500 pb-2 space-y-1.5"
                    >
                      <p className="font-black text-xs uppercase tracking-wider">
                        [{group.label}]
                      </p>
                      {group.subGroups.map((sg) => (
                        <div key={sg.name} className="space-y-1">
                          <p className="text-[10px] font-bold uppercase text-neutral-700">
                            — {sg.name}
                          </p>
                          {sg.items.map((item) => {
                            const hasMin = minAlertsEnabled && item.minStock > 0;
                            const deficit = hasMin
                              ? Math.max(0, item.minStock - item.currentStock)
                              : 0;
                            return (
                              <div key={item.id} className="text-[11px] leading-snug">
                                <div className="flex justify-between gap-2">
                                  <span>[ ] {item.name}</span>
                                  <strong className="shrink-0">
                                    {deficit > 0
                                      ? `+${formatQty(deficit)} ${item.unit}`
                                      : hasMin
                                        ? `${formatQty(item.currentStock)}/${formatQty(item.minStock)} ${item.unit}`
                                        : `${formatQty(item.currentStock)} ${item.unit}`}
                                  </strong>
                                </div>
                                {(item.supplier ||
                                  (typeof item.lastPrice === 'number' &&
                                    item.lastPrice > 0)) && (
                                  <p className="pl-4 text-[10px] text-neutral-600">
                                    {item.supplier || ''}
                                    {item.supplier && item.lastPrice ? ' · ' : ''}
                                    {item.lastPrice ? formatBRL(item.lastPrice) : ''}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              <div className="no-print flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 min-h-[44px] rounded-lg bg-[#3E482A] text-[#FAF6EA] font-sans font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir 80mm</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintChecklistModal(false)}
                  aria-label="Fechar lista de impressão"
                  className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Portable List Export Modal (WhatsApp, TXT, DOC, CSV, Save Model, Send to Notepad) */}
      <PortableListExportModal
        isOpen={exportPayload !== null}
        payload={exportPayload}
        onClose={() => setExportPayload(null)}
        onSavedList={refreshSavedLists}
      />
    </div>
  );
};

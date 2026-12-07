import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Search,
  Square,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { MenuItemRecord, SiteCmsConfig } from '../../types/order';
import { formatBRL } from '../../data/catalog';
import {
  isBeverageCutout,
  resolveBeverageImage,
} from '../../data/beverageImages';
import {
  deleteMenuItem,
  saveSiteCms,
  updateMenuItemShiftStock,
} from '../../services/firestoreService';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

type QuickPauseFilter =
  | 'todos'
  | 'pausados'
  | 'prato'
  | 'guarnicao'
  | 'porcao'
  | 'bebida';

type PauseGroupId =
  | 'prato'
  | 'guarnicao'
  | 'arroz'
  | 'acompanhamento'
  | 'porcao'
  | 'bebida';

type PauseItemSource =
  | { kind: 'menu'; item: MenuItemRecord }
  | {
      kind: 'cms';
      listKey: 'riceOptions' | 'garnishOptions' | 'accompanimentOptions';
      groupTag: 'Arroz' | 'Guarnição' | 'Acomp.';
      id: string;
      name: string;
      image?: string;
      active: boolean;
    };

interface UnifiedPauseEntry {
  key: string;
  id: string;
  name: string;
  subtitle: string;
  category: 'prato' | 'guarnicao' | 'porcao' | 'bebida';
  groupId: PauseGroupId;
  image?: string;
  isCutout?: boolean;
  active: boolean;
  canDelete: boolean;
  sortOrder: number;
  searchHaystack: string;
  source: PauseItemSource;
}

export function countAllPausedItems(
  menuItems: MenuItemRecord[],
  siteCms?: SiteCmsConfig
): number {
  let count = menuItems.filter((m) => m.active === false).length;
  if (siteCms) {
    count += (siteCms.riceOptions || []).filter(
      (r) => r.id !== 'sem-arroz' && r.active === false
    ).length;
    count += (siteCms.garnishOptions || []).filter(
      (g) => g.id !== 'sem-guarnicao' && g.active === false
    ).length;
    count += (siteCms.accompanimentOptions || []).filter(
      (a) => a.active === false
    ).length;
  }
  return count;
}

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

interface QuickPauseMenuPanelProps {
  menuItems: MenuItemRecord[];
  siteCms?: SiteCmsConfig;
  currentUserUid?: string;
  compactHeight?: boolean;
  onItemReactivated?: (itemName: string, detail?: string) => void;
}

export const QuickPauseMenuPanel: React.FC<QuickPauseMenuPanelProps> = ({
  menuItems,
  siteCms,
  currentUserUid = 'admin',
  onItemReactivated,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] =
    useState<QuickPauseFilter>('todos');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmResumeAll, setConfirmResumeAll] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});
  const [confirmDeleteSelected, setConfirmDeleteSelected] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [optimisticActive, setOptimisticActive] = useState<Record<string, boolean>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  // Clear optimistic overrides once Firestore snapshots reflect the updated state
  useEffect(() => {
    setOptimisticActive({});
  }, [menuItems, siteCms]);

  const unifiedEntries = useMemo<UnifiedPauseEntry[]>(() => {
    const list: UnifiedPauseEntry[] = [];

    for (const item of menuItems) {
      const img =
        item.category === 'bebida'
          ? resolveBeverageImage(
              item.id,
              item.subCategory,
              item.image,
              item.name
            )
          : item.image;
      const isCutout =
        item.category === 'bebida' &&
        isBeverageCutout(item.id, item.subCategory, item.name);

      const entryKey = `menu:${item.id}`;
      const effectiveActive =
        entryKey in optimisticActive ? optimisticActive[entryKey] : item.active !== false;

      list.push({
        key: entryKey,
        id: item.id,
        name: item.name,
        subtitle: formatBRL(item.price),
        category: item.category,
        groupId: item.category,
        image: img,
        isCutout,
        active: effectiveActive,
        canDelete: item.id !== 'prato-do-dia',
        sortOrder: item.sortOrder ?? 99,
        searchHaystack: normalizeSearch(
          `${item.name} ${item.category} ${item.subCategory}`
        ),
        source: { kind: 'menu', item },
      });
    }

    if (siteCms) {
      (siteCms.garnishOptions || [])
        .filter((g) => g.id !== 'sem-guarnicao')
        .forEach((g, idx) => {
          const entryKey = `cms:garnish:${g.id}`;
          const effectiveActive =
            entryKey in optimisticActive ? optimisticActive[entryKey] : g.active !== false;
          list.push({
            key: entryKey,
            id: g.id,
            name: g.name,
            subtitle: 'Guarnição',
            category: 'guarnicao',
            groupId: 'guarnicao',
            image: g.image,
            active: effectiveActive,
            canDelete: true,
            sortOrder: idx,
            searchHaystack: normalizeSearch(`${g.name} guarnicao guarnicoes`),
            source: {
              kind: 'cms',
              listKey: 'garnishOptions',
              groupTag: 'Guarnição',
              id: g.id,
              name: g.name,
              image: g.image,
              active: effectiveActive,
            },
          });
        });

      (siteCms.riceOptions || [])
        .filter((r) => r.id !== 'sem-arroz')
        .forEach((r, idx) => {
          const entryKey = `cms:rice:${r.id}`;
          const effectiveActive =
            entryKey in optimisticActive ? optimisticActive[entryKey] : r.active !== false;
          list.push({
            key: entryKey,
            id: r.id,
            name: r.name,
            subtitle: 'Arroz',
            category: 'guarnicao',
            groupId: 'arroz',
            image: r.image,
            active: effectiveActive,
            canDelete: true,
            sortOrder: 30 + idx,
            searchHaystack: normalizeSearch(`${r.name} arroz guarnicao`),
            source: {
              kind: 'cms',
              listKey: 'riceOptions',
              groupTag: 'Arroz',
              id: r.id,
              name: r.name,
              image: r.image,
              active: effectiveActive,
            },
          });
        });

      (siteCms.accompanimentOptions || []).forEach((a, idx) => {
        const entryKey = `cms:acomp:${a.id}`;
        const effectiveActive =
          entryKey in optimisticActive ? optimisticActive[entryKey] : a.active !== false;
        list.push({
          key: entryKey,
          id: a.id,
          name: a.name,
          subtitle: 'Acompanhamento',
          category: 'guarnicao',
          groupId: 'acompanhamento',
          image: a.image,
          active: effectiveActive,
          canDelete: true,
          sortOrder: 60 + idx,
          searchHaystack: normalizeSearch(
            `${a.name} acompanhamento acompanhamentos feijao farofa guarnicao`
          ),
          source: {
            kind: 'cms',
            listKey: 'accompanimentOptions',
            groupTag: 'Acomp.',
            id: a.id,
            name: a.name,
            image: a.image,
            active: effectiveActive,
          },
        });
      });
    }

    return list;
  }, [menuItems, siteCms, optimisticActive]);

  // Keep selectedKeys synced if items are deleted externally
  useEffect(() => {
    const validKeys = new Set(unifiedEntries.map((e) => e.key));
    setSelectedKeys((prev) => {
      const next: Record<string, boolean> = {};
      let changed = false;
      for (const [k, v] of Object.entries(prev)) {
        if (v && validKeys.has(k)) {
          next[k] = true;
        } else if (v) {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [unifiedEntries]);

  const pausedEntries = useMemo(
    () => unifiedEntries.filter((e) => !e.active),
    [unifiedEntries]
  );

  const selectedEntries = useMemo(
    () => unifiedEntries.filter((e) => Boolean(selectedKeys[e.key])),
    [unifiedEntries, selectedKeys]
  );

  const selectedDeletableEntries = useMemo(
    () => selectedEntries.filter((e) => e.canDelete),
    [selectedEntries]
  );

  const counts = useMemo(() => {
    let prato = 0;
    let guarnicao = 0;
    let porcao = 0;
    let bebida = 0;
    for (const e of unifiedEntries) {
      if (e.category === 'prato') prato += 1;
      else if (e.category === 'guarnicao') guarnicao += 1;
      else if (e.category === 'porcao') porcao += 1;
      else if (e.category === 'bebida') bebida += 1;
    }
    return {
      todos: unifiedEntries.length,
      pausados: pausedEntries.length,
      prato,
      guarnicao,
      porcao,
      bebida,
    };
  }, [unifiedEntries, pausedEntries.length]);

  const filteredEntries = useMemo(() => {
    const normalized = normalizeSearch(query);
    return unifiedEntries
      .filter((entry) => {
        if (categoryFilter === 'pausados') return !entry.active;
        if (categoryFilter !== 'todos' && entry.category !== categoryFilter) {
          return false;
        }
        return true;
      })
      .filter((entry) => {
        if (!normalized) return true;
        return entry.searchHaystack.includes(normalized);
      })
      .sort((a, b) => {
        if (a.active !== b.active) return a.active ? 1 : -1;
        return a.sortOrder - b.sortOrder;
      });
  }, [unifiedEntries, query, categoryFilter]);

  const groupedSections = useMemo(() => {
    const isGroupedMode = categoryFilter === 'todos' && !query.trim();
    if (!isGroupedMode) return null;

    const paused = unifiedEntries
      .filter((e) => !e.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const pratos = unifiedEntries
      .filter((e) => e.groupId === 'prato')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const guarnicoes = unifiedEntries
      .filter((e) => e.groupId === 'guarnicao')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const arroz = unifiedEntries
      .filter((e) => e.groupId === 'arroz')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const acompanhamentos = unifiedEntries
      .filter((e) => e.groupId === 'acompanhamento')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const porcoes = unifiedEntries
      .filter((e) => e.groupId === 'porcao')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const bebidas = unifiedEntries
      .filter((e) => e.groupId === 'bebida')
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const sections: Array<{
      id: string;
      title: string;
      tone?: 'alert';
      items: UnifiedPauseEntry[];
    }> = [];

    if (paused.length > 0 && !selectionMode) {
      sections.push({
        id: 'sec-pausados',
        title: 'Em Falta Agora (Pausados)',
        tone: 'alert',
        items: paused,
      });
    }
    if (pratos.length > 0) {
      sections.push({ id: 'sec-pratos', title: 'Pratos', items: pratos });
    }
    if (guarnicoes.length > 0) {
      sections.push({
        id: 'sec-guarnicoes',
        title: 'Guarnições',
        items: guarnicoes,
      });
    }
    if (arroz.length > 0) {
      sections.push({ id: 'sec-arroz', title: 'Arroz', items: arroz });
    }
    if (acompanhamentos.length > 0) {
      sections.push({
        id: 'sec-acompanhamentos',
        title: 'Acompanhamentos',
        items: acompanhamentos,
      });
    }
    if (porcoes.length > 0) {
      sections.push({
        id: 'sec-porcoes',
        title: 'Porções & Adicionais',
        items: porcoes,
      });
    }
    if (bebidas.length > 0) {
      sections.push({ id: 'sec-bebidas', title: 'Bebidas', items: bebidas });
    }
    return sections;
  }, [categoryFilter, query, unifiedEntries, selectionMode]);

  const applyBatchActiveState = async (
    entries: UnifiedPauseEntry[],
    nextActive: boolean,
    label: string
  ) => {
    const toChange = entries.filter((e) => e.active !== nextActive);
    if (toChange.length === 0) return;

    setBulkBusy(true);
    setStatusMessage(null);
    setOptimisticActive((prev) => {
      const next = { ...prev };
      for (const e of toChange) next[e.key] = nextActive;
      return next;
    });
    try {
      const menuTargets = toChange.filter((e) => e.source.kind === 'menu');
      const cmsTargets = toChange.filter((e) => e.source.kind === 'cms');

      const tasks: Promise<unknown>[] = menuTargets.map((e) =>
        updateMenuItemShiftStock(
          e.id,
          { active: nextActive },
          e.source.kind === 'menu' ? e.source.item : undefined
        )
      );

      if (cmsTargets.length > 0 && siteCms) {
        const riceIds = new Set(
          cmsTargets
            .filter(
              (e) =>
                e.source.kind === 'cms' && e.source.listKey === 'riceOptions'
            )
            .map((e) => e.id)
        );
        const garnishIds = new Set(
          cmsTargets
            .filter(
              (e) =>
                e.source.kind === 'cms' &&
                e.source.listKey === 'garnishOptions'
            )
            .map((e) => e.id)
        );
        const acompIds = new Set(
          cmsTargets
            .filter(
              (e) =>
                e.source.kind === 'cms' &&
                e.source.listKey === 'accompanimentOptions'
            )
            .map((e) => e.id)
        );

        tasks.push(
          saveSiteCms(
            {
              sections: siteCms.sections,
              riceOptions: siteCms.riceOptions.map((r) =>
                riceIds.has(r.id) ? { ...r, active: nextActive } : r
              ),
              garnishOptions: siteCms.garnishOptions.map((g) =>
                garnishIds.has(g.id) ? { ...g, active: nextActive } : g
              ),
              accompanimentOptions: siteCms.accompanimentOptions.map((a) =>
                acompIds.has(a.id) ? { ...a, active: nextActive } : a
              ),
              customFields: siteCms.customFields || [],
            },
            currentUserUid
          )
        );
      }

      await Promise.all(tasks);
      setStatusMessage(
        nextActive
          ? `${toChange.length} item(ns) de "${label}" reativado(s) na vitrine.`
          : `${toChange.length} item(ns) de "${label}" pausado(s) (em falta).`
      );
      if (nextActive) {
        onItemReactivated?.(
          `${toChange.length} itens de ${label}`,
          'Grupo reativado na vitrine.'
        );
      }
    } catch {
      setOptimisticActive((prev) => {
        const next = { ...prev };
        for (const e of toChange) delete next[e.key];
        return next;
      });
      setStatusMessage(
        `Não foi possível atualizar o grupo "${label}". Tente novamente.`
      );
    } finally {
      setBulkBusy(false);
    }
  };

  const handleToggleEntry = async (entry: UnifiedPauseEntry) => {
    setBusyKey(entry.key);
    setStatusMessage(null);
    const nextActive = !entry.active;
    setOptimisticActive((prev) => ({ ...prev, [entry.key]: nextActive }));

    try {
      if (entry.source.kind === 'menu') {
        await updateMenuItemShiftStock(
          entry.source.item.id,
          { active: nextActive },
          entry.source.item
        );
      } else if (siteCms) {
        const listKey = entry.source.listKey;
        const nextCms: Omit<SiteCmsConfig, 'updatedAtMs'> = {
          sections: siteCms.sections,
          riceOptions:
            listKey === 'riceOptions'
              ? siteCms.riceOptions.map((r) =>
                  r.id === entry.id ? { ...r, active: nextActive } : r
                )
              : siteCms.riceOptions,
          garnishOptions:
            listKey === 'garnishOptions'
              ? siteCms.garnishOptions.map((g) =>
                  g.id === entry.id ? { ...g, active: nextActive } : g
                )
              : siteCms.garnishOptions,
          accompanimentOptions:
            listKey === 'accompanimentOptions'
              ? siteCms.accompanimentOptions.map((a) =>
                  a.id === entry.id ? { ...a, active: nextActive } : a
                )
              : siteCms.accompanimentOptions,
          customFields: siteCms.customFields || [],
        };
        await saveSiteCms(nextCms, currentUserUid);
      }

      setStatusMessage(
        nextActive
          ? `"${entry.name}" voltou para a vitrine.`
          : `"${entry.name}" pausado (em falta). Oculto para clientes agora.`
      );
      if (nextActive) {
        onItemReactivated?.(
          entry.name,
          'Item reativado na vitrine — confirme o estoque físico na cozinha.'
        );
      }
    } catch {
      setOptimisticActive((prev) => {
        const next = { ...prev };
        delete next[entry.key];
        return next;
      });
      setStatusMessage(
        `Não foi possível atualizar "${entry.name}". Verifique sua conexão ou login ADM.`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleResumeAllPaused = async () => {
    if (pausedEntries.length === 0) return;
    await applyBatchActiveState(pausedEntries, true, 'Em Falta');
    setConfirmResumeAll(false);
  };

  const toggleSelectEntry = (entry: UnifiedPauseEntry) => {
    setConfirmDeleteSelected(false);
    setSelectedKeys((prev) => ({
      ...prev,
      [entry.key]: !prev[entry.key],
    }));
  };

  const toggleSelectGroup = (items: UnifiedPauseEntry[]) => {
    setConfirmDeleteSelected(false);
    const selectable = items.filter((i) => i.canDelete);
    if (selectable.length === 0) return;
    const allSelected = selectable.every((i) => Boolean(selectedKeys[i.key]));
    setSelectedKeys((prev) => {
      const next = { ...prev };
      for (const item of selectable) {
        if (allSelected) {
          delete next[item.key];
        } else {
          next[item.key] = true;
        }
      }
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedDeletableEntries.length === 0) return;
    setBulkBusy(true);
    setStatusMessage(null);
    try {
      const menuTargets = selectedDeletableEntries.filter(
        (e) => e.source.kind === 'menu'
      );
      const cmsTargets = selectedDeletableEntries.filter(
        (e) => e.source.kind === 'cms'
      );

      const tasks: Promise<unknown>[] = menuTargets.map((e) =>
        deleteMenuItem(e.id)
      );

      if (cmsTargets.length > 0 && siteCms) {
        const riceDel = new Set(
          cmsTargets
            .filter(
              (e) =>
                e.source.kind === 'cms' && e.source.listKey === 'riceOptions'
            )
            .map((e) => e.id)
        );
        const garnishDel = new Set(
          cmsTargets
            .filter(
              (e) =>
                e.source.kind === 'cms' &&
                e.source.listKey === 'garnishOptions'
            )
            .map((e) => e.id)
        );
        const acompDel = new Set(
          cmsTargets
            .filter(
              (e) =>
                e.source.kind === 'cms' &&
                e.source.listKey === 'accompanimentOptions'
            )
            .map((e) => e.id)
        );

        tasks.push(
          saveSiteCms(
            {
              sections: siteCms.sections,
              riceOptions: siteCms.riceOptions.filter((r) => !riceDel.has(r.id)),
              garnishOptions: siteCms.garnishOptions.filter(
                (g) => !garnishDel.has(g.id)
              ),
              accompanimentOptions: siteCms.accompanimentOptions.filter(
                (a) => !acompDel.has(a.id)
              ),
              customFields: siteCms.customFields || [],
            },
            currentUserUid
          )
        );
      }

      await Promise.all(tasks);
      const deletedCount = selectedDeletableEntries.length;
      setSelectedKeys({});
      setConfirmDeleteSelected(false);
      setSelectionMode(false);
      setStatusMessage(
        `${deletedCount} item(ns) marcado(s) excluído(s) do cardápio com sucesso.`
      );
    } catch {
      setStatusMessage(
        'Não foi possível excluir todos os itens marcados. Tente novamente.'
      );
    } finally {
      setBulkBusy(false);
    }
  };

  const renderPanoramicTile = (entry: UnifiedPauseEntry) => {
    const isPaused = !entry.active;
    const isUpdating = busyKey === entry.key;
    const isChecked = Boolean(selectedKeys[entry.key]);

    if (selectionMode) {
      return (
        <button
          key={entry.key}
          type="button"
          disabled={bulkBusy || !entry.canDelete}
          onClick={() => toggleSelectEntry(entry)}
          aria-pressed={isChecked}
          title={
            !entry.canDelete
              ? 'Item principal do sistema (protegido contra exclusão)'
              : isChecked
                ? `Desmarcar ${entry.name}`
                : `Marcar ${entry.name} para exclusão ou pausa em lote`
          }
          className={`group w-full min-h-[48px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors disabled:opacity-50 ${
            isChecked
              ? 'bg-[#FEF2F2] border-[#DC2626] ring-1 ring-[#DC2626]/30'
              : 'bg-[#FFFFFF] border-[#2D1C15]/14 hover:border-[#DC2626]/45 hover:bg-[#FAF6F0]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`shrink-0 flex items-center justify-center ${
                isChecked ? 'text-[#B91C1C]' : 'text-[#6B4D3E]/70'
              }`}
            >
              {isChecked ? (
                <CheckSquare className="w-4 h-4" />
              ) : (
                <Square className="w-4 h-4" />
              )}
            </span>

            {entry.image ? (
              <img
                src={entry.image}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`w-8 h-8 rounded-[5px] border border-[#2D1C15]/10 bg-[#FFFFFF] shrink-0 ${
                  entry.isCutout ? 'object-contain p-0.5' : 'object-cover'
                } ${isPaused ? 'grayscale opacity-70' : ''}`}
              />
            ) : (
              <span className="w-8 h-8 rounded-[5px] border bg-[#F8F2EA] border-[#2D1C15]/10 text-[#6B4D3E] flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-3.5 h-3.5" />
              </span>
            )}

            <div className="min-w-0 flex-1">
              <p
                className={`text-[12.5px] font-bold leading-tight truncate ${
                  isChecked ? 'text-[#991B1B]' : 'text-[#1C1917]'
                }`}
              >
                {entry.name}
              </p>
              <p className="text-[11px] text-[#6B4D3E] leading-tight mt-0.5 font-price truncate">
                {entry.subtitle} · {isPaused ? 'Pausado' : 'Ativo'}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 px-2 py-1 rounded-[4px] text-[10px] font-extrabold uppercase tracking-wider ${
              !entry.canDelete
                ? 'bg-[#F3EFE8] text-[#78716C]'
                : isChecked
                  ? 'bg-[#B91C1C] text-[#FFFFFF]'
                  : 'bg-[#F8F2EA] text-[#57534E]'
            }`}
          >
            {!entry.canDelete
              ? 'Fixo'
              : isChecked
                ? 'Marcado'
                : 'Marcar'}
          </span>
        </button>
      );
    }

    return (
      <button
        key={entry.key}
        type="button"
        disabled={isUpdating || bulkBusy}
        onClick={() => void handleToggleEntry(entry)}
        aria-pressed={isPaused}
        title={
          isPaused
            ? `Toque para reativar ${entry.name}`
            : `Toque para pausar ${entry.name} (em falta)`
        }
        className={`group w-full min-h-[48px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors disabled:opacity-50 ${
          isPaused
            ? 'bg-[#FEF2F2] border-[#DC2626]/45 hover:bg-[#FEE2E2]'
            : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:border-[#DC2626]/35 hover:bg-[#FAF6F0]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {entry.image ? (
            <img
              src={entry.image}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`w-8 h-8 rounded-[5px] border border-[#2D1C15]/10 bg-[#FFFFFF] shrink-0 ${
                entry.isCutout ? 'object-contain p-0.5' : 'object-cover'
              } ${isPaused ? 'grayscale opacity-70' : ''}`}
            />
          ) : (
            <span
              className={`w-8 h-8 rounded-[5px] border flex items-center justify-center shrink-0 ${
                isPaused
                  ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                  : 'bg-[#F8F2EA] border-[#2D1C15]/10 text-[#6B4D3E]'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p
              className={`text-[12.5px] font-bold leading-tight truncate ${
                isPaused
                  ? 'text-[#991B1B] line-through decoration-[#991B1B]/60'
                  : 'text-[#1C1917]'
              }`}
            >
              {entry.name}
            </p>
            <p className="text-[11px] text-[#6B4D3E] leading-tight mt-0.5 font-price truncate">
              {entry.subtitle}
            </p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className={`shrink-0 w-8 h-8 rounded-[5px] inline-flex items-center justify-center transition-colors ${
            isUpdating
              ? 'bg-[#EFE6D8] text-[#6B4D3E]'
              : isPaused
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#F8F2EA] text-[#3E482A] group-hover:bg-[#FEF2F2] group-hover:text-[#991B1B]'
          }`}
        >
          {isUpdating ? (
            <span className="text-[11px] font-bold">…</span>
          ) : isPaused ? (
            <PlayCircle className="w-4 h-4 shrink-0" />
          ) : (
            <PauseCircle className="w-4 h-4 shrink-0 opacity-80 group-hover:opacity-100" />
          )}
        </span>
      </button>
    );
  };

  const filteredActiveCount = useMemo(
    () => filteredEntries.filter((e) => e.active).length,
    [filteredEntries]
  );
  const filteredPausedCount = useMemo(
    () => filteredEntries.filter((e) => !e.active).length,
    [filteredEntries]
  );

  return (
    <div className="space-y-3 font-brand-sans">
      {/* Compact Top Bar: Instant Search + Selection Mode Toggle + Bulk Resume */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar prato, guarnição, arroz, porção ou bebida..."
            className="w-full min-h-[42px] pl-9 pr-9 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none focus:border-[#3E482A]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => {
              setSelectionMode((prev) => {
                if (prev) {
                  setSelectedKeys({});
                  setConfirmDeleteSelected(false);
                }
                return !prev;
              });
            }}
            className={`min-h-[42px] px-3 rounded-[4px] border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              selectionMode
                ? 'bg-[#B91C1C] border-[#B91C1C] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border-[#2D1C15]/20 text-[#2D1C15] hover:bg-[#FEF2F2] hover:border-[#DC2626]/40 hover:text-[#991B1B]'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 shrink-0" />
            <span>
              {selectionMode ? 'Sair da seleção' : 'Marcar para excluir'}
            </span>
          </button>

          {pausedEntries.length > 0 && !selectionMode && (
            <>
              {confirmResumeAll ? (
                <>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => setConfirmResumeAll(false)}
                    className="min-h-[42px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-xs font-semibold text-[#2D1C15]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void handleResumeAllPaused()}
                    className="min-h-[42px] px-3.5 rounded-[4px] bg-[#3E482A] text-[#FAF6EA] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {bulkBusy
                        ? 'Reativando...'
                        : `Confirmar (${pausedEntries.length})`}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResumeAll(true)}
                  className="min-h-[42px] px-3 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 hover:bg-[#E1EAD9] text-[#3E482A] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reativar tudo ({pausedEntries.length})</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Multi-select batch action bar (Pause / Activate / Delete marked items) */}
      {selectionMode && (
        <div className="rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#991B1B] inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {selectedDeletableEntries.length === 0
                  ? 'Toque nos itens ou em "Marcar grupo" para selecionar os que deseja excluir ou pausar.'
                  : `${selectedDeletableEntries.length} item(ns) marcado(s)`}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            {selectedDeletableEntries.length > 0 && !confirmDeleteSelected && (
              <>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    void applyBatchActiveState(
                      selectedDeletableEntries,
                      false,
                      'itens marcados'
                    )
                  }
                  className="min-h-[34px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[11px] font-bold text-[#2D1C15] hover:bg-[#FAF6F0] whitespace-nowrap"
                >
                  Pausar marcados
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    void applyBatchActiveState(
                      selectedDeletableEntries,
                      true,
                      'itens marcados'
                    )
                  }
                  className="min-h-[34px] px-2.5 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 text-[11px] font-bold text-[#3E482A] hover:bg-[#E1EAD9] whitespace-nowrap"
                >
                  Ativar marcados
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setSelectedKeys({})}
                  className="min-h-[34px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-semibold text-[#57534E] whitespace-nowrap"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setConfirmDeleteSelected(true)}
                  className="min-h-[34px] px-3 rounded-[4px] bg-[#B91C1C] hover:bg-[#991B1B] text-[#FFFFFF] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir ({selectedDeletableEntries.length})</span>
                </button>
              </>
            )}

            {confirmDeleteSelected && (
              <>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setConfirmDeleteSelected(false)}
                  className="min-h-[34px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[11px] font-semibold text-[#2D1C15]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleDeleteSelected()}
                  className="min-h-[34px] px-3 rounded-[4px] bg-[#991B1B] text-[#FFFFFF] text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {bulkBusy
                      ? 'Excluindo...'
                      : `Confirmar exclusão (${selectedDeletableEntries.length})`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mathematically Symmetrical 6-Column Filter Grid (Zero Orphan Buttons) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
        {(
          [
            { id: 'todos', label: 'Todos', count: counts.todos },
            { id: 'pausados', label: 'Em Falta', count: counts.pausados },
            { id: 'prato', label: 'Pratos', count: counts.prato },
            { id: 'guarnicao', label: 'Guarnições', count: counts.guarnicao },
            { id: 'porcao', label: 'Porções', count: counts.porcao },
            { id: 'bebida', label: 'Bebidas', count: counts.bebida },
          ] as const
        ).map((f) => {
          const isSelected = categoryFilter === f.id;
          const isPausedAlert = f.id === 'pausados' && f.count > 0;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategoryFilter(f.id)}
              className={`min-h-[38px] px-2.5 py-1 rounded-[4px] border text-xs font-semibold flex items-center justify-between gap-1 transition-colors whitespace-nowrap ${
                isSelected
                  ? isPausedAlert
                    ? 'bg-[#B91C1C] border-[#B91C1C] text-[#FFFFFF]'
                    : 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : isPausedAlert
                    ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B] hover:bg-[#FEE2E2]'
                    : 'bg-[#F8F2EA] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#EFE7DC]'
              }`}
            >
              <span className="truncate">{f.label}</span>
              <span className="font-price tabular-nums text-[11px] opacity-85 shrink-0">
                {f.count}
              </span>
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div
          role="status"
          className="sticky top-0 z-20 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/35 shadow-sm px-3 py-2 text-xs font-semibold text-[#2D1C15] flex items-center justify-between gap-2"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Fechar aviso"
            title="Fechar aviso"
            className="w-7 h-7 rounded flex items-center justify-center text-[#4F362B] hover:text-[#2D1C15]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Panoramic Multi-Column Board (Natural Flow — Group Pause + Multi-Select) */}
      {groupedSections ? (
        <div className="space-y-3">
          {groupedSections.map((section) => {
            const isCollapsed = Boolean(collapsedGroups[section.id]);
            const activeInGroup = section.items.filter((i) => i.active).length;
            const pausedInGroup = section.items.length - activeInGroup;
            const selectableInGroup = section.items.filter((i) => i.canDelete);
            const allGroupSelected =
              selectableInGroup.length > 0 &&
              selectableInGroup.every((i) => Boolean(selectedKeys[i.key]));

            return (
              <div key={section.id} className="space-y-1.5">
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-1 pb-1 border-b ${
                    section.tone === 'alert'
                      ? 'border-[#FCA5A5]'
                      : 'border-[#2D1C15]/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [section.id]: !prev[section.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-left transition-colors ${
                      section.tone === 'alert'
                        ? 'text-[#991B1B]'
                        : 'text-[#4F362B] hover:text-[#2D1C15]'
                    }`}
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{section.title}</span>
                    <span className="font-price tabular-nums opacity-75">
                      ({section.items.length})
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {selectionMode ? (
                      selectableInGroup.length > 0 && (
                        <button
                          type="button"
                          disabled={bulkBusy}
                          onClick={() => toggleSelectGroup(section.items)}
                          className={`min-h-[28px] px-2.5 rounded-[4px] border text-[10.5px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                            allGroupSelected
                              ? 'bg-[#B91C1C] border-[#B91C1C] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:border-[#B91C1C]/50 hover:text-[#991B1B]'
                          }`}
                        >
                          {allGroupSelected
                            ? 'Desmarcar grupo'
                            : 'Marcar grupo'}
                        </button>
                      )
                    ) : (
                      <>
                        {activeInGroup > 0 && section.tone !== 'alert' && (
                          <button
                            type="button"
                            disabled={bulkBusy}
                            onClick={() =>
                              void applyBatchActiveState(
                                section.items,
                                false,
                                section.title
                              )
                            }
                            className="min-h-[28px] px-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#FCA5A5] hover:bg-[#FEE2E2] text-[#991B1B] text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                          >
                            <PauseCircle className="w-3 h-3 shrink-0" />
                            <span>Pausar grupo</span>
                          </button>
                        )}
                        {pausedInGroup > 0 && (
                          <button
                            type="button"
                            disabled={bulkBusy}
                            onClick={() =>
                              void applyBatchActiveState(
                                section.items,
                                true,
                                section.title
                              )
                            }
                            className="min-h-[28px] px-2.5 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 hover:bg-[#E1EAD9] text-[#3E482A] text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                          >
                            <PlayCircle className="w-3 h-3 shrink-0" />
                            <span>Ativar grupo</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {section.items.map(renderPanoramicTile)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-[#FAF8F3] border border-[#E5E0D5] rounded-lg p-5 text-center text-xs sm:text-sm text-[#57534E]">
          {categoryFilter === 'pausados'
            ? 'Nenhum item ou guarnição pausado no momento. Todo o cardápio está liberado.'
            : 'Nenhum item encontrado com esse filtro.'}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 border-b border-[#2D1C15]/10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#57534E] font-price tabular-nums">
              {filteredEntries.length} item(ns) exibido(s)
            </span>
            <div className="flex items-center gap-1.5">
              {selectionMode ? (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => toggleSelectGroup(filteredEntries)}
                  className="min-h-[28px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[10.5px] font-bold uppercase tracking-wider text-[#2D1C15] hover:border-[#B91C1C]/50 hover:text-[#991B1B]"
                >
                  Marcar / desmarcar exibidos
                </button>
              ) : (
                <>
                  {filteredActiveCount > 0 && (
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() =>
                        void applyBatchActiveState(
                          filteredEntries,
                          false,
                          'filtro atual'
                        )
                      }
                      className="min-h-[28px] px-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#FCA5A5] hover:bg-[#FEE2E2] text-[#991B1B] text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                    >
                      <PauseCircle className="w-3 h-3 shrink-0" />
                      <span>Pausar exibidos ({filteredActiveCount})</span>
                    </button>
                  )}
                  {filteredPausedCount > 0 && (
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() =>
                        void applyBatchActiveState(
                          filteredEntries,
                          true,
                          'filtro atual'
                        )
                      }
                      className="min-h-[28px] px-2.5 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 hover:bg-[#E1EAD9] text-[#3E482A] text-[10.5px] font-bold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                    >
                      <PlayCircle className="w-3 h-3 shrink-0" />
                      <span>Ativar exibidos ({filteredPausedCount})</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {filteredEntries.map(renderPanoramicTile)}
          </div>
        </div>
      )}
    </div>
  );
};

interface QuickPauseMenuModalProps {
  open: boolean;
  onClose: () => void;
  menuItems: MenuItemRecord[];
  siteCms?: SiteCmsConfig;
  currentUserUid?: string;
  onItemReactivated?: (itemName: string, detail?: string) => void;
}

export const QuickPauseMenuModal: React.FC<QuickPauseMenuModalProps> = ({
  open,
  onClose,
  menuItems,
  siteCms,
  currentUserUid,
  onItemReactivated,
}) => {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const releaseScrollLock = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const pausedCount = countAllPausedItems(menuItems, siteCms);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-pause-menu-title"
      className="fixed inset-0 z-[125] bg-[#1C1917]/75 flex items-center justify-center p-2.5 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90dvh] bg-[#FCFBF8] border border-[#E5E0D5] rounded-xl shadow-[0_24px_60px_rgba(28,25,23,0.28)] flex flex-col overflow-hidden font-brand-sans">
        {/* Compact 1-Line Editorial Header */}
        <div className="bg-[#FFFFFF] border-b border-[#E5E0D5] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2
              id="quick-pause-menu-title"
              className="text-base sm:text-lg font-extrabold text-[#1C1917] leading-tight inline-flex items-center gap-2"
            >
              <PauseCircle className="w-5 h-5 text-[#991B1B] shrink-0" />
              <span>Pausar em Falta · Grupos &amp; Exclusão</span>
            </h2>
            <p className="text-xs text-[#57534E]">
              Toque em qualquer item para pausar ou reativar na hora ·{' '}
              <span
                className={`font-price font-bold ${
                  pausedCount > 0 ? 'text-[#991B1B]' : 'text-[#3E482A]'
                }`}
              >
                {pausedCount} pausado(s)
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de pausar itens"
            title="Fechar"
            className="w-9 h-9 rounded-[5px] bg-[#F8F2EA] hover:bg-[#EFE7DC] text-[#57534E] hover:text-[#1C1917] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Panoramic Scrollable Dialog Body (Mobile Touch-Safe Flex Container) */}
        <div className="flex-1 min-h-0 p-3.5 sm:p-4 overflow-y-auto overscroll-contain">
          <QuickPauseMenuPanel
            menuItems={menuItems}
            siteCms={siteCms}
            currentUserUid={currentUserUid}
            onItemReactivated={onItemReactivated}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

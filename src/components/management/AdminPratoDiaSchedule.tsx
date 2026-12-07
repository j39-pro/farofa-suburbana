import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  CalendarClock,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Edit3,
  Eye,
  MoreHorizontal,
  PauseCircle,
  PlayCircle,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Tag,
  Trash2,
  Upload,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  MenuItemRecord,
  PratoDiaLibraryItem,
  PratoDiaSchedule,
  ScheduleFrequency,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  addDaysToDateKey,
  getSuggestedEndDate,
  isScheduleActiveOnDate,
} from '../../data/siteCms';
import {
  buildPratoDiaLibraryId,
  DEFAULT_PRATO_DIA_LIBRARY_SEED,
  deletePratoDiaLibraryItem,
  deletePratoDiaSchedule,
  savePratoDiaSchedule,
  subscribePratoDiaLibrary,
  upsertPratoDiaLibraryItem,
} from '../../services/firestoreService';
import { loadLocalSnapshot } from '../../services/offlineDb';
import {
  DISH_COST_UPDATED_EVENT,
  DishCostSnapshot,
  computeProjectedMargin,
  findMatchingDishCostSnapshot,
  loadDishCostSnapshots,
} from '../../utils/dishCostSnapshots';
import { GuidedDishCameraModal } from './GuidedDishCameraModal';
import {
  LibraryDishDraft,
  PratoDiaLibraryTab,
  buildPublicationHistoryEntries,
} from './PratoDiaLibraryTab';
import { PromoBadgeField } from './PromoBadgeField';
import {
  PratoDiaPreviewModal,
  PratoDiaPreviewTarget,
} from './PratoDiaPreviewModal';

const WEEKDAYS = [
  { id: 0, short: 'Dom', full: 'Domingo' },
  { id: 1, short: 'Seg', full: 'Segunda-feira' },
  { id: 2, short: 'Ter', full: 'Terça-feira' },
  { id: 3, short: 'Qua', full: 'Quarta-feira' },
  { id: 4, short: 'Qui', full: 'Quinta-feira' },
  { id: 5, short: 'Sex', full: 'Sexta-feira' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
];

const WEEK_ORDERED_IDS = [1, 2, 3, 4, 5, 6, 0] as const;

const SILHOUETTE_IMAGE = '/assets/cropped/prato_dia_silhueta.webp';

function formatShortDateBR(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  if (!m || !d) return dateKey;
  return `${d}/${m}`;
}

function getMondayDateKey(baseDateKey: string, weekOffset = 0): string {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const wd = dt.getDay(); // 0=Dom..6=Sab
  const diffToMonday = wd === 0 ? -6 : 1 - wd;
  return addDaysToDateKey(baseDateKey, diffToMonday + weekOffset * 7);
}

interface AdminPratoDiaScheduleProps {
  schedules: PratoDiaSchedule[];
  menuItems?: MenuItemRecord[];
}

interface InlineDayDraft {
  dateKey: string;
  weekdayId: number;
  editingScheduleId: string | null;
  title: string;
  description: string;
  priceStr: string;
  image: string;
  promoBadge: string;
  scope: 'single_day' | 'repeat_4_weeks';
  active: boolean;
}

export const AdminPratoDiaSchedule: React.FC<AdminPratoDiaScheduleProps> = ({
  schedules,
  menuItems = [],
}) => {
  const today = getTodayDateKey();
  const [plannerMode, setPlannerMode] = useState<
    'agenda' | 'library' | 'history' | 'advanced'
  >('agenda');
  const [weekOffset, setWeekOffset] = useState<0 | 1 | 2>(0);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(today);
  const [dayDraft, setDayDraft] = useState<InlineDayDraft | null>(null);
  const [showEditorExtras, setShowEditorExtras] = useState(false);
  const [daySaving, setDaySaving] = useState(false);
  const [quickPhotoBusyDate, setQuickPhotoBusyDate] = useState<string | null>(
    null
  );
  const [copyingWeek, setCopyingWeek] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [dayMenuOpen, setDayMenuOpen] = useState(false);

  // Zero-cost Enlarged Photo + Customer Storefront Card Preview Modal
  const [previewTarget, setPreviewTarget] =
    useState<PratoDiaPreviewTarget | null>(null);

  // Deduplicated Annual Prato do Dia Library & History
  const [libraryItems, setLibraryItems] = useState<PratoDiaLibraryItem[]>(
    DEFAULT_PRATO_DIA_LIBRARY_SEED
  );
  const [libraryBusyId, setLibraryBusyId] = useState<string | null>(null);

  // Guided Camera Modal state
  const [cameraModalState, setCameraModalState] = useState<{
    isOpen: boolean;
    title: string;
    initialFile: File | null;
    onConfirm: (
      dataUrl: string,
      meta: { sizeLabel: string }
    ) => void | Promise<void>;
  } | null>(null);

  // Advanced range mode state (kept inside Ferramentas -> Períodos)
  const [editing, setEditing] = useState<PratoDiaSchedule | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceStr, setPriceStr] = useState('25');
  const [image, setImage] = useState(SILHOUETTE_IMAGE);
  const [promoBadge, setPromoBadge] = useState('');
  const [frequency, setFrequency] = useState<ScheduleFrequency>('semanal');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(getSuggestedEndDate(today, 'semanal'));
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [sortOrderStr, setSortOrderStr] = useState('1');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [costSnapshots, setCostSnapshots] = useState<DishCostSnapshot[]>(() =>
    typeof window !== 'undefined' ? loadDishCostSnapshots() : []
  );

  useEffect(() => {
    const syncSnapshots = () => setCostSnapshots(loadDishCostSnapshots());
    window.addEventListener(DISH_COST_UPDATED_EVENT, syncSnapshots);
    window.addEventListener('storage', syncSnapshots);
    return () => {
      window.removeEventListener(DISH_COST_UPDATED_EVENT, syncSnapshots);
      window.removeEventListener('storage', syncSnapshots);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    void loadLocalSnapshot<PratoDiaLibraryItem[]>('prato_dia_library').then(
      (cached) => {
        if (mounted && cached && cached.length > 0) {
          setLibraryItems(cached);
        }
      }
    );
    const unsub = subscribePratoDiaLibrary((liveItems) => {
      if (!mounted) return;
      setLibraryItems(
        liveItems.length > 0 ? liveItems : DEFAULT_PRATO_DIA_LIBRARY_SEED
      );
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const historyCount = useMemo(
    () => buildPublicationHistoryEntries(libraryItems, schedules).length,
    [libraryItems, schedules]
  );

  const defaultPratoDoDiaItem = useMemo(
    () => menuItems.find((m) => m.id === 'prato-do-dia') || null,
    [menuItems]
  );

  const reusableCatalogDishes = useMemo(() => {
    const baseDishes = menuItems.filter(
      (m) =>
        m.category === 'prato' &&
        m.id !== 'prato-do-dia' &&
        Boolean(m.image) &&
        !m.image.includes('silhueta')
    );
    const hasCarneAssada = baseDishes.some((m) =>
      /carne\s+assada/i.test(m.name)
    );
    if (hasCarneAssada) return baseDishes;
    const carneAssadaPreset: MenuItemRecord = {
      id: 'preset-carne-assada-gaucha',
      category: 'prato',
      subCategory: 'prato-do-dia',
      name: 'CARNE ASSADA À GAÚCHA',
      description:
        'Arroz, feijão, nossa suculenta carne assada regada ao molho, vinagrete e fritas.',
      price: 25.0,
      image: '/assets/cropped/prato_dia_carne_assada.webp?v=1',
      isSpecial: true,
      active: true,
      quantity: 50,
      sortOrder: 0,
    };
    const feijoadaPreset: MenuItemRecord = {
      id: 'preset-feijoada-completa',
      name: 'FEIJOADA COMPLETA',
      description: 'Acompanha couve, farofa, torresmo e laranja.',
      category: 'prato',
      subCategory: 'prato-do-dia',
      price: 25.0,
      image: '/assets/cropped/prato_dia_feijoada.webp?v=2',
      isSpecial: true,
      active: true,
      quantity: 50,
      sortOrder: 0,
    };
    return [carneAssadaPreset, feijoadaPreset, ...baseDishes];
  }, [menuItems]);

  const mondayKey = useMemo(
    () => getMondayDateKey(today, weekOffset),
    [today, weekOffset]
  );

  const buildWeekDaysForOffset = (offset: 0 | 1 | 2) => {
    const startMonday = getMondayDateKey(today, offset);
    return WEEK_ORDERED_IDS.map((weekdayId, idx) => {
      const dateKey = addDaysToDateKey(startMonday, idx);
      const meta = WEEKDAYS.find((w) => w.id === weekdayId) || WEEKDAYS[1];
      const matching = schedules
        .filter((s) => isScheduleActiveOnDate(s, dateKey))
        .sort((a, b) => (a.sortOrder ?? 1) - (b.sortOrder ?? 1));
      const pausedExact = schedules.find(
        (s) =>
          !s.active &&
          s.startDate <= dateKey &&
          s.endDate >= dateKey &&
          (!s.daysOfWeek?.length || s.daysOfWeek.includes(weekdayId))
      );
      return {
        weekdayId,
        short: meta.short,
        full: meta.full,
        dateKey,
        dateBR: formatShortDateBR(dateKey),
        isToday: dateKey === today,
        isPast: dateKey < today,
        activeEntry: matching[0] || null,
        pausedEntry: !matching[0] ? pausedExact || null : null,
      };
    });
  };

  const currentWeekDays = useMemo(
    () => buildWeekDaysForOffset(0),
    [schedules, today]
  );

  const weekDays = useMemo(
    () => (weekOffset === 0 ? currentWeekDays : buildWeekDaysForOffset(weekOffset)),
    [weekOffset, currentWeekDays, schedules, today]
  );

  const todayDayObj = useMemo(
    () => currentWeekDays.find((d) => d.isToday) || currentWeekDays[0],
    [currentWeekDays]
  );

  // Keep selectedDateKey synced when switching weeks
  useEffect(() => {
    const existsInViewedWeek = weekDays.some(
      (d) => d.dateKey === selectedDateKey
    );
    if (!existsInViewedWeek) {
      const fallbackDay = weekDays.find((d) => d.isToday) || weekDays[0];
      if (fallbackDay) setSelectedDateKey(fallbackDay.dateKey);
    }
  }, [weekDays, selectedDateKey]);

  const selectedDay = useMemo(
    () =>
      weekDays.find((d) => d.dateKey === selectedDateKey) ||
      weekDays.find((d) => d.isToday) ||
      weekDays[0],
    [weekDays, selectedDateKey]
  );

  const scheduledDaysInViewedWeek = useMemo(
    () => weekDays.filter((d) => Boolean(d.activeEntry)).length,
    [weekDays]
  );

  const matchedDayDraftSnapshot = useMemo(
    () =>
      dayDraft
        ? findMatchingDishCostSnapshot(costSnapshots, dayDraft.title)
        : null,
    [costSnapshots, dayDraft]
  );

  const dayDraftProjectedMargin = useMemo(() => {
    if (!dayDraft || !matchedDayDraftSnapshot) return null;
    const parsedPrice = Number(dayDraft.priceStr.replace(',', '.'));
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) return null;
    return computeProjectedMargin(
      parsedPrice,
      matchedDayDraftSnapshot.totalUnitCost
    );
  }, [dayDraft, matchedDayDraftSnapshot]);

  const openInlineDayEditor = (
    day: (typeof weekDays)[number],
    overridePhoto?: string
  ) => {
    const existing = day.activeEntry || day.pausedEntry;
    const isExactSingleDay =
      Boolean(existing) &&
      existing!.startDate === day.dateKey &&
      existing!.endDate === day.dateKey;
    const isSameWeekdayRepeat =
      Boolean(existing) &&
      existing!.daysOfWeek?.length === 1 &&
      existing!.daysOfWeek[0] === day.weekdayId &&
      existing!.endDate > existing!.startDate;

    setSelectedDateKey(day.dateKey);
    setDayMenuOpen(false);
    setShowEditorExtras(Boolean(existing?.promoBadge));
    setDayDraft({
      dateKey: day.dateKey,
      weekdayId: day.weekdayId,
      editingScheduleId:
        isExactSingleDay || isSameWeekdayRepeat ? existing!.id : null,
      title: existing?.title || '',
      description: existing?.description || '',
      priceStr: existing ? String(existing.price) : '25',
      image: overridePhoto || existing?.image || SILHOUETTE_IMAGE,
      promoBadge: existing?.promoBadge || '',
      scope: isSameWeekdayRepeat ? 'repeat_4_weeks' : 'single_day',
      active: existing ? existing.active : true,
    });
    setMsg(null);
  };

  const applyEnhancedDayPhoto = async (
    day: (typeof weekDays)[number],
    enhancedDataUrl: string,
    sizeLabel: string
  ) => {
    setQuickPhotoBusyDate(day.dateKey);
    setMsg(null);
    try {
      const target = day.activeEntry || day.pausedEntry;
      const isSingleDayOrSingleWeekday =
        Boolean(target) &&
        ((target!.startDate === day.dateKey && target!.endDate === day.dateKey) ||
          (target!.daysOfWeek?.length === 1 &&
            target!.daysOfWeek[0] === day.weekdayId));

      if (target && isSingleDayOrSingleWeekday) {
        const libId = target.libraryDishId || buildPratoDiaLibraryId(target.title);
        await savePratoDiaSchedule({
          ...target,
          image: enhancedDataUrl,
          libraryDishId: libId,
        });
        await upsertPratoDiaLibraryItem({
          id: libId,
          title: target.title,
          description: target.description,
          price: target.price,
          image: enhancedDataUrl,
          promoBadge: target.promoBadge,
          preferredWeekday: day.weekdayId,
          lastUsedDateKey: day.dateKey,
        });
        setMsg(
          `Foto de ${day.short} (${day.dateBR}) — "${target.title}" atualizada (${sizeLabel})!`
        );
      } else {
        openInlineDayEditor(day, enhancedDataUrl);
        setMsg(
          `Foto pronta (${sizeLabel}) para ${day.full} (${day.dateBR}). Confirme o nome e clique em Salvar.`
        );
      }
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a foto selecionada.'
      );
    } finally {
      setQuickPhotoBusyDate(null);
    }
  };

  const openGuidedCameraForDay = (
    day: (typeof weekDays)[number],
    initialFile: File | null = null
  ) => {
    const existingTitle = (day.activeEntry || day.pausedEntry)?.title;
    setDayMenuOpen(false);
    setCameraModalState({
      isOpen: true,
      title: existingTitle
        ? `${existingTitle} · ${day.short} (${day.dateBR})`
        : `Foto · ${day.full} (${day.dateBR})`,
      initialFile,
      onConfirm: (dataUrl, meta) =>
        applyEnhancedDayPhoto(day, dataUrl, meta.sizeLabel),
    });
  };

  const openGuidedCameraForDayDraft = (initialFile: File | null = null) => {
    if (!dayDraft) return;
    setCameraModalState({
      isOpen: true,
      title: dayDraft.title
        ? `Foto de ${dayDraft.title}`
        : `Câmera Guiada · ${formatShortDateBR(dayDraft.dateKey)}`,
      initialFile,
      onConfirm: (dataUrl, meta) => {
        setDayDraft((prev) => (prev ? { ...prev, image: dataUrl } : prev));
        setMsg(
          `Foto padronizada (${meta.sizeLabel})! Clique em Salvar para publicar.`
        );
      },
    });
  };

  const handleSaveInlineDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dayDraft) return;
    const parsedPrice = Number(dayDraft.priceStr.replace(',', '.'));
    if (!dayDraft.title.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setMsg('Informe o nome do prato e um preço válido para salvar este dia.');
      return;
    }

    setDaySaving(true);
    setMsg(null);
    try {
      const isRepeat = dayDraft.scope === 'repeat_4_weeks';
      const id =
        dayDraft.editingScheduleId ||
        (isRepeat
          ? `week-wd${dayDraft.weekdayId}-${Date.now()}`
          : `day-${dayDraft.dateKey}`);

      const cleanTitle = dayDraft.title.trim().toUpperCase();
      const libraryDishId = buildPratoDiaLibraryId(cleanTitle);

      const existingEditing = dayDraft.editingScheduleId
        ? schedules.find((s) => s.id === dayDraft.editingScheduleId)
        : undefined;
      const defaultRepeatEnd = addDaysToDateKey(dayDraft.dateKey, 28);
      const resolvedStartDate =
        isRepeat && existingEditing && existingEditing.startDate < dayDraft.dateKey
          ? existingEditing.startDate
          : dayDraft.dateKey;
      const resolvedEndDate = isRepeat
        ? existingEditing && existingEditing.endDate > defaultRepeatEnd
          ? existingEditing.endDate
          : defaultRepeatEnd
        : dayDraft.dateKey;

      const payload: PratoDiaSchedule = {
        id,
        title: cleanTitle,
        description: dayDraft.description.trim(),
        price: parsedPrice,
        image: dayDraft.image.trim() || SILHOUETTE_IMAGE,
        promoBadge: dayDraft.promoBadge.trim().slice(0, 24),
        frequency: 'semanal',
        startDate: resolvedStartDate,
        endDate: resolvedEndDate,
        daysOfWeek: [dayDraft.weekdayId],
        active: dayDraft.active,
        sortOrder: isRepeat ? 5 : 1,
        libraryDishId,
        updatedAtMs: Date.now(),
      };

      await savePratoDiaSchedule(payload);
      await upsertPratoDiaLibraryItem({
        id: libraryDishId,
        title: payload.title,
        description: payload.description,
        price: payload.price,
        image: payload.image,
        promoBadge: payload.promoBadge,
        preferredWeekday: isRepeat ? dayDraft.weekdayId : undefined,
        incrementUsage: true,
        lastUsedDateKey: dayDraft.dateKey,
      });

      const dayMeta = WEEKDAYS.find((w) => w.id === dayDraft.weekdayId);
      setMsg(
        isRepeat
          ? `"${payload.title}" programado para toda ${dayMeta?.full || 'semana'} e salvo na Biblioteca!`
          : `"${payload.title}" salvo para ${dayMeta?.short || 'o dia'} (${formatShortDateBR(dayDraft.dateKey)})!`
      );
      setDayDraft(null);
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : 'Erro ao salvar o Prato do Dia.'
      );
    } finally {
      setDaySaving(false);
    }
  };

  // --- Annual Library & History Handlers ---
  const handleUseLibraryDishToday = async (item: PratoDiaLibraryItem) => {
    setLibraryBusyId(item.id);
    setMsg(null);
    try {
      const [y, m, d] = today.split('-').map(Number);
      const todayWd = new Date(y, (m || 1) - 1, d || 1).getDay();
      await savePratoDiaSchedule({
        id: `day-${today}`,
        title: item.title,
        description: item.description,
        price: item.price,
        image: item.image || SILHOUETTE_IMAGE,
        promoBadge: item.promoBadge,
        frequency: 'semanal',
        startDate: today,
        endDate: today,
        daysOfWeek: [todayWd],
        active: true,
        sortOrder: 1,
        libraryDishId: item.id,
      });
      await upsertPratoDiaLibraryItem({
        id: item.id,
        title: item.title,
        description: item.description,
        price: item.price,
        image: item.image,
        promoBadge: item.promoBadge,
        incrementUsage: true,
        lastUsedDateKey: today,
      });
      setMsg(
        `"${item.title}" (${formatBRL(item.price)}) publicado na vitrine de HOJE!`
      );
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível publicar o prato de hoje.'
      );
    } finally {
      setLibraryBusyId(null);
    }
  };

  const handleScheduleLibraryDishOnDay = async (
    item: PratoDiaLibraryItem,
    dateKey: string,
    weekdayId: number,
    repeat4Weeks: boolean
  ) => {
    setLibraryBusyId(item.id);
    setMsg(null);
    try {
      const schedId = repeat4Weeks
        ? `week-wd${weekdayId}-${Date.now()}`
        : `day-${dateKey}`;
      await savePratoDiaSchedule({
        id: schedId,
        title: item.title,
        description: item.description,
        price: item.price,
        image: item.image || SILHOUETTE_IMAGE,
        promoBadge: item.promoBadge,
        frequency: repeat4Weeks ? 'mensal' : 'semanal',
        startDate: dateKey,
        endDate: repeat4Weeks ? addDaysToDateKey(dateKey, 28) : dateKey,
        daysOfWeek: [weekdayId],
        active: true,
        sortOrder: repeat4Weeks ? 5 : 1,
        libraryDishId: item.id,
      });
      await upsertPratoDiaLibraryItem({
        id: item.id,
        title: item.title,
        description: item.description,
        price: item.price,
        image: item.image,
        promoBadge: item.promoBadge,
        preferredWeekday: repeat4Weeks ? weekdayId : undefined,
        incrementUsage: true,
        lastUsedDateKey: dateKey,
      });
      const wdMeta = WEEKDAYS.find((w) => w.id === weekdayId);
      setMsg(
        repeat4Weeks
          ? `"${item.title}" agendado para toda ${wdMeta?.full || 'semana'}!`
          : `"${item.title}" programado para ${wdMeta?.short || ''} (${formatShortDateBR(dateKey)})!`
      );
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : 'Não foi possível programar o prato.'
      );
    } finally {
      setLibraryBusyId(null);
    }
  };

  const handleUpdateLibraryPhoto = (item: PratoDiaLibraryItem) => {
    setCameraModalState({
      isOpen: true,
      title: `Atualizar Foto · ${item.title}`,
      initialFile: null,
      onConfirm: async (dataUrl, meta) => {
        setLibraryBusyId(item.id);
        try {
          await upsertPratoDiaLibraryItem({
            id: item.id,
            title: item.title,
            description: item.description,
            price: item.price,
            image: dataUrl,
            promoBadge: item.promoBadge,
          });
          const matchingSchedules = schedules.filter(
            (sc) =>
              sc.libraryDishId === item.id ||
              buildPratoDiaLibraryId(sc.title) === item.id
          );
          for (const sc of matchingSchedules) {
            await savePratoDiaSchedule({
              ...sc,
              image: dataUrl,
              libraryDishId: item.id,
            });
          }
          setMsg(
            `Foto oficial de "${item.title}" atualizada (${meta.sizeLabel})!`
          );
        } finally {
          setLibraryBusyId(null);
        }
      },
    });
  };

  const handleSaveLibraryDraft = async (draft: LibraryDishDraft) => {
    const parsedPrice = Number(draft.priceStr.replace(',', '.'));
    if (!draft.title.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setMsg('Informe nome e preço válido para salvar na Biblioteca.');
      return;
    }
    const saved = await upsertPratoDiaLibraryItem({
      id: draft.id,
      title: draft.title,
      description: draft.description,
      price: parsedPrice,
      image: draft.image,
      promoBadge: draft.promoBadge.trim().slice(0, 24),
      preferredWeekday: draft.preferredWeekday,
    });
    setMsg(`"${saved.title}" salvo na Biblioteca Única do Ano!`);
  };

  const handleDeleteLibraryItem = async (dishId: string) => {
    setLibraryBusyId(dishId);
    try {
      await deletePratoDiaLibraryItem(dishId);
      setMsg('Prato removido da Biblioteca.');
    } finally {
      setLibraryBusyId(null);
    }
  };

  const handleCopyWeekToNext = async () => {
    setToolsMenuOpen(false);
    const entriesToCopy = weekDays.filter((d) => Boolean(d.activeEntry));
    if (entriesToCopy.length === 0) {
      setMsg('Programe pelo menos 1 dia desta semana antes de copiar.');
      return;
    }
    setCopyingWeek(true);
    setMsg(null);
    try {
      let copiedCount = 0;
      for (const day of entriesToCopy) {
        const src = day.activeEntry!;
        const targetDateKey = addDaysToDateKey(day.dateKey, 7);
        const alreadyCovered = schedules.some((sc) =>
          isScheduleActiveOnDate(sc, targetDateKey)
        );
        if (alreadyCovered) continue;

        await savePratoDiaSchedule({
          id: `day-${targetDateKey}`,
          title: src.title,
          description: src.description,
          price: src.price,
          image: src.image || SILHOUETTE_IMAGE,
          promoBadge: src.promoBadge,
          frequency: 'semanal',
          startDate: targetDateKey,
          endDate: targetDateKey,
          daysOfWeek: [day.weekdayId],
          active: true,
          sortOrder: 1,
          libraryDishId: src.libraryDishId,
        });
        copiedCount += 1;
      }
      if (copiedCount === 0) {
        setMsg('A próxima semana já está totalmente coberta.');
      } else {
        setMsg(
          `${copiedCount} ${copiedCount === 1 ? 'dia copiado' : 'dias copiados'} para a próxima semana!`
        );
        if (weekOffset < 2) {
          setWeekOffset((prev) => (prev + 1) as 0 | 1 | 2);
        }
      }
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : 'Não foi possível copiar a semana.'
      );
    } finally {
      setCopyingWeek(false);
    }
  };

  // --- Advanced Range Mode Handlers ---
  const matchedFormSnapshot = useMemo(
    () => findMatchingDishCostSnapshot(costSnapshots, title),
    [costSnapshots, title]
  );

  const formProjectedMargin = useMemo(() => {
    if (!matchedFormSnapshot) return null;
    const parsedPrice = Number(priceStr.replace(',', '.'));
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) return null;
    return computeProjectedMargin(parsedPrice, matchedFormSnapshot.totalUnitCost);
  }, [matchedFormSnapshot, priceStr]);

  const handleApplyCostSnapshot = (snapshotId: string) => {
    const chosen = costSnapshots.find((item) => item.id === snapshotId);
    if (!chosen) return;
    setTitle(chosen.dishName.toUpperCase());
    if (chosen.salePrice > 0) {
      setPriceStr(String(Number(chosen.salePrice.toFixed(2))));
    }
    setMsg(
      `Ficha "${chosen.dishName}" aplicada (custo ${formatBRL(chosen.totalUnitCost)}).`
    );
  };

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPriceStr('25');
    setImage(SILHOUETTE_IMAGE);
    setPromoBadge('');
    setFrequency('semanal');
    setStartDate(today);
    setEndDate(getSuggestedEndDate(today, 'semanal'));
    setDaysOfWeek([1, 2, 3, 4, 5, 6]);
    setSortOrderStr(String(schedules.length + 1));
    setActive(true);
  };

  const startEdit = (entry: PratoDiaSchedule) => {
    setPlannerMode('advanced');
    setEditing(entry);
    setTitle(entry.title);
    setDescription(entry.description);
    setPriceStr(String(entry.price));
    setImage(entry.image || SILHOUETTE_IMAGE);
    setPromoBadge(entry.promoBadge || '');
    setFrequency(entry.frequency);
    setStartDate(entry.startDate);
    setEndDate(entry.endDate);
    setDaysOfWeek(entry.daysOfWeek?.length ? entry.daysOfWeek : [1, 2, 3, 4, 5]);
    setSortOrderStr(String(entry.sortOrder ?? 1));
    setActive(entry.active);
    setMsg(null);
  };

  const handleFrequencyChange = (nextFreq: ScheduleFrequency) => {
    setFrequency(nextFreq);
    if (!editing) {
      setEndDate(getSuggestedEndDate(startDate, nextFreq));
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (!editing && nextStart) {
      setEndDate(getSuggestedEndDate(nextStart, frequency));
    }
  };

  const toggleWeekday = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    setCameraModalState({
      isOpen: true,
      title: title.trim() ? `Foto de ${title.trim()}` : 'Foto do Prato do Dia',
      initialFile: file,
      onConfirm: (dataUrl, meta) => {
        setImage(dataUrl);
        setMsg(
          `Foto padronizada (${meta.sizeLabel})! Clique em Salvar para publicar.`
        );
      },
    });
  };

  const handleOpenAdvancedCamera = () => {
    setCameraModalState({
      isOpen: true,
      title: title.trim() ? `Foto de ${title.trim()}` : 'Câmera Guiada · Prato do Dia',
      initialFile: null,
      onConfirm: (dataUrl, meta) => {
        setImage(dataUrl);
        setMsg(
          `Foto padronizada (${meta.sizeLabel})! Clique em Salvar para publicar.`
        );
      },
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(priceStr.replace(',', '.'));
    if (!title.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setMsg('Informe o nome e um preço válido para o Prato do Dia.');
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      setMsg('Confira as datas de início e término do período.');
      return;
    }
    if (daysOfWeek.length === 0) {
      setMsg('Selecione ao menos 1 dia da semana.');
      return;
    }

    setSaving(true);
    setMsg(null);
    try {
      const cleanTitle = title.trim().toUpperCase();
      const libraryDishId = buildPratoDiaLibraryId(cleanTitle);
      const payload: PratoDiaSchedule = {
        id: editing?.id || `sched-${Date.now()}`,
        title: cleanTitle,
        description: description.trim(),
        price: parsedPrice,
        image: image.trim() || SILHOUETTE_IMAGE,
        promoBadge: promoBadge.trim().slice(0, 24),
        frequency,
        startDate,
        endDate,
        daysOfWeek,
        active,
        sortOrder: Number(sortOrderStr) || 1,
        libraryDishId,
        updatedAtMs: Date.now(),
      };
      await savePratoDiaSchedule(payload);
      await upsertPratoDiaLibraryItem({
        id: libraryDishId,
        title: payload.title,
        description: payload.description,
        price: payload.price,
        image: payload.image,
        promoBadge: payload.promoBadge,
        preferredWeekday: daysOfWeek.length === 1 ? daysOfWeek[0] : undefined,
        incrementUsage: true,
        lastUsedDateKey: startDate,
      });
      resetForm();
      setMsg(`Programação "${payload.title}" salva no cronograma e na Biblioteca!`);
    } catch (err) {
      setMsg(
        err instanceof Error ? err.message : 'Erro ao salvar programação.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Resolve Today Spotlight data (active schedule today OR storefront fallback Prato do Dia)
  const todayScheduledEntry = todayDayObj?.activeEntry || null;
  const todayDisplay = {
    title:
      todayScheduledEntry?.title ||
      defaultPratoDoDiaItem?.name ||
      'PRATO DO DIA',
    description:
      todayScheduledEntry?.description ||
      defaultPratoDoDiaItem?.description ||
      'Nenhum prato exclusivo programado para hoje.',
    price: todayScheduledEntry?.price ?? defaultPratoDoDiaItem?.price ?? 25.0,
    image:
      todayScheduledEntry?.image ||
      defaultPratoDoDiaItem?.image ||
      SILHOUETTE_IMAGE,
    promoBadge:
      todayScheduledEntry?.promoBadge || defaultPratoDoDiaItem?.promoBadge || '',
    isScheduled: Boolean(todayScheduledEntry),
  };

  // Selected day details
  const selectedEntry = selectedDay?.activeEntry || selectedDay?.pausedEntry || null;
  const isSelectedPaused = Boolean(
    selectedDay && !selectedDay.activeEntry && selectedDay.pausedEntry
  );
  const isSelectedRecurring = Boolean(
    selectedEntry && selectedEntry.endDate > selectedEntry.startDate
  );
  const isEditingSelectedDay = Boolean(
    selectedDay && dayDraft?.dateKey === selectedDay.dateKey
  );
  const isBusySelectedPhoto = Boolean(
    selectedDay && quickPhotoBusyDate === selectedDay.dateKey
  );
  const selectedMatchedSnap = selectedEntry
    ? findMatchingDishCostSnapshot(costSnapshots, selectedEntry.title)
    : null;
  const selectedProjected =
    selectedEntry && selectedMatchedSnap
      ? computeProjectedMargin(
          selectedEntry.price,
          selectedMatchedSnap.totalUnitCost
        )
      : null;

  return (
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-4 font-brand-sans">
      {/* Compact 1-Line Header + Discreet Ferramentas Dropdown */}
      <div className="flex items-center justify-between gap-3 border-b border-[#2D1C15]/10 pb-3">
        <div className="min-w-0">
          <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#3E482A] shrink-0" />
            <span className="truncate">Prato do Dia</span>
          </h3>
          <p className="text-xs text-[#6B4D3E] truncate">
            Toque em qualquer foto para ampliar e ver como o cliente enxerga na vitrine.
          </p>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setToolsMenuOpen((v) => !v)}
            aria-expanded={toolsMenuOpen}
            className="min-h-[38px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Wrench className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>Ferramentas</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                toolsMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {toolsMenuOpen && (
            <div className="absolute right-0 top-11 z-30 w-60 bg-[#FFFFFF] border border-[#2D1C15]/18 rounded-lg shadow-lg p-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setToolsMenuOpen(false);
                  setPlannerMode(
                    plannerMode === 'advanced' ? 'agenda' : 'advanced'
                  );
                }}
                className="w-full min-h-[40px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <CalendarClock className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span className="truncate">Períodos (Avançado)</span>
                </span>
                <span className="font-price tabular-nums text-[11px] text-[#6B4D3E]">
                  {schedules.length}
                </span>
              </button>

              {weekOffset < 2 && scheduledDaysInViewedWeek > 0 && (
                <button
                  type="button"
                  disabled={copyingWeek}
                  onClick={() => void handleCopyWeekToNext()}
                  className="w-full min-h-[40px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2 disabled:opacity-50"
                >
                  <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span className="truncate">
                    {copyingWeek
                      ? 'Copiando semana...'
                      : 'Repetir na próxima semana'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Symmetrical 3-Column Primary Mode Bar (Zero Nested Sub-Tabs!) */}
      {plannerMode === 'advanced' ? (
        <div className="flex items-center justify-between gap-2 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg px-3 py-2">
          <span className="text-xs font-bold text-[#2D1C15]">
            Períodos Avançados ({schedules.length})
          </span>
          <button
            type="button"
            onClick={() => setPlannerMode('agenda')}
            className="min-h-[36px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>Voltar à Agenda</span>
          </button>
        </div>
      ) : (
        <div
          role="tablist"
          aria-label="Seções do Prato do Dia"
          className="grid grid-cols-3 gap-1 p-1 rounded-[6px] bg-[#EFE6D8] border border-[#2D1C15]/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={plannerMode === 'agenda'}
            onClick={() => setPlannerMode('agenda')}
            className={`min-h-[40px] px-2 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              plannerMode === 'agenda'
                ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12'
                : 'text-[#6B4D3E] hover:text-[#2D1C15]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>Agenda</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={plannerMode === 'library'}
            onClick={() => setPlannerMode('library')}
            className={`min-h-[40px] px-2 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              plannerMode === 'library'
                ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12'
                : 'text-[#6B4D3E] hover:text-[#2D1C15]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>
              Biblioteca{' '}
              <span className="font-price tabular-nums opacity-80">
                ({libraryItems.length})
              </span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={plannerMode === 'history'}
            onClick={() => setPlannerMode('history')}
            className={`min-h-[40px] px-2 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              plannerMode === 'history'
                ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12'
                : 'text-[#6B4D3E] hover:text-[#2D1C15]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>
              Histórico{' '}
              <span className="font-price tabular-nums opacity-80">
                ({historyCount})
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Feedback Banner */}
      {msg && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] rounded-lg px-3.5 py-2.5 text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{msg}</span>
          </span>
          <button
            type="button"
            onClick={() => setMsg(null)}
            aria-label="Fechar mensagem"
            className="text-[#3E482A]/70 hover:text-[#2D1C15]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =====================================================================
          MODE 1 (DEFAULT): FOCUSED TODAY SPOTLIGHT + COMPACT 7-DAY STRIP
          ===================================================================== */}
      {plannerMode === 'agenda' && (
        <div className="space-y-4">
          {/* FOCAL ANCHOR: PRATO DE HOJE NA VITRINE */}
          <div className="bg-[#EEF3EB]/70 border border-[#3E482A]/28 rounded-lg p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                No ar hoje · {todayDayObj?.short} {todayDayObj?.dateBR}
              </span>
              <span className="text-[11px] text-[#4F362B]">
                {todayDisplay.isScheduled
                  ? 'Programado na agenda'
                  : 'Usando padrão da vitrine'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewTarget({
                      title: todayDisplay.title,
                      description: todayDisplay.description,
                      price: todayDisplay.price,
                      image: todayDisplay.image,
                      promoBadge: todayDisplay.promoBadge,
                      contextLabel: `No ar hoje · ${todayDayObj?.full} (${todayDayObj?.dateBR})`,
                      onChangePhoto: todayDayObj
                        ? () => openGuidedCameraForDay(todayDayObj, null)
                        : undefined,
                    })
                  }
                  title="Toque para ampliar e ver como o cliente enxerga hoje"
                  className="relative w-20 h-20 rounded-[4px] overflow-hidden border border-[#3E482A]/30 bg-[#FFFFFF] shrink-0 group cursor-zoom-in"
                >
                  <img
                    src={todayDisplay.image}
                    alt={todayDisplay.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                    <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </button>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <p className="text-sm font-extrabold text-[#2D1C15]">
                      {todayDisplay.title}
                    </p>
                    <span className="font-price tabular-nums text-xs font-extrabold text-[#3E482A]">
                      {formatBRL(todayDisplay.price)}
                    </span>
                  </div>
                  <p className="text-xs text-[#4F362B] leading-snug">
                    {todayDisplay.description}
                  </p>
                  {todayDisplay.promoBadge && (
                    <p className="text-[11px] font-semibold text-[#3E482A]">
                      Selo ativo: {todayDisplay.promoBadge}
                    </p>
                  )}
                </div>
              </div>

              {/* Uniform 2-Button Focal CTA Pair */}
              {todayDayObj && (
                <div className="grid grid-cols-2 sm:w-[240px] gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={quickPhotoBusyDate === todayDayObj.dateKey}
                    onClick={() => openGuidedCameraForDay(todayDayObj, null)}
                    className="min-h-[42px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#3E482A]/35 hover:bg-[#FAF6EA] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Trocar Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeekOffset(0);
                      openInlineDayEditor(todayDayObj);
                    }}
                    className="min-h-[42px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 shrink-0" />
                    <span>Editar Hoje</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* COMPACT WEEK SELECTOR + 7-DAY HORIZONTAL STRIP (NO 7-ROW STACK!) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Selecionar semana"
                className="grid grid-cols-3 gap-1 p-0.5 rounded-[5px] bg-[#FAF6EA] border border-[#2D1C15]/12 w-full sm:w-auto"
              >
                {([0, 1, 2] as const).map((offset) => {
                  const label =
                    offset === 0
                      ? 'Esta Semana'
                      : offset === 1
                        ? 'Próxima'
                        : '+2 Semanas';
                  return (
                    <button
                      key={offset}
                      type="button"
                      role="tab"
                      aria-selected={weekOffset === offset}
                      onClick={() => {
                        setWeekOffset(offset);
                        setDayDraft(null);
                        setDayMenuOpen(false);
                      }}
                      className={`min-h-[34px] px-3 rounded-[4px] text-xs font-bold whitespace-nowrap transition-colors ${
                        weekOffset === offset
                          ? 'bg-[#2D1C15] text-[#FAF6EA]'
                          : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] text-[#6B4D3E]">
                <strong className="font-price tabular-nums text-[#2D1C15]">
                  {scheduledDaysInViewedWeek}/7
                </strong>{' '}
                dias programados ({formatShortDateBR(mondayKey)}–
                {formatShortDateBR(addDaysToDateKey(mondayKey, 6))})
              </span>
            </div>

            {/* Symmetrical 7-Column Day Selector */}
            <div
              role="tablist"
              aria-label="Escolher dia da semana"
              className="grid grid-cols-7 gap-1 sm:gap-1.5"
            >
              {weekDays.map((day) => {
                const isSelected = selectedDay?.dateKey === day.dateKey;
                const hasActive = Boolean(day.activeEntry);
                const hasPaused = Boolean(!day.activeEntry && day.pausedEntry);

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedDateKey(day.dateKey);
                      setDayMenuOpen(false);
                      if (dayDraft && dayDraft.dateKey !== day.dateKey) {
                        setDayDraft(null);
                      }
                    }}
                    className={`relative min-h-[58px] px-1 py-2 rounded-[5px] border text-center flex flex-col items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                        : day.isToday
                          ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#2D1C15] hover:border-[#3E482A]'
                          : 'bg-[#FAF6EA] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#EFE6D8]'
                    }`}
                  >
                    <span className="text-[11px] font-extrabold uppercase tracking-wide leading-none">
                      {day.short}
                    </span>
                    <span
                      className={`font-price tabular-nums text-[10.5px] font-semibold mt-1 leading-none ${
                        isSelected ? 'text-[#FAF6EA]/85' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {day.dateBR}
                    </span>
                    <span
                      className={`mt-1.5 h-[3px] w-5 rounded-full ${
                        hasActive
                          ? isSelected
                            ? 'bg-[#F0B41E]'
                            : 'bg-[#3E482A]'
                          : hasPaused
                            ? 'bg-[#2D1C15]/30'
                            : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* SINGLE FOCUSED SELECTED-DAY CARD */}
          {selectedDay && (
            <div className="border border-[#2D1C15]/14 rounded-lg bg-[#FFFFFF] overflow-visible">
              <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewTarget({
                        title:
                          selectedEntry?.title ||
                          `Sem prato (${selectedDay.full})`,
                        description: selectedEntry?.description,
                        price: selectedEntry?.price ?? 25,
                        image: selectedEntry?.image || SILHOUETTE_IMAGE,
                        promoBadge: selectedEntry?.promoBadge,
                        contextLabel: `${selectedDay.full} · ${selectedDay.dateBR}${
                          selectedDay.isToday ? ' · Hoje' : ''
                        }`,
                        onChangePhoto: () =>
                          openGuidedCameraForDay(selectedDay, null),
                      })
                    }
                    title="Toque para ampliar foto e ver como o cliente enxerga"
                    className="relative w-20 h-20 rounded-[4px] overflow-hidden border border-[#2D1C15]/15 bg-[#FAF6EA] shrink-0 group cursor-zoom-in"
                  >
                    <img
                      src={selectedEntry?.image || SILHOUETTE_IMAGE}
                      alt={
                        selectedEntry?.title || `Prato de ${selectedDay.full}`
                      }
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                      <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      {selectedDay.full} ·{' '}
                      <span className="font-price tabular-nums">
                        {selectedDay.dateBR}
                      </span>
                      {selectedDay.isToday ? ' · Hoje' : ''}
                      {isSelectedPaused ? ' · Pausado' : ''}
                      {isSelectedRecurring && !isSelectedPaused
                        ? ' · Repete toda semana'
                        : ''}
                    </p>

                    {selectedEntry ? (
                      <>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-sm font-extrabold text-[#2D1C15]">
                            {selectedEntry.title}
                          </span>
                          <span className="font-price tabular-nums text-xs font-extrabold text-[#3E482A]">
                            {formatBRL(selectedEntry.price)}
                          </span>
                        </div>
                        {selectedEntry.description && (
                          <p className="text-xs text-[#4F362B] leading-snug">
                            {selectedEntry.description}
                          </p>
                        )}
                        {selectedEntry.promoBadge && (
                          <p className="text-[11px] font-semibold text-[#3E482A]">
                            Selo: {selectedEntry.promoBadge}
                          </p>
                        )}
                        {selectedMatchedSnap && selectedProjected && (
                          <p
                            className={`font-price tabular-nums text-[11px] font-semibold ${
                              selectedProjected.netUnitProfit < 0 ||
                              selectedProjected.netMarginPct < 10
                                ? 'text-red-700'
                                : selectedProjected.netMarginPct >= 20
                                  ? 'text-[#3E482A]'
                                  : 'text-[#8C5B00]'
                            }`}
                          >
                            Custo {formatBRL(selectedMatchedSnap.totalUnitCost)}{' '}
                            · Lucro {formatBRL(selectedProjected.netUnitProfit)}{' '}
                            ({selectedProjected.netMarginPct.toFixed(1)}%)
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-[#2D1C15]">
                          Nenhum prato exclusivo programado
                        </p>
                        <p className="text-xs text-[#6B4D3E]">
                          {selectedDay.weekdayId === 0
                            ? 'Domingo opcional — toque em Programar se quiser definir.'
                            : 'Enquanto vazio, a vitrine exibe o Prato do Dia padrão.'}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Clean 2-Button Action Pair + Compact Options Menu */}
                <div className="grid grid-cols-[1fr_1fr_40px] sm:flex sm:items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      isEditingSelectedDay
                        ? setDayDraft(null)
                        : openInlineDayEditor(selectedDay)
                    }
                    className={`min-h-[40px] px-3.5 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                      isEditingSelectedDay
                        ? 'bg-[#2D1C15] text-[#FAF6EA]'
                        : 'bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA]'
                    }`}
                  >
                    {isEditingSelectedDay ? (
                      <>
                        <X className="w-3.5 h-3.5 shrink-0" />
                        <span>Fechar</span>
                      </>
                    ) : selectedEntry ? (
                      <>
                        <Edit3 className="w-3.5 h-3.5 shrink-0" />
                        <span>Editar</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>Programar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isBusySelectedPhoto}
                    onClick={() => openGuidedCameraForDay(selectedDay, null)}
                    className="min-h-[40px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>{isBusySelectedPhoto ? 'Enviando...' : 'Foto'}</span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      aria-label={`Mais opções para ${selectedDay.full}`}
                      aria-expanded={dayMenuOpen}
                      onClick={() => {
                        setConfirmDeleteId(null);
                        setDayMenuOpen((v) => !v);
                      }}
                      className="w-10 h-10 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#FAF6EA] text-[#2D1C15] flex items-center justify-center transition-colors"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {dayMenuOpen && (
                      <div className="absolute right-0 top-11 z-30 w-52 bg-[#FFFFFF] border border-[#2D1C15]/18 rounded-lg shadow-lg p-1.5 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDayMenuOpen(false);
                            setPreviewTarget({
                              title:
                                selectedEntry?.title ||
                                `Prato de ${selectedDay.full}`,
                              description: selectedEntry?.description,
                              price: selectedEntry?.price ?? 25,
                              image: selectedEntry?.image || SILHOUETTE_IMAGE,
                              promoBadge: selectedEntry?.promoBadge,
                              contextLabel: `${selectedDay.full} · ${selectedDay.dateBR}`,
                              onChangePhoto: () =>
                                openGuidedCameraForDay(selectedDay, null),
                            });
                          }}
                          className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                          <span>Ver como cliente</span>
                        </button>

                        <label className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                          <span>Escolher da galeria</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              setDayMenuOpen(false);
                              if (f) openGuidedCameraForDay(selectedDay, f);
                              e.currentTarget.value = '';
                            }}
                          />
                        </label>

                        {selectedEntry && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDayMenuOpen(false);
                                void savePratoDiaSchedule({
                                  ...selectedEntry,
                                  active: !selectedEntry.active,
                                });
                              }}
                              className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2"
                            >
                              {selectedEntry.active ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                                  <span>Pausar este dia</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                                  <span>Ativar este dia</span>
                                </>
                              )}
                            </button>

                            <div className="border-t border-[#2D1C15]/10 my-1" />

                            {confirmDeleteId === selectedEntry.id ? (
                              <div className="grid grid-cols-2 gap-1 p-1">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[34px] rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15]"
                                >
                                  Não
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void deletePratoDiaSchedule(
                                      selectedEntry.id
                                    );
                                    setConfirmDeleteId(null);
                                    setDayMenuOpen(false);
                                    if (
                                      dayDraft?.editingScheduleId ===
                                      selectedEntry.id
                                    ) {
                                      setDayDraft(null);
                                    }
                                  }}
                                  className="min-h-[34px] rounded-[4px] bg-red-600 text-white text-[11px] font-bold"
                                >
                                  Apagar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteId(selectedEntry.id)
                                }
                                className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-2"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Remover programação</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* STREAMLINED INLINE EDITOR (COMPACT & CALM) */}
              {isEditingSelectedDay && dayDraft && (
                <form
                  onSubmit={handleSaveInlineDay}
                  className="border-t border-[#2D1C15]/12 bg-[#FAF6EA] p-3.5 rounded-b-lg space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#2D1C15]">
                      Configurar {selectedDay.full} ({selectedDay.dateBR})
                    </p>
                    {(libraryItems.length > 0 ||
                      reusableCatalogDishes.length > 0) && (
                      <select
                        value=""
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          if (val.startsWith('lib:')) {
                            const libId = val.slice(4);
                            const libPicked = libraryItems.find(
                              (it) => it.id === libId
                            );
                            if (!libPicked) return;
                            setDayDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    title: libPicked.title,
                                    description: libPicked.description,
                                    priceStr: String(libPicked.price),
                                    image: libPicked.image || SILHOUETTE_IMAGE,
                                    promoBadge: libPicked.promoBadge || '',
                                  }
                                : prev
                            );
                            return;
                          }
                          const picked = reusableCatalogDishes.find(
                            (d) => d.id === val
                          );
                          if (!picked) return;
                          setDayDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  title: picked.name,
                                  description: picked.description,
                                  priceStr:
                                    picked.price > 0
                                      ? String(picked.price)
                                      : prev.priceStr,
                                  image: picked.image,
                                }
                              : prev
                          );
                        }}
                        aria-label="Puxar prato salvo da Biblioteca ou cardápio"
                        className="min-h-[36px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15] max-w-full"
                      >
                        <option value="">Puxar prato pronto...</option>
                        {libraryItems.length > 0 && (
                          <optgroup label="Biblioteca do Ano">
                            {libraryItems.map((lib) => (
                              <option
                                key={`lib-${lib.id}`}
                                value={`lib:${lib.id}`}
                              >
                                {lib.title} ({formatBRL(lib.price)})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {reusableCatalogDishes.length > 0 && (
                          <optgroup label="Pratos do Cardápio">
                            {reusableCatalogDishes.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({formatBRL(item.price)})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                        Nome do prato *
                      </label>
                      <input
                        type="text"
                        value={dayDraft.title}
                        onChange={(e) =>
                          setDayDraft((prev) =>
                            prev ? { ...prev, title: e.target.value } : prev
                          )
                        }
                        placeholder="Ex: FEIJOADA COMPLETA"
                        className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15]"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                        Preço (R$) *
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={dayDraft.priceStr}
                        onChange={(e) =>
                          setDayDraft((prev) =>
                            prev ? { ...prev, priceStr: e.target.value } : prev
                          )
                        }
                        className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-price tabular-nums font-bold text-[#2D1C15]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                      Descrição / Acompanhamentos
                    </label>
                    <input
                      type="text"
                      value={dayDraft.description}
                      onChange={(e) =>
                        setDayDraft((prev) =>
                          prev
                            ? { ...prev, description: e.target.value }
                            : prev
                        )
                      }
                      placeholder="Ex: Acompanha couve, farofa, torresmo e laranja."
                      className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                    />
                  </div>

                  {/* Symmetrical 2-Option Recurrence Switch */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDayDraft((prev) =>
                          prev ? { ...prev, scope: 'single_day' } : prev
                        )
                      }
                      className={`min-h-[40px] px-3 rounded-[4px] text-xs font-bold border text-center transition-colors ${
                        dayDraft.scope === 'single_day'
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                      }`}
                    >
                      Só {selectedDay.short} ({selectedDay.dateBR})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDayDraft((prev) =>
                          prev ? { ...prev, scope: 'repeat_4_weeks' } : prev
                        )
                      }
                      className={`min-h-[40px] px-3 rounded-[4px] text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                        dayDraft.scope === 'repeat_4_weeks'
                          ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5 shrink-0" />
                      <span>Toda {selectedDay.short}</span>
                    </button>
                  </div>

                  {/* Photo Row with Clickable Preview + 2 Uniform Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewTarget({
                          title: dayDraft.title || 'PRATO DO DIA',
                          description: dayDraft.description,
                          price:
                            Number(dayDraft.priceStr.replace(',', '.')) || 25,
                          image: dayDraft.image,
                          promoBadge: dayDraft.promoBadge,
                          contextLabel: `Prévia em edição · ${selectedDay.full} (${selectedDay.dateBR})`,
                          onChangePhoto: () => openGuidedCameraForDayDraft(null),
                        })
                      }
                      title="Toque para ampliar e ver como o cliente enxerga"
                      className="relative w-14 h-14 rounded-[4px] overflow-hidden border border-[#2D1C15]/15 bg-[#FFFFFF] shrink-0 group cursor-zoom-in"
                    >
                      <img
                        src={dayDraft.image}
                        alt="Prévia do prato"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                        <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                    </button>

                    <div className="grid grid-cols-2 gap-2 flex-1 min-w-[210px]">
                      <button
                        type="button"
                        onClick={() => openGuidedCameraForDayDraft(null)}
                        className="min-h-[40px] px-3 rounded-[4px] bg-[#2D1C15] hover:bg-[#3F2920] text-[#F0B41E] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Camera className="w-3.5 h-3.5 shrink-0" />
                        <span>Câmera ~40°</span>
                      </button>
                      <label className="min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Galeria</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) openGuidedCameraForDayDraft(f);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {dayDraft.image !== SILHOUETTE_IMAGE && (
                      <button
                        type="button"
                        onClick={() =>
                          setDayDraft((prev) =>
                            prev ? { ...prev, image: SILHOUETTE_IMAGE } : prev
                          )
                        }
                        title="Voltar para imagem padrão"
                        className="w-10 h-10 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Collapsible Optional Extras (Promo Badge + Cost Sheet) */}
                  <div className="border-t border-[#2D1C15]/10 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowEditorExtras((v) => !v)}
                      className="text-xs font-semibold text-[#3E482A] hover:text-[#2D1C15] inline-flex items-center gap-1.5"
                    >
                      <Tag className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Opções extras (Selo de destaque
                        {costSnapshots.length > 0 ? ' · Ficha de custo' : ''})
                        {dayDraft.promoBadge ? ` — ${dayDraft.promoBadge}` : ''}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          showEditorExtras ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showEditorExtras && (
                      <div className="mt-2.5 space-y-2.5">
                        <PromoBadgeField
                          value={dayDraft.promoBadge}
                          onChange={(val) =>
                            setDayDraft((prev) =>
                              prev ? { ...prev, promoBadge: val } : prev
                            )
                          }
                          compact
                        />

                        {costSnapshots.length > 0 && (
                          <div>
                            <label className="block text-[11px] font-semibold text-[#3E482A] mb-1">
                              Puxar Ficha de Custo (Opcional)
                            </label>
                            <select
                              value={matchedDayDraftSnapshot?.id || ''}
                              onChange={(e) => {
                                const snap = costSnapshots.find(
                                  (s) => s.id === e.target.value
                                );
                                if (!snap) return;
                                setDayDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        title: snap.dishName.toUpperCase(),
                                        priceStr:
                                          snap.salePrice > 0
                                            ? String(
                                                Number(snap.salePrice.toFixed(2))
                                              )
                                            : prev.priceStr,
                                      }
                                    : prev
                                );
                              }}
                              className="w-full min-h-[38px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#3E482A]/30 text-xs font-semibold text-[#2D1C15]"
                            >
                              <option value="">
                                Selecionar ficha salva...
                              </option>
                              {costSnapshots.map((snap) => (
                                <option key={snap.id} value={snap.id}>
                                  {snap.dishName} · Custo{' '}
                                  {formatBRL(snap.totalUnitCost)} · Sugerido{' '}
                                  {formatBRL(snap.salePrice)}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {matchedDayDraftSnapshot && dayDraftProjectedMargin && (
                          <p
                            className={`font-price tabular-nums text-[11px] font-bold ${
                              dayDraftProjectedMargin.netUnitProfit < 0 ||
                              dayDraftProjectedMargin.netMarginPct < 10
                                ? 'text-red-700'
                                : 'text-[#3E482A]'
                            }`}
                          >
                            Custo:{' '}
                            {formatBRL(matchedDayDraftSnapshot.totalUnitCost)} ·
                            Lucro:{' '}
                            {formatBRL(dayDraftProjectedMargin.netUnitProfit)} (
                            {dayDraftProjectedMargin.netMarginPct.toFixed(1)}%)
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Uniform Symmetrical Footer Buttons */}
                  <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
                    <button
                      type="button"
                      onClick={() => setDayDraft(null)}
                      className="min-h-[40px] px-4 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs font-bold text-[#2D1C15]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={daySaving}
                      className="min-h-[40px] px-5 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {daySaving
                          ? 'Salvando...'
                          : `Salvar ${selectedDay.short}`}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          MODE 2 & 3: BIBLIOTECA & HISTÓRICO (TOP-LEVEL, ZERO NESTED TABS)
          ===================================================================== */}
      {(plannerMode === 'library' || plannerMode === 'history') && (
        <PratoDiaLibraryTab
          mode={plannerMode === 'library' ? 'acervo' : 'historico'}
          items={libraryItems}
          schedules={schedules}
          weekDays={weekDays}
          todayKey={today}
          busyId={libraryBusyId}
          onUseToday={handleUseLibraryDishToday}
          onScheduleOnDay={handleScheduleLibraryDishOnDay}
          onOpenCameraForNew={(onPicked) =>
            setCameraModalState({
              isOpen: true,
              title: 'Câmera Guiada · Novo Prato na Biblioteca',
              initialFile: null,
              onConfirm: (dataUrl) => onPicked(dataUrl),
            })
          }
          onOpenGalleryForNew={(file, onPicked) =>
            setCameraModalState({
              isOpen: true,
              title: 'Autoajuste · Foto do Prato',
              initialFile: file,
              onConfirm: (dataUrl) => onPicked(dataUrl),
            })
          }
          onOpenCameraForExisting={handleUpdateLibraryPhoto}
          onSaveDraft={handleSaveLibraryDraft}
          onDelete={handleDeleteLibraryItem}
          onPreview={(target) => setPreviewTarget(target)}
        />
      )}

      {/* =====================================================================
          MODE 4 (VIA FERRAMENTAS): ADVANCED RANGE SCHEDULER
          ===================================================================== */}
      {plannerMode === 'advanced' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg p-3.5 space-y-3"
          >
            {editing && (
              <div className="flex items-center justify-between gap-2 pb-1">
                <span className="text-xs font-bold text-[#3E482A] uppercase truncate">
                  Editando: {editing.title}
                </span>
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[34px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15] shrink-0"
                >
                  + Novo
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {(['semanal', 'quinzenal', 'mensal'] as const).map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => handleFrequencyChange(freq)}
                  className={`min-h-[40px] py-2 rounded-[4px] text-xs font-bold uppercase border transition-colors ${
                    frequency === freq
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#FBF7F0]'
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Início *
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Término *
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                Dias da semana *
              </label>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((wd) => {
                  const selected = daysOfWeek.includes(wd.id);
                  return (
                    <button
                      key={wd.id}
                      type="button"
                      onClick={() => toggleWeekday(wd.id)}
                      className={`min-h-[40px] rounded-[4px] text-[11px] font-bold uppercase border transition-colors ${
                        selected
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#6B4D3E] hover:bg-[#FBF7F0]'
                      }`}
                    >
                      {wd.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {costSnapshots.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-[#3E482A] mb-1">
                  Puxar Ficha de Custo (Opcional)
                </label>
                <select
                  value={matchedFormSnapshot?.id || ''}
                  onChange={(e) => handleApplyCostSnapshot(e.target.value)}
                  aria-label="Puxar ficha técnica salva para o Prato do Dia"
                  className="w-full min-h-[40px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#3E482A]/30 text-xs font-semibold text-[#2D1C15]"
                >
                  <option value="">Selecionar ficha salva...</option>
                  {costSnapshots.map((snap) => (
                    <option key={snap.id} value={snap.id}>
                      {snap.dishName} · Custo {formatBRL(snap.totalUnitCost)} ·
                      Sugerido {formatBRL(snap.salePrice)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                Nome do Prato *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: FEIJOADA COMPLETA"
                className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                Descrição / Acompanhamentos
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Acompanha couve, farofa, torresmo e laranja."
                className="w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs text-[#2D1C15] resize-none"
              />
            </div>

            <PromoBadgeField
              value={promoBadge}
              onChange={setPromoBadge}
              compact
            />

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Preço (R$) *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={priceStr}
                  onChange={(e) => setPriceStr(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] font-price tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Prioridade
                </label>
                <input
                  type="number"
                  min={1}
                  value={sortOrderStr}
                  onChange={(e) => setSortOrderStr(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] font-price tabular-nums"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#2D1C15] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="accent-[#3E482A] w-4 h-4"
                  />
                  <span>Ativa</span>
                </label>
              </div>
            </div>

            {matchedFormSnapshot && formProjectedMargin && (
              <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-[4px] px-3 py-2 text-xs flex items-center justify-between gap-2">
                <span className="font-semibold text-[#3E482A] inline-flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Custo {formatBRL(matchedFormSnapshot.totalUnitCost)} · Lucro{' '}
                    {formatBRL(formProjectedMargin.netUnitProfit)}
                  </span>
                </span>
                <span className="font-price tabular-nums font-extrabold text-[#2D1C15]">
                  {formProjectedMargin.netMarginPct.toFixed(1)}%
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setPreviewTarget({
                    title: title || 'PRATO DO DIA',
                    description,
                    price: Number(priceStr.replace(',', '.')) || 25,
                    image,
                    promoBadge,
                    contextLabel: 'Prévia · Período Avançado',
                    onChangePhoto: handleOpenAdvancedCamera,
                  })
                }
                title="Ampliar foto e ver como o cliente enxerga"
                className="relative w-14 h-14 rounded-[4px] overflow-hidden border border-[#2D1C15]/15 bg-[#FFFFFF] shrink-0 group cursor-zoom-in"
              >
                <img
                  src={image}
                  alt="Prévia Prato do Dia"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                  <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2 flex-1 min-w-[210px]">
                <button
                  type="button"
                  onClick={handleOpenAdvancedCamera}
                  className="min-h-[40px] px-3 rounded-[4px] bg-[#2D1C15] hover:bg-[#3F2920] text-[#F0B41E] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span>Câmera ~40°</span>
                </button>
                <label className="min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>Galeria</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[42px] px-4 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {editing ? (
                <Save className="w-4 h-4 shrink-0" />
              ) : (
                <Plus className="w-4 h-4 shrink-0" />
              )}
              <span>
                {saving
                  ? 'Salvando...'
                  : editing
                    ? 'Atualizar Período'
                    : 'Agendar Período'}
              </span>
            </button>
          </form>

          {/* Schedules List */}
          <div className="lg:col-span-6 space-y-2.5">
            <p className="text-xs font-bold text-[#6B4D3E]">
              Programações cadastradas (
              <span className="font-price tabular-nums">{schedules.length}</span>)
            </p>

            {schedules.length === 0 ? (
              <div className="bg-[#FAF6EA] border border-dashed border-[#2D1C15]/18 rounded-lg p-6 text-center text-xs text-[#6B4D3E]">
                Nenhum período cadastrado.
              </div>
            ) : (
              <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-lg bg-[#FFFFFF]">
                {schedules.map((sc) => {
                  const isToday = isScheduleActiveOnDate(sc, today);
                  return (
                    <div
                      key={sc.id}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        isToday
                          ? 'bg-[#EEF3EB]/50'
                          : !sc.active
                            ? 'opacity-65'
                            : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewTarget({
                              title: sc.title,
                              description: sc.description,
                              price: sc.price,
                              image: sc.image || SILHOUETTE_IMAGE,
                              promoBadge: sc.promoBadge,
                              contextLabel: `${sc.startDate} até ${sc.endDate}`,
                            })
                          }
                          title="Ampliar foto e ver como o cliente enxerga"
                          className="relative w-14 h-14 rounded-[4px] overflow-hidden border border-[#2D1C15]/15 shrink-0 group cursor-zoom-in"
                        >
                          <img
                            src={sc.image || SILHOUETTE_IMAGE}
                            alt={sc.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                            <ZoomIn className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </span>
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-bold text-xs text-[#2D1C15] truncate">
                              {sc.title}
                            </span>
                            <span className="font-price tabular-nums text-xs font-extrabold text-[#3E482A]">
                              {formatBRL(sc.price)}
                            </span>
                          </div>
                          <p className="font-price tabular-nums text-[11px] text-[#6B4D3E]">
                            {sc.startDate} até {sc.endDate}
                            {isToday ? ' · Ativo hoje' : ''}
                            {!sc.active ? ' · Pausado' : ''}
                          </p>
                          <p className="text-[11px] text-[#6B4D3E]">
                            {sc.daysOfWeek
                              .map((d) => WEEKDAYS.find((w) => w.id === d)?.short)
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(sc)}
                          className="min-h-[38px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold whitespace-nowrap"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void savePratoDiaSchedule({
                              ...sc,
                              active: !sc.active,
                            })
                          }
                          className="min-h-[38px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 text-xs font-semibold text-[#2D1C15] whitespace-nowrap"
                        >
                          {sc.active ? 'Pausar' : 'Ativar'}
                        </button>
                        {confirmDeleteId === sc.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              void deletePratoDiaSchedule(sc.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[38px] px-3 rounded-[4px] bg-red-600 text-white text-xs font-bold whitespace-nowrap"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sc.id)}
                            aria-label={`Excluir ${sc.title}`}
                            className="min-h-[38px] px-2.5 rounded-[4px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Guided Camera Modal */}
      <GuidedDishCameraModal
        isOpen={Boolean(cameraModalState?.isOpen)}
        title={cameraModalState?.title}
        initialFile={cameraModalState?.initialFile ?? null}
        onClose={() => setCameraModalState(null)}
        onConfirm={(dataUrl, meta) => {
          if (cameraModalState?.onConfirm) {
            return cameraModalState.onConfirm(dataUrl, meta);
          }
        }}
      />

      {/* Zero-Cost Enlarged Photo & Customer Vitrine Card Preview Modal */}
      <PratoDiaPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
};

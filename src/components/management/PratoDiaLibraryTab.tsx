import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Camera,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Eye,
  MoreHorizontal,
  Plus,
  Repeat,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { PratoDiaLibraryItem, PratoDiaSchedule } from '../../types/order';
import { formatBRL } from '../../data/catalog';
import { buildPratoDiaLibraryId } from '../../services/firestoreService';
import { PromoBadgeField } from './PromoBadgeField';
import type { PratoDiaPreviewTarget } from './PratoDiaPreviewModal';

const WEEKDAYS = [
  { id: 1, short: 'Seg', full: 'Segunda-feira' },
  { id: 2, short: 'Ter', full: 'Terça-feira' },
  { id: 3, short: 'Qua', full: 'Quarta-feira' },
  { id: 4, short: 'Qui', full: 'Quinta-feira' },
  { id: 5, short: 'Sex', full: 'Sexta-feira' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
  { id: 0, short: 'Dom', full: 'Domingo' },
];

const SILHOUETTE_IMAGE = '/assets/cropped/prato_dia_silhueta.webp';

function formatShortDateBR(dateKey?: string): string {
  if (!dateKey) return '';
  const [, m, d] = dateKey.split('-');
  if (!m || !d) return dateKey;
  return `${d}/${m}`;
}

function formatFullDateWithWeekdayBR(dateKey: string): {
  weekdayId: number;
  weekdayFull: string;
  weekdayShort: string;
  dateFullBR: string;
} {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  const wd = dt.getDay();
  const meta = WEEKDAYS.find((w) => w.id === wd) || WEEKDAYS[0];
  return {
    weekdayId: wd,
    weekdayFull: meta.full,
    weekdayShort: meta.short,
    dateFullBR: `${String(d || 1).padStart(2, '0')}/${String(m || 1).padStart(2, '0')}/${y || 2026}`,
  };
}

function estimateLibraryMb(items: PratoDiaLibraryItem[]): string {
  let bytes = 0;
  for (const item of items) {
    if (item.image?.startsWith('data:')) {
      const idx = item.image.indexOf(',');
      const b64Len = idx >= 0 ? item.image.length - idx - 1 : item.image.length;
      bytes += Math.round((b64Len * 3) / 4);
    } else if (item.image) {
      bytes += 90_000;
    }
  }
  const mb = bytes / (1024 * 1024);
  return mb < 0.1 && items.length > 0
    ? '0,1 MB'
    : `${mb.toFixed(1).replace('.', ',')} MB`;
}

export interface LibraryDishDraft {
  id?: string;
  title: string;
  description: string;
  priceStr: string;
  image: string;
  promoBadge: string;
  preferredWeekday: number | null;
}

export interface PublicationHistoryEntry {
  key: string;
  dateKey: string;
  weekdayId: number;
  weekdayFull: string;
  weekdayShort: string;
  dateFullBR: string;
  dish: PratoDiaLibraryItem;
}

export function buildPublicationHistoryEntries(
  items: PratoDiaLibraryItem[],
  schedules: PratoDiaSchedule[]
): PublicationHistoryEntry[] {
  const byKey = new Map<string, PublicationHistoryEntry>();
  const libraryById = new Map<string, PratoDiaLibraryItem>();
  items.forEach((it) => libraryById.set(it.id, it));

  for (const item of items) {
    const dates =
      Array.isArray(item.publishedDates) && item.publishedDates.length > 0
        ? item.publishedDates
        : item.lastUsedDateKey
          ? [item.lastUsedDateKey]
          : [];
    for (const dk of dates) {
      if (!dk || dk.length !== 10) continue;
      const key = `${dk}__${item.id}`;
      if (!byKey.has(key)) {
        const dtInfo = formatFullDateWithWeekdayBR(dk);
        byKey.set(key, {
          key,
          dateKey: dk,
          ...dtInfo,
          dish: item,
        });
      }
    }
  }

  for (const sc of schedules) {
    if (!sc.startDate || sc.startDate.length !== 10 || !sc.title?.trim()) continue;
    const libId = sc.libraryDishId || buildPratoDiaLibraryId(sc.title);
    const linked = libraryById.get(libId);
    const dish: PratoDiaLibraryItem = linked || {
      id: libId,
      title: sc.title,
      description: sc.description || '',
      price: sc.price,
      image: sc.image || SILHOUETTE_IMAGE,
      promoBadge: sc.promoBadge,
      preferredWeekday: sc.daysOfWeek?.length === 1 ? sc.daysOfWeek[0] : null,
      timesUsed: 1,
      lastUsedDateKey: sc.startDate,
      publishedDates: [sc.startDate],
    };
    const key = `${sc.startDate}__${dish.id}`;
    if (!byKey.has(key)) {
      const dtInfo = formatFullDateWithWeekdayBR(sc.startDate);
      byKey.set(key, {
        key,
        dateKey: sc.startDate,
        ...dtInfo,
        dish,
      });
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) =>
      b.dateKey.localeCompare(a.dateKey) ||
      a.dish.title.localeCompare(b.dish.title, 'pt-BR')
  );
}

interface PratoDiaLibraryTabProps {
  mode: 'acervo' | 'historico';
  items: PratoDiaLibraryItem[];
  schedules: PratoDiaSchedule[];
  weekDays: Array<{
    dateKey: string;
    weekdayId: number;
    short: string;
    full: string;
    dateBR: string;
  }>;
  todayKey: string;
  busyId: string | null;
  onUseToday: (item: PratoDiaLibraryItem) => Promise<void>;
  onScheduleOnDay: (
    item: PratoDiaLibraryItem,
    dateKey: string,
    weekdayId: number,
    repeat4Weeks: boolean
  ) => Promise<void>;
  onOpenCameraForNew: (onPicked: (dataUrl: string) => void) => void;
  onOpenGalleryForNew: (file: File, onPicked: (dataUrl: string) => void) => void;
  onOpenCameraForExisting: (item: PratoDiaLibraryItem) => void;
  onSaveDraft: (draft: LibraryDishDraft) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onPreview: (target: PratoDiaPreviewTarget) => void;
}

export const PratoDiaLibraryTab: React.FC<PratoDiaLibraryTabProps> = ({
  mode,
  items,
  schedules,
  weekDays,
  todayKey,
  busyId,
  onUseToday,
  onScheduleOnDay,
  onOpenCameraForNew,
  onOpenGalleryForNew,
  onOpenCameraForExisting,
  onSaveDraft,
  onDelete,
  onPreview,
}) => {
  const [search, setSearch] = useState('');
  const [weekdayFilter, setWeekdayFilter] = useState<'all' | 'none' | number>('all');
  const [showForm, setShowForm] = useState(false);
  const [showBadgeSection, setShowBadgeSection] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [draft, setDraft] = useState<LibraryDishDraft>({
    title: '',
    description: '',
    priceStr: '25',
    image: SILHOUETTE_IMAGE,
    promoBadge: '',
    preferredWeekday: null,
  });

  const [schedulingKey, setSchedulingKey] = useState<string | null>(null);
  const [scheduleRepeat, setScheduleRepeat] = useState(false);
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const historyEntries = useMemo(
    () => buildPublicationHistoryEntries(items, schedules),
    [items, schedules]
  );

  const normalizedQuery = search
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (weekdayFilter === 'none' && item.preferredWeekday != null) return false;
      if (
        typeof weekdayFilter === 'number' &&
        item.preferredWeekday !== weekdayFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      const hay = `${item.title} ${item.description}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(normalizedQuery);
    });
  }, [items, normalizedQuery, weekdayFilter]);

  const filteredHistory = useMemo(() => {
    return historyEntries.filter((entry) => {
      if (
        typeof weekdayFilter === 'number' &&
        entry.weekdayId !== weekdayFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      const hay = `${entry.dish.title} ${entry.dish.description} ${entry.weekdayFull} ${entry.dateFullBR}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(normalizedQuery);
    });
  }, [historyEntries, normalizedQuery, weekdayFilter]);

  const storageSummary = useMemo(() => estimateLibraryMb(items), [items]);

  const openNewForm = () => {
    setDraft({
      title: '',
      description: '',
      priceStr: '25',
      image: SILHOUETTE_IMAGE,
      promoBadge: '',
      preferredWeekday: null,
    });
    setShowBadgeSection(false);
    setShowForm(true);
    setOpenMenuKey(null);
  };

  const openEditForm = (item: PratoDiaLibraryItem) => {
    setDraft({
      id: item.id,
      title: item.title,
      description: item.description,
      priceStr: String(item.price),
      image: item.image || SILHOUETTE_IMAGE,
      promoBadge: item.promoBadge || '',
      preferredWeekday: item.preferredWeekday ?? null,
    });
    setShowBadgeSection(Boolean(item.promoBadge));
    setShowForm(true);
    setOpenMenuKey(null);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    setSavingForm(true);
    try {
      await onSaveDraft(draft);
      setShowForm(false);
    } finally {
      setSavingForm(false);
    }
  };

  const renderWeekdayAssigner = (dish: PratoDiaLibraryItem, key: string) => {
    const isBusy = busyId === dish.id;
    return (
      <div className="border-t border-[#2D1C15]/10 bg-[#FAF6EA] px-3 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2D1C15]">
            Escolha o dia desta semana:
          </span>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3E482A] cursor-pointer">
            <input
              type="checkbox"
              checked={scheduleRepeat}
              onChange={(e) => setScheduleRepeat(e.target.checked)}
              className="accent-[#3E482A]"
            />
            <Repeat className="w-3.5 h-3.5" />
            <span>Repetir 4 semanas</span>
          </label>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((wd) => {
            const isTodayBtn = wd.dateKey === todayKey;
            return (
              <button
                key={`${key}-${wd.dateKey}`}
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  await onScheduleOnDay(
                    dish,
                    wd.dateKey,
                    wd.weekdayId,
                    scheduleRepeat
                  );
                  setSchedulingKey(null);
                }}
                className={`min-h-[42px] px-1 rounded-[4px] border text-center transition-colors flex flex-col items-center justify-center ${
                  isTodayBtn
                    ? 'bg-[#EEF3EB] border-[#3E482A]/50 text-[#3E482A] hover:bg-[#3E482A] hover:text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#3E482A] hover:text-[#FAF6EA]'
                }`}
              >
                <span className="text-[11px] font-bold leading-tight">
                  {wd.short}
                </span>
                <span className="text-[9.5px] font-price tabular-nums opacity-80">
                  {wd.dateBR}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Clean Single-Row Search, Day Filter & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              mode === 'historico'
                ? 'Buscar por prato, data (ex: 05/12) ou dia da semana...'
                : 'Buscar prato salvo (ex: Feijoada, Carne Assada)...'
            }
            className="w-full min-h-[40px] pl-9 pr-8 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
              className="w-7 h-7 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[#6B4D3E] hover:text-[#2D1C15]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={String(weekdayFilter)}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'all' || v === 'none') setWeekdayFilter(v);
              else setWeekdayFilter(Number(v));
            }}
            aria-label="Filtrar por dia da semana"
            className="min-h-[40px] px-2.5 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15] flex-1 sm:flex-none"
          >
            <option value="all">Todos os dias</option>
            {WEEKDAYS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.full}
              </option>
            ))}
            {mode === 'acervo' && <option value="none">Sem dia fixo</option>}
          </select>

          {mode === 'acervo' && (
            <button
              type="button"
              onClick={() => (showForm ? setShowForm(false) : openNewForm())}
              className="min-h-[40px] px-3.5 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {showForm ? (
                <X className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Plus className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{showForm ? 'Fechar' : 'Novo Prato'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quiet Unboxed Summary Line */}
      <p className="text-[11px] text-[#6B4D3E] px-0.5">
        {mode === 'acervo' ? (
          <>
            <strong className="font-price tabular-nums text-[#2D1C15]">
              {items.length}
            </strong>{' '}
            {items.length === 1 ? 'prato único' : 'pratos únicos'} ·{' '}
            <strong className="font-price tabular-nums text-[#3E482A]">
              ~{storageSummary}
            </strong>{' '}
            de 1.024 MB grátis · Toque na foto para ver como o cliente enxerga.
          </>
        ) : (
          <>
            <strong className="font-price tabular-nums text-[#2D1C15]">
              {historyEntries.length}
            </strong>{' '}
            {historyEntries.length === 1
              ? 'publicação registrada'
              : 'publicações registradas'}{' '}
            · Reaproveite foto, nome e descrição em 1 toque.
          </>
        )}
      </p>

      {/* Collapsible Compact New / Edit Library Dish Form */}
      {showForm && (
        <form
          onSubmit={handleSubmitForm}
          className="bg-[#FAF6EA] border border-[#3E482A]/30 rounded-lg p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#2D1C15]">
              {draft.id ? 'Editar prato salvo' : 'Novo prato na Biblioteca'}
            </p>
            <span className="text-[11px] text-[#6B4D3E]">
              1 foto única por prato (sem duplicar)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                Nome do prato *
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Ex: FEIJOADA COMPLETA"
                className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                Preço (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={draft.priceStr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, priceStr: e.target.value }))
                }
                className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-price tabular-nums font-bold text-[#2D1C15]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                Dia habitual
              </label>
              <select
                value={
                  draft.preferredWeekday === null
                    ? ''
                    : String(draft.preferredWeekday)
                }
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    preferredWeekday:
                      e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="w-full min-h-[40px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15]"
              >
                <option value="">Qualquer dia</option>
                {WEEKDAYS.map((w) => (
                  <option key={w.id} value={w.id}>
                    Toda {w.full}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
              Descrição / Acompanhamentos
            </label>
            <input
              type="text"
              value={draft.description}
              onChange={(e) =>
                setDraft((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Ex: Acompanha couve, farofa, torresmo e laranja."
              className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
            />
          </div>

          {/* Photo Row: Clickable Preview + 2 Uniform Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onPreview({
                  title: draft.title || 'PRÉVIA DO PRATO',
                  description: draft.description,
                  price: Number(draft.priceStr.replace(',', '.')) || 25,
                  image: draft.image,
                  promoBadge: draft.promoBadge,
                  contextLabel: 'Prévia em edição · Biblioteca',
                })
              }
              title="Ampliar foto e ver como o cliente enxerga"
              className="relative w-14 h-14 rounded-[4px] overflow-hidden border border-[#2D1C15]/15 bg-[#FFFFFF] shrink-0 group cursor-zoom-in"
            >
              <img
                src={draft.image}
                alt="Prévia do prato"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2 flex-1 min-w-[220px]">
              <button
                type="button"
                onClick={() =>
                  onOpenCameraForNew((dataUrl) =>
                    setDraft((p) => ({ ...p, image: dataUrl }))
                  )
                }
                className="min-h-[40px] px-3 rounded-[4px] bg-[#2D1C15] hover:bg-[#3F2920] text-[#F0B41E] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Câmera ~40°</span>
              </button>

              <label className="min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                <Upload className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Galeria</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onOpenGalleryForNew(file, (dataUrl) =>
                        setDraft((p) => ({ ...p, image: dataUrl }))
                      );
                    }
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {/* Collapsible Optional Promo Badge */}
          <div className="border-t border-[#2D1C15]/10 pt-2">
            <button
              type="button"
              onClick={() => setShowBadgeSection((v) => !v)}
              className="text-xs font-semibold text-[#3E482A] hover:text-[#2D1C15] inline-flex items-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5 shrink-0" />
              <span>
                Selo de destaque opcional
                {draft.promoBadge ? ` (${draft.promoBadge})` : ''}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showBadgeSection ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showBadgeSection && (
              <div className="mt-2">
                <PromoBadgeField
                  value={draft.promoBadge}
                  onChange={(val) =>
                    setDraft((p) => ({ ...p, promoBadge: val }))
                  }
                  compact
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] px-4 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs font-bold text-[#2D1C15]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="min-h-[40px] px-5 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>{savingForm ? 'Salvando...' : 'Salvar'}</span>
            </button>
          </div>
        </form>
      )}

      {/* =====================================================================
          MODE A: ACERVO ÚNICO (BIBLIOTECA)
          ===================================================================== */}
      {mode === 'acervo' &&
        (filteredItems.length === 0 ? (
          <div className="bg-[#FAF6EA] border border-dashed border-[#2D1C15]/18 rounded-lg p-6 text-center space-y-1.5">
            <p className="text-xs font-bold text-[#2D1C15]">
              Nenhum prato encontrado neste filtro.
            </p>
            <p className="text-[11px] text-[#6B4D3E]">
              Todo prato programado na Agenda entra aqui automaticamente com 1 foto única.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-lg bg-[#FFFFFF]">
            {filteredItems.map((item) => {
              const isBusy = busyId === item.id;
              const prefDay =
                item.preferredWeekday != null
                  ? WEEKDAYS.find((w) => w.id === item.preferredWeekday)
                  : null;
              const rowKey = `acervo-${item.id}`;
              const isScheduling = schedulingKey === rowKey;
              const isMenuOpen = openMenuKey === rowKey;
              const recentDates = (item.publishedDates || []).slice(0, 2);

              return (
                <div key={item.id} className="relative">
                  <div className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          onPreview({
                            title: item.title,
                            description: item.description,
                            price: item.price,
                            image: item.image || SILHOUETTE_IMAGE,
                            promoBadge: item.promoBadge,
                            contextLabel: prefDay
                              ? `Biblioteca do Ano · Toda ${prefDay.full}`
                              : 'Biblioteca do Ano',
                            onChangePhoto: () => onOpenCameraForExisting(item),
                          })
                        }
                        title="Toque para ampliar foto e ver prévia da vitrine"
                        className="relative w-16 h-16 rounded-[4px] overflow-hidden border border-[#2D1C15]/14 bg-[#FAF6EA] shrink-0 group cursor-zoom-in"
                      >
                        <img
                          src={item.image || SILHOUETTE_IMAGE}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                          <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-extrabold text-[#2D1C15]">
                            {item.title}
                          </span>
                          <span className="font-price tabular-nums text-xs font-extrabold text-[#3E482A]">
                            {formatBRL(item.price)}
                          </span>
                        </div>

                        {item.description && (
                          <p className="text-xs text-[#4F362B] leading-snug">
                            {item.description}
                          </p>
                        )}

                        <p className="text-[11px] text-[#6B4D3E]">
                          {prefDay ? `Toda ${prefDay.short}` : 'Dia livre'}
                          {' · '}
                          <span className="font-price tabular-nums">
                            {item.timesUsed}×
                          </span>{' '}
                          usado
                          {recentDates.length > 0 && (
                            <>
                              {' · '}
                              {recentDates
                                .map((dk) => formatShortDateBR(dk))
                                .join(', ')}
                            </>
                          )}
                          {item.promoBadge && ` · Selo: ${item.promoBadge}`}
                        </p>
                      </div>
                    </div>

                    {/* Symmetrical 2-Button Row + Compact Options Menu */}
                    <div className="grid grid-cols-[1fr_1fr_40px] sm:flex sm:items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onUseToday(item)}
                        className="min-h-[40px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>{isBusy ? 'Aplicando...' : 'Usar Hoje'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setOpenMenuKey(null);
                          setSchedulingKey((cur) =>
                            cur === rowKey ? null : rowKey
                          );
                          setScheduleRepeat(item.preferredWeekday != null);
                        }}
                        className={`min-h-[40px] px-3 rounded-[4px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                          isScheduling
                            ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                            : 'bg-[#FAF6EA] border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15]'
                        }`}
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Agendar</span>
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Mais opções para ${item.title}`}
                          aria-expanded={isMenuOpen}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            setOpenMenuKey((cur) =>
                              cur === rowKey ? null : rowKey
                            );
                          }}
                          className="w-10 h-10 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#FAF6EA] text-[#2D1C15] flex items-center justify-center transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 top-11 z-30 w-48 bg-[#FFFFFF] border border-[#2D1C15]/18 rounded-lg shadow-lg p-1.5 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuKey(null);
                                onPreview({
                                  title: item.title,
                                  description: item.description,
                                  price: item.price,
                                  image: item.image || SILHOUETTE_IMAGE,
                                  promoBadge: item.promoBadge,
                                  contextLabel: 'Biblioteca do Ano',
                                  onChangePhoto: () =>
                                    onOpenCameraForExisting(item),
                                });
                              }}
                              className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Ver como cliente</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuKey(null);
                                onOpenCameraForExisting(item);
                              }}
                              className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2"
                            >
                              <Camera className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Trocar Foto</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-[#2D1C15] hover:bg-[#FAF6EA] flex items-center gap-2"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                              <span>Editar Dados</span>
                            </button>
                            <div className="border-t border-[#2D1C15]/10 my-1" />
                            {confirmDeleteId === item.id ? (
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
                                    void onDelete(item.id);
                                    setConfirmDeleteId(null);
                                    setOpenMenuKey(null);
                                  }}
                                  className="min-h-[34px] rounded-[4px] bg-red-600 text-white text-[11px] font-bold"
                                >
                                  Apagar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="w-full min-h-[38px] px-2.5 rounded-[4px] text-left text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-2"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Remover</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {isScheduling && renderWeekdayAssigner(item, rowKey)}
                </div>
              );
            })}
          </div>
        ))}

      {/* =====================================================================
          MODE B: HISTÓRICO CRONOLÓGICO
          ===================================================================== */}
      {mode === 'historico' &&
        (filteredHistory.length === 0 ? (
          <div className="bg-[#FAF6EA] border border-dashed border-[#2D1C15]/18 rounded-lg p-6 text-center space-y-1.5">
            <p className="text-xs font-bold text-[#2D1C15]">
              Nenhum registro no histórico para este filtro.
            </p>
            <p className="text-[11px] text-[#6B4D3E]">
              Cada publicação do Prato do Dia grava automaticamente a data e o dia da semana aqui.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-lg bg-[#FFFFFF]">
            {filteredHistory.map((entry) => {
              const isBusy = busyId === entry.dish.id;
              const isTodayEntry = entry.dateKey === todayKey;
              const histKey = `hist-${entry.key}`;
              const isScheduling = schedulingKey === histKey;

              return (
                <div
                  key={entry.key}
                  className={isTodayEntry ? 'bg-[#EEF3EB]/45' : ''}
                >
                  <div className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          onPreview({
                            title: entry.dish.title,
                            description: entry.dish.description,
                            price: entry.dish.price,
                            image: entry.dish.image || SILHOUETTE_IMAGE,
                            promoBadge: entry.dish.promoBadge,
                            contextLabel: `${entry.weekdayFull} · ${entry.dateFullBR}`,
                            onChangePhoto: () =>
                              onOpenCameraForExisting(entry.dish),
                          })
                        }
                        title="Toque para ampliar foto e ver prévia da vitrine"
                        className="relative w-16 h-16 rounded-[4px] overflow-hidden border border-[#2D1C15]/14 bg-[#FAF6EA] shrink-0 group cursor-zoom-in"
                      >
                        <img
                          src={entry.dish.image || SILHOUETTE_IMAGE}
                          alt={entry.dish.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                          <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-[11px] font-semibold text-[#3E482A] font-price tabular-nums">
                          {entry.weekdayFull} · {entry.dateFullBR}
                          {isTodayEntry ? ' · Hoje' : ''}
                        </p>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-extrabold text-[#2D1C15]">
                            {entry.dish.title}
                          </span>
                          <span className="font-price tabular-nums text-xs font-extrabold text-[#3E482A]">
                            {formatBRL(entry.dish.price)}
                          </span>
                        </div>
                        {entry.dish.description && (
                          <p className="text-xs text-[#4F362B] leading-snug">
                            {entry.dish.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Symmetrical 2-Button Row */}
                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onUseToday(entry.dish)}
                        className="min-h-[40px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50"
                      >
                        {isTodayEntry ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isBusy ? 'Aplicando...' : 'Usar Hoje'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setSchedulingKey((cur) =>
                            cur === histKey ? null : histKey
                          );
                          setScheduleRepeat(false);
                        }}
                        className={`min-h-[40px] px-3 rounded-[4px] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                          isScheduling
                            ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                            : 'bg-[#FAF6EA] border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15]'
                        }`}
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Agendar</span>
                      </button>
                    </div>
                  </div>

                  {isScheduling && renderWeekdayAssigner(entry.dish, histKey)}
                </div>
              );
            })}
          </div>
        ))}
    </div>
  );
};

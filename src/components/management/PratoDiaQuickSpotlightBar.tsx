import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Crop,
  Images,
  PauseCircle,
  Pencil,
  Plus,
  Upload,
  UtensilsCrossed,
  Wallet,
  ZoomIn,
} from 'lucide-react';
import {
  CompletedOrder,
  MenuItemRecord,
  PratoDiaSchedule,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  addDaysToDateKey,
  isScheduleActiveOnDate,
  resolveScheduledPratoDoDia,
} from '../../data/siteCms';
import {
  saveMenuItem,
  savePratoDiaSchedule,
  upsertPratoDiaLibraryItem,
} from '../../services/firestoreService';
import { GuidedDishCameraModal } from './GuidedDishCameraModal';
import { PratoDiaPreviewModal } from './PratoDiaPreviewModal';
import {
  AdminPaymentsQuickPanel,
  computeTodayPaymentSummary,
} from './AdminPaymentsQuickPanel';

interface PratoDiaQuickSpotlightBarProps {
  menuItems: MenuItemRecord[];
  pratoDiaSchedules: PratoDiaSchedule[];
  orders?: CompletedOrder[];
  pausedItemsCount?: number;
  currentActor: {
    uid: string;
    name: string;
    email?: string;
  };
  onOpenPratoDoDiaPlanner: () => void;
  onOpenEditDishes?: () => void;
  onOpenNewDish?: () => void;
  onOpenPhotoStudio?: () => void;
  onOpenOrdersTab?: () => void;
  onOpenGallery?: () => void;
  onOpenQuickPause?: () => void;
  onEnterStorefrontEdit?: () => void;
}

type ActiveQuickDrawer = null | 'prato_vitrine' | 'pagamentos';

const WEEKDAY_NAMES_PT = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

function getWeekMondayDateKey(baseDateKey: string): string {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const weekday = dt.getDay(); // 0=Dom..6=Sab
  const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
  return addDaysToDateKey(baseDateKey, diffToMonday);
}

/**
 * Top-level Admin Easy Access Hub:
 * Consolidates Prato do Dia, Câmera Guiada, Semana, Vitrine & Enquadramento
 * hierarchically under 1 organized button ("Prato & Vitrine") alongside
 * 3 symmetrical daily routines ("Pagamentos", "Galeria", "Pausar Item").
 */
export const PratoDiaQuickSpotlightBar: React.FC<
  PratoDiaQuickSpotlightBarProps
> = ({
  menuItems,
  pratoDiaSchedules,
  orders = [],
  pausedItemsCount = 0,
  currentActor,
  onOpenPratoDoDiaPlanner,
  onOpenEditDishes,
  onOpenNewDish,
  onOpenPhotoStudio,
  onOpenOrdersTab,
  onOpenGallery,
  onOpenQuickPause,
  onEnterStorefrontEdit,
}) => {
  const [activeDrawer, setActiveDrawer] = useState<ActiveQuickDrawer>(null);
  const [uploading, setUploading] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraInitialFile, setCameraInitialFile] = useState<File | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const todayKey = getTodayDateKey();
  const todayWeekdayLabel = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    const wd = new Date(y, (m || 1) - 1, d || 1).getDay();
    return WEEKDAY_NAMES_PT[wd] || 'Hoje';
  }, [todayKey]);

  const pratoDoDiaItem = useMemo(
    () =>
      menuItems.find((m) => m.id === 'prato-do-dia') ||
      menuItems.find((m) => m.isSpecial && m.category === 'prato'),
    [menuItems]
  );

  const todayResolved = useMemo(
    () =>
      resolveScheduledPratoDoDia(
        pratoDiaSchedules,
        pratoDoDiaItem,
        todayKey
      ),
    [pratoDiaSchedules, pratoDoDiaItem, todayKey]
  );

  const activeScheduleToday = todayResolved?.activeSchedule ?? null;
  const displayDish = todayResolved?.dish ?? pratoDoDiaItem ?? null;

  const weekScheduledCount = useMemo(() => {
    const mondayKey = getWeekMondayDateKey(todayKey);
    let count = 0;
    for (let i = 0; i < 6; i += 1) {
      const dk = addDaysToDateKey(mondayKey, i);
      if (pratoDiaSchedules.some((sc) => isScheduleActiveOnDate(sc, dk))) {
        count += 1;
      }
    }
    return count;
  }, [pratoDiaSchedules, todayKey]);

  const todayPayments = useMemo(
    () => computeTodayPaymentSummary(orders, todayKey),
    [orders, todayKey]
  );

  const currentImage =
    displayDish?.image || '/assets/cropped/prato_dia_silhueta.webp';
  const needsRealPhoto =
    !currentImage ||
    currentImage.includes('prato_dia_silhueta') ||
    currentImage.includes('card_almoco');

  const handlePublishEnhancedPhoto = async (
    enhancedDataUrl: string,
    meta: { sizeLabel: string }
  ) => {
    setUploading(true);
    setFeedback(null);
    try {
      const todayWeekday = (() => {
        const [y, m, d] = todayKey.split('-').map(Number);
        return new Date(y, (m || 1) - 1, d || 1).getDay();
      })();

      if (activeScheduleToday) {
        await savePratoDiaSchedule({
          ...activeScheduleToday,
          image: enhancedDataUrl,
        });
        await upsertPratoDiaLibraryItem({
          id: activeScheduleToday.libraryDishId,
          title: activeScheduleToday.title,
          description: activeScheduleToday.description,
          price: activeScheduleToday.price,
          image: enhancedDataUrl,
          preferredWeekday: todayWeekday,
          lastUsedDateKey: todayKey,
        });
        setFeedback({
          type: 'ok',
          text: `Foto de "${activeScheduleToday.title}" orientada e padronizada (${meta.sizeLabel}), publicada hoje e salva na Biblioteca!`,
        });
      } else if (pratoDoDiaItem) {
        const dishTitle =
          displayDish?.name || pratoDoDiaItem.name || 'PRATO DO DIA';
        const dishDescription =
          displayDish?.description || pratoDoDiaItem.description || '';
        const dishPrice =
          displayDish?.price && displayDish.price > 0
            ? displayDish.price
            : pratoDoDiaItem.price;
        await saveMenuItem(
          {
            ...pratoDoDiaItem,
            name: dishTitle,
            description: dishDescription,
            price: dishPrice,
            image: enhancedDataUrl,
            active: true,
          },
          {
            changed: true,
            uid: currentActor.uid,
            name: currentActor.name,
            email: currentActor.email,
          }
        );
        if (dishTitle.toUpperCase() !== 'ESPECIAL PRATO DO DIA') {
          await upsertPratoDiaLibraryItem({
            title: dishTitle,
            description: dishDescription,
            price: dishPrice,
            image: enhancedDataUrl,
            lastUsedDateKey: todayKey,
          });
        }
        setFeedback({
          type: 'ok',
          text: `Foto do Prato do Dia orientada e padronizada (${meta.sizeLabel}), publicada agora e salva na Biblioteca!`,
        });
      } else {
        setFeedback({
          type: 'err',
          text: 'Abra "Programar Semana" para definir nome, preço e foto do Prato do Dia.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível atualizar a foto do Prato do Dia.',
      });
    } finally {
      setUploading(false);
    }
  };

  const toggleDrawer = (target: Exclude<ActiveQuickDrawer, null>) => {
    setActiveDrawer((prev) => (prev === target ? null : target));
  };

  const pratoVitrineOpen = activeDrawer === 'prato_vitrine';
  const paymentsOpen = activeDrawer === 'pagamentos';

  return (
    <section
      aria-label="Acesso rápido do ADM: Prato e Vitrine, Pagamentos, Galeria e Pausar Item"
      className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl px-3.5 py-2.5 shadow-[0_2px_8px_rgba(45,28,21,0.04)] font-brand-sans space-y-2"
    >
      {/* Top Panoramic Row: Prato do Dia Summary + 4 Symmetrical Easy-Access Buttons */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        {/* Left: Tap-to-Enlarge Thumbnail + Dish & Live Shift Summary */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            title="Toque para pré-visualizar a foto em tamanho maior"
            aria-label={`Pré-visualizar foto de ${displayDish?.name || 'Prato do Dia'}`}
            className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#2D1C15]/15 bg-[#F8F2EA] shrink-0 group cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]"
          >
            <img
              src={currentImage}
              alt={displayDish?.name || 'Prato do Dia'}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
            <span
              aria-hidden="true"
              className="absolute right-0.5 bottom-0.5 w-4 h-4 rounded-[3px] bg-[#2D1C15]/75 text-[#FAF6EA] flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
            >
              <ZoomIn className="w-2.5 h-2.5" />
            </span>
          </button>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                <ChefHat className="w-3.5 h-3.5 shrink-0" />
                <span>Prato do Dia · {todayWeekdayLabel}</span>
              </span>
              {needsRealPhoto ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#9A6700] bg-[#FFF8E6] border border-[#F0B41E]/55 px-1.5 py-0.5 rounded-[3px]">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>Falta foto hoje</span>
                </span>
              ) : activeScheduleToday ? (
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 px-1.5 py-0.5 rounded-[3px]">
                  Agenda ativa
                </span>
              ) : null}
            </div>

            <p className="text-sm font-extrabold text-[#2D1C15] leading-snug break-words">
              {displayDish?.name || 'Prato do Dia não definido'}
              {typeof displayDish?.price === 'number' && displayDish.price > 0 ? (
                <span className="font-price tabular-nums font-bold text-[#3E482A] ml-1.5 whitespace-nowrap">
                  · {formatBRL(displayDish.price)}
                </span>
              ) : null}
            </p>

            <p className="text-[11px] text-[#6B4D3E] leading-snug">
              Semana:{' '}
              <strong className="font-price tabular-nums text-[#2D1C15]">
                {weekScheduledCount}/6
              </strong>
              {' · '}Hoje:{' '}
              <strong className="font-price tabular-nums text-[#3E482A]">
                {formatBRL(todayPayments.paidTotal)}
              </strong>{' '}
              pago
              {todayPayments.pendingCount > 0 ? (
                <>
                  {' · '}
                  <strong className="font-price tabular-nums text-[#9A6700]">
                    {todayPayments.pendingCount} pendente
                    {todayPayments.pendingCount === 1 ? '' : 's'}
                  </strong>
                </>
              ) : null}
              {pausedItemsCount > 0 ? (
                <>
                  {' · '}
                  <strong className="text-[#991B1B] font-price tabular-nums">
                    {pausedItemsCount} em falta
                  </strong>
                </>
              ) : null}
            </p>
          </div>
        </div>

        {/* Right: 4 Mathematically Symmetrical Easy Access Buttons (2x2 mobile / 4x1 desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0 xl:w-[540px]">
          <button
            type="button"
            aria-expanded={pratoVitrineOpen}
            onClick={() => toggleDrawer('prato_vitrine')}
            className={`min-h-[42px] px-2.5 py-1.5 rounded-[4px] border text-xs font-bold leading-tight text-center inline-flex items-center justify-center gap-1.5 transition-colors ${
              pratoVitrineOpen
                ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                : 'bg-[#3E482A] border-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA]'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5 shrink-0" />
            <span>Prato & Vitrine</span>
            {pratoVitrineOpen ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          <button
            type="button"
            aria-expanded={paymentsOpen}
            onClick={() => toggleDrawer('pagamentos')}
            className={`min-h-[42px] px-2.5 py-1.5 rounded-[4px] border text-xs font-bold leading-tight text-center inline-flex items-center justify-center gap-1.5 transition-colors ${
              paymentsOpen
                ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                : todayPayments.pendingCount > 0
                  ? 'bg-[#FFF8E6] border-[#F0B41E]/65 text-[#7A5100] hover:bg-[#FCEFC7]'
                  : 'bg-[#FAF6EA] border-[#2D1C15]/16 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span>
              {todayPayments.pendingCount > 0
                ? `Pagamentos (${todayPayments.pendingCount})`
                : 'Pagamentos'}
            </span>
            {paymentsOpen ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenGallery?.()}
            disabled={!onOpenGallery}
            className="min-h-[42px] px-2.5 py-1.5 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-bold leading-tight text-center inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Images className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>Galeria</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickPause?.()}
            disabled={!onOpenQuickPause}
            className={`min-h-[42px] px-2.5 py-1.5 rounded-[4px] border text-xs font-bold leading-tight text-center inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
              pausedItemsCount > 0
                ? 'bg-[#FEF2F2] border-[#DC2626]/50 text-[#991B1B] hover:bg-[#FEE2E2]'
                : 'bg-[#FFFFFF] border-[#2D1C15]/18 text-[#2D1C15] hover:bg-[#FEF2F2] hover:border-[#DC2626]/40 hover:text-[#991B1B]'
            }`}
          >
            <PauseCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="font-price tabular-nums">
              {pausedItemsCount > 0
                ? `Pausar (${pausedItemsCount})`
                : 'Pausar Item'}
            </span>
          </button>
        </div>
      </div>

      {/* HIERARCHICAL DRAWER 1: PRATO & VITRINE (2 Clean Symmetrical Subcategories) */}
      {pratoVitrineOpen && (
        <div className="pt-3 mt-1 border-t border-[#2D1C15]/12 space-y-3">
          {/* Subcategory A: Foto & Prato do Dia (4 symmetrical uniform buttons) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                1 · Foto & Prato do Dia
              </span>
              <span className="text-[10.5px] text-[#6B4D3E]">
                Orientação avançada · Custo R$ 0
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setCameraInitialFile(null);
                  setCameraModalOpen(true);
                }}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/15 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>{uploading ? 'Enviando...' : 'Câmera Guiada'}</span>
              </button>

              <label
                className={`min-h-[44px] px-2.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/15 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                  uploading ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>Enviar Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    if (picked) {
                      setCameraInitialFile(picked);
                      setCameraModalOpen(true);
                    }
                    e.currentTarget.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setActiveDrawer(null);
                  onOpenPratoDoDiaPlanner();
                }}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                <span>Programar Semana</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>Ver Foto Maior</span>
              </button>
            </div>
          </div>

          {/* Subcategory B: Vitrine & Editar Pratos (4 symmetrical uniform buttons) */}
          {(onOpenEditDishes || onEnterStorefrontEdit || onOpenPhotoStudio || onOpenNewDish) && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                  2 · Vitrine & Editar Pratos
                </span>
                <span className="text-[10.5px] text-[#6B4D3E]">
                  Cardápio, preços, fotos e vitrine ao vivo
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {onOpenEditDishes && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDrawer(null);
                      onOpenEditDishes();
                    }}
                    className="min-h-[44px] px-2.5 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                    <span>Editar Pratos</span>
                  </button>
                )}

                {onEnterStorefrontEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDrawer(null);
                      onEnterStorefrontEdit();
                    }}
                    className="min-h-[44px] px-2.5 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span>Editar Vitrine</span>
                  </button>
                )}

                {onOpenPhotoStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDrawer(null);
                      onOpenPhotoStudio();
                    }}
                    className="min-h-[44px] px-2.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Crop className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Enquadrar Fotos</span>
                  </button>
                )}

                {onOpenNewDish && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDrawer(null);
                      onOpenNewDish();
                    }}
                    className="min-h-[44px] px-2.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Novo Prato</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* HIERARCHICAL DRAWER 2: REAL-TIME PAYMENTS & LIVE BALANCE */}
      {paymentsOpen && (
        <AdminPaymentsQuickPanel
          orders={orders}
          onOpenFullOrders={
            onOpenOrdersTab
              ? () => {
                  setActiveDrawer(null);
                  onOpenOrdersTab();
                }
              : undefined
          }
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-lg px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <GuidedDishCameraModal
        isOpen={cameraModalOpen}
        title={
          displayDish?.name
            ? `Foto de ${displayDish.name}`
            : 'Câmera Guiada · Prato do Dia'
        }
        initialFile={cameraInitialFile}
        onClose={() => {
          setCameraModalOpen(false);
          setCameraInitialFile(null);
        }}
        onConfirm={(dataUrl, meta) => handlePublishEnhancedPhoto(dataUrl, meta)}
      />

      <PratoDiaPreviewModal
        target={
          previewOpen
            ? {
                title: displayDish?.name || 'PRATO DO DIA',
                description: displayDish?.description || '',
                price: displayDish?.price || 25,
                image: currentImage,
                promoBadge:
                  activeScheduleToday?.promoBadge || displayDish?.promoBadge,
                contextLabel: `No ar hoje · ${todayWeekdayLabel}`,
                onChangePhoto: () => {
                  setCameraInitialFile(null);
                  setCameraModalOpen(true);
                },
              }
            : null
        }
        onClose={() => setPreviewOpen(false)}
      />
    </section>
  );
};

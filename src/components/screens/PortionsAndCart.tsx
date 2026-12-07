import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  Check,
  ChevronRight,
  Coffee,
  Copy,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  AssembledDish,
  PortionCategory,
  PortionItem,
  SelectedPortion,
  SiteCmsSections,
} from '../../types/order';
import { formatBRL } from '../../data/catalog';
import { isBeverageCutout, resolveBeverageImage } from '../../data/beverageImages';
import { DEFAULT_CMS_SECTIONS } from '../../data/siteCms';
import {
  formatLowStockWarningLabel,
  getActiveStorefrontShift,
  isItemLowStockForShift,
  isItemOutOfStockForShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import { ChalkboardBox, StepHeaderBar } from '../WoodUI';
import { SmartMenuImage } from '../SmartMenuImage';
import { StorefrontItemEditTrigger } from '../../context/StorefrontEditContext';
import { NarrationControl } from '../NarrationControl';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

const PORCOES_CATEGORY_ORDER: { id: PortionCategory; label: string }[] = [
  { id: 'proteinas', label: 'Proteínas' },
  { id: 'fritas', label: 'Fritas & Veg' },
  { id: 'adicionais', label: 'Adicionais' },
];

interface PorcoesScreenProps {
  portionItems: PortionItem[];
  mode?: 'porcoes' | 'bebidas';
  initialCategory?: PortionCategory;
  selectedPortions: SelectedPortion[];
  portionsNotes: string;
  subtotal: number;
  hasCartItems?: boolean;
  cmsSections?: SiteCmsSections;
  favoriteItemIds?: string[];
  onToggleFavoriteItem?: (itemId: string, itemName?: string) => void;
  isNextStepBlinking?: boolean;
  onUpdatePortionQty: (item: PortionItem, delta: number) => void;
  onChangePortionsNotes: (notes: string) => void;
  onConfirmPortions: () => void;
  onGoToBeverages?: () => void;
  onGoToPortions?: () => void;
  onBack: () => void;
}

export const PorcoesScreen: React.FC<PorcoesScreenProps> = ({
  portionItems,
  mode,
  initialCategory = 'proteinas',
  selectedPortions,
  portionsNotes,
  subtotal,
  hasCartItems = false,
  cmsSections,
  favoriteItemIds = [],
  onToggleFavoriteItem,
  isNextStepBlinking = false,
  onUpdatePortionQty,
  onChangePortionsNotes,
  onConfirmPortions,
  onGoToBeverages,
  onGoToPortions,
  onBack,
}) => {
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;
  const isBeveragesMode = mode ? mode === 'bebidas' : initialCategory === 'bebidas';

  const initialIdx = Math.max(
    0,
    PORCOES_CATEGORY_ORDER.findIndex((c) => c.id === initialCategory)
  );
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(initialIdx);
  const [previewPortion, setPreviewPortion] = useState<PortionItem | null>(null);
  const previewDialogRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (isBeveragesMode) return;
    const idx = PORCOES_CATEGORY_ORDER.findIndex((c) => c.id === initialCategory);
    if (idx >= 0) setActiveCategoryIdx(idx);
  }, [initialCategory, isBeveragesMode]);

  useEffect(() => {
    if (!previewPortion) return;
    const unlockScroll = lockBodyScroll();
    const focusTimer = window.setTimeout(() => {
      previewDialogRef.current?.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewPortion(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewPortion]);

  const handleOpenPortionFocus = (
    item: PortionItem,
    triggerEl?: HTMLElement | null
  ) => {
    if (triggerEl && typeof triggerEl.scrollIntoView === 'function') {
      triggerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setPreviewPortion(item);
  };

  const activeCategory = PORCOES_CATEGORY_ORDER[activeCategoryIdx] ?? PORCOES_CATEGORY_ORDER[0];
  const itemsInCategory = portionItems.filter(
    (p) => p.active !== false && p.category === (isBeveragesMode ? 'bebidas' : activeCategory.id)
  );
  const totalPortionQty = selectedPortions.reduce(
    (sum, p) => sum + p.quantity,
    0
  );
  const canProceed = totalPortionQty > 0 || hasCartItems;

  const BEVERAGE_GROUPS: { id: string; title: string }[] = [
    { id: 'latas-350ml', title: 'Latas de 350 ml' },
    { id: 'garrafas-2l', title: 'Garrafas de 2 litros' },
    { id: 'sucos-500ml', title: 'Sucos de 500 ml' },
    { id: 'outras-bebidas', title: 'Outras bebidas' },
  ];

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isBeveragesMode) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (isBeveragesMode || !touchStartRef.current) return;
    const t = e.changedTouches[0];
    const diffX = touchStartRef.current.x - t.clientX;
    const diffY = touchStartRef.current.y - t.clientY;
    touchStartRef.current = null;

    if (Math.abs(diffX) > 48 && Math.abs(diffX) > Math.abs(diffY) * 1.25) {
      if (diffX > 0 && activeCategoryIdx < PORCOES_CATEGORY_ORDER.length - 1) {
        setActiveCategoryIdx((prev) => prev + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (diffX < 0 && activeCategoryIdx > 0) {
        setActiveCategoryIdx((prev) => prev - 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const renderPortionRow = (item: PortionItem) => {
    const found = selectedPortions.find((p) => p.item.id === item.id);
    const qty = found?.quantity ?? 0;
    const activeShift = getActiveStorefrontShift();
    const effectiveStock = resolveEffectiveItemStock(item, activeShift);
    const isOutOfStock = isItemOutOfStockForShift(item, activeShift);
    const isLowStock = isItemLowStockForShift(item, activeShift);
    const isMaxStock =
      typeof effectiveStock === 'number' && qty >= effectiveStock;

    const isBookmarked = favoriteItemIds.includes(item.id);

    return (
      <ChalkboardBox
        key={item.id}
        data-narrate={`${item.name}. ${isOutOfStock ? 'Indisponível no momento' : formatBRL(item.price)}`}
        className={`relative p-3 flex items-center gap-2.5 transition-all ${
          isOutOfStock
            ? 'opacity-60'
            : qty > 0
              ? 'ring-2 ring-[#F0B41E] bg-[#FDF7ED]'
              : ''
        }`}
      >
        <StorefrontItemEditTrigger
          itemId={item.id}
          itemName={item.name}
          className="absolute top-1.5 left-1.5 z-10"
        />
        <button
          type="button"
          onClick={(e) => handleOpenPortionFocus(item, e.currentTarget)}
          aria-label={`Ver foto em destaque de ${item.name}`}
          className="flex-1 min-w-0 flex items-center gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]/45 rounded-none cursor-pointer"
        >
          {(() => {
            const isDrinkCutout =
              item.category === 'bebidas' &&
              isBeverageCutout(item.id, item.subCategory, item.name);
            const imgSrc =
              item.category === 'bebidas'
                ? resolveBeverageImage(item.id, item.subCategory, item.image, item.name)
                : item.image;
            return (
              <SmartMenuImage
                src={imgSrc}
                alt={item.name}
                fit={isDrinkCutout ? 'contain' : 'cover'}
                fallbackKind={item.category === 'bebidas' ? 'beverage' : 'food'}
                containerClassName={`w-16 h-16 sm:w-18 sm:h-18 rounded-none shrink-0 ${
                  isDrinkCutout
                    ? 'bg-[#FFFFFF] border border-[#2D1C15]/8 p-1'
                    : 'bg-[#F8F1E7]'
                }`}
                className="group-hover:scale-[1.04] transition-transform duration-300"
              />
            );
          })()}

          <div className="flex-1 min-w-0">
            {item.promoBadge?.trim() && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[9.5px] font-brand-sans font-extrabold uppercase tracking-[0.11em] leading-tight mb-1">
                {item.promoBadge.trim()}
              </span>
            )}
            <h2 className="font-brand-impact text-base sm:text-lg tracking-wide text-[#2D1C15] leading-tight uppercase">
              {item.name}
            </h2>
            <div className="mt-1.5 pt-1.5 border-t border-[#2D1C15]/8 flex items-center justify-between gap-2 flex-wrap">
              <span className="font-price font-bold text-sm text-[#2D1C15]">
                {formatBRL(item.price)}
              </span>
              {isOutOfStock ? (
                <span className="text-[10px] font-brand-sans font-extrabold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-[4px]">
                  Esgotado hoje
                </span>
              ) : isBookmarked ? (
                <span className="text-[10.5px] font-brand-sans font-semibold text-[#3E482A]">
                  Salvo nos favoritos
                </span>
              ) : isLowStock && typeof effectiveStock === 'number' ? (
                <span className="text-[10px] font-brand-sans font-bold uppercase tracking-wider text-[#7A4F10] bg-[#FBF0CE] border border-[#C4922E]/30 px-2 py-0.5 rounded-[4px]">
                  {formatLowStockWarningLabel(effectiveStock)}
                </span>
              ) : null}
            </div>
          </div>
        </button>

        {/* Discreet Bookmark + Symmetrical Quantity Steppers */}
        <div className="flex items-center gap-1 shrink-0">
          {onToggleFavoriteItem && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavoriteItem(item.id, item.name);
              }}
              aria-pressed={isBookmarked}
              aria-label={
                isBookmarked
                  ? `Remover ${item.name} dos favoritos`
                  : `Salvar ${item.name} nos favoritos`
              }
              title={isBookmarked ? 'Salvo nos favoritos' : 'Salvar nos favoritos'}
              className={`w-8 h-9 flex items-center justify-center transition-colors active:scale-90 ${
                isBookmarked
                  ? 'text-[#3E482A]'
                  : 'text-[#6B4D3E]/55 hover:text-[#3E482A]'
              }`}
            >
              <Bookmark
                className={`w-[17px] h-[17px] transition-all ${
                  isBookmarked ? 'fill-[#3E482A] text-[#3E482A]' : ''
                }`}
              />
            </button>
          )}
          <button
            type="button"
            data-narrate={`Menos 1 ${item.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onUpdatePortionQty(item, -1);
            }}
            disabled={qty === 0}
            aria-label={`Remover uma unidade de ${item.name}`}
            className="w-9 h-9 rounded-[9px] bg-[#F8F1E7] border border-[#2D1C15]/12 text-[#2D1C15] flex items-center justify-center disabled:opacity-30 hover:bg-[#EFE5D8] active:scale-95 transition-all"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="w-6 text-center font-price font-bold text-sm text-[#2D1C15] tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            data-narrate={`Mais 1 ${item.name}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!isOutOfStock && !isMaxStock) {
                onUpdatePortionQty(item, 1);
              }
            }}
            disabled={isOutOfStock || isMaxStock}
            aria-label={`Adicionar uma unidade de ${item.name}`}
            className="w-9 h-9 rounded-[9px] bg-[#3E482A] text-[#FAF6EA] font-bold flex items-center justify-center shadow-2xs disabled:opacity-35 hover:bg-[#4B5734] active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </ChalkboardBox>
    );
  };

  return (
    <div
      className="flex-1 flex flex-col pb-2 gap-3.5 touch-pan-y"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <StepHeaderBar
        backLabel="Cardápio"
        onBack={onBack}
        stepPill={`${totalPortionQty} ${totalPortionQty === 1 ? 'ITEM' : 'ITENS'}`}
        subtotal={subtotal}
        title={
          isBeveragesMode
            ? cms.bebidasTitle || 'BEBIDAS'
            : !cms.porcoesTitle || cms.porcoesTitle === 'PORÇÕES & ADICIONAIS'
              ? 'PORÇÕES | ADICIONAIS'
              : cms.porcoesTitle
        }
        subtitle={
          isBeveragesMode
            ? 'Todas servidas bem geladas'
            : cms.porcoesSubtitle?.toLowerCase().includes('deslize')
              ? 'Escolha a categoria abaixo'
              : cms.porcoesSubtitle
        }
      />

      {/* Sleek 3-Column Segmented Category Bar (ONLY on Porções — Bebidas stays completely separated) */}
      {!isBeveragesMode && (
        <div
          role="tablist"
          aria-label="Categorias de porções"
          className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10 md:max-w-lg md:mx-auto w-full"
        >
          {PORCOES_CATEGORY_ORDER.map((cat, idx) => {
            const active = idx === activeCategoryIdx;
            const catCount = selectedPortions
              .filter((p) => p.item.category === cat.id)
              .reduce((s, p) => s + p.quantity, 0);

            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-narrate={cat.label}
                onClick={() => setActiveCategoryIdx(idx)}
                className={`min-h-[38px] px-2 py-1.5 rounded-[9px] font-brand-sans font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] ${
                  active
                    ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                    : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
                }`}
              >
                <span className="truncate">{cat.label}</span>
                {catCount > 0 && (
                  <span className="font-price tabular-nums text-[10px] font-extrabold text-[#3E482A] shrink-0">
                    ({catCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Items List */}
      {itemsInCategory.length === 0 ? (
        <ChalkboardBox className="py-8 px-4 text-center space-y-2">
          <p className="font-brand-sans font-extrabold text-sm text-[#2D1C15] uppercase tracking-wide">
            {isBeveragesMode
              ? 'Bebidas temporariamente indisponíveis'
              : 'Nenhum item disponível nesta categoria'}
          </p>
          <p className="font-brand-sans text-xs text-[#6B4D3E] max-w-xs mx-auto">
            {isBeveragesMode
              ? 'Nossas bebidas estão em atualização no momento.'
              : 'Escolha outra aba acima ou volte ao cardápio principal.'}
          </p>
        </ChalkboardBox>
      ) : isBeveragesMode ? (
        <div className="space-y-3.5">
          {BEVERAGE_GROUPS.map((group) => {
            const groupItems = itemsInCategory.filter((item) =>
              group.id === 'outras-bebidas'
                ? !item.subCategory ||
                  item.subCategory === 'outras-bebidas' ||
                  !['latas-350ml', 'garrafas-2l', 'sucos-500ml'].includes(
                    item.subCategory
                  )
                : item.subCategory === group.id
            );
            if (groupItems.length === 0) return null;
            return (
              <div key={group.id} className="space-y-2">
                <div className="pt-1.5 px-0.5">
                  <h3 className="font-brand-sans font-extrabold text-xs uppercase tracking-wider text-[#2D1C15]">
                    {group.title}
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 lg:gap-3.5">
                  {groupItems.map(renderPortionRow)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 lg:gap-3.5">
          {itemsInCategory.map(renderPortionRow)}
        </div>
      )}

      {/* Optional Notes + Action CTAs (balanced 2-column footer on PC) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:items-end pt-1">
        <ChalkboardBox className="p-3.5 lg:col-span-7">
          <div>
            <label
              htmlFor="portions-notes"
              className="block font-brand-sans font-bold text-xs text-[#2D1C15] uppercase tracking-wider mb-1.5"
            >
              {isBeveragesMode ? 'Observações das bebidas (opcional)' : cms.porcoesNotesLabel}
            </label>
            <textarea
              id="portions-notes"
              rows={2}
              value={portionsNotes}
              onChange={(e) => onChangePortionsNotes(e.target.value)}
              placeholder={
                isBeveragesMode
                  ? 'Ex: Copo descartável extra, sem gelo, preferência de sabor...'
                  : 'Ex: Sem cebola, bem passado, molho à parte...'
              }
              className="w-full rounded-[12px] bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#3E482A] focus:outline-none px-3.5 py-2.5 font-brand-sans text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60 resize-none"
            />
          </div>
        </ChalkboardBox>

        {/* Action CTAs: Clean cross-link between Porções and Bebidas + Review Order */}
        <div className="space-y-2 lg:col-span-5">
          {!isBeveragesMode && onGoToBeverages && (
            <button
              type="button"
              data-narrate="Ir para bebidas"
              onClick={onGoToBeverages}
              className="w-full min-h-[42px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#2D1C15] font-brand-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#FAF6EA] active:scale-[0.985] transition-colors"
            >
              <Coffee className="w-4 h-4 text-[#3E482A]" />
              <span>Ir para bebidas</span>
              <ChevronRight className="w-4 h-4 text-[#3E482A] stroke-[2.2]" />
            </button>
          )}

          {isBeveragesMode && onGoToPortions && (
            <button
              type="button"
              data-narrate="Ir para porções e adicionais"
              onClick={onGoToPortions}
              className="w-full min-h-[42px] rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#2D1C15] font-brand-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#FAF6EA] active:scale-[0.985] transition-colors"
            >
              <UtensilsCrossed className="w-4 h-4 text-[#3E482A]" />
              <span>Ir para porções</span>
              <ChevronRight className="w-4 h-4 text-[#3E482A] stroke-[2.2]" />
            </button>
          )}

          <button
            type="button"
            data-next-step="true"
            data-narrate="Revisar pedido"
            onClick={onConfirmPortions}
            disabled={!canProceed}
            className={`btn-quiet-primary w-full h-[46px] px-5 flex items-center justify-center gap-2 font-brand-sans ${
              canProceed && isNextStepBlinking
                ? 'animate-next-step-blink'
                : ''
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>
              {totalPortionQty > 0
                ? `REVISAR PEDIDO (${totalPortionQty} ${totalPortionQty === 1 ? 'EXTRA' : 'EXTRAS'})`
                : hasCartItems
                  ? 'IR PARA REVISÃO DO PEDIDO'
                  : 'SELECIONE AO MENOS 1 ITEM'}
            </span>
          </button>
        </div>
      </div>

      {/* Viewport-Centered Portion / Beverage Photo Spotlight Modal */}
      {previewPortion &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const liveItem =
              portionItems.find((p) => p.id === previewPortion.id) || previewPortion;
            const liveQty =
              selectedPortions.find((p) => p.item.id === liveItem.id)?.quantity ?? 0;
            const activeShift = getActiveStorefrontShift();
            const liveEffectiveStock = resolveEffectiveItemStock(liveItem, activeShift);
            const isPreviewOut = isItemOutOfStockForShift(liveItem, activeShift);
            const isPreviewLow = isItemLowStockForShift(liveItem, activeShift);
            const isPreviewMax =
              typeof liveEffectiveStock === 'number' && liveQty >= liveEffectiveStock;
            const isPreviewDrinkCutout =
              liveItem.category === 'bebidas' &&
              isBeverageCutout(liveItem.id, liveItem.subCategory, liveItem.name);
            const previewSrc =
              liveItem.category === 'bebidas'
                ? resolveBeverageImage(
                    liveItem.id,
                    liveItem.subCategory,
                    liveItem.image,
                    liveItem.name
                  )
                : liveItem.image;

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Foto em destaque de ${liveItem.name}`}
                onClick={() => setPreviewPortion(null)}
                className="fixed inset-0 z-[70] bg-[#2D1C15]/80 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <div
                  ref={previewDialogRef}
                  tabIndex={-1}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[16px] shadow-[0_24px_60px_rgba(45,28,21,0.38)] focus:outline-none animate-fade-slide-up"
                >
                  <div
                    className={`relative flex items-center justify-center ${
                      isPreviewDrinkCutout ? 'bg-[#FFFFFF] p-4' : 'bg-[#FAF6EA]'
                    }`}
                  >
                    <img
                      src={previewSrc}
                      alt={liveItem.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full aspect-[4/3] max-h-[42dvh] object-center rounded-none ${
                        isPreviewDrinkCutout ? 'object-contain' : 'object-cover'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setPreviewPortion(null)}
                      aria-label="Fechar foto em destaque"
                      data-keep-round="true"
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#2D1C15]/85 hover:bg-[#2D1C15] text-[#FDF7ED] flex items-center justify-center transition-colors shadow-sm"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-brand-impact text-lg tracking-wide text-[#2D1C15] uppercase leading-tight">
                          {liveItem.name}
                        </h3>
                        <p className="mt-1 font-price font-bold text-base text-[#3E482A]">
                          {formatBRL(liveItem.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <NarrationControl
                          channel="vitrine_produtos"
                          narrationId={`portion-preview:${liveItem.id}`}
                          title={liveItem.name}
                          label="Ouvir"
                          text={`${liveItem.name}. ${liveItem.description || ''}. Preço: ${formatBRL(
                            liveItem.price
                          )}.`}
                        />
                        {onToggleFavoriteItem && (() => {
                          const isPreviewSaved = favoriteItemIds.includes(liveItem.id);
                          return (
                            <button
                              type="button"
                              onClick={() => onToggleFavoriteItem(liveItem.id, liveItem.name)}
                              aria-pressed={isPreviewSaved}
                              aria-label={
                                isPreviewSaved
                                  ? `Remover ${liveItem.name} dos favoritos`
                                  : `Salvar ${liveItem.name} nos favoritos`
                              }
                              className="min-h-[38px] px-2 inline-flex items-center gap-1 text-[11px] font-brand-sans font-semibold text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                            >
                              <Bookmark
                                className={`w-4 h-4 ${
                                  isPreviewSaved
                                    ? 'fill-[#3E482A] text-[#3E482A]'
                                    : 'text-[#6B4D3E]'
                                }`}
                              />
                              <span>{isPreviewSaved ? 'Salvo' : 'Salvar'}</span>
                            </button>
                          );
                        })()}
                        {isPreviewOut ? (
                          <span className="text-[10px] font-brand-sans font-extrabold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded-[4px]">
                            Esgotado hoje
                          </span>
                        ) : isPreviewLow && typeof liveEffectiveStock === 'number' ? (
                          <span className="text-[10px] font-brand-sans font-bold uppercase tracking-wider text-[#7A4F10] bg-[#FBF0CE] border border-[#C4922E]/30 px-2 py-1 rounded-[4px]">
                            {formatLowStockWarningLabel(liveEffectiveStock)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#2D1C15]/10">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdatePortionQty(liveItem, -1)}
                          disabled={liveQty === 0}
                          aria-label={`Remover uma unidade de ${liveItem.name}`}
                          className="w-11 h-11 rounded-2xl bg-[#F8F1E7] border border-[#2D1C15]/10 text-[#2D1C15] flex items-center justify-center disabled:opacity-30 hover:bg-[#F5EDE3] active:scale-90 transition-all"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-7 text-center font-brand-sans font-black text-base text-[#2D1C15] tabular-nums">
                          {liveQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isPreviewOut && !isPreviewMax) {
                              onUpdatePortionQty(liveItem, 1);
                            }
                          }}
                          disabled={isPreviewOut || isPreviewMax}
                          aria-label={`Adicionar uma unidade de ${liveItem.name}`}
                          className="w-11 h-11 rounded-2xl bg-[#465032] text-[#FDF7ED] font-black flex items-center justify-center shadow-xs disabled:opacity-35 hover:brightness-110 active:scale-90 transition-all"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isPreviewOut && liveQty === 0) {
                            onUpdatePortionQty(liveItem, 1);
                          }
                          setPreviewPortion(null);
                        }}
                        className="btn-quiet-primary flex-1 h-[44px] px-4 font-brand-sans text-xs"
                      >
                        {isPreviewOut
                          ? 'FECHAR'
                          : liveQty === 0
                            ? 'ADICIONAR +1'
                            : 'CONCLUIR'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div>
  );
};

interface PosSelecaoScreenProps {
  dishes: AssembledDish[];
  portions: SelectedPortion[];
  portionsNotes: string;
  subtotal: number;
  availableBeverages?: PortionItem[];
  cmsSections?: SiteCmsSections;
  isNextStepBlinking?: boolean;
  onEditDish: (uid: string) => void;
  onDuplicateDish?: (uid: string) => void;
  onRemoveDish: (uid: string) => void;
  onUpdatePortionQty: (item: PortionItem, delta: number) => void;
  onRemovePortion: (itemId: string) => void;
  onChangePortionsNotes: (notes: string) => void;
  onAddMoreDish: () => void;
  onAddMorePortion: () => void;
  onAddMoreBeverage: () => void;
  onFinalizeOrder: () => void;
  onClearOrder?: () => void;
  onBackToMenu: () => void;
}

export const PosSelecaoScreen: React.FC<PosSelecaoScreenProps> = ({
  dishes,
  portions,
  portionsNotes,
  subtotal,
  availableBeverages = [],
  cmsSections,
  isNextStepBlinking = false,
  onEditDish,
  onDuplicateDish,
  onRemoveDish,
  onUpdatePortionQty,
  onRemovePortion,
  onChangePortionsNotes,
  onAddMoreDish,
  onAddMorePortion,
  onAddMoreBeverage,
  onFinalizeOrder,
  onClearOrder,
  onBackToMenu,
}) => {
  const [confirmClearOrder, setConfirmClearOrder] = useState(false);
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;
  const hasItems = dishes.length > 0 || portions.length > 0;
  const dishCounts = dishes.reduce<Record<string, number>>((acc, d) => {
    acc[d.dish.id] = (acc[d.dish.id] || 0) + 1;
    return acc;
  }, {});

  const activeShift = getActiveStorefrontShift();
  const hasBeverageInCart = portions.some((p) => p.item.category === 'bebidas');
  const activeStockBeverages = availableBeverages.filter(
    (b) => b.category === 'bebidas' && !isItemOutOfStockForShift(b, activeShift)
  );

  const pairingSuggestion = (() => {
    if (dishes.length === 0 || hasBeverageInCart || activeStockBeverages.length === 0) {
      return null;
    }

    const pickByIds = (candidateIds: string[]): PortionItem | undefined => {
      for (const id of candidateIds) {
        const hit = activeStockBeverages.find((b) => b.id === id);
        if (hit) return hit;
      }
      return undefined;
    };

    if (dishes.length >= 2) {
      const bottle2l =
        pickByIds(['bebida-guarana-2l', 'bebida-coca-cola-2l']) ||
        activeStockBeverages.find((b) => b.subCategory === 'garrafas-2l') ||
        activeStockBeverages[0];
      return {
        item: bottle2l,
        reason: `Para compartilhar nas ${dishes.length} refeições — bem gelada para o almoço`,
      };
    }

    const dishText = dishes
      .map((d) => `${d.dish.name} ${d.dish.description} ${d.rice.name} ${d.garnish.name}`)
      .join(' ')
      .toLowerCase();

    const isLightPlate =
      dishText.includes('peixe') ||
      dishText.includes('tilapia') ||
      dishText.includes('tilápia') ||
      dishText.includes('file de frango') ||
      dishText.includes('filé de frango') ||
      dishText.includes('grelhado') ||
      dishText.includes('salada');

    if (isLightPlate) {
      const juice =
        pickByIds(['bebida-suco-laranja-500ml', 'bebida-suco-maracuja-500ml']) ||
        activeStockBeverages.find((b) => b.subCategory === 'sucos-500ml') ||
        activeStockBeverages[0];
      return {
        item: juice,
        reason: 'Combina com sua escolha leve — suco de 500 ml bem gelado',
      };
    }

    const classicDrink =
      pickByIds([
        'bebida-coca-cola-350ml',
        'bebida-guarana-350ml',
        'bebida-suco-laranja-500ml',
      ]) || activeStockBeverages[0];
    return {
      item: classicDrink,
      reason: 'Para acompanhar sua marmita — bebida bem gelada na medida certa',
    };
  })();

  return (
    <div className="flex-1 flex flex-col pb-2 gap-3.5">
      <StepHeaderBar
        backLabel="Cardápio"
        onBack={onBackToMenu}
        stepPill="REVISÃO DO PEDIDO"
        subtotal={subtotal}
        title={cms.reviewTitle}
        subtitle={cms.reviewSubtitle}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-6 lg:items-start">
        <div className="lg:col-span-7 space-y-3">
          {!hasItems ? (
            <ChalkboardBox className="py-8 text-center space-y-3">
              <ShoppingBag className="w-12 h-12 text-[#F0B41E] mx-auto" />
              <h2 className="font-brand-impact text-xl text-[#2D1C15] tracking-wide">
                NENHUM ITEM SELECIONADO
              </h2>
              <p className="font-brand-sans text-xs sm:text-sm text-[#6B4D3E]">
                Escolha um prato, porção ou bebida abaixo para montar seu pedido.
              </p>
            </ChalkboardBox>
          ) : (
            <div className="space-y-3">
          {/* Assembled Dishes with Edit + Remove */}
          {dishes.map((entry, idx) => (
            <ChalkboardBox key={entry.uid} className="p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-brand-sans font-extrabold text-[#465032] uppercase tracking-wider">
                    Refeição #{idx + 1}
                  </span>
                  <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide leading-tight mt-0.5">
                    {entry.dish.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                  <span className="font-price font-bold text-sm text-[#2D1C15] mr-1">
                    {formatBRL(entry.dish.price)}
                  </span>
                  {onDuplicateDish && (() => {
                    const maxStock = resolveEffectiveItemStock(entry.dish, activeShift);
                    const atLimit =
                      entry.dish.active === false ||
                      (typeof maxStock === 'number' &&
                        (dishCounts[entry.dish.id] || 0) >= maxStock);
                    return (
                      <button
                        type="button"
                        disabled={atLimit}
                        data-narrate={`Duplicar ${entry.dish.name}`}
                        onClick={() => onDuplicateDish(entry.uid)}
                        aria-label={`Duplicar ${entry.dish.name}`}
                        title={atLimit ? 'Limite de estoque atingido' : 'Repetir este prato'}
                        className="min-h-[36px] px-2.5 rounded-[8px] bg-[#EEF3EB] hover:bg-[#E2ECDC] disabled:opacity-45 text-[#3E482A] font-brand-sans font-bold text-xs flex items-center gap-1 active:scale-95 transition-all"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>+1 Igual</span>
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    data-narrate={`Editar ${entry.dish.name}`}
                    onClick={() => onEditDish(entry.uid)}
                    aria-label={`Editar ${entry.dish.name}`}
                    className="min-h-[36px] px-2.5 rounded-[8px] bg-[#F8F1E7] hover:bg-[#F5EDE3] text-[#2D1C15] font-brand-sans font-bold text-xs flex items-center gap-1 active:scale-95 transition-all"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#465032]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    data-narrate={`Remover ${entry.dish.name}`}
                    onClick={() => onRemoveDish(entry.uid)}
                    aria-label={`Excluir ${entry.dish.name}`}
                    title={`Excluir ${entry.dish.name}`}
                    className="w-9 h-9 rounded-[8px] bg-red-50 border border-red-200 text-red-700 flex items-center justify-center hover:bg-red-100 active:scale-90 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="font-brand-sans text-xs sm:text-[13px] text-[#4F362B] space-y-1 bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-xl p-3">
                <p>
                  <strong className="text-[#2D1C15]">Arroz:</strong>{' '}
                  {entry.rice.name}
                </p>
                <p>
                  <strong className="text-[#2D1C15]">Guarnição:</strong>{' '}
                  {entry.garnish.name}
                </p>
                <p>
                  <strong className="text-[#2D1C15]">Acompanhamentos:</strong>{' '}
                  {entry.accompaniments.length > 0
                    ? entry.accompaniments.map((a) => a.name).join(', ')
                    : 'Nenhum selecionado'}
                </p>
                {entry.notes.trim() && (
                  <p className="text-[#2D1C15] font-bold bg-[#FBF0CE] border border-[#2D1C15]/15 rounded px-2 py-1 mt-1">
                    OBS: {entry.notes}
                  </p>
                )}
              </div>
            </ChalkboardBox>
          ))}

          {/* Selected Portions & Beverages */}
          {portions.length > 0 && (
            <ChalkboardBox className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#2D1C15]/8 pb-2">
                <span className="font-brand-sans font-extrabold text-xs text-[#465032] uppercase tracking-wider">
                  Porções, Adicionais & Bebidas
                </span>
              </div>

              {portions.map((entry) => (
                <div
                  key={entry.item.id}
                  className="flex items-center justify-between gap-2 py-2 border-b border-[#2D1C15]/6 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-brand-sans font-bold text-xs sm:text-sm text-[#2D1C15] truncate">
                      {entry.item.name}
                    </p>
                    <p className="font-price text-xs text-[#6B4D3E] font-semibold">
                      {formatBRL(entry.item.price * entry.quantity)} (
                      {entry.quantity}x {formatBRL(entry.item.price)})
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdatePortionQty(entry.item, -1)}
                      aria-label={`Diminuir quantidade de ${entry.item.name}`}
                      className="w-9 h-9 rounded-[8px] bg-[#F8F1E7] text-[#2D1C15] flex items-center justify-center active:scale-90"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-brand-sans font-bold text-sm text-[#2D1C15] tabular-nums">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={(() => {
                        const eff = resolveEffectiveItemStock(entry.item, activeShift);
                        return (
                          entry.item.active === false ||
                          (typeof eff === 'number' && entry.quantity >= eff)
                        );
                      })()}
                      onClick={() => onUpdatePortionQty(entry.item, 1)}
                      aria-label={`Aumentar quantidade de ${entry.item.name}`}
                      className="w-9 h-9 rounded-[8px] bg-[#465032] text-[#FDF7ED] flex items-center justify-center active:scale-90 disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePortion(entry.item.id)}
                      aria-label={`Excluir ${entry.item.name}`}
                      title={`Excluir ${entry.item.name}`}
                      className="w-9 h-9 rounded-[8px] bg-red-50 border border-red-200 text-red-700 flex items-center justify-center hover:bg-red-100 active:scale-90 ml-0.5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-1">
                <label
                  htmlFor="review-portions-notes"
                  className="block font-brand-sans font-bold text-[11px] text-[#2D1C15] uppercase tracking-wider mb-1"
                >
                  Observação das porções e bebidas
                </label>
                <input
                  id="review-portions-notes"
                  type="text"
                  value={portionsNotes}
                  onChange={(e) => onChangePortionsNotes(e.target.value)}
                  placeholder="Ex: Sem cebola, copo extra, sem gelo..."
                  className="w-full min-h-[40px] rounded-[10px] bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#3E482A] focus:outline-none px-3.5 py-2 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>
            </ChalkboardBox>
          )}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          {pairingSuggestion && (
            <ChalkboardBox className="p-3 bg-[#FAF7F2] border border-[#3E482A]/20">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {(() => {
                    const drink = pairingSuggestion.item;
                    const isCutout = isBeverageCutout(
                      drink.id,
                      drink.subCategory,
                      drink.name
                    );
                    const imgSrc = resolveBeverageImage(
                      drink.id,
                      drink.subCategory,
                      drink.image,
                      drink.name
                    );
                    return (
                      <div
                        className={`w-12 h-12 rounded-none overflow-hidden shrink-0 flex items-center justify-center ${
                          isCutout
                            ? 'bg-[#FFFFFF] border border-[#2D1C15]/8 p-1'
                            : 'bg-[#F8F1E7]'
                        }`}
                      >
                        <img
                          src={imgSrc}
                          alt={drink.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className={`w-full h-full ${
                            isCutout ? 'object-contain' : 'object-cover'
                          }`}
                        />
                      </div>
                    );
                  })()}
                  <div className="min-w-0">
                    <p className="font-brand-sans text-[10px] font-bold uppercase tracking-wider text-[#3E482A]">
                      Harmoniza com seu pedido
                    </p>
                    <p className="font-brand-sans font-extrabold text-xs text-[#2D1C15] truncate">
                      {pairingSuggestion.item.name}
                    </p>
                    <p className="font-brand-sans text-[11px] text-[#6B4D3E] leading-snug">
                      {pairingSuggestion.reason} ·{' '}
                      <span className="font-price font-bold text-[#2D1C15]">
                        {formatBRL(pairingSuggestion.item.price)}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  data-narrate={`Adicionar ${pairingSuggestion.item.name}`}
                  onClick={() => onUpdatePortionQty(pairingSuggestion.item, 1)}
                  className="shrink-0 min-h-[44px] px-3 bg-[#3E482A] text-[#FAF6EA] font-brand-sans font-semibold text-[11px] uppercase tracking-wider inline-flex items-center gap-1 hover:bg-[#4B5734] active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Incluir</span>
                </button>
              </div>
            </ChalkboardBox>
          )}

          {/* Subtotal Card */}
          <ChalkboardBox className="py-3 px-4 flex items-center justify-between bg-[#FFFFFF]">
            <span className="font-brand-sans font-extrabold text-xs sm:text-sm text-[#2D1C15] uppercase">
              Subtotal dos produtos
            </span>
            <span className="font-price font-bold text-lg text-[#3E482A]">
              {formatBRL(subtotal)}
            </span>
          </ChalkboardBox>

          {/* Action Buttons — Sleek Symmetrical Segmented Add Bar + Primary CTA */}
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10">
              <button
                type="button"
                data-narrate="Adicionar mais um prato"
                onClick={onAddMoreDish}
                className="min-h-[38px] rounded-[9px] bg-[#FFFFFF] hover:bg-[#FAF6EA] px-2 py-1.5 text-[#2D1C15] font-brand-sans font-semibold text-[11px] tracking-wide flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shadow-2xs"
              >
                <UtensilsCrossed className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span className="truncate">+ Prato</span>
              </button>

              <button
                type="button"
                data-narrate="Adicionar porções e adicionais"
                onClick={onAddMorePortion}
                className="min-h-[38px] rounded-[9px] bg-[#FFFFFF] hover:bg-[#FAF6EA] px-2 py-1.5 text-[#2D1C15] font-brand-sans font-semibold text-[11px] tracking-wide flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span className="truncate">+ Porções</span>
              </button>

              <button
                type="button"
                data-narrate="Adicionar bebidas"
                onClick={onAddMoreBeverage}
                className="min-h-[38px] rounded-[9px] bg-[#FFFFFF] hover:bg-[#FAF6EA] px-2 py-1.5 text-[#2D1C15] font-brand-sans font-semibold text-[11px] tracking-wide flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shadow-2xs"
              >
                <Coffee className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span className="truncate">+ Bebidas</span>
              </button>
            </div>

            <div
              data-sticky-bottom-bar="true"
              className="sticky bottom-0 z-20 -mx-1 px-1 py-2 bg-[#FBF7F0]/95 backdrop-blur-xs border-t border-[#2D1C15]/10 lg:static lg:mx-0 lg:p-0 lg:bg-transparent lg:backdrop-blur-none lg:border-0"
            >
              <button
                type="button"
                data-next-step="true"
                data-narrate="Continuar para talheres e dados"
                onClick={onFinalizeOrder}
                disabled={!hasItems}
                className={`btn-quiet-primary w-full h-[46px] px-5 flex items-center justify-center gap-1.5 font-brand-sans ${
                  hasItems && isNextStepBlinking ? 'animate-next-step-blink' : ''
                }`}
              >
                <span>CONTINUAR PARA FINALIZAÇÃO</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5] shrink-0" aria-hidden="true" />
              </button>
            </div>

            {hasItems && onClearOrder && (
              confirmClearOrder ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2">
                  <span className="font-brand-sans text-xs font-bold text-red-800">
                    Excluir todos os itens do pedido?
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmClearOrder(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#2D1C15]/15 text-[#2D1C15] font-brand-sans font-bold text-xs"
                    >
                      Manter
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearOrder(false);
                        onClearOrder();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-brand-sans font-bold text-xs inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearOrder(true)}
                  aria-label="Excluir pedido atual"
                  className="w-full min-h-[40px] rounded-[10px] bg-red-50/80 hover:bg-red-100 border border-red-200 text-red-700 font-brand-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Excluir pedido</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

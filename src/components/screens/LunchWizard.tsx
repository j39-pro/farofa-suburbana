import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Bookmark,
  CalendarClock,
  Check,
  ChefHat,
  X,
} from 'lucide-react';
import {
  AccompanimentOption,
  DishOption,
  GarnishOption,
  PratoDiaSchedule,
  RiceOption,
  SiteCmsSections,
} from '../../types/order';
import {
  ACCOMPANIMENT_OPTIONS,
  GARNISH_OPTIONS,
  RICE_OPTIONS,
  classifyDishProteinGroup,
  formatBRL,
} from '../../data/catalog';
import {
  DEFAULT_CMS_SECTIONS,
  resolveScheduledPratoDoDia,
} from '../../data/siteCms';
import {
  StorefrontCmsOptionEditTrigger,
  StorefrontItemEditTrigger,
  StorefrontTextEditTrigger,
} from '../../context/StorefrontEditContext';
import {
  formatLowStockWarningLabel,
  getActiveStorefrontShift,
  isItemLowStockForShift,
  isItemOutOfStockForShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import { ChalkboardBox, StepHeaderBar } from '../WoodUI';
import { SmartMenuImage } from '../SmartMenuImage';
import { NarrationControl } from '../NarrationControl';
import { frameElementAtTop } from '../../utils/uiAutomation';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface DishCategorySectionProps {
  id?: string;
  title: string;
  dishes: DishOption[];
  titleFieldKey?: keyof SiteCmsSections;
  selectedDish: DishOption | null;
  topDishIds?: string[];
  favoriteItemIds?: string[];
  onToggleFavoriteItem?: (itemId: string, itemName?: string) => void;
  onFocusDish: (dish: DishOption, triggerEl?: HTMLElement | null) => void;
}

const DishCategorySection: React.FC<DishCategorySectionProps> = ({
  id,
  title,
  titleFieldKey,
  dishes,
  selectedDish,
  topDishIds = [],
  favoriteItemIds = [],
  onToggleFavoriteItem,
  onFocusDish,
}) => {
  if (dishes.length === 0) return null;

  return (
    <section id={id} className="space-y-3 scroll-mt-40">
      <div className="flex items-baseline justify-between gap-2 px-0.5 pt-1">
        <h2 className="font-brand-impact text-sm sm:text-[15px] tracking-[0.14em] text-[#2D1C15] uppercase truncate leading-none inline-flex items-center gap-2">
          <span>{title}</span>
          {titleFieldKey && (
            <StorefrontTextEditTrigger
              fieldKey={titleFieldKey}
              label={`Título da seção ${title}`}
              scope="adm"
            />
          )}
        </h2>
        <span className="shrink-0 font-brand-sans text-[11px] font-medium text-[#6B4D3E]">
          {dishes.length} {dishes.length === 1 ? 'opção' : 'opções'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
        {dishes.map((dish) => {
          const isSelected = selectedDish?.id === dish.id;
          const isTopDish = topDishIds.includes(dish.id);
          const isBookmarked = favoriteItemIds.includes(dish.id);
          const activeShift = getActiveStorefrontShift();
          const effectiveStock = resolveEffectiveItemStock(dish, activeShift);
          const isOutOfStock = isItemOutOfStockForShift(dish, activeShift);
          const isLowStock = isItemLowStockForShift(dish, activeShift);

          return (
            <div
              key={dish.id}
              className={`relative rounded-[14px] transition-all border ${
                isOutOfStock ? 'opacity-60' : ''
              } ${
                isSelected && !isOutOfStock
                  ? 'bg-[#FDF7ED] border-[#3E482A] ring-1 ring-[#3E482A]/30 shadow-[0_8px_20px_-6px_rgba(62,72,42,0.16)]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/10 shadow-[0_6px_18px_-6px_rgba(45,28,21,0.08)] hover:bg-[#FDF7ED]/65 hover:border-[#2D1C15]/20'
              }`}
            >
              <button
                type="button"
                disabled={isOutOfStock}
                data-narrate={`${dish.name}. ${isOutOfStock ? 'Indisponível no momento' : formatBRL(dish.price)}`}
                onClick={(e) => {
                  if (!isOutOfStock) onFocusDish(dish, e.currentTarget);
                }}
                className={`w-full text-left group p-3.5 flex items-start gap-3.5 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]/45 rounded-[14px] ${
                  isOutOfStock ? 'cursor-not-allowed' : 'active:scale-[0.99] cursor-pointer'
                }`}
              >
                {/* Pure 90° Architectural Dish Photo — Taller Editorial Presence */}
                <SmartMenuImage
                  src={dish.image}
                  alt={dish.name}
                  containerClassName="w-[120px] h-[120px] sm:w-[132px] sm:h-[132px] rounded-none shrink-0"
                  className="group-hover:scale-[1.03] transition-transform duration-500"
                />

                {/* Balanced Typographic Info Column — Full Uncut Composition */}
                <div className="flex-1 min-w-0 min-h-[120px] sm:min-h-[132px] flex flex-col justify-between py-0.5">
                  <div className={onToggleFavoriteItem ? 'pr-9' : ''}>
                    {(dish.promoBadge?.trim() || isTopDish) && (
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        {dish.promoBadge?.trim() && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-brand-sans font-extrabold uppercase tracking-[0.11em] leading-tight">
                            {dish.promoBadge.trim()}
                          </span>
                        )}
                        {isTopDish &&
                          dish.promoBadge?.trim().toUpperCase() !== 'MAIS PEDIDO' && (
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-brand-sans font-bold uppercase tracking-[0.14em] text-[#9A6E14]">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-[#F0B41E] shrink-0"
                              />
                              <span>Mais Pedido</span>
                            </span>
                          )}
                      </div>
                    )}

                    <h3 className="font-brand-impact text-[17px] sm:text-[18.5px] tracking-wide text-[#2D1C15] leading-tight uppercase">
                      {dish.name}
                    </h3>

                    <p className="mt-1.5 font-brand-sans text-[12.5px] text-[#6B4D3E] leading-[1.45]">
                      {dish.description}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-price font-bold text-[15px] text-[#2D1C15]">
                      {formatBRL(dish.price)}
                    </span>

                    {isOutOfStock ? (
                      <span className="text-[10px] font-brand-sans font-extrabold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-[4px]">
                        Esgotado hoje
                      </span>
                    ) : isSelected ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-brand-sans font-bold uppercase tracking-wider text-[#3E482A]">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Selecionado</span>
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

              <StorefrontItemEditTrigger
                itemId={dish.id}
                itemName={dish.name}
                className="absolute bottom-2.5 right-2.5 z-10"
              />

              {onToggleFavoriteItem && (
                <button
                  type="button"
                  onClick={() => onToggleFavoriteItem(dish.id, dish.name)}
                  aria-pressed={isBookmarked}
                  aria-label={
                    isBookmarked
                      ? `Remover ${dish.name} dos favoritos`
                      : `Salvar ${dish.name} nos favoritos`
                  }
                  title={isBookmarked ? 'Salvo nos favoritos' : 'Salvar nos favoritos'}
                  className={`absolute top-2 right-2 z-10 w-9 h-9 flex items-center justify-center transition-colors active:scale-90 ${
                    isBookmarked
                      ? 'text-[#3E482A]'
                      : 'text-[#6B4D3E]/55 hover:text-[#3E482A]'
                  }`}
                >
                  <Bookmark
                    className={`w-[18px] h-[18px] transition-all ${
                      isBookmarked ? 'fill-[#3E482A] text-[#3E482A]' : ''
                    }`}
                  />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface AlmocoPratosScreenProps {
  dishOptions: DishOption[];
  selectedDish: DishOption | null;
  topDishIds?: string[];
  favoriteItemIds?: string[];
  onToggleFavoriteItem?: (itemId: string, itemName?: string) => void;
  subtotal: number;
  isEditing?: boolean;
  cmsSections?: SiteCmsSections;
  pratoDiaSchedules?: PratoDiaSchedule[];
  isNextStepBlinking?: boolean;
  onSelectDish: (dish: DishOption) => void;
  onBack: () => void;
}

export const AlmocoPratosScreen: React.FC<AlmocoPratosScreenProps> = ({
  dishOptions,
  selectedDish,
  topDishIds = [],
  favoriteItemIds = [],
  onToggleFavoriteItem,
  subtotal,
  isEditing = false,
  cmsSections,
  pratoDiaSchedules = [],
  onSelectDish,
  onBack,
}) => {
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;

  const activeDishes = dishOptions.filter((d) => d.active !== false);

  const pratoDoDiaFallback =
    dishOptions.find((d) => d.id === 'prato-do-dia') ||
    dishOptions.find((d) => classifyDishProteinGroup(d) === 'prato-do-dia');

  const resolvedPratoDoDia = resolveScheduledPratoDoDia(
    pratoDiaSchedules,
    pratoDoDiaFallback
  );

  const carouselDishes = activeDishes.filter(
    (d) => d.id !== 'prato-do-dia' && classifyDishProteinGroup(d) !== 'prato-do-dia'
  );

  const bovinoDishes = carouselDishes.filter(
    (d) => classifyDishProteinGroup(d) === 'bovino'
  );
  const frangoDishes = carouselDishes.filter(
    (d) => classifyDishProteinGroup(d) === 'frango'
  );
  const peixeDishes = carouselDishes.filter(
    (d) => classifyDishProteinGroup(d) === 'peixe'
  );
  const outrosDishes = carouselDishes.filter((d) => {
    const grp = classifyDishProteinGroup(d);
    return grp !== 'bovino' && grp !== 'frango' && grp !== 'peixe';
  });

  const pratoDiaSelected =
    resolvedPratoDoDia && selectedDish?.id === resolvedPratoDoDia.dish.id;

  const availableSections = [
    resolvedPratoDoDia ? 'sec-prato-do-dia' : null,
    bovinoDishes.length > 0 ? 'sec-bovino' : null,
    frangoDishes.length > 0 ? 'sec-frango' : null,
    peixeDishes.length > 0 ? 'sec-peixe' : null,
  ].filter(Boolean) as string[];

  const [activeProteinSection, setActiveProteinSection] = useState<string>(
    availableSections[0] || 'sec-bovino'
  );
  const [previewDish, setPreviewDish] = useState<DishOption | null>(null);
  const previewDialogRef = useRef<HTMLDivElement | null>(null);
  const previewConfirmBtnRef = useRef<HTMLButtonElement | null>(null);

  const handleOpenDishFocus = (dish: DishOption, triggerEl?: HTMLElement | null) => {
    if (triggerEl && typeof triggerEl.scrollIntoView === 'function') {
      triggerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setPreviewDish(dish);
  };

  useEffect(() => {
    if (!previewDish) return;
    const unlockScroll = lockBodyScroll();
    const focusTimer = window.setTimeout(() => {
      previewDialogRef.current?.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewDish(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewDish]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const sectionIds = [
      'sec-prato-do-dia',
      'sec-bovino',
      'sec-frango',
      'sec-peixe',
      'sec-outros',
    ];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top)
          );

        if (visible.length > 0 && visible[0].target.id) {
          setActiveProteinSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-22% 0px -60% 0px',
        threshold: 0.05,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [
    resolvedPratoDoDia?.dish.id,
    bovinoDishes.length,
    frangoDishes.length,
    peixeDishes.length,
    outrosDishes.length,
  ]);

  const scrollToProteinSection = (sectionId: string) => {
    setActiveProteinSection(sectionId);
    frameElementAtTop(document.getElementById(sectionId), { extraMargin: 8 });
  };

  return (
    <div className="flex-1 flex flex-col pb-2 gap-4">
      <StepHeaderBar
        backLabel={isEditing ? 'Revisão' : 'Cardápio'}
        onBack={onBack}
        stepProgress={{ current: 1, total: 4, label: 'Prato' }}
        subtotal={subtotal}
        title={isEditing ? 'EDITAR PRATO' : cms.pratosTitle}
        subtitle={cms.pratosSubtitle}
      />

      {/* TOP SPOTLIGHT: PRATO DO DIA (Pure photo, harmonious editorial geometry) */}
      {resolvedPratoDoDia && (() => {
        const activeShift = getActiveStorefrontShift();
        const pratoDiaStock = resolveEffectiveItemStock(
          resolvedPratoDoDia.dish,
          activeShift
        );
        const pratoDiaOut = isItemOutOfStockForShift(
          resolvedPratoDoDia.dish,
          activeShift
        );
        const pratoDiaLow = isItemLowStockForShift(
          resolvedPratoDoDia.dish,
          activeShift
        );
        const pratoDiaBookmarked = favoriteItemIds.includes(resolvedPratoDoDia.dish.id);
        return (
        <section id="sec-prato-do-dia" className="scroll-mt-40">
          <div
            className={`relative rounded-[14px] transition-all border border-l-[3px] border-l-[#F0B41E] ${
              pratoDiaOut ? 'opacity-60' : ''
            } ${
              pratoDiaSelected && !pratoDiaOut
                ? 'bg-[#FDF7ED] border-[#3E482A] ring-1 ring-[#3E482A]/30 shadow-[0_8px_20px_-6px_rgba(62,72,42,0.16)]'
                : 'bg-[#FDF7ED] border-[#2D1C15]/12 shadow-[0_6px_18px_-6px_rgba(45,28,21,0.09)] hover:border-[#2D1C15]/22'
            }`}
          >
          <button
            type="button"
            disabled={pratoDiaOut}
            data-narrate={`${cms.pratoDoDiaBadge}: ${resolvedPratoDoDia.dish.name}. ${
              pratoDiaOut ? 'Indisponível no momento' : formatBRL(resolvedPratoDoDia.dish.price)
            }`}
            onClick={(e) => {
              if (!pratoDiaOut) handleOpenDishFocus(resolvedPratoDoDia.dish, e.currentTarget);
            }}
            className={`w-full text-left group p-3.5 flex items-start gap-3.5 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]/45 rounded-[14px] ${
              pratoDiaOut ? 'cursor-not-allowed' : 'active:scale-[0.99] cursor-pointer'
            }`}
          >
            {/* Pure 90° Photo — Taller Editorial Spotlight with tap-to-enlarge cue */}
            <div className="relative w-[122px] h-[122px] sm:w-[136px] sm:h-[136px] rounded-none overflow-hidden shrink-0 bg-[#FAF6EA]">
              <img
                src={resolvedPratoDoDia.dish.image}
                alt={resolvedPratoDoDia.dish.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
              />
            </div>

            <div className="flex-1 min-w-0 min-h-[122px] sm:min-h-[136px] flex flex-col justify-between py-0.5">
              <div className={onToggleFavoriteItem ? 'pr-9' : ''}>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-brand-sans font-bold uppercase tracking-[0.14em] text-[#3E482A]">
                    <ChefHat className="w-3 h-3 text-[#C4922E]" />
                    <span>{cms.pratoDoDiaBadge}</span>
                  </span>
                  {resolvedPratoDoDia.dish.promoBadge?.trim() && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-brand-sans font-extrabold uppercase tracking-[0.11em] leading-tight">
                      {resolvedPratoDoDia.dish.promoBadge.trim()}
                    </span>
                  )}
                  {resolvedPratoDoDia.activeSchedule && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-brand-sans font-semibold text-[#6B4D3E]">
                      <CalendarClock className="w-3 h-3 text-[#3E482A]" />
                      <span>
                        {resolvedPratoDoDia.activeSchedule.frequency.toUpperCase()}
                      </span>
                    </span>
                  )}
                </div>

                <h2 className="font-brand-impact text-[17.5px] sm:text-[19px] tracking-wide text-[#2D1C15] leading-tight uppercase">
                  {resolvedPratoDoDia.dish.name}
                </h2>

                <p className="mt-1.5 font-brand-sans text-[12.5px] text-[#6B4D3E] leading-[1.45]">
                  {resolvedPratoDoDia.dish.description}
                </p>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                <span className="font-price font-bold text-[15px] text-[#2D1C15]">
                  {formatBRL(resolvedPratoDoDia.dish.price)}
                </span>

                {pratoDiaOut ? (
                  <span className="text-[10px] font-brand-sans font-extrabold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-[4px]">
                    Esgotado hoje
                  </span>
                ) : pratoDiaSelected ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-brand-sans font-bold uppercase tracking-wider text-[#3E482A]">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Selecionado</span>
                  </span>
                ) : pratoDiaBookmarked ? (
                  <span className="text-[10.5px] font-brand-sans font-semibold text-[#3E482A]">
                    Salvo nos favoritos
                  </span>
                ) : pratoDiaLow && typeof pratoDiaStock === 'number' ? (
                  <span className="text-[10px] font-brand-sans font-bold uppercase tracking-wider text-[#7A4F10] bg-[#FBF0CE] border border-[#C4922E]/30 px-2 py-0.5 rounded-[4px]">
                    {formatLowStockWarningLabel(pratoDiaStock)}
                  </span>
                ) : null}
              </div>
            </div>
          </button>

          <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
            <StorefrontItemEditTrigger
              itemId={resolvedPratoDoDia.dish.id}
              itemName={resolvedPratoDoDia.dish.name}
            />
            <NarrationControl
              channel="vitrine_produtos"
              narrationId={`dish-spotlight:${resolvedPratoDoDia.dish.id}`}
              title={resolvedPratoDoDia.dish.name}
              compact
              text={`Prato do dia: ${resolvedPratoDoDia.dish.name}. ${resolvedPratoDoDia.dish.description}. Preço: ${formatBRL(
                resolvedPratoDoDia.dish.price
              )}.`}
            />
            {onToggleFavoriteItem && (
              <button
                type="button"
                onClick={() =>
                  onToggleFavoriteItem(
                    resolvedPratoDoDia.dish.id,
                    resolvedPratoDoDia.dish.name
                  )
                }
                aria-pressed={pratoDiaBookmarked}
                aria-label={
                  pratoDiaBookmarked
                    ? `Remover ${resolvedPratoDoDia.dish.name} dos favoritos`
                    : `Salvar ${resolvedPratoDoDia.dish.name} nos favoritos`
                }
                title={pratoDiaBookmarked ? 'Salvo nos favoritos' : 'Salvar nos favoritos'}
                className={`w-9 h-9 flex items-center justify-center transition-colors active:scale-90 ${
                  pratoDiaBookmarked
                    ? 'text-[#3E482A]'
                    : 'text-[#6B4D3E]/55 hover:text-[#3E482A]'
                }`}
              >
                <Bookmark
                  className={`w-[18px] h-[18px] transition-all ${
                    pratoDiaBookmarked ? 'fill-[#3E482A] text-[#3E482A]' : ''
                  }`}
                />
              </button>
            )}
          </div>
          </div>
        </section>
        );
      })()}

      {/* Sticky Clean Text-Only Quick Protein Jump Filter with Active Indicator */}
      {(resolvedPratoDoDia ||
        bovinoDishes.length > 0 ||
        frangoDishes.length > 0 ||
        peixeDishes.length > 0) && (
        <nav
          aria-label="Ir direto para categoria de prato"
          className="sticky top-[56px] lg:top-[64px] z-20 -mx-3.5 sm:-mx-5 lg:-mx-8 px-3.5 sm:px-5 lg:px-8 py-2 bg-[#FAF6EA]/95 backdrop-blur-xs flex items-center justify-center gap-1 sm:gap-2 text-xs font-brand-sans flex-wrap"
        >
          {resolvedPratoDoDia && (
            <>
              <button
                type="button"
                onClick={() => scrollToProteinSection('sec-prato-do-dia')}
                aria-current={
                  activeProteinSection === 'sec-prato-do-dia' ? 'true' : undefined
                }
                className={`px-2.5 py-1 rounded-[6px] font-semibold uppercase tracking-widest text-[11px] transition-colors whitespace-nowrap ${
                  activeProteinSection === 'sec-prato-do-dia'
                    ? 'bg-[#3E482A]/12 text-[#3E482A]'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                Prato do Dia
              </button>
              {(bovinoDishes.length > 0 ||
                frangoDishes.length > 0 ||
                peixeDishes.length > 0) && (
                <span className="text-[#2D1C15]/25 select-none" aria-hidden="true">
                  ·
                </span>
              )}
            </>
          )}
          {bovinoDishes.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToProteinSection('sec-bovino')}
              aria-current={activeProteinSection === 'sec-bovino' ? 'true' : undefined}
              className={`px-2.5 py-1 rounded-[6px] font-semibold uppercase tracking-widest text-[11px] transition-colors whitespace-nowrap ${
                activeProteinSection === 'sec-bovino'
                  ? 'bg-[#3E482A]/12 text-[#3E482A]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Bovinos
            </button>
          )}
          {bovinoDishes.length > 0 && frangoDishes.length > 0 && (
            <span className="text-[#2D1C15]/25 select-none" aria-hidden="true">·</span>
          )}
          {frangoDishes.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToProteinSection('sec-frango')}
              aria-current={activeProteinSection === 'sec-frango' ? 'true' : undefined}
              className={`px-2.5 py-1 rounded-[6px] font-semibold uppercase tracking-widest text-[11px] transition-colors whitespace-nowrap ${
                activeProteinSection === 'sec-frango'
                  ? 'bg-[#3E482A]/12 text-[#3E482A]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Frango
            </button>
          )}
          {frangoDishes.length > 0 && peixeDishes.length > 0 && (
            <span className="text-[#2D1C15]/25 select-none" aria-hidden="true">·</span>
          )}
          {peixeDishes.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToProteinSection('sec-peixe')}
              aria-current={activeProteinSection === 'sec-peixe' ? 'true' : undefined}
              className={`px-2.5 py-1 rounded-[6px] font-semibold uppercase tracking-widest text-[11px] transition-colors whitespace-nowrap ${
                activeProteinSection === 'sec-peixe'
                  ? 'bg-[#3E482A]/12 text-[#3E482A]'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              Peixe
            </button>
          )}
        </nav>
      )}

      {/* 1. CARNES BOVINAS */}
      <DishCategorySection
        id="sec-bovino"
        title={cms.bovinoCarouselTitle}
        titleFieldKey="bovinoCarouselTitle"
        dishes={bovinoDishes}
        selectedDish={selectedDish}
        topDishIds={topDishIds}
        favoriteItemIds={favoriteItemIds}
        onToggleFavoriteItem={onToggleFavoriteItem}
        onFocusDish={handleOpenDishFocus}
      />

      {/* 2. CARNES DE FRANGO */}
      <DishCategorySection
        id="sec-frango"
        title={cms.frangoCarouselTitle}
        titleFieldKey="frangoCarouselTitle"
        dishes={frangoDishes}
        selectedDish={selectedDish}
        topDishIds={topDishIds}
        favoriteItemIds={favoriteItemIds}
        onToggleFavoriteItem={onToggleFavoriteItem}
        onFocusDish={handleOpenDishFocus}
      />

      {/* 3. PEIXE */}
      <DishCategorySection
        id="sec-peixe"
        title={cms.peixeCarouselTitle}
        titleFieldKey="peixeCarouselTitle"
        dishes={peixeDishes}
        selectedDish={selectedDish}
        topDishIds={topDishIds}
        favoriteItemIds={favoriteItemIds}
        onToggleFavoriteItem={onToggleFavoriteItem}
        onFocusDish={handleOpenDishFocus}
      />

      {/* Optional extra custom group created by Admin */}
      <DishCategorySection
        id="sec-outros"
        title={cms.outrosCarouselTitle}
        titleFieldKey="outrosCarouselTitle"
        dishes={outrosDishes}
        selectedDish={selectedDish}
        topDishIds={topDishIds}
        favoriteItemIds={favoriteItemIds}
        onToggleFavoriteItem={onToggleFavoriteItem}
        onFocusDish={handleOpenDishFocus}
      />

      {!resolvedPratoDoDia && carouselDishes.length === 0 && (
        <ChalkboardBox className="py-10 px-4 text-center space-y-3">
          <p className="font-brand-sans font-extrabold text-sm text-[#2D1C15] uppercase tracking-wide">
            Pratos temporariamente indisponíveis
          </p>
          <p className="font-brand-sans text-xs text-[#6B4D3E] max-w-xs mx-auto">
            Os pratos de almoço estão em atualização ou pausados pela cozinha no momento.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] px-5 rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-bold text-xs uppercase tracking-wider"
          >
            Voltar ao Cardápio
          </button>
        </ChalkboardBox>
      )}

      {/* Discreet Back to Top Button */}
      {carouselDishes.length > 3 && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-brand-sans font-semibold uppercase tracking-widest text-[#6B4D3E] hover:text-[#2D1C15] border-b border-transparent hover:border-[#2D1C15]/30 transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Voltar ao topo</span>
          </button>
        </div>
      )}

      {/* Viewport-Centered Dish Photo Focus Lightbox Modal (via Portal to bypass scroll/transform offsets) */}
      {previewDish &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Foto em destaque de ${previewDish.name}`}
            onClick={() => setPreviewDish(null)}
            className="fixed inset-0 z-[70] bg-[#2D1C15]/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              ref={previewDialogRef}
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[16px] shadow-[0_24px_60px_rgba(45,28,21,0.38)] focus:outline-none animate-fade-slide-up"
            >
              <div className="relative bg-[#FAF6EA]">
                <img
                  src={previewDish.image}
                  alt={previewDish.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full aspect-[4/3] max-h-[44dvh] object-cover object-center rounded-none"
                />
                <button
                  type="button"
                  onClick={() => setPreviewDish(null)}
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
                    {previewDish.promoBadge?.trim() && (
                      <span className="inline-flex items-center mb-1 px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-brand-sans font-extrabold uppercase tracking-[0.11em] leading-tight">
                        {previewDish.promoBadge.trim()}
                      </span>
                    )}
                    <h3 className="font-brand-impact text-lg tracking-wide text-[#2D1C15] uppercase leading-tight">
                      {previewDish.name}
                    </h3>
                    <p className="mt-1 font-brand-sans text-xs text-[#6B4D3E] leading-relaxed">
                      {previewDish.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <NarrationControl
                      channel="vitrine_produtos"
                      narrationId={`dish-preview:${previewDish.id}`}
                      title={previewDish.name}
                      label="Ouvir"
                      text={`${previewDish.name}. ${previewDish.description}. Preço: ${formatBRL(
                        previewDish.price
                      )}.`}
                    />
                    {onToggleFavoriteItem && (() => {
                      const isPreviewSaved = favoriteItemIds.includes(previewDish.id);
                      return (
                        <button
                          type="button"
                          onClick={() => onToggleFavoriteItem(previewDish.id, previewDish.name)}
                          aria-pressed={isPreviewSaved}
                          aria-label={
                            isPreviewSaved
                              ? `Remover ${previewDish.name} dos favoritos`
                              : `Salvar ${previewDish.name} nos favoritos`
                          }
                          className="shrink-0 min-h-[38px] px-2 inline-flex items-center gap-1 text-[11px] font-brand-sans font-semibold text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              isPreviewSaved ? 'fill-[#3E482A] text-[#3E482A]' : 'text-[#6B4D3E]'
                            }`}
                          />
                          <span>{isPreviewSaved ? 'Salvo' : 'Salvar'}</span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#2D1C15]/10">
                  <div>
                    <span className="font-price font-bold text-base text-[#2D1C15] block">
                      {formatBRL(previewDish.price)}
                    </span>
                    {(() => {
                      const activeShift = getActiveStorefrontShift();
                      const previewStock = resolveEffectiveItemStock(previewDish, activeShift);
                      if (isItemLowStockForShift(previewDish, activeShift) && typeof previewStock === 'number') {
                        return (
                          <span className="mt-0.5 inline-block text-[10px] font-brand-sans font-bold uppercase tracking-wider text-[#7A4F10] bg-[#FBF0CE] border border-[#C4922E]/30 px-1.5 py-0.5 rounded-[4px]">
                            {formatLowStockWarningLabel(previewStock)}
                          </span>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  {(() => {
                    const isPreviewUnavailable = isItemOutOfStockForShift(
                      previewDish,
                      getActiveStorefrontShift()
                    );
                    return (
                      <button
                        ref={previewConfirmBtnRef}
                        type="button"
                        disabled={isPreviewUnavailable}
                        onClick={() => {
                          if (isPreviewUnavailable) return;
                          const chosen = previewDish;
                          setPreviewDish(null);
                          onSelectDish(chosen);
                        }}
                        className="btn-quiet-primary h-[44px] px-4 font-brand-sans text-xs disabled:opacity-45"
                      >
                        {isPreviewUnavailable ? 'ESGOTADO HOJE' : 'ESCOLHER ESTE PRATO'}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

interface AlmocoArrozScreenProps {
  dish: DishOption;
  selectedRice: RiceOption | null;
  riceOptions?: RiceOption[];
  cmsSections?: SiteCmsSections;
  subtotal: number;
  onSelectRice: (rice: RiceOption) => void;
  onBack: () => void;
}

export const AlmocoArrozScreen: React.FC<AlmocoArrozScreenProps> = ({
  dish,
  selectedRice,
  riceOptions,
  cmsSections,
  subtotal,
  onSelectRice,
  onBack,
}) => {
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;
  const options = (riceOptions && riceOptions.length > 0
    ? riceOptions
    : RICE_OPTIONS
  ).filter((r) => r.active !== false);

  return (
    <div className="flex-1 flex flex-col pb-2">
      <StepHeaderBar
        backLabel="Pratos"
        onBack={onBack}
        stepProgress={{ current: 2, total: 4, label: 'Arroz' }}
        subtotal={subtotal}
        title={cms.arrozTitle}
        subtitle={`Prato: ${dish.name}`}
      />

      {/* Selected Dish Visual Anchor */}
      <ChalkboardBox className="p-2.5 mb-3 bg-[#F8F1E7] flex items-center gap-3">
        <div className="w-12 h-12 rounded-none overflow-hidden shrink-0 bg-[#FAF6EA]">
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-brand-sans text-[10px] font-extrabold text-[#465032] uppercase tracking-wider leading-none">
            Prato selecionado
          </p>
          <p className="font-brand-impact text-sm sm:text-base text-[#2D1C15] uppercase truncate mt-0.5">
            {dish.name}
          </p>
        </div>
        <span className="font-price font-bold text-xs sm:text-sm text-[#3E482A] shrink-0">
          {formatBRL(dish.price)}
        </span>
      </ChalkboardBox>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
        {options.map((rice) => {
          const isSelected = selectedRice?.id === rice.id;
          return (
            <div key={rice.id} className="relative">
              <button
                type="button"
                data-narrate={rice.name}
                onClick={() => onSelectRice(rice)}
                className="w-full text-left active:scale-[0.985] transition-transform focus:outline-none"
              >
                <ChalkboardBox
                  className={`p-3.5 flex items-center gap-3.5 transition-all ${
                    isSelected
                      ? 'ring-2 ring-[#F0B41E] bg-[#FDF7ED]'
                      : 'hover:bg-[#FDF7ED]/70'
                  }`}
                >
                  <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-none overflow-hidden shrink-0 bg-[#FAF6EA] flex items-center justify-center">
                    {rice.image ? (
                      <img
                        src={rice.image}
                        alt={rice.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl" aria-hidden="true">
                        {rice.emoji}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-brand-impact text-lg sm:text-xl tracking-wide text-[#2D1C15]">
                        {rice.name}
                      </h2>
                      <span className="shrink-0 text-[#465032] font-brand-sans font-bold text-[11px] uppercase tracking-wider">
                        Incluso
                      </span>
                    </div>
                    <p className="mt-1 font-brand-sans text-xs sm:text-[13px] text-[#6B4D3E]">
                      {rice.description ||
                        (rice.id === 'sem-arroz'
                          ? 'Preparar o prato sem porção de arroz.'
                          : cms.arrozSubtitle)}
                    </p>
                  </div>
                </ChalkboardBox>
              </button>
              <StorefrontCmsOptionEditTrigger
                listKey="riceOptions"
                optionId={rice.id}
                optionName={rice.name}
                className="absolute bottom-2 right-2 z-10"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AlmocoGuarnicaoScreenProps {
  dish: DishOption;
  rice: RiceOption;
  selectedGarnish: GarnishOption | null;
  garnishOptions?: GarnishOption[];
  cmsSections?: SiteCmsSections;
  subtotal: number;
  onSelectGarnish: (garnish: GarnishOption) => void;
  onBack: () => void;
}

export const AlmocoGuarnicaoScreen: React.FC<AlmocoGuarnicaoScreenProps> = ({
  dish,
  rice,
  selectedGarnish,
  garnishOptions,
  cmsSections,
  subtotal,
  onSelectGarnish,
  onBack,
}) => {
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;
  const options = (garnishOptions && garnishOptions.length > 0
    ? garnishOptions
    : GARNISH_OPTIONS
  ).filter((g) => g.active !== false);

  return (
    <div className="flex-1 flex flex-col pb-2">
      <StepHeaderBar
        backLabel="Arroz"
        onBack={onBack}
        stepProgress={{ current: 3, total: 4, label: 'Guarnição' }}
        subtotal={subtotal}
        title={cms.guarnicaoTitle}
        subtitle={`${dish.name} • ${rice.name}`}
      />

      {/* Selected Dish + Rice Visual Anchor */}
      <ChalkboardBox className="p-2.5 mb-3 bg-[#F8F1E7] flex items-center gap-3">
        <div className="w-12 h-12 rounded-none overflow-hidden shrink-0 bg-[#FAF6EA]">
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-brand-sans text-[10px] font-extrabold text-[#465032] uppercase tracking-wider leading-none">
            Prato em montagem
          </p>
          <p className="font-brand-impact text-sm sm:text-base text-[#2D1C15] uppercase truncate mt-0.5">
            {dish.name}
          </p>
          <p className="font-brand-sans text-[11px] text-[#6B4D3E] truncate">
            {rice.name}
          </p>
        </div>
        <span className="font-price font-bold text-xs sm:text-sm text-[#3E482A] shrink-0">
          {formatBRL(dish.price)}
        </span>
      </ChalkboardBox>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
        {options.map((garnish) => {
          const isSelected = selectedGarnish?.id === garnish.id;
          return (
            <div key={garnish.id} className="relative">
              <button
                type="button"
                data-narrate={garnish.name}
                onClick={() => onSelectGarnish(garnish)}
                className="w-full text-left active:scale-[0.985] transition-transform focus:outline-none"
              >
                <ChalkboardBox
                  className={`p-3.5 flex items-center gap-3.5 transition-all ${
                    isSelected
                      ? 'ring-2 ring-[#F0B41E] bg-[#FDF7ED]'
                      : 'hover:bg-[#FDF7ED]/70'
                  }`}
                >
                  <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-none overflow-hidden shrink-0 bg-[#FAF6EA] flex items-center justify-center">
                    {garnish.image ? (
                      <img
                        src={garnish.image}
                        alt={garnish.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl" aria-hidden="true">
                        {garnish.emoji}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-brand-impact text-lg sm:text-xl tracking-wide text-[#2D1C15]">
                        {garnish.name}
                      </h2>
                      <span className="shrink-0 text-[#465032] font-brand-sans font-bold text-[11px] uppercase tracking-wider">
                        Incluso
                      </span>
                    </div>
                    <p className="mt-1 font-brand-sans text-xs sm:text-[13px] text-[#6B4D3E]">
                      {garnish.description ||
                        (garnish.id === 'sem-guarnicao'
                          ? 'Seguir sem guarnição adicional.'
                          : cms.guarnicaoSubtitle)}
                    </p>
                  </div>
                </ChalkboardBox>
              </button>
              <StorefrontCmsOptionEditTrigger
                listKey="garnishOptions"
                optionId={garnish.id}
                optionName={garnish.name}
                className="absolute bottom-2 right-2 z-10"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AlmocoAcompanhamentosScreenProps {
  dish: DishOption;
  rice: RiceOption;
  garnish: GarnishOption;
  selectedAccompaniments: AccompanimentOption[];
  accompanimentOptions?: AccompanimentOption[];
  cmsSections?: SiteCmsSections;
  isNextStepBlinking?: boolean;
  notes: string;
  subtotal: number;
  isEditing?: boolean;
  onToggleAccompaniment: (acc: AccompanimentOption) => void;
  onChangeNotes: (notes: string) => void;
  onConfirmDish: () => void;
  onBack: () => void;
}

export const AlmocoAcompanhamentosScreen: React.FC<
  AlmocoAcompanhamentosScreenProps
> = ({
  dish,
  rice,
  garnish,
  selectedAccompaniments,
  accompanimentOptions,
  cmsSections,
  isNextStepBlinking = false,
  notes,
  subtotal,
  isEditing = false,
  onToggleAccompaniment,
  onChangeNotes,
  onConfirmDish,
  onBack,
}) => {
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;
  const options = (accompanimentOptions && accompanimentOptions.length > 0
    ? accompanimentOptions
    : ACCOMPANIMENT_OPTIONS
  ).filter((a) => a.active !== false);

  return (
    <div className="flex-1 flex flex-col pb-2 gap-3.5">
      <StepHeaderBar
        backLabel="Guarnição"
        onBack={onBack}
        stepProgress={{ current: 4, total: 4, label: 'Extras' }}
        subtotal={subtotal}
        title={cms.acompanhamentosTitle}
        subtitle={cms.acompanhamentosSubtitle}
      />

      {/* Current Dish Progress Summary with Crisp Dish Photo Thumbnail */}
      <ChalkboardBox className="p-3 bg-[#F8F1E7] flex items-center gap-3">
        <div className="w-14 h-14 rounded-none overflow-hidden shrink-0 bg-[#FAF6EA]">
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-brand-sans text-[10px] font-extrabold text-[#465032] uppercase tracking-wider mb-0.5">
            {isEditing ? 'Editando este prato' : 'Resumo do seu prato até aqui'}
          </p>
          <p className="font-brand-sans text-sm font-bold text-[#2D1C15] truncate">
            {dish.name}{' '}
            <span className="font-price text-[#3E482A]">({formatBRL(dish.price)})</span>
          </p>
          <p className="font-brand-sans text-xs text-[#6B4D3E] mt-0.5 truncate">
            {rice.name} • {garnish.name}
          </p>
        </div>
      </ChalkboardBox>

      {/* Multi-select Accompaniments */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
        {options.map((acc) => {
          const isChecked = selectedAccompaniments.some(
            (item) => item.id === acc.id
          );
          return (
            <div key={acc.id} className="relative">
              <button
                type="button"
                data-narrate={acc.name}
                onClick={() => onToggleAccompaniment(acc)}
                className="w-full text-left active:scale-[0.985] transition-transform focus:outline-none"
              >
                <ChalkboardBox
                  className={`p-3.5 flex items-center gap-3.5 transition-all ${
                    isChecked
                      ? 'ring-2 ring-[#F0B41E] bg-[#FDF7ED]'
                      : 'hover:bg-[#FDF7ED]/70'
                  }`}
                >
                  <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-none overflow-hidden shrink-0 bg-[#FAF6EA] flex items-center justify-center">
                    {acc.image ? (
                      <img
                        src={acc.image}
                        alt={acc.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl" aria-hidden="true">
                        {acc.emoji}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-brand-impact text-lg sm:text-xl tracking-wide text-[#2D1C15]">
                        {acc.name}
                      </h2>
                      <span className="text-[#465032] font-brand-sans font-bold text-[11px] uppercase tracking-wider">
                        Incluso
                      </span>
                    </div>
                    {(isChecked || acc.description) && (
                      <p className="mt-1 font-brand-sans text-xs sm:text-[13px] text-[#6B4D3E]">
                        {isChecked ? 'Adicionado ao seu prato ✓' : acc.description}
                      </p>
                    )}
                  </div>

                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-[#465032] border-[#465032] text-[#FDF7ED]'
                        : 'bg-[#FDF7ED] border-[#2D1C15]/20 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                </ChalkboardBox>
              </button>
              <StorefrontCmsOptionEditTrigger
                listKey="accompanimentOptions"
                optionId={acc.id}
                optionName={acc.name}
                className="absolute bottom-2 right-12 z-10"
              />
            </div>
          );
        })}
      </div>

      {/* Optional Dish Notes & Confirmar Prato CTA (balanced 2-col footer on PC) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:items-end pt-1">
        <ChalkboardBox className="p-3.5 lg:col-span-7">
          <label
            htmlFor="dish-notes"
            className="block font-brand-sans font-extrabold text-xs text-[#2D1C15] uppercase tracking-wider mb-1.5"
          >
            {cms.acompanhamentosNotesLabel}
          </label>
          <textarea
            id="dish-notes"
            rows={2}
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder={cms.acompanhamentosNotesPlaceholder}
            className="w-full rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-3.5 py-2.5 font-brand-sans text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60 resize-none"
          />
        </ChalkboardBox>

        {/* Confirmar Prato CTA — sticky on mobile so user never hunts for the final button */}
        <div
          data-sticky-bottom-bar="true"
          className="lg:col-span-5 sticky bottom-0 z-20 -mx-1 px-1 py-2 bg-[#FBF7F0]/95 backdrop-blur-xs border-t border-[#2D1C15]/10 lg:static lg:mx-0 lg:p-0 lg:bg-transparent lg:backdrop-blur-none lg:border-0"
        >
          <button
            type="button"
            data-next-step="true"
            data-narrate={isEditing ? 'Salvar alterações do prato' : cms.acompanhamentosConfirmLabel}
            onClick={onConfirmDish}
            className={`btn-quiet-primary w-full h-[46px] px-5 flex items-center justify-center font-brand-sans ${
              isNextStepBlinking ? 'animate-next-step-blink' : ''
            }`}
          >
            <span>
              {isEditing
                ? 'SALVAR ALTERAÇÕES DO PRATO'
                : cms.acompanhamentosConfirmLabel}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

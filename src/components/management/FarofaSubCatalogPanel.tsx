import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  CupSoda,
  Plus,
  Sandwich,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import {
  FAROFA_SUB_BREADS,
  FAROFA_SUB_CATALOG,
  FAROFA_SUB_COMPLEMENTS,
  FAROFA_SUB_SAUCES,
  FarofaSubSandwich,
} from '../../data/farofaSubCatalog';
import { formatBRL } from '../../data/catalog';
import { MenuItemRecord } from '../../types/order';
import { saveMenuItem } from '../../services/firestoreService';

interface FarofaSubCatalogPanelProps {
  menuItems: MenuItemRecord[];
  isLoading?: boolean;
  onAddedToMenu?: (name: string) => void;
}

const FAROFA_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const SandwichCardSkeleton: React.FC<{ index: number }> = ({ index }) => (
  <div
    aria-hidden="true"
    className="rounded-xl border border-[#2D1C15]/10 bg-[#FFFFFF] overflow-hidden flex flex-col justify-between"
    style={{ animationDelay: `${index * 45}ms` }}
  >
    <div className="p-4 space-y-3 animate-pulse">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1">
          <div className="h-3 w-32 rounded bg-[#EFEAE0]" />
          <div className="h-5 w-44 rounded bg-[#E7DFD1]" />
          <div className="h-3 w-56 rounded bg-[#F3EFE6]" />
        </div>
        <div className="space-y-1 text-right shrink-0">
          <div className="h-4 w-16 rounded bg-[#E7DFD1] ml-auto" />
          <div className="h-3 w-20 rounded bg-[#EEF3EB] ml-auto" />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="h-3 w-full rounded bg-[#F3EFE6]" />
        <div className="h-3 w-4/5 rounded bg-[#F3EFE6]" />
      </div>
      <div className="h-9 w-full rounded-lg bg-[#FAF6EA]" />
    </div>
    <div className="px-4 py-2.5 bg-[#FDFCF9] border-t border-[#2D1C15]/8 flex items-center justify-between gap-2 animate-pulse">
      <div className="h-7 w-24 rounded-lg bg-[#EFEAE0]" />
      <div className="h-8 w-32 rounded-lg bg-[#E4E9DE]" />
    </div>
  </div>
);

export const FarofaSubCatalogPanel: React.FC<FarofaSubCatalogPanelProps> = ({
  menuItems,
  isLoading = false,
  onAddedToMenu,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string>(FAROFA_SUB_CATALOG[0].id);
  const [showGuides, setShowGuides] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [initialRevealing, setInitialRevealing] = useState(!isLoading);

  useEffect(() => {
    if (isLoading) {
      setInitialRevealing(true);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setInitialRevealing(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isLoading]);

  const showSkeletonState = isLoading || initialRevealing;

  const existingIds = useMemo(() => {
    const set = new Set<string>();
    menuItems.forEach((m) => {
      set.add(m.id);
      set.add(m.name.trim().toLowerCase());
    });
    return set;
  }, [menuItems]);

  const filteredSandwiches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAROFA_SUB_CATALOG;
    return FAROFA_SUB_CATALOG.filter((s) => {
      const hay = [
        s.name,
        s.tagline,
        s.description,
        s.bread,
        s.protein,
        s.houseSauce,
        s.juicePairing,
        ...s.ingredients,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  const handlePublishToCatalog = async (sub: FarofaSubSandwich) => {
    setSavingId(sub.id);
    setFeedback(null);
    try {
      await saveMenuItem({
        id: sub.id,
        category: 'porcao',
        subCategory: 'FAROFA SUB',
        name: `FAROFA SUB · ${sub.name}`,
        description: `${sub.description} Molho: ${sub.houseSauce}. Harmoniza com: ${sub.juicePairing}`,
        price: sub.suggestedPrice,
        image: '/assets/cropped/card_almoco.webp',
        isSpecial: sub.number === 1,
        active: false, // Salva pausado inicialmente para foto real antes de abrir ao público
        sortOrder: menuItems.length + sub.number,
        lunchDailyLimit: 20,
        sundayDailyLimit: 20,
      });
      const msg = `"${sub.name}" adicionado ao catálogo (salvo pausado para você incluir a foto real e ativar quando lançar a linha).`;
      setFeedback(msg);
      onAddedToMenu?.(sub.name);
    } catch {
      setFeedback('Não foi possível salvar no catálogo agora. Tente novamente.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="font-calm-ui space-y-4 text-[#2D1C15]">
      {/* Header */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#2D1C15]/8 pb-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#6B4D3E]">
              <Sandwich className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>Linha Autoral de Sanduíches · 12 Criações · Aproveitamento Inteligente da Cozinha</span>
            </div>
            <h3 className="font-brand-logo text-lg sm:text-xl font-bold text-[#2D1C15] leading-tight">
              Catálogo FAROFA SUB — Sabor Periférico no Pão
            </h3>
            <p className="text-xs sm:text-sm text-[#5C473C] leading-relaxed max-w-3xl">
              Construída sobre proteínas, farofa crocante e temperos que a cozinha já domina — com destaque para o carro-chefe{' '}
              <strong className="text-[#2D1C15]">SUB URBANO</strong>, molhos autorais, harmonizações com sucos nutritivos e combos de alto ticket.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className="min-h-[42px] px-3.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/14 hover:bg-[#EFEAE0] text-xs font-medium text-[#2D1C15] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <ChefHat className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>{showGuides ? 'Ocultar base de pães & molhos' : 'Ver pães, molhos & complementos'}</span>
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 border-b border-[#2D1C15]/10 pb-2">
          <Search className="w-4 h-4 text-[#6B4D3E]/65 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar sanduíche, proteína, pão, molho ou suco..."
            aria-label="Buscar na linha FAROFA SUB"
            className="w-full min-h-[36px] bg-transparent border-0 text-[13.5px] text-[#2D1C15] placeholder:text-[#6B4D3E]/55 focus:outline-none"
          />
          <span className="text-xs font-price tabular-nums text-[#6B4D3E] shrink-0">
            {filteredSandwiches.length} de {FAROFA_SUB_CATALOG.length}
          </span>
        </div>

        {feedback && (
          <motion.div
            role="status"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: FAROFA_EASE }}
            className="rounded-lg bg-[#EEF3EB] border border-[#3E482A]/20 px-3.5 py-2.5 text-xs font-medium text-[#2D1C15] flex items-center justify-between gap-2"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold text-[#3E482A] hover:underline shrink-0"
            >
              Fechar
            </button>
          </motion.div>
        )}

        {/* Base Guide: Breads, Sauces & Complements */}
        <AnimatePresence initial={false}>
          {showGuides && (
            <motion.div
              key="farofa-sub-guides"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: FAROFA_EASE }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 pt-1"
            >
              <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FDFCF9] p-3.5 space-y-2.5">
                <h4 className="text-xs font-semibold text-[#3E482A]">
                  01. Pães sugeridos (4 bases)
                </h4>
                <ul className="space-y-2 text-xs text-[#4A382E]">
                  {FAROFA_SUB_BREADS.map((b) => (
                    <li key={b.id} className="pb-2 border-b border-[#2D1C15]/6 last:border-b-0 last:pb-0">
                      <div className="font-semibold text-[#2D1C15]">{b.name}</div>
                      <p className="mt-0.5 leading-relaxed">{b.texture}</p>
                      <p className="text-[11px] text-[#6B4D3E] mt-0.5">Ideal para: {b.bestFor}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FDFCF9] p-3.5 space-y-2.5">
                <h4 className="text-xs font-semibold text-[#3E482A]">
                  02. Molhos autorais da casa (5 receitas)
                </h4>
                <ul className="space-y-2 text-xs text-[#4A382E]">
                  {FAROFA_SUB_SAUCES.map((s) => (
                    <li key={s.id} className="pb-2 border-b border-[#2D1C15]/6 last:border-b-0 last:pb-0">
                      <div className="font-semibold text-[#2D1C15]">{s.name}</div>
                      <p className="mt-0.5 leading-relaxed">{s.base}</p>
                      <p className="text-[11px] text-[#3E482A] mt-0.5">{s.profile} · {s.pairsWith}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FDFCF9] p-3.5 space-y-2.5">
                <h4 className="text-xs font-semibold text-[#3E482A]">
                  03. Complementos &amp; extras de margem
                </h4>
                <ul className="space-y-1.5 text-xs text-[#4A382E]">
                  {FAROFA_SUB_COMPLEMENTS.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 leading-relaxed">
                      <span className="text-[#3E482A] font-semibold">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Fluid Transition: Loading Skeletons -> Loaded 12 Sandwiches Grid */}
      <AnimatePresence mode="wait">
        {showSkeletonState ? (
          <motion.div
            key="farofa-sub-loading"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16, ease: FAROFA_EASE }}
            aria-busy="true"
            aria-label="Carregando linha FAROFA SUB"
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <SandwichCardSkeleton key={idx} index={idx} />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="farofa-sub-loaded"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: FAROFA_EASE }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            {filteredSandwiches.map((sub, index) => {
              const isOpen = expandedId === sub.id;
              const alreadyInMenu =
                existingIds.has(sub.id) ||
                existingIds.has(`farofa sub · ${sub.name}`.toLowerCase());

              return (
                <motion.article
                  key={sub.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.24,
                    delay: prefersReducedMotion ? 0 : Math.min(index * 0.032, 0.26),
                    ease: FAROFA_EASE,
                  }}
                  className={`rounded-xl border bg-[#FFFFFF] overflow-hidden transition-colors flex flex-col justify-between ${
                    sub.isFlagship
                      ? 'border-[#3E482A]/45 bg-[#FDFCF8]'
                      : 'border-[#2D1C15]/10'
                  }`}
                >
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#6B4D3E]">
                          <span className="font-price tabular-nums font-semibold text-[#3E482A]">
                            #{String(sub.number).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{sub.protein}</span>
                          {sub.isFlagship && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#B8871B]">Carro-chefe</span>
                            </>
                          )}
                        </div>
                        <h4 className="font-brand-logo text-base font-bold text-[#2D1C15] leading-snug">
                          {sub.name}
                        </h4>
                        <p className="text-xs text-[#5C473C] leading-relaxed">
                          {sub.tagline}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-price tabular-nums text-sm font-bold text-[#2D1C15]">
                          {formatBRL(sub.suggestedPrice)}
                        </div>
                        <div className="font-price tabular-nums text-[11px] text-[#3E482A] font-medium">
                          Combo {formatBRL(sub.comboPrice)}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] text-[#3A2A22] leading-relaxed">
                      {sub.description}
                    </p>

                    {/* Pairing Summary Line */}
                    <div className="rounded-lg bg-[#FAF6EA] px-3 py-2 text-xs text-[#4A382E] flex items-start gap-2">
                      <CupSoda className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                      <span className="leading-snug">
                        <strong className="text-[#2D1C15]">Harmonização:</strong> {sub.juicePairing}
                      </span>
                    </div>

                    {/* Expandable Full Technical Sheet */}
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key={`sheet-${sub.id}`}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: FAROFA_EASE }}
                          className="pt-2.5 border-t border-[#2D1C15]/8 space-y-2.5 text-xs text-[#4A382E]"
                        >
                          <div>
                            <span className="font-semibold text-[#2D1C15]">Pão:</span> {sub.bread}
                          </div>
                          <div>
                            <span className="font-semibold text-[#2D1C15]">Molho da casa:</span>{' '}
                            {sub.houseSauce}
                          </div>
                          <div>
                            <span className="font-semibold text-[#2D1C15]">Ingredientes:</span>{' '}
                            {sub.ingredients.join(' · ')}
                          </div>
                          <div>
                            <span className="font-semibold text-[#2D1C15]">Complementos sugeridos:</span>{' '}
                            {sub.complements.join(' · ')}
                          </div>
                          <div className="rounded-lg bg-[#EEF3EB]/75 px-3 py-2 text-[#2D1C15]">
                            <div className="font-semibold text-[#3E482A]">
                              {sub.comboName} ({formatBRL(sub.comboPrice)})
                            </div>
                            <p className="mt-0.5 leading-snug">{sub.comboDescription}</p>
                          </div>
                          <p className="text-[11.5px] text-[#6B4D3E]">
                            <UtensilsCrossed className="w-3 h-3 inline mr-1 -mt-0.5 text-[#3E482A]" />
                            {sub.kitchenOverlapNote}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Clean Footer Actions */}
                  <div className="px-4 py-2.5 bg-[#FDFCF9] border-t border-[#2D1C15]/8 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? '' : sub.id)}
                      className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#5C473C] hover:text-[#2D1C15] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {isOpen ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Menos detalhes</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Ficha &amp; combo</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={alreadyInMenu || savingId === sub.id}
                      onClick={() => void handlePublishToCatalog(sub)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        alreadyInMenu
                          ? 'bg-[#EEF3EB] text-[#3E482A] cursor-default'
                          : 'bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA]'
                      }`}
                    >
                      {alreadyInMenu ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>No catálogo</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>{savingId === sub.id ? 'Salvando...' : 'Salvar no catálogo'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

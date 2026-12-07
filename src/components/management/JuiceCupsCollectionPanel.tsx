import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, CupSoda, Download, Maximize2, Pencil, Share2, X } from 'lucide-react';
import copoColecaoCompletaImg from '../../assets/images/copos_colecao_completa_sacola_1796049951189.jpg';
import copoOndasOlivaImg from '../../assets/images/copo_ondas_oliva_tampa_marrom_1796049953348.jpg';
import copoOndasMostardaImg from '../../assets/images/copo_ondas_mostarda_tampa_marrom_1796049953768.jpg';
import copoOndasCremeOlivaImg from '../../assets/images/copo_ondas_creme_tampa_oliva_1796049957211.jpg';
import copoOndasCremeMinimalImg from '../../assets/images/copo_ondas_creme_minimal_tampa_creme_1796049954974.jpg';
import copoCremeImg from '../../assets/images/copo_suco_creme_1796047784091.jpg';
import copoMarromImg from '../../assets/images/copo_suco_marrom_1796047785373.jpg';
import copoVerdeImg from '../../assets/images/copo_suco_verde_1796047788526.jpg';
import copoAmareloImg from '../../assets/images/copo_suco_amarelo_1796047789012.jpg';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

export interface BrandCupVariant {
  id: string;
  name: string;
  line: 'ondas' | 'botanica';
  isWideShowcase?: boolean;
  roleLabel: string;
  swatchHex: string;
  imageSrc: string;
  fileName: string;
  specNote: string;
  idealFor: string;
}

export const BRAND_JUICE_CUPS: BrandCupVariant[] = [
  {
    id: 'copo-colecao-ondas-sacola',
    name: 'Coleção Completa · 4 Copos + Bandeja + Sacola Kraft',
    line: 'ondas',
    isWideShowcase: true,
    roleLabel: 'Linha Ondas · Apresentação Kit Delivery',
    swatchHex: '#3E482A',
    imageSrc: copoColecaoCompletaImg,
    fileName: 'farofa-copos-linha-ondas-sacola-kraft.jpg',
    specNote:
      'Kit completo com 4 copos linha ondas (tampas marrom, oliva e creme + canudos coordenados), porta-copos oliva em papelão e sacola kraft delivery com silhueta periférica.',
    idealFor: 'Apresentação para fornecedores, orçamentos de embalagem e divulgação institucional.',
  },
  {
    id: 'copo-ondas-oliva',
    name: 'Oliva · Faixa Mostarda & Tampa Marrom',
    line: 'ondas',
    roleLabel: 'Linha Ondas 01 · 500 ml',
    swatchHex: '#3E482A',
    imageSrc: copoOndasOlivaImg,
    fileName: 'farofa-copo-ondas-oliva-tampa-marrom.jpg',
    specNote:
      'Corpo Verde Oliva (#3E482A) · Faixa horizontal Mostarda (#E8A60F) · Ondas na base em marrom, creme e mostarda · Tampa marrom café + canudo mostarda.',
    idealFor: 'Suco verde, limão com hortelã, abacaxi natural e combos executivos.',
  },
  {
    id: 'copo-ondas-mostarda',
    name: 'Mostarda · Faixa Creme & Tampa Marrom',
    line: 'ondas',
    roleLabel: 'Linha Ondas 02 · 500 ml',
    swatchHex: '#E8A60F',
    imageSrc: copoOndasMostardaImg,
    fileName: 'farofa-copo-ondas-mostarda-tampa-marrom.jpg',
    specNote:
      'Corpo Amarelo Mostarda (#E8A60F) · Faixa central Creme Marfim (#FAF6EA) + tarja café · Ondas inferiores oliva/café/creme · Tampa marrom + canudo creme.',
    idealFor: 'Suco de laranja, manga, maracujá e campanhas de alta atração visual.',
  },
  {
    id: 'copo-ondas-creme-oliva',
    name: 'Creme · Faixa Mostarda & Tampa Oliva',
    line: 'ondas',
    roleLabel: 'Linha Ondas 03 · 500 ml',
    swatchHex: '#FAF6EA',
    imageSrc: copoOndasCremeOlivaImg,
    fileName: 'farofa-copo-ondas-creme-tampa-oliva.jpg',
    specNote:
      'Corpo Creme Marfim (#FAF6EA) com laterais oliva · Faixa central Mostarda + laço café · Ondas triplas oliva/café/mostarda · Tampa verde oliva + canudo mostarda.',
    idealFor: 'Mate gelado, limonada suíça, caju e combos da linha FAROFA SUB.',
  },
  {
    id: 'copo-ondas-creme-minimal',
    name: 'Creme Minimalista · Tampa Creme',
    line: 'ondas',
    roleLabel: 'Linha Ondas 04 · 400 ml',
    swatchHex: '#F3EDE0',
    imageSrc: copoOndasCremeMinimalImg,
    fileName: 'farofa-copo-ondas-creme-minimalista.jpg',
    specNote:
      'Corpo Creme Marfim limpo com arcos finos dourado/oliva ao redor do nome, ondas finas na base, tampa creme marfim e canudo marrom café.',
    idealFor: 'Porção 400 ml, vitaminas leves, água aromatizada e pedidos minimalistas.',
  },
  {
    id: 'copo-creme',
    name: 'Creme Marfim Botânico',
    line: 'botanica',
    roleLabel: 'Linha Botânica 01 · Principal',
    swatchHex: '#FAF6EA',
    imageSrc: copoCremeImg,
    fileName: 'farofa-copo-suco-creme-marfim.jpg',
    specNote:
      'Base Creme Marfim (#FAF6EA) · Ondas Verde Oliva + Mostarda · Tampa transparente com cruz para canudo.',
    idealFor: 'Sucos cítricos, limonada suíça, abacaxi com hortelã e combos do almoço.',
  },
  {
    id: 'copo-marrom',
    name: 'Marrom Café Reserva',
    line: 'botanica',
    roleLabel: 'Linha Botânica 02 · Premium',
    swatchHex: '#2D1C15',
    imageSrc: copoMarromImg,
    fileName: 'farofa-copo-suco-marrom-cafe.jpg',
    specNote:
      'Base Marrom Café (#2D1C15) · Ondas Creme + Mostarda · Ramos botânicos sálvia.',
    idealFor: 'Mate gelado da casa, café gelado, guaraná natural e linha FAROFA SUB.',
  },
  {
    id: 'copo-verde',
    name: 'Verde Oliva Botânico',
    line: 'botanica',
    roleLabel: 'Linha Botânica 03 · Nutritivo',
    swatchHex: '#3E482A',
    imageSrc: copoVerdeImg,
    fileName: 'farofa-copo-suco-verde-oliva.jpg',
    specNote:
      'Base Verde Oliva (#3E482A) · Ondas Creme + Mostarda · Folhas orgânicas refrescantes.',
    idealFor: 'Suco verde detox, limão com gengibre, maracujá e bebidas naturais saudáveis.',
  },
  {
    id: 'copo-amarelo',
    name: 'Amarelo Mostarda Rua',
    line: 'botanica',
    roleLabel: 'Linha Botânica 04 · Vibrante',
    swatchHex: '#E8A60F',
    imageSrc: copoAmareloImg,
    fileName: 'farofa-copo-suco-amarelo-mostarda.jpg',
    specNote:
      'Base Amarelo Mostarda (#E8A60F) · Ondas Creme + Café + Oliva · Alto destaque visual.',
    idealFor: 'Suco de manga, maracujá, laranja com cenoura e fotos de divulgação.',
  },
];

interface JuiceCupsCollectionPanelProps {
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
  onEditInOffer?: (item: { title: string; imageSrc: string; eyebrow?: string }) => void;
}

export const JuiceCupsCollectionPanel: React.FC<JuiceCupsCollectionPanelProps> = ({
  onFeedback,
  onEditInOffer,
}) => {
  const [lineFilter, setLineFilter] = useState<'todos' | 'ondas' | 'botanica'>('todos');
  const [selectedId, setSelectedId] = useState<string>(BRAND_JUICE_CUPS[1].id);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<BrandCupVariant | null>(null);

  const heroShowcase = BRAND_JUICE_CUPS.find((c) => c.isWideShowcase) || null;
  const visibleCups = useMemo(
    () =>
      BRAND_JUICE_CUPS.filter(
        (c) => !c.isWideShowcase && (lineFilter === 'todos' || c.line === lineFilter)
      ),
    [lineFilter]
  );

  const active =
    BRAND_JUICE_CUPS.find((c) => c.id === selectedId) ?? visibleCups[0] ?? BRAND_JUICE_CUPS[0];

  useEffect(() => {
    if (!lightbox) return;
    const unlockScroll = lockBodyScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [lightbox]);

  const handleDownload = (cup: BrandCupVariant) => {
    const a = document.createElement('a');
    a.href = cup.imageSrc;
    a.download = cup.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onFeedback?.({
      type: 'ok',
      text: `Arte "${cup.name}" baixada para envio à gráfica/fabricante.`,
    });
  };

  const handleShare = async (cup: BrandCupVariant) => {
    try {
      const res = await fetch(cup.imageSrc);
      const blob = await res.blob();
      const file = new File([blob], cup.fileName, { type: 'image/jpeg' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Copo Oficial Farofa Suburbana — ${cup.name}`,
          text: `Linha de copos para sucos nutritivos (${cup.name}) · 400/500 ml com tampa`,
          files: [file],
        });
        return;
      }
      handleDownload(cup);
    } catch {
      handleDownload(cup);
    }
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="font-calm-ui space-y-4 text-[#2D1C15]">
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="border-b border-[#2D1C15]/8 pb-3.5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#6B4D3E]">
              <CupSoda className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>Copos 400 ml / 500 ml com tampa · Linha Ondas + Sacola Kraft &amp; Linha Botânica</span>
            </div>
            <h3 className="font-brand-logo text-lg sm:text-xl font-bold text-[#2D1C15] leading-tight">
              Coleção Oficial de Copos de Suco
            </h3>
          </div>

          {/* Minimalist Segmented Filter */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F1E9] border border-[#2D1C15]/10 self-start sm:self-auto">
            {(
              [
                { id: 'todos', label: 'Todos (9)' },
                { id: 'ondas', label: 'Ondas & Sacola (5)' },
                { id: 'botanica', label: 'Botânica (4)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLineFilter(opt.id)}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  lineFilter === opt.id
                    ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hero 16:9 Family Lineup (4 Wave Cups + Olive Carrier + Kraft Delivery Bag) */}
        {heroShowcase && (lineFilter === 'todos' || lineFilter === 'ondas') && (
          <div className="rounded-xl border border-[#2D1C15]/12 bg-[#FDFCF9] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setSelectedId(heroShowcase.id);
                setLightbox(heroShowcase);
              }}
              className="w-full block text-left group focus:outline-none"
            >
              <div className="aspect-[16/9] w-full bg-[#EFEAE0] overflow-hidden">
                <img
                  src={heroShowcase.imageSrc}
                  alt={heroShowcase.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                />
              </div>
            </button>
            <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs text-[#6B4D3E]">{heroShowcase.roleLabel}</p>
                <p className="text-sm font-semibold text-[#2D1C15]">{heroShowcase.name}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightbox(heroShowcase)}
                  aria-label="Ampliar coleção completa"
                  className="min-h-[38px] px-2.5 rounded-lg border border-[#2D1C15]/14 bg-[#FFFFFF] hover:bg-[#F3EDE2] text-[#2D1C15] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Ampliar</span>
                </button>
                {onEditInOffer && (
                  <button
                    type="button"
                    onClick={() =>
                      onEditInOffer({
                        title: 'NOVOS COPOS OFICIAIS',
                        imageSrc: heroShowcase.imageSrc,
                        eyebrow: 'SUCO NATURAL NA MEDIDA',
                      })
                    }
                    className="min-h-[38px] px-2.5 rounded-lg border border-[#2D1C15]/14 bg-[#FFFFFF] hover:bg-[#F3EDE2] text-[#2D1C15] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Editar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleShare(heroShowcase)}
                  aria-label="Enviar coleção completa"
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[#2D1C15]/14 bg-[#FFFFFF] hover:bg-[#F3EDE2] text-[#2D1C15] inline-flex items-center justify-center"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(heroShowcase)}
                  className="min-h-[38px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Symmetrical Individual Cup Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleCups.map((cup) => {
            const isSelected = cup.id === active.id;
            return (
              <div
                key={cup.id}
                className={`rounded-xl border overflow-hidden transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#2D1C15] bg-[#FAF6EA]'
                    : 'border-[#2D1C15]/12 bg-[#FFFFFF]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(cup.id)}
                  className="text-left focus:outline-none group"
                >
                  <div className="aspect-[3/4] w-full bg-[#EFEAE0] overflow-hidden">
                    <img
                      src={cup.imageSrc}
                      alt={`Copo Farofa Suburbana — ${cup.name}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: cup.swatchHex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-[#2D1C15] truncate">
                        {cup.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] truncate">{cup.roleLabel}</p>
                  </div>
                </button>

                <div className="px-2.5 pb-2.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setLightbox(cup)}
                    aria-label={`Ampliar copo ${cup.name}`}
                    title="Ampliar"
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-[#2D1C15]/12 bg-[#FFFFFF] hover:bg-[#F3EDE2] text-[#2D1C15] flex items-center justify-center"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-[#3E482A]" />
                  </button>
                  {onEditInOffer && (
                    <button
                      type="button"
                      onClick={() =>
                        onEditInOffer({
                          title: cup.name.toUpperCase(),
                          imageSrc: cup.imageSrc,
                          eyebrow: 'SUCO NATURAL GELADO',
                        })
                      }
                      aria-label={`Editar copo ${cup.name} no criador de oferta`}
                      title="Editar na Oferta"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#2D1C15]/12 bg-[#FFFFFF] hover:bg-[#F3EDE2] text-[#2D1C15] flex items-center justify-center"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#3E482A]" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShare(cup)}
                    aria-label={`Enviar copo ${cup.name}`}
                    title="Enviar"
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-[#2D1C15]/12 bg-[#FFFFFF] hover:bg-[#F3EDE2] text-[#2D1C15] flex items-center justify-center"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(cup)}
                    aria-label={`Baixar copo ${cup.name}`}
                    className="min-h-[36px] flex-1 px-2 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Baixar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Detail + Technical Spec for Packaging Supplier */}
        <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FDFCF9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-[#3E482A]">
              Ficha técnica · {active.name} ({active.roleLabel})
            </div>
            <p className="text-xs text-[#2D1C15] leading-relaxed">{active.specNote}</p>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              <strong className="text-[#2D1C15]">Melhor uso:</strong> {active.idealFor}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyHex(active.swatchHex)}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#2D1C15]/14 bg-[#FFFFFF] hover:bg-[#FAF6EA] text-xs font-medium text-[#2D1C15] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <span
              className="w-4 h-4 rounded border border-black/20 shrink-0"
              style={{ backgroundColor: active.swatchHex }}
            />
            <span className="font-mono tabular-nums">{active.swatchHex}</span>
            {copiedHex === active.swatchHex ? (
              <Check className="w-3.5 h-3.5 text-[#3E482A]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6B4D3E]" />
            )}
          </button>
        </div>
      </section>

      {lightbox &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Copo ${lightbox.name}`}
            className="fixed inset-0 z-[10050] bg-[#1E130E]/85 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightbox(null);
            }}
          >
            <div className="w-full max-w-3xl bg-[#FFFFFF] rounded-xl overflow-hidden shadow-2xl border border-[#2D1C15]/20 flex flex-col max-h-[92dvh]">
              <div className="px-4 py-3 border-b border-[#2D1C15]/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#2D1C15] truncate">
                    {lightbox.name}
                  </p>
                  <p className="text-xs text-[#6B4D3E] truncate">{lightbox.roleLabel}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onEditInOffer && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = lightbox;
                        setLightbox(null);
                        onEditInOffer({
                          title: target.name.toUpperCase(),
                          imageSrc: target.imageSrc,
                          eyebrow: 'SUCO NATURAL GELADO',
                        });
                      }}
                      className="min-h-[40px] px-3 rounded-lg border border-[#2D1C15]/14 bg-[#FFFFFF] hover:bg-[#FAF6EA] text-[#2D1C15] text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Editar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownload(lightbox)}
                    className="min-h-[40px] px-3 rounded-lg bg-[#3E482A] text-[#FAF6EA] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightbox(null)}
                    aria-label="Fechar prévia do copo"
                    className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-4 bg-[#F5F1E9] flex items-center justify-center overflow-auto">
                <img
                  src={lightbox.imageSrc}
                  alt={lightbox.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[72dvh] w-auto object-contain rounded-lg"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

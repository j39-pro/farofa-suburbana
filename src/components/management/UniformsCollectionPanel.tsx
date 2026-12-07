import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Code2,
  Copy,
  Download,
  Maximize2,
  Share2,
  Shirt,
  Tag,
  X,
} from 'lucide-react';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

export interface UniformColorway {
  id: string;
  name: string;
  roleLabel: string;
  isOfficial?: boolean;
  swatchHex: string;
  accentHex: string;
  frontImage: string;
  backImage: string;
  frontFileName: string;
  backFileName: string;
  fabricNote: string;
  highlights: string[];
}

export const UNIFORM_COLORWAYS: UniformColorway[] = [
  {
    id: 'creme',
    name: 'Creme Marfim',
    roleLabel: 'Oficial · Titular',
    isOfficial: true,
    swatchHex: '#FAF5EA',
    accentHex: '#E8A60F',
    frontImage: '/assets/uniforms/polo_creme_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_creme_costas_oficial.webp?v=6',
    frontFileName: 'farofa-polo-oficial-creme-frente.jpg',
    backFileName: 'farofa-polo-oficial-creme-costas.jpg',
    fabricNote: 'Base Creme Marfim (#FAF5EA) · Gola Café · Tipografia oficial J9 tek na barra e nuca',
    highlights: [
      'Cor principal oficial da marca — visual claro, limpo e apetitoso no almoço',
      'Escudo circular oficial em alta definição no peito + assinatura J9 tek em cinza claro (fundo transparente) na barra',
      'Costas com J9 tek na tipografia oficial discreto na nuca, ramos de oliveira e onda limpa na barra',
    ],
  },
  {
    id: 'marrom',
    name: 'Marrom Café',
    roleLabel: 'Uniforme 2 · Reserva',
    swatchHex: '#2D1C15',
    accentHex: '#E8A60F',
    frontImage: '/assets/uniforms/polo_marrom_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_marrom_costas_oficial.webp?v=6',
    frontFileName: 'farofa-polo-marrom-cafe-frente.jpg',
    backFileName: 'farofa-polo-marrom-cafe-costas.jpg',
    fabricNote: 'Base Marrom Café (#2D1C15) · Faixa Mostarda + Creme · Tipografia oficial J9 tek na barra e nuca',
    highlights: [
      'Prática para cozinha quente, chapa e entregas — disfarça respingos com elegância',
      'Alto contraste com faixa Mostarda + Creme e assinatura J9 tek cinza claro (fundo transparente) na barra',
      'Costas com panela creme, oliveiras sálvia e J9 tek na tipografia oficial discreto na nuca',
    ],
  },
  {
    id: 'amarelo',
    name: 'Amarelo Mostarda',
    roleLabel: 'Uniforme 3 · Rua & Eventos',
    swatchHex: '#E8A60F',
    accentHex: '#2D1C15',
    frontImage: '/assets/uniforms/polo_amarelo_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_amarelo_costas_oficial.webp?v=6',
    frontFileName: 'farofa-polo-amarelo-mostarda-frente.jpg',
    backFileName: 'farofa-polo-amarelo-mostarda-costas.jpg',
    fabricNote: 'Base Amarelo Mostarda (#E8A60F) · Faixa Creme + Café · Tipografia oficial J9 tek na barra e nuca',
    highlights: [
      'Máxima visibilidade na rua, entregas de bike/moto e ações promocionais no bairro',
      'Combinação retrô vibrante com assinatura J9 tek cinza claro (fundo transparente) sobre a barra',
      'Costas com estampa escura de alta leitura, oliveiras oliva e J9 tek na tipografia oficial na nuca',
    ],
  },
  {
    id: 'verde',
    name: 'Verde Oliva',
    roleLabel: 'Uniforme 4 · Institucional',
    swatchHex: '#465032',
    accentHex: '#E8A60F',
    frontImage: '/assets/uniforms/polo_verde_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_verde_costas_oficial.webp?v=6',
    frontFileName: 'farofa-polo-verde-oliva-frente.jpg',
    backFileName: 'farofa-polo-verde-oliva-costas.jpg',
    fabricNote: 'Base Verde Oliva (#465032) · Faixa Mostarda + Café · Tipografia oficial J9 tek na barra e nuca',
    highlights: [
      'Tom botânico sofisticado que remete a tempero fresco e identidade própria',
      'Faixa clássica Mostarda + Café + assinatura J9 tek cinza claro (fundo transparente) na barra',
      'Costas com panela, ramos de oliveira e J9 tek na tipografia oficial em Creme Marfim de alto contraste',
    ],
  },
];

export const J9_DEV_COLORWAYS: UniformColorway[] = [
  {
    id: 'j9-preto',
    name: 'Preto Obsidiana',
    roleLabel: 'J9 tek · Executivo Tech',
    isOfficial: true,
    swatchHex: '#141519',
    accentHex: '#E8A60F',
    frontImage: '/assets/uniforms/polo_j9_preto_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_j9_preto_costas_oficial.webp?v=6',
    frontFileName: 'j9tek-polo-preto-obsidiana-frente.jpg',
    backFileName: 'j9tek-polo-preto-obsidiana-costas.jpg',
    fabricNote: 'Base Preto Obsidiana (#141519) · Dourado Escovado · Tipografia oficial J9 tek frente e costas',
    highlights: [
      '100% exclusiva J9 tek — sem Farofa Suburbana, foco total em desenvolvimento e tecnologia',
      'Escudo circular J9 </> no peito + assinatura J9 tek em cinza claro (fundo transparente) na barra',
      'Costas com tipografia oficial J9 tek em destaque, emblema de circuito e onda limpa em grafite, prata e ouro',
    ],
  },
  {
    id: 'j9-azul',
    name: 'Azul Marinho Tech',
    roleLabel: 'J9 tek · Estúdio Software',
    swatchHex: '#0F1D33',
    accentHex: '#38BDF8',
    frontImage: '/assets/uniforms/polo_j9_azul_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_j9_azul_costas_oficial.webp?v=6',
    frontFileName: 'j9tek-polo-azul-marinho-frente.jpg',
    backFileName: 'j9tek-polo-azul-marinho-costas.jpg',
    fabricNote: 'Base Azul Marinho (#0F1D33) · Azul Ciano (#38BDF8) · Tipografia oficial J9 tek frente e costas',
    highlights: [
      'Visual corporativo-esportivo moderno ideal para reuniões com clientes e eventos de tecnologia',
      'Assinatura J9 tek em cinza claro (fundo transparente) na barra + faixa azul ciano',
      'Costas com tipografia oficial J9 tek em branco gelo + filete ciano e anel de circuito eletrônico',
    ],
  },
  {
    id: 'j9-gelo',
    name: 'Off-White Gelo',
    roleLabel: 'J9 tek · Minimalista Dia',
    swatchHex: '#F4F5F7',
    accentHex: '#1C1F26',
    frontImage: '/assets/uniforms/polo_j9_gelo_frente_oficial.webp?v=5',
    backImage: '/assets/uniforms/polo_j9_gelo_costas_oficial.webp?v=6',
    frontFileName: 'j9tek-polo-offwhite-gelo-frente.jpg',
    backFileName: 'j9tek-polo-offwhite-gelo-costas.jpg',
    fabricNote: 'Base Branco Gelo (#F4F5F7) · Grafite + Dourado · Tipografia oficial J9 tek frente e costas',
    highlights: [
      'Versão clara e leve para o dia a dia, mantendo o mesmo corte player-fit de alto padrão',
      'Faixa horizontal grafite com filetes dourados + assinatura J9 tek em cinza claro (fundo transparente) na barra',
      'Costas com tipografia oficial J9 tek em grafite + filete dourado e emblema de circuito',
    ],
  },
];

const FAROFA_PALETTE = [
  { name: 'Creme Marfim', hex: '#FAF5EA' },
  { name: 'Marrom Café', hex: '#2D1C15' },
  { name: 'Amarelo Mostarda', hex: '#E8A60F' },
  { name: 'Verde Oliva', hex: '#465032' },
];

const J9_PALETTE = [
  { name: 'Preto Obsidiana', hex: '#141519' },
  { name: 'Azul Marinho', hex: '#0F1D33' },
  { name: 'Off-White Gelo', hex: '#F4F5F7' },
  { name: 'Dourado Tech', hex: '#E8A60F' },
  { name: 'Azul Ciano', hex: '#38BDF8' },
];

const OFFICIAL_HEM_TAG_URL = '/assets/uniforms/j9_etiqueta_barra_oficial.png?v=3';

async function exportUniformAsJpeg(
  imageSrc: string
): Promise<{ dataUrl: string; blob: Blob }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Não foi possível carregar a imagem do uniforme.'));
    el.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 896;
  canvas.height = img.naturalHeight || 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto gráfico indisponível no navegador.');
  }
  ctx.fillStyle = '#DFE1E5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar arquivo JPEG.'))),
      'image/jpeg',
      0.94
    );
  });
  return { dataUrl, blob };
}

export type UniformCollectionTab = 'farofa' | 'j9-dev';

interface UniformsCollectionPanelProps {
  compact?: boolean;
  initialTab?: UniformCollectionTab;
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

export const UniformsCollectionPanel: React.FC<UniformsCollectionPanelProps> = ({
  compact = false,
  initialTab = 'farofa',
  onFeedback,
}) => {
  const [activeTab, setActiveTab] = useState<UniformCollectionTab>(initialTab);
  const [selectedFarofaId, setSelectedFarofaId] = useState<string>('creme');
  const [selectedJ9DevId, setSelectedJ9DevId] = useState<string>('j9-preto');
  const [viewMode, setViewMode] = useState<'duo' | 'frente' | 'costas'>('duo');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [localFeedback, setLocalFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [lightbox, setLightbox] = useState<{
    title: string;
    subtitle: string;
    imageSrc: string;
    fileName: string;
  } | null>(null);

  const activeFarofa =
    UNIFORM_COLORWAYS.find((c) => c.id === selectedFarofaId) ?? UNIFORM_COLORWAYS[0];
  const activeJ9Dev =
    J9_DEV_COLORWAYS.find((c) => c.id === selectedJ9DevId) ?? J9_DEV_COLORWAYS[0];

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

  const notify = (type: 'ok' | 'err', text: string) => {
    if (onFeedback) {
      onFeedback({ type, text });
    } else {
      setLocalFeedback({ type, text });
    }
  };

  const handleDownload = async (key: string, imageSrc: string, fileName: string) => {
    setBusyKey(key);
    try {
      const { dataUrl } = await exportUniformAsJpeg(imageSrc);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      notify('ok', `"${fileName}" salvo em JPEG de alta definição.`);
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'Erro ao exportar a imagem do uniforme.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleShare = async (
    key: string,
    title: string,
    imageSrc: string,
    fileName: string
  ) => {
    setBusyKey(key);
    try {
      const { blob } = await exportUniformAsJpeg(imageSrc);
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title,
          text: `${title}`,
          files: [file],
        });
        notify('ok', `"${title}" enviado para compartilhamento.`);
      } else {
        await handleDownload(key, imageSrc, fileName);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      await handleDownload(key, imageSrc, fileName);
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const list = activeTab === 'farofa' ? UNIFORM_COLORWAYS : J9_DEV_COLORWAYS;
  const active = activeTab === 'farofa' ? activeFarofa : activeJ9Dev;
  const onSelectColorway =
    activeTab === 'farofa' ? setSelectedFarofaId : setSelectedJ9DevId;
  const palette = activeTab === 'farofa' ? FAROFA_PALETTE : J9_PALETTE;

  return (
    <div className="space-y-4 font-brand-sans">
      {!onFeedback && localFeedback && (
        <div
          role="status"
          className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 border ${
            localFeedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/25 text-[#3E482A]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{localFeedback.text}</span>
          <button
            type="button"
            onClick={() => setLocalFeedback(null)}
            className="text-xs font-bold underline whitespace-nowrap shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Top-Level Line Switcher */}
      <div
        role="tablist"
        aria-label="Linhas de uniformes"
        className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#EFE7DA] rounded-xl border border-[#2D1C15]/12"
      >
        {(
          [
            {
              id: 'farofa',
              label: 'Farofa Suburbana (4 Cores)',
              sub: 'Creme oficial + 3 · Etiqueta J9 na barra',
            },
            {
              id: 'j9-dev',
              label: 'Só J9 tek (Dev · 3 Cores)',
              sub: 'Sem Farofa · Etiqueta J9 na barra',
            },
          ] as const
        ).map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[50px] px-3 py-1.5 rounded-lg text-center transition-colors flex flex-col items-center justify-center ${
                isSelected
                  ? 'bg-[#2D1C15] text-[#FAF5EA] shadow-xs'
                  : 'text-[#2D1C15] hover:bg-[#FFFFFF]/70'
              }`}
            >
              <span className="text-xs font-bold leading-tight whitespace-nowrap truncate max-w-full">
                {tab.label}
              </span>
              <span
                className={`text-[10px] leading-tight mt-0.5 truncate max-w-full ${
                  isSelected ? 'text-[#E8A60F]' : 'text-[#6B4D3E]'
                }`}
              >
                {tab.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Showcase Section */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#2D1C15]/10 pb-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#6B4D3E]">
              {activeTab === 'j9-dev' ? (
                <Code2 className="w-4 h-4 text-[#2D1C15] shrink-0" />
              ) : (
                <Shirt className="w-4 h-4 text-[#3E482A] shrink-0" />
              )}
              <span>
                {activeTab === 'farofa'
                  ? 'Uniformes Polo Player-Fit · Padrão Etiqueta J9 tek na Barra'
                  : 'Edição Exclusiva Desenvolvedor · Sem Farofa Suburbana'}
              </span>
            </div>
            <h2 className="font-brand-impact text-xl sm:text-2xl tracking-wide text-[#2D1C15] uppercase leading-tight">
              {activeTab === 'farofa'
                ? 'Coleção Oficial Farofa Suburbana'
                : 'Linha Exclusiva J9 tek'}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B4D3E] leading-relaxed">
              {activeTab === 'farofa' ? (
                <>
                  Todas as 4 cores trazem a tipografia oficial <strong>J9 tek</strong> tanto na barra frontal (em cinza claro com fundo transparente) quanto na nuca das costas.
                </>
              ) : (
                <>
                  Versões dedicadas 100% ao desenvolvedor <strong>J9 tek</strong> em{' '}
                  <strong>Preto Obsidiana</strong>, <strong>Azul Marinho Tech</strong> e{' '}
                  <strong>Off-White Gelo</strong>, com a tipografia geométrica oficial na barra e em destaque nas costas.
                </>
              )}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Lado do uniforme"
            className="grid grid-cols-3 gap-1 p-1 bg-[#F5EFE6] rounded-lg border border-[#2D1C15]/10 shrink-0"
          >
            {(
              [
                { id: 'duo', label: 'Frente + Costas' },
                { id: 'frente', label: 'Frente' },
                { id: 'costas', label: 'Costas' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={viewMode === mode.id}
                onClick={() => setViewMode(mode.id)}
                className={`min-h-[40px] px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === mode.id
                    ? 'bg-[#2D1C15] text-[#FAF5EA]'
                    : 'text-[#4F362B] hover:bg-[#FFFFFF]/70'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Colorway Selector */}
        <div
          className={`grid gap-2 ${
            list.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {list.map((cw) => {
            const isSelected = cw.id === active.id;
            return (
              <button
                key={cw.id}
                type="button"
                onClick={() => onSelectColorway(cw.id)}
                className={`min-h-[54px] px-3 py-2 rounded-lg border text-left transition-colors flex items-center gap-2.5 ${
                  isSelected
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF5EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#F3EBE0]'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full shrink-0 border border-black/25"
                  style={{ backgroundColor: cw.swatchHex }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold leading-tight truncate">
                    {cw.name}
                  </span>
                  <span
                    className={`block text-[11px] leading-tight truncate mt-0.5 ${
                      isSelected ? 'text-[#E8A60F]' : 'text-[#6B4D3E]'
                    }`}
                  >
                    {cw.roleLabel}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Stage */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B4D3E]">
            <div>
              <span className="font-bold text-[#2D1C15]">{active.name}</span>
              <span aria-hidden="true"> · </span>
              <span>{active.roleLabel}</span>
            </div>
            <span className="text-[11px] text-[#6B4D3E]">{active.fabricNote}</span>
          </div>

          <div
            className={
              viewMode === 'duo'
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                : 'max-w-lg mx-auto'
            }
          >
            {(viewMode === 'duo' || viewMode === 'frente') && (
              <div className="border border-[#2D1C15]/12 rounded-xl overflow-hidden bg-[#FBF7F0] flex flex-col">
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      title: `${active.name} — Frente`,
                      subtitle: `${active.roleLabel} · ${active.fabricNote}`,
                      imageSrc: active.frontImage,
                      fileName: active.frontFileName,
                    })
                  }
                  className="group relative bg-[#DFE1E5] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]"
                  aria-label={`Ampliar frente ${active.name}`}
                >
                  <img
                    src={active.frontImage}
                    alt={`Camisa Polo ${active.name} — Frente`}
                    referrerPolicy="no-referrer"
                    className={`w-full object-contain mx-auto transition-transform duration-200 group-hover:scale-[1.02] ${
                      compact ? 'max-h-[340px]' : 'max-h-[440px]'
                    }`}
                  />
                </button>
                <div className="p-3 bg-[#FFFFFF] border-t border-[#2D1C15]/10 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2D1C15] truncate">
                    Frente · {active.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({
                          title: `${active.name} — Frente`,
                          subtitle: active.roleLabel,
                          imageSrc: active.frontImage,
                          fileName: active.frontFileName,
                        })
                      }
                      aria-label="Ampliar frente"
                      className="min-h-[40px] min-w-[40px] rounded-md border border-[#2D1C15]/15 bg-[#FAF6EA] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center"
                    >
                      <Maximize2 className="w-4 h-4 text-[#3E482A]" />
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `${active.id}-front`}
                      onClick={() =>
                        void handleShare(
                          `${active.id}-front`,
                          `Polo ${active.name} (Frente)`,
                          active.frontImage,
                          active.frontFileName
                        )
                      }
                      aria-label="Enviar frente"
                      className="min-h-[40px] px-2.5 rounded-md border border-[#2D1C15]/18 bg-[#FBF0CE] hover:bg-[#F5E3A8] text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Enviar</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `${active.id}-front`}
                      onClick={() =>
                        void handleDownload(
                          `${active.id}-front`,
                          active.frontImage,
                          active.frontFileName
                        )
                      }
                      className="min-h-[40px] px-3 rounded-md bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {busyKey === `${active.id}-front` ? 'Gerando...' : 'Baixar'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {(viewMode === 'duo' || viewMode === 'costas') && (
              <div className="border border-[#2D1C15]/12 rounded-xl overflow-hidden bg-[#FBF7F0] flex flex-col">
                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      title: `${active.name} — Costas`,
                      subtitle: `${active.roleLabel} · ${active.fabricNote}`,
                      imageSrc: active.backImage,
                      fileName: active.backFileName,
                    })
                  }
                  className="group relative bg-[#DFE1E5] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]"
                  aria-label={`Ampliar costas ${active.name}`}
                >
                  <img
                    src={active.backImage}
                    alt={`Camisa Polo ${active.name} — Costas`}
                    referrerPolicy="no-referrer"
                    className={`w-full object-contain mx-auto transition-transform duration-200 group-hover:scale-[1.02] ${
                      compact ? 'max-h-[340px]' : 'max-h-[440px]'
                    }`}
                  />
                </button>
                <div className="p-3 bg-[#FFFFFF] border-t border-[#2D1C15]/10 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2D1C15] truncate">
                    Costas · {active.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({
                          title: `${active.name} — Costas`,
                          subtitle: active.roleLabel,
                          imageSrc: active.backImage,
                          fileName: active.backFileName,
                        })
                      }
                      aria-label="Ampliar costas"
                      className="min-h-[40px] min-w-[40px] rounded-md border border-[#2D1C15]/15 bg-[#FAF6EA] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center"
                    >
                      <Maximize2 className="w-4 h-4 text-[#3E482A]" />
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `${active.id}-back`}
                      onClick={() =>
                        void handleShare(
                          `${active.id}-back`,
                          `Polo ${active.name} (Costas)`,
                          active.backImage,
                          active.backFileName
                        )
                      }
                      aria-label="Enviar costas"
                      className="min-h-[40px] px-2.5 rounded-md border border-[#2D1C15]/18 bg-[#FBF0CE] hover:bg-[#F5E3A8] text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Enviar</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `${active.id}-back`}
                      onClick={() =>
                        void handleDownload(
                          `${active.id}-back`,
                          active.backImage,
                          active.backFileName
                        )
                      }
                      className="min-h-[40px] px-3 rounded-md bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {busyKey === `${active.id}-back` ? 'Gerando...' : 'Baixar'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <ul className="pt-1 space-y-1.5 text-xs text-[#4F362B]">
            {active.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* All Colorways Overview Strip */}
        <div className="pt-3 border-t border-[#2D1C15]/10 space-y-2.5">
          <p className="text-xs font-bold text-[#4F362B]">
            Todas as cores desta linha (toque para alternar)
          </p>
          <div
            className={`grid gap-2.5 ${
              list.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {list.map((cw) => {
              const isSelected = cw.id === active.id;
              return (
                <button
                  key={cw.id}
                  type="button"
                  onClick={() => onSelectColorway(cw.id)}
                  className={`rounded-lg border p-2 text-left transition-colors ${
                    isSelected
                      ? 'border-[#2D1C15] bg-[#FAF6EA] ring-1 ring-[#E8A60F]'
                      : 'border-[#2D1C15]/12 bg-[#FFFFFF] hover:bg-[#FAF6EA]'
                  }`}
                >
                  <div className="grid grid-cols-2 gap-1 bg-[#DFE1E5] rounded-md overflow-hidden p-1">
                    <img
                      src={cw.frontImage}
                      alt={`${cw.name} frente`}
                      referrerPolicy="no-referrer"
                      className="h-20 w-full object-contain"
                    />
                    <img
                      src={cw.backImage}
                      alt={`${cw.name} costas`}
                      referrerPolicy="no-referrer"
                      className="h-20 w-full object-contain"
                    />
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[#2D1C15] truncate">
                    {cw.name}
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] truncate">{cw.roleLabel}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Official Transparent Hem Mark Detail Card (Ready for Confecção) */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-28 sm:w-32 shrink-0 rounded-lg border border-[#2D1C15]/15 bg-[#2D1C15] p-2.5 flex items-center justify-center">
            <img
              src={OFFICIAL_HEM_TAG_URL}
              alt="Marca J9 tek em cinza claro com fundo transparente"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain"
            />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2D1C15]">
              <Tag className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Marca na Barra · J9 tek Cinza Claro (Fundo Transparente)</span>
            </div>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              Arte oficial <strong>J9 tek</strong> em cinza claro com fundo 100% transparente aplicada direto sobre o tecido na barra esquerda de todas as 7 camisas (ideal para transfer DTF/silk ou sublimação).
            </p>
          </div>
        </div>
        <a
          href={OFFICIAL_HEM_TAG_URL}
          download="j9tek-barra-cinza-claro-transparente.png"
          className="min-h-[42px] px-3.5 rounded-md bg-[#2D1C15] hover:brightness-110 text-[#FAF5EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#E8A60F]" />
          <span>Baixar PNG Transparente</span>
        </a>
      </section>

      {/* Palette Reference */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#2D1C15]">
            Paleta para Confecção (toque para copiar HEX)
          </h3>
          <span className="text-[11px] text-[#6B4D3E]">Malha Piquet Dry / Sublimação</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {palette.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              onClick={() => void handleCopyHex(sw.hex)}
              className="min-h-[44px] flex items-center justify-between gap-2 rounded-lg border border-[#2D1C15]/12 bg-[#FAF6EA] hover:bg-[#F2E9DB] px-2.5 py-1.5 text-left transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-5 h-5 rounded-md border border-black/20 shrink-0"
                  style={{ backgroundColor: sw.hex }}
                  aria-hidden="true"
                />
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-bold text-[#2D1C15] truncate">
                    {sw.name}
                  </p>
                  <p className="font-mono tabular-nums text-[10px] text-[#6B4D3E]">
                    {sw.hex}
                  </p>
                </div>
              </div>
              {copiedHex === sw.hex ? (
                <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Fullscreen Lightbox */}
      {lightbox &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.title}
            className="fixed inset-0 z-[10050] bg-[#1E130E]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightbox(null);
            }}
          >
            <div className="w-full max-w-3xl max-h-[92dvh] bg-[#FAF6EA] border border-[#2D1C15]/20 rounded-xl overflow-hidden shadow-2xl flex flex-col">
              <div className="px-4 py-3 bg-[#FFFFFF] border-b border-[#2D1C15]/12 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#2D1C15] truncate">
                    {lightbox.title}
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] truncate">
                    {lightbox.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey === 'lightbox'}
                    onClick={() =>
                      void handleDownload(
                        'lightbox',
                        lightbox.imageSrc,
                        lightbox.fileName
                      )
                    }
                    className="min-h-[42px] px-3.5 rounded-md bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>{busyKey === 'lightbox' ? 'Gerando...' : 'Baixar JPEG'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightbox(null)}
                    aria-label="Fechar ampliação"
                    className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto p-3 sm:p-5 bg-[#DFE1E5] flex items-center justify-center">
                <img
                  src={lightbox.imageSrc}
                  alt={lightbox.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[76dvh] object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

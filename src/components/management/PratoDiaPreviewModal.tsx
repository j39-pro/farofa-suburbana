import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Eye, Maximize2, X } from 'lucide-react';
import { formatBRL } from '../../data/catalog';

export interface PratoDiaPreviewTarget {
  title: string;
  description?: string;
  price: number;
  image: string;
  promoBadge?: string;
  contextLabel?: string;
  onChangePhoto?: () => void;
}

interface PratoDiaPreviewModalProps {
  target: PratoDiaPreviewTarget | null;
  onClose: () => void;
}

export const PratoDiaPreviewModal: React.FC<PratoDiaPreviewModalProps> = ({
  target,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'vitrine' | 'foto'>('vitrine');

  useEffect(() => {
    if (!target) return;
    setViewMode('vitrine');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target || typeof document === 'undefined') return null;

  const displayTitle = target.title.trim() || 'PRATO DO DIA';
  const displayDesc = (target.description || '').trim();
  const displayBadge = (target.promoBadge || '').trim();

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pré-visualização de ${displayTitle}`}
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FAF6EA] border border-[#2D1C15]/18 rounded-xl overflow-hidden shadow-2xl my-auto font-brand-sans"
      >
        {/* Compact 1-line modal header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#FFFFFF] border-b border-[#2D1C15]/12">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#2D1C15] truncate">
              {displayTitle}
            </p>
            {target.contextLabel && (
              <p className="text-[11px] text-[#6B4D3E] truncate">
                {target.contextLabel}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar pré-visualização"
            className="w-10 h-10 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/15 hover:bg-[#EFE6D8] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Symmetrical 2-button mode switch */}
        <div className="px-4 pt-3">
          <div
            role="tablist"
            aria-label="Modo de visualização da imagem"
            className="grid grid-cols-2 gap-1 p-1 rounded-[6px] bg-[#EFE6D8] border border-[#2D1C15]/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'vitrine'}
              onClick={() => setViewMode('vitrine')}
              className={`min-h-[38px] px-3 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                viewMode === 'vitrine'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Como o cliente vê</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'foto'}
              onClick={() => setViewMode('foto')}
              className={`min-h-[38px] px-3 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                viewMode === 'foto'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12'
                  : 'text-[#6B4D3E] hover:text-[#2D1C15]'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Foto ampliada</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          {viewMode === 'vitrine' ? (
            <div className="space-y-3">
              {/* Exact Customer Storefront Card Replica */}
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-[#EBB436]/22 border-b border-[#2D1C15]/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
                    Prato do Dia · Vitrine
                  </span>
                  <span className="font-price tabular-nums text-xs font-extrabold text-[#3E482A]">
                    {formatBRL(target.price)}
                  </span>
                </div>
                <div className="p-3.5 flex items-start gap-3.5">
                  <div className="w-[122px] h-[122px] sm:w-[136px] sm:h-[136px] shrink-0 bg-[#F8F2EA] border border-[#2D1C15]/12 overflow-hidden">
                    <img
                      src={target.image}
                      alt={displayTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {displayBadge && (
                      <span className="inline-block px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-extrabold uppercase tracking-wider">
                        {displayBadge}
                      </span>
                    )}
                    <h4 className="font-brand-impact text-base sm:text-lg tracking-wide uppercase text-[#2D1C15] leading-snug">
                      {displayTitle}
                    </h4>
                    <p className="text-xs sm:text-[13px] text-[#4F362B] leading-relaxed">
                      {displayDesc ||
                        'Sem descrição cadastrada. Adicione os acompanhamentos para o cliente ver a composição completa.'}
                    </p>
                    <p className="font-price tabular-nums text-sm font-extrabold text-[#3E482A] pt-1">
                      {formatBRL(target.price)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Clean Large Photo Below for Detail Inspection */}
              <div className="w-full aspect-square max-h-[300px] bg-[#22140E] border border-[#2D1C15]/14 overflow-hidden mx-auto">
                <img
                  src={target.image}
                  alt={displayTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="w-full aspect-square bg-[#22140E] border border-[#2D1C15]/14 overflow-hidden">
                <img
                  src={target.image}
                  alt={displayTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#4F362B]">
                <span className="truncate font-semibold text-[#2D1C15]">
                  {displayTitle}
                </span>
                <span className="font-price tabular-nums font-extrabold text-[#3E482A] shrink-0">
                  {formatBRL(target.price)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Uniform Footer Controls */}
        <div
          className={`px-4 py-3 bg-[#FFFFFF] border-t border-[#2D1C15]/12 grid gap-2 ${
            target.onChangePhoto ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {target.onChangePhoto && (
            <button
              type="button"
              onClick={() => {
                const fn = target.onChangePhoto;
                onClose();
                fn?.();
              }}
              className="min-h-[42px] px-4 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>Trocar Foto</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/18 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center whitespace-nowrap transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

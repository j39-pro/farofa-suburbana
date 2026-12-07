import React from 'react';
import { ArrowLeft, FileEdit, Pencil, X } from 'lucide-react';
import {
  SCREEN_EDITABLE_TEXT_FIELDS,
  useStorefrontEdit,
} from '../context/StorefrontEditContext';

/**
 * Slim fixed top mode bar visible ONLY when Storefront Visual Edit Mode is active
 * for an authenticated ADM or DEV user. Zero footprint for regular customers.
 */
export const StorefrontEditModeBar: React.FC = () => {
  const {
    enabled,
    role,
    activeScreen,
    canEditScope,
    openCurrentScreenTextsEditor,
    returnToPanel,
    disableEditMode,
  } = useStorefrontEdit();

  if (!enabled || !role) return null;

  const screenFields = (SCREEN_EDITABLE_TEXT_FIELDS[activeScreen] || []).filter(
    (f) => canEditScope(f.scope)
  );

  return (
    <div
      role="region"
      aria-label="Barra do modo edição na vitrine"
      className="sticky top-0 z-[115] w-full bg-[#1C1917] text-[#FAF6EA] border-b border-[#F0B41E]/55 px-2.5 sm:px-4 py-1.5 shadow-[0_6px_18px_rgba(28,25,23,0.28)] font-brand-sans"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#F0B41E] uppercase tracking-wider whitespace-nowrap">
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>Edição na Vitrine</span>
          </span>
          <span className="hidden sm:inline text-[11px] text-[#FAF6EA]/75 truncate">
            · Perfil {role === 'dev' ? 'DEV (Total)' : 'ADM (Comercial)'} — toque nos botões &ldquo;Editar&rdquo;
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {screenFields.length > 0 && (
            <button
              type="button"
              onClick={openCurrentScreenTextsEditor}
              className="min-h-[34px] px-2.5 rounded-[4px] bg-[#2D1C15] hover:bg-[#3B261D] border border-[#F0B41E]/45 text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <FileEdit className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
              <span>Textos desta tela</span>
            </button>
          )}

          <button
            type="button"
            onClick={returnToPanel}
            className="min-h-[34px] px-2.5 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Painel</span>
          </button>

          <button
            type="button"
            onClick={disableEditMode}
            aria-label="Desligar modo edição na vitrine"
            className="min-h-[34px] px-2.5 rounded-[4px] bg-[#FAF6EA] hover:bg-[#F0B41E] text-[#1C1917] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { MAX_ADDITIONAL_CONTACTS } from '../../utils/staffDirectoryMatch';

export interface StaffFunctionsFieldProps {
  primaryTitle: string;
  secondaryTitles: string[];
  onChangePrimary: (nextPrimary: string) => void;
  onChangeSecondary: (nextSecondary: string[]) => void;
  /** Optional dropdown options for the primary function */
  primaryOptions?: string[] | null;
  /** Optional datalist suggestions for secondary functions */
  suggestionOptions?: string[];
  /** Placeholder when primary is a free text input */
  primaryPlaceholder?: string;
  /** Unique id suffix for datalist isolation */
  datalistId?: string;
  /** Max allowed secondary functions */
  maxSecondary?: number;
}

/**
 * Minimalist Function/Role editor following Quiet Luxury Periférico guidelines:
 * - Label strictly "Função" (brown) with a discreet, borderless symbol-only (+) button on the same line.
 * - Primary function highlighted in light moss green (#55643A).
 * - Secondary functions stacked vertically underneath in smaller type, without rectangles/boxes,
 *   paired only with discreet symbol-only Edit and Trash buttons.
 */
export const StaffFunctionsField: React.FC<StaffFunctionsFieldProps> = ({
  primaryTitle,
  secondaryTitles,
  onChangePrimary,
  onChangeSecondary,
  primaryOptions = null,
  suggestionOptions = [],
  primaryPlaceholder = 'Diretor, Cozinheira, Motociclista, ADM...',
  datalistId = 'staff-secondary-functions-list',
  maxSecondary = MAX_ADDITIONAL_CONTACTS,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [draftNewTitle, setDraftNewTitle] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const addInputRef = useRef<HTMLInputElement | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isAdding) {
      addInputRef.current?.focus();
    }
  }, [isAdding]);

  useEffect(() => {
    if (editingIndex !== null) {
      editInputRef.current?.focus();
    }
  }, [editingIndex]);

  const canAddMore = secondaryTitles.length < maxSecondary;

  const commitAddSecondary = () => {
    const clean = draftNewTitle.trim().slice(0, 80);
    if (!clean) {
      setIsAdding(false);
      return;
    }
    const primaryNorm = primaryTitle.trim().toLowerCase();
    const alreadyExists =
      (primaryNorm && clean.toLowerCase() === primaryNorm) ||
      secondaryTitles.some((t) => t.trim().toLowerCase() === clean.toLowerCase());

    if (!alreadyExists && canAddMore) {
      onChangeSecondary([...secondaryTitles, clean]);
    }
    setDraftNewTitle('');
    setIsAdding(false);
  };

  const startEditSecondary = (index: number) => {
    setEditingIndex(index);
    setEditingValue(secondaryTitles[index] || '');
    setIsAdding(false);
  };

  const commitEditSecondary = () => {
    if (editingIndex === null) return;
    const clean = editingValue.trim().slice(0, 80);
    if (!clean) {
      setEditingIndex(null);
      setEditingValue('');
      return;
    }
    const primaryNorm = primaryTitle.trim().toLowerCase();
    const duplicate =
      (primaryNorm && clean.toLowerCase() === primaryNorm) ||
      secondaryTitles.some(
        (t, i) => i !== editingIndex && t.trim().toLowerCase() === clean.toLowerCase()
      );

    if (!duplicate) {
      const next = secondaryTitles.map((t, i) => (i === editingIndex ? clean : t));
      onChangeSecondary(next);
    }
    setEditingIndex(null);
    setEditingValue('');
  };

  const removeSecondary = (index: number) => {
    onChangeSecondary(secondaryTitles.filter((_, i) => i !== index));
    if (editingIndex === index) {
      setEditingIndex(null);
      setEditingValue('');
    }
  };

  const resolvedOptions =
    primaryOptions && primaryOptions.length > 0
      ? primaryOptions.includes(primaryTitle)
        ? primaryOptions
        : primaryTitle.trim()
          ? [primaryTitle, ...primaryOptions]
          : primaryOptions
      : null;

  const allSuggestions = Array.from(
    new Set([
      ...suggestionOptions,
      'ADM',
      'Diretor',
      'Motociclista',
      'Cozinheira',
      'Arquiteto de Produtos e Serviços',
    ])
  );

  return (
    <div className="space-y-1 text-left">
      {/* Header row: "Função" (brown) + discreet symbol-only (+) button on the same line, no box */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold text-[#6B4D3E] leading-tight">
          Função
        </span>
        {canAddMore && (
          <button
            type="button"
            onClick={() => {
              setEditingIndex(null);
              setIsAdding((prev) => !prev);
            }}
            aria-label="Adicionar função secundária"
            title="Adicionar função"
            className="min-h-[44px] min-w-[44px] -my-2 -mr-2 inline-flex items-center justify-center bg-transparent border-0 text-[#3E482A] hover:text-[#2D1C15] focus-visible:outline-2 focus-visible:outline-[#3E482A] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Highlighted Primary Function */}
      {resolvedOptions ? (
        <select
          value={primaryTitle}
          onChange={(e) => onChangePrimary(e.target.value)}
          aria-label="Função"
          className="w-full min-h-[38px] bg-transparent border-0 border-b border-transparent hover:border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none px-0 py-0.5 text-[14px] font-semibold text-[#55643A] rounded-none transition-colors"
        >
          {resolvedOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="text"
          value={primaryTitle}
          onChange={(e) => onChangePrimary(e.target.value)}
          maxLength={80}
          aria-label="Função"
          placeholder={primaryPlaceholder}
          className="w-full min-h-[38px] bg-transparent border-0 border-b border-transparent hover:border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none px-0 py-0.5 text-[14px] font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/40 placeholder:font-normal rounded-none transition-colors"
        />
      )}

      {/* Secondary Functions stacked vertically (no rectangles, smaller type, discreet symbol-only edit & trash) */}
      {secondaryTitles.length > 0 && (
        <div className="flex flex-col space-y-0.5 pt-0.5">
          {secondaryTitles.map((secTitle, idx) => {
            const isEditingRow = editingIndex === idx;
            return (
              <div
                key={`${secTitle}-${idx}`}
                className="flex items-center justify-between gap-2 min-h-[36px]"
              >
                {isEditingRow ? (
                  <div className="flex-1 flex items-center gap-1 min-w-0">
                    <input
                      ref={editInputRef}
                      type="text"
                      value={editingValue}
                      maxLength={80}
                      list={datalistId}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitEditSecondary();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setEditingIndex(null);
                          setEditingValue('');
                        }
                      }}
                      aria-label={`Editar função ${secTitle}`}
                      className="flex-1 min-w-0 min-h-[34px] bg-transparent border-0 border-b border-[#55643A] focus:outline-none px-0 py-0.5 text-[12px] font-medium text-[#55643A] rounded-none"
                    />
                    <button
                      type="button"
                      onClick={commitEditSecondary}
                      aria-label="Confirmar edição da função"
                      title="Confirmar"
                      className="min-h-[44px] min-w-[44px] -my-1 inline-flex items-center justify-center bg-transparent border-0 text-[#3E482A] hover:text-[#2D1C15] transition-colors shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIndex(null);
                        setEditingValue('');
                      }}
                      aria-label="Cancelar edição da função"
                      title="Cancelar"
                      className="min-h-[44px] min-w-[44px] -my-1 inline-flex items-center justify-center bg-transparent border-0 text-[#6B4D3E]/75 hover:text-[#2D1C15] transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-[12px] font-medium text-[#55643A]/90 leading-snug truncate">
                      {secTitle}
                    </span>
                    <div className="flex items-center shrink-0 -mr-2">
                      <button
                        type="button"
                        onClick={() => startEditSecondary(idx)}
                        aria-label={`Editar função ${secTitle}`}
                        title="Editar"
                        className="min-h-[44px] min-w-[44px] -my-1.5 inline-flex items-center justify-center bg-transparent border-0 text-[#6B4D3E]/70 hover:text-[#3E482A] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSecondary(idx)}
                        aria-label={`Remover função ${secTitle}`}
                        title="Remover"
                        className="min-h-[44px] min-w-[44px] -my-1.5 inline-flex items-center justify-center bg-transparent border-0 text-[#6B4D3E]/70 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Discreet inline add input revealed when tapping (+) */}
      {isAdding && canAddMore && (
        <div className="flex items-center gap-1 pt-0.5">
          <input
            ref={addInputRef}
            type="text"
            value={draftNewTitle}
            maxLength={80}
            list={datalistId}
            onChange={(e) => setDraftNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitAddSecondary();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setDraftNewTitle('');
                setIsAdding(false);
              }
            }}
            placeholder="Nova função"
            aria-label="Nova função secundária"
            className="flex-1 min-w-0 min-h-[36px] bg-transparent border-0 border-b border-[#55643A]/50 focus:border-[#55643A] focus:outline-none px-0 py-0.5 text-[12px] font-medium text-[#55643A] placeholder:text-[#6B4D3E]/45 placeholder:font-normal rounded-none"
          />
          <button
            type="button"
            disabled={!draftNewTitle.trim()}
            onClick={commitAddSecondary}
            aria-label="Confirmar nova função"
            title="Adicionar"
            className="min-h-[44px] min-w-[44px] -my-1 inline-flex items-center justify-center bg-transparent border-0 text-[#3E482A] hover:text-[#2D1C15] disabled:opacity-35 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftNewTitle('');
              setIsAdding(false);
            }}
            aria-label="Fechar campo de nova função"
            title="Fechar"
            className="min-h-[44px] min-w-[44px] -my-1 -mr-2 inline-flex items-center justify-center bg-transparent border-0 text-[#6B4D3E]/70 hover:text-[#2D1C15] transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <datalist id={datalistId}>
        {allSuggestions.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
    </div>
  );
};

export default StaffFunctionsField;

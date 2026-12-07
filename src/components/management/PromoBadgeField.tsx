import React from 'react';
import { Tag, X } from 'lucide-react';
import {
  PROMO_BADGE_MAX_LENGTH,
  PROMO_BADGE_PRESETS,
} from '../../types/order';

interface PromoBadgeFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  compact?: boolean;
  label?: string;
}

/**
 * Reusable editorial highlight-tag selector for menu items and Prato do Dia.
 * Stores short badge text separately from the dish photo so images stay clean
 * and reusable across the year, with 1-tap presets and 1-tap removal.
 */
export const PromoBadgeField: React.FC<PromoBadgeFieldProps> = ({
  value,
  onChange,
  compact = false,
  label = 'Selo de destaque (opcional)',
}) => {
  const cleanValue = value.trim();

  return (
    <div
      className={`rounded-lg bg-[#F8F2EA]/80 border border-[#2D1C15]/12 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2D1C15]">
          <Tag className="w-3.5 h-3.5 text-[#9A6E14] shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>

        {cleanValue ? (
          <div className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#2D1C15] text-[#F0B41E] text-[10px] font-extrabold uppercase tracking-[0.1em] leading-tight">
              {cleanValue}
            </span>
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Remover selo de destaque"
              className="min-h-[26px] px-2 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:border-red-300 hover:text-red-700 text-[10px] font-bold text-[#6B4D3E] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Remover</span>
            </button>
          </div>
        ) : (
          <span className="text-[10px] font-medium text-[#7A5E4E]">
            Sem selo · foto 100% limpa
          </span>
        )}
      </div>

      {/* Symmetrical 3-column quick presets (6 presets = 2 complete rows, zero orphan buttons) */}
      <div className="grid grid-cols-3 gap-1.5">
        {PROMO_BADGE_PRESETS.map((preset) => {
          const isSelected = cleanValue.toUpperCase() === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(isSelected ? '' : preset)}
              className={`min-h-[32px] px-1.5 rounded-[5px] text-[10px] font-extrabold uppercase tracking-[0.06em] border transition-colors text-center truncate cursor-pointer ${
                isSelected
                  ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                  : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#FDF7ED] hover:border-[#3E482A]/45'
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>

      {/* Optional custom short text */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          maxLength={PROMO_BADGE_MAX_LENGTH}
          onChange={(e) =>
            onChange(e.target.value.slice(0, PROMO_BADGE_MAX_LENGTH))
          }
          placeholder="Ou digite um texto curto (ex.: 10% OFF)"
          className="flex-1 min-w-0 min-h-[34px] px-2.5 rounded-[5px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs font-semibold text-[#1C1917] placeholder:font-normal placeholder:text-[#8C7365] focus:outline-none focus:border-[#3E482A]"
        />
        <span className="text-[10px] font-mono tabular-nums text-[#7A5E4E] shrink-0">
          {value.length}/{PROMO_BADGE_MAX_LENGTH}
        </span>
      </div>
    </div>
  );
};

import React from 'react';
import { Crop } from 'lucide-react';
import {
  MOBILE_ASPECT_PRESETS,
  MobileAspectPreset,
  MobileAspectRatioKey,
} from '../../utils/imageCropUtils';

interface AspectRatioSelectorProps {
  selectedRatio: MobileAspectRatioKey;
  onSelectRatio: (preset: MobileAspectPreset) => void;
  allowedRatios?: MobileAspectRatioKey[];
}

export const AspectRatioSelector: React.FC<AspectRatioSelectorProps> = ({
  selectedRatio,
  onSelectRatio,
  allowedRatios,
}) => {
  const presets = allowedRatios
    ? MOBILE_ASPECT_PRESETS.filter((p) => allowedRatios.includes(p.key))
    : MOBILE_ASPECT_PRESETS;

  const activePreset =
    presets.find((p) => p.key === selectedRatio) || presets[0] || MOBILE_ASPECT_PRESETS[2];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Crop className="w-4 h-4 text-[#3E482A] shrink-0" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D1C15]">
            Proporção Mobile &amp; Dimensão Automática
          </p>
        </div>
        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-[2px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A]">
          {activePreset.targetWidth} × {activePreset.targetHeight} px
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Selecionar proporção mobile"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
      >
        {presets.map((preset) => {
          const isActive = preset.key === activePreset.key;
          return (
            <button
              key={preset.key}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onSelectRatio(preset)}
              className={`w-full min-h-[48px] px-2.5 py-2 rounded-[3px] border text-left transition-colors flex flex-col justify-center ${
                isActive
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
              }`}
            >
              <span className="text-xs font-extrabold tracking-wide leading-tight">
                {preset.shortLabel}
              </span>
              <span
                className={`text-[10px] leading-tight truncate mt-0.5 ${
                  isActive ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                }`}
              >
                {preset.usage}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-[#6B4D3E]">
        Saída calculada automaticamente:{' '}
        <strong className="text-[#2D1C15]">
          {activePreset.targetWidth}×{activePreset.targetHeight}px
        </strong>{' '}
        ({activePreset.label}).
      </p>
    </div>
  );
};

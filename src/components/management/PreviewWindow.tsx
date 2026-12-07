import React, { useMemo, useState } from 'react';
import { Smartphone } from 'lucide-react';
import {
  MOBILE_DEVICE_WIDTHS,
  MobileAspectPreset,
  MobileDeviceWidthKey,
} from '../../utils/imageCropUtils';
import { computeAdaptiveImageBudget } from '../../services/adaptiveImagePipeline';

export type SimulatedMobilePlatform = 'ios' | 'android';

interface PreviewWindowProps {
  previewDataUrl: string | null;
  aspectPreset: MobileAspectPreset;
  captionTitle?: string;
  captionSubtitle?: string;
  priceLabel?: string;
  isRendering?: boolean;
  defaultPlatform?: SimulatedMobilePlatform;
}

export const PreviewWindow: React.FC<PreviewWindowProps> = ({
  previewDataUrl,
  aspectPreset,
  captionTitle = 'Farofa Suburbana · Cardápio Digital',
  captionSubtitle = 'Visualização real em tela de celular',
  priceLabel = 'R$ 26,00',
  isRendering = false,
  defaultPlatform = 'ios',
}) => {
  const [deviceKey, setDeviceKey] = useState<MobileDeviceWidthKey>('padrao');
  const [platform, setPlatform] = useState<SimulatedMobilePlatform>(defaultPlatform);

  const activeDevice =
    MOBILE_DEVICE_WIDTHS.find((d) => d.key === deviceKey) || MOBILE_DEVICE_WIDTHS[1];

  // Exact rendered image geometry inside the simulated mobile frame (accounting for 24px horizontal padding)
  const contentWidthPx = activeDevice.widthPx - 24;
  const renderedHeightPx = Math.round(contentWidthPx / aspectPreset.aspect);

  // Live adaptive compression target computed for the selected simulated mobile screen width
  const adaptiveBudget = useMemo(
    () => computeAdaptiveImageBudget('card', activeDevice.widthPx),
    [activeDevice.widthPx]
  );

  return (
    <div className="bg-[#FAF6EA] border border-[#2D1C15]/14 rounded-xl p-3.5 sm:p-4 space-y-3">
      {/* Header + Platform (iOS/Android) + Width Switcher */}
      <div className="space-y-2.5 border-b border-[#2D1C15]/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 text-[#3E482A] shrink-0" />
            <div className="min-w-0">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
                Simulador Mobile ({platform === 'ios' ? 'iOS' : 'Android'}) · Tempo Real
              </h4>
              <p className="text-[11px] text-[#6B4D3E] truncate">
                Tela <strong>{activeDevice.widthPx}px</strong> · Quadro{' '}
                <strong className="font-mono">
                  {contentWidthPx}×{renderedHeightPx}px
                </strong>{' '}
                · Canvas Adaptativo{' '}
                <strong className="font-mono text-[#3E482A]">
                  {adaptiveBudget.targetWidthPx}px
                </strong>
              </p>
            </div>
          </div>

          {/* iOS / Android Frame Selector */}
          <div
            role="radiogroup"
            aria-label="Selecionar sistema do simulador mobile"
            className="inline-flex items-center gap-1 shrink-0"
          >
            {(['ios', 'android'] as const).map((os) => {
              const selected = platform === os;
              return (
                <button
                  key={os}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPlatform(os)}
                  className={`min-h-[44px] px-3 rounded-[3px] border text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    selected
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                  }`}
                >
                  {os === 'ios' ? 'iOS' : 'Android'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Device Width Selector */}
        <div
          role="radiogroup"
          aria-label="Selecionar largura da tela mobile"
          className="grid grid-cols-3 gap-1.5 w-full"
        >
          {MOBILE_DEVICE_WIDTHS.map((device) => {
            const isSelected = device.key === activeDevice.key;
            return (
              <button
                key={device.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setDeviceKey(device.key)}
                className={`min-h-[44px] px-2.5 py-1.5 rounded-[3px] border text-center transition-colors flex flex-col items-center justify-center ${
                  isSelected
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                }`}
              >
                <span className="text-xs font-mono font-bold leading-tight">
                  {device.label}
                </span>
                <span
                  className={`text-[9px] leading-tight truncate max-w-full ${
                    isSelected ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {device.key === 'compacto'
                    ? platform === 'ios'
                      ? 'iPhone SE'
                      : 'Compacto'
                    : device.key === 'padrao'
                      ? platform === 'ios'
                        ? 'iPhone 15'
                        : 'Galaxy S'
                      : platform === 'ios'
                        ? 'Pro Max'
                        : 'Android XL'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Stage hosting the exact-width simulated iOS / Android viewport */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-max flex justify-center py-2">
          <div
            className={`${activeDevice.widthClass} shrink-0 bg-[#FBF7F0] border-[4px] border-[#2D1C15] ${
              platform === 'ios' ? 'rounded-[32px]' : 'rounded-[22px]'
            } shadow-[0_14px_34px_rgba(45,28,21,0.18)] overflow-hidden transition-all duration-200 flex flex-col`}
          >
            {/* Simulated OS Status Bar (iOS Dynamic Island vs Android Punch-Hole) */}
            {platform === 'ios' ? (
              <div className="bg-[#2D1C15] text-[#FAF6EA] px-4 py-2 flex items-center justify-between text-[10px] font-mono">
                <span className="font-bold">11:30</span>
                <span
                  aria-hidden="true"
                  className="w-20 h-3.5 rounded-full bg-[#150D0A] border border-[#FAF6EA]/15"
                />
                <span>5G · 98%</span>
              </div>
            ) : (
              <div className="bg-[#2D1C15] text-[#FAF6EA] px-3.5 py-1.5 flex items-center justify-between text-[10px] font-mono">
                <span>11:30</span>
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-[#150D0A] border border-[#FAF6EA]/25"
                />
                <span>4G+ · {activeDevice.label}</span>
              </div>
            )}

            {/* Simulated Farofa Suburbana Storefront Card Canvas */}
            <div className="p-3 space-y-2.5 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
                  {captionTitle}
                </p>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#3E482A] shrink-0">
                  {aspectPreset.shortLabel}
                </span>
              </div>

              {/* Sharp-cornered food frame (rounded-none, zero text over food) */}
              <div
                className={`w-full ${aspectPreset.aspectClass} bg-[#EFE7DC] border border-[#2D1C15]/15 overflow-hidden relative flex items-center justify-center`}
              >
                {previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt="Prévia recortada na largura de tela selecionada"
                    className="w-full h-full object-cover rounded-none"
                  />
                ) : (
                  <p className="text-xs text-[#6B4D3E] px-4 text-center">
                    Selecione ou envie uma foto para validar o enquadramento em tempo real.
                  </p>
                )}
              </div>

              {/* Clean Quiet Luxury Storefront Card Context */}
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1C15] truncate">
                    {isRendering ? 'Recalculando quadro...' : captionSubtitle}
                  </p>
                  <p className="text-[10px] text-[#6B4D3E] font-mono truncate">
                    {priceLabel} · Alvo {aspectPreset.targetWidth}×{aspectPreset.targetHeight}px
                  </p>
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-[2px] bg-[#3E482A] text-[#FAF6EA] shrink-0">
                  Escolher
                </span>
              </div>
            </div>

            {/* Simulated OS Bottom Indicator */}
            <div className="bg-[#FBF7F0] py-2 flex items-center justify-center">
              {platform === 'ios' ? (
                <span
                  aria-hidden="true"
                  className="w-28 h-1 rounded-full bg-[#2D1C15]/30"
                />
              ) : (
                <div className="flex items-center gap-8 text-[#2D1C15]/35" aria-hidden="true">
                  <span className="w-2.5 h-2.5 border border-current rounded-[2px]" />
                  <span className="w-3 h-3 border border-current rounded-full" />
                  <span className="w-2.5 h-2.5 border-l-2 border-b-2 border-current rotate-45" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Download, Feather, Image, ImageOff, WifiOff, CheckCircle2, Info } from 'lucide-react';
import type { EconomyMode } from '../hooks/useEconomyMode';

interface EconomyPwaBarProps {
  mode: EconomyMode;
  onChangeMode: (mode: EconomyMode) => void;
  isOnline: boolean;
  isStandalone: boolean;
  canPromptInstall: boolean;
  onInstallClick: () => Promise<'installed' | 'dismissed' | 'ios-guide'>;
}

const MODE_OPTIONS: ReadonlyArray<{
  id: EconomyMode;
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'standard',
    title: 'Padrão',
    subtitle: 'Fotos HD + Voz rápida',
    Icon: Image,
  },
  {
    id: 'eco',
    title: 'Econômico',
    subtitle: 'Áudio sob demanda',
    Icon: Feather,
  },
  {
    id: 'ultra',
    title: 'Sem Fotos',
    subtitle: 'Ultra leve p/ dados',
    Icon: ImageOff,
  },
];

export const EconomyPwaBar: React.FC<EconomyPwaBarProps> = ({
  mode,
  onChangeMode,
  isOnline,
  isStandalone,
  canPromptInstall,
  onInstallClick,
}) => {
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  const handleInstall = async () => {
    const result = await onInstallClick();
    if (result === 'installed') {
      setInstallFeedback('Aplicativo instalado na tela inicial com sucesso!');
    } else if (result === 'ios-guide') {
      setInstallFeedback(
        'No iPhone/Safari: toque em Compartilhar (quadrado com seta) e escolha "Adicionar à Tela de Início".'
      );
    }
  };

  return (
    <section
      aria-label="Modo de economia de dados e instalação do aplicativo"
      className="w-full rounded-[20px] border border-[#2D1C15]/15 bg-[#FDF7ED] p-3.5 shadow-sm"
    >
      {!isOnline && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2.5 rounded-[14px] border border-[#F0B41E] bg-[#FBF0CE] px-3.5 py-2.5 text-[#2D1C15]"
        >
          <WifiOff className="h-5 w-5 shrink-0 text-[#2D1C15]" aria-hidden="true" />
          <p className="font-brand-sans text-xs font-semibold leading-snug">
            Modo Offline ativo. Você pode montar seu pedido normalmente e finalizar assim que a internet voltar.
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="font-brand-condensed text-xs font-bold uppercase tracking-wider text-[#4F362B]">
          Consumo de Internet &amp; Tela
        </span>
        {mode !== 'standard' && (
          <span className="rounded-full bg-[#EAEFE2] px-2.5 py-0.5 font-brand-sans text-[11px] font-bold text-[#465032]">
            {mode === 'eco' ? 'Áudio sob demanda' : 'Economia máxima ativa'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Modo de exibição e economia">
        {MODE_OPTIONS.map(({ id, title, subtitle, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChangeMode(id)}
              className={`min-h-[54px] rounded-[16px] border px-2 py-2 text-center transition-all focus:outline-none focus:ring-2 focus:ring-[#F0B41E] ${
                active
                  ? 'border-[#2D1C15] bg-[#2D1C15] text-[#FDF7ED] shadow-sm'
                  : 'border-[#2D1C15]/15 bg-white text-[#2D1C15] hover:bg-[#F5EDE3]'
              }`}
            >
              <div className="flex items-center justify-center gap-1">
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-[#F0B41E]' : 'text-[#4F362B]'}`}
                  aria-hidden="true"
                />
                <span className="font-brand-sans text-xs font-extrabold">{title}</span>
              </div>
              <span
                className={`mt-0.5 block font-brand-sans text-[10px] leading-tight ${
                  active ? 'text-[#F8F1E7]/90' : 'text-[#6B4D3E]'
                }`}
              >
                {subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {!isStandalone && (
        <div className="mt-3 pt-2.5 border-t border-[#2D1C15]/10">
          <button
            type="button"
            onClick={handleInstall}
            className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#465032]/30 bg-[#EAEFE2] px-4 py-2 font-brand-sans text-xs font-bold text-[#2D1C15] transition-colors hover:bg-[#465032] hover:text-white"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {canPromptInstall
                ? 'Instalar App Farofa Suburbana no Celular'
                : 'Adicionar App à Tela Inicial'}
            </span>
          </button>

          {installFeedback && (
            <div className="mt-2 flex items-start gap-2 rounded-[14px] bg-[#F8F1E7] p-2.5 text-xs text-[#2D1C15]">
              {installFeedback.includes('sucesso') ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#465032] mt-0.5" />
              ) : (
                <Info className="h-4 w-4 shrink-0 text-[#4F362B] mt-0.5" />
              )}
              <p className="font-brand-sans leading-snug">{installFeedback}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

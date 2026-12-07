import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Feather, Moon, Settings, Sun, Type, Volume2, VolumeX, X } from 'lucide-react';
import type { EconomyMode } from '../hooks/useEconomyMode';
import {
  type AppThemeMode,
  resolveEffectiveAppTheme,
} from '../utils/appTheme';
import { EconomyPwaBar } from './EconomyPwaBar';
import {
  getVoiceSpeed,
  setVoiceSpeed,
  stopMineiraSpeech,
  VoiceSpeedMode,
} from '../services/voiceService';
import { lockBodyScroll } from '../utils/bodyScrollLock';

type SettingsTabId = 'economia' | 'audio' | 'leitura';
export type FontScaleMode = 'normal' | 'large';

const FONT_SCALE_STORAGE_KEY = 'farofa_font_scale_v1';

export function readSavedFontScale(): FontScaleMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    return window.localStorage.getItem(FONT_SCALE_STORAGE_KEY) === 'large'
      ? 'large'
      : 'normal';
  } catch {
    return 'normal';
  }
}

export function applyFontScale(scale: FontScaleMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-font-scale', scale);
  try {
    window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, scale);
  } catch {
    // Ignore restricted storage
  }
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  economyMode: EconomyMode;
  onChangeEconomyMode: (mode: EconomyMode) => void;
  isOnline: boolean;
  isStandalone: boolean;
  canPromptInstall: boolean;
  onInstallPwaClick: () => Promise<'installed' | 'dismissed' | 'ios-guide'>;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  onToggleVoice: () => void;
  onToggleSound: () => void;
  fontScale: FontScaleMode;
  onChangeFontScale: (scale: FontScaleMode) => void;
  appTheme: AppThemeMode;
  onChangeAppTheme: (theme: AppThemeMode) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  economyMode,
  onChangeEconomyMode,
  isOnline,
  isStandalone,
  canPromptInstall,
  onInstallPwaClick,
  voiceEnabled,
  soundEnabled,
  onToggleVoice,
  onToggleSound,
  fontScale,
  onChangeFontScale,
  appTheme,
  onChangeAppTheme,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTabId>('economia');
  const [voiceSpeed, setVoiceSpeedState] = useState<VoiceSpeedMode>(() => getVoiceSpeed());

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSelectSpeed = (mode: VoiceSpeedMode) => {
    setVoiceSpeedState(mode);
    setVoiceSpeed(mode);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1C15]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações do aplicativo"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] max-h-[88vh] overflow-y-auto rounded-[20px] border border-[#2D1C15]/12 bg-[#FFFFFF] shadow-[0_20px_50px_rgba(45,28,21,0.22)] animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2D1C15]/10 bg-[#FDF7ED] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] bg-[#2D1C15] text-[#F0B41E]">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-brand-impact text-lg tracking-wider text-[#2D1C15] uppercase leading-none">
                Configurações
              </h2>
              <p className="mt-1 font-brand-sans text-xs font-medium text-[#6B4D3E]">
                Economia, som e conforto de leitura
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(() => {
              const isNightActive = resolveEffectiveAppTheme(appTheme) === 'dark';
              return (
                <button
                  type="button"
                  onClick={() => onChangeAppTheme(isNightActive ? 'light' : 'dark')}
                  aria-pressed={isNightActive}
                  aria-label={
                    isNightActive
                      ? 'Desativar modo noturno'
                      : 'Ativar modo noturno'
                  }
                  title={
                    appTheme === 'auto'
                      ? 'Modo Automático (18h–6h) · Toque para alternar'
                      : isNightActive
                        ? 'Modo Claro'
                        : 'Modo Noturno'
                  }
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center bg-transparent border-0 text-[#2D1C15] transition-colors hover:bg-[#2D1C15]/8 active:scale-95"
                >
                  {isNightActive ? (
                    <Sun className="h-5 w-5 text-[#F0B41E]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-5 w-5 text-[#3E482A]" aria-hidden="true" />
                  )}
                </button>
              );
            })()}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar configurações"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center bg-transparent border-0 text-[#2D1C15] transition-colors hover:bg-[#2D1C15]/8 active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs: Economia · Som · Leitura */}
        <div className="px-5 pt-4">
          <div
            role="tablist"
            aria-label="Abas de configuração"
            className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'economia'}
              onClick={() => setActiveTab('economia')}
              className={`min-h-[38px] px-2 py-1.5 rounded-[9px] font-brand-sans text-[11px] font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'economia'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                  : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <Feather className={`h-3.5 w-3.5 shrink-0 ${activeTab === 'economia' ? 'text-[#3E482A]' : ''}`} aria-hidden="true" />
              <span>Economia</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audio'}
              onClick={() => setActiveTab('audio')}
              className={`min-h-[38px] px-2 py-1.5 rounded-[9px] font-brand-sans text-[11px] font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'audio'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                  : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              {voiceEnabled || soundEnabled ? (
                <Volume2 className={`h-3.5 w-3.5 shrink-0 ${activeTab === 'audio' ? 'text-[#3E482A]' : ''}`} aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>Som</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'leitura'}
              onClick={() => setActiveTab('leitura')}
              className={`min-h-[38px] px-2 py-1.5 rounded-[9px] font-brand-sans text-[11px] font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'leitura'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                  : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <Type className={`h-3.5 w-3.5 shrink-0 ${activeTab === 'leitura' ? 'text-[#3E482A]' : ''}`} aria-hidden="true" />
              <span>Leitura</span>
            </button>
          </div>
        </div>

        {/* Tab Panel Content */}
        <div className="p-5">
          {activeTab === 'economia' && (
            <EconomyPwaBar
              mode={economyMode}
              onChangeMode={onChangeEconomyMode}
              isOnline={isOnline}
              isStandalone={isStandalone}
              canPromptInstall={canPromptInstall}
              onInstallClick={onInstallPwaClick}
            />
          )}

          {activeTab === 'audio' && (
            <div className="space-y-3">
              {/* Voice Narration Toggle */}
              <div className="rounded-[14px] border border-[#2D1C15]/10 bg-[#FDF7ED] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-brand-sans text-sm font-bold text-[#2D1C15]">
                    Voz de Acessibilidade
                  </p>
                  <p className="mt-0.5 font-brand-sans text-xs text-[#6B4D3E]">
                    Voz neutra gratuita do celular: lê o alimento escolhido e o próximo passo de forma breve.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={voiceEnabled}
                  onClick={() => {
                    if (voiceEnabled) stopMineiraSpeech();
                    onToggleVoice();
                  }}
                  className={`min-h-[36px] min-w-[78px] shrink-0 px-3 rounded-[9px] font-brand-sans text-[11px] font-bold uppercase tracking-wide transition-colors ${
                    voiceEnabled
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#4F362B] hover:bg-[#F4ECE1]'
                  }`}
                >
                  {voiceEnabled ? 'Ligado' : 'Off'}
                </button>
              </div>

              {/* UI Sound Effects Toggle */}
              <div className="rounded-[14px] border border-[#2D1C15]/10 bg-[#FDF7ED] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-brand-sans text-sm font-bold text-[#2D1C15]">
                    Efeitos Sonoros
                  </p>
                  <p className="mt-0.5 font-brand-sans text-xs text-[#6B4D3E]">
                    Toques suaves de confirmação ao avançar etapas.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  onClick={onToggleSound}
                  className={`min-h-[36px] min-w-[78px] shrink-0 px-3 rounded-[9px] font-brand-sans text-[11px] font-bold uppercase tracking-wide transition-colors ${
                    soundEnabled
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#4F362B] hover:bg-[#F4ECE1]'
                  }`}
                >
                  {soundEnabled ? 'Ligado' : 'Off'}
                </button>
              </div>

              {/* Voice Speed Selector */}
              <div className="rounded-[14px] border border-[#2D1C15]/10 bg-[#FDF7ED] p-3.5 space-y-2">
                <p className="font-brand-sans text-sm font-bold text-[#2D1C15]">
                  Ritmo da Voz
                </p>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-[11px] bg-[#EFE6D8] border border-[#2D1C15]/8">
                  <button
                    type="button"
                    aria-pressed={voiceSpeed === 'normal'}
                    onClick={() => handleSelectSpeed('normal')}
                    className={`min-h-[36px] rounded-[8px] font-brand-sans text-xs font-bold tracking-wide transition-all ${
                      voiceSpeed === 'normal'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    aria-pressed={voiceSpeed === 'slow'}
                    onClick={() => handleSelectSpeed('slow')}
                    className={`min-h-[36px] rounded-[8px] font-brand-sans text-xs font-bold tracking-wide transition-all ${
                      voiceSpeed === 'slow'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    Mais devagar
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leitura' && (
            <div className="space-y-3">
              {/* App-Wide Night Mode (Modo Noturno) */}
              <div className="rounded-[14px] border border-[#2D1C15]/10 bg-[#FDF7ED] p-3.5 space-y-2.5">
                <div>
                  <p className="font-brand-sans text-sm font-bold text-[#2D1C15]">
                    Modo de Exibição
                  </p>
                  <p className="mt-0.5 font-brand-sans text-xs text-[#6B4D3E]">
                    Escurece as telas à noite para dar mais conforto aos olhos.
                  </p>
                </div>

                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-[11px] bg-[#EFE6D8] border border-[#2D1C15]/8"
                  role="radiogroup"
                  aria-label="Aparência do aplicativo"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={appTheme === 'light'}
                    onClick={() => onChangeAppTheme('light')}
                    className={`min-h-[38px] rounded-[8px] px-2 py-1.5 flex items-center justify-center gap-1.5 font-brand-sans text-[11px] font-bold transition-all ${
                      appTheme === 'light'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <Sun className={`h-3.5 w-3.5 shrink-0 ${appTheme === 'light' ? 'text-[#3E482A]' : ''}`} aria-hidden="true" />
                    <span>Claro</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={appTheme === 'auto'}
                    onClick={() => onChangeAppTheme('auto')}
                    className={`min-h-[38px] rounded-[8px] px-2 py-1.5 flex items-center justify-center gap-1 font-brand-sans text-[11px] font-bold transition-all ${
                      appTheme === 'auto'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <Clock className={`h-3.5 w-3.5 shrink-0 ${appTheme === 'auto' ? 'text-[#3E482A]' : ''}`} aria-hidden="true" />
                    <span>18h–6h</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={appTheme === 'dark'}
                    onClick={() => onChangeAppTheme('dark')}
                    className={`min-h-[38px] rounded-[8px] px-2 py-1.5 flex items-center justify-center gap-1.5 font-brand-sans text-[11px] font-bold transition-all ${
                      appTheme === 'dark'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <Moon className={`h-3.5 w-3.5 shrink-0 ${appTheme === 'dark' ? 'text-[#3E482A]' : ''}`} aria-hidden="true" />
                    <span>Noturno</span>
                  </button>
                </div>
              </div>

              <div className="rounded-[14px] border border-[#2D1C15]/10 bg-[#FDF7ED] p-3.5 space-y-2.5">
                <div>
                  <p className="font-brand-sans text-sm font-bold text-[#2D1C15]">
                    Tamanho da Fonte
                  </p>
                  <p className="mt-0.5 font-brand-sans text-xs text-[#6B4D3E]">
                    Escolha o tamanho ideal para ler o cardápio com conforto.
                  </p>
                </div>

                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-[11px] bg-[#EFE6D8] border border-[#2D1C15]/8"
                  role="radiogroup"
                  aria-label="Tamanho da fonte"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fontScale === 'normal'}
                    onClick={() => onChangeFontScale('normal')}
                    className={`min-h-[42px] rounded-[8px] px-3 py-1.5 text-center transition-all ${
                      fontScale === 'normal'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <span className="block font-brand-sans text-xs font-bold">Aa Padrão</span>
                    <span className="block font-brand-sans text-[10px] text-[#6B4D3E]">
                      Equilíbrio editorial
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={fontScale === 'large'}
                    onClick={() => onChangeFontScale('large')}
                    className={`min-h-[42px] rounded-[8px] px-3 py-1.5 text-center transition-all ${
                      fontScale === 'large'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <span className="block font-brand-sans text-sm font-bold">Aa Grande</span>
                    <span className="block font-brand-sans text-[10px] text-[#6B4D3E]">
                      Leitura ampliada
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  Clock,
  HandHelping,
  MessageCircle,
  Moon,
  Settings,
  Share2,
  Sun,
  Type,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { EconomyMode } from '../hooks/useEconomyMode';
import type { AppThemeMode } from '../utils/appTheme';
import { AlmondBlossomIcon } from './AlmondBlossomIcon';
import { CustomerSplitBillCalculator } from './CustomerSplitBillCalculator';
import { ScreenId } from '../types/order';
import { CheckoutStepId } from './screens/CheckoutAndOrders';
import {
  getFriendlyStepGuidance,
  STATIC_ASSISTANT_GUIDANCE_CATALOG,
} from '../data/assistantGuidance';
import {
  getVoiceSpeed,
  isVoiceChannelEnabled,
  prewarmMineiraPhrases,
  setVoiceSpeed,
  speakConfiguredSlot,
  speakMineira,
  stopMineiraSpeech,
  VoiceSpeedMode,
} from '../services/voiceService';
import { isStoreOpenNowInRio } from '../data/siteCms';
import { normalizeWhatsappDigitsForWaMe } from '../data/catalog';

const HELP_HINT_SEEN_KEY = 'farofa_help_hint_seen_v1';

interface MineiraAssistantProps {
  screen: ScreenId;
  checkoutStep: CheckoutStepId;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  pratoDoDiaSummary: string;
  showVoiceControls?: boolean;
  onOpenSettings?: () => void;
  settingsActive?: boolean;
  onOpenLocais?: () => void;
  locaisActive?: boolean;
  economyMode?: EconomyMode;
  isOnline?: boolean;
  storeName?: string;
  whatsappDigits?: string;
  instagramHandle?: string;
  onOpenFavorites?: () => void;
  favoritesActive?: boolean;
  hasBirthdayHighlight?: boolean;
  onOpenShare?: () => void;
  shareActive?: boolean;
  fontScale?: 'normal' | 'large';
  onToggleFontScale?: () => void;
  appTheme?: AppThemeMode;
  onChangeAppTheme?: (theme: AppThemeMode) => void;
  cartSubtotal?: number;
}

export const MineiraAssistant: React.FC<MineiraAssistantProps> = ({
  screen,
  checkoutStep,
  voiceEnabled,
  onToggleVoice,
  soundEnabled = false,
  onToggleSound,
  pratoDoDiaSummary,
  showVoiceControls = true,
  onOpenSettings,
  settingsActive = false,
  economyMode = 'standard',
  isOnline = true,
  storeName = 'Farofa Suburbana',
  whatsappDigits,
  onOpenFavorites,
  favoritesActive = false,
  hasBirthdayHighlight = false,
  onOpenShare,
  shareActive = false,
  fontScale = 'normal',
  onToggleFontScale,
  appTheme,
  onChangeAppTheme,
  cartSubtotal = 0,
}) => {
  const [open, setOpen] = useState(false);
  const [showSplitCalc, setShowSplitCalc] = useState(false);
  const [voiceSpeed, setVoiceSpeedState] = useState<VoiceSpeedMode>(() => getVoiceSpeed());
  const [showFirstVisitHint, setShowFirstVisitHint] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return !window.localStorage.getItem(HELP_HINT_SEEN_KEY);
    } catch {
      return false;
    }
  });
  const [isStoreOpenNow, setIsStoreOpenNow] = useState<boolean>(() => isStoreOpenNowInRio());

  useEffect(() => {
    if (!showFirstVisitHint) return;
    try {
      window.localStorage.setItem(HELP_HINT_SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => setShowFirstVisitHint(false), 3200);
    return () => window.clearTimeout(timer);
  }, [showFirstVisitHint]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsStoreOpenNow(isStoreOpenNowInRio());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const guidance = useMemo(
    () => getFriendlyStepGuidance(screen, checkoutStep, pratoDoDiaSummary),
    [screen, checkoutStep, pratoDoDiaSummary]
  );

  // Pre-warm all static guidance phrases locally (zero API quota consumption)
  useEffect(() => {
    if (!voiceEnabled && !open) return;
    prewarmMineiraPhrases([
      guidance.speech,
      ...STATIC_ASSISTANT_GUIDANCE_CATALOG.slice(0, 6).map((item) => item.speech),
    ]);
  }, [voiceEnabled, open, guidance.speech]);

  const handleSpeakGuidance = (speedOverride?: VoiceSpeedMode) => {
    if (!isVoiceChannelEnabled('vitrine')) return;
    if (screen === 'presentation' || screen === 'menu_main') {
      void speakConfiguredSlot('vitrine_boas_vindas', guidance.speech, {
        speed: speedOverride ?? voiceSpeed,
      });
      return;
    }
    void speakMineira(guidance.speech, {
      enabled: true,
      speed: speedOverride ?? voiceSpeed,
      channel: 'vitrine',
    });
  };

  const handleSelectSpeed = (mode: VoiceSpeedMode) => {
    setVoiceSpeedState(mode);
    setVoiceSpeed(mode);
    handleSpeakGuidance(mode);
  };

  const safeWaDigits = normalizeWhatsappDigitsForWaMe(whatsappDigits);
  const whatsappUrl = safeWaDigits
    ? `https://wa.me/${safeWaDigits}?text=${encodeURIComponent(
        `Olá! Gostaria de falar com a equipe da ${storeName}.`
      )}`
    : null;

  return (
    <div className="mb-3 relative">
      {/* 3 Balanced Icon-Only Utility Actions Below Header */}
      <div className="pb-2 border-b border-[#2D1C15]/10">
        <div className="grid grid-cols-3 gap-1 md:max-w-[360px] md:mx-auto">
          <button
            type="button"
            onClick={() => {
              setShowFirstVisitHint(false);
              setOpen((v) => !v);
            }}
            title={open ? 'Fechar Ajuda e Acessibilidade' : 'Ajuda e Acessibilidade'}
            aria-label={open ? 'Fechar Ajuda e Acessibilidade' : 'Abrir Ajuda e Acessibilidade'}
            className={`relative min-h-[42px] md:min-h-[38px] py-1.5 px-2 rounded-[6px] flex items-center justify-center transition-all active:scale-95 ${
              open
                ? 'bg-[#2D1C15] text-[#F0B41E] shadow-xs'
                : 'text-[#2D1C15] hover:bg-[#2D1C15]/6'
            }`}
          >
            <span className="relative inline-flex">
              <HandHelping className="w-[19px] h-[19px] md:w-[18px] md:h-[18px]" strokeWidth={1.9} aria-hidden="true" />
              {isStoreOpenNow && !open && (
                <span
                  title="Loja aberta agora (10h às 15h)"
                  aria-label="Loja aberta agora"
                  className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full bg-[#3E482A] ring-1 ring-[#FBF7F0]"
                />
              )}
            </span>
          </button>

          {onOpenFavorites && (
            <button
              type="button"
              onClick={onOpenFavorites}
              title="Favoritos e preferências"
              aria-label="Favoritos e preferências"
              className={`relative min-h-[42px] md:min-h-[38px] py-1.5 px-2 rounded-[6px] flex items-center justify-center transition-all active:scale-95 ${
                favoritesActive || hasBirthdayHighlight
                  ? 'bg-[#2D1C15] text-[#F0B41E] shadow-xs'
                  : 'text-[#2D1C15] hover:bg-[#2D1C15]/6'
              }`}
            >
              <span className="relative inline-flex">
                <AlmondBlossomIcon
                  className="w-[19px] h-[19px] md:w-[18px] md:h-[18px]"
                  filled={favoritesActive || hasBirthdayHighlight}
                />
                {hasBirthdayHighlight && (
                  <span
                    className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-[#F0B41E] ring-1 ring-[#FBF7F0]"
                    aria-hidden="true"
                  />
                )}
              </span>
            </button>
          )}

          {onOpenShare && (
            <button
              type="button"
              onClick={onOpenShare}
              title="Compartilhar cardápio"
              aria-label="Compartilhar cardápio"
              className={`min-h-[42px] md:min-h-[38px] py-1.5 px-2 rounded-[6px] flex items-center justify-center transition-all active:scale-95 ${
                shareActive
                  ? 'bg-[#2D1C15] text-[#F0B41E] shadow-xs'
                  : 'text-[#2D1C15] hover:bg-[#2D1C15]/6'
              }`}
            >
              <Share2 className="w-[19px] h-[19px] md:w-[18px] md:h-[18px]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Subtle 3-second first-visit hint pointing to Help (mãozinha) */}
      {showFirstVisitHint && !open && (
        <div
          role="status"
          className="mt-1 inline-flex items-center gap-1.5 bg-[#2D1C15]/92 text-[#FAF6EA] px-2.5 py-1 rounded-[3px] text-[11px] font-brand-sans font-medium shadow-sm animate-fade-slide-up"
        >
          <HandHelping className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" strokeWidth={2} />
          <span>Toque em Ajuda para orientação e acessibilidade</span>
        </div>
      )}

      {/* Soft Elevated Expandable Help & Accessibility Panel */}
      {open && (
        <div
          className="mt-2 md:max-w-2xl md:mx-auto bg-[#FFFFFF] border border-[#2D1C15]/8 rounded-[20px] p-4 shadow-[0_12px_30px_rgba(45,28,21,0.1)] space-y-3 animate-fade-slide-up"
          role="dialog"
          aria-label="Ajuda e Acessibilidade"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#F0B41E] text-[#2D1C15] flex items-center justify-center shrink-0">
                <HandHelping className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div>
                <h3 className="font-brand-sans font-extrabold text-xs sm:text-sm text-[#2D1C15] uppercase">
                  {guidance.title}
                </h3>
                <p className="font-brand-sans text-[11px] text-[#6B4D3E] font-medium">
                  Ajuda rápida e funções de acessibilidade
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar ajuda"
              className="w-8 h-8 rounded-full bg-[#F8F1E7] text-[#4F362B] flex items-center justify-center hover:bg-[#F5EDE3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-[#FDF7ED] rounded-2xl p-3 space-y-3">
            <p className="font-brand-sans text-xs sm:text-[13px] text-[#2D1C15] leading-relaxed font-medium">
              {guidance.tip}
            </p>

            {showVoiceControls && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleSpeakGuidance()}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-[9px] bg-[#3E482A] text-[#FAF6EA] font-brand-sans font-semibold text-xs uppercase tracking-wide inline-flex items-center gap-1.5 hover:bg-[#4B5734] active:scale-[0.985] transition-all"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Ouvir Passo</span>
                </button>

                {/* Accessible Two-Option Voice Speed Selector */}
                <div
                  className="flex items-center gap-2"
                  role="group"
                  aria-label="Velocidade da voz"
                >
                  <span className="font-brand-sans text-[11px] font-semibold text-[#4F362B]">
                    Ritmo:
                  </span>
                  <div className="inline-flex items-center bg-[#EFE6D8] border border-[#2D1C15]/8 rounded-[9px] p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleSelectSpeed('normal')}
                      aria-pressed={voiceSpeed === 'normal'}
                      className={`min-h-[28px] px-2.5 py-1 rounded-[7px] font-brand-sans text-[11px] font-bold transition-all ${
                        voiceSpeed === 'normal'
                          ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                          : 'text-[#4F362B] hover:text-[#2D1C15]'
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSpeed('slow')}
                      aria-pressed={voiceSpeed === 'slow'}
                      className={`min-h-[28px] px-2.5 py-1 rounded-[7px] font-brand-sans text-[11px] font-bold transition-all ${
                        voiceSpeed === 'slow'
                          ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                          : 'text-[#4F362B] hover:text-[#2D1C15]'
                      }`}
                    >
                      Devagar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer Split-Bill-Only Calculator (Dividir / Separar Valores) */}
          <div className="space-y-2 pt-0.5">
            <button
              type="button"
              onClick={() => setShowSplitCalc((prev) => !prev)}
              aria-expanded={showSplitCalc}
              className={`w-full min-h-[46px] px-3.5 py-2 rounded-[12px] border flex items-center justify-between gap-2 text-left transition-colors ${
                showSplitCalc
                  ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#2D1C15]'
                  : 'bg-[#FAF6EA] hover:bg-[#F5EDE3] text-[#2D1C15] border-[#2D1C15]/12'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Calculator className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span className="flex flex-col min-w-0">
                  <span className="font-brand-sans font-bold text-xs uppercase tracking-wider text-[#2D1C15]">
                    Separar / Dividir Conta
                  </span>
                  <span className="font-brand-sans text-[11px] font-medium text-[#6B4D3E]">
                    Rachar por pessoa ou forma de pagamento
                  </span>
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#4F362B] shrink-0 transition-transform ${
                  showSplitCalc ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showSplitCalc && (
              <CustomerSplitBillCalculator
                cartSubtotal={cartSubtotal}
                storeName={storeName}
              />
            )}
          </div>

          {/* Dedicated Accessibility Controls Block inside Ajuda */}
          <div className="space-y-2 pt-0.5">
            <p className="font-brand-sans text-[10px] font-extrabold uppercase tracking-wider text-[#6B4D3E] px-1">
              Acessibilidade
            </p>

            {showVoiceControls && (
              <button
                type="button"
                onClick={() => {
                  if (voiceEnabled) {
                    stopMineiraSpeech();
                  } else {
                    handleSpeakGuidance();
                  }
                  onToggleVoice();
                }}
                aria-pressed={voiceEnabled}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-[12px] border flex items-center justify-between gap-2 text-left transition-colors ${
                  voiceEnabled
                    ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#2D1C15]'
                    : 'bg-[#FAF6EA] hover:bg-[#F5EDE3] text-[#2D1C15] border-[#2D1C15]/12'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-brand-sans font-bold text-xs uppercase tracking-wider">
                  {voiceEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#3E482A] shrink-0" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                  )}
                  <span>Narração por Voz</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-brand-sans font-bold uppercase tracking-wider ${
                    voiceEnabled
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] text-[#6B4D3E] border border-[#2D1C15]/12'
                  }`}
                >
                  {voiceEnabled ? 'Ligada' : 'Desligada'}
                </span>
              </button>
            )}

            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-[12px] border flex items-center justify-between gap-2 text-left transition-colors ${
                  soundEnabled
                    ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#2D1C15]'
                    : 'bg-[#FAF6EA] hover:bg-[#F5EDE3] text-[#2D1C15] border-[#2D1C15]/12'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-brand-sans font-bold text-xs uppercase tracking-wider">
                  {soundEnabled ? (
                    <Volume1 className="w-4 h-4 text-[#3E482A] shrink-0" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                  )}
                  <span>Efeitos Sonoros</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-brand-sans font-bold uppercase tracking-wider ${
                    soundEnabled
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] text-[#6B4D3E] border border-[#2D1C15]/12'
                  }`}
                >
                  {soundEnabled ? 'Ligados' : 'Desligados'}
                </span>
              </button>
            )}

            {onToggleFontScale && (
              <button
                type="button"
                onClick={onToggleFontScale}
                aria-pressed={fontScale === 'large'}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-[12px] border flex items-center justify-between gap-2 text-left transition-colors ${
                  fontScale === 'large'
                    ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#2D1C15]'
                    : 'bg-[#FAF6EA] hover:bg-[#F5EDE3] text-[#2D1C15] border-[#2D1C15]/12'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-brand-sans font-bold text-xs uppercase tracking-wider">
                  <Type className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span>Fonte Grande (112,5%)</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-brand-sans font-bold uppercase tracking-wider ${
                    fontScale === 'large'
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] text-[#6B4D3E] border border-[#2D1C15]/12'
                  }`}
                >
                  {fontScale === 'large' ? 'Ativa' : 'Normal'}
                </span>
              </button>
            )}

            {appTheme && onChangeAppTheme && (
              <div className="rounded-[12px] border border-[#2D1C15]/10 bg-[#FAF6EA] p-2.5 space-y-1.5">
                <span className="block font-brand-sans text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] px-0.5">
                  Modo de Exibição
                </span>
                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#EFE6D8] border border-[#2D1C15]/8"
                  role="radiogroup"
                  aria-label="Modo de exibição"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={appTheme === 'light'}
                    onClick={() => onChangeAppTheme('light')}
                    className={`min-h-[34px] px-2 py-1 rounded-[7px] font-brand-sans text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                      appTheme === 'light'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <Sun className={`w-3.5 h-3.5 shrink-0 ${appTheme === 'light' ? 'text-[#3E482A]' : ''}`} />
                    <span>Claro</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={appTheme === 'auto'}
                    onClick={() => onChangeAppTheme('auto')}
                    className={`min-h-[34px] px-2 py-1 rounded-[7px] font-brand-sans text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all ${
                      appTheme === 'auto'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <Clock className={`w-3.5 h-3.5 shrink-0 ${appTheme === 'auto' ? 'text-[#3E482A]' : ''}`} />
                    <span>18h–6h</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={appTheme === 'dark'}
                    onClick={() => onChangeAppTheme('dark')}
                    className={`min-h-[34px] px-2 py-1 rounded-[7px] font-brand-sans text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                      appTheme === 'dark'
                        ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                        : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
                    }`}
                  >
                    <Moon className={`w-3.5 h-3.5 shrink-0 ${appTheme === 'dark' ? 'text-[#3E482A]' : ''}`} />
                    <span>Noturno</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* App Preferences & Direct Support */}
          <div className="space-y-2 pt-1 border-t border-[#2D1C15]/10">
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenSettings();
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-[12px] border flex items-center justify-between gap-2 text-left transition-colors ${
                  settingsActive
                    ? 'bg-[#2D1C15] text-[#FDF7ED] border-[#2D1C15]'
                    : 'bg-[#FAF6EA] hover:bg-[#F5EDE3] text-[#2D1C15] border-[#2D1C15]/12'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-brand-sans font-bold text-xs uppercase tracking-wider">
                  <Settings className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span>Mais Configurações</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-brand-sans text-[11px] font-medium text-[#6B4D3E]">
                  {(economyMode !== 'standard' || !isOnline) && (
                    <span
                      className="h-2 w-2 rounded-full bg-[#F0B41E] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>Economia &amp; App</span>
                </span>
              </button>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[12px] border border-[#3E482A]/25 bg-[#EAEFE2] hover:brightness-95 text-[#2D1C15] flex items-center justify-between gap-2 transition-colors"
              >
                <span className="inline-flex items-center gap-2 font-brand-sans font-bold text-xs uppercase tracking-wider text-[#3E482A]">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Falar no WhatsApp</span>
                </span>
                <span className="font-brand-sans text-[11px] font-medium text-[#4F362B]">
                  Atendimento direto
                </span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

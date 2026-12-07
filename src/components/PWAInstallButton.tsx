import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { lockBodyScroll } from '../utils/bodyScrollLock';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  useEffect(() => {
    if (!showInstallGuide) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowInstallGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showInstallGuide]);

  if (isInstalled) {
    return null;
  }

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowInstallGuide(true);
      }
      return;
    }
    setShowInstallGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleTriggerInstall()}
        className="w-full min-h-[44px] px-4 py-2.5 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] border border-[#F0B41E]/45 text-[#FAF6EA] font-brand-sans font-bold text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
      >
        {isInstallable ? (
          <Download className="w-4 h-4 text-[#F0B41E] shrink-0" />
        ) : (
          <Smartphone className="w-4 h-4 text-[#F0B41E] shrink-0" />
        )}
        <span>
          {isInstallable
            ? 'Instalar App na Tela Inicial'
            : isIOS
              ? 'Instalar App no iPhone'
              : 'Adicionar App ao Celular'}
        </span>
      </button>

      {showInstallGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] bg-[#2D1C15]/70 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            onClick={() => setShowInstallGuide(false)}
          >
            <div
              className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#FFFFFF] text-[#2D1C15] rounded-xl border border-[#2D1C15]/15 shadow-[0_24px_60px_rgba(45,28,21,0.28)] overflow-hidden font-brand-sans"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 bg-[#2D1C15] px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/pwa-192x192.png?v=oficial4"
                    alt="Ícone Farofa Suburbana"
                    className="w-9 h-9 rounded-lg border border-[#F0B41E]/40 shrink-0 bg-[#FAF6EA]"
                  />
                  <div className="min-w-0">
                    <h3
                      id="pwa-install-guide-title"
                      className="font-bold text-xs sm:text-sm tracking-wide text-[#FAF6EA] uppercase truncate"
                    >
                      Instalar Farofa Suburbana
                    </h3>
                    <p className="text-[11px] text-[#F0B41E] truncate">
                      Ícone com nossa logo direto na tela inicial
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  aria-label="Fechar instruções de instalação"
                  className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA]/10 hover:bg-[#FAF6EA]/20 text-[#FAF6EA] flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-[#FBF7F0] space-y-4 text-left">
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png?v=oficial4"
                    alt="Prévia do ícone na tela inicial"
                    className="w-12 h-12 rounded-xl border border-[#2D1C15]/15 shrink-0 bg-[#FAF6EA]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#2D1C15]">
                      Funciona como aplicativo real (Grátis)
                    </p>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
                      Abre em tela cheia sem barra de navegador, carrega rápido e guarda o cardápio mesmo em sinal fraco.
                    </p>
                  </div>
                </div>

                {isIOS ? (
                  <ol className="space-y-2.5 text-xs sm:text-sm text-[#4F362B]">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Abra este link no navegador <strong className="text-[#2D1C15]">Safari</strong> e toque em{' '}
                        <strong className="text-[#2D1C15] inline-flex items-center gap-1">
                          Compartilhar <Share className="w-3.5 h-3.5 inline text-[#3E482A]" />
                        </strong>{' '}
                        na barra inferior.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Role a lista para baixo e toque em{' '}
                        <strong className="text-[#2D1C15]">Adicionar à Tela de Início</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        Confirme tocando em <strong className="text-[#2D1C15]">Adicionar</strong> — a logo Farofa Suburbana já aparece junto aos seus apps.
                      </span>
                    </li>
                  </ol>
                ) : (
                  <ol className="space-y-2.5 text-xs sm:text-sm text-[#4F362B]">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Abra a loja no <strong className="text-[#2D1C15]">Google Chrome</strong> (se estiver dentro do WhatsApp, toque em <em>Abrir no navegador</em> primeiro).
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Toque nos{' '}
                        <strong className="text-[#2D1C15] inline-flex items-center gap-0.5">
                          3 pontinhos <MoreVertical className="w-3.5 h-3.5 inline text-[#3E482A]" />
                        </strong>{' '}
                        no canto superior direito do Chrome.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        Toque em <strong className="text-[#2D1C15]">Instalar aplicativo</strong> ou{' '}
                        <strong className="text-[#2D1C15]">Adicionar à tela inicial</strong> e confirme.
                      </span>
                    </li>
                  </ol>
                )}

                {isInIframe && (
                  <div className="bg-[#FFF9E6] border border-[#E8A60F]/45 rounded-lg px-3 py-2 text-[11px] text-[#5C3D18] leading-snug">
                    <strong>Dica:</strong> dentro de janelas embutidas (preview ou navegador interno do WhatsApp/Instagram), o Android bloqueia o botão de instalar. Abra o link oficial direto no <strong>Chrome</strong> ou <strong>Safari</strong> para instalar em 1 toque.
                  </div>
                )}

                <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-3 py-2 flex items-center gap-2 text-[11px] text-[#3E482A] font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Não ocupa memória de loja e atualiza automaticamente sempre que mudarmos o cardápio.</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  className="w-full min-h-[44px] rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

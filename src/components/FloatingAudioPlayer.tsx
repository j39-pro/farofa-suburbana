import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import {
  getNarrationState,
  NarrationState,
  pauseNarration,
  resumeNarration,
  stopMineiraSpeech,
  subscribeNarrationState,
} from '../services/voiceService';

interface FloatingAudioPlayerProps {
  /** Keeps the compact audio bar safely above mobile bottom navigation bars when present */
  liftAboveMobileNav?: boolean;
}

/**
 * Persistent, discreet, 1-line floating audio controller.
 * Appears automatically whenever any text/study/manual/custom narration is playing or paused,
 * and remains reachable across tab switches, scrolls, and open modals so the user can pause
 * or stop audio in 1 tap without hunting for where playback started.
 */
export const FloatingAudioPlayer: React.FC<FloatingAudioPlayerProps> = ({
  liftAboveMobileNav = false,
}) => {
  const [narration, setNarration] = useState<NarrationState>(() => getNarrationState());
  const [visibleForShortDirect, setVisibleForShortDirect] = useState(false);

  useEffect(() => {
    const unsub = subscribeNarrationState(setNarration);
    return unsub;
  }, []);

  const isActive = narration.status === 'playing' || narration.status === 'paused';
  const isShortDirectSpeech =
    narration.activeId === 'mineira-direct' && narration.totalChunks <= 1;

  // Avoid flashing the floating bar for 1-second button tap announcements,
  // while still revealing it if a spoken guidance lasts > 1.5s or has multiple chunks.
  useEffect(() => {
    if (!isActive || !isShortDirectSpeech) {
      setVisibleForShortDirect(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisibleForShortDirect(true);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isActive, isShortDirectSpeech, narration.activeId, narration.activeTitle]);

  const shouldShow = isActive && (!isShortDirectSpeech || visibleForShortDirect);

  if (!shouldShow) return null;

  const isPlaying = narration.status === 'playing';
  const displayTitle = (narration.activeTitle || 'Leitura em áudio').trim();

  return (
    <div
      role="region"
      aria-label="Controle do áudio em reprodução"
      className={`print:hidden fixed right-3 sm:right-5 z-[95] max-w-[calc(100vw-1.5rem)] animate-fade-slide-up ${
        liftAboveMobileNav ? 'bottom-[76px] md:bottom-5' : 'bottom-4 sm:bottom-5'
      }`}
    >
      <div className="flex items-center gap-2 bg-[#2D1C15] text-[#FAF6EA] border border-[#F0B41E]/40 rounded-[10px] pl-3 pr-2 py-1.5 shadow-[0_12px_30px_rgba(45,28,21,0.34)]">
        <Volume2
          className={`w-4 h-4 shrink-0 ${
            isPlaying ? 'text-[#F0B41E]' : 'text-[#FAF6EA]/60'
          }`}
          aria-hidden="true"
        />

        <div className="min-w-0 flex items-center gap-1.5 pr-1">
          <span className="font-brand-sans text-xs font-semibold text-[#FAF6EA] truncate max-w-[140px] sm:max-w-[210px]">
            {displayTitle}
          </span>
          {narration.totalChunks > 1 && (
            <span className="font-price tabular-nums text-[11px] text-[#F0B41E]/90 shrink-0">
              {narration.chunkIndex}/{narration.totalChunks}
            </span>
          )}
          {!isPlaying && (
            <span className="font-brand-sans text-[11px] text-[#FAF6EA]/70 shrink-0">
              · Pausado
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 border-l border-[#FAF6EA]/15 pl-1.5">
          <button
            type="button"
            onClick={() => (isPlaying ? pauseNarration() : resumeNarration())}
            aria-label={isPlaying ? 'Pausar áudio' : 'Continuar áudio'}
            title={isPlaying ? 'Pausar áudio' : 'Continuar áudio'}
            className="min-h-[36px] min-w-[36px] px-2 rounded-[6px] bg-[#FAF6EA]/10 hover:bg-[#FAF6EA]/18 text-[#FAF6EA] font-brand-sans text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Continuar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={stopMineiraSpeech}
            aria-label="Parar áudio"
            title="Parar áudio"
            className="min-h-[36px] px-2.5 rounded-[6px] bg-[#F0B41E] hover:bg-[#F4C344] text-[#2D1C15] font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
            <span>Parar</span>
          </button>
        </div>
      </div>
    </div>
  );
};

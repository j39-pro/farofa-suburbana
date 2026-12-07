import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import {
  getNarrationState,
  getVoicePreferences,
  isVoiceChannelEnabled,
  NarrationState,
  pauseNarration,
  resumeNarration,
  speakLongText,
  stopMineiraSpeech,
  subscribeNarrationState,
  subscribeVoicePreferences,
  VoiceChannelId,
} from '../services/voiceService';

interface NarrationControlProps {
  /** Unique identifier for this readable item/chapter/lesson */
  narrationId: string;
  /** Short readable title shown while narrating */
  title: string;
  /** Full text to read aloud (automatically chunked by sentence) */
  text: string;
  /** Granular channel toggle controlling visibility/availability */
  channel: VoiceChannelId;
  /** Optional custom button label when idle (defaults to "Ouvir") */
  label?: string;
  /** Compact icon-only button for tight storefront cards */
  compact?: boolean;
  /** Dark header variant (e.g. olive or dark espresso bar) */
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * Discreet, zero-capsule, on-demand audio narration control.
 * Automatically hides when the user disables its voice channel in the Voice Studio.
 */
export const NarrationControl: React.FC<NarrationControlProps> = ({
  narrationId,
  title,
  text,
  channel,
  label = 'Ouvir',
  compact = false,
  tone = 'light',
  className = '',
}) => {
  const [channelEnabled, setChannelEnabled] = useState<boolean>(() =>
    isVoiceChannelEnabled(channel)
  );
  const [narration, setNarration] = useState<NarrationState>(() => getNarrationState());

  useEffect(() => {
    const syncPrefs = () => {
      setChannelEnabled(isVoiceChannelEnabled(channel));
    };
    syncPrefs();
    const unsubPrefs = subscribeVoicePreferences(() => {
      const prefs = getVoicePreferences();
      setChannelEnabled(prefs.masterEnabled && prefs.channels[channel] !== false);
    });
    const unsubNarration = subscribeNarrationState(setNarration);
    return () => {
      unsubPrefs();
      unsubNarration();
    };
  }, [channel]);

  if (!channelEnabled || !text.trim()) return null;

  const isThisActive = narration.activeId === narrationId;
  const isPlaying = isThisActive && narration.status === 'playing';
  const isPaused = isThisActive && narration.status === 'paused';

  const baseTextClass =
    tone === 'dark'
      ? 'text-[#FAF6EA]/85 hover:text-[#F0B41E]'
      : 'text-[#3E482A] hover:text-[#2D1C15]';

  const stopTextClass =
    tone === 'dark'
      ? 'text-[#FAF6EA]/70 hover:text-[#F0B41E]'
      : 'text-[#6B4D3E] hover:text-[#2D1C15]';

  if (isPlaying || isPaused) {
    return (
      <div
        className={`inline-flex items-center gap-2 text-xs font-semibold ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => (isPlaying ? pauseNarration() : resumeNarration())}
          aria-label={isPlaying ? `Pausar leitura de ${title}` : `Continuar leitura de ${title}`}
          className={`min-h-[34px] px-1 bg-transparent inline-flex items-center gap-1 transition-colors ${baseTextClass}`}
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 shrink-0" />
              {!compact && <span>Pausar</span>}
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 shrink-0" />
              {!compact && <span>Continuar</span>}
            </>
          )}
        </button>

        {!compact && narration.totalChunks > 1 && (
          <span
            className={`font-price tabular-nums text-[10.5px] ${
              tone === 'dark' ? 'text-[#FAF6EA]/65' : 'text-[#6B4D3E]'
            }`}
          >
            {narration.chunkIndex}/{narration.totalChunks}
          </span>
        )}

        <button
          type="button"
          onClick={stopMineiraSpeech}
          aria-label={`Parar leitura de ${title}`}
          title="Parar leitura"
          className={`min-h-[34px] px-1 bg-transparent inline-flex items-center gap-1 transition-colors ${stopTextClass}`}
        >
          <Square className="w-3 h-3 fill-current shrink-0" />
          {!compact && <span>Parar</span>}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void speakLongText(text, {
          id: narrationId,
          title,
          channel,
        });
      }}
      aria-label={`${label}: ${title}`}
      title={`Ouvir ${title}`}
      className={`min-h-[34px] px-1 bg-transparent inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${baseTextClass} ${className}`}
    >
      <Volume2 className="w-3.5 h-3.5 shrink-0" />
      {!compact && <span>{label}</span>}
    </button>
  );
};

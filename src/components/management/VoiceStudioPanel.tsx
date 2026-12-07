import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  addCustomVoiceSlot,
  deleteCustomAudioBlob,
  deleteCustomVoiceSlot,
  getCustomAudioBlob,
  getNarrationState,
  getVoicePreferences,
  getVoiceSlots,
  MAX_CUSTOM_AUDIO_BYTES,
  MAX_RECORDING_SECONDS,
  NarrationState,
  pauseNarration,
  resumeNarration,
  saveCustomAudioBlob,
  saveVoicePreferences,
  setVoiceChannelEnabled,
  speakConfiguredSlot,
  stopMineiraSpeech,
  subscribeNarrationState,
  subscribeVoicePreferences,
  subscribeVoiceSlots,
  updateVoiceSlot,
  VOICE_CHANNELS_CATALOG,
  VoiceChannelId,
  VoicePreferences,
  VoiceSlotConfig,
  VoiceSlotMode,
} from '../../services/voiceService';

interface VoiceStudioPanelProps {
  compact?: boolean;
}

const AREA_LABELS: Record<'vitrine' | 'operacao' | 'conhecimento', string> = {
  vitrine: 'Vitrine do Cliente',
  operacao: 'Operação ao Vivo',
  conhecimento: 'Estudos, Manuais & Erros',
};

function pickSupportedRecorderMime(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // ignore
    }
  }
  return '';
}

export const VoiceStudioPanel: React.FC<VoiceStudioPanelProps> = () => {
  const [prefs, setPrefs] = useState<VoicePreferences>(() => getVoicePreferences());
  const [slots, setSlots] = useState<VoiceSlotConfig[]>(() => getVoiceSlots());
  const [narration, setNarration] = useState<NarrationState>(() => getNarrationState());

  const [recordingSlotId, setRecordingSlotId] = useState<string | null>(null);
  const [recordingSec, setRecordingSec] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [showNewSlotForm, setShowNewSlotForm] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newChannel, setNewChannel] = useState<VoiceChannelId>('vitrine');
  const [newText, setNewText] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartedAtRef = useRef<number>(0);

  useEffect(() => {
    const unsubPrefs = subscribeVoicePreferences(setPrefs);
    const unsubSlots = subscribeVoiceSlots(setSlots);
    const unsubNarration = subscribeNarrationState(setNarration);
    return () => {
      unsubPrefs();
      unsubSlots();
      unsubNarration();
    };
  }, []);

  const cleanupRecorder = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    setRecordingSlotId(null);
    setRecordingSec(0);
  };

  useEffect(() => {
    return () => {
      cleanupRecorder();
    };
  }, []);

  const stopRecordingNow = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        cleanupRecorder();
      }
    } else {
      cleanupRecorder();
    }
  };

  const startRecordingForSlot = async (slotId: string) => {
    setFeedback(null);
    if (recordingSlotId) {
      stopRecordingNow();
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setFeedback({
        ok: false,
        text: 'Este navegador não suporta gravação direta pelo microfone. Use o botão "Subir arquivo" para enviar um áudio gravado no celular.',
      });
      return;
    }

    stopMineiraSpeech();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = pickSupportedRecorderMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;
      recordStartedAtRef.current = Date.now();
      setRecordingSlotId(slotId);
      setRecordingSec(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartedAtRef.current) / 1000)
        );
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        cleanupRecorder();

        if (blob.size < 200) {
          setFeedback({
            ok: false,
            text: 'Gravação muito curta ou sem som. Tente novamente falando perto do microfone.',
          });
          return;
        }

        const ext = finalMime.includes('mp4')
          ? 'm4a'
          : finalMime.includes('ogg')
            ? 'ogg'
            : 'webm';
        const res = await saveCustomAudioBlob(slotId, blob, {
          fileName: `gravacao-${slotId}.${ext}`,
          durationSec,
        });
        if (!res.ok) {
          setFeedback({ ok: false, text: res.error || 'Erro ao salvar gravação.' });
          return;
        }
        setFeedback({
          ok: true,
          text: `Áudio gravado (${durationSec}s) e ativado com sucesso. Toque em "Testar" para ouvir.`,
        });
      };

      recorder.start(250);
      recordTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordStartedAtRef.current) / 1000);
        setRecordingSec(elapsed);
        if (elapsed >= MAX_RECORDING_SECONDS) {
          stopRecordingNow();
        }
      }, 300);
    } catch {
      cleanupRecorder();
      setFeedback({
        ok: false,
        text: 'Microfone bloqueado ou não autorizado nesta janela. Libere o microfone no navegador (em aba própria) ou suba um arquivo de áudio pronto.',
      });
    }
  };

  const handleUploadAudioFile = async (slotId: string, file: File | null) => {
    setFeedback(null);
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|webm|m4a|aac)$/i.test(file.name)) {
      setFeedback({
        ok: false,
        text: 'Selecione um arquivo de áudio válido (MP3, WAV, OGG, M4A ou WebM).',
      });
      return;
    }
    if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
      setFeedback({
        ok: false,
        text: `Arquivo excede o limite leve de ${Math.round(
          MAX_CUSTOM_AUDIO_BYTES / 1024
        )} KB. Use um clipe curto (até ~25 segundos).`,
      });
      return;
    }

    const res = await saveCustomAudioBlob(slotId, file, {
      fileName: file.name,
    });
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error || 'Não foi possível carregar o arquivo.' });
      return;
    }
    setFeedback({
      ok: true,
      text: `Arquivo "${file.name}" salvo localmente e ativado para esta frase.`,
    });
  };

  const handleDownloadSlotAudio = async (slot: VoiceSlotConfig) => {
    const blob = await getCustomAudioBlob(slot.id);
    if (!blob) {
      setFeedback({ ok: false, text: 'Áudio não encontrado no armazenamento local.' });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = slot.audioFileName || `${slot.id}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCreateCustomSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    addCustomVoiceSlot({
      label: newLabel,
      channel: newChannel,
      customText: newText,
    });
    setNewLabel('');
    setNewText('');
    setShowNewSlotForm(false);
    setFeedback({
      ok: true,
      text: 'Nova frase adicionada. Agora você pode testar a voz, gravar ou subir um áudio para ela.',
    });
  };

  const activeChannelCount = VOICE_CHANNELS_CATALOG.filter(
    (c) => prefs.channels[c.id] !== false
  ).length;

  return (
    <div className="space-y-4 font-brand-sans text-[#2D1C15]">
      {/* 1. Master Controls Bar */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
              {prefs.masterEnabled ? (
                <Volume2 className="w-4 h-4 text-[#3E482A] shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#B45309] shrink-0" />
              )}
              <span>Central de Voz, Leitura e Áudios Próprios</span>
            </h3>
            <p className="text-xs text-[#6B4D3E] mt-0.5 leading-snug">
              Controle independente por área · voz gratuita do aparelho + gravações leves salvas no navegador (zero peso no build).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                saveVoicePreferences({ masterEnabled: !prefs.masterEnabled })
              }
              aria-pressed={prefs.masterEnabled}
              className={`min-h-[40px] px-3.5 rounded-[4px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                prefs.masterEnabled
                  ? 'bg-[#3E482A] text-[#FAF6EA] hover:bg-[#2F3720]'
                  : 'bg-[#FCEEE9] text-[#A83B1D] border border-[#C24D2C]/30 hover:bg-[#F7E0D8]'
              }`}
            >
              {prefs.masterEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-[#F0B41E]" />
                  <span>Voz Geral Ligada</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Tudo Silenciado</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Speed + Volume + Live Playing Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#2D1C15]/10">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#6B4D3E]">Ritmo da fala:</span>
            <div className="inline-flex rounded-[4px] border border-[#2D1C15]/15 overflow-hidden bg-[#FAF6EA]">
              <button
                type="button"
                onClick={() => saveVoicePreferences({ speed: 'normal' })}
                className={`min-h-[34px] px-3 text-xs font-semibold transition-colors ${
                  prefs.speed === 'normal'
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => saveVoicePreferences({ speed: 'slow' })}
                className={`min-h-[34px] px-3 text-xs font-semibold border-l border-[#2D1C15]/12 transition-colors ${
                  prefs.speed === 'slow'
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                Calma (Estudo / Idosos)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <label htmlFor="voice-master-volume" className="font-semibold text-[#6B4D3E] shrink-0">
              Volume:
            </label>
            <input
              id="voice-master-volume"
              type="range"
              min={20}
              max={100}
              step={5}
              value={Math.round(prefs.volume * 100)}
              onChange={(e) =>
                saveVoicePreferences({ volume: Number(e.target.value) / 100 })
              }
              className="flex-1 accent-[#3E482A]"
            />
            <span className="font-price tabular-nums font-bold text-[#2D1C15] w-10 text-right">
              {Math.round(prefs.volume * 100)}%
            </span>
          </div>
        </div>

        {/* Active Playback Status Strip */}
        {narration.status !== 'idle' && (
          <div className="bg-[#EEF5EC] border border-[#3E482A]/25 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#2D1C15] truncate">
              {narration.status === 'playing' ? 'Reproduzindo:' : 'Pausado:'}{' '}
              <strong className="text-[#3E482A]">{narration.activeTitle || 'Áudio'}</strong>
              {narration.totalChunks > 1 && (
                <span className="font-price text-[#6B4D3E] ml-1.5">
                  ({narration.chunkIndex}/{narration.totalChunks})
                </span>
              )}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  narration.status === 'playing' ? pauseNarration() : resumeNarration()
                }
                className="min-h-[32px] px-1.5 bg-transparent text-[#3E482A] hover:text-[#2D1C15] font-semibold inline-flex items-center gap-1"
              >
                {narration.status === 'playing' ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Continuar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={stopMineiraSpeech}
                className="min-h-[32px] px-1.5 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] font-semibold inline-flex items-center gap-1"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Parar</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.ok
              ? 'bg-[#EEF5EC] border-[#3E482A]/25 text-[#2D1C15]'
              : 'bg-[#FCEEE9] border-[#C24D2C]/30 text-[#862B12]'
          }`}
        >
          <span className="leading-snug">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
            className="min-h-[32px] min-w-[32px] bg-transparent text-current hover:opacity-70 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Granular Per-Element Toggles (9 Independent Switches) */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Ativar ou Desativar Cada Elemento da Voz ({activeChannelCount}/{VOICE_CHANNELS_CATALOG.length})
            </h4>
            <p className="text-[11px] text-[#6B4D3E]">
              Desligue livremente qualquer área — os botões de leitura e avisos obedecem na hora.
            </p>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={() =>
                saveVoicePreferences({
                  masterEnabled: true,
                  channels: Object.fromEntries(
                    VOICE_CHANNELS_CATALOG.map((c) => [c.id, true])
                  ) as Record<VoiceChannelId, boolean>,
                })
              }
              className="min-h-[32px] bg-transparent text-[#3E482A] hover:underline underline-offset-4 font-semibold"
            >
              Ligar todos
            </button>
            <span className="text-[#2D1C15]/25" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() =>
                saveVoicePreferences({
                  channels: Object.fromEntries(
                    VOICE_CHANNELS_CATALOG.map((c) => [c.id, false])
                  ) as Record<VoiceChannelId, boolean>,
                })
              }
              className="min-h-[32px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] font-semibold"
            >
              Desligar todos
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {(['vitrine', 'operacao', 'conhecimento'] as const).map((areaKey) => {
            const areaItems = VOICE_CHANNELS_CATALOG.filter((c) => c.area === areaKey);
            return (
              <div key={areaKey} className="space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  {AREA_LABELS[areaKey]}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {areaItems.map((ch) => {
                    const enabled = prefs.masterEnabled && prefs.channels[ch.id] !== false;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => {
                          if (!prefs.masterEnabled && !enabled) {
                            saveVoicePreferences({
                              masterEnabled: true,
                              channels: { ...prefs.channels, [ch.id]: true },
                            });
                          } else {
                            setVoiceChannelEnabled(ch.id, !prefs.channels[ch.id]);
                          }
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] border flex items-start justify-between gap-2.5 transition-colors ${
                          enabled
                            ? 'bg-[#EEF5EC] border-[#3E482A]/28 hover:bg-[#E2EDE0]'
                            : 'bg-[#FAF8F4] border-[#2D1C15]/10 hover:bg-[#F3EEE5] opacity-75'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2D1C15] leading-snug">
                            {ch.label}
                          </p>
                          <p className="text-[11px] text-[#59473A] leading-snug mt-0.5">
                            {ch.description}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider shrink-0 mt-0.5 ${
                            enabled ? 'text-[#3E482A]' : 'text-[#6B4D3E]'
                          }`}
                        >
                          {enabled ? 'Ativo' : 'Mudo'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Custom Phrases & Recorded/Uploaded Audio Studio */}
      <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Frases e Áudios Personalizados ({slots.length})
            </h4>
            <p className="text-[11px] text-[#6B4D3E]">
              Edite o texto falado, grave sua voz pelo microfone (até {MAX_RECORDING_SECONDS}s) ou suba um arquivo MP3/WAV/OGG/WebM leve.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewSlotForm((v) => !v)}
            className="min-h-[38px] px-3 rounded-[4px] bg-[#3E482A] hover:bg-[#2F3720] text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#F0B41E]" />
            <span>Nova frase ou áudio</span>
          </button>
        </div>

        {showNewSlotForm && (
          <form
            onSubmit={handleCreateCustomSlot}
            className="bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-lg p-3.5 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#4F362B] mb-1">
                  Nome do aviso ou situação
                </label>
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Ex: Promoção de Domingo / Fechamento"
                  className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs text-[#2D1C15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4F362B] mb-1">
                  Área vinculada
                </label>
                <select
                  value={newChannel}
                  onChange={(e) => setNewChannel(e.target.value as VoiceChannelId)}
                  className="w-full min-h-[40px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs text-[#2D1C15]"
                >
                  {VOICE_CHANNELS_CATALOG.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#4F362B] mb-1">
                Texto da frase (opcional se for gravar ou subir áudio)
              </label>
              <textarea
                rows={2}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Digite o que a voz automática deve falar..."
                className="w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs text-[#2D1C15]"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewSlotForm(false)}
                className="min-h-[36px] px-2 bg-transparent text-xs font-semibold text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[38px] px-4 rounded-[4px] bg-[#3E482A] text-[#FAF6EA] text-xs font-bold"
              >
                Criar frase
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          {slots.map((slot) => {
            const isRecordingThis = recordingSlotId === slot.id;
            const isPlayingThis =
              narration.status === 'playing' && narration.activeId === `slot:${slot.id}`;
            const channelMeta = VOICE_CHANNELS_CATALOG.find((c) => c.id === slot.channel);

            return (
              <article
                key={slot.id}
                className="rounded-lg border border-[#2D1C15]/12 bg-[#FCFBF8] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h5 className="text-xs sm:text-[13px] font-bold text-[#2D1C15] leading-snug">
                        {slot.label}
                      </h5>
                      {channelMeta && (
                        <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                          · {channelMeta.label}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
                      {slot.description}
                    </p>
                  </div>

                  {/* Mode selector: Texto / Áudio próprio / Mudo */}
                  <div className="inline-flex rounded-[4px] border border-[#2D1C15]/15 overflow-hidden bg-[#FFFFFF] shrink-0">
                    {(
                      [
                        { id: 'tts', label: 'Voz Texto' },
                        { id: 'audio', label: 'Áudio Próprio' },
                        { id: 'off', label: 'Desligado' },
                      ] as { id: VoiceSlotMode; label: string }[]
                    ).map((m, idx) => {
                      const active = slot.mode === m.id;
                      const disabled = m.id === 'audio' && !slot.hasAudio;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={disabled}
                          title={
                            disabled
                              ? 'Grave ou suba um arquivo primeiro para ativar Áudio Próprio'
                              : undefined
                          }
                          onClick={() => updateVoiceSlot(slot.id, { mode: m.id })}
                          className={`min-h-[34px] px-2.5 text-[11px] font-semibold transition-colors ${
                            idx > 0 ? 'border-l border-[#2D1C15]/12' : ''
                          } ${
                            active
                              ? 'bg-[#3E482A] text-[#FAF6EA]'
                              : 'text-[#2D1C15] hover:bg-[#F5EFE6] disabled:opacity-40'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Editable Phrase Text */}
                <div className="space-y-1">
                  <textarea
                    rows={2}
                    value={slot.customText || slot.defaultText}
                    onChange={(e) =>
                      updateVoiceSlot(slot.id, { customText: e.target.value })
                    }
                    aria-label={`Texto falado para ${slot.label}`}
                    className="w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15] leading-relaxed"
                  />
                </div>

                {/* Saved Custom Audio Info Strip */}
                {slot.hasAudio && (
                  <div className="bg-[#EEF5EC] border border-[#3E482A]/20 rounded-[4px] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#2D1C15] font-medium">
                      Áudio salvo:{' '}
                      <strong className="text-[#3E482A]">
                        {slot.audioFileName || 'gravacao.webm'}
                      </strong>
                      {slot.audioDurationSec ? ` · ${slot.audioDurationSec}s` : ''}
                      {slot.audioSizeKb ? ` · ${slot.audioSizeKb} KB` : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleDownloadSlotAudio(slot)}
                        className="text-[#3E482A] hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Baixar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCustomAudioBlob(slot.id)}
                        className="text-[#A83B1D] hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover áudio</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Controls: Testar · Gravar · Subir arquivo · Restaurar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlayingThis) {
                          stopMineiraSpeech();
                        } else {
                          void speakConfiguredSlot(slot.id, slot.defaultText, {
                            force: true,
                          });
                        }
                      }}
                      className="min-h-[36px] px-3 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:border-[#3E482A] text-xs font-semibold text-[#2D1C15] inline-flex items-center gap-1.5 transition-colors"
                    >
                      {isPlayingThis ? (
                        <>
                          <Square className="w-3 h-3 fill-current text-[#A83B1D]" />
                          <span>Parar</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-[#3E482A]" />
                          <span>Testar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void startRecordingForSlot(slot.id)}
                      className={`min-h-[36px] px-3 rounded-[4px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isRecordingThis
                          ? 'bg-[#A83B1D] text-[#FAF6EA]'
                          : 'bg-[#FAF6EA] border border-[#2D1C15]/16 hover:border-[#3E482A] text-[#2D1C15]'
                      }`}
                    >
                      {isRecordingThis ? (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          <span>
                            Parar ({recordingSec}s / {MAX_RECORDING_SECONDS}s)
                          </span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5 text-[#3E482A]" />
                          <span>Gravar voz</span>
                        </>
                      )}
                    </button>

                    <label className="min-h-[36px] px-3 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:border-[#3E482A] text-xs font-semibold text-[#2D1C15] inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Subir arquivo</span>
                      <input
                        type="file"
                        accept="audio/*,.mp3,.wav,.ogg,.webm,.m4a"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          void handleUploadAudioFile(slot.id, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {slot.customText && slot.customText !== slot.defaultText && (
                      <button
                        type="button"
                        onClick={() => updateVoiceSlot(slot.id, { customText: '' })}
                        className="min-h-[32px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Texto padrão</span>
                      </button>
                    )}
                    {!slot.isSystem && (
                      <button
                        type="button"
                        onClick={() => void deleteCustomVoiceSlot(slot.id)}
                        className="min-h-[32px] bg-transparent text-[#A83B1D] hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};

interface VoiceStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-studio-modal-title"
      className="fixed inset-0 z-[155] bg-[#2D1C15]/70 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92dvh] bg-[#FAF6EA] border border-[#2D1C15]/16 rounded-xl shadow-[0_24px_60px_rgba(45,28,21,0.34)] flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 bg-[#FFFFFF] border-b border-[#2D1C15]/12 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Volume2 className="w-5 h-5 text-[#3E482A] shrink-0" />
            <div className="min-w-0">
              <h2
                id="voice-studio-modal-title"
                className="font-brand-impact text-lg sm:text-xl tracking-wide text-[#2D1C15] uppercase leading-tight"
              >
                Central de Voz &amp; Áudios
              </h2>
              <p className="text-[11px] text-[#6B4D3E]">
                Ligue ou desligue cada elemento da voz e personalize frases por gravação ou arquivo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Central de Voz e Áudios"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <VoiceStudioPanel />
        </div>
      </div>
    </div>,
    document.body
  );
};

// Zero-Cost Unified Voice & Custom Audio Studio Engine
// - 100% Native Web Speech API (pt-BR) with chunked paragraph queue for long studies & manuals (zero API cost, works offline)
// - IndexedDB binary store for custom short recorded/uploaded audio clips (zero build bloat, zero Firestore 1MB limit risk)
// - Granular per-channel on/off toggles + master mute + per-slot mode (TTS / Custom Audio / Off)

export type VoiceSpeedMode = 'normal' | 'slow';

export type VoiceChannelId =
  | 'vitrine'
  | 'vitrine_produtos'
  | 'pix'
  | 'pedidos'
  | 'cozinha'
  | 'estudos'
  | 'manuais'
  | 'erros'
  | 'efeitos_ui';

export type VoiceSlotMode = 'tts' | 'audio' | 'off';

export interface VoiceChannelMeta {
  id: VoiceChannelId;
  label: string;
  description: string;
  area: 'vitrine' | 'operacao' | 'conhecimento';
}

export const VOICE_CHANNELS_CATALOG: VoiceChannelMeta[] = [
  {
    id: 'vitrine',
    label: 'Assistente na Vitrine',
    description: 'Boas-vindas e orientação falada para clientes',
    area: 'vitrine',
  },
  {
    id: 'vitrine_produtos',
    label: 'Leitura de Produtos',
    description: 'Botão discreto para ouvir pratos, porções e preços',
    area: 'vitrine',
  },
  {
    id: 'pix',
    label: 'Chegada de Pix',
    description: 'Anúncio falado ao vivo quando um Pix entra na conta',
    area: 'operacao',
  },
  {
    id: 'pedidos',
    label: 'Novos Pedidos',
    description: 'Avisos sonoros e falados de pedidos no balcão',
    area: 'operacao',
  },
  {
    id: 'cozinha',
    label: 'Alertas da Cozinha',
    description: 'Avisos de preparo, estoque baixo e reposição',
    area: 'operacao',
  },
  {
    id: 'efeitos_ui',
    label: 'Toques e Confirmações',
    description: 'Sons sutis de clique, troca de aba e sucesso',
    area: 'operacao',
  },
  {
    id: 'estudos',
    label: 'Estudos e Sabedoria',
    description: 'Botão Ouvir nas aulas de Gastronomia, Finanças e Segurança',
    area: 'conhecimento',
  },
  {
    id: 'manuais',
    label: 'Manuais e Documentos',
    description: 'Botão Ouvir nos Manuais Operacionais e Dossiês do DEV',
    area: 'conhecimento',
  },
  {
    id: 'erros',
    label: 'Central de Erros',
    description: 'Botão Ouvir nas explicações de diagnóstico e reparo',
    area: 'conhecimento',
  },
];

export interface VoicePreferences {
  masterEnabled: boolean;
  speed: VoiceSpeedMode;
  volume: number; // 0.2 to 1.0
  channels: Record<VoiceChannelId, boolean>;
}

export interface VoiceSlotConfig {
  id: string;
  label: string;
  description: string;
  channel: VoiceChannelId;
  mode: VoiceSlotMode;
  defaultText: string;
  customText: string;
  isSystem: boolean;
  hasAudio: boolean;
  audioFileName?: string;
  audioMimeType?: string;
  audioSizeKb?: number;
  audioDurationSec?: number;
  updatedAt?: number;
}

export interface NarrationState {
  status: 'idle' | 'playing' | 'paused';
  activeId: string | null;
  activeTitle: string | null;
  chunkIndex: number;
  totalChunks: number;
  isCustomAudio: boolean;
}

const VOICE_SPEED_STORAGE_KEY = 'fs_assistant_voice_speed';
const VOICE_PREFS_STORAGE_KEY = 'farofa_voice_preferences_v1';
const VOICE_SLOTS_STORAGE_KEY = 'farofa_voice_slots_v1';
const VOICE_DB_NAME = 'farofa_voice_studio_db_v1';
const VOICE_DB_STORE = 'audio_clips';
export const MAX_CUSTOM_AUDIO_BYTES = 1_500_000; // 1.5 MB cap per clip
export const MAX_RECORDING_SECONDS = 25;

export const DEFAULT_VOICE_SLOTS: VoiceSlotConfig[] = [
  {
    id: 'vitrine_boas_vindas',
    label: 'Boas-vindas da Vitrine',
    description: 'Tocado quando o cliente abre a ajuda ou boas-vindas no cardápio inicial.',
    channel: 'vitrine',
    mode: 'tts',
    defaultText:
      'Olá! Seja muito bem-vindo. Escolha seu prato do dia ou suas porções favoritas com calma.',
    customText: '',
    isSystem: true,
    hasAudio: false,
  },
  {
    id: 'vitrine_prato_dia',
    label: 'Anúncio do Prato do Dia',
    description: 'Frase ou gravação opcional para apresentar o destaque principal do dia.',
    channel: 'vitrine_produtos',
    mode: 'tts',
    defaultText: 'Confira o nosso Prato do Dia, preparado fresquinho na hora.',
    customText: '',
    isSystem: true,
    hasAudio: false,
  },
  {
    id: 'pix_chegada',
    label: 'Abertura de Pix Recebido',
    description: 'Sinal ou frase tocada antes de anunciar o valor do Pix confirmado.',
    channel: 'pix',
    mode: 'tts',
    defaultText: 'Pix confirmado na conta.',
    customText: '',
    isSystem: true,
    hasAudio: false,
  },
  {
    id: 'pedido_novo',
    label: 'Aviso de Novo Pedido',
    description: 'Frase ou som personalizado quando chegar um novo pedido no painel.',
    channel: 'pedidos',
    mode: 'tts',
    defaultText: 'Atenção, equipe: chegou um novo pedido no balcão.',
    customText: '',
    isSystem: true,
    hasAudio: false,
  },
  {
    id: 'cozinha_alerta',
    label: 'Alerta da Cozinha / Estoque',
    description: 'Aviso falado ou gravado para chamar atenção da cozinha.',
    channel: 'cozinha',
    mode: 'tts',
    defaultText: 'Atenção na cozinha: há uma atualização importante no preparo.',
    customText: '',
    isSystem: true,
    hasAudio: false,
  },
  {
    id: 'estudo_abertura',
    label: 'Vinheta de Estudos',
    description: 'Opcional: gravação ou frase curta antes de iniciar estudos longos.',
    channel: 'estudos',
    mode: 'off',
    defaultText: 'Iniciando leitura de estudo.',
    customText: '',
    isSystem: true,
    hasAudio: false,
  },
];

const DEFAULT_CHANNELS: Record<VoiceChannelId, boolean> = {
  vitrine: true,
  vitrine_produtos: true,
  pix: true,
  pedidos: true,
  cozinha: true,
  estudos: true,
  manuais: true,
  erros: true,
  efeitos_ui: true,
};

function readLegacySpeed(): VoiceSpeedMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    return window.localStorage.getItem(VOICE_SPEED_STORAGE_KEY) === 'slow' ? 'slow' : 'normal';
  } catch {
    return 'normal';
  }
}

export function getVoicePreferences(): VoicePreferences {
  const fallback: VoicePreferences = {
    masterEnabled: true,
    speed: readLegacySpeed(),
    volume: 1.0,
    channels: { ...DEFAULT_CHANNELS },
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(VOICE_PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<VoicePreferences>;
    return {
      masterEnabled: parsed.masterEnabled !== false,
      speed: parsed.speed === 'slow' ? 'slow' : 'normal',
      volume:
        typeof parsed.volume === 'number' && parsed.volume >= 0.2 && parsed.volume <= 1
          ? parsed.volume
          : 1.0,
      channels: {
        ...DEFAULT_CHANNELS,
        ...(parsed.channels || {}),
      },
    };
  } catch {
    return fallback;
  }
}

const prefsListeners = new Set<(prefs: VoicePreferences) => void>();
const slotsListeners = new Set<(slots: VoiceSlotConfig[]) => void>();
const narrationListeners = new Set<(state: NarrationState) => void>();

function notifyPrefs(prefs: VoicePreferences): void {
  prefsListeners.forEach((fn) => {
    try {
      fn(prefs);
    } catch {
      // ignore subscriber errors
    }
  });
}

function notifySlots(slots: VoiceSlotConfig[]): void {
  slotsListeners.forEach((fn) => {
    try {
      fn(slots);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function saveVoicePreferences(patch: Partial<VoicePreferences>): VoicePreferences {
  const current = getVoicePreferences();
  const next: VoicePreferences = {
    masterEnabled: patch.masterEnabled ?? current.masterEnabled,
    speed: patch.speed ?? current.speed,
    volume: patch.volume ?? current.volume,
    channels: patch.channels
      ? { ...current.channels, ...patch.channels }
      : current.channels,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(VOICE_SPEED_STORAGE_KEY, next.speed);
    } catch {
      // ignore storage quota errors
    }
  }
  if (!next.masterEnabled) {
    stopMineiraSpeech();
  }
  notifyPrefs(next);
  return next;
}

export function setVoiceChannelEnabled(
  channel: VoiceChannelId,
  enabled: boolean
): VoicePreferences {
  const current = getVoicePreferences();
  return saveVoicePreferences({
    channels: {
      ...current.channels,
      [channel]: enabled,
    },
  });
}

export function isVoiceChannelEnabled(channel: VoiceChannelId): boolean {
  const prefs = getVoicePreferences();
  return prefs.masterEnabled && prefs.channels[channel] !== false;
}

export function subscribeVoicePreferences(
  listener: (prefs: VoicePreferences) => void
): () => void {
  prefsListeners.add(listener);
  return () => {
    prefsListeners.delete(listener);
  };
}

export function getVoiceSlots(): VoiceSlotConfig[] {
  if (typeof window === 'undefined') return DEFAULT_VOICE_SLOTS;
  try {
    const raw = window.localStorage.getItem(VOICE_SLOTS_STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_SLOTS.map((s) => ({ ...s }));
    const parsed = JSON.parse(raw) as VoiceSlotConfig[];
    if (!Array.isArray(parsed)) return DEFAULT_VOICE_SLOTS.map((s) => ({ ...s }));

    const byId = new Map(parsed.map((s) => [s.id, s]));
    const mergedSystem = DEFAULT_VOICE_SLOTS.map((def) => {
      const saved = byId.get(def.id);
      if (!saved) return { ...def };
      return {
        ...def,
        mode:
          saved.mode === 'audio' || saved.mode === 'off' || saved.mode === 'tts'
            ? saved.mode
            : def.mode,
        customText: typeof saved.customText === 'string' ? saved.customText : '',
        hasAudio: Boolean(saved.hasAudio),
        audioFileName: saved.audioFileName,
        audioMimeType: saved.audioMimeType,
        audioSizeKb: saved.audioSizeKb,
        audioDurationSec: saved.audioDurationSec,
        updatedAt: saved.updatedAt,
      };
    });
    const customOnes = parsed.filter(
      (s) => s && !s.isSystem && !DEFAULT_VOICE_SLOTS.some((d) => d.id === s.id)
    );
    return [...mergedSystem, ...customOnes];
  } catch {
    return DEFAULT_VOICE_SLOTS.map((s) => ({ ...s }));
  }
}

function persistVoiceSlots(slots: VoiceSlotConfig[]): VoiceSlotConfig[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VOICE_SLOTS_STORAGE_KEY, JSON.stringify(slots));
    } catch {
      // ignore quota errors
    }
  }
  notifySlots(slots);
  return slots;
}

export function subscribeVoiceSlots(
  listener: (slots: VoiceSlotConfig[]) => void
): () => void {
  slotsListeners.add(listener);
  return () => {
    slotsListeners.delete(listener);
  };
}

export function updateVoiceSlot(
  slotId: string,
  patch: Partial<VoiceSlotConfig>
): VoiceSlotConfig[] {
  const slots = getVoiceSlots();
  const next = slots.map((s) =>
    s.id === slotId ? { ...s, ...patch, updatedAt: Date.now() } : s
  );
  return persistVoiceSlots(next);
}

export function addCustomVoiceSlot(input: {
  label: string;
  channel: VoiceChannelId;
  customText: string;
  description?: string;
}): { slots: VoiceSlotConfig[]; created: VoiceSlotConfig } {
  const cleanLabel = input.label.trim().slice(0, 60) || 'Frase Personalizada';
  const cleanText = input.customText.trim().slice(0, 420);
  const created: VoiceSlotConfig = {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: cleanLabel,
    description: input.description?.trim() || 'Frase ou áudio criado no Estúdio de Voz.',
    channel: input.channel,
    mode: 'tts',
    defaultText: cleanText || cleanLabel,
    customText: cleanText,
    isSystem: false,
    hasAudio: false,
    updatedAt: Date.now(),
  };
  const next = persistVoiceSlots([...getVoiceSlots(), created]);
  return { slots: next, created };
}

export async function deleteCustomVoiceSlot(slotId: string): Promise<VoiceSlotConfig[]> {
  await deleteCustomAudioBlob(slotId);
  const slots = getVoiceSlots().filter((s) => s.isSystem || s.id !== slotId);
  return persistVoiceSlots(slots);
}

// =========================================================================
// IndexedDB Storage for Recorded / Uploaded Audio Clips (Zero Build Bloat)
// =========================================================================

function openVoiceDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(VOICE_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(VOICE_DB_STORE)) {
          db.createObjectStore(VOICE_DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomAudioBlob(
  slotId: string,
  blob: Blob,
  meta?: { fileName?: string; durationSec?: number }
): Promise<{ ok: boolean; error?: string; slots?: VoiceSlotConfig[] }> {
  if (blob.size > MAX_CUSTOM_AUDIO_BYTES) {
    return {
      ok: false,
      error: `Arquivo muito grande (${Math.round(blob.size / 1024)} KB). Limite máximo: ${Math.round(
        MAX_CUSTOM_AUDIO_BYTES / 1024
      )} KB (cerca de 25 segundos).`,
    };
  }
  const db = await openVoiceDb();
  if (!db) {
    return {
      ok: false,
      error: 'Este navegador não liberou armazenamento local de áudio.',
    };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VOICE_DB_STORE, 'readwrite');
      tx.objectStore(VOICE_DB_STORE).put(blob, slotId);
      tx.oncomplete = () => {
        const nextSlots = updateVoiceSlot(slotId, {
          hasAudio: true,
          mode: 'audio',
          audioFileName: meta?.fileName || `gravacao-${slotId}.webm`,
          audioMimeType: blob.type || 'audio/webm',
          audioSizeKb: Math.max(1, Math.round(blob.size / 1024)),
          audioDurationSec: meta?.durationSec,
        });
        resolve({ ok: true, slots: nextSlots });
      };
      tx.onerror = () =>
        resolve({ ok: false, error: 'Não foi possível salvar o áudio no aparelho.' });
    } catch {
      resolve({ ok: false, error: 'Falha ao gravar o áudio localmente.' });
    }
  });
}

export async function getCustomAudioBlob(slotId: string): Promise<Blob | null> {
  const db = await openVoiceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VOICE_DB_STORE, 'readonly');
      const req = tx.objectStore(VOICE_DB_STORE).get(slotId);
      req.onsuccess = () => {
        const result = req.result;
        resolve(result instanceof Blob ? result : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteCustomAudioBlob(slotId: string): Promise<VoiceSlotConfig[]> {
  const db = await openVoiceDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(VOICE_DB_STORE, 'readwrite');
        tx.objectStore(VOICE_DB_STORE).delete(slotId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  return updateVoiceSlot(slotId, {
    hasAudio: false,
    mode: 'tts',
    audioFileName: undefined,
    audioMimeType: undefined,
    audioSizeKb: undefined,
    audioDurationSec: undefined,
  });
}

// =========================================================================
// Native Speech Synthesis + Chunked Long-Form Queue + Custom Audio Player
// =========================================================================

let speakSeq = 0;
let cachedPtBrVoice: SpeechSynthesisVoice | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeQueueChunks: string[] = [];
let activeQueueIndex = 0;
let activeQueueOptions: {
  id: string;
  title: string;
  speed: VoiceSpeedMode;
  volume: number;
} | null = null;

let narrationState: NarrationState = {
  status: 'idle',
  activeId: null,
  activeTitle: null,
  chunkIndex: 0,
  totalChunks: 0,
  isCustomAudio: false,
};

function setNarrationState(next: NarrationState): void {
  narrationState = next;
  narrationListeners.forEach((fn) => {
    try {
      fn(next);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function getNarrationState(): NarrationState {
  return narrationState;
}

export function subscribeNarrationState(
  listener: (state: NarrationState) => void
): () => void {
  narrationListeners.add(listener);
  return () => {
    narrationListeners.delete(listener);
  };
}

function resolveNeutralPtBrVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return cachedPtBrVoice;

  const ptBr = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('pt-br'));
  const ptAny = voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));
  const pool = ptBr.length > 0 ? ptBr : ptAny;

  const preferred =
    pool.find((v) =>
      /google português|luciana|francisca|maria|camila|vitoria|natural|local/i.test(v.name)
    ) ||
    pool.find((v) => v.localService) ||
    pool[0] ||
    null;

  if (preferred) {
    cachedPtBrVoice = preferred;
  }
  return preferred;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    resolveNeutralPtBrVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      resolveNeutralPtBrVoice();
    });
  } catch {
    // Ignore restricted speechSynthesis environments
  }
}

export function getVoiceSpeed(): VoiceSpeedMode {
  return getVoicePreferences().speed;
}

export function setVoiceSpeed(mode: VoiceSpeedMode): void {
  saveVoicePreferences({ speed: mode });
}

function cleanupHtmlAudio(): void {
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.src = '';
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {
      // ignore
    }
    activeObjectUrl = null;
  }
}

export function stopMineiraSpeech(): void {
  speakSeq++;
  activeQueueChunks = [];
  activeQueueIndex = 0;
  activeQueueOptions = null;
  cleanupHtmlAudio();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (narrationState.status !== 'idle') {
    setNarrationState({
      status: 'idle',
      activeId: null,
      activeTitle: null,
      chunkIndex: 0,
      totalChunks: 0,
      isCustomAudio: false,
    });
  }
}

export function pauseNarration(): void {
  if (narrationState.status !== 'playing') return;
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      setNarrationState({ ...narrationState, status: 'paused' });
      return;
    } catch {
      // ignore
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      // Cancel current utterance cleanly while keeping queue index so resume works reliably on Chrome/Safari/iOS
      speakSeq++;
      window.speechSynthesis.cancel();
      setNarrationState({ ...narrationState, status: 'paused' });
    } catch {
      // ignore
    }
  }
}

export function resumeNarration(): void {
  if (narrationState.status !== 'paused') return;
  if (activeHtmlAudio) {
    activeHtmlAudio
      .play()
      .then(() => {
        setNarrationState({ ...narrationState, status: 'playing' });
      })
      .catch(() => {
        stopMineiraSpeech();
      });
    return;
  }
  if (activeQueueOptions && activeQueueChunks.length > 0) {
    const seq = ++speakSeq;
    speakQueueChunk(seq);
  }
}

/**
 * Splits long text into natural sentence chunks (~190 chars) so mobile & desktop
 * Web Speech API never cuts out or stalls during long study chapters.
 */
export function splitTextIntoSpeechChunks(rawText: string): string[] {
  const cleaned = String(rawText || '')
    .replace(/[#*_`>]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\.{2,}/g, '.')
    .trim();

  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?;:])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';
  const MAX_LEN = 210;

  for (const sentence of sentences) {
    if (sentence.length > MAX_LEN) {
      if (buffer) {
        chunks.push(buffer);
        buffer = '';
      }
      const words = sentence.split(' ');
      let part = '';
      for (const word of words) {
        if ((part + ' ' + word).trim().length > MAX_LEN) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = (part + ' ' + word).trim();
        }
      }
      if (part) chunks.push(part.trim());
    } else if ((buffer + ' ' + sentence).trim().length > MAX_LEN) {
      if (buffer) chunks.push(buffer.trim());
      buffer = sentence;
    } else {
      buffer = (buffer + ' ' + sentence).trim();
    }
  }
  if (buffer) chunks.push(buffer.trim());
  return chunks;
}

function speakQueueChunk(mySeq: number): void {
  if (mySeq !== speakSeq) return;
  if (!activeQueueOptions || activeQueueIndex >= activeQueueChunks.length) {
    stopMineiraSpeech();
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    stopMineiraSpeech();
    return;
  }

  const chunkText = activeQueueChunks[activeQueueIndex];
  const opts = activeQueueOptions;

  setNarrationState({
    status: 'playing',
    activeId: opts.id,
    activeTitle: opts.title,
    chunkIndex: activeQueueIndex + 1,
    totalChunks: activeQueueChunks.length,
    isCustomAudio: false,
  });

  try {
    const utter = new SpeechSynthesisUtterance(chunkText);
    utter.lang = 'pt-BR';
    utter.rate = opts.speed === 'slow' ? 0.8 : 0.96;
    utter.pitch = 1.0;
    utter.volume = opts.volume;

    const voice = resolveNeutralPtBrVoice();
    if (voice) utter.voice = voice;

    utter.onend = () => {
      if (mySeq !== speakSeq) return;
      activeQueueIndex++;
      if (activeQueueIndex < activeQueueChunks.length) {
        window.setTimeout(() => speakQueueChunk(mySeq), 70);
      } else {
        stopMineiraSpeech();
      }
    };

    utter.onerror = () => {
      if (mySeq !== speakSeq) return;
      stopMineiraSpeech();
    };

    window.speechSynthesis.speak(utter);
  } catch {
    stopMineiraSpeech();
  }
}

export async function speakLongText(
  rawText: string,
  options: {
    id: string;
    title: string;
    channel?: VoiceChannelId;
    speed?: VoiceSpeedMode;
    force?: boolean;
  }
): Promise<boolean> {
  const prefs = getVoicePreferences();
  if (!options.force) {
    if (!prefs.masterEnabled) return false;
    if (options.channel && prefs.channels[options.channel] === false) return false;
  }

  const chunks = splitTextIntoSpeechChunks(rawText);
  if (chunks.length === 0) return false;

  stopMineiraSpeech();
  const mySeq = speakSeq;
  activeQueueChunks = chunks;
  activeQueueIndex = 0;
  activeQueueOptions = {
    id: options.id,
    title: options.title,
    speed: options.speed ?? prefs.speed,
    volume: prefs.volume,
  };

  speakQueueChunk(mySeq);
  return true;
}

export async function playCustomAudioSlot(
  slotId: string,
  options?: { title?: string; force?: boolean }
): Promise<boolean> {
  const prefs = getVoicePreferences();
  const slot = getVoiceSlots().find((s) => s.id === slotId);
  if (!options?.force) {
    if (!prefs.masterEnabled) return false;
    if (slot && prefs.channels[slot.channel] === false) return false;
  }

  const blob = await getCustomAudioBlob(slotId);
  if (!blob) return false;

  stopMineiraSpeech();
  const mySeq = speakSeq;

  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(blob);
      activeObjectUrl = url;
      const audio = new Audio(url);
      audio.volume = prefs.volume;
      activeHtmlAudio = audio;

      setNarrationState({
        status: 'playing',
        activeId: `slot:${slotId}`,
        activeTitle: options?.title || slot?.label || 'Áudio personalizado',
        chunkIndex: 1,
        totalChunks: 1,
        isCustomAudio: true,
      });

      audio.onended = () => {
        if (mySeq === speakSeq) stopMineiraSpeech();
        resolve(true);
      };
      audio.onerror = () => {
        if (mySeq === speakSeq) stopMineiraSpeech();
        resolve(false);
      };

      audio.play().catch(() => {
        if (mySeq === speakSeq) stopMineiraSpeech();
        resolve(false);
      });
    } catch {
      stopMineiraSpeech();
      resolve(false);
    }
  });
}

/**
 * Plays a configured Voice Studio slot:
 * - Respects master mute, channel toggle, and slot mode ('tts' | 'audio' | 'off').
 * - Uses the custom recorded/uploaded audio clip when mode === 'audio'.
 * - Otherwise reads customText || fallbackText using native pt-BR voice.
 */
export async function speakConfiguredSlot(
  slotId: string,
  fallbackText?: string,
  options?: { speed?: VoiceSpeedMode; force?: boolean }
): Promise<boolean> {
  const prefs = getVoicePreferences();
  const slot = getVoiceSlots().find((s) => s.id === slotId);

  if (!slot) {
    if (fallbackText) {
      await speakMineira(fallbackText, { enabled: true, speed: options?.speed });
      return true;
    }
    return false;
  }

  if (!options?.force) {
    if (!prefs.masterEnabled) return false;
    if (prefs.channels[slot.channel] === false) return false;
    if (slot.mode === 'off') return false;
  }

  if (slot.mode === 'audio' && slot.hasAudio) {
    const played = await playCustomAudioSlot(slot.id, {
      title: slot.label,
      force: options?.force,
    });
    if (played) return true;
  }

  const textToRead = (slot.customText || '').trim() || fallbackText || slot.defaultText;
  if (!textToRead) return false;

  return speakLongText(textToRead, {
    id: `slot:${slot.id}`,
    title: slot.label,
    channel: slot.channel,
    speed: options?.speed,
    force: options?.force,
  });
}

export async function speakMineira(
  rawText: string,
  options?: {
    preloadedBase64?: string;
    enabled?: boolean;
    speed?: VoiceSpeedMode;
    channel?: VoiceChannelId;
  }
): Promise<void> {
  if (options?.enabled === false) return;
  const prefs = getVoicePreferences();
  if (!prefs.masterEnabled) return;
  if (options?.channel && prefs.channels[options.channel] === false) return;

  const text = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!text) return;

  await speakLongText(text, {
    id: 'mineira-direct',
    title: 'Assistente',
    channel: options?.channel,
    speed: options?.speed ?? prefs.speed,
    force: true,
  });
}

export function formatItemNarration(itemName: string): string {
  const clean = itemName.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean;
}

// No-op pre-warm for Plan B: simply ensures device voice list is ready with zero network/API traffic.
export function prewarmMineiraPhrases(_phrases: string[]): void {
  resolveNeutralPtBrVoice();
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_PIX_ACCOUNT_HOLDER,
  IncomingPixAnnouncement,
  buildPixArrivalSpeechText,
} from '../utils/pixNotificationParser';
import {
  getVoiceSlots,
  isVoiceChannelEnabled,
  playCustomAudioSlot,
  VoiceSpeedMode,
  speakMineira,
  stopMineiraSpeech,
} from '../services/voiceService';
import { playUiSound } from '../services/soundService';

const STORAGE_KEY = 'fs_pix_arrival_narrator_prefs_v2';

export interface PixNarratorPrefs {
  enabled: boolean;
  includeHolder: boolean;
  speed: VoiceSpeedMode;
  accountHolder: string;
}

const DEFAULT_PREFS: PixNarratorPrefs = {
  enabled: true,
  includeHolder: true,
  speed: 'normal',
  accountHolder: DEFAULT_PIX_ACCOUNT_HOLDER,
};

function readStoredPrefs(): PixNarratorPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PixNarratorPrefs>;
    return {
      enabled: parsed.enabled !== false,
      includeHolder: parsed.includeHolder !== false,
      speed: parsed.speed === 'slow' ? 'slow' : 'normal',
      accountHolder:
        typeof parsed.accountHolder === 'string' && parsed.accountHolder.trim()
          ? parsed.accountHolder.trim().slice(0, 120)
          : DEFAULT_PIX_ACCOUNT_HOLDER,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function saveStoredPrefs(prefs: PixNarratorPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function usePixArrivalNarrator(options: {
  active: boolean;
  currentUser?: User | null;
  devToken?: string | null;
  defaultHolderName?: string;
}) {
  const { active, currentUser = null, devToken = null, defaultHolderName } = options;

  const [prefs, setPrefs] = useState<PixNarratorPrefs>(() => {
    const stored = readStoredPrefs();
    if (!stored.accountHolder && defaultHolderName) {
      return { ...stored, accountHolder: defaultHolderName };
    }
    return stored;
  });
  const [events, setEvents] = useState<IncomingPixAnnouncement[]>([]);
  const [webhookSecretConfigured, setWebhookSecretConfigured] = useState<boolean>(false);
  const [isStreamConnected, setIsStreamConnected] = useState<boolean>(false);
  const [latestToast, setLatestToast] = useState<IncomingPixAnnouncement | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const prefsRef = useRef<PixNarratorPrefs>(prefs);
  prefsRef.current = prefs;

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedFeedRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const updatePrefs = useCallback((patch: Partial<PixNarratorPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveStoredPrefs(next);
      return next;
    });
  }, []);

  const buildAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      'X-Requested-With': 'FarofaAuth',
    };
    if (devToken) {
      headers.Authorization = `Bearer ${devToken}`;
    }
    if (currentUser) {
      try {
        const idToken = await currentUser.getIdToken();
        if (idToken) {
          headers['x-firebase-id-token'] = idToken;
        }
      } catch {
        // ignore token fetch error and rely on session cookie
      }
    }
    return headers;
  }, [currentUser, devToken]);

  const speakAnnouncement = useCallback((item: IncomingPixAnnouncement, playChime = true) => {
    if (!isVoiceChannelEnabled('pix')) return;
    const pixSlot = getVoiceSlots().find((s) => s.id === 'pix_chegada');
    if (pixSlot?.mode === 'off') return;

    const currentPrefs = prefsRef.current;
    const textToSpeak = buildPixArrivalSpeechText(
      {
        amount: item.amount,
        payerName: item.payerName,
        institution: item.institution,
        accountHolder: item.accountHolder || currentPrefs.accountHolder,
      },
      { includeHolder: currentPrefs.includeHolder }
    );

    if (pixSlot?.mode === 'audio' && pixSlot.hasAudio) {
      void (async () => {
        await playCustomAudioSlot('pix_chegada', { title: pixSlot.label });
        await speakMineira(textToSpeak, {
          enabled: true,
          speed: currentPrefs.speed,
          channel: 'pix',
        });
      })();
      return;
    }

    if (playChime) {
      playUiSound('sucesso', true);
      window.setTimeout(() => {
        void speakMineira(textToSpeak, {
          enabled: true,
          speed: currentPrefs.speed,
          channel: 'pix',
        });
      }, 360);
    } else {
      void speakMineira(textToSpeak, {
        enabled: true,
        speed: currentPrefs.speed,
        channel: 'pix',
      });
    }
  }, []);

  const handleIncomingItem = useCallback(
    (item: IncomingPixAnnouncement, announceIfEnabled: boolean) => {
      if (!item || !item.id) return;
      const alreadySeen = seenIdsRef.current.has(item.id);
      seenIdsRef.current.add(item.id);

      setEvents((prev) => {
        if (prev.some((e) => e.id === item.id)) return prev;
        return [item, ...prev].slice(0, 50);
      });

      if (!alreadySeen && announceIfEnabled) {
        setLatestToast(item);
        if (toastTimerRef.current) {
          window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
          setLatestToast((curr) => (curr?.id === item.id ? null : curr));
        }, 12_000);

        if (prefsRef.current.enabled) {
          speakAnnouncement(item, true);
        }
      }
    },
    [speakAnnouncement]
  );

  const refreshEvents = useCallback(
    async (announceNew: boolean) => {
      if (!active) return;
      try {
        const headers = await buildAuthHeaders();
        const res = await fetch('/api/pix/incoming-events', {
          credentials: 'include',
          headers,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          events?: IncomingPixAnnouncement[];
          webhookSecretConfigured?: boolean;
        };
        setWebhookSecretConfigured(Boolean(data.webhookSecretConfigured));
        const incomingList = Array.isArray(data.events) ? data.events : [];

        if (!initializedFeedRef.current) {
          incomingList.forEach((ev) => seenIdsRef.current.add(ev.id));
          initializedFeedRef.current = true;
          setEvents(incomingList);
          return;
        }

        // Process oldest-to-newest for any unseen events
        const fresh = incomingList.filter((ev) => !seenIdsRef.current.has(ev.id)).reverse();
        if (fresh.length > 0) {
          fresh.forEach((ev) => handleIncomingItem(ev, announceNew));
        } else {
          setEvents(incomingList);
        }
      } catch {
        // Non-blocking network glitch
      }
    },
    [active, buildAuthHeaders, handleIncomingItem]
  );

  // Initial fetch + SSE live stream + smart visibility-aware polling backup
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let streamLive = false;
    let pollTick = 0;
    void refreshEvents(false);

    let eventSource: EventSource | null = null;
    if (typeof window !== 'undefined' && 'EventSource' in window) {
      try {
        eventSource = new EventSource('/api/pix/incoming-stream', {
          withCredentials: true,
        });
        eventSource.addEventListener('connected', () => {
          streamLive = true;
          if (!cancelled) setIsStreamConnected(true);
        });
        eventSource.addEventListener('pix_received', (evt) => {
          if (cancelled) return;
          try {
            const parsed = JSON.parse((evt as MessageEvent).data) as IncomingPixAnnouncement;
            handleIncomingItem(parsed, true);
          } catch {
            // ignore malformed SSE payload
          }
        });
        eventSource.onerror = () => {
          streamLive = false;
          if (!cancelled) setIsStreamConnected(false);
        };
      } catch {
        streamLive = false;
        setIsStreamConnected(false);
      }
    }

    const handleVisibilityChange = () => {
      if (!cancelled && typeof document !== 'undefined' && !document.hidden) {
        void refreshEvents(true);
      }
    };

    const pollInterval = window.setInterval(() => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      pollTick += 1;
      // When SSE is actively connected, only run a 32s reconciliation safety poll
      if (streamLive && pollTick % 4 !== 0) return;
      void refreshEvents(true);
    }, 8_000);

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (eventSource) {
        eventSource.close();
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [active, handleIncomingItem, refreshEvents]);

  const toggleEnabled = useCallback(() => {
    const nextEnabled = !prefsRef.current.enabled;
    updatePrefs({ enabled: nextEnabled });
    if (nextEnabled) {
      const holder = prefsRef.current.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER;
      void speakMineira(
        `Narradora de Pix ativada para a conta de ${holder}.`,
        { enabled: true, speed: prefsRef.current.speed }
      );
    } else {
      stopMineiraSpeech();
    }
  }, [updatePrefs]);

  const sendTestNotification = useCallback(
    async (payload: {
      title?: string;
      text?: string;
      appName?: string;
      amount?: number | string;
      payerName?: string;
      institution?: string;
    }): Promise<{ ok: boolean; error?: string; announcement?: IncomingPixAnnouncement }> => {
      setLastError(null);
      try {
        const headers = await buildAuthHeaders();
        const res = await fetch('/api/pix/incoming-notification', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: JSON.stringify({
            ...payload,
            accountHolder: prefsRef.current.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER,
            isTest: true,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          announcement?: IncomingPixAnnouncement;
        };
        if (!res.ok || !data.ok || !data.announcement) {
          const msg = data.error || 'Não foi possível processar a notificação de teste.';
          setLastError(msg);
          return { ok: false, error: msg };
        }
        // Record locally & narrate immediately so operator hears the exact output
        const wasAlreadySeen = seenIdsRef.current.has(data.announcement.id);
        handleIncomingItem(data.announcement, true);
        if (!prefsRef.current.enabled || wasAlreadySeen) {
          speakAnnouncement(data.announcement, true);
        }
        return { ok: true, announcement: data.announcement };
      } catch {
        const msg = 'Sem conexão com o servidor para testar a notificação.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
    },
    [buildAuthHeaders, handleIncomingItem, speakAnnouncement]
  );

  const dismissToast = useCallback(() => {
    setLatestToast(null);
  }, []);

  return {
    prefs,
    updatePrefs,
    toggleEnabled,
    events,
    webhookSecretConfigured,
    isStreamConnected,
    latestToast,
    dismissToast,
    lastError,
    speakAnnouncement,
    sendTestNotification,
    refreshEvents,
  };
}

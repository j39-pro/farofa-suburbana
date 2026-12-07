import { buildShareableStoreUrl } from './appRoutes';

const PACKED_CHANGE_STORAGE_KEY = 'farofa_packed_change_orders_v1';
const ORDER_CHIME_STORAGE_KEY = 'farofa_orders_chime_enabled_v1';
const TEAM_NOTICE_CHIME_STORAGE_KEY = 'farofa_team_notice_chime_enabled_v1';
const LAST_PRINTED_ORDER_STORAGE_KEY = 'farofa_last_printed_order_key_v1';

export const PACKED_CHANGE_UPDATED_EVENT = 'farofa:packed-change-updated';

export function resolveOrderOperationalKey(order: {
  id?: string;
  orderNumber?: string;
}): string {
  return (order.id || order.orderNumber || '').trim();
}

export function loadPackedChangeMap(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PACKED_CHANGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === true && k.trim()) {
        clean[k] = true;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function togglePackedChangeOrder(orderKey: string): Record<string, boolean> {
  const normalized = orderKey.trim();
  const current = loadPackedChangeMap();
  if (!normalized) return current;

  const next: Record<string, boolean> = { ...current };
  if (next[normalized]) {
    delete next[normalized];
  } else {
    next[normalized] = true;
  }

  // Keep storage lean (cap at 120 recent entries)
  const keys = Object.keys(next);
  if (keys.length > 120) {
    for (const staleKey of keys.slice(0, keys.length - 120)) {
      delete next[staleKey];
    }
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PACKED_CHANGE_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(PACKED_CHANGE_UPDATED_EVENT));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function loadOrderChimeEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(ORDER_CHIME_STORAGE_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

export function saveOrderChimeEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ORDER_CHIME_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadTeamNoticeChimeEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(TEAM_NOTICE_CHIME_STORAGE_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

export function saveTeamNoticeChimeEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TEAM_NOTICE_CHIME_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadLastPrintedOrderKey(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(LAST_PRINTED_ORDER_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function saveLastPrintedOrderKey(orderKey: string): void {
  if (typeof window === 'undefined') return;
  const clean = orderKey.trim();
  if (!clean) return;
  try {
    window.sessionStorage.setItem(LAST_PRINTED_ORDER_STORAGE_KEY, clean);
  } catch {
    // ignore storage errors
  }
}

/**
 * Plays a discreet two-tone chime via Web Audio API when a new order arrives.
 * Safe no-op if browser blocks autoplay or AudioContext is unavailable.
 */
export function playGentleOrderChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.09, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Calm pleasant chime (E5 -> A5)
    playNote(659.25, 0, 0.18);
    playNote(880.0, 0.14, 0.24);

    window.setTimeout(() => {
      ctx.close().catch(() => {
        // ignore close error
      });
    }, 600);
  } catch {
    // autoplay or audio context restricted
  }
}

/**
 * Plays a warm, distinct 3-note ascending chime (C5 -> E5 -> G5) when a public
 * team message arrives in the Bloco de Notas (Equipe · Conferência), clearly
 * distinguishable from the 2-tone order alert.
 */
export function playTeamNoticeChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.085, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Warm triad chime (C5 -> E5 -> G5)
    playNote(523.25, 0, 0.16);
    playNote(659.25, 0.12, 0.16);
    playNote(783.99, 0.24, 0.28);

    window.setTimeout(() => {
      ctx.close().catch(() => {
        // ignore close error
      });
    }, 750);
  } catch {
    // autoplay or audio context restricted
  }
}

/**
 * Suggestion #8: Ready-to-send post-delivery WhatsApp message thanking the customer
 * and inviting them to save the Farofa Suburbana app icon to their home screen.
 */
export function buildPostDeliverySaveAppWhatsappLink(
  order: {
    orderNumber?: string;
    customerName?: string;
    customerPhone?: string;
  },
  storeSettings?: {
    storeName?: string;
    publicAppUrl?: string;
  }
): string {
  const digitsRaw = String(order.customerPhone || '').replace(/\D/g, '');
  const phone =
    digitsRaw.length >= 10
      ? digitsRaw.startsWith('55')
        ? digitsRaw
        : `55${digitsRaw}`
      : '';
  const firstName =
    String(order.customerName || '')
      .trim()
      .split(/\s+/)[0] || 'cliente';
  const brand = storeSettings?.storeName?.trim() || 'Farofa Suburbana';
  const appUrl = buildShareableStoreUrl('presentation', storeSettings?.publicAppUrl);

  const lines = [
    `Olá, ${firstName}! Tudo bem?`,
    `Seu pedido *${order.orderNumber || ''}* da *${brand}* foi entregue. Bom apetite!`,
    '',
    `Dica rápida: salve nosso app na tela inicial do celular para pedir em 1 toque no próximo almoço:`,
    appUrl,
    '',
    '• *Android (Chrome):* toque nos 3 pontinhos (⋮) > *Adicionar à tela inicial*.',
    '• *iPhone (Safari):* toque em *Compartilhar* (↑) > *Adicionar à Tela de Início*.',
    '',
    'Muito obrigado pela preferência!',
  ];

  const encoded = encodeURIComponent(lines.join('\n'));
  return phone
    ? `https://wa.me/${phone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}


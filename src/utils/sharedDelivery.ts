import { formatBRL, getTodayDateKey } from '../data/catalog';
import { slugifyAscii } from '../data/deliveryCatalog';
import type {
  SharedDeliveryBatchRecord,
  SharedDeliveryConfig,
  SharedDeliveryFeeMode,
  SharedDeliveryPartnerCompany,
} from '../types/order';
import { buildShareableStoreUrl } from './appRoutes';

export const SHARED_DELIVERY_FEE_MODE_LABELS: Record<
  SharedDeliveryFeeMode,
  { label: string; shortLabel: string; description: string }
> = {
  taxa_colaborativa_fixa: {
    label: 'Taxa Colaborativa Fixa por Pessoa',
    shortLabel: 'Taxa fixa por pessoa',
    description:
      'Cada colega paga uma taxa reduzida fixa definida pelo ADM — simples, justa e sem precisar devolver centavos via Pix.',
  },
  organizador_paga_colegas_gratis: {
    label: 'Organizador Paga a Taxa · Colegas R$ 0',
    shortLabel: 'Organizador paga · colegas grátis',
    description:
      'O primeiro pedido paga a taxa normal da empresa e os colegas que entrarem dentro da janela entram com frete grátis.',
  },
  gratis_por_meta: {
    label: 'Frete Grátis por Meta do Lote',
    shortLabel: 'Grátis ao bater meta',
    description:
      'Ao atingir o número mínimo de participantes no lote da empresa, a taxa sai grátis para quem entrar a partir da meta.',
  },
};

export const DEFAULT_SHARED_DELIVERY_CONFIG: SharedDeliveryConfig = {
  enabled: true,
  allowOnDemandRooms: true,
  allowPartnerCompanies: true,
  defaultFeeMode: 'taxa_colaborativa_fixa',
  defaultCollaborativeFee: 2,
  defaultFreeGoalMinParticipants: 4,
  defaultWindowMinutes: 20,
  defaultMaxDishesPerBatch: 8,
  partnerCompanies: [],
};

const VALID_FEE_MODES = new Set<SharedDeliveryFeeMode>([
  'taxa_colaborativa_fixa',
  'organizador_paga_colegas_gratis',
  'gratis_por_meta',
]);

export function sanitizeCutoffHour(raw?: string): string {
  const clean = String(raw || '').trim();
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) return clean;
  return '11:30';
}

export function sanitizePartnerCompany(
  raw: Partial<SharedDeliveryPartnerCompany>,
  index: number
): SharedDeliveryPartnerCompany | null {
  const name = String(raw.name || '').trim().slice(0, 100);
  const neighborhood = String(raw.neighborhood || '').trim().slice(0, 120);
  const street = String(raw.street || '').trim().slice(0, 180);
  if (!name || !neighborhood || !street) return null;

  const baseId = slugifyAscii(raw.id || name) || `empresa-${index + 1}`;
  const safeId = baseId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);

  const feeMode =
    raw.feeMode && VALID_FEE_MODES.has(raw.feeMode) ? raw.feeMode : undefined;
  const collaborativeFee =
    typeof raw.collaborativeFee === 'number' &&
    Number.isFinite(raw.collaborativeFee) &&
    raw.collaborativeFee >= 0 &&
    raw.collaborativeFee <= 100
      ? Number(raw.collaborativeFee.toFixed(2))
      : null;
  const freeGoalMinParticipants =
    typeof raw.freeGoalMinParticipants === 'number' &&
    Number.isFinite(raw.freeGoalMinParticipants) &&
    raw.freeGoalMinParticipants >= 2 &&
    raw.freeGoalMinParticipants <= 30
      ? Math.round(raw.freeGoalMinParticipants)
      : null;

  return {
    id: safeId,
    name,
    zoneId: String(raw.zoneId || '').trim().slice(0, 128),
    ...(raw.locationId ? { locationId: String(raw.locationId).trim().slice(0, 128) } : {}),
    neighborhood,
    street,
    number: String(raw.number || 'S/N').trim().slice(0, 40) || 'S/N',
    ...(raw.reference ? { reference: String(raw.reference).trim().slice(0, 180) } : {}),
    ...(feeMode ? { feeMode } : {}),
    ...(collaborativeFee !== null ? { collaborativeFee } : {}),
    ...(freeGoalMinParticipants !== null ? { freeGoalMinParticipants } : {}),
    cutoffHour: sanitizeCutoffHour(raw.cutoffHour),
    deliverySlotLabel:
      String(raw.deliverySlotLabel || 'Entrega única na portaria')
        .trim()
        .slice(0, 80) || 'Entrega única na portaria',
    maxDishesPerBatch: Math.max(
      2,
      Math.min(25, Math.round(Number(raw.maxDishesPerBatch) || 8))
    ),
    active: raw.active !== false,
  };
}

export function sanitizeSharedDeliveryConfig(
  raw?: Partial<SharedDeliveryConfig> | null
): SharedDeliveryConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SHARED_DELIVERY_CONFIG, partnerCompanies: [] };
  }

  const defaultFeeMode: SharedDeliveryFeeMode =
    raw.defaultFeeMode && VALID_FEE_MODES.has(raw.defaultFeeMode)
      ? raw.defaultFeeMode
      : DEFAULT_SHARED_DELIVERY_CONFIG.defaultFeeMode;

  const defaultCollaborativeFee =
    typeof raw.defaultCollaborativeFee === 'number' &&
    Number.isFinite(raw.defaultCollaborativeFee) &&
    raw.defaultCollaborativeFee >= 0 &&
    raw.defaultCollaborativeFee <= 100
      ? Number(raw.defaultCollaborativeFee.toFixed(2))
      : DEFAULT_SHARED_DELIVERY_CONFIG.defaultCollaborativeFee;

  const defaultFreeGoalMinParticipants = Math.max(
    2,
    Math.min(
      30,
      Math.round(
        Number(raw.defaultFreeGoalMinParticipants) ||
          DEFAULT_SHARED_DELIVERY_CONFIG.defaultFreeGoalMinParticipants
      )
    )
  );

  const defaultWindowMinutes = Math.max(
    5,
    Math.min(
      120,
      Math.round(
        Number(raw.defaultWindowMinutes) ||
          DEFAULT_SHARED_DELIVERY_CONFIG.defaultWindowMinutes
      )
    )
  );

  const defaultMaxDishesPerBatch = Math.max(
    2,
    Math.min(
      25,
      Math.round(
        Number(raw.defaultMaxDishesPerBatch) ||
          DEFAULT_SHARED_DELIVERY_CONFIG.defaultMaxDishesPerBatch
      )
    )
  );

  const rawCompanies = Array.isArray(raw.partnerCompanies) ? raw.partnerCompanies : [];
  const seenIds = new Set<string>();
  const partnerCompanies: SharedDeliveryPartnerCompany[] = [];
  for (let i = 0; i < rawCompanies.length && partnerCompanies.length < 40; i++) {
    const clean = sanitizePartnerCompany(rawCompanies[i], i);
    if (!clean || seenIds.has(clean.id)) continue;
    seenIds.add(clean.id);
    partnerCompanies.push(clean);
  }

  return {
    enabled: raw.enabled !== false,
    allowOnDemandRooms: raw.allowOnDemandRooms !== false,
    allowPartnerCompanies: raw.allowPartnerCompanies !== false,
    defaultFeeMode,
    defaultCollaborativeFee,
    defaultFreeGoalMinParticipants,
    defaultWindowMinutes,
    defaultMaxDishesPerBatch,
    partnerCompanies,
  };
}

export function normalizeSharedBatchCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 64);
}

export function generateOnDemandBatchCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LOTE-${suffix}`;
}

export function buildPartnerDailyBatchCode(
  companyId: string,
  dateKey: string = getTodayDateKey()
): string {
  const cleanCompany = slugifyAscii(companyId).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20) || 'EMP';
  const compactDate = dateKey.replace(/[^0-9]/g, '').slice(0, 8);
  return `EMP-${cleanCompany}-${compactDate}`;
}

export function computePartnerCutoffMs(cutoffHour: string, now: Date = new Date()): number {
  const safe = sanitizeCutoffHour(cutoffHour);
  const [hStr, mStr] = safe.split(':');
  const target = new Date(now);
  target.setHours(Number(hStr) || 11, Number(mStr) || 30, 0, 0);
  return target.getTime();
}

export function formatTimeHHMM(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function getRemainingMinutesLabel(closesAtMs: number, nowMs: number = Date.now()): string {
  const diffMin = Math.ceil((closesAtMs - nowMs) / 60000);
  if (diffMin <= 0) return 'Janela encerrada';
  if (diffMin === 1) return 'Fecha em 1 min';
  if (diffMin < 60) return `Fecha em ${diffMin} min`;
  const hours = Math.floor(diffMin / 60);
  const rem = diffMin % 60;
  return rem > 0 ? `Fecha em ${hours}h${String(rem).padStart(2, '0')}` : `Fecha em ${hours}h`;
}

export interface SharedDeliveryFeeResolution {
  fee: number;
  snapshotLabel: string;
  explanation: string;
}

export function resolveSharedDeliveryFee(params: {
  feeMode: SharedDeliveryFeeMode;
  baseZoneFee: number;
  collaborativeFee: number;
  freeGoalMinParticipants: number;
  role: 'organizador' | 'participante';
  currentParticipantsCount: number;
  companyLabel: string;
}): SharedDeliveryFeeResolution {
  const {
    feeMode,
    baseZoneFee,
    collaborativeFee,
    freeGoalMinParticipants,
    role,
    currentParticipantsCount,
    companyLabel,
  } = params;

  const safeBase = Math.max(0, Number(baseZoneFee) || 0);
  const safeCollab = Math.max(0, Number(collaborativeFee) || 0);
  const safeGoal = Math.max(2, Math.round(Number(freeGoalMinParticipants) || 4));
  const nextCount = currentParticipantsCount + 1;

  if (feeMode === 'organizador_paga_colegas_gratis') {
    if (role === 'organizador') {
      return {
        fee: safeBase,
        snapshotLabel: `Entrega Compartilhada (${companyLabel}) · Organizador paga taxa única`,
        explanation:
          'Você paga a taxa normal da entrega e os amigos ou colegas que entrarem pelo seu link entram com frete R$ 0,00.',
      };
    }
    return {
      fee: 0,
      snapshotLabel: `Entrega Compartilhada (${companyLabel}) · Participante com frete R$ 0`,
      explanation: 'Taxa coberta pelo organizador deste lote — sua entrega sai grátis.',
    };
  }

  if (feeMode === 'gratis_por_meta') {
    if (nextCount >= safeGoal) {
      return {
        fee: 0,
        snapshotLabel: `Entrega Compartilhada (${companyLabel}) · Meta de ${safeGoal} atingida (Grátis)`,
        explanation: `Meta de ${safeGoal} pessoas atingida neste lote — sua entrega sai grátis!`,
      };
    }
    const missing = Math.max(1, safeGoal - nextCount);
    const fee = Math.min(safeBase, safeCollab);
    return {
      fee,
      snapshotLabel: `Entrega Compartilhada (${companyLabel}) · Taxa reduzida ${formatBRL(fee)} (meta ${nextCount}/${safeGoal})`,
      explanation: `Taxa colaborativa de ${formatBRL(fee)} — faltam ${missing} pessoa(s) para liberar frete grátis neste lote.`,
    };
  }

  // Default: taxa_colaborativa_fixa
  const effectiveFee = safeBase > 0 ? Math.min(safeBase, safeCollab) : safeCollab;
  return {
    fee: effectiveFee,
    snapshotLabel: `Entrega Compartilhada (${companyLabel}) · Taxa colaborativa ${formatBRL(effectiveFee)}`,
    explanation:
      effectiveFee === 0
        ? 'Entrega compartilhada com taxa colaborativa isenta (R$ 0,00).'
        : `Taxa colaborativa fixa de ${formatBRL(effectiveFee)} por pessoa nesta entrega compartilhada.`,
  };
}

export interface BatchJoinEligibility {
  eligible: boolean;
  reason?: string;
  remainingDishes: number;
}

export function evaluateBatchJoinEligibility(
  batch: SharedDeliveryBatchRecord,
  incomingDishesCount: number,
  nowMs: number = Date.now()
): BatchJoinEligibility {
  const remainingDishes = Math.max(0, batch.maxDishes - batch.dishesCount);
  if (batch.status !== 'aberto') {
    return {
      eligible: false,
      reason:
        'Este lote já foi fechado para preparo/saída. Você pode pedir normalmente ou abrir um novo lote.',
      remainingDishes,
    };
  }
  if (batch.closesAtMs > 0 && nowMs > batch.closesAtMs) {
    return {
      eligible: false,
      reason: `O horário de corte (${batch.cutoffLabel || formatTimeHHMM(batch.closesAtMs)}) já passou para sair quentinho. Você pode pedir normalmente.`,
      remainingDishes,
    };
  }
  const needed = Math.max(1, incomingDishesCount);
  if (batch.dishesCount + needed > batch.maxDishes) {
    return {
      eligible: false,
      reason: `A bag deste lote atingiu o limite de ${batch.maxDishes} marmitas (${remainingDishes} vaga(s) restante(s)). Você pode abrir um novo lote.`,
      remainingDishes,
    };
  }
  return { eligible: true, remainingDishes };
}

export function buildSharedDeliveryBatchUrl(
  batchCode: string,
  publicAppUrl?: string | null
): string {
  const baseMenu = buildShareableStoreUrl('menu_main', publicAppUrl);
  const sep = baseMenu.includes('?') ? '&' : '?';
  return `${baseMenu}${sep}lote=${encodeURIComponent(normalizeSharedBatchCode(batchCode))}`;
}

export function buildPartnerCompanyFixedUrl(
  partnerCompanyId: string,
  publicAppUrl?: string | null
): string {
  const baseMenu = buildShareableStoreUrl('menu_main', publicAppUrl);
  const sep = baseMenu.includes('?') ? '&' : '?';
  return `${baseMenu}${sep}empresa=${encodeURIComponent(partnerCompanyId)}`;
}

export function buildSharedDeliveryWhatsappMessage(params: {
  storeName: string;
  companyLabel: string;
  batchCode: string;
  shareUrl: string;
  cutoffText: string;
  feeSummary: string;
}): string {
  const { storeName, companyLabel, batchCode, shareUrl, cutoffText, feeSummary } = params;
  return [
    `*Entrega Compartilhada · ${storeName}*`,
    `Destino: *${companyLabel}*`,
    '',
    `Abri uma entrega compartilhada para a gente pedir junto na mesma viagem (${feeSummary}).`,
    `Cada pessoa monta a própria marmita do seu jeito e paga a sua parte direto no app — sem ninguém precisar recolher dinheiro depois.`,
    '',
    `Entre pelo link antes de fechar (${cutoffText}):`,
    shareUrl,
    '',
    `Código do lote: *${batchCode}*`,
  ].join('\n');
}

export function buildDirectWhatsappUrl(text: string): {
  href: string;
  isMobile: boolean;
} {
  const encoded = encodeURIComponent(text);
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  return {
    href: isMobile ? `whatsapp://send?text=${encoded}` : `https://wa.me/?text=${encoded}`,
    isMobile,
  };
}

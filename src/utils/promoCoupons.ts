import { PromoCoupon, ServiceType } from '../types/order';

export const DEFAULT_PROMO_COUPONS: PromoCoupon[] = [
  {
    id: 'cp-primeiroapp',
    code: 'PRIMEIROAPP',
    title: 'Boas-vindas no App',
    description: 'R$ 5,00 de desconto para experimentar o pedido direto no app (mínimo R$ 32,00).',
    discountType: 'fixed',
    discountValue: 5,
    minSubtotal: 32,
    serviceRestriction: 'all',
    active: true,
  },
  {
    id: 'cp-horacedo',
    code: 'HORACEDO',
    title: 'Almoço Antecipado',
    description: '10% de desconto em pedidos feitos até 11h45 para aliviar o pico das 12h30.',
    discountType: 'percent',
    discountValue: 10,
    minSubtotal: 28,
    serviceRestriction: 'all',
    validUntilHour: '11:45',
    active: false,
  },
  {
    id: 'cp-balcao5',
    code: 'BALCAO5',
    title: 'Retirada no Balcão',
    description: 'R$ 5,00 de desconto para quem retira direto na loja (economiza corrida do motoboy).',
    discountType: 'fixed',
    discountValue: 5,
    minSubtotal: 26,
    serviceRestriction: 'retirar',
    active: false,
  },
];

export function normalizeCouponCode(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function sanitizePromoCouponsList(rawList: unknown): PromoCoupon[] {
  if (!Array.isArray(rawList)) {
    return DEFAULT_PROMO_COUPONS;
  }
  const seen = new Set<string>();
  const clean: PromoCoupon[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<PromoCoupon>;
    const code = normalizeCouponCode(String(obj.code || ''));
    if (!code || seen.has(code)) continue;
    seen.add(code);
    const discountType = obj.discountType === 'percent' ? 'percent' : 'fixed';
    const rawValue = Number(obj.discountValue || 0);
    const discountValue =
      discountType === 'percent'
        ? Math.max(1, Math.min(50, Number.isFinite(rawValue) ? Number(rawValue.toFixed(2)) : 5))
        : Math.max(1, Math.min(200, Number.isFinite(rawValue) ? Number(rawValue.toFixed(2)) : 5));
    const rawMin = Number(obj.minSubtotal || 0);
    const minSubtotal = Math.max(
      0,
      Math.min(1000, Number.isFinite(rawMin) ? Number(rawMin.toFixed(2)) : 0)
    );
    const serviceRestriction =
      obj.serviceRestriction === 'entregar' || obj.serviceRestriction === 'retirar'
        ? obj.serviceRestriction
        : 'all';
    const validUntilHour =
      typeof obj.validUntilHour === 'string' && /^\d{2}:\d{2}$/.test(obj.validUntilHour.trim())
        ? obj.validUntilHour.trim()
        : undefined;
    clean.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 48)
          : `cp-${code.toLowerCase()}`,
      code,
      title: String(obj.title || code).trim().slice(0, 60),
      description: String(obj.description || '').trim().slice(0, 180),
      discountType,
      discountValue,
      minSubtotal,
      serviceRestriction,
      ...(validUntilHour ? { validUntilHour } : {}),
      active: Boolean(obj.active),
    });
    if (clean.length >= 12) break;
  }
  return clean;
}

function getRioMinutesNow(now: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const h = Number(parts.find((p) => p.type === 'hour')?.value || '0');
    const m = Number(parts.find((p) => p.type === 'minute')?.value || '0');
    return h * 60 + m;
  } catch {
    return now.getHours() * 60 + now.getMinutes();
  }
}

function parseHourToMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export interface CouponEvaluationResult {
  valid: boolean;
  coupon: PromoCoupon | null;
  discountAmount: number;
  message: string;
}

export function evaluatePromoCoupon(
  rawCode: string | undefined,
  coupons: PromoCoupon[] | undefined,
  itemsSubtotal: number,
  serviceType: ServiceType,
  now: Date = new Date()
): CouponEvaluationResult {
  const code = normalizeCouponCode(rawCode || '');
  if (!code) {
    return { valid: false, coupon: null, discountAmount: 0, message: '' };
  }

  const list = Array.isArray(coupons) ? coupons : DEFAULT_PROMO_COUPONS;
  const match = list.find((c) => normalizeCouponCode(c.code) === code);

  if (!match) {
    return {
      valid: false,
      coupon: null,
      discountAmount: 0,
      message: `Cupom "${code}" não encontrado. Confira as letras e tente novamente.`,
    };
  }

  if (!match.active) {
    return {
      valid: false,
      coupon: null,
      discountAmount: 0,
      message: `O cupom ${match.code} está pausado no momento.`,
    };
  }

  if (match.minSubtotal > 0 && itemsSubtotal + 0.001 < match.minSubtotal) {
    const missing = Math.max(0, match.minSubtotal - itemsSubtotal)
      .toFixed(2)
      .replace('.', ',');
    const minFmt = match.minSubtotal.toFixed(2).replace('.', ',');
    return {
      valid: false,
      coupon: match,
      discountAmount: 0,
      message: `O cupom ${match.code} vale para pedidos a partir de R$ ${minFmt} em produtos (faltam R$ ${missing}).`,
    };
  }

  if (match.serviceRestriction === 'retirar' && serviceType === 'entregar') {
    return {
      valid: false,
      coupon: match,
      discountAmount: 0,
      message: `O cupom ${match.code} é exclusivo para retirada no balcão da loja.`,
    };
  }

  if (match.serviceRestriction === 'entregar' && serviceType === 'retirar') {
    return {
      valid: false,
      coupon: match,
      discountAmount: 0,
      message: `O cupom ${match.code} é válido somente para pedidos com entrega.`,
    };
  }

  if (match.validUntilHour) {
    const limitMinutes = parseHourToMinutes(match.validUntilHour);
    const currentMinutes = getRioMinutesNow(now);
    if (limitMinutes !== null && currentMinutes > limitMinutes) {
      return {
        valid: false,
        coupon: match,
        discountAmount: 0,
        message: `O cupom ${match.code} vale apenas para pedidos feitos até ${match.validUntilHour}.`,
      };
    }
  }

  const rawDiscount =
    match.discountType === 'percent'
      ? (itemsSubtotal * match.discountValue) / 100
      : match.discountValue;

  // Hard margin protection: never discount more than 50% of items subtotal or itemsSubtotal itself
  const maxSafeDiscount = Math.min(itemsSubtotal, itemsSubtotal * 0.5);
  const discountAmount = Number(
    Math.max(0, Math.min(rawDiscount, maxSafeDiscount)).toFixed(2)
  );

  if (discountAmount <= 0) {
    return {
      valid: false,
      coupon: match,
      discountAmount: 0,
      message: 'Adicione itens ao pedido para aplicar este cupom.',
    };
  }

  const savedFmt = discountAmount.toFixed(2).replace('.', ',');
  return {
    valid: true,
    coupon: match,
    discountAmount,
    message: `Cupom ${match.code} aplicado: você economizou R$ ${savedFmt}!`,
  };
}

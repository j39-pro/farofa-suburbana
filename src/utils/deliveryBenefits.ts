import { CustomerDeliveryBenefitMode, DeliveryBenefitToken } from '../types/order';

export const DELIVERY_BENEFIT_MODE_LABELS: Record<CustomerDeliveryBenefitMode, string> = {
  isento: 'Taxa Desativada (Isento · R$ 0,00)',
  taxa_fixa: 'Taxa Fixa Personalizada',
  desconto_taxa: 'Desconto na Taxa de Entrega',
  desconto_pedido: 'Desconto no Pedido (Cliente Fiel)',
};

export const DELIVERY_BENEFIT_MODE_SHORT: Record<CustomerDeliveryBenefitMode, string> = {
  isento: 'Taxa Isenta',
  taxa_fixa: 'Taxa Fixa',
  desconto_taxa: 'Desc. na Taxa',
  desconto_pedido: 'Desc. no Pedido',
};

/**
 * Normalizes a Brazilian phone number into 10-11 local digits (DDD + number),
 * stripping formatting and optional country code "55".
 */
export function normalizeBenefitPhoneDigits(rawPhone?: string | null): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length >= 12 && digits.startsWith('55')) {
    const stripped = digits.slice(2);
    if (stripped.length === 10 || stripped.length === 11) {
      return stripped;
    }
  }
  return digits.slice(0, 11);
}

/**
 * Computes a deterministic 64-char hex SHA-256 token hash from normalized phone digits.
 * Used as the document ID in `delivery_benefit_tokens/{tokenHash}` so public checkout
 * can verify a customer's fee exemption/discount by phone WITHOUT exposing any PII list.
 */
export async function computeDeliveryBenefitTokenHash(rawPhone: string): Promise<string | null> {
  const digits = normalizeBenefitPhoneDigits(rawPhone);
  if (digits.length < 10) return null;

  const payload = `farofa-benefit-v1:${digits}`;

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(payload);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  return null;
}

export function formatBenefitCurrency(value: number): string {
  return `R$ ${Math.max(0, Number(value) || 0).toFixed(2).replace('.', ',')}`;
}

export function buildBenefitTokenLabel(
  mode: CustomerDeliveryBenefitMode,
  value: number
): string {
  const safeVal = Math.max(0, Number(value) || 0);
  if (mode === 'isento') return 'Taxa desativada · Cliente isento';
  if (mode === 'taxa_fixa') return `Taxa personalizada (${formatBenefitCurrency(safeVal)})`;
  if (mode === 'desconto_taxa') return `Desconto de ${formatBenefitCurrency(safeVal)} na taxa`;
  return `Desconto de ${formatBenefitCurrency(safeVal)} no pedido`;
}

export interface AppliedCustomerBenefitResult {
  deliveryFee: number;
  orderDiscount: number;
  overrideRule?: 'isencao_cliente' | 'taxa_personalizada';
  badgeLabel?: string;
  applied: boolean;
}

export function applyDeliveryBenefitToPricing(params: {
  baseDeliveryFee: number;
  itemsSubtotal: number;
  serviceType: 'entregar' | 'retirar' | null;
  benefit?: DeliveryBenefitToken | null;
}): AppliedCustomerBenefitResult {
  const baseFee = Math.max(0, Number(params.baseDeliveryFee) || 0);
  const subtotal = Math.max(0, Number(params.itemsSubtotal) || 0);
  const benefit = params.benefit;

  if (!benefit || !benefit.active) {
    return {
      deliveryFee: baseFee,
      orderDiscount: 0,
      applied: false,
    };
  }

  const safeValue = Math.max(0, Number(benefit.value) || 0);

  if (benefit.mode === 'desconto_pedido') {
    const orderDiscount = Math.min(subtotal, safeValue);
    return {
      deliveryFee: baseFee,
      orderDiscount: Number(orderDiscount.toFixed(2)),
      badgeLabel: benefit.label || buildBenefitTokenLabel('desconto_pedido', safeValue),
      applied: orderDiscount > 0,
    };
  }

  // Delivery-fee-specific benefits only apply when serviceType === 'entregar'
  if (params.serviceType !== 'entregar') {
    return {
      deliveryFee: baseFee,
      orderDiscount: 0,
      applied: false,
    };
  }

  if (benefit.mode === 'isento') {
    return {
      deliveryFee: 0,
      orderDiscount: 0,
      overrideRule: 'isencao_cliente',
      badgeLabel: benefit.label || 'Taxa desativada · Cliente isento (R$ 0,00)',
      applied: true,
    };
  }

  if (benefit.mode === 'taxa_fixa') {
    return {
      deliveryFee: Number(safeValue.toFixed(2)),
      orderDiscount: 0,
      overrideRule: 'taxa_personalizada',
      badgeLabel: benefit.label || buildBenefitTokenLabel('taxa_fixa', safeValue),
      applied: true,
    };
  }

  if (benefit.mode === 'desconto_taxa') {
    const nextFee = Math.max(0, Number((baseFee - safeValue).toFixed(2)));
    return {
      deliveryFee: nextFee,
      orderDiscount: 0,
      overrideRule: nextFee === 0 ? 'isencao_cliente' : 'taxa_personalizada',
      badgeLabel: benefit.label || buildBenefitTokenLabel('desconto_taxa', safeValue),
      applied: true,
    };
  }

  return {
    deliveryFee: baseFee,
    orderDiscount: 0,
    applied: false,
  };
}

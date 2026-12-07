import { CompletedOrder, StoreSettings } from '../types/order';
import { normalizeWhatsappDigitsForWaMe } from '../data/catalog';

export interface QuickOrderNoticePreset {
  id: 'na_chapa' | 'saiu_entrega' | 'no_portao' | 'confirmar_detalhe';
  shortLabel: string;
  noticeText: string;
}

export const QUICK_ORDER_NOTICES: QuickOrderNoticePreset[] = [
  {
    id: 'na_chapa',
    shortLabel: 'Na Chapa',
    noticeText: 'Seu almoço já está na chapa sendo preparado com capricho!',
  },
  {
    id: 'saiu_entrega',
    shortLabel: 'Saiu p/ Entrega',
    noticeText: 'Nosso entregador acabou de sair com seu pedido quentinho!',
  },
  {
    id: 'no_portao',
    shortLabel: 'Cheguei no Portão',
    noticeText: 'O entregador chegou no endereço! Pode atender no portão?',
  },
  {
    id: 'confirmar_detalhe',
    shortLabel: 'Confirmar Detalhe',
    noticeText: 'Oi! Precisamos confirmar rapidinho um detalhe do seu pedido. Pode responder aqui?',
  },
];

export function hasValidCustomerWhatsappPhone(phoneRaw?: string): boolean {
  const digits = normalizeWhatsappDigitsForWaMe(phoneRaw || '');
  return digits.length >= 12;
}

export function buildQuickNoticeWhatsappUrl(
  order: CompletedOrder,
  noticeText: string,
  storeSettings: StoreSettings,
  options?: { phoneOverride?: string; senderName?: string }
): string {
  const overrideDigits = normalizeWhatsappDigitsForWaMe(options?.phoneOverride || '');
  const customerPhoneDigits = normalizeWhatsappDigitsForWaMe(order.customerPhone || '');
  const fallbackStoreDigits = normalizeWhatsappDigitsForWaMe(storeSettings.whatsapp);
  const targetDigits =
    overrideDigits.length >= 12
      ? overrideDigits
      : customerPhoneDigits.length >= 12
        ? customerPhoneDigits
        : fallbackStoreDigits;

  const firstName = order.customerName.trim().split(/\s+/)[0] || 'Cliente';
  const lines = [
    `Olá ${firstName}! Aqui é da *${storeSettings.storeName}*.`,
    `Pedido *${order.orderNumber}*:`,
    noticeText.trim(),
  ];
  const signer = options?.senderName?.trim() || order.courierName?.trim();
  if (signer) {
    lines.push(`Enviado por: ${signer}`);
  }

  return `https://wa.me/${targetDigits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildDirectCustomerWhatsappUrl(params: {
  phone: string;
  customerName?: string;
  message: string;
  storeSettings: StoreSettings;
  senderName?: string;
}): string | null {
  const targetDigits = normalizeWhatsappDigitsForWaMe(params.phone || '');
  if (targetDigits.length < 12) return null;

  const cleanMsg = params.message.trim();
  if (!cleanMsg) return null;

  const firstName = (params.customerName || '').trim().split(/\s+/)[0];
  const greeting = firstName
    ? `Olá ${firstName}! Aqui é da *${params.storeSettings.storeName}*.`
    : `Olá! Aqui é da *${params.storeSettings.storeName}*.`;
  const lines = [greeting, cleanMsg];
  if (params.senderName?.trim()) {
    lines.push(`Enviado por: ${params.senderName.trim()}`);
  }

  return `https://wa.me/${targetDigits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function formatQuickNoticeTime(timestampMs?: number): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return '';
  return new Date(timestampMs).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

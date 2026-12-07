import { auth } from '../firebase';
import { PixVerificationStatus } from '../types/order';

export interface PixCapabilities {
  gatewayEnabled: boolean;
  gatewayProvider: string | null;
  receiptVerificationEnabled: boolean;
}

export interface PixGatewayCharge {
  provider: string;
  paymentId: string;
  status: string;
  qrCode: string;
  qrCodeBase64: string;
  ticketUrl: string;
  expiresAt: string | null;
}

export interface PixVerificationResult {
  verified: boolean;
  verificationStatus: PixVerificationStatus;
  provider?: string;
  paymentId?: string;
  e2eid?: string;
  paidAmount?: number;
  receiverName?: string;
  receiverBank?: string;
  payerName?: string;
  transactionDateTime?: string;
  verifiedAtMs?: number;
  message: string;
}

export async function fetchPixCapabilities(): Promise<PixCapabilities> {
  try {
    const res = await fetch('/api/pix/capabilities');
    if (!res.ok) {
      return { gatewayEnabled: false, gatewayProvider: null, receiptVerificationEnabled: true };
    }
    return (await res.json()) as PixCapabilities;
  } catch {
    return { gatewayEnabled: false, gatewayProvider: null, receiptVerificationEnabled: false };
  }
}

export async function createGatewayPixCharge(params: {
  amount: number;
  description: string;
  payerName?: string;
  externalReference?: string;
}): Promise<PixGatewayCharge> {
  const res = await fetch('/api/pix/gateway/charge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as Partial<PixGatewayCharge> & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Falha ao gerar cobrança PIX no gateway.');
  }
  return data as PixGatewayCharge;
}

export async function checkGatewayPixStatus(paymentId: string): Promise<PixVerificationResult> {
  const res = await fetch(`/api/pix/gateway/status/${encodeURIComponent(paymentId)}`);
  const data = (await res.json()) as {
    paid?: boolean;
    verificationStatus?: PixVerificationStatus;
    provider?: string;
    paymentId?: string;
    e2eid?: string;
    paidAmount?: number;
    payerName?: string;
    verifiedAtMs?: number | null;
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Erro ao consultar status no gateway.');
  }
  return {
    verified: Boolean(data.paid),
    verificationStatus: data.verificationStatus || 'aguardando_confirmacao',
    provider: data.provider,
    paymentId: data.paymentId,
    e2eid: data.e2eid,
    paidAmount: data.paidAmount,
    payerName: data.payerName,
    verifiedAtMs: data.verifiedAtMs ?? undefined,
    message: data.message || 'Status atualizado.',
  };
}

export async function verifyPixReceiptFile(params: {
  file: File;
  expectedAmount: number;
  hasPendingDeliveryFee: boolean;
  expectedPixKey: string;
  expectedPixHolder: string;
  expectedPixBank: string;
  sessionKey: string;
}): Promise<PixVerificationResult> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo do comprovante.'));
    reader.readAsDataURL(params.file);
  });

  const res = await fetch('/api/pix/verify-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dataBase64: dataUrl,
      mimeType: params.file.type || 'image/jpeg',
      expectedAmount: params.expectedAmount,
      hasPendingDeliveryFee: params.hasPendingDeliveryFee,
      expectedPixKey: params.expectedPixKey,
      expectedPixHolder: params.expectedPixHolder,
      expectedPixBank: params.expectedPixBank,
      sessionKey: params.sessionKey,
    }),
  });

  const data = (await res.json()) as PixVerificationResult;
  return {
    verified: Boolean(data.verified),
    verificationStatus: data.verificationStatus || 'aguardando_confirmacao',
    e2eid: data.e2eid,
    paidAmount: data.paidAmount,
    receiverName: data.receiverName,
    receiverBank: data.receiverBank,
    payerName: data.payerName,
    transactionDateTime: data.transactionDateTime,
    verifiedAtMs: data.verifiedAtMs,
    message: data.message || 'Verificação concluída.',
  };
}

export async function checkUnifiedPixStatus(params: {
  gatewayPaymentId?: string;
  e2eid?: string;
  expectedAmount?: number;
}): Promise<PixVerificationResult> {
  const res = await fetch('/api/pix/check-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as {
    paid?: boolean;
    verificationStatus?: PixVerificationStatus;
    provider?: string;
    paymentId?: string;
    e2eid?: string;
    paidAmount?: number;
    verifiedAtMs?: number | null;
    message?: string;
  };
  return {
    verified: Boolean(data.paid),
    verificationStatus: data.verificationStatus || 'aguardando_confirmacao',
    provider: data.provider,
    paymentId: data.paymentId,
    e2eid: data.e2eid,
    paidAmount: data.paidAmount,
    verifiedAtMs: data.verifiedAtMs ?? undefined,
    message: data.message || 'Status verificado.',
  };
}

export interface WebhookPixUpdate {
  orderId: string;
  orderNumber: string;
  normalizedCode: string;
  pixPaid: true;
  paymentConfirmed: true;
  pixVerificationStatus: 'confirmado_comprovante';
  pixEndToEndId: string;
  pixVerifiedAmount: number;
  pixVerifiedAtMs: number;
  pixVerificationMessage: string;
  pixPayerName: string;
}

export async function registerPendingPixOrderForWebhook(params: {
  orderId?: string;
  orderNumber: string;
  expectedAmount: number;
  customerPhone?: string;
  pixKey?: string;
  pixHolder?: string;
  pixBank?: string;
}): Promise<void> {
  try {
    await fetch('/api/pix/register-pending', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  } catch {
    // Non-blocking registration for background webhook matching
  }
}

export async function fetchWebhookPixUpdates(
  orderNumber?: string
): Promise<WebhookPixUpdate[]> {
  try {
    const qs = orderNumber ? `?orderNumber=${encodeURIComponent(orderNumber)}` : '';
    const headers: Record<string, string> = {};
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken().catch(() => '');
      if (idToken) {
        headers['x-firebase-id-token'] = idToken;
      }
    }
    const res = await fetch(`/api/pix/webhook/updates${qs}`, {
      credentials: 'include',
      headers,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { updates?: WebhookPixUpdate[] };
    return Array.isArray(data.updates) ? data.updates : [];
  } catch {
    return [];
  }
}

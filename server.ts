import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  ASSISTANT_VOICE_PROFILE_VERSION,
  STATIC_ASSISTANT_GUIDANCE_CATALOG,
  getStaticKeyForSpeech,
} from './src/data/assistantGuidance.ts';
import {
  AUTHORIZED_DEVELOPER_EMAILS,
  isAuthorizedDeveloperEmail,
} from './src/data/developer.ts';
import {
  MASTER_COMMAND_PROMPT,
  TECHNICAL_SPEC_SECTIONS,
  formatFullTechnicalSpecText,
} from './server/proprietaryBlueprint.ts';
import {
  DEVELOPER_COMPLETE_DOSSIER_MD,
  SAAS_HANDOVER_CONTRACT_MD,
} from './server/developerDossier.ts';
import {
  buildAddressKitMasterPrompt,
  buildCheckoutFlowMasterPrompt,
} from './server/reusableKitsPrompts.ts';
import {
  DEFAULT_PIX_ACCOUNT_HOLDER,
  buildPixArrivalSpeechText,
  parseBankPixNotification,
} from './src/utils/pixNotificationParser.ts';
import type {
  IncomingPixAnnouncement,
  PixAnnouncementSource,
} from './src/utils/pixNotificationParser.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.disable('x-powered-by');
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(self), publickey-credentials-create=(self), publickey-credentials-get=(self), microphone=(), geolocation=()'
  );
  next();
});
app.use(
  express.json({
    limit: '12mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

function safeTimingEqual(candidate: string, expected: string): boolean {
  if (!candidate || !expected) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const publicRateBuckets = new Map<string, { count: number; resetAtMs: number }>();
const PUBLIC_RATE_WINDOW_MS = 60_000;
const MAX_RATE_BUCKETS = 2000;

function checkPublicApiRateLimit(
  req: Request,
  scope: string,
  maxPerMinute: number
): boolean {
  const now = Date.now();
  if (publicRateBuckets.size > MAX_RATE_BUCKETS) {
    for (const [k, v] of publicRateBuckets.entries()) {
      if (now > v.resetAtMs) publicRateBuckets.delete(k);
    }
  }
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket.remoteAddress || 'unknown';
  const key = `${scope}:${ip}`;
  const current = publicRateBuckets.get(key);
  if (!current || now > current.resetAtMs) {
    publicRateBuckets.set(key, { count: 1, resetAtMs: now + PUBLIC_RATE_WINDOW_MS });
    return true;
  }
  if (current.count >= maxPerMinute) {
    return false;
  }
  current.count += 1;
  return true;
}

// Track gateway webhook updates & receipt E2E replay prevention in-memory
interface GatewayStatusEntry {
  paymentId: string;
  status: string;
  e2eid: string;
  paidAmount: number;
  payerName: string;
  verifiedAtMs: number;
}

const gatewayStatusCache = new Map<string, GatewayStatusEntry>();
const usedReceiptE2E = new Map<string, { sessionKey: string; verifiedAtMs: number; amount: number }>();
const usedReceiptHashes = new Map<string, { sessionKey: string; verifiedAtMs: number; e2eid: string }>();

interface PendingPixOrderRecord {
  orderId: string;
  orderNumber: string;
  normalizedCode: string;
  expectedAmount: number;
  customerPhoneDigits: string;
  pixKey: string;
  pixHolder: string;
  pixBank: string;
  createdAtMs: number;
}

interface WebhookPixApproval {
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

const pendingPixOrdersRegistry = new Map<string, PendingPixOrderRecord>();
const webhookVerifiedPixPayments = new Map<string, WebhookPixApproval>();

// Real-time Pix Arrival Narrator feed (capped, deduplicated, 24h TTL)
const MAX_INCOMING_PIX_EVENTS = 50;
const incomingPixAnnouncements: IncomingPixAnnouncement[] = [];
const incomingPixExternalIds = new Map<string, number>();
const incomingPixSseClients = new Set<Response>();

function pruneIncomingPixAnnouncements(): void {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  while (
    incomingPixAnnouncements.length > 0 &&
    incomingPixAnnouncements[incomingPixAnnouncements.length - 1].receivedAtMs < cutoff
  ) {
    incomingPixAnnouncements.pop();
  }
  if (incomingPixAnnouncements.length > MAX_INCOMING_PIX_EVENTS) {
    incomingPixAnnouncements.length = MAX_INCOMING_PIX_EVENTS;
  }
  for (const [extId, ts] of incomingPixExternalIds.entries()) {
    if (ts < cutoff) incomingPixExternalIds.delete(extId);
  }
}

function recordIncomingPixAnnouncement(params: {
  amount: number;
  payerName: string;
  institution: string;
  accountHolder?: string;
  source: PixAnnouncementSource;
  rawPreview?: string;
  externalId?: string;
}): { announcement: IncomingPixAnnouncement; deduplicated: boolean } {
  pruneIncomingPixAnnouncements();
  const now = Date.now();
  const roundedAmount = Math.round(params.amount * 100) / 100;
  const cleanPayer = String(params.payerName || '').trim().slice(0, 120);
  const cleanInstitution = String(params.institution || '').trim().slice(0, 80);
  const cleanHolder =
    String(params.accountHolder || '').trim().slice(0, 120) || DEFAULT_PIX_ACCOUNT_HOLDER;
  const cleanExternalId = String(params.externalId || '').trim().slice(0, 140);

  if (cleanExternalId && incomingPixExternalIds.has(cleanExternalId)) {
    const existing = incomingPixAnnouncements.find(
      (item) => item.amount === roundedAmount && item.payerName === cleanPayer
    );
    if (existing) {
      return { announcement: existing, deduplicated: true };
    }
  }

  // Deduplicate identical notifications within 90 seconds (Android status bar re-posts)
  const duplicateRecent = incomingPixAnnouncements.find(
    (item) =>
      now - item.receivedAtMs <= 90_000 &&
      Math.abs(item.amount - roundedAmount) < 0.005 &&
      normalizeAsciiText(item.payerName) === normalizeAsciiText(cleanPayer) &&
      normalizeAsciiText(item.institution) === normalizeAsciiText(cleanInstitution) &&
      params.source !== 'teste_painel'
  );
  if (duplicateRecent) {
    return { announcement: duplicateRecent, deduplicated: true };
  }

  const speechText = buildPixArrivalSpeechText({
    amount: roundedAmount,
    payerName: cleanPayer,
    institution: cleanInstitution,
    accountHolder: cleanHolder,
  });

  const announcement: IncomingPixAnnouncement = {
    id: `pix_${now}_${crypto.randomBytes(4).toString('hex')}`,
    receivedAtMs: now,
    accountHolder: cleanHolder,
    amount: roundedAmount,
    payerName: cleanPayer,
    institution: cleanInstitution,
    source: params.source,
    rawPreview: String(params.rawPreview || '').slice(0, 280),
    speechText,
  };

  incomingPixAnnouncements.unshift(announcement);
  if (incomingPixAnnouncements.length > MAX_INCOMING_PIX_EVENTS) {
    incomingPixAnnouncements.length = MAX_INCOMING_PIX_EVENTS;
  }
  if (cleanExternalId) {
    incomingPixExternalIds.set(cleanExternalId, now);
  }

  const payload = `event: pix_received\ndata: ${JSON.stringify(announcement)}\n\n`;
  for (const client of incomingPixSseClients) {
    try {
      client.write(payload);
    } catch {
      incomingPixSseClients.delete(client);
    }
  }

  return { announcement, deduplicated: false };
}

function normalizeOrderCode(raw?: string): string {
  return String(raw || '')
    .replace(/^#/, '')
    .trim()
    .toUpperCase();
}

function prunePixWebhookCaches(): void {
  const now = Date.now();
  const cutoff24h = now - 24 * 60 * 60 * 1000;
  const cutoff7d = now - 7 * 24 * 60 * 60 * 1000;
  for (const [k, v] of pendingPixOrdersRegistry.entries()) {
    if (v.createdAtMs < cutoff24h) pendingPixOrdersRegistry.delete(k);
  }
  for (const [k, v] of webhookVerifiedPixPayments.entries()) {
    if (v.pixVerifiedAtMs < cutoff24h) webhookVerifiedPixPayments.delete(k);
  }
  for (const [k, v] of gatewayStatusCache.entries()) {
    if (v.verifiedAtMs < cutoff24h) gatewayStatusCache.delete(k);
  }
  for (const [k, v] of usedReceiptE2E.entries()) {
    if (v.verifiedAtMs < cutoff7d) usedReceiptE2E.delete(k);
  }
  for (const [k, v] of usedReceiptHashes.entries()) {
    if (v.verifiedAtMs < cutoff7d) usedReceiptHashes.delete(k);
  }
  pruneIncomingPixAnnouncements();
}

function getGeminiClient(apiVersion?: string): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeAsciiText(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDigits(raw: string): string {
  return String(raw || '').replace(/\D/g, '');
}

function doesRecipientMatchStore(
  extracted: {
    receiverName: string;
    receiverKeyOrCpf: string;
    receiverBank: string;
  },
  expectedPixKey: string,
  expectedPixHolder: string,
  expectedPixBank: string
): { matches: boolean; reason: string } {
  const keyDigits = extractDigits(expectedPixKey);
  const extractedKeyDigits = extractDigits(extracted.receiverKeyOrCpf);
  const extractedKeyNorm = normalizeAsciiText(extracted.receiverKeyOrCpf);
  const expectedKeyNorm = normalizeAsciiText(expectedPixKey);

  // 1. Direct key or trailing digits match (phones/CPFs often masked like **91719686)
  if (keyDigits.length >= 6 && extractedKeyDigits.length >= 4) {
    const tail6 = keyDigits.slice(-6);
    const tail4 = keyDigits.slice(-4);
    if (extractedKeyDigits.includes(keyDigits) || extractedKeyDigits.includes(tail6)) {
      return { matches: true, reason: 'Chave PIX compatível com o destinatário.' };
    }
    if (extractedKeyDigits.endsWith(tail4) && extractedKeyDigits.length >= 4) {
      // Partial masked phone match -> also verify name or bank does not contradict
      const normHolder = normalizeAsciiText(expectedPixHolder);
      const normRecv = normalizeAsciiText(extracted.receiverName);
      const holderTokens = normHolder.split(' ').filter((t) => t.length >= 3);
      const overlap = holderTokens.filter((t) => normRecv.includes(t));
      if (overlap.length >= 1) {
        return { matches: true, reason: 'Chave PIX parcialmente mascarada e titular compatíveis.' };
      }
    }
  }
  if (expectedKeyNorm && extractedKeyNorm && extractedKeyNorm === expectedKeyNorm) {
    return { matches: true, reason: 'Chave PIX idêntica.' };
  }

  // 2. Holder name token overlap check
  const stopWords = new Set(['dos', 'das', 'de', 'da', 'do', 'ltda', 'eireli', 'me', 'sa']);
  const holderTokens = normalizeAsciiText(expectedPixHolder)
    .split(' ')
    .filter((t) => t.length >= 3 && !stopWords.has(t));
  const recvNameNorm = normalizeAsciiText(extracted.receiverName);
  const matchedTokens = holderTokens.filter((t) => recvNameNorm.includes(t));

  if (matchedTokens.length >= 2) {
    return { matches: true, reason: 'Nome do recebedor compatível com o titular cadastrado.' };
  }

  const expectedBankNorm = normalizeAsciiText(expectedPixBank);
  const recvBankNorm = normalizeAsciiText(extracted.receiverBank);
  const bankMatches =
    Boolean(expectedBankNorm) &&
    Boolean(recvBankNorm) &&
    (recvBankNorm.includes(expectedBankNorm) || expectedBankNorm.includes(recvBankNorm));

  if (matchedTokens.length >= 1 && bankMatches) {
    return { matches: true, reason: 'Titular e banco do recebedor compatíveis.' };
  }

  // If receipt didn't display receiver info clearly at all, don't auto-approve silently
  if (!recvNameNorm && !extractedKeyDigits) {
    return {
      matches: false,
      reason: 'Não foi possível confirmar o recebedor/chave PIX no comprovante enviado.',
    };
  }

  return {
    matches: false,
    reason: `Recebedor do comprovante (${extracted.receiverName || extracted.receiverKeyOrCpf || 'não identificado'}) não confere com ${expectedPixHolder} (${expectedPixKey}).`,
  };
}

function formatMercadoPagoStatus(status: string): {
  paid: boolean;
  verificationStatus: 'confirmado_gateway' | 'aguardando_confirmacao' | 'divergente';
  message: string;
} {
  if (status === 'approved') {
    return {
      paid: true,
      verificationStatus: 'confirmado_gateway',
      message: 'Pagamento PIX confirmado automaticamente pelo gateway.',
    };
  }
  if (status === 'rejected' || status === 'cancelled' || status === 'refunded') {
    return {
      paid: false,
      verificationStatus: 'divergente',
      message: `Pagamento não concluído no gateway (status: ${status}).`,
    };
  }
  return {
    paid: false,
    verificationStatus: 'aguardando_confirmacao',
    message: 'Cobrança PIX gerada — aguardando liquidação no banco.',
  };
}

// --- PIX Capabilities ---
app.get('/api/pix/capabilities', (_req: Request, res: Response) => {
  const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  const hasGemini = Boolean(getGeminiClient());
  res.json({
    gatewayEnabled: Boolean(mpToken),
    gatewayProvider: mpToken ? 'mercadopago' : null,
    receiptVerificationEnabled: hasGemini,
  });
});

// --- Plain-Language System Health Check (Admin & Developer Check-up) ---
app.get('/api/system/health-check', async (req: Request, res: Response) => {
  const authorized = await requirePortalStaffOrDevAuth(req);
  if (!authorized) {
    res.status(401).json({ ok: false, error: 'Acesso restrito à equipe autenticada da loja.' });
    return;
  }
  const mem = process.memoryUsage();
  const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  const waToken = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const waVerifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();
  const waAppSecret = (process.env.WHATSAPP_APP_SECRET || '').trim();
  const pixWebhookSecret = (process.env.PIX_WEBHOOK_SECRET || '').trim();
  const devSessionSecret = (process.env.DEVELOPER_SESSION_SECRET || '').trim();
  const hasGemini = Boolean(getGeminiClient());

  // Detect common misconfiguration where store phone number was pasted into WhatsApp Cloud API token
  const waTokenDigitsOnly = waToken.replace(/\D/g, '');
  const waTokenLooksLikePhone =
    waToken.length > 0 &&
    waToken.length <= 20 &&
    waTokenDigitsOnly.length >= 8 &&
    waTokenDigitsOnly.length <= 15 &&
    /^[+\d\s().-]+$/.test(waToken);

  const manifest = readStaticAudioManifest();
  const readyAudios = STATIC_ASSISTANT_GUIDANCE_CATALOG.filter((item) => {
    const fp = path.join(STATIC_AUDIO_DIR, `${item.key}.wav`);
    return Boolean(manifest.files[item.key] && fs.existsSync(fp));
  }).length;

  const now = Date.now();
  const ttsCoolingDown = TTS_VOICE_MODELS.every(
    (m) => (ttsModelCooldownUntilMs.get(m) || 0) > now
  );

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    serverTimeIso: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: {
      rss: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
      heapUsed: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
    },
    integrations: {
      geminiReady: hasGemini,
      mercadoPagoReady: Boolean(mpToken),
      whatsappCloudApiReady: Boolean(waToken) && !waTokenLooksLikePhone,
      whatsappTokenLooksLikePhone: waTokenLooksLikePhone,
      whatsappWebhookReady: Boolean(waVerifyToken),
      whatsappSignatureEnforced: Boolean(waAppSecret),
      pixWebhookSecretConfigured: Boolean(pixWebhookSecret),
      developerSessionSecretFixed: Boolean(devSessionSecret),
    },
    assistantAudio: {
      readyCount: readyAudios,
      totalCount: STATIC_ASSISTANT_GUIDANCE_CATALOG.length,
      ttsCoolingDown,
    },
    inMemoryQueues: {
      pendingPixOrders: pendingPixOrdersRegistry.size,
      approvedWebhookPix: webhookVerifiedPixPayments.size,
      usedReceiptIds: usedReceiptE2E.size,
    },
  });
});

// --- Gateway PIX Charge Creation (Mercado Pago API v1) ---
app.post('/api/pix/gateway/charge', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'pix-charge', 15)) {
    res.status(429).json({
      error: 'Muitas solicitações de cobrança PIX em sequência. Aguarde um instante.',
    });
    return;
  }
  const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  if (!mpToken) {
    res.status(503).json({
      error: 'Integração com gateway PIX (MERCADOPAGO_ACCESS_TOKEN) não configurada neste servidor.',
    });
    return;
  }

  const { amount, description, payerEmail, payerName, externalReference } = req.body as {
    amount?: number;
    description?: string;
    payerEmail?: string;
    payerName?: string;
    externalReference?: string;
  };

  const numericAmount = Number(amount || 0);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    res.status(400).json({ error: 'Valor do pedido inválido para geração de cobrança PIX.' });
    return;
  }

  const idempotencyKey = crypto.randomUUID();
  try {
    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mpToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        transaction_amount: Number(numericAmount.toFixed(2)),
        description: (description || 'Pedido Farofa Suburbana').slice(0, 120),
        payment_method_id: 'pix',
        external_reference: (externalReference || `FS-${Date.now()}`).slice(0, 64),
        payer: {
          email: (payerEmail && payerEmail.includes('@')) ? payerEmail : 'cliente@farofasuburbana.com.br',
          first_name: (payerName || 'Cliente').trim().slice(0, 60),
        },
      }),
    });

    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      res.status(response.status).json({
        error: String(data.message || 'Falha ao criar cobrança PIX no gateway.'),
      });
      return;
    }

    const poi = (data.point_of_interaction || {}) as Record<string, unknown>;
    const txData = (poi.transaction_data || {}) as Record<string, unknown>;

    res.json({
      provider: 'mercadopago',
      paymentId: String(data.id || ''),
      status: String(data.status || 'pending'),
      qrCode: String(txData.qr_code || ''),
      qrCodeBase64: String(txData.qr_code_base64 || ''),
      ticketUrl: String(txData.ticket_url || ''),
      expiresAt: data.date_of_expiration ? String(data.date_of_expiration) : null,
    });
  } catch (err) {
    console.error('Erro ao criar cobrança PIX no Mercado Pago:', err);
    res.status(502).json({ error: 'Erro de comunicação com o gateway de pagamento PIX.' });
  }
});

// --- Gateway PIX Status Verification ---
app.get('/api/pix/gateway/status/:paymentId', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'pix-status', 60)) {
    res.status(429).json({ error: 'Muitas consultas de status PIX em sequência. Aguarde alguns segundos.' });
    return;
  }
  const paymentId = String(req.params.paymentId || '').trim();
  if (!paymentId) {
    res.status(400).json({ error: 'ID do pagamento não informado.' });
    return;
  }

  const cached = gatewayStatusCache.get(paymentId);
  if (cached && cached.status === 'approved') {
    res.json({
      paid: true,
      status: 'approved',
      verificationStatus: 'confirmado_gateway',
      provider: 'mercadopago',
      paymentId: cached.paymentId,
      e2eid: cached.e2eid,
      paidAmount: cached.paidAmount,
      payerName: cached.payerName,
      verifiedAtMs: cached.verifiedAtMs,
      message: 'Pagamento PIX confirmado automaticamente pelo gateway.',
    });
    return;
  }

  const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  if (!mpToken) {
    res.status(503).json({
      error: 'Gateway PIX não configurado para consulta de status.',
    });
    return;
  }

  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: {
          Authorization: `Bearer ${mpToken}`,
        },
      }
    );

    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      res.status(response.status).json({
        error: String(data.message || 'Não foi possível consultar o status do pagamento PIX.'),
      });
      return;
    }

    const status = String(data.status || 'pending');
    const poi = (data.point_of_interaction || {}) as Record<string, unknown>;
    const txData = (poi.transaction_data || {}) as Record<string, unknown>;
    const payer = (data.payer || {}) as Record<string, unknown>;
    const mapped = formatMercadoPagoStatus(status);
    const e2eid = String(txData.e2e_id || `MP-${paymentId}`);
    const paidAmount = Number(data.transaction_amount || 0);
    const payerName = [payer.first_name, payer.last_name].filter(Boolean).join(' ').trim();
    const verifiedAtMs = Date.now();

    if (mapped.paid) {
      gatewayStatusCache.set(paymentId, {
        paymentId,
        status,
        e2eid,
        paidAmount,
        payerName,
        verifiedAtMs,
      });
    }

    res.json({
      paid: mapped.paid,
      status,
      verificationStatus: mapped.verificationStatus,
      provider: 'mercadopago',
      paymentId,
      e2eid,
      paidAmount,
      payerName,
      verifiedAtMs: mapped.paid ? verifiedAtMs : null,
      message: mapped.message,
    });
  } catch (err) {
    console.error('Erro ao consultar status PIX:', err);
    res.status(502).json({ error: 'Falha ao consultar status do PIX no gateway.' });
  }
});

// --- Gateway Webhook Receiver (Mercado Pago IPN / Webhooks) ---
app.post('/api/pix/gateway/webhook', async (req: Request, res: Response) => {
  const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  const body = (req.body || {}) as {
    type?: string;
    action?: string;
    data?: { id?: string | number };
  };
  const queryId = typeof req.query['data.id'] === 'string' ? req.query['data.id'] : undefined;
  const paymentId = String(body?.data?.id || queryId || '').trim();

  if (mpToken && paymentId) {
    try {
      const response = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
        {
          headers: { Authorization: `Bearer ${mpToken}` },
        }
      );
      if (response.ok) {
        const data = (await response.json()) as Record<string, unknown>;
        if (String(data.status || '') === 'approved') {
          const poi = (data.point_of_interaction || {}) as Record<string, unknown>;
          const txData = (poi.transaction_data || {}) as Record<string, unknown>;
          const payer = (data.payer || {}) as Record<string, unknown>;
          const paidAmount = Number(data.transaction_amount || 0);
          const payerName = [payer.first_name, payer.last_name].filter(Boolean).join(' ').trim();
          const e2eid = String(txData.e2e_id || `MP-${paymentId}`);
          gatewayStatusCache.set(paymentId, {
            paymentId,
            status: 'approved',
            e2eid,
            paidAmount,
            payerName,
            verifiedAtMs: Date.now(),
          });
          if (paidAmount > 0) {
            recordIncomingPixAnnouncement({
              amount: paidAmount,
              payerName,
              institution: 'Mercado Pago',
              accountHolder: DEFAULT_PIX_ACCOUNT_HOLDER,
              source: 'gateway_pix',
              rawPreview: `Pix aprovado via Mercado Pago (#${paymentId})`,
              externalId: e2eid,
            });
          }
        }
      }
    } catch (err) {
      console.warn('Webhook PIX erro ao validar pagamento:', err);
    }
  }

  res.status(200).json({ received: true });
});

const ALLOWED_RECEIPT_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

interface PixOcrAnalysisResult {
  httpStatus: number;
  verified: boolean;
  verificationStatus: 'confirmado_comprovante' | 'aguardando_confirmacao' | 'divergente';
  e2eid?: string;
  paidAmount?: number;
  receiverName?: string;
  receiverBank?: string;
  payerName?: string;
  transactionDateTime?: string;
  verifiedAtMs?: number;
  message: string;
}

async function analyzePixReceiptWithGemini(params: {
  dataBase64: string;
  mimeType: string;
  expectedAmount: number;
  hasPendingDeliveryFee?: boolean;
  expectedPixKey?: string;
  expectedPixHolder?: string;
  expectedPixBank?: string;
  sessionKey: string;
  requireExactTotal?: boolean;
}): Promise<PixOcrAnalysisResult> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      httpStatus: 503,
      verified: false,
      verificationStatus: 'aguardando_confirmacao',
      message:
        'Validação automática de comprovante indisponível no servidor (chave GEMINI_API_KEY ausente).',
    };
  }

  const normalizedMime = String(params.mimeType || '').toLowerCase().split(';')[0].trim();
  if (!params.dataBase64 || !ALLOWED_RECEIPT_MIMES.has(normalizedMime)) {
    return {
      httpStatus: 400,
      verified: false,
      verificationStatus: 'divergente',
      message: 'Envie um comprovante PIX em imagem (JPG, PNG, WEBP) ou PDF.',
    };
  }

  const cleanBase64 = params.dataBase64.includes(',')
    ? params.dataBase64.split(',')[1]
    : params.dataBase64;
  const rawBuffer = Buffer.from(cleanBase64, 'base64');
  if (rawBuffer.length === 0 || rawBuffer.length > 8 * 1024 * 1024) {
    return {
      httpStatus: 400,
      verified: false,
      verificationStatus: 'divergente',
      message: 'Arquivo inválido ou maior que 8 MB.',
    };
  }

  const fileHash = crypto.createHash('sha256').update(rawBuffer).digest('hex');
  const activeSession = String(params.sessionKey || 'default').slice(0, 80);
  const existingHashUse = usedReceiptHashes.get(fileHash);
  if (existingHashUse && existingHashUse.sessionKey !== activeSession) {
    return {
      httpStatus: 409,
      verified: false,
      verificationStatus: 'divergente',
      message:
        'Este mesmo arquivo de comprovante já foi utilizado para validar outro pedido.',
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
              data: cleanBase64,
            },
          },
          {
            text:
              'Analise este documento/imagem bancário enviado por um cliente no Brasil e extraia os dados exatos do comprovante PIX. ' +
              'Verifique rigorosamente se é um comprovante de transferência PIX efetivada/concluída (NÃO marque transactionCompleted=true se for agendamento futuro, rascunho, cancelado, estornado, ou apenas tela de digitação/QR code). ' +
              'Extraia o valor exato em reais (amount como número decimal), nome completo ou parcial do recebedor (receiverName), chave PIX ou CPF/telefone do recebedor (receiverKeyOrCpf), banco/instituição do recebedor (receiverBank), nome do pagador (payerName), identificador E2E / ID da transação / código de autenticação (endToEndId) e data/hora.',
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isPixReceipt: {
              type: Type.BOOLEAN,
              description: 'Verdadeiro somente se o documento for um comprovante de transação PIX bancária.',
            },
            transactionCompleted: {
              type: Type.BOOLEAN,
              description:
                'Verdadeiro somente se o pagamento foi efetivado/concluído/pago; falso para agendado, pendente, erro ou tela prévia.',
            },
            statusText: {
              type: Type.STRING,
              description: 'Texto do status exibido no comprovante.',
            },
            amount: {
              type: Type.NUMBER,
              description: 'Valor pago em reais (ex: 27.99). Use 0 se ilegível.',
            },
            receiverName: {
              type: Type.STRING,
              description: 'Nome do destinatário/recebedor exibido no comprovante.',
            },
            receiverKeyOrCpf: {
              type: Type.STRING,
              description: 'Chave PIX ou CPF/CNPJ/telefone do recebedor exibido no comprovante.',
            },
            receiverBank: {
              type: Type.STRING,
              description: 'Banco ou instituição de destino exibida no comprovante.',
            },
            payerName: {
              type: Type.STRING,
              description: 'Nome do pagador exibido no comprovante.',
            },
            endToEndId: {
              type: Type.STRING,
              description: 'ID E2E (começa com E...), ID da transação ou código de autenticação.',
            },
            transactionDateTime: {
              type: Type.STRING,
              description: 'Data e hora exibidas no comprovante.',
            },
            notes: {
              type: Type.STRING,
              description: 'Observação curta caso algo impeça a confirmação.',
            },
          },
          required: ['isPixReceipt', 'transactionCompleted', 'amount'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      isPixReceipt?: boolean;
      transactionCompleted?: boolean;
      statusText?: string;
      amount?: number;
      receiverName?: string;
      receiverKeyOrCpf?: string;
      receiverBank?: string;
      payerName?: string;
      endToEndId?: string;
      transactionDateTime?: string;
      notes?: string;
    };

    if (!parsed.isPixReceipt) {
      return {
        httpStatus: 200,
        verified: false,
        verificationStatus: 'divergente',
        message:
          parsed.notes ||
          'O arquivo enviado não foi reconhecido como um comprovante de transferência PIX.',
      };
    }

    if (!parsed.transactionCompleted) {
      return {
        httpStatus: 200,
        verified: false,
        verificationStatus: 'aguardando_confirmacao',
        paidAmount: Number(parsed.amount || 0),
        message: `Comprovante detectado (${parsed.statusText || 'não concluído'}), mas a transferência ainda não consta como efetivada.`,
      };
    }

    const paidAmount = Number(parsed.amount || 0);
    const targetAmount = Number(params.expectedAmount || 0);

    if (!Number.isFinite(paidAmount) || paidAmount <= 0) {
      return {
        httpStatus: 200,
        verified: false,
        verificationStatus: 'divergente',
        message: 'Não foi possível identificar o valor pago no comprovante PIX.',
      };
    }

    if (params.requireExactTotal) {
      if (targetAmount <= 0 || Math.abs(paidAmount - targetAmount) > 0.05) {
        return {
          httpStatus: 200,
          verified: false,
          verificationStatus: 'divergente',
          paidAmount,
          e2eid: (parsed.endToEndId || '').trim().slice(0, 120) || undefined,
          message: `Valor do comprovante (R$ ${paidAmount.toFixed(2).replace('.', ',')}) não corresponde ao total do pedido (R$ ${targetAmount.toFixed(2).replace('.', ',')}).`,
        };
      }
    } else if (targetAmount > 0 && paidAmount + 0.05 < targetAmount) {
      return {
        httpStatus: 200,
        verified: false,
        verificationStatus: 'divergente',
        paidAmount,
        message: `Valor do comprovante (R$ ${paidAmount.toFixed(2).replace('.', ',')}) é inferior ao total esperado (R$ ${targetAmount.toFixed(2).replace('.', ',')}).`,
      };
    }

    const hasExpectedStoreData = Boolean(
      (params.expectedPixKey || '').trim() || (params.expectedPixHolder || '').trim()
    );
    if (hasExpectedStoreData) {
      const recipientCheck = doesRecipientMatchStore(
        {
          receiverName: parsed.receiverName || '',
          receiverKeyOrCpf: parsed.receiverKeyOrCpf || '',
          receiverBank: parsed.receiverBank || '',
        },
        params.expectedPixKey || '',
        params.expectedPixHolder || '',
        params.expectedPixBank || ''
      );

      if (!recipientCheck.matches) {
        return {
          httpStatus: 200,
          verified: false,
          verificationStatus: 'divergente',
          paidAmount,
          receiverName: parsed.receiverName || '',
          message: recipientCheck.reason,
        };
      }
    }

    const cleanE2E = (parsed.endToEndId || '').trim().replace(/\s+/g, '');
    const finalE2E =
      cleanE2E.length >= 6
        ? cleanE2E.slice(0, 120)
        : `RCPT-${fileHash.slice(0, 14).toUpperCase()}`;

    const existingE2EUse = usedReceiptE2E.get(finalE2E);
    if (existingE2EUse && existingE2EUse.sessionKey !== activeSession) {
      return {
        httpStatus: 409,
        verified: false,
        verificationStatus: 'divergente',
        message: `O identificador PIX (${finalE2E}) já foi utilizado em outro pedido.`,
      };
    }

    const verifiedAtMs = Date.now();
    usedReceiptE2E.set(finalE2E, {
      sessionKey: activeSession,
      verifiedAtMs,
      amount: paidAmount,
    });
    usedReceiptHashes.set(fileHash, {
      sessionKey: activeSession,
      verifiedAtMs,
      e2eid: finalE2E,
    });

    const feeNote = params.hasPendingDeliveryFee
      ? ' Comprovante validado para os itens (taxa de entrega será conferida pela equipe).'
      : '';

    return {
      httpStatus: 200,
      verified: true,
      verificationStatus: 'confirmado_comprovante',
      e2eid: finalE2E,
      paidAmount,
      receiverName: parsed.receiverName || params.expectedPixHolder || '',
      receiverBank: parsed.receiverBank || params.expectedPixBank || '',
      payerName: (parsed.payerName || '').slice(0, 120),
      transactionDateTime: parsed.transactionDateTime || '',
      verifiedAtMs,
      message: `Comprovante PIX validado automaticamente (${finalE2E}).${feeNote}`,
    };
  } catch (err) {
    console.error('Erro na verificação de comprovante PIX:', err);
    return {
      httpStatus: 500,
      verified: false,
      verificationStatus: 'aguardando_confirmacao',
      message: 'Não foi possível validar o comprovante agora. Tente novamente em instantes.',
    };
  }
}

function isAllowedMetaMediaHost(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return (
      h.endsWith('.fbcdn.net') ||
      h.endsWith('.facebook.com') ||
      h.endsWith('.whatsapp.net') ||
      h.endsWith('.fbsbx.com')
    );
  } catch {
    return false;
  }
}

async function downloadMetaWhatsappMediaAsBase64(
  mediaId: string
): Promise<{ dataBase64: string; mimeType: string } | null> {
  const token = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  if (!token || !/^[a-zA-Z0-9_-]{4,128}$/.test(mediaId)) {
    return null;
  }
  try {
    const metaResp = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10_000),
      }
    );
    if (!metaResp.ok) return null;
    const metaJson = (await metaResp.json()) as { url?: string; mime_type?: string };
    if (!metaJson.url || !isAllowedMetaMediaHost(metaJson.url)) {
      return null;
    }
    const binResp = await fetch(metaJson.url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!binResp.ok) return null;
    const arrBuf = await binResp.arrayBuffer();
    if (arrBuf.byteLength === 0 || arrBuf.byteLength > 8 * 1024 * 1024) {
      return null;
    }
    const mimeType = String(
      metaJson.mime_type || binResp.headers.get('content-type') || 'image/jpeg'
    )
      .split(';')[0]
      .trim()
      .toLowerCase();
    return {
      dataBase64: Buffer.from(arrBuf).toString('base64'),
      mimeType,
    };
  } catch (err) {
    console.warn('Falha ao baixar mídia PIX do WhatsApp Cloud API:', err);
    return null;
  }
}

function resolvePendingPixOrder(
  orderNumberRaw?: string,
  fromPhoneRaw?: string
): PendingPixOrderRecord | undefined {
  prunePixWebhookCaches();
  const code = normalizeOrderCode(orderNumberRaw);
  if (code && pendingPixOrdersRegistry.has(code)) {
    return pendingPixOrdersRegistry.get(code);
  }
  const phoneDigits = extractDigits(fromPhoneRaw || '');
  if (phoneDigits.length >= 8) {
    const tail8 = phoneDigits.slice(-8);
    let latestMatch: PendingPixOrderRecord | undefined;
    for (const item of pendingPixOrdersRegistry.values()) {
      if (
        item.customerPhoneDigits.length >= 8 &&
        item.customerPhoneDigits.endsWith(tail8)
      ) {
        if (!latestMatch || item.createdAtMs > latestMatch.createdAtMs) {
          latestMatch = item;
        }
      }
    }
    return latestMatch;
  }
  return undefined;
}

function recordWebhookPixApproval(
  orderId: string,
  orderNumber: string,
  ocr: PixOcrAnalysisResult
): WebhookPixApproval {
  const normalizedCode = normalizeOrderCode(orderNumber);
  const displayNumber = normalizedCode ? `#${normalizedCode}` : orderNumber;
  const approval: WebhookPixApproval = {
    orderId: String(orderId || '').slice(0, 128),
    orderNumber: displayNumber,
    normalizedCode,
    pixPaid: true,
    paymentConfirmed: true,
    pixVerificationStatus: 'confirmado_comprovante',
    pixEndToEndId: ocr.e2eid || '',
    pixVerifiedAmount: Number(ocr.paidAmount || 0),
    pixVerifiedAtMs: ocr.verifiedAtMs || Date.now(),
    pixVerificationMessage: ocr.message,
    pixPayerName: ocr.payerName || '',
  };
  if (normalizedCode) {
    webhookVerifiedPixPayments.set(normalizedCode, approval);
    pendingPixOrdersRegistry.delete(normalizedCode);
  }
  if (approval.pixVerifiedAmount > 0) {
    recordIncomingPixAnnouncement({
      amount: approval.pixVerifiedAmount,
      payerName: approval.pixPayerName,
      institution: ocr.receiverBank || '',
      accountHolder: ocr.receiverName || DEFAULT_PIX_ACCOUNT_HOLDER,
      source: 'comprovante_ocr',
      rawPreview: `Comprovante confirmado · Pedido ${displayNumber}`,
      externalId: approval.pixEndToEndId || `ocr_${normalizedCode}_${approval.pixVerifiedAtMs}`,
    });
  }
  return approval;
}

// --- Register Pending PIX Order for Webhook Matching ---
app.post('/api/pix/register-pending', (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'pix-register', 30)) {
    res.status(429).json({ registered: false, error: 'Muitos registros PIX em sequência. Aguarde um instante.' });
    return;
  }
  prunePixWebhookCaches();
  const body = (req.body || {}) as {
    orderId?: string;
    orderNumber?: string;
    expectedAmount?: number;
    customerPhone?: string;
    pixKey?: string;
    pixHolder?: string;
    pixBank?: string;
  };
  const normalizedCode = normalizeOrderCode(body.orderNumber);
  const expectedAmount = Number(body.expectedAmount || 0);
  if (!normalizedCode || !Number.isFinite(expectedAmount) || expectedAmount <= 0) {
    res.status(400).json({ registered: false, error: 'Dados do pedido PIX inválidos.' });
    return;
  }

  if (pendingPixOrdersRegistry.size >= 500) {
    const oldestKey = pendingPixOrdersRegistry.keys().next().value;
    if (oldestKey) pendingPixOrdersRegistry.delete(oldestKey);
  }

  pendingPixOrdersRegistry.set(normalizedCode, {
    orderId: String(body.orderId || '').slice(0, 128),
    orderNumber: `#${normalizedCode}`,
    normalizedCode,
    expectedAmount,
    customerPhoneDigits: extractDigits(body.customerPhone || ''),
    pixKey: String(body.pixKey || '').slice(0, 120),
    pixHolder: String(body.pixHolder || '').slice(0, 120),
    pixBank: String(body.pixBank || '').slice(0, 80),
    createdAtMs: Date.now(),
  });
  res.json({ registered: true, orderNumber: `#${normalizedCode}` });
});

// --- Webhook Automatic PIX Receipt OCR Check (Gemini) ---
app.post('/api/pix/webhook/receipt', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'pix-webhook-receipt', 30)) {
    res.status(429).json({
      matched: false,
      pixPaid: false,
      paymentConfirmed: false,
      error: 'Muitas requisições de conferência PIX em sequência. Aguarde um instante.',
    });
    return;
  }

  const webhookSecretConfigured = Boolean((process.env.PIX_WEBHOOK_SECRET || '').trim());
  const validSecret = verifyStrictPixWebhookSecret(req);
  let authenticatedPortalUser = false;
  if (!validSecret) {
    const hasExplicitAuth =
      Boolean(req.headers.authorization) ||
      Boolean(req.headers['x-firebase-id-token']) ||
      Boolean(req.headers['x-developer-firebase-token']);
    if (hasExplicitAuth || String(req.headers['x-requested-with'] || '') === 'FarofaAuth') {
      const staffOrDev = await requirePortalStaffOrDevAuth(req);
      authenticatedPortalUser = Boolean(staffOrDev);
    }
  }

  if (!validSecret && !authenticatedPortalUser) {
    res.status(401).json({
      matched: false,
      pixPaid: false,
      paymentConfirmed: false,
      error: webhookSecretConfigured
        ? 'Webhook secret inválido.'
        : 'Configure PIX_WEBHOOK_SECRET nas variáveis de ambiente ou autentique-se no painel para validar webhooks PIX.',
    });
    return;
  }

  prunePixWebhookCaches();
  const body = (req.body || {}) as {
    orderId?: string;
    orderNumber?: string;
    expectedAmount?: number;
    orderTotal?: number;
    dataBase64?: string;
    receiptBase64?: string;
    imageBase64?: string;
    mimeType?: string;
    mediaId?: string;
    pixKey?: string;
    pixHolder?: string;
    pixBank?: string;
    fromPhone?: string;
  };

  const pending = resolvePendingPixOrder(body.orderNumber, body.fromPhone);
  const resolvedOrderNumber =
    normalizeOrderCode(body.orderNumber)
      ? `#${normalizeOrderCode(body.orderNumber)}`
      : pending?.orderNumber || '';
  const resolvedOrderId = String(body.orderId || pending?.orderId || '').slice(0, 128);
  const targetAmount = Number(
    body.expectedAmount ?? body.orderTotal ?? pending?.expectedAmount ?? 0
  );

  if (!resolvedOrderNumber || !Number.isFinite(targetAmount) || targetAmount <= 0) {
    res.status(400).json({
      matched: false,
      pixPaid: false,
      paymentConfirmed: false,
      error: 'Informe orderNumber e expectedAmount (ou registre o pedido PIX pendente) para conferência automática.',
    });
    return;
  }

  let dataBase64 = String(body.dataBase64 || body.receiptBase64 || body.imageBase64 || '');
  let mimeType = String(body.mimeType || 'image/jpeg');

  if (!dataBase64 && body.mediaId) {
    const media = await downloadMetaWhatsappMediaAsBase64(String(body.mediaId));
    if (!media) {
      res.status(422).json({
        matched: false,
        pixPaid: false,
        paymentConfirmed: false,
        error: 'Não foi possível baixar o arquivo de comprovante via WhatsApp Cloud API.',
      });
      return;
    }
    dataBase64 = media.dataBase64;
    mimeType = media.mimeType;
  }

  const ocrResult = await analyzePixReceiptWithGemini({
    dataBase64,
    mimeType,
    expectedAmount: targetAmount,
    expectedPixKey: body.pixKey || pending?.pixKey || '',
    expectedPixHolder: body.pixHolder || pending?.pixHolder || '',
    expectedPixBank: body.pixBank || pending?.pixBank || '',
    sessionKey: normalizeOrderCode(resolvedOrderNumber) || resolvedOrderId || 'webhook',
    requireExactTotal: true,
  });

  if (!ocrResult.verified) {
    res.status(ocrResult.httpStatus).json({
      matched: false,
      pixPaid: false,
      paymentConfirmed: false,
      verificationStatus: ocrResult.verificationStatus,
      transactionId: ocrResult.e2eid || null,
      paidAmount: ocrResult.paidAmount ?? null,
      expectedAmount: targetAmount,
      orderNumber: resolvedOrderNumber,
      message: ocrResult.message,
    });
    return;
  }

  const approval = recordWebhookPixApproval(
    resolvedOrderId,
    resolvedOrderNumber,
    ocrResult
  );

  res.status(200).json({
    matched: true,
    pixPaid: true,
    paymentConfirmed: true,
    verificationStatus: approval.pixVerificationStatus,
    transactionId: approval.pixEndToEndId,
    paidAmount: approval.pixVerifiedAmount,
    expectedAmount: targetAmount,
    orderId: approval.orderId,
    orderNumber: approval.orderNumber,
    verifiedAtMs: approval.pixVerifiedAtMs,
    payerName: approval.pixPayerName,
    message: approval.pixVerificationMessage,
  });
});

app.get('/api/pix/webhook/updates', async (req: Request, res: Response) => {
  prunePixWebhookCaches();
  const authorized = await requirePortalStaffOrDevAuth(req);
  const filterCode = normalizeOrderCode(String(req.query.orderNumber || ''));
  if (!authorized) {
    if (!filterCode) {
      res.status(401).json({
        updates: [],
        error: 'Acesso restrito à equipe autenticada da loja.',
      });
      return;
    }
    const single = webhookVerifiedPixPayments.get(filterCode);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      updates: single
        ? [
            {
              orderId: single.orderId,
              orderNumber: single.orderNumber,
              normalizedCode: single.normalizedCode,
              pixPaid: single.pixPaid,
              paymentConfirmed: single.paymentConfirmed,
              pixVerificationStatus: single.pixVerificationStatus,
              pixEndToEndId: '',
              pixVerifiedAmount: single.pixVerifiedAmount,
              pixVerifiedAtMs: single.pixVerifiedAtMs,
              pixVerificationMessage: single.pixVerificationMessage,
              pixPayerName: '',
            },
          ]
        : [],
    });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  if (filterCode) {
    const single = webhookVerifiedPixPayments.get(filterCode);
    res.json({ updates: single ? [single] : [] });
    return;
  }
  res.json({ updates: Array.from(webhookVerifiedPixPayments.values()) });
});

// --- Incoming Pix Arrival Narrator (Android MacroDroid/Tasker Bridge + Live SSE) ---
function verifyStrictPixWebhookSecret(req: Request): boolean {
  const secret = (process.env.PIX_WEBHOOK_SECRET || '').trim();
  if (!secret) return false;
  const headerVal = String(req.headers['x-webhook-secret'] || '').trim();
  const authHeader = String(req.headers.authorization || '').trim();
  const bearerVal = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const candidate = headerVal || bearerVal;
  if (!candidate) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(secret, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post('/api/pix/incoming-notification', async (req: Request, res: Response) => {
  const webhookSecretConfigured = Boolean((process.env.PIX_WEBHOOK_SECRET || '').trim());
  const validSecret = verifyStrictPixWebhookSecret(req);
  let authenticatedPortalUser = false;

  if (!validSecret) {
    const requestedWith = String(req.headers['x-requested-with'] || '');
    if (requestedWith === 'FarofaAuth') {
      const staffOrDev = await requirePortalStaffOrDevAuth(req);
      authenticatedPortalUser = Boolean(staffOrDev);
    }
  }

  if (!validSecret && !authenticatedPortalUser) {
    res.status(401).json({
      ok: false,
      error: webhookSecretConfigured
        ? 'Chave x-webhook-secret ausente ou inválida.'
        : 'Configure PIX_WEBHOOK_SECRET nas variáveis de ambiente para receber notificações externas do celular com segurança.',
    });
    return;
  }

  const body = (req.body || {}) as {
    title?: string;
    text?: string;
    appName?: string;
    packageName?: string;
    amount?: number | string;
    payerName?: string;
    institution?: string;
    accountHolder?: string;
    externalId?: string;
    isTest?: boolean;
  };

  const parsed = parseBankPixNotification({
    title: typeof body.title === 'string' ? body.title : '',
    text: typeof body.text === 'string' ? body.text : '',
    appName: typeof body.appName === 'string' ? body.appName : '',
    packageName: typeof body.packageName === 'string' ? body.packageName : '',
    amount: body.amount,
    payerName: typeof body.payerName === 'string' ? body.payerName : '',
    institution: typeof body.institution === 'string' ? body.institution : '',
    accountHolder: typeof body.accountHolder === 'string' ? body.accountHolder : '',
  });

  if (parsed.amount === null || !Number.isFinite(parsed.amount) || parsed.amount <= 0) {
    res.status(400).json({
      ok: false,
      error:
        'Não foi possível identificar um valor de Pix válido na notificação recebida. Envie o texto completo da notificação (com R$) ou informe o campo amount.',
      parsed,
    });
    return;
  }

  const source: PixAnnouncementSource =
    body.isTest && authenticatedPortalUser ? 'teste_painel' : 'notificacao_android';

  const { announcement, deduplicated } = recordIncomingPixAnnouncement({
    amount: parsed.amount,
    payerName: parsed.payerName,
    institution: parsed.institution,
    accountHolder: parsed.accountHolder,
    source,
    rawPreview: parsed.rawPreview,
    externalId: typeof body.externalId === 'string' ? body.externalId : '',
  });

  res.status(200).json({
    ok: true,
    deduplicated,
    announcement,
  });
});

app.get('/api/pix/incoming-events', async (req: Request, res: Response) => {
  const authorized = await requirePortalStaffOrDevAuth(req);
  if (!authorized) {
    res.status(401).json({ error: 'Acesso restrito à equipe autenticada da loja.' });
    return;
  }
  pruneIncomingPixAnnouncements();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    events: incomingPixAnnouncements,
    webhookSecretConfigured: Boolean((process.env.PIX_WEBHOOK_SECRET || '').trim()),
    defaultAccountHolder: DEFAULT_PIX_ACCOUNT_HOLDER,
  });
});

app.get('/api/pix/incoming-stream', async (req: Request, res: Response) => {
  const authorized = await requirePortalStaffOrDevAuth(req);
  if (!authorized) {
    res.status(401).json({ error: 'Acesso restrito à equipe autenticada da loja.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
  incomingPixSseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(heartbeat);
      incomingPixSseClients.delete(res);
    }
  }, 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    incomingPixSseClients.delete(res);
  });
});

// --- Automatic PIX Receipt Validation & Status Verification ---
app.post('/api/pix/verify-receipt', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'pix-ocr', 15)) {
    res.status(429).json({
      verified: false,
      verificationStatus: 'aguardando_confirmacao',
      message: 'Muitas tentativas seguidas de leitura. Aguarde alguns segundos e tente novamente.',
    });
    return;
  }
  prunePixWebhookCaches();
  const {
    dataBase64,
    mimeType,
    expectedAmount,
    hasPendingDeliveryFee,
    expectedPixKey,
    expectedPixHolder,
    expectedPixBank,
    sessionKey,
  } = (req.body || {}) as {
    dataBase64?: string;
    mimeType?: string;
    expectedAmount?: number;
    hasPendingDeliveryFee?: boolean;
    expectedPixKey?: string;
    expectedPixHolder?: string;
    expectedPixBank?: string;
    sessionKey?: string;
  };

  const result = await analyzePixReceiptWithGemini({
    dataBase64: dataBase64 || '',
    mimeType: mimeType || '',
    expectedAmount: Number(expectedAmount || 0),
    hasPendingDeliveryFee: Boolean(hasPendingDeliveryFee),
    expectedPixKey,
    expectedPixHolder,
    expectedPixBank,
    sessionKey: String(sessionKey || 'default'),
    requireExactTotal: false,
  });

  res.status(result.httpStatus).json({
    verified: result.verified,
    verificationStatus: result.verificationStatus,
    ...(result.e2eid ? { e2eid: result.e2eid } : {}),
    ...(typeof result.paidAmount === 'number' ? { paidAmount: result.paidAmount } : {}),
    ...(result.receiverName ? { receiverName: result.receiverName } : {}),
    ...(result.receiverBank ? { receiverBank: result.receiverBank } : {}),
    ...(result.payerName ? { payerName: result.payerName } : {}),
    ...(result.transactionDateTime ? { transactionDateTime: result.transactionDateTime } : {}),
    ...(result.verifiedAtMs ? { verifiedAtMs: result.verifiedAtMs } : {}),
    message: result.message,
  });
});

// --- Unified PIX Status Check Endpoint ---
app.post('/api/pix/check-status', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'pix-check-status', 45)) {
    res.status(429).json({
      paid: false,
      verificationStatus: 'aguardando_confirmacao',
      message: 'Muitas consultas de status em sequência. Aguarde alguns segundos.',
    });
    return;
  }
  const { gatewayPaymentId, e2eid, expectedAmount } = (req.body || {}) as {
    gatewayPaymentId?: string;
    e2eid?: string;
    expectedAmount?: number;
  };

  if (gatewayPaymentId) {
    const cached = gatewayStatusCache.get(gatewayPaymentId);
    if (cached && cached.status === 'approved') {
      res.json({
        paid: true,
        verificationStatus: 'confirmado_gateway',
        provider: 'mercadopago',
        paymentId: cached.paymentId,
        e2eid: cached.e2eid,
        paidAmount: cached.paidAmount,
        verifiedAtMs: cached.verifiedAtMs,
        message: 'Pagamento PIX aprovado e verificado no gateway.',
      });
      return;
    }

    const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
    if (mpToken) {
      try {
        const response = await fetch(
          `https://api.mercadopago.com/v1/payments/${encodeURIComponent(gatewayPaymentId)}`,
          { headers: { Authorization: `Bearer ${mpToken}` } }
        );
        if (response.ok) {
          const data = (await response.json()) as Record<string, unknown>;
          const status = String(data.status || 'pending');
          const mapped = formatMercadoPagoStatus(status);
          const poi = (data.point_of_interaction || {}) as Record<string, unknown>;
          const txData = (poi.transaction_data || {}) as Record<string, unknown>;
          const resolvedE2E = String(txData.e2e_id || `MP-${gatewayPaymentId}`);
          const paidAmount = Number(data.transaction_amount || 0);
          const verifiedAtMs = Date.now();
          if (mapped.paid) {
            gatewayStatusCache.set(gatewayPaymentId, {
              paymentId: gatewayPaymentId,
              status: 'approved',
              e2eid: resolvedE2E,
              paidAmount,
              payerName: '',
              verifiedAtMs,
            });
          }
          res.json({
            paid: mapped.paid,
            verificationStatus: mapped.verificationStatus,
            provider: 'mercadopago',
            paymentId: gatewayPaymentId,
            e2eid: resolvedE2E,
            paidAmount,
            verifiedAtMs: mapped.paid ? verifiedAtMs : null,
            message: mapped.message,
          });
          return;
        }
      } catch {
        // Fallback below
      }
    }
  }

  if (e2eid) {
    const entry = usedReceiptE2E.get(e2eid.trim());
    if (entry) {
      const target = Number(expectedAmount || 0);
      if (target > 0 && entry.amount + 0.05 < target) {
        res.json({
          paid: false,
          verificationStatus: 'divergente',
          e2eid,
          paidAmount: entry.amount,
          message: `Valor validado anteriormente (R$ ${entry.amount.toFixed(2)}) está abaixo do total atual (R$ ${target.toFixed(2)}).`,
        });
        return;
      }
      res.json({
        paid: true,
        verificationStatus: 'confirmado_comprovante',
        e2eid,
        paidAmount: entry.amount,
        verifiedAtMs: entry.verifiedAtMs,
        message: 'Comprovante PIX já verificado e válido para este pedido.',
      });
      return;
    }
  }

  res.json({
    paid: false,
    verificationStatus: 'aguardando_confirmacao',
    message:
      'Nenhuma confirmação automática registrada ainda. Gere o PIX pelo gateway ou envie o comprovante para validar na hora.',
  });
});

// --- High-Speed Voice Assistant TTS, Static Pre-generated Audios & Q&A ---
const MAX_TTS_CACHE = 220;
const TTS_VOICE_PROFILE_VERSION = ASSISTANT_VOICE_PROFILE_VERSION;
const TTS_VOICE_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const;
const MINEIRA_VOICE_STYLE =
  'Mulher jovem de Minas Gerais (24 anos), voz feminina doce, leve, alegre e muito simpática, falando português brasileiro com sotaque mineiro autêntico, suave e cantado. Pronúncia mineira natural com vogais abertas e levemente alongadas nas sílabas tônicas, cadência acolhedora, pausas gentis entre as frases, dicção muito clara para idosos e totalmente sem gírias.';

const STATIC_AUDIO_DIR = path.resolve(process.cwd(), 'public', 'audio', 'assistant');
const STATIC_MANIFEST_PATH = path.join(STATIC_AUDIO_DIR, 'manifest.json');

interface StaticAudioManifest {
  voiceProfileVersion: string;
  generatedAt: string;
  files: Record<string, string>;
}

const ttsAudioCache = new Map<string, string>();
const ttsInFlight = new Map<string, Promise<string | null>>();
const ttsModelCooldownUntilMs = new Map<string, number>();
let lastCooldownLoggedUntilMs = 0;
let isPrewarmingStaticAudios = false;

function sanitizeStaticKey(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return cleaned || null;
}

function readStaticAudioManifest(): StaticAudioManifest {
  try {
    if (!fs.existsSync(STATIC_MANIFEST_PATH)) {
      return {
        voiceProfileVersion: TTS_VOICE_PROFILE_VERSION,
        generatedAt: new Date().toISOString(),
        files: {},
      };
    }
    const parsed = JSON.parse(fs.readFileSync(STATIC_MANIFEST_PATH, 'utf8')) as Partial<StaticAudioManifest>;
    if (parsed.voiceProfileVersion !== TTS_VOICE_PROFILE_VERSION) {
      return {
        voiceProfileVersion: TTS_VOICE_PROFILE_VERSION,
        generatedAt: new Date().toISOString(),
        files: {},
      };
    }
    return {
      voiceProfileVersion: TTS_VOICE_PROFILE_VERSION,
      generatedAt: parsed.generatedAt || new Date().toISOString(),
      files: parsed.files && typeof parsed.files === 'object' ? parsed.files : {},
    };
  } catch {
    return {
      voiceProfileVersion: TTS_VOICE_PROFILE_VERSION,
      generatedAt: new Date().toISOString(),
      files: {},
    };
  }
}

function readStaticAudioBase64(staticKey: string): string | null {
  try {
    const manifest = readStaticAudioManifest();
    if (!manifest.files[staticKey]) return null;
    const filePath = path.join(STATIC_AUDIO_DIR, `${staticKey}.wav`);
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath).toString('base64');
  } catch {
    return null;
  }
}

function writeStaticAudioFile(staticKey: string, base64Wav: string): void {
  try {
    fs.mkdirSync(STATIC_AUDIO_DIR, { recursive: true });
    const filePath = path.join(STATIC_AUDIO_DIR, `${staticKey}.wav`);
    fs.writeFileSync(filePath, Buffer.from(base64Wav, 'base64'));
    const manifest = readStaticAudioManifest();
    manifest.voiceProfileVersion = TTS_VOICE_PROFILE_VERSION;
    manifest.generatedAt = new Date().toISOString();
    manifest.files[staticKey] = `/audio/assistant/${staticKey}.wav`;
    fs.writeFileSync(STATIC_MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  } catch (err) {
    console.warn('Não foi possível salvar áudio estático:', err);
  }
}

function buildTtsCacheKey(cleanText: string): string {
  return `${TTS_VOICE_PROFILE_VERSION}:${cleanText.toLowerCase()}`;
}

function getCachedTts(key: string): string | null {
  const hit = ttsAudioCache.get(key);
  if (!hit) return null;
  ttsAudioCache.delete(key);
  ttsAudioCache.set(key, hit);
  return hit;
}

function setCachedTts(key: string, base64Wav: string): void {
  if (ttsAudioCache.size >= MAX_TTS_CACHE) {
    const oldest = ttsAudioCache.keys().next().value;
    if (oldest) ttsAudioCache.delete(oldest);
  }
  ttsAudioCache.set(key, base64Wav);
}

function parseQuotaCooldownMs(errMsg: string): number {
  const retryMatch = errMsg.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (retryMatch) {
    const secs = Number(retryMatch[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.max(15_000, Math.ceil(secs * 1000));
    }
  }
  if (/per\s*day|PerDay/i.test(errMsg)) {
    return 60 * 60 * 1000;
  }
  return 65_000;
}

function getEarliestActiveTtsCooldownMs(): number {
  const now = Date.now();
  const activeRemaining = TTS_VOICE_MODELS.map((m) =>
    Math.max(0, (ttsModelCooldownUntilMs.get(m) || 0) - now)
  );
  // Only report exhausted if ALL TTS models are currently cooling down
  if (activeRemaining.some((ms) => ms === 0)) return 0;
  return Math.min(...activeRemaining);
}

async function synthesizeMineiraSpeech(
  text: string,
  explicitStaticKey?: string | null
): Promise<string | null> {
  const cleanText = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 260);
  if (!cleanText) return null;

  const resolvedStaticKey =
    sanitizeStaticKey(explicitStaticKey) || getStaticKeyForSpeech(cleanText);

  const cacheKey = buildTtsCacheKey(cleanText);
  const cached = getCachedTts(cacheKey);
  if (cached) return cached;

  if (resolvedStaticKey) {
    const staticBase64 = readStaticAudioBase64(resolvedStaticKey);
    if (staticBase64) {
      setCachedTts(cacheKey, staticBase64);
      return staticBase64;
    }
  }

  const pending = ttsInFlight.get(cacheKey);
  if (pending) return pending;

  const ai = getGeminiClient('v1beta');
  if (!ai) return null;

  const job = (async () => {
    try {
      for (const model of TTS_VOICE_MODELS) {
        const cooldownUntil = ttsModelCooldownUntilMs.get(model) || 0;
        if (Date.now() < cooldownUntil) {
          continue;
        }
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: {
                      style: MINEIRA_VOICE_STYLE,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                languageCode: 'pt-BR',
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          });

          const base64Audio =
            response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
          if (base64Audio) {
            setCachedTts(cacheKey, base64Audio);
            if (resolvedStaticKey) {
              writeStaticAudioFile(resolvedStaticKey, base64Audio);
            }
            return base64Audio;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
            const cooldownMs = parseQuotaCooldownMs(msg);
            const until = Date.now() + cooldownMs;
            ttsModelCooldownUntilMs.set(model, until);
            if (until > lastCooldownLoggedUntilMs) {
              lastCooldownLoggedUntilMs = until;
              console.info(
                `TTS neural (${model}) em pausa por ${Math.round(cooldownMs / 1000)}s (cota atingida).`
              );
            }
          } else {
            console.info(`TTS neural (${model}) indisponível:`, msg.slice(0, 180));
          }
        }
      }
      return null;
    } finally {
      ttsInFlight.delete(cacheKey);
    }
  })();

  ttsInFlight.set(cacheKey, job);
  return job;
}

async function prewarmStaticAssistantAudios(): Promise<{
  total: number;
  existing: number;
  generated: number;
  remaining: number;
}> {
  if (isPrewarmingStaticAudios) {
    const manifest = readStaticAudioManifest();
    const existing = STATIC_ASSISTANT_GUIDANCE_CATALOG.filter((e) =>
      Boolean(manifest.files[e.key] && fs.existsSync(path.join(STATIC_AUDIO_DIR, `${e.key}.wav`)))
    ).length;
    return {
      total: STATIC_ASSISTANT_GUIDANCE_CATALOG.length,
      existing,
      generated: 0,
      remaining: STATIC_ASSISTANT_GUIDANCE_CATALOG.length - existing,
    };
  }

  isPrewarmingStaticAudios = true;
  let generated = 0;
  try {
    const manifest = readStaticAudioManifest();
    let existing = 0;
    for (const entry of STATIC_ASSISTANT_GUIDANCE_CATALOG) {
      const filePath = path.join(STATIC_AUDIO_DIR, `${entry.key}.wav`);
      if (manifest.files[entry.key] && fs.existsSync(filePath)) {
        existing++;
        continue;
      }
      const audio = await synthesizeMineiraSpeech(entry.speech, entry.key);
      if (audio) {
        generated++;
        await new Promise((r) => setTimeout(r, 850));
      } else if (getEarliestActiveTtsCooldownMs() > 0 || !getGeminiClient('v1beta')) {
        break;
      }
    }
    const updatedManifest = readStaticAudioManifest();
    const readyCount = STATIC_ASSISTANT_GUIDANCE_CATALOG.filter((e) =>
      Boolean(
        updatedManifest.files[e.key] &&
          fs.existsSync(path.join(STATIC_AUDIO_DIR, `${e.key}.wav`))
      )
    ).length;
    return {
      total: STATIC_ASSISTANT_GUIDANCE_CATALOG.length,
      existing,
      generated,
      remaining: STATIC_ASSISTANT_GUIDANCE_CATALOG.length - readyCount,
    };
  } finally {
    isPrewarmingStaticAudios = false;
  }
}

app.post('/api/assistant/prewarm-static', async (req: Request, res: Response) => {
  const hasExplicitAuthHeader = Boolean(
    req.headers.authorization || req.headers['x-developer-firebase-token']
  );
  if (!hasExplicitAuthHeader && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ error: 'Solicitação inválida.' });
    return;
  }
  const session = await requireDeveloperAuth(req);
  if (!session) {
    res.status(401).json({ error: 'Sessão de desenvolvedor J9 tek não autorizada.' });
    return;
  }
  const result = await prewarmStaticAssistantAudios();
  res.json({
    voiceProfileVersion: TTS_VOICE_PROFILE_VERSION,
    ...result,
  });
});

app.post('/api/assistant/tts', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'assistant-tts', 45)) {
    res.status(429).json({
      audioBase64: null,
      fallback: true,
      error: 'Muitas solicitações de voz em sequência. Aguarde um instante.',
    });
    return;
  }
  const { text, staticKey } = (req.body || {}) as { text?: string; staticKey?: string };
  const cleanText = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 260);
  if (!cleanText) {
    res.status(400).json({ error: 'Texto vazio para narração.' });
    return;
  }

  const cacheHit = getCachedTts(buildTtsCacheKey(cleanText));
  if (cacheHit) {
    res.json({ audioBase64: cacheHit, mimeType: 'audio/wav', cached: true });
    return;
  }

  const audioBase64 = await synthesizeMineiraSpeech(cleanText, staticKey);
  if (!audioBase64) {
    const remainingMs = getEarliestActiveTtsCooldownMs();
    res.status(200).json({
      audioBase64: null,
      fallback: true,
      quotaExhausted: remainingMs > 0,
      retryAfterMs: remainingMs,
    });
    return;
  }

  res.json({ audioBase64, mimeType: 'audio/wav', cached: false });
});

app.post('/api/assistant/ask', async (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'assistant-ask', 30)) {
    res.status(429).json({
      answer: 'Muitas perguntas em sequência. Aguarde alguns segundos e tente novamente.',
      audioBase64: null,
    });
    return;
  }
  const { question, screen, menuSummary, pratoDoDiaSummary, includeAudio } = (req.body || {}) as {
    question?: string;
    screen?: string;
    menuSummary?: string;
    pratoDoDiaSummary?: string;
    includeAudio?: boolean;
  };

  const cleanQ = String(question || '').trim().slice(0, 350);
  if (!cleanQ) {
    res.status(400).json({ error: 'Pergunta não informada.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.json({
      answer:
        'Olá, tudo bem? Estou aqui para ajudar você. É só tocar nos botões em destaque para montar o seu pedido com tranquilidade.',
      audioBase64: null,
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text:
                `Tela atual do cliente: ${screen || 'cardapio'}\n` +
                (pratoDoDiaSummary ? `Prato do dia hoje: ${pratoDoDiaSummary}\n` : '') +
                (menuSummary ? `Resumo do cardápio: ${menuSummary}\n` : '') +
                `Dúvida do cliente: ${cleanQ}`,
            },
          ],
        },
      ],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'Você é a Assistente virtual da Farofa Suburbana, uma moça jovem, educada, doce e simpática atendendo no cardápio digital. ' +
          'IMPORTANTE: Nunca diga que se chama Clarinha e apresente-se sempre apenas como Assistente. ' +
          'COMO VOCÊ DEVE ESCREVER E FALAR (OBRIGATÓRIO): ' +
          '1. Escreva sempre em português brasileiro claro, correto, gentil e acessível, SEM gírias e SEM abreviações ou deformações na escrita. ' +
          '2. NUNCA use gírias ou expressões caricatas (proibido usar "cê", "ocê", "procê", "tô", "tá", "bão", "uai", "sô", "nó", "trem", "zap", "oiá", "facim", ou cortar a letra R final dos verbos). ' +
          '3. Mantenha a doçura, o carinho e o acolhimento característicos da hospitalidade mineira por meio da simpatia e da escolha gentil das palavras (como "Olá, tudo bem?", "Com certeza", "Que maravilha", "Fique à vontade", "Estou aqui para ajudar você"). ' +
          '4. REGRA DE CLAREZA E VELOCIDADE: responda sempre em frases curtas e diretas (máximo de 2 a 3 linhas), fáceis de ler para pessoas idosas, sem markdown e sem listas longas. ' +
          'Nunca invente preços, prazos ou taxas de entrega que não estejam no contexto.',
      },
    });

    const answer =
      (response.text || '').trim() ||
      'Tudo certo por aqui! É só tocar na opção que você deseja e seguir para o próximo passo com tranquilidade.';

    let audioBase64: string | null = null;
    if (includeAudio) {
      audioBase64 = await synthesizeMineiraSpeech(answer);
    }

    res.json({ answer, audioBase64, mimeType: audioBase64 ? 'audio/wav' : null });
  } catch (err) {
    console.warn('Erro no assistente ask:', err);
    res.json({
      answer:
        'Peço desculpas, tive uma pequena falha aqui agora. Pode continuar tocando nos botões da tela que vai dar tudo certo com o seu pedido!',
      audioBase64: null,
    });
  }
});

// --- J9 Soluções Developer Authentication & System Diagnostics ---
const DEFAULT_DEVELOPER_PASSCODE_SHA256 =
  '251256ede4e1af5824adfc160064345c0870e071d61bdd7c4768d9d1ad7023ae';
const DEFAULT_ADMIN_OWNER_PASSCODE_SHA256 =
  '1d3232a90f2e80d20449f83c6d3b8562689bac52f9f376c6fe6c2ed1710e040e';

function resolveServerSha256(
  secretEnv: string | undefined,
  hashEnv: string | undefined,
  fallbackHash: string
): string {
  const rawSecret = (secretEnv || '').trim();
  if (rawSecret) {
    return crypto.createHash('sha256').update(rawSecret).digest('hex');
  }
  const rawHash = (hashEnv || '').trim().toLowerCase();
  if (/^[0-9a-f]{64}$/.test(rawHash)) {
    return rawHash;
  }
  return fallbackHash;
}

const SERVER_DEVELOPER_PASSCODE_SHA256 = resolveServerSha256(
  process.env.DEVELOPER_PASSCODE,
  process.env.DEVELOPER_PASSCODE_SHA256,
  DEFAULT_DEVELOPER_PASSCODE_SHA256
);

const SERVER_ADMIN_OWNER_PASSCODE_SHA256 = resolveServerSha256(
  process.env.ADMIN_OWNER_PASSCODE,
  process.env.ADMIN_OWNER_PASSCODE_SHA256,
  DEFAULT_ADMIN_OWNER_PASSCODE_SHA256
);

const DEVELOPER_TOKEN_SECRET =
  (process.env.DEVELOPER_SESSION_SECRET || '').trim() ||
  crypto
    .createHash('sha256')
    .update(
      `j9-farofa-session:${SERVER_DEVELOPER_PASSCODE_SHA256}:${SERVER_ADMIN_OWNER_PASSCODE_SHA256}`
    )
    .digest('hex');

const DEV_SESSION_COOKIE = 'j9_dev_session';
const ADMIN_SESSION_COOKIE = 'j9_admin_session';
const REMEMBERED_SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SHORT_SESSION_MS = 4 * 60 * 60 * 1000; // 4 hours

function parseRequestCookies(req: Request): Record<string, string> {
  const rawHeader = String(req.headers.cookie || '');
  if (!rawHeader) return {};
  const result: Record<string, string> = {};
  for (const part of rawHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isSecureCookieContext(req: Request): boolean {
  const fwdProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return req.secure || fwdProto === 'https' || process.env.NODE_ENV === 'production';
}

function appendSessionCookie(
  req: Request,
  res: Response,
  name: string,
  value: string,
  maxAgeSeconds: number
): void {
  const secure = isSecureCookieContext(req);
  const attrs = secure
    ? 'Path=/; HttpOnly; Secure; SameSite=None; Partitioned'
    : 'Path=/; HttpOnly; SameSite=Lax';
  res.append(
    'Set-Cookie',
    `${name}=${encodeURIComponent(value)}; Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}; ${attrs}`
  );
}

function clearSessionCookie(req: Request, res: Response, name: string): void {
  appendSessionCookie(req, res, name, '', 0);
}

const authFailureAttempts = new Map<string, { count: number; resetAtMs: number }>();
const AUTH_RATE_WINDOW_MS = 5 * 60 * 1000;
const AUTH_RATE_MAX_ATTEMPTS = 15;

function getClientIpKey(req: Request, scope: string): string {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket.remoteAddress || 'unknown';
  return `${scope}:${ip}`;
}

function isAuthRateLimited(key: string): { limited: boolean; retryMinutes: number } {
  const now = Date.now();
  const entry = authFailureAttempts.get(key);
  if (!entry || now > entry.resetAtMs) {
    if (entry) authFailureAttempts.delete(key);
    return { limited: false, retryMinutes: 0 };
  }
  if (entry.count >= AUTH_RATE_MAX_ATTEMPTS) {
    return {
      limited: true,
      retryMinutes: Math.max(1, Math.ceil((entry.resetAtMs - now) / 60_000)),
    };
  }
  return { limited: false, retryMinutes: 0 };
}

function recordAuthFailure(key: string): void {
  const now = Date.now();
  const entry = authFailureAttempts.get(key);
  if (!entry || now > entry.resetAtMs) {
    authFailureAttempts.set(key, { count: 1, resetAtMs: now + AUTH_RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAuthFailures(key: string): void {
  authFailureAttempts.delete(key);
}

function getFirebaseWebApiKey(): string | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: string };
    return raw.apiKey || null;
  } catch {
    return null;
  }
}

async function verifyDeveloperFirebaseToken(
  idToken: string
): Promise<{ valid: boolean; email?: string }> {
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey || !idToken) return { valid: false };
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { valid: false };
    const data = (await resp.json()) as {
      users?: { email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user?.email || !user.emailVerified) return { valid: false };
    if (!isAuthorizedDeveloperEmail(user.email)) return { valid: false };
    return { valid: true, email: user.email.toLowerCase() };
  } catch {
    return { valid: false };
  }
}

function signDeveloperSessionToken(payload: {
  method: 'passcode' | 'google';
  email: string | null;
  exp: number;
}): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', DEVELOPER_TOKEN_SECRET)
    .update(body)
    .digest('base64url');
  return `dev.${body}.${sig}`;
}

function verifyDeveloperSessionToken(
  token: string
): { method: 'passcode' | 'google'; email: string | null; exp: number } | null {
  try {
    if (!token.startsWith('dev.')) return null;
    const [, body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', DEVELOPER_TOKEN_SECRET)
      .update(body)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      method?: 'passcode' | 'google';
      email?: string | null;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      method: parsed.method === 'google' ? 'google' : 'passcode',
      email: parsed.email || null,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

interface ServerStaffSessionProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'funcionario';
  jobTitle: string;
  canOrders: boolean;
  canKitchen: boolean;
  canDelivery: boolean;
  canFinance: boolean;
  active: boolean;
}

interface StoredStaffCredentialRecord {
  uid: string;
  name: string;
  jobTitle: string;
  role: 'admin' | 'funcionario';
  primaryEmail: string;
  emails: string[];
  primaryPhone: string;
  phones: string[];
  canOrders: boolean;
  canKitchen: boolean;
  canDelivery: boolean;
  canFinance: boolean;
  active: boolean;
  passwordSalt: string;
  passwordHash: string;
  updatedAtMs: number;
}

const STAFF_AUTH_VAULT_PATH = path.resolve(process.cwd(), 'server', '.staff-auth-vault.json');
const staffCredentialsByUid = new Map<string, StoredStaffCredentialRecord>();

function normalizeStaffEmailList(emails: unknown): string[] {
  if (!Array.isArray(emails)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of emails) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().toLowerCase().slice(0, 160);
    if (!clean || !clean.includes('@') || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 7) break;
  }
  return out;
}

function normalizeStaffPhoneDigitsList(phones: unknown): string[] {
  if (!Array.isArray(phones)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of phones) {
    if (typeof raw !== 'string') continue;
    const digits = normalizePhoneDigits(raw);
    if (digits.length < 8 || digits.length > 15 || seen.has(digits)) continue;
    seen.add(digits);
    out.push(digits);
    if (out.length >= 7) break;
  }
  return out;
}

function hashStaffPassword(plainPassword: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyStaffPasswordHash(
  plainPassword: string,
  salt: string,
  expectedHash: string
): boolean {
  if (!plainPassword || !salt || !expectedHash) return false;
  try {
    const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
    const a = Buffer.from(derived, 'hex');
    const b = Buffer.from(expectedHash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function loadStaffCredentialsVault(): void {
  try {
    if (!fs.existsSync(STAFF_AUTH_VAULT_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(STAFF_AUTH_VAULT_PATH, 'utf8')) as {
      records?: StoredStaffCredentialRecord[];
    };
    if (!Array.isArray(raw.records)) return;
    staffCredentialsByUid.clear();
    for (const rec of raw.records) {
      if (rec && typeof rec.uid === 'string' && rec.passwordSalt && rec.passwordHash) {
        staffCredentialsByUid.set(rec.uid, rec);
      }
    }
  } catch (err) {
    console.warn('Não foi possível carregar cofre de credenciais da equipe:', err);
  }
}

function persistStaffCredentialsVault(): void {
  try {
    fs.mkdirSync(path.dirname(STAFF_AUTH_VAULT_PATH), { recursive: true });
    const serialized = JSON.stringify(
      { version: 1, records: Array.from(staffCredentialsByUid.values()) },
      null,
      2
    );
    fs.writeFileSync(STAFF_AUTH_VAULT_PATH, serialized, { mode: 0o600 });
  } catch (err) {
    console.warn('Não foi possível salvar cofre de credenciais da equipe:', err);
  }
}

loadStaffCredentialsVault();

function toPublicSessionProfile(rec: StoredStaffCredentialRecord): ServerStaffSessionProfile {
  return {
    uid: rec.uid,
    name: rec.name,
    email: rec.primaryEmail || rec.emails[0] || `${rec.uid}@farofasuburbana.local`,
    phone: rec.primaryPhone || undefined,
    role: rec.role,
    jobTitle: rec.jobTitle,
    canOrders: rec.role === 'admin' ? true : Boolean(rec.canOrders),
    canKitchen: rec.role === 'admin' ? true : Boolean(rec.canKitchen),
    canDelivery: rec.role === 'admin' ? true : Boolean(rec.canDelivery),
    canFinance: rec.role === 'admin' ? true : Boolean(rec.canFinance),
    active: rec.active !== false,
  };
}

function findStaffCredentialByIdentifier(
  rawIdentifier: string
): StoredStaffCredentialRecord | null {
  const trimmed = rawIdentifier.trim();
  if (!trimmed || trimmed.length > 160) return null;

  if (trimmed.includes('@')) {
    const targetEmail = trimmed.toLowerCase();
    for (const rec of staffCredentialsByUid.values()) {
      if (rec.emails.includes(targetEmail)) {
        return rec;
      }
    }
    return null;
  }

  const targetDigits = normalizePhoneDigits(trimmed);
  if (targetDigits.length < 8) return null;
  for (const rec of staffCredentialsByUid.values()) {
    if (rec.phones.includes(targetDigits)) {
      return rec;
    }
  }
  return null;
}

function getFirebaseAppletMeta(): {
  apiKey: string | null;
  projectId: string | null;
  firestoreDatabaseId: string;
} {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) {
      return { apiKey: null, projectId: null, firestoreDatabaseId: '(default)' };
    }
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
      apiKey?: string;
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    return {
      apiKey: raw.apiKey || null,
      projectId: raw.projectId || null,
      firestoreDatabaseId: raw.firestoreDatabaseId || '(default)',
    };
  } catch {
    return { apiKey: null, projectId: null, firestoreDatabaseId: '(default)' };
  }
}

async function verifyAdminFirebaseToken(
  idToken: string
): Promise<{ valid: boolean; email?: string; uid?: string }> {
  const meta = getFirebaseAppletMeta();
  if (!meta.apiKey || !idToken) return { valid: false };
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(meta.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { valid: false };
    const data = (await resp.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user?.email || !user.emailVerified || !user.localId) return { valid: false };
    const emailLower = user.email.toLowerCase();
    if (isAuthorizedAdminLoginIdentifier(emailLower) || isAuthorizedDeveloperEmail(emailLower)) {
      return { valid: true, email: emailLower, uid: user.localId };
    }

    // Check Firestore staff/{uid} using the caller's own verified ID token
    if (meta.projectId) {
      const dbSegment = encodeURIComponent(meta.firestoreDatabaseId || '(default)');
      const staffUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(meta.projectId)}/databases/${dbSegment}/documents/staff/${encodeURIComponent(user.localId)}`;
      const staffResp = await fetch(staffUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (staffResp.ok) {
        const docJson = (await staffResp.json()) as {
          fields?: {
            role?: { stringValue?: string };
            active?: { booleanValue?: boolean };
          };
        };
        if (
          docJson.fields?.role?.stringValue === 'admin' &&
          docJson.fields?.active?.booleanValue !== false
        ) {
          return { valid: true, email: emailLower, uid: user.localId };
        }
      }
    }
    return { valid: false };
  } catch {
    return { valid: false };
  }
}

async function requireAdminOnlyAuth(req: Request): Promise<boolean> {
  const devSession = await requireDeveloperAuth(req);
  if (devSession) return true;

  const cookies = parseRequestCookies(req);
  const admCookie = cookies[ADMIN_SESSION_COOKIE] || '';
  if (admCookie) {
    const parsed = verifyAdminSessionToken(admCookie);
    if (parsed && (!parsed.staffProfile || parsed.staffProfile.role === 'admin')) {
      return true;
    }
  }

  const fbHeader = String(req.headers['x-firebase-id-token'] || '').trim();
  if (fbHeader) {
    const verified = await verifyAdminFirebaseToken(fbHeader);
    if (verified.valid) return true;
  }

  return false;
}

function signAdminSessionToken(payload: {
  hintEmail: string | null;
  exp: number;
  staffProfile?: ServerStaffSessionProfile | null;
}): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', DEVELOPER_TOKEN_SECRET)
    .update(`adm:${body}`)
    .digest('base64url');
  return `adm.${body}.${sig}`;
}

function verifyAdminSessionToken(
  token: string
): {
  hintEmail: string | null;
  exp: number;
  staffProfile: ServerStaffSessionProfile | null;
} | null {
  try {
    if (!token.startsWith('adm.')) return null;
    const [, body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', DEVELOPER_TOKEN_SECRET)
      .update(`adm:${body}`)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      hintEmail?: string | null;
      exp?: number;
      staffProfile?: ServerStaffSessionProfile | null;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    const sp = parsed.staffProfile;
    const validStaffProfile: ServerStaffSessionProfile | null =
      sp && typeof sp === 'object' && typeof sp.uid === 'string' && typeof sp.name === 'string'
        ? {
            uid: sp.uid,
            name: sp.name,
            email: typeof sp.email === 'string' ? sp.email : '',
            phone: typeof sp.phone === 'string' ? sp.phone : undefined,
            role: sp.role === 'admin' ? 'admin' : 'funcionario',
            jobTitle: typeof sp.jobTitle === 'string' ? sp.jobTitle : 'Funcionário',
            canOrders: Boolean(sp.canOrders),
            canKitchen: Boolean(sp.canKitchen),
            canDelivery: Boolean(sp.canDelivery),
            canFinance: Boolean(sp.canFinance),
            active: sp.active !== false,
          }
        : null;
    return {
      hintEmail: typeof parsed.hintEmail === 'string' ? parsed.hintEmail : null,
      exp: parsed.exp,
      staffProfile: validStaffProfile,
    };
  } catch {
    return null;
  }
}

function verifyDeveloperPasscode(rawPasscode: string): boolean {
  const incomingHash = crypto.createHash('sha256').update(rawPasscode).digest('hex');
  const a = Buffer.from(incomingHash, 'utf8');
  const b = Buffer.from(SERVER_DEVELOPER_PASSCODE_SHA256, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

function isAuthorizedAdminLoginIdentifier(rawUsername: string): boolean {
  const trimmed = rawUsername.trim();
  if (!trimmed || trimmed.length > 160) return false;

  const extraEmails = (process.env.OWNER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowedEmails = new Set<string>([
    'walterjr.viana10@gmail.com',
    ...AUTHORIZED_DEVELOPER_EMAILS.map((e) => e.toLowerCase()),
    ...extraEmails,
  ]);

  if (trimmed.includes('@')) {
    return allowedEmails.has(trimmed.toLowerCase());
  }

  const typedDigits = normalizePhoneDigits(trimmed);
  if (typedDigits.length < 10) return false;

  const allowedPhones = new Set<string>(
    ['21991719686', ...(process.env.OWNER_ADMIN_PHONE || '').split(',')]
      .map((p) => normalizePhoneDigits(p))
      .filter((p) => p.length >= 10)
  );
  return allowedPhones.has(typedDigits);
}

const CANONICAL_DEVELOPER_NAME = 'Julio Cesar Araujo Miceli';
const CANONICAL_DEVELOPER_TITLE = 'Arquiteto de Produtos e Serviços';
const CANONICAL_DIRECTOR_NAME = 'Walter Lopes Viana Junior';
const CANONICAL_DIRECTOR_EMAIL = 'walterjr.viana10@gmail.com';
const CANONICAL_DIRECTOR_PHONE = '21991719686';

function buildCanonicalOwnerOrDevProfile(
  emailOrHint?: string | null,
  preferredName?: string | null,
  preferredUid?: string | null
): ServerStaffSessionProfile {
  const cleanEmail = String(emailOrHint || '').trim().toLowerCase();
  if (cleanEmail && isAuthorizedDeveloperEmail(cleanEmail)) {
    return {
      uid:
        preferredUid && preferredUid !== 'owner-session'
          ? preferredUid
          : `dev-${cleanEmail}`,
      name: CANONICAL_DEVELOPER_NAME,
      email: cleanEmail,
      role: 'admin',
      jobTitle: CANONICAL_DEVELOPER_TITLE,
      canOrders: true,
      canKitchen: true,
      canDelivery: true,
      canFinance: true,
      active: true,
    };
  }
  return {
    uid: preferredUid || 'owner-session',
    name: (preferredName || CANONICAL_DIRECTOR_NAME).slice(0, 120),
    email: cleanEmail || CANONICAL_DIRECTOR_EMAIL,
    phone: CANONICAL_DIRECTOR_PHONE,
    role: 'admin',
    jobTitle: 'Diretor',
    canOrders: true,
    canKitchen: true,
    canDelivery: true,
    canFinance: true,
    active: true,
  };
}

function normalizeAdminOrDevSessionProfile(
  profile: ServerStaffSessionProfile | null,
  hintEmail?: string | null
): ServerStaffSessionProfile | null {
  if (!profile) {
    return hintEmail ? buildCanonicalOwnerOrDevProfile(hintEmail) : null;
  }
  const cleanEmail = String(profile.email || hintEmail || '').trim().toLowerCase();
  if (cleanEmail && isAuthorizedDeveloperEmail(cleanEmail)) {
    const looksLikeMismatchedDirector =
      profile.uid === 'owner-session' || /walter\s+lopes/i.test(profile.name || '');
    if (looksLikeMismatchedDirector) {
      return buildCanonicalOwnerOrDevProfile(cleanEmail, null, profile.uid);
    }
  }
  return profile;
}

app.post('/api/developer/verify', async (req: Request, res: Response) => {
  const rateKey = getClientIpKey(req, 'dev-verify');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      authorized: false,
      error: `Muitas tentativas incorretas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const { username, passcode, firebaseIdToken, rememberMe } = (req.body || {}) as {
    username?: string;
    passcode?: string;
    firebaseIdToken?: string;
    rememberMe?: boolean;
  };
  const keepLoggedIn = rememberMe !== false;
  const ttlMs = keepLoggedIn ? REMEMBERED_SESSION_MS : SHORT_SESSION_MS;

  if (typeof firebaseIdToken === 'string' && firebaseIdToken.trim()) {
    const verified = await verifyDeveloperFirebaseToken(firebaseIdToken.trim());
    if (verified.valid && verified.email) {
      clearAuthFailures(rateKey);
      const exp = Date.now() + ttlMs;
      const token = signDeveloperSessionToken({
        method: 'google',
        email: verified.email,
        exp,
      });
      appendSessionCookie(req, res, DEV_SESSION_COOKIE, token, ttlMs / 1000);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        authorized: true,
        method: 'google',
        email: verified.email,
        token,
        expiresAtMs: exp,
      });
      return;
    }
    recordAuthFailure(rateKey);
    res.status(403).json({
      authorized: false,
      error: 'Conta Google não autorizada.',
    });
    return;
  }

  if (typeof passcode === 'string' && passcode.length > 0) {
    const cleanUser = typeof username === 'string' ? username.trim().toLowerCase() : '';
    const userOk = cleanUser.length > 0 && isAuthorizedDeveloperEmail(cleanUser);
    const passOk = verifyDeveloperPasscode(passcode);

    if (userOk && passOk) {
      clearAuthFailures(rateKey);
      const exp = Date.now() + ttlMs;
      const token = signDeveloperSessionToken({
        method: 'passcode',
        email: cleanUser,
        exp,
      });
      appendSessionCookie(req, res, DEV_SESSION_COOKIE, token, ttlMs / 1000);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        authorized: true,
        method: 'passcode',
        email: cleanUser,
        token,
        expiresAtMs: exp,
      });
      return;
    }
    recordAuthFailure(rateKey);
    res.status(401).json({
      authorized: false,
      error: 'Usuário ou senha incorretos. Acesso negado.',
    });
    return;
  }

  res.status(400).json({
    authorized: false,
    error: 'Informe o usuário e a senha ou conecte uma conta autorizada.',
  });
});

app.post('/api/admin/verify-owner', (req: Request, res: Response) => {
  const rateKey = getClientIpKey(req, 'admin-verify');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      authorized: false,
      error: `Muitas tentativas incorretas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const { username, passcode, rememberMe } = (req.body || {}) as {
    username?: string;
    passcode?: string;
    rememberMe?: boolean;
  };
  if (
    typeof username !== 'string' ||
    !username.trim() ||
    typeof passcode !== 'string' ||
    !passcode
  ) {
    res.status(400).json({
      authorized: false,
      error: 'Digite o usuário e a senha de acesso.',
    });
    return;
  }

  const userOk = isAuthorizedAdminLoginIdentifier(username);
  const incomingHash = crypto.createHash('sha256').update(passcode).digest('hex');
  const a = Buffer.from(incomingHash, 'utf8');
  const b = Buffer.from(SERVER_ADMIN_OWNER_PASSCODE_SHA256, 'utf8');
  const passOk = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (userOk && passOk) {
    clearAuthFailures(rateKey);
    const keepLoggedIn = rememberMe !== false;
    const ttlMs = keepLoggedIn ? REMEMBERED_SESSION_MS : SHORT_SESSION_MS;
    const exp = Date.now() + ttlMs;
    const safeHint = username.includes('@') ? username.trim().toLowerCase() : null;
    const adminToken = signAdminSessionToken({ hintEmail: safeHint, exp });
    appendSessionCookie(req, res, ADMIN_SESSION_COOKIE, adminToken, ttlMs / 1000);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ authorized: true, expiresAtMs: exp });
    return;
  }
  recordAuthFailure(rateKey);
  res.status(401).json({
    authorized: false,
    error: 'Usuário ou senha incorretos. Tente novamente.',
  });
});

// --- Individual Staff Login (Email OR Cellphone + Password) + Admin Owner Fallback ---
app.post('/api/staff/login', (req: Request, res: Response) => {
  const rateKey = getClientIpKey(req, 'staff-login');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      authorized: false,
      error: `Muitas tentativas incorretas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const body = (req.body || {}) as {
    identifier?: string;
    username?: string;
    password?: string;
    passcode?: string;
    rememberMe?: boolean;
  };
  const identifier = String(body.identifier ?? body.username ?? '').trim();
  const password = String(body.password ?? body.passcode ?? '');
  const keepLoggedIn = body.rememberMe !== false;

  if (!identifier || !password) {
    res.status(400).json({
      authorized: false,
      error: 'Informe seu e-mail ou celular e a senha de acesso.',
    });
    return;
  }

  // 1. Try individual staff credential (matches any registered email or cellphone of the employee)
  const staffCred = findStaffCredentialByIdentifier(identifier);
  if (staffCred) {
    if (!staffCred.active) {
      recordAuthFailure(rateKey);
      res.status(403).json({
        authorized: false,
        error: 'Este acesso está pausado ou desativado pela gestão.',
      });
      return;
    }
    const passValid = verifyStaffPasswordHash(
      password,
      staffCred.passwordSalt,
      staffCred.passwordHash
    );
    if (passValid) {
      clearAuthFailures(rateKey);
      const ttlMs = keepLoggedIn ? REMEMBERED_SESSION_MS : SHORT_SESSION_MS;
      const exp = Date.now() + ttlMs;
      const staffProfile = toPublicSessionProfile(staffCred);
      const adminToken = signAdminSessionToken({
        hintEmail: staffCred.primaryEmail || null,
        exp,
        staffProfile,
      });
      appendSessionCookie(req, res, ADMIN_SESSION_COOKIE, adminToken, ttlMs / 1000);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        authorized: true,
        method: 'staff_password',
        expiresAtMs: exp,
        staffProfile,
        primaryEmail: staffCred.primaryEmail || null,
      });
      return;
    }
  }

  // 2. Fallback to Owner / Primary Admin passcode
  const ownerUserOk = isAuthorizedAdminLoginIdentifier(identifier);
  const incomingHash = crypto.createHash('sha256').update(password).digest('hex');
  const a = Buffer.from(incomingHash, 'utf8');
  const b = Buffer.from(SERVER_ADMIN_OWNER_PASSCODE_SHA256, 'utf8');
  const ownerPassOk = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (ownerUserOk && ownerPassOk) {
    clearAuthFailures(rateKey);
    const ttlMs = keepLoggedIn ? REMEMBERED_SESSION_MS : SHORT_SESSION_MS;
    const exp = Date.now() + ttlMs;
    const safeHint = identifier.includes('@')
      ? identifier.trim().toLowerCase()
      : CANONICAL_DIRECTOR_EMAIL;
    const ownerProfile = buildCanonicalOwnerOrDevProfile(safeHint);
    const adminToken = signAdminSessionToken({
      hintEmail: safeHint,
      exp,
      staffProfile: ownerProfile,
    });
    appendSessionCookie(req, res, ADMIN_SESSION_COOKIE, adminToken, ttlMs / 1000);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authorized: true,
      method: 'owner_passcode',
      expiresAtMs: exp,
      staffProfile: ownerProfile,
      primaryEmail: safeHint,
    });
    return;
  }

  recordAuthFailure(rateKey);
  res.status(401).json({
    authorized: false,
    error: 'E-mail, celular ou senha incorretos. Confira os dados e tente novamente.',
  });
});

// --- Admin-Protected Staff Individual Password Management ---
app.get('/api/staff/credentials/status', async (req: Request, res: Response) => {
  const allowed = await requireAdminOnlyAuth(req);
  if (!allowed) {
    res.status(401).json({ ok: false, error: 'Apenas administradores podem consultar acessos.' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    uidsWithPassword: Array.from(staffCredentialsByUid.keys()),
  });
});

app.post('/api/staff/credentials/set', async (req: Request, res: Response) => {
  const hasExplicitAuthHeader = Boolean(
    req.headers.authorization ||
      req.headers['x-firebase-id-token'] ||
      req.headers['x-developer-firebase-token']
  );
  if (!hasExplicitAuthHeader && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const allowed = await requireAdminOnlyAuth(req);
  if (!allowed) {
    res.status(401).json({ ok: false, error: 'Apenas administradores podem definir senhas da equipe.' });
    return;
  }

  const body = (req.body || {}) as {
    uid?: string;
    name?: string;
    jobTitle?: string;
    role?: 'admin' | 'funcionario';
    primaryEmail?: string;
    emails?: string[];
    primaryPhone?: string;
    phones?: string[];
    canOrders?: boolean;
    canKitchen?: boolean;
    canDelivery?: boolean;
    canFinance?: boolean;
    active?: boolean;
    password?: string;
  };

  const uid = String(body.uid || '').trim().slice(0, 128);
  const name = String(body.name || '').trim().slice(0, 120);
  if (!uid || !name) {
    res.status(400).json({ ok: false, error: 'Identificador e nome do colaborador são obrigatórios.' });
    return;
  }

  const allEmails = normalizeStaffEmailList([body.primaryEmail, ...(body.emails || [])]);
  const allPhones = normalizeStaffPhoneDigitsList([body.primaryPhone, ...(body.phones || [])]);

  if (allEmails.length === 0 && allPhones.length === 0) {
    res.status(400).json({
      ok: false,
      error: 'Informe ao menos um e-mail ou celular para habilitar o login com senha.',
    });
    return;
  }

  // Duplicate identifier protection across different employees
  for (const existing of staffCredentialsByUid.values()) {
    if (existing.uid === uid) continue;
    const conflictEmail = allEmails.find((e) => existing.emails.includes(e));
    if (conflictEmail) {
      res.status(409).json({
        ok: false,
        error: `O e-mail ${conflictEmail} já pertence ao acesso de ${existing.name}. Edite o cadastro existente para evitar duplicatas.`,
      });
      return;
    }
    const conflictPhone = allPhones.find((p) => existing.phones.includes(p));
    if (conflictPhone) {
      res.status(409).json({
        ok: false,
        error: `O celular informado já pertence ao acesso de ${existing.name}. Edite o cadastro existente para evitar duplicatas.`,
      });
      return;
    }
  }

  const existingRecord = staffCredentialsByUid.get(uid);
  const rawPassword = typeof body.password === 'string' ? body.password : '';
  let passwordSalt = existingRecord?.passwordSalt || '';
  let passwordHash = existingRecord?.passwordHash || '';

  if (rawPassword) {
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({
        ok: false,
        error: 'A senha individual deve ter entre 6 e 128 caracteres.',
      });
      return;
    }
    const hashed = hashStaffPassword(rawPassword);
    passwordSalt = hashed.salt;
    passwordHash = hashed.hash;
  } else if (!existingRecord) {
    res.status(400).json({
      ok: false,
      error: 'Digite uma senha inicial com pelo menos 6 caracteres.',
    });
    return;
  }

  const role: 'admin' | 'funcionario' = body.role === 'admin' ? 'admin' : 'funcionario';
  const nextRecord: StoredStaffCredentialRecord = {
    uid,
    name,
    jobTitle: String(body.jobTitle || 'Funcionário').trim().slice(0, 80) || 'Funcionário',
    role,
    primaryEmail: allEmails[0] || '',
    emails: allEmails,
    primaryPhone: String(body.primaryPhone || '').trim().slice(0, 40) || allPhones[0] || '',
    phones: allPhones,
    canOrders: role === 'admin' ? true : Boolean(body.canOrders),
    canKitchen: role === 'admin' ? true : Boolean(body.canKitchen),
    canDelivery: role === 'admin' ? true : Boolean(body.canDelivery),
    canFinance: role === 'admin' ? true : Boolean(body.canFinance),
    active: body.active !== false,
    passwordSalt,
    passwordHash,
    updatedAtMs: Date.now(),
  };

  staffCredentialsByUid.set(uid, nextRecord);
  persistStaffCredentialsVault();

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    uid,
    hasPassword: true,
    loginIdentifiersCount: allEmails.length + allPhones.length,
  });
});

app.post('/api/staff/credentials/sync-contacts', async (req: Request, res: Response) => {
  const hasExplicitAuthHeader = Boolean(
    req.headers.authorization ||
      req.headers['x-firebase-id-token'] ||
      req.headers['x-developer-firebase-token']
  );
  if (!hasExplicitAuthHeader && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const allowed = await requireAdminOnlyAuth(req);
  if (!allowed) {
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }

  const body = (req.body || {}) as {
    uid?: string;
    name?: string;
    jobTitle?: string;
    role?: 'admin' | 'funcionario';
    primaryEmail?: string;
    emails?: string[];
    primaryPhone?: string;
    phones?: string[];
    canOrders?: boolean;
    canKitchen?: boolean;
    canDelivery?: boolean;
    canFinance?: boolean;
    active?: boolean;
  };
  const uid = String(body.uid || '').trim().slice(0, 128);
  const existing = staffCredentialsByUid.get(uid);
  if (!existing) {
    res.json({ ok: true, synced: false });
    return;
  }

  const allEmails = normalizeStaffEmailList([body.primaryEmail, ...(body.emails || [])]);
  const allPhones = normalizeStaffPhoneDigitsList([body.primaryPhone, ...(body.phones || [])]);
  const role: 'admin' | 'funcionario' =
    body.role === 'admin' || body.role === 'funcionario' ? body.role : existing.role;

  staffCredentialsByUid.set(uid, {
    ...existing,
    name: String(body.name || existing.name).trim().slice(0, 120) || existing.name,
    jobTitle: String(body.jobTitle || existing.jobTitle).trim().slice(0, 80) || existing.jobTitle,
    role,
    primaryEmail: allEmails[0] || existing.primaryEmail,
    emails: allEmails.length > 0 ? allEmails : existing.emails,
    primaryPhone: String(body.primaryPhone || existing.primaryPhone).trim().slice(0, 40),
    phones: allPhones.length > 0 ? allPhones : existing.phones,
    canOrders: role === 'admin' ? true : body.canOrders ?? existing.canOrders,
    canKitchen: role === 'admin' ? true : body.canKitchen ?? existing.canKitchen,
    canDelivery: role === 'admin' ? true : body.canDelivery ?? existing.canDelivery,
    canFinance: role === 'admin' ? true : body.canFinance ?? existing.canFinance,
    active: typeof body.active === 'boolean' ? body.active : existing.active,
    updatedAtMs: Date.now(),
  });
  persistStaffCredentialsVault();

  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, synced: true });
});

app.post('/api/staff/credentials/remove', async (req: Request, res: Response) => {
  const hasExplicitAuthHeader = Boolean(
    req.headers.authorization ||
      req.headers['x-firebase-id-token'] ||
      req.headers['x-developer-firebase-token']
  );
  if (!hasExplicitAuthHeader && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const allowed = await requireAdminOnlyAuth(req);
  if (!allowed) {
    res.status(401).json({ ok: false, error: 'Apenas administradores podem remover senhas.' });
    return;
  }
  const uid = String((req.body as { uid?: string } | undefined)?.uid || '').trim().slice(0, 128);
  if (uid && staffCredentialsByUid.has(uid)) {
    staffCredentialsByUid.delete(uid);
    persistStaffCredentialsVault();
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true });
});

// --- Optional Staff Biometric Passkey ("Senha Digital" — WebAuthn Platform Authenticator) ---
interface StoredBiometricPasskeyRecord {
  credentialId: string;
  uid: string;
  spkiPublicKey: string;
  algorithm: number;
  signCount: number;
  deviceLabel: string;
  profileSnapshot: ServerStaffSessionProfile;
  createdAtMs: number;
  lastUsedAtMs?: number;
}

interface EphemeralBiometricChallenge {
  challenge: string;
  purpose: 'register' | 'login';
  uid?: string;
  issuerUid?: string;
  targetProfile?: ServerStaffSessionProfile;
  rpId: string;
  expiresAtMs: number;
}

const STAFF_PASSKEYS_VAULT_PATH = path.resolve(
  process.cwd(),
  'server',
  '.staff-passkeys-vault.json'
);
const staffPasskeysById = new Map<string, StoredBiometricPasskeyRecord>();
const biometricChallenges = new Map<string, EphemeralBiometricChallenge>();
const BIOMETRIC_CHALLENGE_TTL_MS = 2 * 60 * 1000;

function loadStaffPasskeysVault(): void {
  try {
    if (!fs.existsSync(STAFF_PASSKEYS_VAULT_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(STAFF_PASSKEYS_VAULT_PATH, 'utf8')) as {
      records?: StoredBiometricPasskeyRecord[];
    };
    if (!Array.isArray(raw.records)) return;
    staffPasskeysById.clear();
    for (const rec of raw.records) {
      if (
        rec &&
        typeof rec.credentialId === 'string' &&
        typeof rec.uid === 'string' &&
        typeof rec.spkiPublicKey === 'string' &&
        rec.profileSnapshot
      ) {
        staffPasskeysById.set(rec.credentialId, rec);
      }
    }
  } catch (err) {
    console.warn('Não foi possível carregar cofre de Senhas Digitais:', err);
  }
}

function persistStaffPasskeysVault(): void {
  try {
    fs.mkdirSync(path.dirname(STAFF_PASSKEYS_VAULT_PATH), { recursive: true });
    const serialized = JSON.stringify(
      { version: 1, records: Array.from(staffPasskeysById.values()) },
      null,
      2
    );
    fs.writeFileSync(STAFF_PASSKEYS_VAULT_PATH, serialized, { mode: 0o600 });
  } catch (err) {
    console.warn('Não foi possível salvar cofre de Senhas Digitais:', err);
  }
}

loadStaffPasskeysVault();

function pruneBiometricChallenges(): void {
  const now = Date.now();
  for (const [id, entry] of biometricChallenges.entries()) {
    if (entry.expiresAtMs <= now) {
      biometricChallenges.delete(id);
    }
  }
  if (biometricChallenges.size > 500) {
    const oldest = Array.from(biometricChallenges.keys()).slice(0, 100);
    for (const key of oldest) {
      biometricChallenges.delete(key);
    }
  }
}

function resolveRequestRpId(req: Request): string {
  // Prefer browser Origin hostname when present (matches WebAuthn clientDataJSON.origin behind reverse proxies)
  const rawOrigin = String(req.headers.origin || '').trim();
  if (rawOrigin) {
    try {
      const parsedOrigin = new URL(rawOrigin);
      const originHost = parsedOrigin.hostname.toLowerCase();
      const isAllowedScheme =
        parsedOrigin.protocol === 'https:' ||
        (parsedOrigin.protocol === 'http:' &&
          (originHost === 'localhost' || originHost === '127.0.0.1'));
      if (isAllowedScheme && /^[a-z0-9.-]+$/.test(originHost) && originHost.length <= 253) {
        return originHost;
      }
    } catch {
      // Fall through to host headers
    }
  }

  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const hostNoPort = rawHost.replace(/:\d+$/, '');
  if (/^[a-z0-9.-]+$/.test(hostNoPort) && hostNoPort.length > 0 && hostNoPort.length <= 253) {
    return hostNoPort;
  }
  return 'localhost';
}

function verifyWebAuthnOrigin(
  req: Request,
  originStr: unknown,
  expectedRpId?: string
): boolean {
  if (typeof originStr !== 'string' || !originStr) return false;
  try {
    const parsed = new URL(originStr);
    const expectedHost = (expectedRpId || resolveRequestRpId(req)).toLowerCase();
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocalHttp) return false;
    return parsed.hostname.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

async function resolveAuthenticatedStaffForBiometric(
  req: Request
): Promise<{ uid: string; profile: ServerStaffSessionProfile; isAdmin: boolean } | null> {
  // 1. Check signed HttpOnly server staff/admin session cookie
  const cookies = parseRequestCookies(req);
  const admCookie = cookies[ADMIN_SESSION_COOKIE] || '';
  if (admCookie) {
    const parsed = verifyAdminSessionToken(admCookie);
    if (parsed) {
      const normalized = normalizeAdminOrDevSessionProfile(parsed.staffProfile, parsed.hintEmail);
      if (normalized) {
        if (normalized.active === false) return null;
        return {
          uid: normalized.uid,
          profile: normalized,
          isAdmin: normalized.role === 'admin',
        };
      }
      const ownerProfile = buildCanonicalOwnerOrDevProfile(parsed.hintEmail);
      return { uid: ownerProfile.uid, profile: ownerProfile, isAdmin: true };
    }
  }

  // 1.5. Check authenticated Developer session (Bearer token, DEV_SESSION_COOKIE, or Dev Firebase token)
  const devSession = await requireDeveloperAuth(req);
  if (devSession) {
    const devEmail =
      (devSession.email && isAuthorizedDeveloperEmail(devSession.email)
        ? devSession.email.toLowerCase()
        : AUTHORIZED_DEVELOPER_EMAILS[0]) || 'j39.pro@gmail.com';
    const devProfile = buildCanonicalOwnerOrDevProfile(devEmail);
    return { uid: devProfile.uid, profile: devProfile, isAdmin: true };
  }

  // 2. Check verified Firebase ID token for Google-authenticated staff/admin
  const idToken = String(req.headers['x-firebase-id-token'] || '').trim();
  const meta = getFirebaseAppletMeta();
  if (!idToken || !meta.apiKey) return null;

  try {
    const lookupResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(meta.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupResp.ok) return null;
    const lookupData = (await lookupResp.json()) as {
      users?: {
        localId?: string;
        email?: string;
        displayName?: string;
        emailVerified?: boolean;
      }[];
    };
    const user = lookupData.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) return null;

    const uid = user.localId;
    const emailLower = user.email.toLowerCase();

    // Try Firestore staff/{uid} with caller's own verified ID token
    if (meta.projectId) {
      const dbSegment = encodeURIComponent(meta.firestoreDatabaseId || '(default)');
      const staffUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(meta.projectId)}/databases/${dbSegment}/documents/staff/${encodeURIComponent(uid)}`;
      const staffResp = await fetch(staffUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (staffResp.ok) {
        const docJson = (await staffResp.json()) as {
          fields?: {
            name?: { stringValue?: string };
            email?: { stringValue?: string };
            phone?: { stringValue?: string };
            role?: { stringValue?: string };
            jobTitle?: { stringValue?: string };
            canOrders?: { booleanValue?: boolean };
            canKitchen?: { booleanValue?: boolean };
            canDelivery?: { booleanValue?: boolean };
            canFinance?: { booleanValue?: boolean };
            active?: { booleanValue?: boolean };
          };
        };
        const f = docJson.fields || {};
        if (f.active?.booleanValue === false) return null;
        const role: 'admin' | 'funcionario' =
          f.role?.stringValue === 'admin' ? 'admin' : 'funcionario';
        const profile: ServerStaffSessionProfile = {
          uid,
          name: (f.name?.stringValue || user.displayName || emailLower).slice(0, 120),
          email: (f.email?.stringValue || emailLower).toLowerCase(),
          phone: f.phone?.stringValue || undefined,
          role,
          jobTitle: (
            f.jobTitle?.stringValue || (role === 'admin' ? 'Administrador' : 'Funcionário')
          ).slice(0, 80),
          canOrders: role === 'admin' ? true : Boolean(f.canOrders?.booleanValue),
          canKitchen: role === 'admin' ? true : Boolean(f.canKitchen?.booleanValue),
          canDelivery: role === 'admin' ? true : Boolean(f.canDelivery?.booleanValue),
          canFinance: role === 'admin' ? true : Boolean(f.canFinance?.booleanValue),
          active: true,
        };
        return { uid, profile, isAdmin: role === 'admin' };
      }
    }

    // Fallback for primary owner / authorized admin or developer email via Google Sign-In
    if (isAuthorizedAdminLoginIdentifier(emailLower) || isAuthorizedDeveloperEmail(emailLower)) {
      const profile = buildCanonicalOwnerOrDevProfile(emailLower, user.displayName, uid);
      return { uid: profile.uid, profile, isAdmin: true };
    }

    // Fallback to stored staff credentials by UID
    const stored = staffCredentialsByUid.get(uid);
    if (stored && stored.active) {
      const profile = toPublicSessionProfile(stored);
      return { uid, profile, isAdmin: profile.role === 'admin' };
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeBiometricTargetProfile(
  targetUid: string,
  rawProfile?: Record<string, unknown>
): ServerStaffSessionProfile {
  const stored = staffCredentialsByUid.get(targetUid);
  const base: ServerStaffSessionProfile | null = stored ? toPublicSessionProfile(stored) : null;
  const rawName = String(rawProfile?.name || base?.name || 'Colaborador')
    .trim()
    .slice(0, 120);
  const rawEmail = String(rawProfile?.email || base?.email || '')
    .trim()
    .toLowerCase()
    .slice(0, 160);
  const rawPhone = String(rawProfile?.phone || base?.phone || '')
    .trim()
    .slice(0, 32);
  const rawRole = rawProfile?.role === 'admin' || base?.role === 'admin' ? 'admin' : 'funcionario';
  const rawJobTitle = String(
    rawProfile?.jobTitle || base?.jobTitle || (rawRole === 'admin' ? 'Administrador' : 'Colaborador')
  )
    .trim()
    .slice(0, 80);

  return {
    uid: targetUid,
    name: rawName || 'Colaborador',
    email: rawEmail,
    ...(rawPhone ? { phone: rawPhone } : {}),
    role: rawRole,
    jobTitle: rawJobTitle || 'Colaborador',
    canOrders: rawRole === 'admin' ? true : Boolean(rawProfile?.canOrders ?? base?.canOrders ?? false),
    canKitchen:
      rawRole === 'admin' ? true : Boolean(rawProfile?.canKitchen ?? base?.canKitchen ?? false),
    canDelivery:
      rawRole === 'admin' ? true : Boolean(rawProfile?.canDelivery ?? base?.canDelivery ?? false),
    canFinance:
      rawRole === 'admin' ? true : Boolean(rawProfile?.canFinance ?? base?.canFinance ?? false),
    active: rawProfile?.active !== undefined ? rawProfile.active !== false : base?.active !== false,
  };
}

app.get('/api/staff/biometric/admin/summary', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const caller = await resolveAuthenticatedStaffForBiometric(req);
  if (!caller) {
    res.status(401).json({ ok: false, byUid: {} });
    return;
  }
  if (!caller.isAdmin) {
    res.status(403).json({ ok: false, error: 'Acesso restrito a administradores.', byUid: {} });
    return;
  }

  const byUid: Record<
    string,
    { credentialId: string; deviceLabel: string; createdAtMs: number; lastUsedAtMs?: number }[]
  > = {};
  for (const rec of staffPasskeysById.values()) {
    if (!byUid[rec.uid]) byUid[rec.uid] = [];
    byUid[rec.uid].push({
      credentialId: rec.credentialId,
      deviceLabel: rec.deviceLabel,
      createdAtMs: rec.createdAtMs,
      lastUsedAtMs: rec.lastUsedAtMs,
    });
  }
  for (const uid of Object.keys(byUid)) {
    byUid[uid].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }
  res.json({ ok: true, byUid });
});

app.get('/api/staff/biometric/status', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const caller = await resolveAuthenticatedStaffForBiometric(req);
  if (!caller) {
    res.status(401).json({ ok: false, credentials: [] });
    return;
  }

  const requestedUid =
    typeof req.query.targetUid === 'string' ? req.query.targetUid.trim().slice(0, 128) : '';
  let resolvedUid = caller.uid;
  if (requestedUid && requestedUid !== caller.uid) {
    if (!caller.isAdmin) {
      res.status(403).json({
        ok: false,
        error: 'Somente administradores podem consultar digitais de outros colaboradores.',
        credentials: [],
      });
      return;
    }
    if (!/^[a-zA-Z0-9._:@-]{1,128}$/.test(requestedUid)) {
      res.status(400).json({ ok: false, error: 'Identificador de colaborador inválido.', credentials: [] });
      return;
    }
    resolvedUid = requestedUid;
  }

  const requestedEmailFromUid =
    resolvedUid.startsWith('dev-') && resolvedUid.slice(4).includes('@')
      ? resolvedUid.slice(4).toLowerCase()
      : !requestedUid && isAuthorizedDeveloperEmail(caller.profile.email)
        ? caller.profile.email.toLowerCase()
        : '';

  const mine = Array.from(staffPasskeysById.values())
    .filter((rec) => {
      if (rec.uid === resolvedUid) return true;
      if (
        requestedEmailFromUid &&
        rec.profileSnapshot.email.toLowerCase() === requestedEmailFromUid
      ) {
        return true;
      }
      return false;
    })
    .map((rec) => ({
      credentialId: rec.credentialId,
      deviceLabel: rec.deviceLabel,
      createdAtMs: rec.createdAtMs,
      lastUsedAtMs: rec.lastUsedAtMs,
    }))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
  res.json({ ok: true, uid: resolvedUid, credentials: mine });
});

app.post('/api/staff/biometric/register/options', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth =
    Boolean(req.headers['x-firebase-id-token']) ||
    Boolean(req.headers['x-developer-firebase-token']) ||
    Boolean(req.headers.authorization);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const caller = await resolveAuthenticatedStaffForBiometric(req);
  if (!caller) {
    res.status(401).json({
      ok: false,
      error: 'Faça login no portal antes de cadastrar a Senha Digital.',
    });
    return;
  }

  const body = (req.body || {}) as {
    allowReplace?: boolean;
    targetUid?: string;
    targetProfile?: Record<string, unknown>;
  };
  const allowReplace = Boolean(body.allowReplace);
  const requestedTargetUid = String(body.targetUid || '').trim().slice(0, 128);

  let resolvedUid = caller.uid;
  let resolvedProfile: ServerStaffSessionProfile = caller.profile;

  if (requestedTargetUid && requestedTargetUid !== caller.uid) {
    if (!caller.isAdmin) {
      res.status(403).json({
        ok: false,
        error: 'Somente administradores podem cadastrar a digital para outro colaborador.',
      });
      return;
    }
    if (!/^[a-zA-Z0-9._:@-]{1,128}$/.test(requestedTargetUid)) {
      res.status(400).json({
        ok: false,
        error: 'Identificador de colaborador inválido para cadastro de digital.',
      });
      return;
    }
    resolvedUid = requestedTargetUid;
    resolvedProfile = sanitizeBiometricTargetProfile(requestedTargetUid, body.targetProfile);
  }

  const existingTarget = Array.from(staffPasskeysById.values()).filter(
    (rec) => rec.uid === resolvedUid
  );
  if (!allowReplace && existingTarget.length >= 10) {
    res.status(400).json({
      ok: false,
      error: 'Limite de 10 aparelhos atingido para este colaborador. Remova um antigo antes de adicionar outro.',
    });
    return;
  }

  pruneBiometricChallenges();
  const challengeId = crypto.randomBytes(16).toString('base64url');
  const challenge = crypto.randomBytes(32).toString('base64url');
  const rpId = resolveRequestRpId(req);

  biometricChallenges.set(challengeId, {
    challenge,
    purpose: 'register',
    uid: resolvedUid,
    issuerUid: caller.uid,
    targetProfile: resolvedProfile,
    rpId,
    expiresAtMs: Date.now() + BIOMETRIC_CHALLENGE_TTL_MS,
  });

  res.json({
    ok: true,
    challengeId,
    challenge,
    rpId,
    rpName: 'Farofa Suburbana',
    user: {
      id: resolvedUid.slice(0, 64),
      name: resolvedProfile.email || resolvedProfile.phone || resolvedUid,
      displayName: resolvedProfile.name,
    },
    excludeCredentialIds: allowReplace ? [] : existingTarget.map((rec) => rec.credentialId),
  });
});

app.post('/api/staff/biometric/register/verify', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth =
    Boolean(req.headers['x-firebase-id-token']) ||
    Boolean(req.headers['x-developer-firebase-token']) ||
    Boolean(req.headers.authorization);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const caller = await resolveAuthenticatedStaffForBiometric(req);
  if (!caller) {
    res.status(401).json({ ok: false, error: 'Sessão expirada. Entre novamente para concluir.' });
    return;
  }

  const body = (req.body || {}) as {
    challengeId?: string;
    credentialId?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    spkiPublicKey?: string;
    algorithm?: number;
    deviceLabel?: string;
  };

  const challengeId = String(body.challengeId || '').trim();
  const entry = biometricChallenges.get(challengeId);
  biometricChallenges.delete(challengeId); // Single-use challenge

  const expectedIssuer = entry?.issuerUid || entry?.uid;
  const targetUid = entry?.uid || caller.uid;

  if (
    !entry ||
    entry.purpose !== 'register' ||
    expectedIssuer !== caller.uid ||
    (targetUid !== caller.uid && !caller.isAdmin) ||
    entry.expiresAtMs < Date.now()
  ) {
    res.status(400).json({
      ok: false,
      error: 'Desafio biométrico expirado ou inválido. Tente ativar novamente.',
    });
    return;
  }

  const credentialId = String(body.credentialId || '').trim();
  const algorithm = Number(body.algorithm);
  if (
    !credentialId ||
    credentialId.length > 512 ||
    !/^[A-Za-z0-9_-]+$/.test(credentialId) ||
    (algorithm !== -7 && algorithm !== -257)
  ) {
    res.status(400).json({ ok: false, error: 'Credencial biométrica em formato não suportado.' });
    return;
  }

  const existingOwner = staffPasskeysById.get(credentialId);
  if (existingOwner && existingOwner.uid !== targetUid) {
    res.status(409).json({
      ok: false,
      error: 'Esta chave biométrica já está vinculada a outro colaborador.',
    });
    return;
  }

  try {
    const clientDataBuf = Buffer.from(String(body.clientDataJSON || ''), 'base64url');
    const clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
      type?: string;
      challenge?: string;
      origin?: string;
    };

    if (
      clientData.type !== 'webauthn.create' ||
      clientData.challenge !== entry.challenge ||
      !verifyWebAuthnOrigin(req, clientData.origin, entry.rpId)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Origem ou desafio da Senha Digital não confere com este site.',
      });
      return;
    }

    const authDataBuf = Buffer.from(String(body.authenticatorData || ''), 'base64url');
    if (authDataBuf.length < 37) {
      res.status(400).json({ ok: false, error: 'Dados do autenticador incompletos.' });
      return;
    }

    const expectedRpHash = crypto.createHash('sha256').update(entry.rpId).digest();
    const receivedRpHash = authDataBuf.subarray(0, 32);
    const flags = authDataBuf[32];
    if (
      receivedRpHash.length !== expectedRpHash.length ||
      !crypto.timingSafeEqual(receivedRpHash, expectedRpHash) ||
      (flags & 0x01) === 0
    ) {
      res.status(400).json({
        ok: false,
        error: 'Validação de presença ou domínio da Senha Digital falhou.',
      });
      return;
    }

    const initialSignCount = authDataBuf.readUInt32BE(33);
    const spkiRaw = String(body.spkiPublicKey || '').trim();
    const spkiBuf = Buffer.from(spkiRaw, 'base64url');
    const parsedKey = crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
    const expectedType = algorithm === -7 ? 'ec' : 'rsa';
    if (parsedKey.asymmetricKeyType !== expectedType) {
      res.status(400).json({
        ok: false,
        error: 'Tipo de chave pública biométrica incompatível.',
      });
      return;
    }

    const deviceLabel =
      String(body.deviceLabel || 'Aparelho Atual')
        .replace(/[^\p{L}\p{N}\s()./-]/gu, '')
        .trim()
        .slice(0, 80) || 'Aparelho Atual';

    const record: StoredBiometricPasskeyRecord = {
      credentialId,
      uid: targetUid,
      spkiPublicKey: spkiRaw,
      algorithm,
      signCount: initialSignCount,
      deviceLabel,
      profileSnapshot: entry.targetProfile || caller.profile,
      createdAtMs: Date.now(),
    };

    staffPasskeysById.set(credentialId, record);
    persistStaffPasskeysVault();

    res.json({
      ok: true,
      uid: record.uid,
      credential: {
        credentialId: record.credentialId,
        deviceLabel: record.deviceLabel,
        createdAtMs: record.createdAtMs,
      },
    });
  } catch {
    res.status(400).json({
      ok: false,
      error: 'Não foi possível validar a chave pública da Senha Digital.',
    });
  }
});

app.post('/api/staff/biometric/login/options', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  if (String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }

  const rateKey = getClientIpKey(req, 'staff-biometric-login');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      ok: false,
      error: `Muitas tentativas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const reqBody = (req.body || {}) as { identifier?: string; scope?: 'staff' | 'developer' };
  const rawIdentifier = String(reqBody.identifier || '').trim();
  const isDeveloperScope = reqBody.scope === 'developer';

  let matchedPasskeys = Array.from(staffPasskeysById.values()).filter((rec) => {
    if (rec.profileSnapshot.active === false) return false;
    if (isDeveloperScope) {
      return isAuthorizedDeveloperEmail(rec.profileSnapshot.email);
    }
    return true;
  });

  if (rawIdentifier) {
    const matchedCred = findStaffCredentialByIdentifier(rawIdentifier);
    const idLower = rawIdentifier.toLowerCase();
    const idDigits = normalizePhoneDigits(rawIdentifier);

    const filtered = matchedPasskeys.filter((rec) => {
      if (matchedCred && rec.uid === matchedCred.uid) return true;
      if (rawIdentifier.includes('@') && rec.profileSnapshot.email.toLowerCase() === idLower) {
        return true;
      }
      if (
        idDigits.length >= 8 &&
        rec.profileSnapshot.phone &&
        normalizePhoneDigits(rec.profileSnapshot.phone) === idDigits
      ) {
        return true;
      }
      return false;
    });

    if (filtered.length > 0) {
      matchedPasskeys = filtered;
    }
  }

  if (matchedPasskeys.length === 0) {
    res.status(404).json({
      ok: false,
      error: isDeveloperScope
        ? 'Nenhuma Senha Digital do Desenvolvedor cadastrada ainda. Entre com sua senha ou Google e ative em "Senha Digital" no topo do Painel Dev.'
        : 'Nenhuma Senha Digital cadastrada ainda. Entre com sua senha ou Google e ative a Senha Digital no topo do portal.',
    });
    return;
  }

  pruneBiometricChallenges();
  const challengeId = crypto.randomBytes(16).toString('base64url');
  const challenge = crypto.randomBytes(32).toString('base64url');
  const rpId = resolveRequestRpId(req);

  biometricChallenges.set(challengeId, {
    challenge,
    purpose: 'login',
    rpId,
    expiresAtMs: Date.now() + BIOMETRIC_CHALLENGE_TTL_MS,
  });

  res.json({
    ok: true,
    challengeId,
    challenge,
    rpId,
    allowCredentialIds: matchedPasskeys.map((rec) => rec.credentialId),
  });
});

app.post('/api/staff/biometric/login/verify', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  if (String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ authorized: false, error: 'Solicitação inválida.' });
    return;
  }

  const rateKey = getClientIpKey(req, 'staff-biometric-login');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      authorized: false,
      error: `Muitas tentativas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const body = (req.body || {}) as {
    challengeId?: string;
    credentialId?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    signature?: string;
    rememberMe?: boolean;
  };

  const challengeId = String(body.challengeId || '').trim();
  const entry = biometricChallenges.get(challengeId);
  biometricChallenges.delete(challengeId); // Single-use challenge

  if (!entry || entry.purpose !== 'login' || entry.expiresAtMs < Date.now()) {
    recordAuthFailure(rateKey);
    res.status(400).json({
      authorized: false,
      error: 'Desafio biométrico expirado. Toque novamente em Senha Digital.',
    });
    return;
  }

  const credentialId = String(body.credentialId || '').trim();
  const record = staffPasskeysById.get(credentialId);
  if (!record) {
    recordAuthFailure(rateKey);
    res.status(401).json({
      authorized: false,
      error: 'Senha Digital não encontrada ou removida deste servidor.',
    });
    return;
  }

  // Refresh latest permissions/active flag from staff credentials vault when available
  const latestStaffVault = staffCredentialsByUid.get(record.uid);
  const rawEffectiveProfile: ServerStaffSessionProfile = latestStaffVault
    ? toPublicSessionProfile(latestStaffVault)
    : record.profileSnapshot;
  const effectiveProfile: ServerStaffSessionProfile =
    normalizeAdminOrDevSessionProfile(rawEffectiveProfile, rawEffectiveProfile.email) ||
    rawEffectiveProfile;

  if (effectiveProfile.active === false) {
    recordAuthFailure(rateKey);
    res.status(403).json({
      authorized: false,
      error: 'Este acesso está pausado ou desativado pela gestão.',
    });
    return;
  }

  try {
    const clientDataBuf = Buffer.from(String(body.clientDataJSON || ''), 'base64url');
    const clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
      type?: string;
      challenge?: string;
      origin?: string;
    };

    if (
      clientData.type !== 'webauthn.get' ||
      clientData.challenge !== entry.challenge ||
      !verifyWebAuthnOrigin(req, clientData.origin, entry.rpId)
    ) {
      recordAuthFailure(rateKey);
      res.status(401).json({
        authorized: false,
        error: 'Verificação de origem ou desafio biométrico falhou.',
      });
      return;
    }

    const authDataBuf = Buffer.from(String(body.authenticatorData || ''), 'base64url');
    if (authDataBuf.length < 37) {
      recordAuthFailure(rateKey);
      res.status(401).json({ authorized: false, error: 'Dados biométricos inválidos.' });
      return;
    }

    const expectedRpHash = crypto.createHash('sha256').update(entry.rpId).digest();
    const receivedRpHash = authDataBuf.subarray(0, 32);
    const flags = authDataBuf[32];
    if (
      receivedRpHash.length !== expectedRpHash.length ||
      !crypto.timingSafeEqual(receivedRpHash, expectedRpHash) ||
      (flags & 0x01) === 0
    ) {
      recordAuthFailure(rateKey);
      res.status(401).json({ authorized: false, error: 'Validação biométrica inválida.' });
      return;
    }

    const newSignCount = authDataBuf.readUInt32BE(33);
    if (record.signCount > 0 && newSignCount > 0 && newSignCount <= record.signCount) {
      recordAuthFailure(rateKey);
      res.status(401).json({
        authorized: false,
        error: 'Alerta de segurança na Senha Digital. Entre com sua senha e recadastre o aparelho.',
      });
      return;
    }

    const clientDataHash = crypto.createHash('sha256').update(clientDataBuf).digest();
    const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
    const signatureBuf = Buffer.from(String(body.signature || ''), 'base64url');
    const pubKey = crypto.createPublicKey({
      key: Buffer.from(record.spkiPublicKey, 'base64url'),
      format: 'der',
      type: 'spki',
    });

    const sigValid = crypto.verify('sha256', signedPayload, pubKey, signatureBuf);
    if (!sigValid) {
      recordAuthFailure(rateKey);
      res.status(401).json({
        authorized: false,
        error: 'Assinatura da Senha Digital inválida.',
      });
      return;
    }

    clearAuthFailures(rateKey);
    record.signCount = Math.max(record.signCount, newSignCount);
    record.lastUsedAtMs = Date.now();
    record.profileSnapshot = effectiveProfile;
    staffPasskeysById.set(credentialId, record);
    persistStaffPasskeysVault();

    const keepLoggedIn = body.rememberMe !== false;
    const ttlMs = keepLoggedIn ? REMEMBERED_SESSION_MS : SHORT_SESSION_MS;
    const exp = Date.now() + ttlMs;
    const adminToken = signAdminSessionToken({
      hintEmail: effectiveProfile.email || null,
      exp,
      staffProfile: effectiveProfile,
    });
    appendSessionCookie(req, res, ADMIN_SESSION_COOKIE, adminToken, ttlMs / 1000);

    // If the verified biometric passkey belongs to an authorized Developer account,
    // also issue a signed Developer session so Julio can unlock the Developer Panel directly.
    let developerSession: {
      unlocked: true;
      method: 'passcode';
      email: string;
      token: string;
      expiresAtMs: number;
    } | null = null;
    const cleanVerifiedEmail = String(effectiveProfile.email || '').trim().toLowerCase();
    if (cleanVerifiedEmail && isAuthorizedDeveloperEmail(cleanVerifiedEmail)) {
      const devToken = signDeveloperSessionToken({
        method: 'passcode',
        email: cleanVerifiedEmail,
        exp,
      });
      appendSessionCookie(req, res, DEV_SESSION_COOKIE, devToken, ttlMs / 1000);
      developerSession = {
        unlocked: true,
        method: 'passcode',
        email: cleanVerifiedEmail,
        token: devToken,
        expiresAtMs: exp,
      };
    }

    res.json({
      authorized: true,
      method: 'biometric_passkey',
      expiresAtMs: exp,
      staffProfile: effectiveProfile,
      primaryEmail: effectiveProfile.email || null,
      ...(developerSession ? { developerSession } : {}),
    });
  } catch {
    recordAuthFailure(rateKey);
    res.status(401).json({
      authorized: false,
      error: 'Não foi possível confirmar sua Senha Digital.',
    });
  }
});

app.post('/api/staff/biometric/remove', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth =
    Boolean(req.headers['x-firebase-id-token']) ||
    Boolean(req.headers['x-developer-firebase-token']) ||
    Boolean(req.headers.authorization);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const caller = await resolveAuthenticatedStaffForBiometric(req);
  if (!caller) {
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }

  const credentialId = String(
    (req.body as { credentialId?: string } | undefined)?.credentialId || ''
  ).trim();
  const record = staffPasskeysById.get(credentialId);
  if (!record) {
    res.json({ ok: true });
    return;
  }
  if (record.uid !== caller.uid && !caller.isAdmin) {
    res.status(403).json({ ok: false, error: 'Você só pode remover suas próprias Senhas Digitais.' });
    return;
  }

  staffPasskeysById.delete(credentialId);
  persistStaffPasskeysVault();
  res.json({ ok: true });
});

app.post('/api/admin/repair/clear-rate-limits', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth =
    Boolean(req.headers['x-firebase-id-token']) ||
    Boolean(req.headers['x-developer-firebase-token']) ||
    Boolean(req.headers.authorization);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const [caller, devCaller] = await Promise.all([
    resolveAuthenticatedStaffForBiometric(req),
    requireDeveloperAuth(req),
  ]);
  if (!devCaller && (!caller || !caller.isAdmin)) {
    res.status(403).json({
      ok: false,
      error:
        'Apenas administradores ou desenvolvedores autenticados podem liberar bloqueios temporários.',
    });
    return;
  }
  const clearedAuthCount = authFailureAttempts.size;
  const clearedApiBuckets = publicRateBuckets.size;
  const clearedTtsCooldowns = ttsModelCooldownUntilMs.size;
  authFailureAttempts.clear();
  publicRateBuckets.clear();
  ttsModelCooldownUntilMs.clear();
  res.json({
    ok: true,
    clearedCount: clearedAuthCount + clearedApiBuckets + clearedTtsCooldowns,
    clearedAuthCount,
    clearedApiBuckets,
    clearedTtsCooldowns,
  });
});

// --- Clear Server Runtime Order / PIX / WhatsApp Queues (Admin / Dev Pre-Launch Reset) ---
app.post('/api/admin/reset-runtime-orders', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth =
    Boolean(req.headers['x-firebase-id-token']) ||
    Boolean(req.headers['x-developer-firebase-token']) ||
    Boolean(req.headers.authorization);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const [caller, devCaller] = await Promise.all([
    resolveAuthenticatedStaffForBiometric(req),
    requireDeveloperAuth(req),
  ]);
  if (!devCaller && (!caller || !caller.isAdmin)) {
    res.status(403).json({
      ok: false,
      error: 'Apenas administradores ou desenvolvedores autenticados podem zerar as filas de pedidos e PIX.',
    });
    return;
  }
  const clearedCounts = {
    gatewayStatus: gatewayStatusCache.size,
    usedReceiptE2E: usedReceiptE2E.size,
    usedReceiptHashes: usedReceiptHashes.size,
    pendingPixOrders: pendingPixOrdersRegistry.size,
    webhookVerifiedPix: webhookVerifiedPixPayments.size,
    whatsappReceipts: whatsappVerifiedReceipts.size,
    incomingPixEvents: incomingPixAnnouncements.length,
  };
  gatewayStatusCache.clear();
  usedReceiptE2E.clear();
  usedReceiptHashes.clear();
  pendingPixOrdersRegistry.clear();
  webhookVerifiedPixPayments.clear();
  whatsappVerifiedReceipts.clear();
  incomingPixAnnouncements.length = 0;
  incomingPixExternalIds.clear();

  res.json({
    ok: true,
    clearedCounts,
    timestamp: new Date().toISOString(),
  });
});

// =============================================================================
// Customer Biometric Passkey (WebAuthn) & Signed Customer Session
// Strictly isolated from Staff/Admin/Developer sessions.
// =============================================================================
const CUSTOMER_SESSION_COOKIE = 'farofa_customer_session';
const CUSTOMER_SESSION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface ServerCustomerProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  birthDay: number;
  birthMonth: number;
  restrictions: string;
  preferences: string;
  otherNotes: string;
  favoriteItemIds: string[];
  includeInOrders: boolean;
  birthdayGiftClaimedYear?: number;
}

interface StoredCustomerBiometricRecord {
  credentialId: string;
  uid: string;
  spkiPublicKey: string;
  algorithm: number;
  signCount: number;
  deviceLabel: string;
  createdAtMs: number;
  lastUsedAtMs?: number;
}

interface CustomerBiometricChallengeEntry {
  challenge: string;
  purpose: 'register' | 'login';
  uid?: string;
  email?: string;
  displayName?: string;
  rpId: string;
  expiresAtMs: number;
}

const CUSTOMER_BIOMETRIC_VAULT_PATH = path.resolve(
  process.cwd(),
  '.data',
  'customer-biometric-vault.json'
);
const customerPasskeysById = new Map<string, StoredCustomerBiometricRecord>();
const customerProfilesByUid = new Map<string, ServerCustomerProfile>();
const customerBiometricChallenges = new Map<string, CustomerBiometricChallengeEntry>();

function loadCustomerBiometricVault(): void {
  try {
    if (!fs.existsSync(CUSTOMER_BIOMETRIC_VAULT_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(CUSTOMER_BIOMETRIC_VAULT_PATH, 'utf8')) as {
      passkeys?: StoredCustomerBiometricRecord[];
      profiles?: ServerCustomerProfile[];
    };
    if (Array.isArray(raw.passkeys)) {
      for (const rec of raw.passkeys) {
        if (rec && typeof rec.credentialId === 'string' && typeof rec.uid === 'string') {
          customerPasskeysById.set(rec.credentialId, rec);
        }
      }
    }
    if (Array.isArray(raw.profiles)) {
      for (const prof of raw.profiles) {
        if (prof && typeof prof.uid === 'string') {
          customerProfilesByUid.set(prof.uid, prof);
        }
      }
    }
  } catch (err) {
    console.warn('Não foi possível carregar cofre biométrico de clientes:', err);
  }
}

function persistCustomerBiometricVault(): void {
  try {
    fs.mkdirSync(path.dirname(CUSTOMER_BIOMETRIC_VAULT_PATH), { recursive: true });
    const serialized = JSON.stringify(
      {
        version: 1,
        passkeys: Array.from(customerPasskeysById.values()),
        profiles: Array.from(customerProfilesByUid.values()),
      },
      null,
      2
    );
    fs.writeFileSync(CUSTOMER_BIOMETRIC_VAULT_PATH, serialized, { mode: 0o600 });
  } catch (err) {
    console.warn('Não foi possível salvar cofre biométrico de clientes:', err);
  }
}

loadCustomerBiometricVault();

function pruneCustomerBiometricChallenges(): void {
  const now = Date.now();
  for (const [id, entry] of customerBiometricChallenges.entries()) {
    if (entry.expiresAtMs <= now) customerBiometricChallenges.delete(id);
  }
}

function signCustomerSessionToken(payload: {
  uid: string;
  email: string;
  displayName: string;
  exp: number;
}): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', DEVELOPER_TOKEN_SECRET)
    .update(`cust:${body}`)
    .digest('base64url');
  return `cust.${body}.${sig}`;
}

function verifyCustomerSessionToken(
  token: string
): { uid: string; email: string; displayName: string; exp: number } | null {
  try {
    if (!token.startsWith('cust.')) return null;
    const [, body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', DEVELOPER_TOKEN_SECRET)
      .update(`cust:${body}`)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      uid?: string;
      email?: string;
      displayName?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp || typeof parsed.uid !== 'string' || !parsed.uid) {
      return null;
    }
    return {
      uid: parsed.uid,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : 'Cliente',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function sanitizeCustomerProfileInput(
  uid: string,
  raw: Record<string, unknown>,
  fallbackEmail: string,
  fallbackName: string
): ServerCustomerProfile {
  const existing = customerProfilesByUid.get(uid);
  const rawEmail = String(raw.email ?? existing?.email ?? fallbackEmail ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160);
  const rawName = String(raw.displayName ?? existing?.displayName ?? fallbackName ?? 'Cliente')
    .trim()
    .slice(0, 100);
  const rawPhone = String(raw.phone ?? existing?.phone ?? '')
    .trim()
    .slice(0, 32);
  const birthDayNum = Number(raw.birthDay ?? existing?.birthDay ?? 0);
  const birthMonthNum = Number(raw.birthMonth ?? existing?.birthMonth ?? 0);
  const safeBirthDay =
    Number.isInteger(birthDayNum) && birthDayNum >= 0 && birthDayNum <= 31 ? birthDayNum : 0;
  const safeBirthMonth =
    Number.isInteger(birthMonthNum) && birthMonthNum >= 0 && birthMonthNum <= 12
      ? birthMonthNum
      : 0;
  const claimedYearRaw = Number(
    raw.birthdayGiftClaimedYear ?? existing?.birthdayGiftClaimedYear ?? 0
  );
  const safeClaimedYear =
    Number.isInteger(claimedYearRaw) && claimedYearRaw >= 0 && claimedYearRaw <= 2100
      ? Math.max(existing?.birthdayGiftClaimedYear ?? 0, claimedYearRaw)
      : existing?.birthdayGiftClaimedYear ?? 0;

  const favIds = Array.isArray(raw.favoriteItemIds)
    ? raw.favoriteItemIds
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .map((v) => v.trim().slice(0, 80))
        .slice(0, 40)
    : existing?.favoriteItemIds || [];

  return {
    uid,
    email: rawEmail,
    displayName: rawName || 'Cliente',
    phone: rawPhone,
    birthDay:
      (existing?.birthdayGiftClaimedYear ?? 0) > 0 && existing
        ? existing.birthDay
        : safeBirthDay,
    birthMonth:
      (existing?.birthdayGiftClaimedYear ?? 0) > 0 && existing
        ? existing.birthMonth
        : safeBirthMonth,
    restrictions: String(raw.restrictions ?? existing?.restrictions ?? '')
      .trim()
      .slice(0, 300),
    preferences: String(raw.preferences ?? existing?.preferences ?? '')
      .trim()
      .slice(0, 300),
    otherNotes: String(raw.otherNotes ?? existing?.otherNotes ?? '')
      .trim()
      .slice(0, 300),
    favoriteItemIds: favIds,
    includeInOrders:
      raw.includeInOrders !== undefined
        ? raw.includeInOrders !== false
        : existing?.includeInOrders !== false,
    birthdayGiftClaimedYear: safeClaimedYear,
  };
}

async function resolveAuthenticatedCustomer(
  req: Request
): Promise<{ uid: string; email: string; displayName: string } | null> {
  // 1. Signed HttpOnly Customer Biometric Session Cookie
  const cookies = parseRequestCookies(req);
  const custCookie = cookies[CUSTOMER_SESSION_COOKIE] || '';
  if (custCookie) {
    const parsed = verifyCustomerSessionToken(custCookie);
    if (parsed) {
      return { uid: parsed.uid, email: parsed.email, displayName: parsed.displayName };
    }
  }

  // 2. Verified Firebase ID Token (Google Sign-In customer)
  const idToken = String(req.headers['x-firebase-id-token'] || '').trim();
  const apiKey = getFirebaseWebApiKey();
  if (!idToken || !apiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: { localId?: string; email?: string; displayName?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) return null;
    return {
      uid: user.localId,
      email: user.email.toLowerCase(),
      displayName: (user.displayName || user.email.split('@')[0] || 'Cliente').slice(0, 100),
    };
  } catch {
    return null;
  }
}

app.get('/api/customer/biometric/status', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const caller = await resolveAuthenticatedCustomer(req);
  if (!caller) {
    res.status(401).json({ ok: false, credentials: [] });
    return;
  }
  const mine = Array.from(customerPasskeysById.values())
    .filter((rec) => rec.uid === caller.uid)
    .map((rec) => ({
      credentialId: rec.credentialId,
      deviceLabel: rec.deviceLabel,
      createdAtMs: rec.createdAtMs,
      lastUsedAtMs: rec.lastUsedAtMs,
    }))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
  res.json({ ok: true, uid: caller.uid, credentials: mine });
});

app.post('/api/customer/biometric/register/options', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth = Boolean(req.headers['x-firebase-id-token']);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }

  const rateKey = getClientIpKey(req, 'customer-biometric-register');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      ok: false,
      error: `Muitas tentativas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const body = (req.body || {}) as {
    displayName?: string;
    email?: string;
    allowReplace?: boolean;
  };
  const caller = await resolveAuthenticatedCustomer(req);

  let uid: string;
  let email: string;
  let displayName: string;

  if (caller) {
    uid = caller.uid;
    email = caller.email;
    displayName = caller.displayName;
  } else {
    const cleanName = String(body.displayName || '').trim().slice(0, 100);
    const cleanEmail = String(body.email || '').trim().toLowerCase().slice(0, 160);
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ ok: false, error: 'Informe um e-mail válido ou deixe o campo em branco.' });
      return;
    }
    uid = `cust-${crypto.randomBytes(10).toString('hex')}`;
    email = cleanEmail;
    displayName = cleanName || (cleanEmail ? cleanEmail.split('@')[0] : 'Cliente');
  }

  const existingForUid = Array.from(customerPasskeysById.values()).filter((rec) => rec.uid === uid);
  const allowReplace = Boolean(body.allowReplace);
  if (!allowReplace && existingForUid.length >= 8) {
    res.status(400).json({
      ok: false,
      error: 'Limite de aparelhos biométricos atingido. Remova um aparelho antigo antes de adicionar outro.',
    });
    return;
  }

  pruneCustomerBiometricChallenges();
  const challengeId = crypto.randomBytes(16).toString('base64url');
  const challenge = crypto.randomBytes(32).toString('base64url');
  const rpId = resolveRequestRpId(req);

  customerBiometricChallenges.set(challengeId, {
    challenge,
    purpose: 'register',
    uid,
    email,
    displayName,
    rpId,
    expiresAtMs: Date.now() + BIOMETRIC_CHALLENGE_TTL_MS,
  });

  res.json({
    ok: true,
    challengeId,
    challenge,
    rpId,
    rpName: 'Farofa Suburbana',
    user: {
      id: uid.slice(0, 64),
      name: email || displayName || uid,
      displayName: displayName || 'Cliente',
    },
    excludeCredentialIds: allowReplace ? [] : existingForUid.map((rec) => rec.credentialId),
  });
});

app.post('/api/customer/biometric/register/verify', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth = Boolean(req.headers['x-firebase-id-token']);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }

  const body = (req.body || {}) as {
    challengeId?: string;
    credentialId?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    spkiPublicKey?: string;
    algorithm?: number;
    deviceLabel?: string;
  };

  const challengeId = String(body.challengeId || '').trim();
  const entry = customerBiometricChallenges.get(challengeId);
  customerBiometricChallenges.delete(challengeId);

  if (!entry || entry.purpose !== 'register' || !entry.uid || entry.expiresAtMs < Date.now()) {
    res.status(400).json({
      ok: false,
      error: 'Desafio biométrico expirado ou inválido. Tente ativar novamente.',
    });
    return;
  }

  const credentialId = String(body.credentialId || '').trim();
  const algorithm = Number(body.algorithm);
  if (
    !credentialId ||
    credentialId.length > 512 ||
    !/^[A-Za-z0-9_-]+$/.test(credentialId) ||
    (algorithm !== -7 && algorithm !== -257)
  ) {
    res.status(400).json({ ok: false, error: 'Credencial biométrica em formato não suportado.' });
    return;
  }

  const existingOwner = customerPasskeysById.get(credentialId);
  if (existingOwner && existingOwner.uid !== entry.uid) {
    res.status(409).json({
      ok: false,
      error: 'Esta biometria já está vinculada a outra conta neste aparelho.',
    });
    return;
  }

  try {
    const clientDataBuf = Buffer.from(String(body.clientDataJSON || ''), 'base64url');
    const clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
      type?: string;
      challenge?: string;
      origin?: string;
    };
    if (
      clientData.type !== 'webauthn.create' ||
      clientData.challenge !== entry.challenge ||
      !verifyWebAuthnOrigin(req, clientData.origin, entry.rpId)
    ) {
      res.status(400).json({ ok: false, error: 'Origem ou desafio da biometria não confere.' });
      return;
    }

    const authDataBuf = Buffer.from(String(body.authenticatorData || ''), 'base64url');
    if (authDataBuf.length < 37) {
      res.status(400).json({ ok: false, error: 'Dados do autenticador incompletos.' });
      return;
    }

    const expectedRpHash = crypto.createHash('sha256').update(entry.rpId).digest();
    const receivedRpHash = authDataBuf.subarray(0, 32);
    const flags = authDataBuf[32];
    if (
      receivedRpHash.length !== expectedRpHash.length ||
      !crypto.timingSafeEqual(receivedRpHash, expectedRpHash) ||
      (flags & 0x01) === 0
    ) {
      res.status(400).json({ ok: false, error: 'Validação de presença ou domínio falhou.' });
      return;
    }

    const initialSignCount = authDataBuf.readUInt32BE(33);
    const spkiRaw = String(body.spkiPublicKey || '').trim();
    const spkiBuf = Buffer.from(spkiRaw, 'base64url');
    const parsedKey = crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
    const expectedType = algorithm === -7 ? 'ec' : 'rsa';
    if (parsedKey.asymmetricKeyType !== expectedType) {
      res.status(400).json({ ok: false, error: 'Tipo de chave pública biométrica incompatível.' });
      return;
    }

    const deviceLabel =
      String(body.deviceLabel || 'Celular Atual')
        .replace(/[^\p{L}\p{N}\s()./-]/gu, '')
        .trim()
        .slice(0, 80) || 'Celular Atual';

    const record: StoredCustomerBiometricRecord = {
      credentialId,
      uid: entry.uid,
      spkiPublicKey: spkiRaw,
      algorithm,
      signCount: initialSignCount,
      deviceLabel,
      createdAtMs: Date.now(),
    };
    customerPasskeysById.set(credentialId, record);

    const profile = sanitizeCustomerProfileInput(
      entry.uid,
      {},
      entry.email || '',
      entry.displayName || 'Cliente'
    );
    customerProfilesByUid.set(entry.uid, profile);
    persistCustomerBiometricVault();

    const exp = Date.now() + CUSTOMER_SESSION_MS;
    const custToken = signCustomerSessionToken({
      uid: profile.uid,
      email: profile.email,
      displayName: profile.displayName,
      exp,
    });
    appendSessionCookie(req, res, CUSTOMER_SESSION_COOKIE, custToken, CUSTOMER_SESSION_MS / 1000);

    res.json({
      ok: true,
      credential: {
        credentialId: record.credentialId,
        deviceLabel: record.deviceLabel,
        createdAtMs: record.createdAtMs,
      },
      customerSession: {
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
      },
      profile,
    });
  } catch {
    res.status(400).json({
      ok: false,
      error: 'Não foi possível validar a chave pública da biometria.',
    });
  }
});

app.post('/api/customer/biometric/login/options', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  if (String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }

  const rateKey = getClientIpKey(req, 'customer-biometric-login');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      ok: false,
      error: `Muitas tentativas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const rawEmail = String((req.body as { email?: string } | undefined)?.email || '')
    .trim()
    .toLowerCase();

  let matchedPasskeys = Array.from(customerPasskeysById.values());
  if (rawEmail && rawEmail.includes('@')) {
    const filtered = matchedPasskeys.filter((rec) => {
      const prof = customerProfilesByUid.get(rec.uid);
      return prof?.email.toLowerCase() === rawEmail;
    });
    if (filtered.length > 0) {
      matchedPasskeys = filtered;
    }
  }

  if (matchedPasskeys.length === 0) {
    res.status(404).json({
      ok: false,
      notRegisteredYet: true,
      error:
        'Nenhuma biometria de cliente cadastrada ainda. Toque em "Primeiro acesso com Biometria" ou entre com seu e-mail.',
    });
    return;
  }

  pruneCustomerBiometricChallenges();
  const challengeId = crypto.randomBytes(16).toString('base64url');
  const challenge = crypto.randomBytes(32).toString('base64url');
  const rpId = resolveRequestRpId(req);

  customerBiometricChallenges.set(challengeId, {
    challenge,
    purpose: 'login',
    rpId,
    expiresAtMs: Date.now() + BIOMETRIC_CHALLENGE_TTL_MS,
  });

  res.json({
    ok: true,
    challengeId,
    challenge,
    rpId,
    allowCredentialIds: matchedPasskeys.map((rec) => rec.credentialId),
  });
});

app.post('/api/customer/biometric/login/verify', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  if (String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ authorized: false, error: 'Solicitação inválida.' });
    return;
  }

  const rateKey = getClientIpKey(req, 'customer-biometric-login');
  const rateStatus = isAuthRateLimited(rateKey);
  if (rateStatus.limited) {
    res.status(429).json({
      authorized: false,
      error: `Muitas tentativas. Aguarde ${rateStatus.retryMinutes} min e tente novamente.`,
    });
    return;
  }

  const body = (req.body || {}) as {
    challengeId?: string;
    credentialId?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    signature?: string;
  };

  const challengeId = String(body.challengeId || '').trim();
  const entry = customerBiometricChallenges.get(challengeId);
  customerBiometricChallenges.delete(challengeId);

  if (!entry || entry.purpose !== 'login' || entry.expiresAtMs < Date.now()) {
    recordAuthFailure(rateKey);
    res.status(400).json({
      authorized: false,
      error: 'Desafio biométrico expirado. Tente entrar com a biometria novamente.',
    });
    return;
  }

  const credentialId = String(body.credentialId || '').trim();
  const record = customerPasskeysById.get(credentialId);
  if (!record) {
    recordAuthFailure(rateKey);
    res.status(401).json({
      authorized: false,
      error: 'Biometria não encontrada. Cadastre novamente ou entre com seu e-mail.',
    });
    return;
  }

  try {
    const clientDataBuf = Buffer.from(String(body.clientDataJSON || ''), 'base64url');
    const clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
      type?: string;
      challenge?: string;
      origin?: string;
    };
    if (
      clientData.type !== 'webauthn.get' ||
      clientData.challenge !== entry.challenge ||
      !verifyWebAuthnOrigin(req, clientData.origin, entry.rpId)
    ) {
      recordAuthFailure(rateKey);
      res.status(401).json({ authorized: false, error: 'Verificação de origem ou desafio falhou.' });
      return;
    }

    const authDataBuf = Buffer.from(String(body.authenticatorData || ''), 'base64url');
    if (authDataBuf.length < 37) {
      recordAuthFailure(rateKey);
      res.status(401).json({ authorized: false, error: 'Dados biométricos inválidos.' });
      return;
    }

    const expectedRpHash = crypto.createHash('sha256').update(entry.rpId).digest();
    const receivedRpHash = authDataBuf.subarray(0, 32);
    const flags = authDataBuf[32];
    if (
      receivedRpHash.length !== expectedRpHash.length ||
      !crypto.timingSafeEqual(receivedRpHash, expectedRpHash) ||
      (flags & 0x01) === 0
    ) {
      recordAuthFailure(rateKey);
      res.status(401).json({ authorized: false, error: 'Validação biométrica inválida.' });
      return;
    }

    const newSignCount = authDataBuf.readUInt32BE(33);
    if (record.signCount > 0 && newSignCount > 0 && newSignCount <= record.signCount) {
      recordAuthFailure(rateKey);
      res.status(401).json({
        authorized: false,
        error: 'Alerta de segurança na biometria. Entre com seu e-mail e recadastre o aparelho.',
      });
      return;
    }

    const clientDataHash = crypto.createHash('sha256').update(clientDataBuf).digest();
    const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
    const signatureBuf = Buffer.from(String(body.signature || ''), 'base64url');
    const pubKey = crypto.createPublicKey({
      key: Buffer.from(record.spkiPublicKey, 'base64url'),
      format: 'der',
      type: 'spki',
    });

    const sigValid = crypto.verify('sha256', signedPayload, pubKey, signatureBuf);
    if (!sigValid) {
      recordAuthFailure(rateKey);
      res.status(401).json({ authorized: false, error: 'Assinatura biométrica inválida.' });
      return;
    }

    clearAuthFailures(rateKey);
    record.signCount = Math.max(record.signCount, newSignCount);
    record.lastUsedAtMs = Date.now();
    customerPasskeysById.set(credentialId, record);

    const profile =
      customerProfilesByUid.get(record.uid) ||
      sanitizeCustomerProfileInput(record.uid, {}, '', 'Cliente');
    customerProfilesByUid.set(record.uid, profile);
    persistCustomerBiometricVault();

    const exp = Date.now() + CUSTOMER_SESSION_MS;
    const custToken = signCustomerSessionToken({
      uid: profile.uid,
      email: profile.email,
      displayName: profile.displayName,
      exp,
    });
    appendSessionCookie(req, res, CUSTOMER_SESSION_COOKIE, custToken, CUSTOMER_SESSION_MS / 1000);

    res.json({
      authorized: true,
      customerSession: {
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
      },
      profile,
    });
  } catch {
    recordAuthFailure(rateKey);
    res.status(401).json({
      authorized: false,
      error: 'Não foi possível confirmar sua biometria.',
    });
  }
});

app.post('/api/customer/biometric/remove', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth = Boolean(req.headers['x-firebase-id-token']);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const caller = await resolveAuthenticatedCustomer(req);
  if (!caller) {
    res.status(401).json({ ok: false, error: 'Não autorizado.' });
    return;
  }
  const credentialId = String(
    (req.body as { credentialId?: string } | undefined)?.credentialId || ''
  ).trim();
  const record = customerPasskeysById.get(credentialId);
  if (!record) {
    res.json({ ok: true });
    return;
  }
  if (record.uid !== caller.uid) {
    res.status(403).json({ ok: false, error: 'Você só pode remover a biometria da sua própria conta.' });
    return;
  }
  customerPasskeysById.delete(credentialId);
  persistCustomerBiometricVault();
  res.json({ ok: true });
});

app.post('/api/customer/profile', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasExplicitAuth = Boolean(req.headers['x-firebase-id-token']);
  if (!hasExplicitAuth && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação inválida.' });
    return;
  }
  const caller = await resolveAuthenticatedCustomer(req);
  if (!caller) {
    res.status(401).json({ ok: false, error: 'Faça login para salvar seu perfil.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  const sanitized = sanitizeCustomerProfileInput(
    caller.uid,
    body,
    caller.email,
    caller.displayName
  );
  customerProfilesByUid.set(caller.uid, sanitized);
  persistCustomerBiometricVault();

  const exp = Date.now() + CUSTOMER_SESSION_MS;
  const custToken = signCustomerSessionToken({
    uid: sanitized.uid,
    email: sanitized.email,
    displayName: sanitized.displayName,
    exp,
  });
  appendSessionCookie(req, res, CUSTOMER_SESSION_COOKIE, custToken, CUSTOMER_SESSION_MS / 1000);
  res.json({ ok: true, profile: sanitized });
});

app.get('/api/auth/session-status', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const cookies = parseRequestCookies(req);
  const devCookie = cookies[DEV_SESSION_COOKIE] || '';
  const admCookie = cookies[ADMIN_SESSION_COOKIE] || '';
  const custCookie = cookies[CUSTOMER_SESSION_COOKIE] || '';

  const devParsed = devCookie ? verifyDeveloperSessionToken(devCookie) : null;
  const admParsed = admCookie ? verifyAdminSessionToken(admCookie) : null;
  const custParsed = custCookie ? verifyCustomerSessionToken(custCookie) : null;
  const normalizedAdmProfile = admParsed
    ? normalizeAdminOrDevSessionProfile(admParsed.staffProfile, admParsed.hintEmail)
    : null;
  const custProfile = custParsed
    ? customerProfilesByUid.get(custParsed.uid) ||
      sanitizeCustomerProfileInput(custParsed.uid, {}, custParsed.email, custParsed.displayName)
    : null;

  res.json({
    developer: devParsed
      ? {
          unlocked: true,
          method: devParsed.method,
          email: devParsed.email,
          token: devCookie,
          expiresAtMs: devParsed.exp,
        }
      : null,
    admin: admParsed
      ? {
          unlocked: true,
          hintEmail: admParsed.hintEmail,
          expiresAtMs: admParsed.exp,
          staffProfile: normalizedAdmProfile,
        }
      : null,
    customer: custParsed
      ? {
          uid: custParsed.uid,
          email: custProfile?.email ?? custParsed.email,
          displayName: custProfile?.displayName ?? custParsed.displayName,
          profile: custProfile,
        }
      : null,
  });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  // CSRF safeguard: require explicit custom request header on cookie-clearing mutation
  const requestedWith = String(req.headers['x-requested-with'] || '');
  if (requestedWith !== 'FarofaAuth') {
    res.status(403).json({ ok: false, error: 'Solicitação de encerramento não autorizada.' });
    return;
  }
  const { scope } = (req.body || {}) as { scope?: 'developer' | 'admin' | 'customer' | 'all' };
  const target =
    scope === 'developer' || scope === 'admin' || scope === 'customer' ? scope : 'all';
  if (target === 'developer' || target === 'all') {
    clearSessionCookie(req, res, DEV_SESSION_COOKIE);
  }
  if (target === 'admin' || target === 'all') {
    clearSessionCookie(req, res, ADMIN_SESSION_COOKIE);
  }
  if (target === 'customer' || target === 'all') {
    clearSessionCookie(req, res, CUSTOMER_SESSION_COOKIE);
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true });
});

async function verifyAnyAuthenticatedFirebaseToken(
  idToken: string
): Promise<{ valid: boolean; email?: string }> {
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey || !idToken) return { valid: false };
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { valid: false };
    const data = (await resp.json()) as {
      users?: { email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user?.email) return { valid: false };
    return { valid: true, email: user.email.toLowerCase() };
  } catch {
    return { valid: false };
  }
}

async function requirePortalStaffOrDevAuth(req: Request): Promise<boolean> {
  const devSession = await requireDeveloperAuth(req);
  if (devSession) return true;

  const cookies = parseRequestCookies(req);
  const admCookie = cookies[ADMIN_SESSION_COOKIE] || '';
  if (admCookie && verifyAdminSessionToken(admCookie)) {
    return true;
  }

  const fbHeader = String(req.headers['x-firebase-id-token'] || '').trim();
  if (fbHeader) {
    const verified = await verifyAnyAuthenticatedFirebaseToken(fbHeader);
    if (verified.valid) return true;
  }

  return false;
}

async function requireDeveloperAuth(
  req: Request
): Promise<{ method: 'passcode' | 'google'; email: string | null } | null> {
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (bearer) {
    const parsed = verifyDeveloperSessionToken(bearer);
    if (parsed) return { method: parsed.method, email: parsed.email };
  }
  const fbHeader = String(req.headers['x-developer-firebase-token'] || '').trim();
  if (fbHeader) {
    const verified = await verifyDeveloperFirebaseToken(fbHeader);
    if (verified.valid && verified.email) {
      return { method: 'google', email: verified.email };
    }
  }
  const cookies = parseRequestCookies(req);
  const cookieToken = cookies[DEV_SESSION_COOKIE] || '';
  if (cookieToken) {
    const parsed = verifyDeveloperSessionToken(cookieToken);
    if (parsed) return { method: parsed.method, email: parsed.email };
  }
  return null;
}

app.get('/api/developer/ip-blueprint', async (req: Request, res: Response) => {
  const session = await requireDeveloperAuth(req);
  if (!session) {
    res.status(401).json({
      error: 'Acesso restrito exclusivamente aos desenvolvedores autorizados J9 tek — Design & Soluções.',
    });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    masterPrompt: MASTER_COMMAND_PROMPT,
    addressKitPrompt: buildAddressKitMasterPrompt(),
    checkoutFlowPrompt: buildCheckoutFlowMasterPrompt(),
    specSections: TECHNICAL_SPEC_SECTIONS,
    fullSpecText: formatFullTechnicalSpecText(),
    developerDossierMd: DEVELOPER_COMPLETE_DOSSIER_MD,
    saasContractMd: SAAS_HANDOVER_CONTRACT_MD,
  });
});

app.get('/api/developer/diagnostics', async (req: Request, res: Response) => {
  const session = await requireDeveloperAuth(req);
  if (!session) {
    res.status(401).json({ error: 'Sessão de desenvolvedor J9 tek não autorizada.' });
    return;
  }

  const mem = process.memoryUsage();
  const manifest = readStaticAudioManifest();
  const staticEntries = STATIC_ASSISTANT_GUIDANCE_CATALOG.map((item) => {
    const filePath = path.join(STATIC_AUDIO_DIR, `${item.key}.wav`);
    const fileReady = Boolean(manifest.files[item.key] && fs.existsSync(filePath));
    const sizeBytes = fileReady ? fs.statSync(filePath).size : 0;
    return {
      key: item.key,
      ready: fileReady,
      url: manifest.files[item.key] || null,
      sizeKb: Math.round((sizeBytes / 1024) * 10) / 10,
      preview: item.speech.slice(0, 72) + (item.speech.length > 72 ? '...' : ''),
    };
  });

  const now = Date.now();
  const modelCooldowns = TTS_VOICE_MODELS.map((model) => {
    const until = ttsModelCooldownUntilMs.get(model) || 0;
    return {
      model,
      coolingDown: until > now,
      remainingSeconds: until > now ? Math.ceil((until - now) / 1000) : 0,
    };
  });

  res.json({
    brand: 'J9 tek — Design & Soluções',
    authSession: session,
    authorizedEmails: AUTHORIZED_DEVELOPER_EMAILS,
    serverTimeIso: new Date().toISOString(),
    runtime: {
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.round(process.uptime()),
      rssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
      heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
      nodeEnv: process.env.NODE_ENV || 'development',
      port: PORT,
    },
    integrations: {
      hasGeminiApiKey: Boolean(getGeminiClient()),
      hasMercadoPagoToken: Boolean((process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim()),
    },
    caches: {
      gatewayStatusCount: gatewayStatusCache.size,
      usedReceiptE2ECount: usedReceiptE2E.size,
      usedReceiptHashesCount: usedReceiptHashes.size,
      ttsMemoryCacheCount: ttsAudioCache.size,
      ttsInFlightCount: ttsInFlight.size,
    },
    assistantAudio: {
      voiceProfileVersion: TTS_VOICE_PROFILE_VERSION,
      isPrewarmingStaticAudios,
      totalStaticPhrases: staticEntries.length,
      readyStaticPhrases: staticEntries.filter((e) => e.ready).length,
      modelCooldowns,
      staticEntries,
    },
  });
});

app.post('/api/developer/clear-caches', async (req: Request, res: Response) => {
  const hasExplicitAuthHeader = Boolean(
    req.headers.authorization || req.headers['x-developer-firebase-token']
  );
  if (!hasExplicitAuthHeader && String(req.headers['x-requested-with'] || '') !== 'FarofaAuth') {
    res.status(403).json({ error: 'Solicitação inválida.' });
    return;
  }
  const session = await requireDeveloperAuth(req);
  if (!session) {
    res.status(401).json({ error: 'Sessão de desenvolvedor J9 tek não autorizada.' });
    return;
  }

  const { target } = (req.body || {}) as {
    target?: 'tts_cache' | 'tts_cooldowns' | 'all' | 'full_reset';
  };
  const mode = target || 'all';
  if (mode === 'tts_cache' || mode === 'all' || mode === 'full_reset') {
    ttsAudioCache.clear();
  }
  if (mode === 'tts_cooldowns' || mode === 'all' || mode === 'full_reset') {
    ttsModelCooldownUntilMs.clear();
    lastCooldownLoggedUntilMs = 0;
  }
  if (mode === 'full_reset') {
    gatewayStatusCache.clear();
    usedReceiptE2E.clear();
    usedReceiptHashes.clear();
    pendingPixOrdersRegistry.clear();
    webhookVerifiedPixPayments.clear();
    whatsappVerifiedReceipts.clear();
    incomingPixAnnouncements.length = 0;
    incomingPixExternalIds.clear();
  }

  res.json({
    cleared: mode,
    ttsMemoryCacheCount: ttsAudioCache.size,
    pendingPixCleared: mode === 'full_reset',
    timestamp: new Date().toISOString(),
  });
});

// --- WhatsApp Business Cloud API Webhook (Ready for Meta Official Integration) ---
interface WhatsAppOrderReceipt {
  orderCode: string;
  receivedAtMs: number;
  fromPhone: string;
  messageId: string;
}

const whatsappVerifiedReceipts = new Map<string, WhatsAppOrderReceipt>();

function pruneOldWhatsappReceipts(): void {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const [key, val] of whatsappVerifiedReceipts.entries()) {
    if (val.receivedAtMs < cutoff) {
      whatsappVerifiedReceipts.delete(key);
    }
  }
}

app.get('/api/whatsapp/webhook', (req: Request, res: Response) => {
  const mode = String(req.query['hub.mode'] || '');
  const token = String(req.query['hub.verify_token'] || '');
  const challenge = String(req.query['hub.challenge'] || '');
  const expectedToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();

  if (mode === 'subscribe' && expectedToken && safeTimingEqual(token, expectedToken)) {
    res.status(200).send(challenge);
    return;
  }
  res.status(403).send('Forbidden');
});

function verifyOptionalMetaWebhookSignature(req: Request): boolean {
  const appSecret = (process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!appSecret) return true;
  const sigHeader = String(req.headers['x-hub-signature-256'] || '').trim();
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!sigHeader.startsWith('sha256=') || !rawBody) return false;
  const expected =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const a = Buffer.from(sigHeader, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post('/api/whatsapp/webhook', async (req: Request, res: Response) => {
  if (!verifyOptionalMetaWebhookSignature(req)) {
    res.status(401).send('Invalid signature');
    return;
  }
  try {
    pruneOldWhatsappReceipts();
    prunePixWebhookCaches();
    const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const messages = Array.isArray(change?.value?.messages)
          ? change.value.messages
          : [];
        for (const msg of messages) {
          const fromPhone = String(msg?.from || '').slice(0, 32);
          const messageId = String(msg?.id || '').slice(0, 128);
          const textBody = String(
            msg?.text?.body || msg?.image?.caption || msg?.document?.caption || ''
          );
          const match = textBody.match(/#([A-Z0-9-]{3,16})/i);
          if (match) {
            const normalizedCode = match[1].toUpperCase();
            whatsappVerifiedReceipts.set(normalizedCode, {
              orderCode: normalizedCode,
              receivedAtMs: Date.now(),
              fromPhone,
              messageId,
            });
          }

          // Automatic Gemini OCR on WhatsApp image/document PIX receipts
          const msgType = String(msg?.type || '');
          const mediaId =
            msgType === 'image'
              ? String(msg?.image?.id || '')
              : msgType === 'document'
                ? String(msg?.document?.id || '')
                : '';

          if (mediaId) {
            const pendingOrder = resolvePendingPixOrder(match?.[1], fromPhone);
            if (pendingOrder) {
              const media = await downloadMetaWhatsappMediaAsBase64(mediaId);
              if (media) {
                const ocrResult = await analyzePixReceiptWithGemini({
                  dataBase64: media.dataBase64,
                  mimeType: media.mimeType,
                  expectedAmount: pendingOrder.expectedAmount,
                  expectedPixKey: pendingOrder.pixKey,
                  expectedPixHolder: pendingOrder.pixHolder,
                  expectedPixBank: pendingOrder.pixBank,
                  sessionKey: pendingOrder.normalizedCode,
                  requireExactTotal: true,
                });
                if (ocrResult.verified) {
                  recordWebhookPixApproval(
                    pendingOrder.orderId,
                    pendingOrder.orderNumber,
                    ocrResult
                  );
                }
              }
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('WhatsApp webhook parse error:', err);
  }
  res.sendStatus(200);
});

app.get('/api/whatsapp/receipt/:orderNumber', (req: Request, res: Response) => {
  if (!checkPublicApiRateLimit(req, 'wa-receipt-check', 45)) {
    res.status(429).json({
      webhookConfigured: Boolean((process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim()),
      verified: false,
      receivedAtMs: null,
      error: 'Muitas consultas em sequência. Aguarde alguns segundos.',
    });
    return;
  }
  pruneOldWhatsappReceipts();
  const normalized = String(req.params.orderNumber || '')
    .replace(/^#/, '')
    .trim()
    .toUpperCase();
  const receipt = normalized ? whatsappVerifiedReceipts.get(normalized) : undefined;
  res.json({
    webhookConfigured: Boolean((process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim()),
    verified: Boolean(receipt),
    receivedAtMs: receipt?.receivedAtMs ?? null,
  });
});

// --- Dev Vite Middleware / Prod Static Serving ---
const COMPRESSIBLE_MIME_BY_EXT: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const HASHED_ASSET_PATTERN = /-[A-Za-z0-9_-]{8,}\.(?:js|mjs|css|webp|png|jpg|jpeg|svg|woff2?)$/i;

function resolveStaticCacheControl(filePath: string): string {
  const baseName = path.basename(filePath).toLowerCase();
  if (
    baseName.endsWith('.html') ||
    baseName === 'sw.js' ||
    baseName === 'registersw.js' ||
    baseName.startsWith('workbox-')
  ) {
    return 'no-cache';
  }
  if (HASHED_ASSET_PATTERN.test(baseName)) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=604800, stale-while-revalidate=86400';
}

async function startServer() {
  const publicAudioDir = path.resolve(process.cwd(), 'public', 'audio');
  fs.mkdirSync(STATIC_AUDIO_DIR, { recursive: true });
  app.use(
    '/audio',
    express.static(publicAudioDir, {
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader(
          'Cache-Control',
          'public, max-age=604800, stale-while-revalidate=86400'
        );
      },
    })
  );
  app.use('/audio', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Áudio estático ainda não disponível.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // In AI Studio preview (HMR disabled), intercept /@vite/client so Vite 8 never opens a WebSocket
    const NOOP_VITE_CLIENT = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`;
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(NOOP_VITE_CLIENT);
    });

    // In development mode, serve a self-destructing Service Worker at /dev-sw.js and /sw.js
    // so any browser still controlled by a previously installed dev Workbox SW immediately
    // replaces it, purges stale script caches (which caused duplicate React ?v= hashes),
    // unregisters itself, and refreshes controlled tabs cleanly.
    const SELF_DESTRUCT_DEV_SW = `
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {}
    try {
      await self.registration.unregister();
    } catch {}
    try {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        if ('navigate' in client) {
          client.navigate(client.url).catch(() => {});
        }
      }
    } catch {}
  })());
});
`;
    app.get(['/dev-sw.js', '/sw.js'], (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      res.setHeader('Service-Worker-Allowed', '/');
      res.send(SELF_DESTRUCT_DEV_SW);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const gzipCache = new Map<string, { mtimeMs: number; buffer: Buffer }>();
    const MAX_GZIP_CACHE_ENTRIES = 64;

    const getGzippedFile = (filePath: string): Buffer | null => {
      try {
        const stat = fs.statSync(filePath);
        if (!stat.isFile() || stat.size < 1024 || stat.size > 8 * 1024 * 1024) {
          return null;
        }
        const cached = gzipCache.get(filePath);
        if (cached && cached.mtimeMs === stat.mtimeMs) {
          return cached.buffer;
        }
        const raw = fs.readFileSync(filePath);
        const compressed = zlib.gzipSync(raw, { level: zlib.constants.Z_BEST_SPEED });
        if (gzipCache.size >= MAX_GZIP_CACHE_ENTRIES) {
          const oldestKey = gzipCache.keys().next().value;
          if (oldestKey) gzipCache.delete(oldestKey);
        }
        gzipCache.set(filePath, { mtimeMs: stat.mtimeMs, buffer: compressed });
        return compressed;
      } catch {
        return null;
      }
    };

    // Serve gzip-compressed text/JS/CSS/JSON/SVG static build assets with optimal Cache-Control
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (!acceptEncoding.includes('gzip')) {
        next();
        return;
      }

      let decodedPath: string;
      try {
        decodedPath = decodeURIComponent(req.path);
      } catch {
        next();
        return;
      }
      const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
      const ext = path.extname(relativePath).toLowerCase();
      const contentType = COMPRESSIBLE_MIME_BY_EXT[ext];
      if (!contentType) {
        next();
        return;
      }

      const resolvedPath = path.resolve(distDir, relativePath);
      if (resolvedPath !== distDir && !resolvedPath.startsWith(distDir + path.sep)) {
        next();
        return;
      }

      const gzipped = getGzippedFile(resolvedPath);
      if (!gzipped) {
        next();
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', resolveStaticCacheControl(resolvedPath));
      res.setHeader('Content-Length', String(gzipped.length));
      if (req.method === 'HEAD') {
        res.status(200).end();
        return;
      }
      res.status(200).send(gzipped);
    });

    app.use(
      express.static(distDir, {
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
          res.setHeader('Cache-Control', resolveStaticCacheControl(filePath));
        },
      })
    );
    app.get('*', (req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        res.status(404).send('Build não encontrado.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (acceptEncoding.includes('gzip')) {
        const gzipped = getGzippedFile(indexPath);
        if (gzipped) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          res.setHeader('Content-Length', String(gzipped.length));
          res.status(200).send(gzipped);
          return;
        }
      }
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Farofa Suburbana server listening on http://0.0.0.0:${PORT}`);
    setTimeout(() => {
      void prewarmStaticAssistantAudios().then((stats) => {
        if (stats.generated > 0) {
          console.info(
            `Áudios estáticos da Assistente gerados: +${stats.generated} (${stats.total - stats.remaining}/${stats.total} prontos).`
          );
        }
      });
    }, 1500);
  });
}

startServer();

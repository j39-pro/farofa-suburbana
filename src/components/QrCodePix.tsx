import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { BRAND_SEAL_LOGO_URL, PIX_INFO, formatBRL } from '../data/catalog';
import { PixVerificationStatus, StoreSettings } from '../types/order';
import { buildPixBrCode } from '../utils/pixBrCode';
import {
  PixCapabilities,
  PixGatewayCharge,
  PixVerificationResult,
  checkGatewayPixStatus,
  checkUnifiedPixStatus,
  createGatewayPixCharge,
  fetchPixCapabilities,
  fetchWebhookPixUpdates,
  verifyPixReceiptFile,
} from '../services/pixVerificationService';

export interface PixVerificationState {
  pixPaid: boolean;
  pixVerificationStatus?: PixVerificationStatus;
  pixGatewayProvider?: string;
  pixGatewayPaymentId?: string;
  pixEndToEndId?: string;
  pixVerifiedAmount?: number;
  pixVerifiedAtMs?: number;
  pixVerificationMessage?: string;
  pixPayerName?: string;
}

interface QrCodePixProps {
  amount: number;
  storeSettings?: StoreSettings;
  hasPendingDeliveryFee?: boolean;
  customerName?: string;
  sessionKey?: string;
  verificationState?: PixVerificationState;
  onPixVerified?: (result: PixVerificationResult) => void;
}

export const QrCodePix: React.FC<QrCodePixProps> = ({
  amount,
  storeSettings,
  hasPendingDeliveryFee = false,
  customerName = '',
  sessionKey = 'checkout',
  verificationState,
  onPixVerified,
}) => {
  const fileInputId = useId();
  const [copied, setCopied] = useState(false);
  const [copiedBrCode, setCopiedBrCode] = useState(false);
  const [copiedGatewayCode, setCopiedGatewayCode] = useState(false);
  const [staticPixQrUrl, setStaticPixQrUrl] = useState<string>('');
  const [capabilities, setCapabilities] = useState<PixCapabilities>({
    gatewayEnabled: false,
    gatewayProvider: null,
    receiptVerificationEnabled: true,
  });
  const [gatewayCharge, setGatewayCharge] = useState<PixGatewayCharge | null>(null);
  const [generatingGateway, setGeneratingGateway] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [verifyingReceipt, setVerifyingReceipt] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<{
    kind: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isPixDisabledByStore =
    Boolean(storeSettings) &&
    (storeSettings?.pixEnabled === false || !String(storeSettings?.pixKey || '').trim());
  const pixKey = storeSettings ? String(storeSettings.pixKey || '').trim() : PIX_INFO.key;
  const pixHolder = storeSettings
    ? String(storeSettings.pixHolder || '').trim()
    : PIX_INFO.holder;
  const pixBank = storeSettings ? String(storeSettings.pixBank || '').trim() : PIX_INFO.bank;

  // Gera BR Code oficial BACEN (EMVCo + CRC16) direto para a conta Bradesco do titular configurado
  const pixBrCode = useMemo(() => {
    const cleanRef = String(sessionKey || 'FAROFA')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(-18);
    return buildPixBrCode({
      pixKey,
      merchantName: pixHolder,
      merchantCity: 'RIO DE JANEIRO',
      amount: !hasPendingDeliveryFee && amount > 0 ? amount : undefined,
      txid: cleanRef ? `FS${cleanRef}` : 'FAROFASUBURBANA',
      preferPhoneKey: true,
    });
  }, [pixKey, pixHolder, amount, hasPendingDeliveryFee, sessionKey]);

  useEffect(() => {
    if (!pixBrCode.normalizedKey) {
      setStaticPixQrUrl('');
      return;
    }
    let active = true;
    void QRCode.toDataURL(pixBrCode.payload, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#2D1C15',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setStaticPixQrUrl(url);
      })
      .catch(() => {
        if (active) setStaticPixQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [pixBrCode.normalizedKey, pixBrCode.payload]);

  useEffect(() => {
    let active = true;
    fetchPixCapabilities().then((caps) => {
      if (active) setCapabilities(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  const isAmountCovered =
    typeof verificationState?.pixVerifiedAmount !== 'number' ||
    amount <= 0 ||
    verificationState.pixVerifiedAmount + 0.05 >= amount;

  const isVerifiedOk =
    Boolean(verificationState?.pixPaid) &&
    (verificationState?.pixVerificationStatus === 'confirmado_gateway' ||
      verificationState?.pixVerificationStatus === 'confirmado_comprovante' ||
      verificationState?.pixVerificationStatus === 'confirmado_manual') &&
    isAmountCovered;

  const isAmountInsufficientAfterEdit =
    Boolean(verificationState?.pixPaid) && !isAmountCovered;

  const handleCopy = async (value: string, target: 'key' | 'brcode' | 'gateway' = 'key') => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(18);
    }
    if (target === 'gateway') {
      setCopiedGatewayCode(true);
      setTimeout(() => setCopiedGatewayCode(false), 2500);
    } else if (target === 'brcode') {
      setCopiedBrCode(true);
      setTimeout(() => setCopiedBrCode(false), 2500);
    } else {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleGenerateGatewayCharge = async () => {
    if (amount <= 0) {
      setLocalFeedback({
        kind: 'error',
        text: 'O valor do pedido precisa ser maior que R$ 0,00 para gerar cobrança no gateway.',
      });
      return;
    }
    setGeneratingGateway(true);
    setLocalFeedback(null);
    try {
      const charge = await createGatewayPixCharge({
        amount,
        description: `Pedido ${storeSettings?.storeName || 'Farofa Suburbana'}`,
        payerName: customerName,
        externalReference: sessionKey,
      });
      setGatewayCharge(charge);
      setLocalFeedback({
        kind: 'info',
        text: 'QR Code PIX gerado pelo gateway. Aguardando pagamento — verificação automática ativa.',
      });
    } catch (err) {
      setLocalFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Falha ao gerar cobrança PIX no gateway.',
      });
    } finally {
      setGeneratingGateway(false);
    }
  };

  const handleCheckStatus = useCallback(
    async (silent = false) => {
      if (!silent) {
        setCheckingStatus(true);
        setLocalFeedback(null);
      }
      try {
        const paymentId = gatewayCharge?.paymentId || verificationState?.pixGatewayPaymentId;
        if (!paymentId && sessionKey.startsWith('order-')) {
          const rawOrderNumber = sessionKey.slice('order-'.length).trim();
          const webhookUpdates = await fetchWebhookPixUpdates(rawOrderNumber);
          const webhookMatch = webhookUpdates[0];
          if (webhookMatch) {
            const webhookResult: PixVerificationResult = {
              verified: true,
              verificationStatus: 'confirmado_comprovante',
              e2eid: webhookMatch.pixEndToEndId,
              paidAmount: webhookMatch.pixVerifiedAmount,
              verifiedAtMs: webhookMatch.pixVerifiedAtMs,
              message: webhookMatch.pixVerificationMessage,
              payerName: webhookMatch.pixPayerName,
            };
            onPixVerified?.(webhookResult);
            setLocalFeedback({
              kind: 'success',
              text: webhookResult.message,
            });
            return;
          }
        }

        const result = paymentId
          ? await checkGatewayPixStatus(paymentId)
          : await checkUnifiedPixStatus({
              e2eid: verificationState?.pixEndToEndId,
              expectedAmount: amount,
            });

        if (result.verified) {
          onPixVerified?.(result);
          setLocalFeedback({
            kind: 'success',
            text: result.message,
          });
        } else if (!silent) {
          setLocalFeedback({
            kind: result.verificationStatus === 'divergente' ? 'error' : 'info',
            text: result.message,
          });
        }
      } catch (err) {
        if (!silent) {
          setLocalFeedback({
            kind: 'error',
            text: err instanceof Error ? err.message : 'Erro ao consultar status do PIX.',
          });
        }
      } finally {
        if (!silent) setCheckingStatus(false);
      }
    },
    [
      gatewayCharge?.paymentId,
      verificationState?.pixGatewayPaymentId,
      verificationState?.pixEndToEndId,
      sessionKey,
      amount,
      onPixVerified,
    ]
  );

  // Automatic status polling while gateway QR Code is open and unpaid
  useEffect(() => {
    const activePaymentId = gatewayCharge?.paymentId || verificationState?.pixGatewayPaymentId;
    if (!activePaymentId || isVerifiedOk) return;
    const timer = setInterval(() => {
      handleCheckStatus(true);
    }, 4500);
    return () => clearInterval(timer);
  }, [gatewayCharge?.paymentId, verificationState?.pixGatewayPaymentId, isVerifiedOk, handleCheckStatus]);

  const handleReceiptSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setVerifyingReceipt(true);
    setLocalFeedback(null);
    try {
      const result = await verifyPixReceiptFile({
        file,
        expectedAmount: amount,
        hasPendingDeliveryFee,
        expectedPixKey: pixKey,
        expectedPixHolder: pixHolder,
        expectedPixBank: pixBank,
        sessionKey,
      });

      onPixVerified?.(result);
      setLocalFeedback({
        kind: result.verified ? 'success' : 'error',
        text: result.message,
      });
    } catch (err) {
      setLocalFeedback({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao analisar o comprovante PIX. Tente novamente.',
      });
    } finally {
      setVerifyingReceipt(false);
    }
  };

  if (isPixDisabledByStore) {
    return (
      <div className="mt-3 pt-3 border-t border-[#2D1C15]/10">
        <div className="bg-[#F8F2EA] border border-[#2D1C15]/14 rounded-2xl p-3.5 text-xs text-[#4F362B] font-brand-sans leading-relaxed">
          <p className="font-extrabold text-[#2D1C15]">
            Pagamento via PIX temporariamente indisponível
          </p>
          <p className="mt-1">
            A loja desativou o PIX neste momento. Escolha <strong>Dinheiro</strong> ou{' '}
            <strong>Cartão</strong> para continuar seu pedido.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 pt-3 border-t border-[#2D1C15]/10 space-y-3">
      {/* Dados da Chave PIX */}
      <div className="relative overflow-hidden bg-[#FDF7ED] border border-[#2D1C15]/10 rounded-2xl p-3.5 space-y-2 text-xs sm:text-sm font-brand-sans">
        <img
          src={BRAND_SEAL_LOGO_URL}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none select-none absolute -right-5 -bottom-5 w-28 h-28 object-contain opacity-[0.045] grayscale-[15%]"
        />
        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[#6B4D3E] font-semibold">{PIX_INFO.keyLabel}:</span>
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#2D1C15] tracking-wide tabular-nums">{pixKey}</span>
            <button
              type="button"
              onClick={() => handleCopy(pixKey, 'key')}
              className={`min-h-[38px] px-3 py-1 rounded-[8px] font-black text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all duration-200 ${
                copied
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'bg-premium-gold hover:brightness-105 text-[#2D1C15]'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Chave Copiada' : 'Copiar Chave'}</span>
            </button>
          </div>
        </div>
        {copied && (
          <div
            role="status"
            aria-live="polite"
            className="relative z-10 flex items-center gap-1.5 rounded-lg bg-[#EAEFE2] border border-[#3E482A]/25 px-2.5 py-1.5 text-[11px] font-bold text-[#3E482A] animate-fade-slide-up"
          >
            <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.6]" />
            <span>Chave PIX copiada! Agora é só colar no app do seu banco.</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[#6B4D3E] font-semibold">Titular:</span>
          <span className="font-bold text-[#2D1C15] text-right">{pixHolder}</span>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[#6B4D3E] font-semibold">Banco:</span>
          <span className="font-extrabold text-[#465032]">{pixBank}</span>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[#2D1C15]/8">
          <span className="text-[#6B4D3E] font-semibold">
            {hasPendingDeliveryFee ? 'Subtotal atual (itens):' : 'Valor do PIX:'}
          </span>
          <span className="font-black text-[#2D1C15] tabular-nums">{formatBRL(amount)}</span>
        </div>

        {/* QR Code PIX Oficial (BR Code BACEN direto para a conta Bradesco) */}
        {staticPixQrUrl && !isVerifiedOk && (
          <div className="relative z-10 pt-3 mt-1 border-t border-[#2D1C15]/10 flex flex-col sm:flex-row items-center gap-3.5">
            <div className="bg-white rounded-xl p-2 border border-[#2D1C15]/14 shadow-2xs shrink-0">
              <img
                src={staticPixQrUrl}
                alt={`QR Code PIX oficial — ${pixHolder} (${pixBank})`}
                className="w-36 h-36 object-contain block"
              />
            </div>
            <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
              <p className="text-xs font-extrabold text-[#2D1C15] uppercase tracking-wide flex items-center justify-center sm:justify-start gap-1.5">
                <QrCode className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>QR Code PIX · {pixBank}</span>
              </p>
              <p className="text-[11px] text-[#5C4335] leading-snug">
                Aponte a câmera do app do seu banco ou copie o código abaixo. Direciona direto para{' '}
                <strong className="text-[#2D1C15]">{pixHolder}</strong> (chave{' '}
                <span className="font-mono font-semibold">{pixBrCode.normalizedKey}</span>
                {pixBrCode.amountFormatted ? ` · ${formatBRL(amount)}` : ''}).
              </p>
              <button
                type="button"
                onClick={() => handleCopy(pixBrCode.payload, 'brcode')}
                className={`w-full sm:w-auto min-h-[40px] px-4 py-1.5 rounded-[8px] border font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.985] transition-all duration-200 ${
                  copiedBrCode
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-white border-[#2D1C15]/16 hover:bg-[#F5ECDE] text-[#2D1C15]'
                }`}
              >
                {copiedBrCode ? (
                  <Check className="w-3.5 h-3.5 text-[#FAF6EA] stroke-[2.8]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                )}
                <span>
                  {copiedBrCode ? 'PIX Copia e Cola copiado!' : 'Copiar PIX Copia e Cola'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Gateway Charge (Mercado Pago when configured on server) */}
      {capabilities.gatewayEnabled && !isVerifiedOk && (
        <div className="bg-[#F8F1E7] border border-[#2D1C15]/10 rounded-2xl p-3.5 space-y-2.5 font-brand-sans">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15] uppercase">
              <QrCode className="w-4 h-4 text-[#465032]" />
              <span>PIX com Confirmação Automática (Gateway)</span>
            </div>
            {!gatewayCharge && (
              <button
                type="button"
                onClick={handleGenerateGatewayCharge}
                disabled={generatingGateway || amount <= 0}
                className="min-h-[38px] px-3.5 py-1 rounded-[8px] bg-[#465032] hover:brightness-110 disabled:bg-[#E7E2DA] disabled:text-[#7B6E64] text-[#FDF7ED] font-black text-xs flex items-center gap-1.5 shadow-2xs"
              >
                {generatingGateway ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <QrCode className="w-3.5 h-3.5" />
                )}
                <span>{generatingGateway ? 'Gerando...' : 'Gerar QR Code PIX'}</span>
              </button>
            )}
          </div>

          {gatewayCharge && (
            <div className="space-y-2.5">
              {gatewayCharge.qrCodeBase64 && (
                <div className="bg-white rounded-2xl p-3 w-fit mx-auto shadow-xs">
                  <img
                    src={`data:image/png;base64,${gatewayCharge.qrCodeBase64}`}
                    alt="QR Code PIX oficial do gateway"
                    className="w-40 h-40 object-contain"
                  />
                </div>
              )}
              {gatewayCharge.qrCode && (
                <button
                  type="button"
                  onClick={() => handleCopy(gatewayCharge.qrCode, 'gateway')}
                  className={`w-full min-h-[42px] rounded-[8px] border font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.985] transition-all duration-200 ${
                    copiedGatewayCode
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-white border-[#2D1C15]/12 hover:bg-[#FDF7ED] text-[#2D1C15]'
                  }`}
                >
                  {copiedGatewayCode ? (
                    <Check className="w-4 h-4 text-[#FAF6EA] stroke-[2.8]" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#465032]" />
                  )}
                  <span>
                    {copiedGatewayCode ? 'PIX Copia e Cola copiado!' : 'Copiar PIX Copia e Cola'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Status Card + Automatic Receipt Validation */}
      <div
        className={`rounded-2xl border p-3.5 space-y-2.5 font-brand-sans ${
          isVerifiedOk
            ? 'bg-[#EAEFE2] border-[#465032]/30 text-[#2D1C15]'
            : isAmountInsufficientAfterEdit || verificationState?.pixVerificationStatus === 'divergente'
              ? 'bg-red-50 border-red-300 text-red-950'
              : 'bg-[#F8F1E7] border-[#2D1C15]/10 text-[#2D1C15]'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isVerifiedOk ? (
            <CheckCircle2 className="w-5 h-5 text-[#465032] shrink-0 mt-0.5" />
          ) : isAmountInsufficientAfterEdit || verificationState?.pixVerificationStatus === 'divergente' ? (
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-[#465032] shrink-0 mt-0.5" />
          )}

          <div className="text-xs leading-snug space-y-1 flex-1">
            {isVerifiedOk ? (
              <>
                <p className="font-extrabold text-[#465032] uppercase">
                  PIX Confirmado Automaticamente ✓
                </p>
                <p className="text-[#2D1C15]">
                  Pagamento validado na hora — este pedido já será registrado como{' '}
                  <strong>Pagamento Confirmado</strong> (não ficará como aguardando confirmação).
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#465032] pt-0.5">
                  {typeof verificationState?.pixVerifiedAmount === 'number' && (
                    <span>Valor validado: {formatBRL(verificationState.pixVerifiedAmount)}</span>
                  )}
                  {verificationState?.pixEndToEndId && (
                    <span className="font-mono">ID/E2E: {verificationState.pixEndToEndId}</span>
                  )}
                </div>
              </>
            ) : isAmountInsufficientAfterEdit ? (
              <>
                <p className="font-extrabold text-red-800 uppercase">
                  Valor do comprovante abaixo do total atual
                </p>
                <p className="text-red-900">
                  O comprovante validado foi de{' '}
                  <strong>{formatBRL(verificationState?.pixVerifiedAmount || 0)}</strong>, mas o
                  total atual com entrega é <strong>{formatBRL(amount)}</strong>. Envie o
                  comprovante atualizado ou confirme a diferença com a equipe.
                </p>
              </>
            ) : (
              <>
                <p className="font-extrabold text-[#2D1C15] uppercase">
                  Já fez o PIX? Valide na hora para evitar "Aguardando confirmação"
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  Envie o comprovante PIX abaixo para validação automática imediata ou clique em
                  Verificar Status. Se preferir validar depois, o pedido ficará como{' '}
                  <strong className="text-[#2D1C15]">aguardando confirmação</strong>.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Receipt File Input + Verification Actions */}
        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          accept="image/*,application/pdf"
          onChange={handleReceiptSelected}
          className="hidden"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={verifyingReceipt || !capabilities.receiptVerificationEnabled}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-3 py-2 rounded-[8px] bg-[#3E482A] hover:brightness-110 disabled:bg-[#E7E2DA] disabled:text-[#7B6E64] text-[#FAF6EA] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            {verifyingReceipt ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Validando comprovante...</span>
              </>
            ) : isVerifiedOk ? (
              <>
                <FileCheck2 className="w-4 h-4" />
                <span>Trocar comprovante</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Validar Comprovante PIX</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={checkingStatus}
            onClick={() => handleCheckStatus(false)}
            className="min-h-[44px] px-3 py-2 rounded-[8px] bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/18 text-[#2D1C15] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#3E482A] ${checkingStatus ? 'animate-spin' : ''}`} />
            <span>{checkingStatus ? 'Verificando...' : 'Verificar Status PIX'}</span>
          </button>
        </div>

        {localFeedback && (
          <div
            role="status"
            className={`rounded-xl px-3 py-2 text-[11px] font-semibold border ${
              localFeedback.kind === 'success'
                ? 'bg-[#EAEFE2] border-[#465032]/30 text-[#2D1C15]'
                : localFeedback.kind === 'error'
                  ? 'bg-red-100 border-red-300 text-red-900'
                  : 'bg-[#FFFFFF] border-[#2D1C15]/10 text-[#2D1C15]'
            }`}
          >
            {localFeedback.text}
          </div>
        )}
      </div>
    </div>
  );
};

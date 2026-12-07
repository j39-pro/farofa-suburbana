import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { StoreSettings } from '../types/order';
import {
  normalizeWhatsappDigitsForWaMe,
  resolveBrandLogoUrl,
} from '../data/catalog';
import { parsePublicCredentialVerifyParams } from '../utils/credentialAlertsAndVerify';

interface CredentialVerifyScreenProps {
  storeSettings: StoreSettings;
  onGoToStore: () => void;
}

export const CredentialVerifyScreen: React.FC<CredentialVerifyScreenProps> = ({
  storeSettings,
  onGoToStore,
}) => {
  const parsed = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return parsePublicCredentialVerifyParams(window.location.search);
  }, []);

  const brandLogoUrl = resolveBrandLogoUrl(storeSettings.logoUrl);
  const waDigits = normalizeWhatsappDigitsForWaMe(
    storeSettings.whatsappDigits || storeSettings.whatsapp
  );

  const confirmWhatsAppHref = useMemo(() => {
    const label = parsed
      ? `Olá, gostaria de confirmar a credencial funcional de ${parsed.name} (${parsed.jobTitle})${
          parsed.plate ? ` - Placa ${parsed.plate}` : ''
        } · Código ${parsed.code}.`
      : `Olá, gostaria de confirmar uma credencial funcional da ${storeSettings.storeName}.`;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(label)}`;
  }, [parsed, storeSettings.storeName, waDigits]);

  const tierLabel =
    parsed?.tier === 'desenvolvedor'
      ? 'Credencial Técnica Oficial'
      : parsed?.tier === 'admin'
        ? 'Credencial Administrativa Oficial'
        : parsed?.tier === 'entregador'
          ? 'Credencial de Entregador em Serviço'
          : 'Credencial Funcional Oficial';

  return (
    <div className="min-h-dvh bg-[#FBF7F0] text-[#2D1C15] flex flex-col items-center justify-center px-4 py-8 font-brand-sans">
      <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl border border-[#2D1C15]/16 shadow-[0_14px_34px_rgba(45,28,21,0.10)] overflow-hidden">
        {/* Official Espresso Header */}
        <div className="bg-[#2D1C15] px-5 py-4 flex items-center gap-3">
          <div className="w-11 h-11 bg-[#FAF6EA] border border-[#F0B41E] p-1 shrink-0 flex items-center justify-center">
            <img
              src={brandLogoUrl}
              alt={storeSettings.storeName}
              className="w-full h-full object-contain rounded-none"
            />
          </div>
          <div className="min-w-0">
            <p className="font-brand-logo font-black text-[15px] text-[#FAF6EA] tracking-[0.02em] uppercase leading-tight truncate">
              {storeSettings.storeName}
            </p>
            <p className="text-[10px] font-bold text-[#F0B41E] uppercase tracking-widest mt-0.5 truncate">
              Verificação Rápida de Credencial
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="relative p-5 space-y-4 overflow-hidden">
          <img
            src={brandLogoUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 object-contain opacity-[0.06] z-0"
          />
          <div className="relative z-10 space-y-4">
          {!parsed ? (
            <div className="space-y-2 text-center py-4">
              <AlertTriangle className="w-8 h-8 text-[#F0B41E] mx-auto" />
              <h1 className="font-brand-impact text-lg uppercase tracking-wide text-[#2D1C15]">
                QR Code Incompleto
              </h1>
              <p className="text-xs text-[#6B4D3E]">
                Escaneie novamente o QR Code impresso na credencial ou confirme diretamente pelo WhatsApp oficial da loja.
              </p>
            </div>
          ) : (
            <>
              {/* Status Strip */}
              <div
                className={`px-3.5 py-2.5 border flex items-center gap-2.5 ${
                  parsed.revoked
                    ? 'bg-red-50 border-red-400 text-red-900'
                    : parsed.active && parsed.integrityValid
                      ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#2D1C15]'
                      : 'bg-[#FAF6EA] border-[#F0B41E] text-[#2D1C15]'
                }`}
              >
                {parsed.revoked ? (
                  <ShieldAlert className="w-5 h-5 text-red-700 shrink-0" />
                ) : parsed.active && parsed.integrityValid ? (
                  <CheckCircle2 className="w-5 h-5 text-[#3E482A] shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-[#9A6E00] shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider leading-tight">
                    {parsed.revoked
                      ? 'Credencial Revogada — Sem Validade'
                      : parsed.active
                        ? parsed.integrityValid
                          ? 'Vínculo Ativo Verificado'
                          : 'Confirmar Código na Loja'
                        : 'Credencial Inativa'}
                  </p>
                  <p
                    className={`text-[11px] truncate ${
                      parsed.revoked ? 'text-red-800' : 'text-[#6B4D3E]'
                    }`}
                  >
                    {parsed.revoked && parsed.revokedAt
                      ? `Revogada em ${parsed.revokedAt} · ${tierLabel}`
                      : tierLabel}
                  </p>
                </div>
              </div>

              {/* Holder Details (Zero PII — only public operational verification data) */}
              <div className="divide-y divide-[#2D1C15]/8">
                <div className="py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Portador
                  </p>
                  <p className="font-brand-impact text-base sm:text-lg uppercase tracking-[0.02em] text-[#2D1C15] mt-0.5 whitespace-nowrap truncate">
                    {parsed.name}
                  </p>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Função
                    </p>
                    <p className="text-xs font-semibold text-[#3E482A] whitespace-nowrap truncate mt-0.5">
                      {parsed.jobTitle}
                    </p>
                  </div>
                  <BadgeCheck className="w-5 h-5 text-[#3E482A] shrink-0" />
                </div>

                {parsed.plate && (
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Placa do Veículo
                    </span>
                    <span className="text-sm font-mono font-extrabold uppercase text-[#2D1C15]">
                      {parsed.plate}
                    </span>
                  </div>
                )}

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Situação
                  </span>
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider ${
                      parsed.revoked
                        ? 'text-red-700'
                        : parsed.active
                          ? 'text-[#3E482A]'
                          : 'text-red-700'
                    }`}
                  >
                    {parsed.revoked
                      ? 'Revogada'
                      : parsed.active
                        ? 'Ativo em Serviço'
                        : 'Inativo'}
                  </span>
                </div>

                {parsed.revoked && parsed.revokedAt && (
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-700">
                      Data da Revogação
                    </span>
                    <span className="text-xs font-mono font-bold text-red-800">
                      {parsed.revokedAt}
                    </span>
                  </div>
                )}

                {parsed.issuedAt && (
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Emissão
                    </span>
                    <span className="text-xs font-mono font-bold text-[#2D1C15]">
                      {parsed.issuedAt}
                    </span>
                  </div>
                )}

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Código Verificador
                  </span>
                  <span className="text-xs font-mono font-bold text-[#2D1C15]">
                    {parsed.code}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 text-[11px] text-[#6B4D3E] bg-[#FBF7F0] px-3 py-2 border border-[#2D1C15]/10">
                <ShieldCheck className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
                <p>
                  Por segurança e privacidade (LGPD), dados pessoais como RG, CPF e CNH constam exclusivamente no documento impresso portado pelo colaborador.
                </p>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <a
              href={confirmWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-quiet-primary w-full min-h-[46px] px-4 inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider"
            >
              <MessageCircle className="w-4 h-4 text-[#F0B41E] shrink-0" />
              <span>Confirmar no WhatsApp da Loja</span>
            </a>

            <button
              type="button"
              onClick={onGoToStore}
              className="w-full min-h-[44px] px-4 text-xs font-bold uppercase tracking-wider text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Ir para o Cardápio da {storeSettings.storeName}</span>
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};

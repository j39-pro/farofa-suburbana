import React, { useId, useState } from 'react';
import { UserRound } from 'lucide-react';
import { BRAND_SEAL_LOGO_URL, resolveBrandLogoUrl } from '../../data/catalog';
import { HolderSignatureMode, StoreSettings } from '../../types/order';
import {
  resolveDirectorFullName,
  resolveHydratedCnhFields,
  resolveJulioCnpjForHolder,
  resolveOfficialRegistryCode,
  resolveOrderedJobTitlesForHolder,
  resolveCanonicalHolderName,
  shouldShowDetailedCnhBlock,
  shouldShowJ9BrandMark,
} from '../../utils/credentialCnhDefaults';

export type CredentialOrientation = 'horizontal' | 'vertical';

export interface OfficialCredentialCardData {
  id: string;
  name: string;
  email?: string;
  additionalEmails?: string[];
  jobTitle: string;
  additionalJobTitles?: string[];
  isCourier?: boolean;
  credentialTier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  photoUrl?: string;
  rg?: string;
  cpf?: string;
  hasCnh?: boolean;
  cnh?: string;
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
  plate?: string;
  signatureName?: string;
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
  active: boolean;
}

export interface OfficialCredentialCardProps {
  worker: OfficialCredentialCardData;
  storeSettings: StoreSettings;
  verifyQrDataUrl?: string;
  showQrOnCard?: boolean;
  /** ISO/IEC 7810 ID-1 orientation: Horizontal (85:54) or Vertical (54:85) */
  orientation?: CredentialOrientation;
  /** Compact density hint for A4 batch sheets */
  compact?: boolean;
  className?: string;
}

/**
 * Official physical dimensions (ISO/IEC 7810 ID-1 bank card standard):
 * 85.60 mm × 53.98 mm (exact aspect-ratio 85 / 54 ≈ 1.574:1)
 */
export const ISO_ID1_RATIO_HORIZONTAL = '85 / 54';
export const ISO_ID1_RATIO_VERTICAL = '54 / 85';

/**
 * Always resolves to the 100% faithful official Farofa Suburbana circular seal logo.
 */
export function resolveOfficialCredentialLogoUrl(logoUrl?: string): string {
  const resolved = resolveBrandLogoUrl(logoUrl);
  return resolved || BRAND_SEAL_LOGO_URL;
}

function formatCompactStoreAddress(address?: string): string {
  const clean = (address || '').trim();
  if (!clean) return 'Av. Dom Hélder Câmara, 1501 - Jacarezinho - RJ';
  return clean.replace(/,\s*Rio de Janeiro\s*-\s*RJ/i, ' - RJ');
}

function resolveCardComputedFields(
  worker: OfficialCredentialCardData,
  storeSettings: StoreSettings
) {
  const tier =
    worker.credentialTier || (worker.isCourier ? 'entregador' : 'funcionario');
  const canonicalName =
    resolveCanonicalHolderName({
      name: worker.name,
      email: worker.email,
      additionalEmails: worker.additionalEmails,
      tier,
    }) || worker.name;
  const orderedTitles = resolveOrderedJobTitlesForHolder({
    name: canonicalName,
    email: worker.email,
    additionalEmails: worker.additionalEmails,
    jobTitle: worker.jobTitle,
    additionalJobTitles: worker.additionalJobTitles,
    tier,
  });
  const hydratedCnh = resolveHydratedCnhFields({
    ...worker,
    name: canonicalName,
    credentialTier: tier,
  });

  const registryCode = resolveOfficialRegistryCode({
    id: worker.id,
    name: canonicalName,
    email: worker.email,
    additionalEmails: worker.additionalEmails,
    jobTitle: orderedTitles.primaryTitle,
    tier,
    isCourier: Boolean(worker.isCourier),
  });

  const issuedDate =
    worker.credentialIssuedAt?.trim() || new Date().toLocaleDateString('pt-BR');

  const directorName = resolveDirectorFullName(
    worker.signatureName,
    storeSettings.pixHolder,
    storeSettings.storeName
  );

  const effectiveHasCnh =
    worker.hasCnh !== undefined
      ? worker.hasCnh
      : Boolean(
          worker.isCourier ||
            hydratedCnh.cnh.trim() ||
            worker.plate?.trim() ||
            shouldShowDetailedCnhBlock({
              name: canonicalName,
              email: worker.email,
              additionalEmails: worker.additionalEmails,
              tier,
              cnhCategory: hydratedCnh.cnhCategory,
              cnhValidity: hydratedCnh.cnhValidity,
              cnhFirstLicense: hydratedCnh.cnhFirstLicense,
              cnhObservations: hydratedCnh.cnhObservations,
            })
        );

  const statusText = worker.credentialRevoked
    ? 'REVOGADA'
    : worker.active !== false
      ? 'ATIVO EM SERVIÇO'
      : 'INATIVO';

  const hasDrawnSignature =
    worker.holderSignatureMode === 'desenhada' &&
    Boolean(worker.holderSignatureDataUrl);

  const showJ9Mark = shouldShowJ9BrandMark({
    name: canonicalName,
    email: worker.email,
    additionalEmails: worker.additionalEmails,
    tier,
    isCourier: Boolean(worker.isCourier),
  });

  const holderCnpj = resolveJulioCnpjForHolder({
    name: canonicalName,
    email: worker.email,
    additionalEmails: worker.additionalEmails,
    tier,
  });

  const j9FooterLabel =
    showJ9Mark && holderCnpj
      ? `J9 TEK® • CNPJ ${holderCnpj}`
      : holderCnpj
        ? `CNPJ ${holderCnpj}`
        : showJ9Mark
          ? 'J9 TEK® · DESIGN & SOLUÇÕES'
          : '';

  const secondaryLine = orderedTitles.secondaryTitles.join(' - ');

  return {
    tier,
    canonicalName,
    primaryTitle: orderedTitles.primaryTitle,
    secondaryLine,
    hydratedCnh,
    registryCode,
    issuedDate,
    directorName,
    effectiveHasCnh,
    statusText,
    hasDrawnSignature,
    showJ9Mark,
    holderCnpj,
    j9FooterLabel,
    compactAddress: formatCompactStoreAddress(storeSettings.address),
  };
}

/**
 * Official Anti-Tamper Security Watermark Layer (DOM & Print)
 * Combines diagonal security micro-text + centered translucent official circular seal.
 */
const CredentialSecurityWatermark: React.FC<{
  logoSrc: string;
  storeNameUpper: string;
  registryCode: string;
  isVertical: boolean;
}> = ({ logoSrc, storeNameUpper, registryCode, isVertical }) => {
  const rawId = useId();
  const patternId = `cred-wm-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const wmLine = `${storeNameUpper} • OFICIAL • ${registryCode}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden select-none"
    >
      {/* Subtle diagonal repeating security micro-text */}
      <svg
        width="100%"
        height="100%"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id={patternId}
            width={isVertical ? '250' : '290'}
            height={isVertical ? '72' : '78'}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-24)"
          >
            <text
              x="8"
              y="34"
              fill="#4B5A23"
              fillOpacity="0.068"
              fontSize={isVertical ? '10.5' : '11.5'}
              fontWeight="700"
              letterSpacing="1.6"
              fontFamily="Fira Sans Condensed, Fira Sans, Arial, sans-serif"
            >
              {wmLine}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Centered translucent official circular seal watermark */}
      <img
        src={logoSrc}
        alt=""
        referrerPolicy="no-referrer"
        className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.095] ${
          isVertical
            ? 'top-[59%] w-[64cqw] h-[64cqw]'
            : 'top-[56%] w-[41cqw] h-[41cqw]'
        }`}
      />
    </div>
  );
};

/**
 * Official Farofa Suburbana Credential Card — ISO/IEC 7810 ID-1 Standard
 * Physical size: 85.60 mm × 53.98 mm · Exact CSS `aspect-ratio: 85 / 54` (Horizontal)
 * or `54 / 85` (Vertical), scaled fluidly via CSS Container Queries (`cqw`) so
 * hierarchy, proportions, and zero-clipping legibility remain identical from phone
 * preview to A4 bank-card print and HD PNG download.
 */
export const OfficialCredentialCard: React.FC<OfficialCredentialCardProps> = ({
  worker,
  storeSettings,
  verifyQrDataUrl,
  showQrOnCard = false,
  orientation = 'horizontal',
  compact = false,
  className = '',
}) => {
  const [logoSrc, setLogoSrc] = useState<string>(() =>
    resolveOfficialCredentialLogoUrl(storeSettings.logoUrl)
  );
  const resolvedPreferredLogo = resolveOfficialCredentialLogoUrl(storeSettings.logoUrl);
  const activeLogoSrc =
    logoSrc === BRAND_SEAL_LOGO_URL ? BRAND_SEAL_LOGO_URL : resolvedPreferredLogo;

  const computed = resolveCardComputedFields(worker, storeSettings);
  const storeNameUpper = (storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase();

  const observationsText =
    computed.hydratedCnh.cnhObservations.trim() ||
    (computed.effectiveHasCnh
      ? 'Identificação oficial para serviço e entregas autorizadas'
      : 'Colaborador autorizado em serviço · Uso pessoal e intransferível');

  const isVertical = orientation === 'vertical';

  if (isVertical) {
    return (
      <div
        data-iso-orientation="vertical"
        className={`relative w-full overflow-hidden select-none bg-[#FAF6E8] text-[#4A2E1B] border-[2px] border-[#4B5A23] font-credential-doc rounded-[3.5cqw] ${className}`}
        style={{
          aspectRatio: ISO_ID1_RATIO_VERTICAL,
          containerType: 'inline-size',
          backgroundColor: '#FAF6E8',
          color: '#4A2E1B',
        }}
      >
        {/* Top-Left Sweeping Olive Corner Curves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 left-0 z-0 w-[34cqw] h-[16cqw]"
        >
          <path d="M0,0 L165,0 C95,12 38,44 0,92 Z" fill="#4B5A23" />
          <path
            d="M0,92 C42,46 98,16 178,0 L212,0 C122,22 54,60 0,118 Z"
            fill="#8E9D60"
            opacity="0.72"
          />
        </svg>

        {/* Bottom Sweeping Olive Waves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[7.5cqw] z-0"
        >
          <path
            d="M0,12 C140,86 350,94 590,74 C835,54 1030,66 1200,20 L1200,120 L0,120 Z"
            fill="#8E9D60"
            opacity="0.62"
          />
          <path
            d="M0,30 C165,98 380,82 615,82 C855,82 1045,86 1200,32 L1200,120 L0,120 Z"
            fill="#4B5A23"
          />
        </svg>

        {/* Official Anti-Tamper Security Watermark */}
        <CredentialSecurityWatermark
          logoSrc={activeLogoSrc}
          storeNameUpper={storeNameUpper}
          registryCode={computed.registryCode}
          isVertical
        />

        {worker.credentialRevoked && (
          <div className="relative z-20 bg-red-700 text-white text-[2.6cqw] font-credential-condensed font-bold uppercase tracking-[0.06em] text-center py-[1cqw] px-[2cqw]">
            CREDENCIAL REVOGADA
            {worker.credentialRevokedAt ? ` EM ${worker.credentialRevokedAt}` : ''}
          </div>
        )}

        <div className="relative z-10 h-full w-full flex flex-col justify-between px-[4.2cqw] pt-[3.6cqw] pb-[6.4cqw] gap-[2cqw]">
          {/* Top Brand Bar: Official Logo + Brand Wordmark */}
          <div className="flex items-center justify-center gap-[2.8cqw]">
            <div className="w-[18cqw] h-[18cqw] rounded-full bg-[#FAF6E8] overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={activeLogoSrc}
                alt={`Logo oficial ${storeSettings.storeName}`}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (activeLogoSrc !== BRAND_SEAL_LOGO_URL) {
                    setLogoSrc(BRAND_SEAL_LOGO_URL);
                  }
                }}
                className="w-full h-full object-contain block"
              />
            </div>
            <div className="min-w-0 flex-1 text-center">
              <p className="font-brand-logo font-black text-[#384718] uppercase tracking-[0.015em] leading-none text-[5.0cqw] whitespace-nowrap truncate">
                {storeNameUpper}
              </p>
              <svg
                aria-hidden="true"
                viewBox="0 0 380 18"
                preserveAspectRatio="none"
                className="w-full h-[1.8cqw] my-[0.7cqw]"
              >
                <path
                  d="M4,15 C115,1 260,1 376,6 C262,5 120,7 6,17 Z"
                  fill="#4B5A23"
                />
              </svg>
              <p className="font-credential-code font-semibold text-[#4A2E1B] text-[2.45cqw] truncate">
                Reg. {computed.registryCode} • {computed.issuedDate}
              </p>
            </div>
          </div>

          {/* Portrait Photo + Highlighted Name & Role */}
          <div className="flex flex-col items-center text-center gap-[1.4cqw]">
            <div className="w-[33cqw] aspect-[3/3.6] bg-[#FFFFFF] border-[1.6px] border-[#4B5A23] rounded-[2.2cqw] overflow-hidden flex items-center justify-center shrink-0">
              {worker.photoUrl ? (
                <img
                  src={worker.photoUrl}
                  alt={`Foto funcional de ${computed.canonicalName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top block"
                />
              ) : (
                <div className="w-full h-full bg-[#EFE7DC] flex flex-col items-center justify-center text-[#6B4D3E] gap-[1cqw]">
                  <UserRound className="w-[8cqw] h-[8cqw] opacity-60" />
                  <span className="font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[2.4cqw]">
                    Foto 3×4
                  </span>
                </div>
              )}
            </div>

            <div className="w-full min-w-0">
              <p className="font-credential-doc font-bold text-[#4A2E1B] uppercase tracking-[0.03em] leading-tight text-[4.85cqw] truncate">
                {computed.canonicalName}
              </p>
              <p className="font-credential-doc font-semibold text-[#384718] leading-snug text-[3.4cqw] truncate">
                {computed.primaryTitle}
              </p>
              {computed.secondaryLine && (
                <p className="font-credential-doc font-medium text-[#384718] leading-tight text-[2.7cqw] truncate">
                  {computed.secondaryLine}
                </p>
              )}
            </div>
          </div>

          {/* 2x2 Compact Document Grid */}
          <div className="grid grid-cols-2 gap-[1.6cqw]">
            <div className="border border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.5cqw] overflow-hidden">
              <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center text-[2.15cqw] py-[0.5cqw] px-[1cqw] truncate">
                RG (IDENTIDADE)
              </div>
              <div className="text-center font-credential-code font-semibold text-[#4A2E1B] text-[3.1cqw] py-[0.9cqw] px-[1cqw] truncate">
                {worker.rg?.trim() || 'Não informado'}
              </div>
            </div>
            <div className="border border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.5cqw] overflow-hidden">
              <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center text-[2.15cqw] py-[0.5cqw] px-[1cqw] truncate">
                CPF
              </div>
              <div className="text-center font-credential-code font-semibold text-[#4A2E1B] text-[3.1cqw] py-[0.9cqw] px-[1cqw] truncate">
                {worker.cpf?.trim() || 'Não informado'}
              </div>
            </div>
            <div className="border border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.5cqw] overflow-hidden">
              <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center text-[2.15cqw] py-[0.5cqw] px-[1cqw] truncate">
                {computed.effectiveHasCnh ? 'PLACA DO VEÍCULO' : 'EMISSÃO'}
              </div>
              <div className="text-center font-credential-code font-semibold uppercase text-[#4A2E1B] text-[3.1cqw] py-[0.9cqw] px-[1cqw] truncate">
                {computed.effectiveHasCnh
                  ? worker.plate?.trim().toUpperCase() || 'A preencher'
                  : computed.issuedDate}
              </div>
            </div>
            <div className="border border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.5cqw] overflow-hidden">
              <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center text-[2.15cqw] py-[0.5cqw] px-[1cqw] truncate">
                SITUAÇÃO
              </div>
              <div
                className={`text-center font-credential-condensed font-bold uppercase tracking-[0.04em] text-[2.85cqw] py-[0.9cqw] px-[1cqw] truncate ${
                  worker.credentialRevoked ? 'text-red-700' : 'text-[#4A2E1B]'
                }`}
              >
                {computed.statusText}
              </div>
            </div>
          </div>

          {/* CNH / Observations Compact Box */}
          <div className="border border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.6cqw] overflow-hidden">
            <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[2.15cqw] py-[0.55cqw] px-[2cqw] flex items-center justify-between">
              <span>{computed.effectiveHasCnh ? 'DADOS DA CNH' : 'OBSERVAÇÕES'}</span>
              {computed.effectiveHasCnh && computed.hydratedCnh.cnhCategory && (
                <span>CAT. {computed.hydratedCnh.cnhCategory}</span>
              )}
            </div>
            <div className="px-[2.2cqw] py-[1.4cqw] text-[2.45cqw] space-y-[0.6cqw]">
              {computed.effectiveHasCnh ? (
                <>
                  <div className="flex justify-between gap-[1.5cqw]">
                    <span className="font-medium text-[#4A2E1B]">Reg. CNH:</span>
                    <span className="font-credential-code font-semibold truncate">
                      {computed.hydratedCnh.cnh || 'A preencher'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-[1.5cqw]">
                    <span className="font-medium text-[#4A2E1B]">Validade / 1ª Hab.:</span>
                    <span className="font-credential-code font-semibold truncate">
                      {computed.hydratedCnh.cnhValidity || '—'} ·{' '}
                      {computed.hydratedCnh.cnhFirstLicense || '—'}
                    </span>
                  </div>
                  <p className="font-medium text-[#384718] text-center pt-[0.4cqw] border-t border-[#4B5A23]/15 leading-tight line-clamp-2">
                    {observationsText}
                  </p>
                </>
              ) : (
                <p className="font-semibold text-[#4A2E1B] text-center leading-snug line-clamp-3">
                  {observationsText}
                </p>
              )}
            </div>
          </div>

          {/* Footer: Signature + Director + Contact (+ Optional QR) */}
          <div className="flex items-end justify-between gap-[2cqw] pt-[0.6cqw]">
            <div className="min-w-0 flex-1 space-y-[1.2cqw]">
              <div className="flex flex-col items-center">
                <div className="w-full h-[8.5cqw] flex items-end justify-center">
                  {computed.hasDrawnSignature && worker.holderSignatureDataUrl ? (
                    <img
                      src={worker.holderSignatureDataUrl}
                      alt={`Assinatura manuscrita de ${computed.canonicalName}`}
                      className="max-h-full max-w-[90%] object-contain mix-blend-multiply block"
                    />
                  ) : (
                    <span className="sr-only">Espaço para assinatura do portador</span>
                  )}
                </div>
                <div className="w-full border-t border-[#4B5A23] pt-[0.4cqw] text-center">
                  <p className="font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[#384718] text-[2.05cqw] truncate">
                    ASSINATURA DO PORTADOR
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-[1.5cqw] text-[2cqw] leading-tight">
                <div className="min-w-0">
                  <p className="font-semibold text-[#4A2E1B] truncate">
                    {computed.directorName}
                  </p>
                  <p className="font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[#384718]">
                    DIRETOR
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-credential-code font-semibold text-[#4A2E1B]">
                    Loja: {storeSettings.whatsapp}
                  </p>
                  <p className="font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[#384718]">
                    USO PESSOAL
                  </p>
                </div>
              </div>
              {computed.j9FooterLabel && (
                <p className="font-credential-condensed font-semibold uppercase tracking-[0.06em] text-[#384718] text-[1.78cqw] text-center leading-none pt-[0.2cqw] truncate">
                  {computed.j9FooterLabel}
                </p>
              )}
            </div>

            {showQrOnCard && verifyQrDataUrl && (
              <div className="bg-[#FFFFFF] p-[0.8cqw] border border-[#4B5A23]/45 rounded-[1.2cqw] shrink-0">
                <img
                  src={verifyQrDataUrl}
                  alt={`QR de verificação de ${computed.canonicalName}`}
                  className="w-[15cqw] h-[15cqw] object-contain block"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // PRIMARY OFFICIAL LAYOUT: HORIZONTAL ISO/IEC 7810 ID-1 (85:54 · 85.60mm × 53.98mm)
  return (
    <div
      data-iso-orientation="horizontal"
      className={`relative w-full overflow-hidden select-none bg-[#FAF6E8] text-[#4A2E1B] border-[2px] border-[#4B5A23] font-credential-doc ${
        compact ? 'rounded-[2.4cqw]' : 'rounded-[3.2cqw]'
      } ${className}`}
      style={{
        aspectRatio: ISO_ID1_RATIO_HORIZONTAL,
        containerType: 'inline-size',
        backgroundColor: '#FAF6E8',
        color: '#4A2E1B',
      }}
    >
      {/* Top-Left Sweeping Olive Corner Curves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 140"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 left-0 z-0 w-[19cqw] h-[10.5cqw]"
      >
        <path d="M0,0 L165,0 C95,12 38,44 0,92 Z" fill="#4B5A23" />
        <path
          d="M0,92 C42,46 98,16 178,0 L212,0 C122,22 54,60 0,118 Z"
          fill="#8E9D60"
          opacity="0.72"
        />
      </svg>

      {/* Bottom Sweeping Olive Footer Waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[4.8cqw] z-0"
      >
        <path
          d="M0,12 C140,86 350,94 590,74 C835,54 1030,66 1200,20 L1200,120 L0,120 Z"
          fill="#8E9D60"
          opacity="0.62"
        />
        <path
          d="M0,30 C165,98 380,82 615,82 C855,82 1045,86 1200,32 L1200,120 L0,120 Z"
          fill="#4B5A23"
        />
      </svg>

      {/* Official Anti-Tamper Security Watermark */}
      <CredentialSecurityWatermark
        logoSrc={activeLogoSrc}
        storeNameUpper={storeNameUpper}
        registryCode={computed.registryCode}
        isVertical={false}
      />

      {/* Revoked Ribbon if revoked */}
      {worker.credentialRevoked && (
        <div className="absolute top-0 inset-x-0 z-20 bg-red-700 text-white text-[1.45cqw] font-credential-condensed font-bold uppercase tracking-[0.07em] text-center py-[0.45cqw] px-[1.5cqw]">
          CREDENCIAL REVOGADA
          {worker.credentialRevokedAt ? ` EM ${worker.credentialRevokedAt}` : ''} — SEM VALIDADE
        </div>
      )}

      {/* Main Proportional ISO 85:54 Grid Container */}
      <div
        className={`relative z-10 h-full w-full grid grid-rows-[37%_16.5%_25.5%_21%] px-[2.4cqw] pb-[3.8cqw] gap-y-[0.9cqw] ${
          worker.credentialRevoked ? 'pt-[3.6cqw]' : 'pt-[2cqw]'
        }`}
      >
        {/* BAND 1 (37%): 100% Official Seal Logo + 3x4 Portrait Photo + Identity Stack */}
        <div className="grid grid-cols-[20.5%_18.5%_1fr] items-center gap-[1.8cqw] min-h-0">
          {/* 1. 100% Faithful Official Farofa Suburbana Seal Logo */}
          <div className="h-full flex items-center justify-center min-h-0">
            <div className="aspect-square h-full max-h-[21cqw] rounded-full bg-[#FAF6E8] flex items-center justify-center overflow-hidden">
              <img
                src={activeLogoSrc}
                alt={`Logo oficial ${storeSettings.storeName}`}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (activeLogoSrc !== BRAND_SEAL_LOGO_URL) {
                    setLogoSrc(BRAND_SEAL_LOGO_URL);
                  }
                }}
                className="w-full h-full object-contain block"
              />
            </div>
          </div>

          {/* 2. 3x4 Portrait Photo with Olive Rounded Frame */}
          <div className="h-full flex items-center justify-center min-h-0">
            <div className="h-full max-h-[21.4cqw] aspect-[3/3.65] bg-[#FFFFFF] border-[1.5px] border-[#4B5A23] rounded-[1.3cqw] overflow-hidden flex items-center justify-center">
              {worker.photoUrl ? (
                <img
                  src={worker.photoUrl}
                  alt={`Foto funcional de ${computed.canonicalName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top block"
                />
              ) : (
                <div className="w-full h-full bg-[#EFE7DC] flex flex-col items-center justify-center text-[#6B4D3E] gap-[0.5cqw]">
                  <UserRound className="w-[4.5cqw] h-[4.5cqw] opacity-60" />
                  <span className="font-credential-condensed font-semibold uppercase tracking-[0.06em] text-[1.2cqw]">
                    Foto 3×4
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 3. Right Typographic Identity Stack (Prominent Holder Name Hierarchy) */}
          <div className="min-w-0 h-full text-center flex flex-col items-center justify-center">
            <p className="font-brand-logo font-black text-[#384718] uppercase tracking-[0.015em] leading-none whitespace-nowrap truncate max-w-full text-[3.75cqw]">
              {storeNameUpper}
            </p>

            {/* Tapered Olive Swoosh Underline */}
            <svg
              aria-hidden="true"
              viewBox="0 0 380 18"
              preserveAspectRatio="none"
              className="w-[92%] h-[1.15cqw] my-[0.45cqw] shrink-0"
            >
              <path
                d="M4,15 C115,1 260,1 376,6 C262,5 120,7 6,17 Z"
                fill="#4B5A23"
              />
            </svg>

            <p className="font-credential-doc font-bold text-[#4A2E1B] uppercase tracking-[0.03em] leading-[1.08] whitespace-nowrap truncate max-w-full text-[2.95cqw]">
              {computed.canonicalName}
            </p>

            <p className="font-credential-doc font-semibold text-[#384718] leading-tight truncate max-w-full text-[2.05cqw] mt-[0.25cqw]">
              {computed.primaryTitle}
            </p>

            {computed.secondaryLine && (
              <p className="font-credential-doc font-medium text-[#384718] leading-tight truncate max-w-full text-[1.65cqw] mt-[0.1cqw]">
                {computed.secondaryLine}
              </p>
            )}

            <p className="font-credential-code font-medium text-[#4A2E1B] whitespace-nowrap truncate max-w-full text-[1.45cqw] mt-[0.3cqw]">
              Reg. {computed.registryCode} • Emissão {computed.issuedDate}
            </p>
          </div>
        </div>

        {/* BAND 2 (16.5%): Olive-Header Document Cards (4 cols for CNH holders, 3 cols for non-drivers) */}
        <div
          className={`grid h-full min-h-0 gap-[1.15cqw] ${
            computed.effectiveHasCnh ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {/* Card 1: RG */}
          <div className="border-[1.3px] border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.15cqw] overflow-hidden flex flex-col min-h-0">
            <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center truncate px-[0.8cqw] py-[0.38cqw] text-[1.32cqw] leading-none shrink-0">
              RG (IDENTIDADE)
            </div>
            <div className="flex-1 flex items-center justify-center px-[0.8cqw] text-center font-credential-code font-semibold text-[#4A2E1B] truncate text-[1.92cqw] leading-none">
              {worker.rg?.trim() || 'Não informado'}
            </div>
          </div>

          {/* Card 2: CPF */}
          <div className="border-[1.3px] border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.15cqw] overflow-hidden flex flex-col min-h-0">
            <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center truncate px-[0.8cqw] py-[0.38cqw] text-[1.32cqw] leading-none shrink-0">
              CPF
            </div>
            <div className="flex-1 flex items-center justify-center px-[0.8cqw] text-center font-credential-code font-semibold text-[#4A2E1B] truncate text-[1.92cqw] leading-none">
              {worker.cpf?.trim() || 'Não informado'}
            </div>
          </div>

          {/* Card 3: Placa (ONLY for CNH/vehicle holders) */}
          {computed.effectiveHasCnh && (
            <div className="border-[1.3px] border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.15cqw] overflow-hidden flex flex-col min-h-0">
              <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center truncate px-[0.8cqw] py-[0.38cqw] text-[1.32cqw] leading-none shrink-0">
                PLACA DO VEÍCULO
              </div>
              <div
                className={`flex-1 flex items-center justify-center px-[0.8cqw] text-center font-credential-code uppercase truncate text-[1.92cqw] leading-none ${
                  worker.plate?.trim()
                    ? 'font-semibold text-[#4A2E1B]'
                    : 'text-[#8A7060] italic font-medium'
                }`}
              >
                {worker.plate?.trim().toUpperCase() || 'A preencher'}
              </div>
            </div>
          )}

          {/* Card 4: Situação */}
          <div className="border-[1.3px] border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.15cqw] overflow-hidden flex flex-col min-h-0">
            <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] text-center truncate px-[0.8cqw] py-[0.38cqw] text-[1.32cqw] leading-none shrink-0">
              SITUAÇÃO
            </div>
            <div
              className={`flex-1 flex items-center justify-center px-[0.6cqw] text-center font-credential-condensed font-bold uppercase tracking-[0.04em] truncate text-[1.78cqw] leading-none ${
                worker.credentialRevoked ? 'text-red-700' : 'text-[#4A2E1B]'
              }`}
            >
              {computed.statusText}
            </div>
          </div>
        </div>

        {/* BAND 3 (25.5%): 2-Column Olive-Header Detail Boxes (DADOS DA CNH + OBSERVAÇÕES) symmetrically aligned with CPF | PLACA */}
        <div className="grid grid-cols-2 items-stretch gap-[1.15cqw] h-full min-h-0">
          {/* Left Box: DADOS DA CNH (or IDENTIFICAÇÃO FUNCIONAL) */}
          <div className="border-[1.3px] border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.15cqw] overflow-hidden flex flex-col min-h-0">
            <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] px-[1.5cqw] py-[0.4cqw] text-[1.38cqw] leading-none shrink-0">
              {computed.effectiveHasCnh ? 'DADOS DA CNH' : 'IDENTIFICAÇÃO FUNCIONAL'}
            </div>
            <dl className="flex-1 flex flex-col justify-center px-[1.6cqw] py-[0.55cqw] space-y-[0.22cqw] text-[1.52cqw] leading-[1.2]">
              {computed.effectiveHasCnh ? (
                <>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Nº do Registro</dt>
                    <dd
                      className={`font-credential-code text-right truncate ${
                        computed.hydratedCnh.cnh
                          ? 'font-semibold text-[#4A2E1B]'
                          : 'italic text-[#8A7060] font-normal'
                      }`}
                    >
                      {computed.hydratedCnh.cnh || 'A preencher'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Categoria</dt>
                    <dd
                      className={`font-credential-code text-right uppercase truncate ${
                        computed.hydratedCnh.cnhCategory
                          ? 'font-semibold text-[#4A2E1B]'
                          : 'italic text-[#8A7060] font-normal'
                      }`}
                    >
                      {computed.hydratedCnh.cnhCategory || 'A preencher'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Validade</dt>
                    <dd
                      className={`font-credential-code text-right truncate ${
                        computed.hydratedCnh.cnhValidity
                          ? 'font-semibold text-[#4A2E1B]'
                          : 'italic text-[#8A7060] font-normal'
                      }`}
                    >
                      {computed.hydratedCnh.cnhValidity || 'A preencher'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">1ª Habilitação</dt>
                    <dd
                      className={`font-credential-code text-right truncate ${
                        computed.hydratedCnh.cnhFirstLicense
                          ? 'font-semibold text-[#4A2E1B]'
                          : 'italic text-[#8A7060] font-normal'
                      }`}
                    >
                      {computed.hydratedCnh.cnhFirstLicense || 'A preencher'}
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Registro</dt>
                    <dd className="font-credential-code font-semibold text-[#4A2E1B] text-right truncate">
                      {computed.registryCode}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Cargo</dt>
                    <dd className="font-semibold text-[#4A2E1B] text-right truncate">
                      {computed.primaryTitle}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Emissão</dt>
                    <dd className="font-credential-code font-semibold text-[#4A2E1B] text-right truncate">
                      {computed.issuedDate}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-[1cqw]">
                    <dt className="font-medium text-[#4A2E1B] shrink-0">Vínculo</dt>
                    <dd className="font-semibold text-[#384718] text-right truncate">
                      Equipe Oficial
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>

          {/* Right Box: OBSERVAÇÕES */}
          <div className="border-[1.3px] border-[#4B5A23] bg-[#FCF9F0]/84 rounded-[1.15cqw] overflow-hidden flex flex-col min-h-0">
            <div className="bg-[#4B5A23] text-[#FAF6EA] font-credential-condensed font-semibold uppercase tracking-[0.05em] px-[1.5cqw] py-[0.4cqw] text-[1.38cqw] leading-none shrink-0">
              OBSERVAÇÕES
            </div>
            <div className="flex-1 flex items-center justify-center text-center px-[1.8cqw] py-[0.6cqw]">
              <p className="font-semibold text-[#4A2E1B] leading-snug text-balance text-[1.78cqw] line-clamp-3">
                {observationsText}
              </p>
            </div>
          </div>
        </div>

        {/* BAND 4 (21%): Institutional Footer with Director, Signature, Contact & Optional QR */}
        <div
          className={`grid items-center h-full min-h-0 gap-[1.1cqw] ${
            showQrOnCard && verifyQrDataUrl
              ? 'grid-cols-[26%_1px_30%_1px_1fr_auto]'
              : 'grid-cols-[28.5%_1px_34%_1px_1fr]'
          }`}
        >
          {/* Left: Director Name + DIRETOR */}
          <div className="text-center min-w-0 px-[0.4cqw]">
            <p className="font-semibold text-[#4A2E1B] leading-tight truncate text-[1.65cqw]">
              {computed.directorName}
            </p>
            <p className="font-credential-condensed font-semibold uppercase tracking-[0.06em] text-[#384718] leading-tight mt-[0.25cqw] text-[1.48cqw]">
              DIRETOR
            </p>
          </div>

          {/* Divider 1 */}
          <div aria-hidden="true" className="w-[1.5px] h-[76%] bg-[#4B5A23] justify-self-center" />

          {/* Center: Authentic Holder Signature + Olive Rule + ASSINATURA DO PORTADOR */}
          <div className="text-center min-w-0 h-full px-[0.6cqw] flex flex-col items-center justify-end pb-[0.3cqw]">
            <div className="w-full flex-1 max-h-[6.2cqw] flex items-end justify-center min-h-0">
              {computed.hasDrawnSignature && worker.holderSignatureDataUrl ? (
                <img
                  src={worker.holderSignatureDataUrl}
                  alt={`Assinatura manuscrita de ${computed.canonicalName}`}
                  className="max-h-full max-w-[92%] object-contain mix-blend-multiply block"
                />
              ) : (
                <span className="sr-only">
                  Espaço em branco para assinatura à caneta do portador
                </span>
              )}
            </div>
            <div className="w-full border-t-[1.3px] border-[#4B5A23] pt-[0.3cqw]">
              <p className="font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[#384718] whitespace-nowrap truncate text-[1.26cqw] leading-none">
                ASSINATURA DO PORTADOR
              </p>
            </div>
          </div>

          {/* Divider 2 */}
          <div aria-hidden="true" className="w-[1.5px] h-[76%] bg-[#4B5A23] justify-self-center" />

          {/* Right: Institutional Contact Block */}
          <div
            className={`text-center min-w-0 px-[0.4cqw] ${
              computed.j9FooterLabel ? 'space-y-[0.18cqw]' : 'space-y-[0.25cqw]'
            }`}
          >
            <p className="font-credential-condensed font-semibold uppercase tracking-[0.04em] text-[#384718] leading-tight truncate text-[1.16cqw]">
              IDENTIFICAÇÃO EM SERVIÇO • USO PESSOAL
            </p>
            <p className="font-medium text-[#4A2E1B] leading-tight line-clamp-2 text-[1.24cqw]">
              {computed.compactAddress}
            </p>
            <p className="font-credential-code font-semibold text-[#4A2E1B] leading-tight whitespace-nowrap text-[1.52cqw]">
              Loja: {storeSettings.whatsapp}
            </p>
            {computed.j9FooterLabel && (
              <p className="font-credential-condensed font-semibold uppercase tracking-[0.05em] text-[#384718]/85 leading-none whitespace-nowrap truncate text-[0.98cqw]">
                {computed.j9FooterLabel}
              </p>
            )}
          </div>

          {/* Optional Compact QR Code when explicitly toggled on */}
          {showQrOnCard && verifyQrDataUrl && (
            <div className="bg-[#FFFFFF] p-[0.4cqw] border border-[#4B5A23]/45 rounded-[0.7cqw] shrink-0">
              <img
                src={verifyQrDataUrl}
                alt={`QR de verificação de ${computed.canonicalName}`}
                className="w-[7.2cqw] h-[7.2cqw] object-contain block"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * HD ISO/IEC 7810 ID-1 PNG CANVAS EXPORTER
 * Exact 85:54 aspect ratio:
 * - Horizontal: 1700 × 1080 px (1700 / 1080 = 85 / 54 = 1.574074...)
 * - Vertical:   1080 × 1700 px (54 / 85)
 * ============================================================================ */

function loadCanvasImage(src?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  if (!sw || !sh) return;
  const srcRatio = sw / sh;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sWidth = sw;
  let sHeight = sh;
  if (srcRatio > dstRatio) {
    sWidth = sh * dstRatio;
    sx = (sw - sWidth) / 2;
  } else {
    sHeight = sw / dstRatio;
    sy = (sh - sHeight) * 0.25;
  }
  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dw, dh);
}

function drawContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  if (!sw || !sh) return;
  const scale = Math.min(dw / sw, dh / sh);
  const drawW = sw * scale;
  const drawH = sh * scale;
  ctx.drawImage(img, dx + (dw - drawW) / 2, dy + (dh - drawH) / 2, drawW, drawH);
}

function fitTextSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  baselineY: number,
  maxWidth: number,
  startPx: number,
  minPx: number,
  weight: string,
  family: string
) {
  let sizePx = startPx;
  while (sizePx > minPx) {
    ctx.font = `${weight} ${sizePx}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    sizePx -= 1;
  }
  ctx.font = `${weight} ${sizePx}px ${family}`;
  ctx.fillText(text, centerX, baselineY, maxWidth);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        let rest = [current, ...words.slice(i + 1)].join(' ');
        while (rest.length > 3 && ctx.measureText(rest).width > maxWidth) {
          rest = `${rest.slice(0, -4)}...`;
        }
        lines.push(rest);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export async function renderOfficialCredentialToCanvasDataUrl(params: {
  worker: OfficialCredentialCardData;
  storeSettings: StoreSettings;
  verifyQrDataUrl?: string;
  showQrOnCard?: boolean;
  orientation?: CredentialOrientation;
}): Promise<string> {
  const {
    worker,
    storeSettings,
    verifyQrDataUrl,
    showQrOnCard = false,
    orientation = 'horizontal',
  } = params;
  const computed = resolveCardComputedFields(worker, storeSettings);
  const storeNameUpper = (storeSettings.storeName || 'FAROFA SUBURBANA').toUpperCase();

  const isVertical = orientation === 'vertical';
  // Exact ISO/IEC 7810 ID-1 85:54 aspect ratio (1700/1080 === 85/54)
  const width = isVertical ? 1080 : 1700;
  const height = isVertical ? 1700 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Navegador sem suporte à API Canvas 2D.');

  // Official Brand Logo Serif (matches circular seal) + CNH Digital Reference Typography
  const CRED_FONT_BRAND_LOGO = '"Merriweather", "Libre Baskerville", Georgia, "Times New Roman", serif';
  const CRED_FONT_DOC = '"Fira Sans", Arial, sans-serif';
  const CRED_FONT_COND = '"Fira Sans Condensed", "Fira Sans", Arial, sans-serif';

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.ready,
        document.fonts.load('900 64px "Merriweather"'),
        document.fonts.load('700 64px "Merriweather"'),
        document.fonts.load('700 64px "Libre Baskerville"'),
        document.fonts.load('500 32px "Fira Sans"'),
        document.fonts.load('600 32px "Fira Sans"'),
        document.fonts.load('700 32px "Fira Sans"'),
        document.fonts.load('600 28px "Fira Sans Condensed"'),
        document.fonts.load('700 28px "Fira Sans Condensed"'),
      ]);
    } catch {
      // fallback gracefully to Georgia/Arial
    }
  }

  const preferredLogoUrl = resolveOfficialCredentialLogoUrl(storeSettings.logoUrl);
  let logoImg = await loadCanvasImage(preferredLogoUrl);
  if (!logoImg && preferredLogoUrl !== BRAND_SEAL_LOGO_URL) {
    logoImg = await loadCanvasImage(BRAND_SEAL_LOGO_URL);
  }
  const [photoImg, holderSigImg, qrImg] = await Promise.all([
    worker.photoUrl ? loadCanvasImage(worker.photoUrl) : Promise.resolve(null),
    computed.hasDrawnSignature && worker.holderSignatureDataUrl
      ? loadCanvasImage(worker.holderSignatureDataUrl)
      : Promise.resolve(null),
    showQrOnCard && verifyQrDataUrl
      ? loadCanvasImage(verifyQrDataUrl)
      : Promise.resolve(null),
  ]);

  const outerPad = 8;
  const cardX = outerPad;
  const cardY = outerPad;
  const cardW = width - outerPad * 2;
  const cardH = height - outerPad * 2;
  const cardRadius = 42;

  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.clip();

  ctx.fillStyle = '#FAF6E8';
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Top-Left Olive Corner Waves
  ctx.fillStyle = '#4B5A23';
  ctx.beginPath();
  ctx.moveTo(cardX, cardY);
  ctx.lineTo(cardX + (isVertical ? 230 : 195), cardY);
  ctx.bezierCurveTo(cardX + 110, cardY + 20, cardX + 48, cardY + 58, cardX, cardY + 120);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(142, 157, 96, 0.72)';
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 120);
  ctx.bezierCurveTo(cardX + 52, cardY + 60, cardX + 120, cardY + 20, cardX + 205, cardY);
  ctx.lineTo(cardX + 248, cardY);
  ctx.bezierCurveTo(cardX + 142, cardY + 28, cardX + 64, cardY + 78, cardX, cardY + 154);
  ctx.closePath();
  ctx.fill();

  // Bottom Sweeping Olive Footer Waves
  const waveH = isVertical ? 96 : 86;
  ctx.fillStyle = 'rgba(142, 157, 96, 0.62)';
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + cardH - waveH - 22);
  ctx.bezierCurveTo(
    cardX + cardW * 0.14,
    cardY + cardH - 16,
    cardX + cardW * 0.36,
    cardY + cardH - 18,
    cardX + cardW * 0.52,
    cardY + cardH - 36
  );
  ctx.bezierCurveTo(
    cardX + cardW * 0.74,
    cardY + cardH - 58,
    cardX + cardW * 0.89,
    cardY + cardH - 42,
    cardX + cardW,
    cardY + cardH - waveH - 14
  );
  ctx.lineTo(cardX + cardW, cardY + cardH);
  ctx.lineTo(cardX, cardY + cardH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4B5A23';
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + cardH - waveH);
  ctx.bezierCurveTo(
    cardX + cardW * 0.16,
    cardY + cardH - 8,
    cardX + cardW * 0.35,
    cardY + cardH - 34,
    cardX + cardW * 0.54,
    cardY + cardH - 28
  );
  ctx.bezierCurveTo(
    cardX + cardW * 0.76,
    cardY + cardH - 20,
    cardX + cardW * 0.9,
    cardY + cardH - 30,
    cardX + cardW,
    cardY + cardH - waveH + 2
  );
  ctx.lineTo(cardX + cardW, cardY + cardH);
  ctx.lineTo(cardX, cardY + cardH);
  ctx.closePath();
  ctx.fill();

  // Official Anti-Tamper Security Watermark (Diagonal Micro-Text + Centered Translucent Seal)
  ctx.save();
  ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
  ctx.rotate((-24 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(75, 90, 35, 0.068)';
  ctx.font = `700 ${isVertical ? 22 : 24}px ${CRED_FONT_COND}`;
  ctx.textAlign = 'left';
  const wmTileText = `${storeNameUpper}  •  OFICIAL  •  ${computed.registryCode}      `;
  const wmStepX = Math.max(460, ctx.measureText(wmTileText).width);
  const wmStepY = isVertical ? 128 : 134;
  const diagSpan = Math.hypot(cardW, cardH);
  for (let wy = -diagSpan; wy <= diagSpan; wy += wmStepY) {
    const rowShift = Math.round((wy + diagSpan) / wmStepY) % 2 === 0 ? 0 : wmStepX * 0.5;
    for (let wx = -diagSpan - rowShift; wx <= diagSpan; wx += wmStepX) {
      ctx.fillText(wmTileText, wx, wy);
    }
  }
  ctx.restore();

  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.095;
    const wmSealSize = isVertical ? Math.round(cardW * 0.64) : Math.round(cardW * 0.41);
    const wmSealX = cardX + (cardW - wmSealSize) / 2;
    const wmSealY = cardY + Math.round(cardH * (isVertical ? 0.59 : 0.56)) - wmSealSize / 2;
    drawContain(ctx, logoImg, wmSealX, wmSealY, wmSealSize, wmSealSize);
    ctx.restore();
  }

  // Revoked banner if revoked
  if (worker.credentialRevoked) {
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(cardX, cardY, cardW, 44);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 21px ${CRED_FONT_COND}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `CREDENCIAL REVOGADA${worker.credentialRevokedAt ? ` EM ${worker.credentialRevokedAt}` : ''} — SEM VALIDADE`,
      width / 2,
      cardY + 30
    );
    ctx.textAlign = 'left';
  }

  const obsText =
    computed.hydratedCnh.cnhObservations.trim() ||
    (computed.effectiveHasCnh
      ? 'Identificação oficial para serviço e entregas autorizadas'
      : 'Colaborador autorizado em serviço · Uso pessoal e intransferível');

  if (isVertical) {
    // VERTICAL 54:85 (1080 × 1700 px)
    const topY = worker.credentialRevoked ? 68 : 48;
    const logoSize = 200;
    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(54 + logoSize / 2, topY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      drawContain(ctx, logoImg, 54, topY, logoSize, logoSize);
      ctx.restore();
    }

    const brandCx = 640;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#384718';
    fitTextSingleLine(
      ctx,
      storeNameUpper,
      brandCx,
      topY + 86,
      730,
      58,
      34,
      '900',
      CRED_FONT_BRAND_LOGO
    );
    const swX = brandCx - 330;
    const swY = topY + 104;
    ctx.fillStyle = '#4B5A23';
    ctx.beginPath();
    ctx.moveTo(swX, swY + 20);
    ctx.bezierCurveTo(swX + 200, swY, swX + 460, swY, swX + 660, swY + 6);
    ctx.bezierCurveTo(swX + 460, swY + 8, swX + 205, swY + 10, swX + 6, swY + 26);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4A2E1B';
    fitTextSingleLine(
      ctx,
      `Reg. ${computed.registryCode} • Emissão ${computed.issuedDate}`,
      brandCx,
      topY + 162,
      720,
      26,
      18,
      '600',
      CRED_FONT_DOC
    );

    // 3x4 Portrait Centered
    const photoW = 340;
    const photoH = 410;
    const photoX = (width - photoW) / 2;
    const photoY = topY + 225;
    ctx.save();
    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();
    if (photoImg) {
      drawCover(ctx, photoImg, photoX, photoY, photoW, photoH);
    } else {
      ctx.fillStyle = '#EFE7DC';
      ctx.fillRect(photoX, photoY, photoW, photoH);
      ctx.fillStyle = '#6B4D3E';
      ctx.font = `600 28px ${CRED_FONT_COND}`;
      ctx.fillText('FOTO 3×4', width / 2, photoY + photoH / 2 + 10);
    }
    ctx.restore();
    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Name & Roles
    ctx.fillStyle = '#4A2E1B';
    fitTextSingleLine(
      ctx,
      computed.canonicalName.toUpperCase(),
      width / 2,
      photoY + photoH + 64,
      960,
      52,
      30,
      '700',
      CRED_FONT_DOC
    );
    ctx.fillStyle = '#384718';
    fitTextSingleLine(
      ctx,
      computed.primaryTitle,
      width / 2,
      photoY + photoH + 114,
      940,
      36,
      24,
      '600',
      CRED_FONT_DOC
    );
    if (computed.secondaryLine) {
      fitTextSingleLine(
        ctx,
        computed.secondaryLine,
        width / 2,
        photoY + photoH + 156,
        940,
        29,
        20,
        '500',
        CRED_FONT_DOC
      );
    }

    // 2x2 Doc Grid
    const gridY = photoY + photoH + 188;
    const gridCards = [
      { label: 'RG (IDENTIDADE)', value: worker.rg?.trim() || 'Não informado', danger: false },
      { label: 'CPF', value: worker.cpf?.trim() || 'Não informado', danger: false },
      {
        label: computed.effectiveHasCnh ? 'PLACA DO VEÍCULO' : 'EMISSÃO',
        value: computed.effectiveHasCnh
          ? worker.plate?.trim().toUpperCase() || 'A preencher'
          : computed.issuedDate,
        danger: false,
      },
      { label: 'SITUAÇÃO', value: computed.statusText, danger: Boolean(worker.credentialRevoked) },
    ];
    const cellW = 474;
    const cellH = 112;
    const cellGap = 24;
    gridCards.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 54 + col * (cellW + cellGap);
      const cy = gridY + row * (cellH + 18);
      ctx.save();
      drawRoundedRectPath(ctx, cx, cy, cellW, cellH, 16);
      ctx.fillStyle = 'rgba(252, 249, 240, 0.84)';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = '#4B5A23';
      ctx.fillRect(cx, cy, cellW, 42);
      ctx.fillStyle = '#FAF6EA';
      ctx.textAlign = 'center';
      ctx.font = `600 22px ${CRED_FONT_COND}`;
      ctx.fillText(c.label, cx + cellW / 2, cy + 29, cellW - 20);
      ctx.fillStyle = c.danger ? '#B91C1C' : '#4A2E1B';
      fitTextSingleLine(
        ctx,
        c.value,
        cx + cellW / 2,
        cy + 88,
        cellW - 24,
        34,
        20,
        idx === 3 ? '700' : '600',
        idx === 3 ? CRED_FONT_COND : CRED_FONT_DOC
      );
      ctx.restore();
      drawRoundedRectPath(ctx, cx, cy, cellW, cellH, 16);
      ctx.strokeStyle = '#4B5A23';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    });

    // CNH / Observations Box
    const detY = gridY + cellH * 2 + 40;
    const detW = width - 108;
    const detH = 210;
    ctx.save();
    drawRoundedRectPath(ctx, 54, detY, detW, detH, 18);
    ctx.fillStyle = 'rgba(252, 249, 240, 0.84)';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#4B5A23';
    ctx.fillRect(54, detY, detW, 46);
    ctx.fillStyle = '#FAF6EA';
    ctx.textAlign = 'left';
    ctx.font = `600 23px ${CRED_FONT_COND}`;
    ctx.fillText(
      computed.effectiveHasCnh
        ? `DADOS DA CNH${computed.hydratedCnh.cnhCategory ? ` · CAT. ${computed.hydratedCnh.cnhCategory}` : ''}`
        : 'OBSERVAÇÕES',
      78,
      detY + 32
    );
    if (computed.effectiveHasCnh) {
      ctx.fillStyle = '#4A2E1B';
      ctx.font = `600 25px ${CRED_FONT_DOC}`;
      ctx.fillText(`Registro CNH: ${computed.hydratedCnh.cnh || 'A preencher'}`, 78, detY + 90);
      ctx.fillText(
        `Validade: ${computed.hydratedCnh.cnhValidity || '—'}  •  1ª Hab.: ${computed.hydratedCnh.cnhFirstLicense || '—'}`,
        78,
        detY + 132
      );
      ctx.fillStyle = '#384718';
      ctx.font = `600 24px ${CRED_FONT_DOC}`;
      ctx.fillText(obsText, 78, detY + 180, detW - 48);
    } else {
      ctx.fillStyle = '#4A2E1B';
      ctx.textAlign = 'center';
      ctx.font = `600 28px ${CRED_FONT_DOC}`;
      const lines = wrapTextLines(ctx, obsText, detW - 60, 3);
      lines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, detY + 104 + idx * 38);
      });
    }
    ctx.restore();
    drawRoundedRectPath(ctx, 54, detY, detW, detH, 18);
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Footer Signature + Director + Contact
    const footY = detY + detH + (computed.j9FooterLabel ? 14 : 26);
    const sigBoxW = qrImg ? 740 : width - 120;
    const sigX = 60;
    if (holderSigImg) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      drawContain(ctx, holderSigImg, sigX + 60, footY, sigBoxW - 120, 88);
      ctx.restore();
    }
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sigX, footY + 94);
    ctx.lineTo(sigX + sigBoxW, footY + 94);
    ctx.stroke();

    ctx.fillStyle = '#384718';
    ctx.textAlign = 'center';
    ctx.font = `600 22px ${CRED_FONT_COND}`;
    ctx.fillText('ASSINATURA DO PORTADOR', sigX + sigBoxW / 2, footY + 122);

    const row1Y = computed.j9FooterLabel ? footY + 160 : footY + 166;
    const row2Y = computed.j9FooterLabel ? footY + 186 : footY + 194;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4A2E1B';
    ctx.font = `600 24px ${CRED_FONT_DOC}`;
    ctx.fillText(computed.directorName, sigX, row1Y, sigBoxW * 0.56);
    ctx.fillStyle = '#384718';
    ctx.font = `600 21px ${CRED_FONT_COND}`;
    ctx.fillText('DIRETOR', sigX, row2Y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4A2E1B';
    ctx.font = `600 24px ${CRED_FONT_DOC}`;
    ctx.fillText(`Loja: ${storeSettings.whatsapp}`, sigX + sigBoxW, row1Y);
    ctx.fillStyle = '#384718';
    ctx.font = `600 19px ${CRED_FONT_COND}`;
    ctx.fillText('IDENTIFICAÇÃO EM SERVIÇO', sigX + sigBoxW, row2Y);

    if (computed.j9FooterLabel) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#384718';
      fitTextSingleLine(
        ctx,
        computed.j9FooterLabel,
        sigX + sigBoxW / 2,
        footY + 216,
        sigBoxW,
        19,
        13,
        '600',
        CRED_FONT_COND
      );
    }

    if (qrImg) {
      const qrSize = 176;
      const qrX = width - 54 - qrSize;
      const qrY = footY + 16;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 12);
      ctx.fill();
      ctx.strokeStyle = '#4B5A23';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    }
  } else {
    // HORIZONTAL 85:54 (1700 × 1080 px — exact ISO/IEC 7810 ID-1)
    const topY = worker.credentialRevoked ? 62 : 34;

    // Official Circular Seal Logo (100% faithful)
    const logoSize = 350;
    const logoX = 48;
    const logoY = topY + 6;
    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      drawContain(ctx, logoImg, logoX, logoY, logoSize, logoSize);
      ctx.restore();
    }

    // 3x4 Portrait Photo with Rounded Olive Frame
    const photoX = 434;
    const photoY = topY + 4;
    const photoW = 304;
    const photoH = 362;
    ctx.save();
    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();
    if (photoImg) {
      drawCover(ctx, photoImg, photoX, photoY, photoW, photoH);
    } else {
      ctx.fillStyle = '#EFE7DC';
      ctx.fillRect(photoX, photoY, photoW, photoH);
      ctx.fillStyle = '#6B4D3E';
      ctx.font = `600 28px ${CRED_FONT_COND}`;
      ctx.textAlign = 'center';
      ctx.fillText('FOTO 3×4', photoX + photoW / 2, photoY + photoH / 2 + 10);
      ctx.textAlign = 'left';
    }
    ctx.restore();
    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 22);
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Right Identity Typographic Stack
    const rightCenterX = 1218;
    const rightMaxW = 840;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#384718';
    fitTextSingleLine(
      ctx,
      storeNameUpper,
      rightCenterX,
      topY + 78,
      rightMaxW,
      70,
      38,
      '900',
      CRED_FONT_BRAND_LOGO
    );

    const swX = rightCenterX - 388;
    const swY = topY + 94;
    ctx.fillStyle = '#4B5A23';
    ctx.beginPath();
    ctx.moveTo(swX, swY + 26);
    ctx.bezierCurveTo(swX + 240, swY - 2, swX + 530, swY - 2, swX + 776, swY + 8);
    ctx.bezierCurveTo(swX + 535, swY + 8, swX + 250, swY + 12, swX + 8, swY + 34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4A2E1B';
    fitTextSingleLine(
      ctx,
      computed.canonicalName.toUpperCase(),
      rightCenterX,
      topY + 194,
      rightMaxW,
      54,
      30,
      '700',
      CRED_FONT_DOC
    );

    ctx.fillStyle = '#384718';
    fitTextSingleLine(
      ctx,
      computed.primaryTitle,
      rightCenterX,
      topY + 250,
      rightMaxW,
      39,
      24,
      '600',
      CRED_FONT_DOC
    );

    if (computed.secondaryLine) {
      ctx.fillStyle = '#384718';
      fitTextSingleLine(
        ctx,
        computed.secondaryLine,
        rightCenterX,
        topY + 298,
        rightMaxW,
        33,
        20,
        '500',
        CRED_FONT_DOC
      );
    }

    ctx.fillStyle = '#4A2E1B';
    fitTextSingleLine(
      ctx,
      `Reg.  ${computed.registryCode}  •  Emissão  ${computed.issuedDate}`,
      rightCenterX,
      computed.secondaryLine ? topY + 350 : topY + 318,
      rightMaxW,
      29,
      20,
      '500',
      CRED_FONT_DOC
    );

    // Row 1: Document Cards
    const docRowY = 424;
    const docRowH = 142;
    const docHeaderH = 54;
    const contentX = 42;
    const contentW = width - contentX * 2;
    const docGap = 22;

    const docCards: Array<{
      label: string;
      value: string;
      muted?: boolean;
      danger?: boolean;
      condensed?: boolean;
    }> = [
      { label: 'RG (IDENTIDADE)', value: worker.rg?.trim() || 'Não informado' },
      { label: 'CPF', value: worker.cpf?.trim() || 'Não informado' },
    ];
    if (computed.effectiveHasCnh) {
      docCards.push({
        label: 'PLACA DO VEÍCULO',
        value: worker.plate?.trim().toUpperCase() || 'A preencher',
        muted: !worker.plate?.trim(),
      });
    }
    docCards.push({
      label: 'SITUAÇÃO',
      value: computed.statusText,
      danger: Boolean(worker.credentialRevoked),
      condensed: true,
    });

    const cardWidthEach = (contentW - docGap * (docCards.length - 1)) / docCards.length;
    docCards.forEach((item, idx) => {
      const bx = contentX + idx * (cardWidthEach + docGap);
      ctx.save();
      drawRoundedRectPath(ctx, bx, docRowY, cardWidthEach, docRowH, 20);
      ctx.fillStyle = 'rgba(252, 249, 240, 0.84)';
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = '#4B5A23';
      ctx.fillRect(bx, docRowY, cardWidthEach, docHeaderH);

      ctx.fillStyle = '#FAF6EA';
      ctx.textAlign = 'center';
      fitTextSingleLine(
        ctx,
        item.label,
        bx + cardWidthEach / 2,
        docRowY + 36,
        cardWidthEach - 24,
        24,
        16,
        '600',
        CRED_FONT_COND
      );

      ctx.fillStyle = item.danger ? '#B91C1C' : item.muted ? '#8A7060' : '#4A2E1B';
      fitTextSingleLine(
        ctx,
        item.value,
        bx + cardWidthEach / 2,
        docRowY + docHeaderH + 58,
        cardWidthEach - 26,
        38,
        22,
        item.muted ? '500' : item.condensed ? '700' : '600',
        item.condensed ? CRED_FONT_COND : CRED_FONT_DOC
      );
      ctx.restore();

      drawRoundedRectPath(ctx, bx, docRowY, cardWidthEach, docRowH, 20);
      ctx.strokeStyle = '#4B5A23';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Row 2: DADOS DA CNH + OBSERVAÇÕES (symmetrically aligned with CPF | PLACA channel)
    const detailY = 588;
    const detailH = 248;
    const detailGap = docGap;
    const leftBoxW = (contentW - detailGap) / 2;
    const rightBoxW = contentW - detailGap - leftBoxW;
    const detHeaderH = 54;

    // Left Box
    ctx.save();
    drawRoundedRectPath(ctx, contentX, detailY, leftBoxW, detailH, 20);
    ctx.fillStyle = 'rgba(252, 249, 240, 0.84)';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#4B5A23';
    ctx.fillRect(contentX, detailY, leftBoxW, detHeaderH);
    ctx.fillStyle = '#FAF6EA';
    ctx.textAlign = 'left';
    ctx.font = `600 25px ${CRED_FONT_COND}`;
    ctx.fillText(
      computed.effectiveHasCnh ? 'DADOS DA CNH' : 'IDENTIFICAÇÃO FUNCIONAL',
      contentX + 28,
      detailY + 36
    );

    const rows = computed.effectiveHasCnh
      ? [
          { label: 'Nº do Registro', value: computed.hydratedCnh.cnh || 'A preencher' },
          { label: 'Categoria', value: computed.hydratedCnh.cnhCategory || 'A preencher' },
          { label: 'Validade', value: computed.hydratedCnh.cnhValidity || 'A preencher' },
          { label: '1ª Habilitação', value: computed.hydratedCnh.cnhFirstLicense || 'A preencher' },
        ]
      : [
          { label: 'Registro', value: computed.registryCode },
          { label: 'Cargo', value: computed.primaryTitle },
          { label: 'Emissão', value: computed.issuedDate },
          { label: 'Vínculo', value: 'Equipe Oficial' },
        ];

    rows.forEach((row, i) => {
      const ry = detailY + detHeaderH + 42 + i * 44;
      ctx.fillStyle = '#4A2E1B';
      ctx.textAlign = 'left';
      ctx.font = `500 28px ${CRED_FONT_DOC}`;
      ctx.fillText(row.label, contentX + 28, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = row.value === 'A preencher' ? '#8A7060' : '#4A2E1B';
      ctx.font =
        row.value === 'A preencher'
          ? `italic 500 27px ${CRED_FONT_DOC}`
          : `600 29px ${CRED_FONT_DOC}`;
      ctx.fillText(row.value, contentX + leftBoxW - 28, ry, leftBoxW * 0.56);
    });
    ctx.restore();
    drawRoundedRectPath(ctx, contentX, detailY, leftBoxW, detailH, 20);
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Right Box: OBSERVAÇÕES
    const rightBoxX = contentX + leftBoxW + detailGap;
    ctx.save();
    drawRoundedRectPath(ctx, rightBoxX, detailY, rightBoxW, detailH, 20);
    ctx.fillStyle = 'rgba(252, 249, 240, 0.84)';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#4B5A23';
    ctx.fillRect(rightBoxX, detailY, rightBoxW, detHeaderH);
    ctx.fillStyle = '#FAF6EA';
    ctx.textAlign = 'left';
    ctx.font = `600 25px ${CRED_FONT_COND}`;
    ctx.fillText('OBSERVAÇÕES', rightBoxX + 28, detailY + 36);

    ctx.fillStyle = '#4A2E1B';
    ctx.textAlign = 'center';
    ctx.font = `600 35px ${CRED_FONT_DOC}`;
    const obsLines = wrapTextLines(ctx, obsText, rightBoxW - 64, 3);
    const lineHeight = 46;
    const blockStartY =
      detailY +
      detHeaderH +
      (detailH - detHeaderH - obsLines.length * lineHeight) / 2 +
      32;
    obsLines.forEach((line, idx) => {
      ctx.fillText(line, rightBoxX + rightBoxW / 2, blockStartY + idx * lineHeight);
    });
    ctx.restore();
    drawRoundedRectPath(ctx, rightBoxX, detailY, rightBoxW, detailH, 20);
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Footer Band
    const footerTopY = 858;
    const footerMidY = 936;
    const dividerTopY = 868;
    const dividerBottomY = 994;

    const qrReserve = qrImg ? 132 : 0;
    const usableFooterW = contentW - qrReserve;
    const div1X = contentX + Math.round(usableFooterW * 0.305);
    const div2X = contentX + Math.round(usableFooterW * 0.655);

    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(div1X, dividerTopY);
    ctx.lineTo(div1X, dividerBottomY);
    ctx.moveTo(div2X, dividerTopY);
    ctx.lineTo(div2X, dividerBottomY);
    ctx.stroke();

    // Director Block
    const col1Center = contentX + (div1X - contentX) / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4A2E1B';
    fitTextSingleLine(
      ctx,
      computed.directorName,
      col1Center,
      footerMidY - 4,
      div1X - contentX - 24,
      30,
      20,
      '600',
      CRED_FONT_DOC
    );
    ctx.fillStyle = '#384718';
    ctx.font = `600 28px ${CRED_FONT_COND}`;
    ctx.fillText('DIRETOR', col1Center, footerMidY + 34);

    // Signature Block
    const col2Left = div1X + 28;
    const col2Right = div2X - 28;
    const col2Center = (col2Left + col2Right) / 2;
    const sigLineY = 958;
    if (holderSigImg) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      drawContain(ctx, holderSigImg, col2Left + 10, footerTopY - 2, col2Right - col2Left - 20, 96);
      ctx.restore();
    }
    ctx.strokeStyle = '#4B5A23';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(col2Left, sigLineY);
    ctx.lineTo(col2Right, sigLineY);
    ctx.stroke();

    ctx.fillStyle = '#384718';
    fitTextSingleLine(
      ctx,
      'ASSINATURA DO PORTADOR',
      col2Center,
      sigLineY + 32,
      col2Right - col2Left,
      24,
      16,
      '600',
      CRED_FONT_COND
    );

    // Institutional Contact Block
    const col3Left = div2X + 18;
    const col3Right = contentX + usableFooterW - 10;
    const col3Center = (col3Left + col3Right) / 2;
    const col3MaxW = col3Right - col3Left;

    const hasJ9Footer = Boolean(computed.j9FooterLabel);

    ctx.fillStyle = '#384718';
    fitTextSingleLine(
      ctx,
      'IDENTIFICAÇÃO EM SERVIÇO • USO PESSOAL',
      col3Center,
      footerTopY + (hasJ9Footer ? 18 : 26),
      col3MaxW,
      21,
      14,
      '600',
      CRED_FONT_COND
    );

    ctx.fillStyle = '#4A2E1B';
    ctx.font = `500 ${hasJ9Footer ? 21 : 22}px ${CRED_FONT_DOC}`;
    const addrLines = wrapTextLines(ctx, computed.compactAddress, col3MaxW, 2);
    addrLines.forEach((line, idx) => {
      ctx.fillText(
        line,
        col3Center,
        footerTopY + (hasJ9Footer ? 46 : 58) + idx * (hasJ9Footer ? 24 : 27),
        col3MaxW
      );
    });

    ctx.fillStyle = '#4A2E1B';
    fitTextSingleLine(
      ctx,
      `Loja: ${storeSettings.whatsapp}`,
      col3Center,
      footerTopY + (hasJ9Footer ? 105 : 124),
      col3MaxW,
      hasJ9Footer ? 26 : 28,
      18,
      '600',
      CRED_FONT_DOC
    );

    if (computed.j9FooterLabel) {
      ctx.fillStyle = '#384718';
      fitTextSingleLine(
        ctx,
        computed.j9FooterLabel,
        col3Center,
        footerTopY + 131,
        col3MaxW,
        18,
        12,
        '600',
        CRED_FONT_COND
      );
    }

    if (qrImg) {
      const qrSize = 114;
      const qrX = width - contentX - qrSize;
      const qrY = footerTopY + 12;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 10);
      ctx.fill();
      ctx.strokeStyle = '#4B5A23';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    }
  }

  ctx.restore();

  // Crisp Outer Olive Border
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.strokeStyle = '#4B5A23';
  ctx.lineWidth = 5;
  ctx.stroke();

  const pngDataUrl = canvas.toDataURL('image/png', 1.0);
  canvas.width = 0;
  canvas.height = 0;
  return pngDataUrl;
}

export default OfficialCredentialCard;

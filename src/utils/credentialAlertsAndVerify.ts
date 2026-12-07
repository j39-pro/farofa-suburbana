import { getBrandBasePath, getShareableOrigin } from './appRoutes';

export type CnhValidityStatus = 'ok' | 'expiring_soon' | 'expired' | 'missing';

export interface CnhValidityEvaluation {
  status: CnhValidityStatus;
  daysRemaining: number | null;
  label: string;
}

/**
 * Parses Brazilian DD/MM/AAAA or ISO YYYY-MM-DD date strings into a local midnight Date.
 */
export function parseBrOrIsoDate(raw?: string | null): Date | null {
  const clean = (raw || '').trim();
  if (!clean) return null;

  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(clean);
  if (brMatch) {
    const day = Number(brMatch[1]);
    const month = Number(brMatch[2]);
    const year = Number(brMatch[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(year, month - 1, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d;
    }
    return null;
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const d = new Date(year, month - 1, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d;
    }
  }

  return null;
}

export function evaluateCnhValidity(
  validity?: string | null,
  warningDays = 60
): CnhValidityEvaluation {
  const parsed = parseBrOrIsoDate(validity);
  if (!parsed) {
    return {
      status: 'missing',
      daysRemaining: null,
      label: '',
    };
  }

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = parsed.getTime() - todayMidnight.getTime();
  const daysRemaining = Math.round(diffMs / 86_400_000);

  if (daysRemaining < 0) {
    const absDays = Math.abs(daysRemaining);
    return {
      status: 'expired',
      daysRemaining,
      label:
        absDays === 1
          ? 'CNH vencida há 1 dia'
          : `CNH vencida há ${absDays} dias`,
    };
  }

  if (daysRemaining <= warningDays) {
    return {
      status: 'expiring_soon',
      daysRemaining,
      label:
        daysRemaining === 0
          ? 'CNH vence hoje'
          : daysRemaining === 1
            ? 'CNH vence amanhã'
            : `CNH vence em ${daysRemaining} dias`,
    };
  }

  return {
    status: 'ok',
    daysRemaining,
    label: `CNH válida (${validity?.trim()})`,
  };
}

export interface CredentialCompletenessResult {
  complete: boolean;
  missing: string[];
  tooltip: string;
}

/**
 * Resolves the primary identification document:
 * Default display order follows RG → CPF → CNH, so CNH or CPF only appear
 * ahead of RG when explicitly selected as primary (or when RG is blank).
 */
export function resolvePrimaryIdDocument(params: {
  hasCnh?: boolean;
  cnh?: string;
  cpf?: string;
  rg?: string;
  preferred?: 'rg' | 'cpf' | 'cnh';
}): { type: 'CNH' | 'CPF' | 'RG'; value: string; label: string } | null {
  const cleanRg = (params.rg || '').trim();
  const cleanCpf = (params.cpf || '').trim();
  const cleanCnh = params.hasCnh === false ? '' : (params.cnh || '').trim();

  if (params.preferred === 'cnh' && cleanCnh) {
    return { type: 'CNH', value: cleanCnh, label: `CNH ${cleanCnh}` };
  }
  if (params.preferred === 'cpf' && cleanCpf) {
    return { type: 'CPF', value: cleanCpf, label: `CPF ${cleanCpf}` };
  }
  if (cleanRg) {
    return { type: 'RG', value: cleanRg, label: `RG ${cleanRg}` };
  }
  if (cleanCpf) {
    return { type: 'CPF', value: cleanCpf, label: `CPF ${cleanCpf}` };
  }
  if (cleanCnh) {
    return { type: 'CNH', value: cleanCnh, label: `CNH ${cleanCnh}` };
  }
  return null;
}

export function evaluateCredentialCompleteness(params: {
  photoUrl?: string;
  email?: string;
  cpf?: string;
  rg?: string;
  plate?: string;
  cnh?: string;
  cnhValidity?: string;
  isCourier?: boolean;
  hasCnh?: boolean;
}): CredentialCompletenessResult {
  const missing: string[] = [];
  if (!params.photoUrl?.trim()) missing.push('Foto 3×4');

  const hasAnyPrimaryDoc = Boolean(
    params.cpf?.trim() ||
      params.rg?.trim() ||
      (params.hasCnh !== false && params.cnh?.trim())
  );
  if (!hasAnyPrimaryDoc) {
    missing.push('Documento');
  }

  const requiresCnh =
    params.hasCnh === true || (params.hasCnh === undefined && params.isCourier === true);

  if (requiresCnh) {
    if (!params.cnh?.trim()) missing.push('CNH');
    if (!params.cnhValidity?.trim()) missing.push('Validade CNH');
    if (params.isCourier && !params.plate?.trim()) missing.push('Placa');
  }

  return {
    complete: missing.length === 0,
    missing,
    tooltip:
      missing.length > 0
        ? `Pendências para credencial: ${missing.join(', ')}`
        : 'Cadastro completo para credencial',
  };
}

export interface PublicCredentialVerifyPayload {
  name: string;
  jobTitle: string;
  plate?: string;
  issuedAt?: string;
  active: boolean;
  revoked?: boolean;
  revokedAt?: string;
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  storeName?: string;
}

export interface ParsedCredentialVerifyData extends PublicCredentialVerifyPayload {
  code: string;
  integrityValid: boolean;
}

function computeVerificationCode(
  name: string,
  jobTitle: string,
  plate: string,
  issuedAt: string,
  active: boolean,
  revoked = false,
  revokedAt = ''
): string {
  const baseSeed = `FS-CRED-V1|${name.trim().toUpperCase()}|${jobTitle.trim().toUpperCase()}|${plate.trim().toUpperCase()}|${issuedAt.trim()}|${active ? '1' : '0'}`;
  const seed = revoked ? `${baseSeed}|REV:${revokedAt.trim()}` : baseSeed;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
}

/**
 * Generates a zero-PII public verification URL embedded in the credential QR Code.
 * Contains ONLY Name, Role, optional Plate, Issue Date, Status/Revocation, Tier, and Integrity Code.
 * Never exposes RG, CPF, CNH, E-mail, or personal phone.
 */
export function buildPublicCredentialVerifyUrl(
  payload: PublicCredentialVerifyPayload
): string {
  const origin = getShareableOrigin();
  let host = '';
  try {
    host = new URL(origin).hostname;
  } catch {
    host = '';
  }
  const base = getBrandBasePath(host);
  const cleanName = payload.name.trim().slice(0, 80);
  const cleanJob = payload.jobTitle.trim().slice(0, 60);
  const cleanPlate = (payload.plate || '').trim().toUpperCase().slice(0, 16);
  const cleanIssued = (payload.issuedAt || '').trim().slice(0, 16);
  const cleanTier = payload.tier || 'funcionario';
  const isRevoked = Boolean(payload.revoked);
  const cleanRevokedAt = isRevoked ? (payload.revokedAt || '').trim().slice(0, 20) : '';
  const effectiveActive = payload.active && !isRevoked;

  const code = computeVerificationCode(
    cleanName,
    cleanJob,
    cleanPlate,
    cleanIssued,
    effectiveActive,
    isRevoked,
    cleanRevokedAt
  );

  const query = new URLSearchParams();
  query.set('n', cleanName);
  query.set('c', cleanJob);
  if (cleanPlate) query.set('p', cleanPlate);
  if (cleanIssued) query.set('e', cleanIssued);
  query.set('s', effectiveActive ? '1' : '0');
  if (isRevoked) {
    query.set('r', '1');
    if (cleanRevokedAt) query.set('rd', cleanRevokedAt);
  }
  query.set('t', cleanTier);
  query.set('k', code);

  return `${origin}${base}/verificar-credencial?${query.toString()}`;
}

export function parsePublicCredentialVerifyParams(
  search: string
): ParsedCredentialVerifyData | null {
  const params = new URLSearchParams(search);
  const name = (params.get('n') || '').trim().slice(0, 80);
  const jobTitle = (params.get('c') || '').trim().slice(0, 60);
  if (!name || !jobTitle) return null;

  const plate = (params.get('p') || '').trim().toUpperCase().slice(0, 16);
  const issuedAt = (params.get('e') || '').trim().slice(0, 16);
  const revoked = params.get('r') === '1';
  const revokedAt = (params.get('rd') || '').trim().slice(0, 20);
  const active = !revoked && params.get('s') !== '0';
  const rawTier = params.get('t') || 'funcionario';
  const tier: PublicCredentialVerifyPayload['tier'] =
    rawTier === 'entregador' ||
    rawTier === 'admin' ||
    rawTier === 'desenvolvedor'
      ? rawTier
      : 'funcionario';
  const code = (params.get('k') || '').trim().toUpperCase().slice(0, 12);

  const expected = computeVerificationCode(
    name,
    jobTitle,
    plate,
    issuedAt,
    active,
    revoked,
    revokedAt
  );

  return {
    name,
    jobTitle,
    plate: plate || undefined,
    issuedAt: issuedAt || undefined,
    active,
    revoked,
    revokedAt: revokedAt || undefined,
    tier,
    code: code || expected,
    integrityValid: Boolean(code) && code === expected,
  };
}

import { AUTHORIZED_DEVELOPER_EMAILS, DEVELOPER_CNPJ } from '../data/developer';
import { OWNER_PRIMARY_EMAIL } from '../data/catalog';

export const OFFICIAL_DIRECTOR_NAME = 'Walter Lopes Viana Junior';
export const OFFICIAL_JULIO_NAME = 'Julio Cesar Araujo Miceli';
export const OFFICIAL_ALAN_NAME = 'Alan';

export const JULIO_CANONICAL_TITLES = [
  'Arquiteto de Produtos e Serviços',
  'ADM',
  'Motociclista',
] as const;

export const WALTER_CANONICAL_TITLES = ['Diretor', 'ADM'] as const;

export interface StructuredCnhData {
  cnh: string;
  cnhCategory: string;
  cnhValidity: string;
  cnhFirstLicense: string;
  cnhObservations: string;
}

/**
 * Dados oficiais da CNH do Júlio (preenchidos automaticamente enquanto não
 * forem sobrescritos manualmente).
 */
export const JULIO_OFFICIAL_CNH: StructuredCnhData = {
  cnh: '9159014220',
  cnhCategory: 'AB',
  cnhValidity: '01/12/2034',
  cnhFirstLicense: '07/11/2025',
  cnhObservations: 'Apto para Transporte Remunerado ao veículo',
};

function normalizeToken(value?: string | null): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeJobTitleList(
  primaryTitle?: string | null,
  additionalTitles?: string[] | null
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const pushClean = (val?: string | null) => {
    const clean = (val || '').trim().slice(0, 80);
    if (!clean) return;
    const key = normalizeToken(clean);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };
  pushClean(primaryTitle);
  if (Array.isArray(additionalTitles)) {
    additionalTitles.forEach(pushClean);
  }
  return out.slice(0, 7);
}

/**
 * Garante que o nome completo do Diretor ("Walter Lopes Viana Junior") nunca
 * apareça truncado como "Walter Lopes Viana" por registros antigos ou fallback.
 */
export function resolveDirectorFullName(
  signatureName?: string,
  pixHolder?: string,
  storeName?: string
): string {
  const candidate =
    signatureName?.trim() || pixHolder?.trim() || OFFICIAL_DIRECTOR_NAME;
  const norm = normalizeToken(candidate);
  if (norm === 'walter lopes viana' || norm === 'walter lopes') {
    return OFFICIAL_DIRECTOR_NAME;
  }
  return candidate || storeName?.trim() || OFFICIAL_DIRECTOR_NAME;
}

/**
 * Reconhece que "Julio Miceli", "Julio Araujo" e "Julio Cesar Araujo Miceli"
 * (assim como seus e-mails oficiais) correspondem à MESMA pessoa / usuário.
 */
export function isJulioCredentialHolder(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
}): boolean {
  if (params.tier === 'desenvolvedor') return true;
  const emailsToCheck = [params.email, ...(params.additionalEmails || [])];
  for (const em of emailsToCheck) {
    const emailNorm = normalizeToken(em);
    if (
      emailNorm &&
      AUTHORIZED_DEVELOPER_EMAILS.some((e) => e.toLowerCase() === emailNorm)
    ) {
      return true;
    }
  }
  const nameNorm = normalizeToken(params.name);
  if (!nameNorm) return false;
  return (
    nameNorm === 'julio' ||
    nameNorm === 'julio miceli' ||
    nameNorm === 'julio araujo' ||
    nameNorm === 'julio cesar araujo miceli' ||
    nameNorm === 'julio cesar miceli' ||
    nameNorm === 'julio cesar araujo' ||
    /\bjulio\b.*\b(miceli|araujo)\b/.test(nameNorm) ||
    /\bjulio\b/.test(nameNorm)
  );
}

/**
 * Exibe o registro discreto da marca "J9 Soluções®" apenas nas credenciais
 * administrativas ou técnicas de Julio Cesar Araujo Miceli, separado do cargo.
 */
export function shouldShowJ9BrandMark(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  isCourier?: boolean;
}): boolean {
  if (isJulioCredentialHolder(params)) {
    return params.tier === 'admin' || params.tier === 'desenvolvedor' || !params.isCourier;
  }
  return false;
}

/**
 * Retorna o CNPJ oficial (62.771.846/0001-82) exclusivamente para as
 * credenciais pertencentes a Julio Cesar Araujo Miceli.
 */
export function resolveJulioCnpjForHolder(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
}): string {
  return isJulioCredentialHolder(params) ? DEVELOPER_CNPJ : '';
}

export function isWalterCredentialHolder(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
}): boolean {
  const emailsToCheck = [params.email, ...(params.additionalEmails || [])];
  for (const em of emailsToCheck) {
    const emailNorm = normalizeToken(em);
    if (emailNorm && emailNorm === OWNER_PRIMARY_EMAIL.toLowerCase()) {
      return true;
    }
  }
  const nameNorm = normalizeToken(params.name);
  return /\bwalter\b/.test(nameNorm);
}

export function isAlanCredentialHolder(params: {
  name?: string;
}): boolean {
  const nameNorm = normalizeToken(params.name);
  return /\ballan\b|\balan\b/.test(nameNorm);
}

export function isWalterOrAllanCredentialHolder(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
}): boolean {
  if (isWalterCredentialHolder(params)) {
    return true;
  }
  return isAlanCredentialHolder({ name: params.name });
}

/**
 * Hierarquia institucional oficial para ordenação consistente nos painéis ADM e DEV:
 * 1. Direção / Proprietário ADM (Walter Lopes Viana Junior — FS01)
 * 2. Arquitetura de Produtos & Sistemas / ADM (Julio Cesar Araujo Miceli — FS09)
 * 3. Demais Administradores
 * 4. Equipe Operacional / Cozinha / Atendimento (Almeirinda FS02, Fábio FS04, demais)
 * 5. Entregadores / Motociclistas (Alan FS03, demais)
 */
export function resolvePersonHierarchyRank(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  role?: 'admin' | 'funcionario';
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  jobTitle?: string;
  additionalJobTitles?: string[];
  isCourier?: boolean;
}): number {
  if (
    isWalterCredentialHolder({
      name: params.name,
      email: params.email,
      additionalEmails: params.additionalEmails,
    })
  ) {
    return 10;
  }
  if (
    isJulioCredentialHolder({
      name: params.name,
      email: params.email,
      additionalEmails: params.additionalEmails,
      tier: params.tier,
    })
  ) {
    return 20;
  }
  if (params.role === 'admin' || params.tier === 'admin' || params.tier === 'desenvolvedor') {
    return 30;
  }
  const nameNorm = normalizeToken(params.name);
  if (/\balmeirinda\b/.test(nameNorm)) {
    return 35;
  }
  const allTitles = [params.jobTitle, ...(params.additionalJobTitles || [])]
    .map((t) => normalizeToken(t))
    .join(' ');
  const isCourierRole =
    params.tier === 'entregador' ||
    Boolean(params.isCourier) ||
    /\bentregador\b|\bmotoboy\b|\bmotociclista\b/.test(allTitles);
  if (isCourierRole) {
    return isAlanCredentialHolder({ name: params.name }) ? 50 : 55;
  }
  return 40;
}

/**
 * Unifica aliases conhecidos para o nome canônico completo
 * (Julio Miceli / Julio Araujo -> Julio Cesar Araujo Miceli;
 * Walter Lopes Viana -> Walter Lopes Viana Junior).
 */
export function resolveCanonicalHolderName(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
}): string {
  const clean = (params.name || '').trim();
  const norm = normalizeToken(clean);
  if (
    isJulioCredentialHolder(params) &&
    (!clean ||
      norm === 'julio' ||
      norm === 'julio miceli' ||
      norm === 'julio araujo' ||
      norm === 'julio cesar' ||
      norm === 'julio cesar araujo' ||
      norm === 'julio cesar miceli' ||
      norm === 'julio cesar araujo miceli')
  ) {
    return OFFICIAL_JULIO_NAME;
  }
  if (
    isWalterCredentialHolder(params) &&
    (!clean ||
      norm === 'walter' ||
      norm === 'walter lopes' ||
      norm === 'walter lopes viana' ||
      norm === 'walter lopes viana junior')
  ) {
    return OFFICIAL_DIRECTOR_NAME;
  }
  return clean;
}

/**
 * Retorna a hierarquia tipográfica ordenada das funções/cargos do portador:
 * - Julio Cesar Araujo Miceli: 1º "Arquiteto de Produtos e Serviços", seguido de "ADM", "Motociclista" (+ extras).
 * - Walter Lopes Viana Junior: 1º "Diretor", seguido de "ADM" (+ extras).
 * - Demais envolvidos: função principal + funções adicionais na ordem cadastrada.
 */
export function resolveOrderedJobTitlesForHolder(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  jobTitle?: string;
  additionalJobTitles?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
}): {
  primaryTitle: string;
  secondaryTitles: string[];
  allTitles: string[];
} {
  const rawPrimary = (params.jobTitle || '').trim();
  const rawPrimaryNorm = normalizeToken(rawPrimary);
  const rawExtras = Array.isArray(params.additionalJobTitles)
    ? params.additionalJobTitles
    : [];

  if (isWalterCredentialHolder(params)) {
    const isLegacyWalterTitle =
      !rawPrimary ||
      rawPrimaryNorm === 'proprietario adm' ||
      rawPrimaryNorm === 'administrador' ||
      rawPrimaryNorm === 'admin' ||
      rawPrimaryNorm === 'dono' ||
      rawPrimaryNorm === 'dono da loja' ||
      rawPrimaryNorm === 'diretor';

    const primaryTitle = isLegacyWalterTitle ? 'Diretor' : rawPrimary;
    const merged = normalizeJobTitleList(primaryTitle, [
      ...(isLegacyWalterTitle ? ['ADM'] : ['Diretor', 'ADM']),
      ...rawExtras,
    ]);
    return {
      primaryTitle: merged[0] || 'Diretor',
      secondaryTitles: merged.slice(1),
      allTitles: merged,
    };
  }

  if (isJulioCredentialHolder(params)) {
    const isLegacyJulioTitle =
      !rawPrimary ||
      /\bj9\b/.test(rawPrimaryNorm) ||
      rawPrimaryNorm === 'administrador' ||
      rawPrimaryNorm === 'admin' ||
      rawPrimaryNorm === 'adm' ||
      rawPrimaryNorm === 'entregador' ||
      rawPrimaryNorm === 'entregador motociclista' ||
      rawPrimaryNorm === 'motociclista' ||
      rawPrimaryNorm === 'arquiteto & administrador' ||
      rawPrimaryNorm === 'arquiteto de produto & sistemas' ||
      rawPrimaryNorm === 'arquiteto de produtos & sistemas' ||
      rawPrimaryNorm === 'arquiteto de produtos e servicos';

    const primaryTitle = isLegacyJulioTitle
      ? 'Arquiteto de Produtos e Serviços'
      : rawPrimary;
    const filteredExtras = rawExtras.filter((t) => {
      const n = normalizeToken(t);
      return (
        n !== 'entregador motociclista' &&
        n !== 'arquiteto de produtos & sistemas' &&
        n !== 'arquiteto de produto & sistemas'
      );
    });
    const merged = normalizeJobTitleList(primaryTitle, [
      'ADM',
      'Motociclista',
      ...filteredExtras,
    ]);
    return {
      primaryTitle: merged[0] || 'Arquiteto de Produtos e Serviços',
      secondaryTitles: merged.slice(1),
      allTitles: merged,
    };
  }

  const normalizeCourierRoleLabel = (val?: string | null): string => {
    const clean = (val || '').trim();
    const norm = normalizeToken(clean);
    if (norm === 'entregador motociclista') return 'Motociclista';
    return clean;
  };
  const cleanPrimary =
    normalizeCourierRoleLabel(rawPrimary) ||
    (params.tier === 'entregador' ? 'Motociclista' : 'Colaborador');
  const cleanExtras = rawExtras.map(normalizeCourierRoleLabel);
  const merged = normalizeJobTitleList(cleanPrimary, cleanExtras);
  return {
    primaryTitle: merged[0] || (params.tier === 'entregador' ? 'Motociclista' : 'Colaborador'),
    secondaryTitles: merged.slice(1),
    allTitles: merged,
  };
}

export function resolveDefaultJobTitleForHolder(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  jobTitle?: string;
  additionalJobTitles?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
}): string {
  return resolveOrderedJobTitlesForHolder(params).primaryTitle;
}

export function shouldShowDetailedCnhBlock(params: {
  name?: string;
  email?: string;
  additionalEmails?: string[];
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
}): boolean {
  if (isJulioCredentialHolder(params)) return true;
  if (isWalterOrAllanCredentialHolder(params)) return true;
  return Boolean(
    params.cnhCategory?.trim() ||
      params.cnhValidity?.trim() ||
      params.cnhFirstLicense?.trim() ||
      params.cnhObservations?.trim()
  );
}

export function resolveHydratedCnhFields<
  T extends {
    name?: string;
    email?: string;
    additionalEmails?: string[];
    credentialTier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
    cnh?: string;
    cnhCategory?: string;
    cnhValidity?: string;
    cnhFirstLicense?: string;
    cnhObservations?: string;
  },
>(worker: T): StructuredCnhData {
  const isJulio = isJulioCredentialHolder({
    name: worker.name,
    email: worker.email,
    additionalEmails: worker.additionalEmails,
    tier: worker.credentialTier,
  });

  if (isJulio) {
    return {
      cnh: worker.cnh?.trim() || JULIO_OFFICIAL_CNH.cnh,
      cnhCategory: worker.cnhCategory?.trim() || JULIO_OFFICIAL_CNH.cnhCategory,
      cnhValidity: worker.cnhValidity?.trim() || JULIO_OFFICIAL_CNH.cnhValidity,
      cnhFirstLicense:
        worker.cnhFirstLicense?.trim() || JULIO_OFFICIAL_CNH.cnhFirstLicense,
      cnhObservations:
        worker.cnhObservations?.trim() || JULIO_OFFICIAL_CNH.cnhObservations,
    };
  }

  return {
    cnh: worker.cnh?.trim() || '',
    cnhCategory: worker.cnhCategory?.trim() || '',
    cnhValidity: worker.cnhValidity?.trim() || '',
    cnhFirstLicense: worker.cnhFirstLicense?.trim() || '',
    cnhObservations: worker.cnhObservations?.trim() || '',
  };
}

/**
 * Resolve o número de registro institucional oficial no padrão FSXX.2627-XXX:
 * - FS01.2627-010: Walter Lopes Viana Junior (Diretor · ADM)
 * - FS02.2627-007: Almeirinda
 * - FS09.2627-009: Julio Cesar Araujo Miceli (Arquiteto de Produtos e Serviços · ADM · Motociclista)
 * - FS03.2627-001: Alan / Allan (Entregador)
 * - FS04.2627-001: Fábio (Ajudante)
 */
export function resolveOfficialRegistryCode(params: {
  id?: string;
  name?: string;
  email?: string;
  additionalEmails?: string[];
  jobTitle?: string;
  tier?: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  isCourier?: boolean;
}): string {
  const nameNorm = normalizeToken(params.name);
  const jobNorm = normalizeToken(params.jobTitle);
  const isCourierRole =
    params.tier === 'entregador' ||
    Boolean(params.isCourier) ||
    /\bentregador\b|\bmotoboy\b|\bmotociclista\b/.test(jobNorm);

  if (
    isWalterCredentialHolder({
      name: params.name,
      email: params.email,
      additionalEmails: params.additionalEmails,
    })
  ) {
    return 'FS01.2627-010';
  }

  if (/\balmeirinda\b/.test(nameNorm)) {
    return 'FS02.2627-007';
  }

  if (
    isJulioCredentialHolder({
      name: params.name,
      email: params.email,
      additionalEmails: params.additionalEmails,
      tier: params.tier,
    })
  ) {
    // Unified identity: primary hierarchy is Arquiteto de Produtos e Serviços (FS09.2627-009)
    return params.tier === 'entregador' && jobNorm === 'entregador motociclista'
      ? 'FS03.2627-018'
      : 'FS09.2627-009';
  }

  if (isAlanCredentialHolder({ name: params.name })) {
    return 'FS03.2627-001';
  }

  if (/\bfabio\b/.test(nameNorm)) {
    return 'FS04.2627-001';
  }

  const seed = `${params.id || ''}|${nameNorm}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 900;
  }
  const suffix = String(100 + hash).padStart(3, '0');
  const prefix = params.tier === 'admin' ? 'FS01' : isCourierRole ? 'FS03' : 'FS05';
  return `${prefix}.2627-${suffix}`;
}

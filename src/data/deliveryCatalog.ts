import type {
  ComplexStructureConfig,
  DeliveryLocation,
  DeliveryLocationType,
  DeliveryServiceMode,
  DeliveryZone,
} from '../types/order';

export const DELIVERY_SERVICE_MODE_LABELS: Record<DeliveryServiceMode, string> = {
  normal: 'Entrega normal',
  ponto_encontro: 'Via principal / Ponto de encontro',
  nao_atendida: 'Fora da área de entrega',
};

export function resolveEffectiveServiceMode(
  loc?: Pick<DeliveryLocation, 'serviceMode'> | null,
  zone?: Pick<DeliveryZone, 'serviceMode'> | null
): DeliveryServiceMode {
  if (loc?.serviceMode && loc.serviceMode !== 'normal') {
    return loc.serviceMode;
  }
  if (loc?.serviceMode === 'normal') {
    return 'normal';
  }
  return zone?.serviceMode || 'normal';
}

export function resolveCourierGuidance(
  loc?: Pick<DeliveryLocation, 'courierGuidance'> | null,
  zone?: Pick<DeliveryZone, 'courierGuidance'> | null
): string {
  const locNote = (loc?.courierGuidance || '').trim();
  if (locNote) return locNote;
  return (zone?.courierGuidance || '').trim();
}

export const LOCATION_TYPE_LABELS: Record<DeliveryLocationType, string> = {
  rua: 'Rua',
  beco: 'Beco',
  travessa: 'Travessa',
  avenida: 'Avenida',
  praca: 'Praça',
  comunidade: 'Comunidade / Local',
  conjunto: 'Conjunto Habitacional',
  empresa: 'Empresa / Instituição',
  outro: 'Outro / Cruzamento',
};

export function comparePtBrAlpha(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' });
}

/**
 * Identifies internal sectors / sub-sectors of grouped campuses or complexes
 * (e.g., Fiocruz departments, Mandela ruas/quadras) that remain closed in the
 * global "Todos" view and open when the user selects that neighborhood or searches.
 */
export function isCollapsedSubSectorLocation(
  loc: Pick<
    DeliveryLocation,
    'zoneId' | 'locationType' | 'classification' | 'subClassification'
  >
): boolean {
  if (loc.zoneId === 'fiocruz' || loc.locationType === 'empresa') return true;
  if (loc.zoneId === 'mandela') return true;
  if (loc.classification && loc.subClassification) return true;
  return false;
}

/**
 * Normalizes text for accent-insensitive, punctuation-insensitive comparison.
 */
export function normalizeTextKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.,;:'"`()\-_/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Phonetic Brazilian-Portuguese search normalizer:
 * ignores accents, case, punctuation, s/z/ç/ss/sc/xc confusion, y/i, w/v, and duplicate letters.
 */
export function normalizeSmartSearchKey(raw: string): string {
  return normalizeTextKey(raw)
    .replace(/ç/g, 's')
    .replace(/ss|sc|xc/g, 's')
    .replace(/z/g, 's')
    .replace(/y/g, 'i')
    .replace(/w/g, 'v')
    .replace(/ph/g, 'f')
    .replace(/ch/g, 'x')
    .replace(/([a-z])\1+/g, '$1');
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

export interface SmartZoneMatchResult {
  exactMatch: DeliveryZone | null;
  bestCorrection: DeliveryZone | null;
  suggestions: DeliveryZone[];
}

const ADDRESS_QUERY_STOPWORDS = new Set([
  'a',
  'o',
  'as',
  'os',
  'de',
  'do',
  'da',
  'dos',
  'das',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'para',
  'pra',
  'pro',
  'por',
  'com',
  'e',
  'ou',
  'taxa',
  'taxas',
  'entrega',
  'entregas',
  'frete',
  'valor',
  'preco',
  'quanto',
  'custa',
  'endereco',
  'bairro',
  'local',
  'locais',
]);

function extractAddressTokens(rawQuery: string): string[] {
  const norm = normalizeTextKey(rawQuery);
  if (!norm) return [];
  const raw = norm.split(' ').filter((t) => t.length >= 2);
  const meaningful = raw.filter((t) => !ADDRESS_QUERY_STOPWORDS.has(t));
  return meaningful.length > 0 ? meaningful : raw;
}

function tokenMatchesHaystack(token: string, normHaystack: string, smartHaystack: string, smartWords: string[]): boolean {
  if (normHaystack.includes(token)) return true;
  const smartTok = normalizeSmartSearchKey(token);
  if (smartTok && smartHaystack.includes(smartTok)) return true;
  if (smartTok.length >= 5) {
    const maxDist = smartTok.length >= 8 ? 2 : 1;
    for (const w of smartWords) {
      if (w.length >= 4 && Math.abs(w.length - smartTok.length) <= maxDist) {
        if (levenshteinDistance(smartTok, w) <= maxDist) return true;
      }
    }
  }
  return false;
}

/**
 * Matches typed neighborhood input against registered DeliveryZones using
 * accent-insensitive, case-insensitive, multi-keyword, phonetic (s/z/ç), and typo-tolerant scoring.
 */
export function matchDeliveryZones(
  zones: DeliveryZone[],
  rawQuery: string
): SmartZoneMatchResult {
  const normQuery = normalizeTextKey(rawQuery);
  const smartQuery = normalizeSmartSearchKey(rawQuery);
  const queryTokens = extractAddressTokens(rawQuery);

  if (!normQuery) {
    return {
      exactMatch: null,
      bestCorrection: null,
      suggestions: [...zones].sort((a, b) =>
        comparePtBrAlpha(a.neighborhood, b.neighborhood)
      ),
    };
  }

  let exactMatch: DeliveryZone | null = null;
  const scored: { zone: DeliveryZone; score: number }[] = [];

  const ZONE_SYNONYM_MAP: Record<string, string[]> = {
    ape: ['ape cohab'],
    'barreira do vasco': ['vasco da gama', 'barreira', 'sao januario'],
    'cohab conjunto habitacional': [
      'cohab',
      'conjunto habitacional',
      'conjunto cohab',
      'cohab benfica',
    ],
    'conjunto ccpl': ['ccpl', 'ccpl manguinhos', 'ccpl benfica'],
    'ex combatentes': ['conjunto ex combatentes', 'ex combatente'],
    'maria da graca': ['maria graca'],
    pac: ['pac manguinhos', 'conjunto pac'],
    'sao cristovao': ['sao cristovao imperial'],
  };

  for (const zone of zones) {
    const normZone = normalizeTextKey(zone.neighborhood);
    const smartZone = normalizeSmartSearchKey(zone.neighborhood);
    const synonyms = ZONE_SYNONYM_MAP[normZone] || [];
    const exactSynonymHit = synonyms.some(
      (s) => s === normQuery || normalizeSmartSearchKey(s) === smartQuery
    );
    const prefixSynonymHit = synonyms.some(
      (s) => s.startsWith(normQuery) || normalizeSmartSearchKey(s).startsWith(smartQuery)
    );

    if (normZone === normQuery || smartZone === smartQuery || exactSynonymHit) {
      exactMatch = zone;
      scored.push({ zone, score: 0 });
      continue;
    }

    if (normZone.startsWith(normQuery) || smartZone.startsWith(smartQuery) || prefixSynonymHit) {
      scored.push({ zone, score: 1 });
      continue;
    }

    if (normZone.includes(normQuery) || smartZone.includes(smartQuery)) {
      scored.push({ zone, score: 2 });
      continue;
    }

    // Multi-keyword match across neighborhood name, synonyms and listed streets
    if (queryTokens.length >= 1) {
      const combinedNorm = normalizeTextKey(
        `${zone.neighborhood} ${synonyms.join(' ')} ${zone.streets || ''}`
      );
      const combinedSmart = normalizeSmartSearchKey(combinedNorm);
      const smartWords = Array.from(new Set(combinedSmart.split(' ').filter(Boolean)));
      let hits = 0;
      for (const tok of queryTokens) {
        if (tokenMatchesHaystack(tok, combinedNorm, combinedSmart, smartWords)) {
          hits += 1;
        }
      }
      const required =
        queryTokens.length <= 2
          ? queryTokens.length
          : Math.max(2, Math.ceil(queryTokens.length * 0.6));
      if (hits >= required) {
        const missPenalty = (queryTokens.length - hits) * 0.45;
        scored.push({ zone, score: 2.2 + missPenalty });
        continue;
      }
    }

    if (smartQuery.length >= 4) {
      const dist = levenshteinDistance(smartQuery, smartZone);
      const maxAllowed = smartQuery.length >= 7 ? 2 : 1;
      if (dist <= maxAllowed) {
        scored.push({ zone, score: 3 + dist });
      }
    }
  }

  scored.sort(
    (a, b) =>
      a.score - b.score ||
      comparePtBrAlpha(a.zone.neighborhood, b.zone.neighborhood)
  );

  const suggestions = scored.map((entry) => entry.zone);
  const bestCorrection =
    exactMatch ??
    (scored.length === 1 && scored[0].score >= 3 ? scored[0].zone : null);

  return { exactMatch, bestCorrection, suggestions };
}

export interface SmartLocationMatchResult {
  exactMatch: DeliveryLocation | null;
  bestCorrection: DeliveryLocation | null;
  suggestions: DeliveryLocation[];
}

/**
 * Matches typed street/address input against registered DeliveryLocations using
 * accent-insensitive, case-insensitive, multi-keyword, phonetic (s/z/ç), and typo-tolerant scoring.
 * Optionally prioritizes locations inside a pre-selected zoneId.
 */
export function matchDeliveryLocations(
  locations: DeliveryLocation[],
  rawQuery: string,
  preferredZoneId?: string
): SmartLocationMatchResult {
  const normQuery = normalizeTextKey(rawQuery);
  const smartQuery = normalizeSmartSearchKey(rawQuery);
  const queryTokens = extractAddressTokens(rawQuery);

  const hasPreferredZone = Boolean(preferredZoneId && preferredZoneId !== 'outro');
  const pool = hasPreferredZone
    ? locations.filter((l) => l.zoneId === preferredZoneId)
    : locations.filter((l) => !isCollapsedSubSectorLocation(l));
  const searchList = (pool.length > 0 ? pool : locations)
    .slice()
    .sort(
      (a, b) =>
        comparePtBrAlpha(a.name, b.name) ||
        comparePtBrAlpha(a.neighborhood, b.neighborhood)
    );

  if (!normQuery) {
    return {
      exactMatch: null,
      bestCorrection: null,
      suggestions: searchList.slice(0, 12),
    };
  }

  // Strip common leading street type words when comparing core names
  const stripTypePrefix = (s: string) =>
    s.replace(/^(rua|r|avenida|av|travessa|trav|beco|praca|pca)\s+/, '').trim();
  const strippedSmartQuery = stripTypePrefix(smartQuery);
  const queryDigits = rawQuery.replace(/\D/g, '');
  const isCepLikeQuery = queryDigits.length >= 4 && /^[\d\s.-]+$/.test(rawQuery.trim());

  let exactMatch: DeliveryLocation | null = null;
  const scored: { loc: DeliveryLocation; score: number }[] = [];

  for (const loc of locations) {
    const normName = normalizeTextKey(loc.name);
    const smartName = normalizeSmartSearchKey(loc.name);
    const strippedSmartName = stripTypePrefix(smartName);
    const aliasesList = Array.isArray(loc.aliases) ? loc.aliases : [];
    const normAliases = aliasesList.map((a) => normalizeTextKey(a)).filter(Boolean);
    const smartAliases = aliasesList.map((a) => normalizeSmartSearchKey(a)).filter(Boolean);
    const strippedSmartAliases = smartAliases.map((a) => stripTypePrefix(a)).filter(Boolean);
    const cepsList = Array.isArray(loc.ceps) ? loc.ceps : [];
    const cepDigitsList = cepsList.map((c) => c.replace(/\D/g, '')).filter(Boolean);

    const subSectorsJoined = Array.isArray(loc.subSectors)
      ? loc.subSectors.join(' ')
      : '';
    const extraMeta = `${loc.classification || ''} ${loc.subClassification || ''} ${subSectorsJoined} ${aliasesList.join(' ')} ${cepsList.join(' ')} ${cepDigitsList.join(' ')}`;
    const normRef = normalizeTextKey(
      `${loc.name} ${loc.reference} ${loc.neighborhood} ${LOCATION_TYPE_LABELS[loc.locationType] || ''} ${extraMeta}`
    );
    const smartRef = normalizeSmartSearchKey(
      `${loc.name} ${loc.reference} ${loc.neighborhood} ${LOCATION_TYPE_LABELS[loc.locationType] || ''} ${extraMeta}`
    );
    const zoneBonus =
      preferredZoneId && loc.zoneId === preferredZoneId ? -0.25 : 0;

    if (isCepLikeQuery && cepDigitsList.length > 0) {
      if (queryDigits.length === 8 && cepDigitsList.includes(queryDigits)) {
        if (!exactMatch || (preferredZoneId && loc.zoneId === preferredZoneId)) {
          exactMatch = loc;
        }
        scored.push({ loc, score: 0 + zoneBonus });
        continue;
      }
      if (cepDigitsList.some((c) => c.startsWith(queryDigits))) {
        scored.push({ loc, score: 0.5 + zoneBonus });
        continue;
      }
    }

    const exactAliasHit =
      normAliases.some((a) => a === normQuery) ||
      smartAliases.some((a) => a === smartQuery) ||
      (strippedSmartQuery.length >= 3 &&
        strippedSmartAliases.some((a) => a === strippedSmartQuery));

    if (
      normName === normQuery ||
      smartName === smartQuery ||
      (strippedSmartQuery.length >= 4 && strippedSmartName === strippedSmartQuery) ||
      exactAliasHit
    ) {
      if (!exactMatch || (preferredZoneId && loc.zoneId === preferredZoneId)) {
        exactMatch = loc;
      }
      scored.push({ loc, score: 0 + zoneBonus });
      continue;
    }

    const prefixAliasHit =
      normAliases.some((a) => a.startsWith(normQuery)) ||
      smartAliases.some((a) => a.startsWith(smartQuery)) ||
      (strippedSmartQuery.length >= 3 &&
        strippedSmartAliases.some((a) => a.startsWith(strippedSmartQuery)));

    if (
      normName.startsWith(normQuery) ||
      smartName.startsWith(smartQuery) ||
      (strippedSmartQuery.length >= 3 && strippedSmartName.startsWith(strippedSmartQuery)) ||
      prefixAliasHit
    ) {
      scored.push({ loc, score: 1 + zoneBonus });
      continue;
    }

    if (
      normRef.includes(normQuery) ||
      smartRef.includes(smartQuery) ||
      (strippedSmartQuery.length >= 3 && strippedSmartName.includes(strippedSmartQuery))
    ) {
      scored.push({ loc, score: 2 + zoneBonus });
      continue;
    }

    // Multi-keyword convergence (e.g., "rua barcelona cachambi", "cohab 1495 dilermando", "beco anjos azul jacarezinho")
    if (queryTokens.length >= 2) {
      const smartWords = Array.from(new Set(smartRef.split(' ').filter(Boolean)));
      let hits = 0;
      let nameHits = 0;
      for (const tok of queryTokens) {
        if (tokenMatchesHaystack(tok, normRef, smartRef, smartWords)) {
          hits += 1;
          if (normName.includes(tok) || smartName.includes(normalizeSmartSearchKey(tok))) {
            nameHits += 1;
          }
        }
      }
      const required =
        queryTokens.length === 2
          ? 2
          : Math.max(2, Math.ceil(queryTokens.length * 0.6));
      if (hits >= required) {
        const missPenalty = (queryTokens.length - hits) * 0.4;
        const nameBonus = nameHits > 0 ? -0.2 * Math.min(nameHits, 2) : 0;
        scored.push({ loc, score: 2.1 + missPenalty + nameBonus + zoneBonus });
        continue;
      }
    }

    if (strippedSmartQuery.length >= 5) {
      const dist = levenshteinDistance(strippedSmartQuery, strippedSmartName);
      const maxAllowed = strippedSmartQuery.length >= 8 ? 2 : 1;
      if (dist <= maxAllowed) {
        scored.push({ loc, score: 3 + dist + zoneBonus });
      }
    }
  }

  scored.sort(
    (a, b) =>
      a.score - b.score ||
      comparePtBrAlpha(a.loc.name, b.loc.name) ||
      comparePtBrAlpha(a.loc.neighborhood, b.loc.neighborhood)
  );

  const suggestions = scored.slice(0, 16).map((entry) => entry.loc);
  const bestCorrection =
    exactMatch ??
    (scored.length === 1 && scored[0].score >= 2.5 ? scored[0].loc : null);

  return { exactMatch, bestCorrection, suggestions };
}

/**
 * Strips leading logradouro type prefix so comparisons inside the SAME type
 * catch variations like "Av. Dom Hélder" vs "Avenida Dom Hélder" or "R. Bahia" vs "Rua Bahia",
 * while NEVER collapsing Rua vs Beco vs Travessa.
 */
export function canonicalLocationKey(
  name: string,
  locationType: DeliveryLocationType
): string {
  let norm = normalizeTextKey(name);

  // Confirmed safe abbreviations inside the title
  norm = norm
    .replace(/\beng\b/g, 'engenheiro')
    .replace(/\bdr\b/g, 'doutor')
    .replace(/\bsgt\b/g, 'sargento')
    .replace(/\bav\b/g, 'avenida')
    .replace(/\btrav\b/g, 'travessa')
    .replace(/\bpca\b/g, 'praca')
    .replace(/\bn sra\b/g, 'nossa senhora');

  // Strip prefix only if matching or redundant with the locationType
  if (locationType === 'rua') norm = norm.replace(/^(rua|r)\s+/, '');
  if (locationType === 'beco') norm = norm.replace(/^beco\s+/, '');
  if (locationType === 'travessa') norm = norm.replace(/^(travessa|trav)\s+/, '');
  if (locationType === 'avenida') norm = norm.replace(/^(avenida|av)\s+/, '');
  if (locationType === 'praca') norm = norm.replace(/^(praca|pca)\s+/, '');

  return `${locationType}::${norm}`;
}

export function slugifyAscii(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function detectLocationType(
  name: string,
  explicitType?: DeliveryLocationType
): DeliveryLocationType {
  if (explicitType) return explicitType;
  const n = normalizeTextKey(name);
  if (n.startsWith('rua ') || n.startsWith('r ')) return 'rua';
  if (n.startsWith('beco ')) return 'beco';
  if (n.startsWith('travessa ') || n.startsWith('trav ')) return 'travessa';
  if (n.startsWith('avenida ') || n.startsWith('av ')) return 'avenida';
  if (n.startsWith('praca ') || n.startsWith('pca ')) return 'praca';
  if (n.includes('cohab') || n.includes('conjunto')) return 'conjunto';
  if (n.includes(' x ')) return 'outro';
  return 'comunidade';
}

export function findDuplicateNeighborhood(
  zones: DeliveryZone[],
  neighborhoodName: string,
  ignoreZoneId?: string
): DeliveryZone | undefined {
  const target = normalizeTextKey(neighborhoodName);
  return zones.find(
    (z) => z.id !== ignoreZoneId && normalizeTextKey(z.neighborhood) === target
  );
}

export function findDuplicateLocation(
  locations: DeliveryLocation[],
  zoneId: string,
  name: string,
  locationType: DeliveryLocationType,
  ignoreLocationId?: string
): DeliveryLocation | undefined {
  const targetKey = canonicalLocationKey(name, locationType);
  return locations.find(
    (loc) =>
      loc.id !== ignoreLocationId &&
      loc.zoneId === zoneId &&
      canonicalLocationKey(loc.name, loc.locationType) === targetKey
  );
}

export function computeEffectiveFee(
  loc: Pick<DeliveryLocation, 'usesZoneDefaultFee' | 'individualFee'>,
  zone?: Pick<DeliveryZone, 'fee'>
): number {
  if (!loc.usesZoneDefaultFee && loc.individualFee !== null && loc.individualFee >= 0) {
    return Number(loc.individualFee);
  }
  if (zone && typeof zone.fee === 'number' && zone.fee >= 0) {
    return Number(zone.fee);
  }
  return 0;
}

interface RawLocationSeed {
  name: string;
  locationType?: DeliveryLocationType;
  reference?: string;
  ceps?: string[];
  aliases?: string[];
  defaultNumber?: string;
  complexStructure?: ComplexStructureConfig;
  classification?: string;
  subClassification?: string;
  subSectors?: string[];
  individualFee?: number;
  reviewPending?: boolean;
  reviewNote?: string;
}

interface NeighborhoodSeedGroup {
  id: string;
  neighborhood: string;
  streets?: string;
  defaultFee?: number;
  estimatedMinutes: number;
  locations: RawLocationSeed[];
}

export const OFFICIAL_DELIVERY_CATALOG_VERSION = '2026-12-01-v9';

const COHAB_COMPLEX_STRUCTURE: ComplexStructureConfig = {
  officialNumbers: ['1475', '1495', '1501'],
  sections: [
    { label: 'Quadra A', blocks: [1, 2, 3, 4, 5, 6, 7, 8] },
    { label: 'Quadra B', blocks: [1, 2] },
    { label: 'Quadra C', blocks: [1, 2, 3, 4] },
    { label: 'Entrada A', blocks: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24] },
    { label: 'Entrada B', blocks: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24] },
    {
      label: 'Bloco direto (1–18)',
      blocks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    },
  ],
  staircases: [
    { label: 'Escada 1 (101–504)', floors: 5, unitSuffixes: [1, 2, 3, 4] },
    { label: 'Escada 2 (105–508)', floors: 5, unitSuffixes: [5, 6, 7, 8] },
  ],
  structureNote: '1475 (São Pedro) · 1495 (Dilermando) · 1501 (Final) · 5 andares / 2 escadas',
};

const DILERMANDO_REIS_STRUCTURE: ComplexStructureConfig = {
  ...COHAB_COMPLEX_STRUCTURE,
  officialNumbers: ['S/N', '1495'],
  structureNote: 'Acesso lateral interno aos blocos do 1495 (S/N) · CEP 20973-050',
};

const PAC_COMPLEX_STRUCTURE: ComplexStructureConfig = {
  sections: [{ label: 'PAC', blocks: [1, 2, 3, 4, 5, 6] }],
  structureNote: 'Blocos 1 a 6 · informe o apartamento ou referência no complemento',
};

const CCPL_COMPLEX_STRUCTURE: ComplexStructureConfig = {
  sections: [
    {
      label: 'CCPL',
      blocks: Array.from({ length: 24 }, (_, idx) => idx + 1),
    },
  ],
  floors: 4,
  structureNote: 'Blocos 1 a 24 · 4 andares · informe o apartamento no complemento',
};

const MANDELA_VALID_NUMBERS = [
  1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
];

const MANDELA_SUB_AREAS = [
  'Mandela 1',
  'Mandela 2',
  'Embratel (Rua da Embratel)',
];

/**
 * IDs antigos removidos ou renomeados na consolidação oficial de endereços canônicos.
 * Utilizados para migrar taxas personalizadas e limpar registros obsoletos durante a sincronização.
 */
export const LEGACY_RENAMED_LOCATION_ID_MAP: Record<string, string> = {
  'loc-jacare-rua-eng-alberto-haas': 'loc-jacare-rua-engenheiro-alberto-haas',
  'loc-jacarezinho-beco-da-estacao': 'loc-jacarezinho-beco-da-estacao-de-trem',
  'loc-jacarezinho-linha-de-trem': 'loc-jacarezinho-linha-do-trem',
  'loc-jacarezinho-rua-sao-jose-alto': 'loc-jacarezinho-rua-sao-jose',
  'loc-jacarezinho-15-quinze-de-agosto': 'loc-jacarezinho-rua-quinze-de-agosto',
  'loc-jacarezinho-quinze-de-agosto-15': 'loc-jacarezinho-rua-quinze-de-agosto',
  'loc-jacarezinho-rua-santos-antonio': 'loc-jacarezinho-rua-santo-antonio',
  'loc-jacare-ape-cohab': 'loc-jacare-conjunto-habitacional-cohab',
  'loc-jacare-av-dom-helder-camara-1501': 'loc-jacare-conjunto-habitacional-cohab',
  'loc-manguinhos-ex-combatentes': 'loc-manguinhos-conjunto-ex-combatentes',
  'loc-manguinhos-pac': 'loc-manguinhos-pac-manguinhos',
};

export const LEGACY_OBSOLETE_LOCATION_IDS: ReadonlySet<string> = new Set([
  'loc-jacare-rua-da-paz',
  'loc-jacare-viuva-claudio-x-camboriu',
  'loc-jacare-viuva-claudio-x-camboriu-x-braulio-cordeiro',
  'loc-jacare-rua-eng-alberto-haas',
  'loc-jacarezinho-15-quinze-de-agosto',
  'loc-jacarezinho-quinze-de-agosto-15',
  'loc-jacarezinho-beco-da-felicidade',
  'loc-jacarezinho-rua-nossa-senhora-das-gracas',
  'loc-jacarezinho-rua-santos-antonio',
  'loc-jacarezinho-beco-da-estacao',
  'loc-jacarezinho-linha-de-trem',
  'loc-jacarezinho-rua-sao-jose-alto',
  'loc-jacare-ape-cohab',
  'loc-jacare-av-dom-helder-camara-1501',
  'loc-manguinhos-ex-combatentes',
  'loc-manguinhos-pac',
]);

const INITIAL_NEIGHBORHOOD_GROUPS: NeighborhoodSeedGroup[] = [
  {
    id: 'ape',
    neighborhood: 'Apê',
    streets: 'Av. Dom Hélder Câmara, 1475, 1495 e 1501 · Conjunto COHAB',
    defaultFee: 0,
    estimatedMinutes: 15,
    locations: [],
  },
  {
    id: 'barreira-do-vasco',
    neighborhood: 'Barreira do Vasco',
    estimatedMinutes: 30,
    locations: [],
  },
  {
    id: 'benfica',
    neighborhood: 'Benfica',
    estimatedMinutes: 30,
    locations: [{ name: 'Rua Couto de Magalhães', locationType: 'rua' }],
  },
  {
    id: 'bonsucesso',
    neighborhood: 'Bonsucesso',
    estimatedMinutes: 30,
    locations: [],
  },
  {
    id: 'cachambi',
    neighborhood: 'Cachambi',
    estimatedMinutes: 30,
    locations: [
      { name: 'Rua Barcelona', locationType: 'rua', reference: 'Cachambi' },
      { name: 'Rua Basílio de Brito', locationType: 'rua', reference: 'Próx. Maria da Graça' },
      { name: 'Rua da Paz', locationType: 'rua', reference: 'Pica-pau' },
      { name: 'Rua Murilo', locationType: 'rua', reference: 'Próx. Galileu' },
    ],
  },
  {
    id: 'cohab-conjunto-habitacional',
    neighborhood: 'COHAB (Conjunto Habitacional)',
    streets: 'Av. Dom Hélder Câmara, 1475, 1495 e 1501 · R. Dilermando Reis · R. São Pedro',
    defaultFee: 0,
    estimatedMinutes: 15,
    locations: [],
  },
  {
    id: 'conjunto-ccpl',
    neighborhood: 'Conjunto CCPL',
    streets: 'Av. Dom Hélder Câmara · Blocos 1 a 24 (4 andares)',
    defaultFee: 2.0,
    estimatedMinutes: 20,
    locations: [],
  },
  {
    id: 'del-castilho',
    neighborhood: 'Del Castilho',
    estimatedMinutes: 25,
    locations: [],
  },
  {
    id: 'engenho-novo',
    neighborhood: 'Engenho Novo',
    estimatedMinutes: 30,
    locations: [
      { name: 'Rua Dois de Maio', locationType: 'rua' },
      { name: 'Rua Maximiniano Figueiredo', locationType: 'rua', reference: 'Próx. Ponto do 474' },
    ],
  },
  {
    id: 'ex-combatentes',
    neighborhood: 'Ex-Combatentes',
    streets: 'Av. Dom Hélder Câmara · Conjunto Ex-Combatentes',
    defaultFee: 2.0,
    estimatedMinutes: 20,
    locations: [],
  },
  {
    id: 'higienopolis',
    neighborhood: 'Higienópolis',
    estimatedMinutes: 25,
    locations: [],
  },
  {
    id: 'jacare',
    neighborhood: 'Jacaré',
    estimatedMinutes: 25,
    locations: [
      {
        name: 'Conjunto Habitacional COHAB',
        locationType: 'conjunto',
        reference: 'Av. Dom Hélder Câmara, 1475, 1495 e 1501 · COHAB Benfica / Apê',
        ceps: ['20973-011', '20973-050', '20970-037'],
        aliases: [
          'Apê',
          'Ape',
          'COHAB',
          'COHAB Benfica',
          'Conjunto COHAB Benfica',
          'Apê COHAB',
          'Ape COHAB',
          'Apê/COHAB',
          'Conjunto COHAB',
          'Avenida Dom Hélder Câmara 1475',
          'Av. Dom Hélder Câmara 1475',
          'Dom Hélder Câmara 1475',
          '1475',
          'Setor São Pedro',
          'Avenida Dom Hélder Câmara 1495',
          'Av. Dom Hélder Câmara 1495',
          'Dom Hélder Câmara 1495',
          '1495',
          'Setor Dilermando Reis',
          'Avenida Dom Hélder Câmara 1501',
          'Av. Dom Hélder Câmara 1501',
          'Dom Hélder Câmara 1501',
          '1501',
        ],
        complexStructure: COHAB_COMPLEX_STRUCTURE,
        individualFee: 0,
      },
      { name: 'Beco dos Operários', locationType: 'beco', reference: 'Azul' },
      {
        name: 'Buraco do Lacerda',
        locationType: 'comunidade',
        reference: 'Entrada Passagem Inferior · Rua Viúva Cláudio, nº 1 a 62 (linha férrea)',
        ceps: ['20973-001', '20973-002'],
        aliases: [
          'Entrada do Buraco do Lacerda',
          'Passagem Inferior Buraco do Lacerda',
          'Rua Viúva Cláudio 1 a 62',
        ],
      },
      { name: 'Marlene', locationType: 'comunidade' },
      { name: 'Morrinho', locationType: 'comunidade' },
      { name: 'Pica-Pau', locationType: 'comunidade' },
      { name: 'Praça Marimbá', locationType: 'praca', reference: 'Morrinho' },
      { name: 'Rua Aires de Cassal', locationType: 'rua', reference: 'Pica-pau' },
      { name: 'Rua Álvares de Azevedo', locationType: 'rua' },
      { name: 'Rua Barcelona', locationType: 'rua', reference: 'Pica-pau' },
      { name: 'Rua Bráulio Cordeiro', locationType: 'rua', reference: 'Tancredo > Morrinho - Lino Teixeira' },
      { name: 'Rua Camboriú', locationType: 'rua', reference: 'Tancredo', individualFee: 2.0 },
      { name: 'Rua Canindé', locationType: 'rua', reference: 'Próx. Sarandi/União' },
      { name: 'Rua Cárceres', locationType: 'rua', reference: 'Marlene' },
      { name: 'Rua Conselheiro Mayrink', locationType: 'rua', reference: 'Próx. União' },
      {
        name: 'Rua Dilermando Reis',
        locationType: 'rua',
        reference: 'Acesso interno lateral aos blocos do 1495 (S/N) · COHAB',
        ceps: ['20973-050'],
        aliases: [
          'Dilermando Reis',
          'Setor Dilermando Reis',
          'COHAB Dilermando Reis',
          'Acesso Interno Dilermando Reis',
          'COHAB 1495',
        ],
        complexStructure: DILERMANDO_REIS_STRUCTURE,
        individualFee: 0,
      },
      { name: 'Rua Dom Bôsco', locationType: 'rua' },
      { name: 'Rua Engenheiro Alberto Haas', locationType: 'rua' },
      { name: 'Rua Fonte Nova', locationType: 'rua', reference: 'Morrinho' },
      { name: 'Rua Garanhuns', locationType: 'rua', reference: 'Morrinho' },
      { name: 'Rua Inabú', locationType: 'rua' },
      { name: 'Rua Jáguari', locationType: 'rua', reference: 'Próx. Bráulio Cordeiro/Lino Teixeira' },
      { name: 'Rua Lino Teixeira', locationType: 'rua' },
      { name: 'Rua Matapi', locationType: 'rua', reference: 'Morrinho' },
      { name: 'Rua Matinoré', locationType: 'rua', reference: 'Morrinho' },
      { name: 'Rua Matipó', locationType: 'rua', reference: 'Morrinho' },
      { name: 'Rua Paim Pamplona', locationType: 'rua' },
      { name: 'Rua Raul Valença', locationType: 'rua', reference: 'Pica-pau' },
      {
        name: 'Rua São Pedro',
        locationType: 'rua',
        reference: 'Acesso interno COHAB (fundos/lateral dos blocos · S/N)',
        ceps: ['20970-037'],
        aliases: [
          'São Pedro COHAB',
          'Sao Pedro Ape',
          'COHAB São Pedro',
          'Setor São Pedro',
          'Acesso Interno São Pedro',
        ],
        individualFee: 0,
      },
      { name: 'Rua Silva Rêgo', locationType: 'rua', reference: 'Próx. Marlene' },
      { name: 'Rua Tapirapé', locationType: 'rua', reference: 'Morrinho' },
      { name: 'Rua Viseu', locationType: 'rua' },
      { name: 'Tancredo', locationType: 'comunidade' },
      { name: 'Travessa Jacaré', locationType: 'travessa' },
    ],
  },
  {
    id: 'jacarezinho',
    neighborhood: 'Jacarezinho',
    defaultFee: 3.0,
    estimatedMinutes: 20,
    locations: [
      // Locais, comunidades e referências (15)
      { name: 'Avenida Guanabara', locationType: 'avenida', reference: 'Beira' },
      { name: 'Azul', locationType: 'comunidade', reference: 'Alto' },
      { name: 'Bairro 13', locationType: 'comunidade' },
      { name: 'Beira', locationType: 'comunidade' },
      { name: 'Campo do Abóbora', locationType: 'comunidade' },
      { name: 'Cruzeiro', locationType: 'comunidade' },
      { name: 'Flamenguinho', locationType: 'comunidade' },
      { name: 'Fundão', locationType: 'comunidade' },
      { name: 'Ladeira São Miguel', locationType: 'outro' },
      { name: 'Largo dos Tubas', locationType: 'praca' },
      { name: 'Linha do Trem', locationType: 'outro', reference: 'Nossa Senhora das Graças' },
      { name: 'Pistão', locationType: 'comunidade', reference: 'Comandante Gracindo de Sá' },
      { name: 'Pontilhão', locationType: 'comunidade' },
      { name: 'Praça da Concórdia', locationType: 'praca' },
      { name: 'Vila Natal', locationType: 'comunidade' },

      // Becos (14)
      { name: 'Beco do Areal', locationType: 'beco' },
      { name: 'Beco da Estação de Trem', locationType: 'beco', reference: 'Avenida Nossa Senhora das Graças' },
      { name: 'Beco do Comércio', locationType: 'beco', reference: 'Azul' },
      { name: 'Beco dos Anjos', locationType: 'beco', reference: 'Azul' },
      { name: 'Beco dos Caboclos', locationType: 'beco', reference: 'Rua Marcílio Dias' },
      { name: 'Beco dos Cajueiros', locationType: 'beco' },
      { name: 'Beco dos Milagres', locationType: 'beco' },
      { name: 'Beco dos Mineiros', locationType: 'beco' },
      { name: 'Beco Doutor Leal', locationType: 'beco', reference: 'Esperança/Azul' },
      { name: 'Beco Getúlio Vargas', locationType: 'beco' },
      { name: 'Beco Isa', locationType: 'beco', reference: 'Esperança' },
      { name: 'Beco Iza', locationType: 'beco', reference: 'Esperança' },
      { name: 'Beco São Geraldo', locationType: 'beco' },
      { name: 'Beco Sargento Davi', locationType: 'beco', reference: 'Próx. Praça' },

      // Ruas (57)
      { name: 'Rua Almirante Genésio', locationType: 'rua' },
      { name: 'Rua Amaro Rangel', locationType: 'rua' },
      { name: 'Rua Araxá', locationType: 'rua' },
      { name: 'Rua Areal', locationType: 'rua' },
      { name: 'Rua Armando Sodré', locationType: 'rua' },
      { name: 'Rua Atiba', locationType: 'rua', reference: 'Galileu' },
      { name: 'Rua Comandante Gracindo de Sá', locationType: 'rua', reference: 'Pistão' },
      { name: 'Rua Conselheiro da Paz', locationType: 'rua' },
      { name: 'Rua da Estação', locationType: 'rua', reference: 'Nossa Senhora das Graças' },
      { name: 'Rua da Felicidade', locationType: 'rua' },
      { name: 'Rua da Glória', locationType: 'rua' },
      { name: 'Rua Dalva', locationType: 'rua' },
      { name: 'Rua Darcy Vargas', locationType: 'rua' },
      { name: 'Rua do Comércio', locationType: 'rua' },
      { name: 'Rua do Rosário', locationType: 'rua' },
      { name: 'Rua dos Cajueiros', locationType: 'rua' },
      { name: 'Rua dos Milagres', locationType: 'rua' },
      { name: 'Rua dos Mineiros', locationType: 'rua' },
      { name: 'Rua Doutor Leal', locationType: 'rua' },
      { name: 'Rua Esperança', locationType: 'rua' },
      { name: 'Rua Espírito Santo', locationType: 'rua' },
      { name: 'Rua Galileu', locationType: 'rua' },
      { name: 'Rua Getúlio Vargas', locationType: 'rua' },
      { name: 'Rua Gil Mota', locationType: 'rua', reference: 'Próx. Abóbora' },
      { name: 'Rua Goiás', locationType: 'rua' },
      { name: 'Rua Guarani', locationType: 'rua' },
      { name: 'Rua Isa', locationType: 'rua' },
      { name: 'Rua Iza', locationType: 'rua' },
      { name: 'Rua João Alberto', locationType: 'rua' },
      { name: 'Rua João Pinto', locationType: 'rua' },
      { name: 'Rua Joaquim Silva', locationType: 'rua' },
      { name: 'Rua José Maria Belo', locationType: 'rua' },
      { name: 'Rua Lafaiete Souto', locationType: 'rua' },
      { name: 'Rua Marcílio Dias', locationType: 'rua', reference: 'Beco dos Caboclos' },
      { name: 'Rua Marquês de Herval', locationType: 'rua' },
      { name: 'Rua Monsenhor Távora', locationType: 'rua' },
      { name: 'Rua Projetada', locationType: 'rua' },
      { name: 'Rua Provisória', locationType: 'rua' },
      { name: 'Rua Quinze de Agosto', locationType: 'rua', reference: 'Próx. Fundão' },
      { name: 'Rua Santa Filomena', locationType: 'rua' },
      { name: 'Rua Santa Laura', locationType: 'rua' },
      { name: 'Rua Santa Luzia', locationType: 'rua' },
      { name: 'Rua Santa Terezinha', locationType: 'rua' },
      { name: 'Rua Santo Antônio', locationType: 'rua' },
      { name: 'Rua Santos Dumont', locationType: 'rua' },
      { name: 'Rua Santos Peixeiro', locationType: 'rua' },
      { name: 'Rua São José', locationType: 'rua' },
      { name: 'Rua São Manuel', locationType: 'rua' },
      { name: 'Rua São Miguel', locationType: 'rua' },
      { name: 'Rua São Paulo', locationType: 'rua' },
      { name: 'Rua Sargento Davi', locationType: 'rua' },
      { name: 'Rua Senhor do Bonfim', locationType: 'rua' },
      { name: 'Rua Tamoios', locationType: 'rua' },
      { name: 'Rua Vieira Fazenda', locationType: 'rua' },
      { name: 'Rua Vila Jardim', locationType: 'rua' },
      { name: 'Rua Vitória', locationType: 'rua' },
      {
        name: 'Rua Viúva Cláudio',
        locationType: 'rua',
        reference: 'Trecho inicial nº 1 a 62 (junto à Av. Dom Hélder Câmara / passagem sob linha férrea)',
        ceps: ['20973-001', '20973-002'],
        aliases: ['Viúva Cláudio', 'Passagem Inferior', 'Entrada Buraco do Lacerda'],
        individualFee: 3.0,
      },

      // Travessas (19)
      { name: 'Travessa Areal', locationType: 'travessa' },
      { name: 'Travessa Darcy Vargas', locationType: 'travessa' },
      { name: 'Travessa do Comércio', locationType: 'travessa' },
      { name: 'Travessa dos Cajueiros', locationType: 'travessa' },
      { name: 'Travessa Doutor Leal', locationType: 'travessa' },
      { name: 'Travessa Espírito Santo', locationType: 'travessa' },
      { name: 'Travessa Getúlio Vargas', locationType: 'travessa' },
      { name: 'Travessa Goiás', locationType: 'travessa' },
      { name: 'Travessa Isa', locationType: 'travessa' },
      { name: 'Travessa Iza', locationType: 'travessa' },
      { name: 'Travessa Jerusalém', locationType: 'travessa' },
      { name: 'Travessa João Alberto', locationType: 'travessa' },
      { name: 'Travessa Macedônia', locationType: 'travessa' },
      { name: 'Travessa Santa Laura', locationType: 'travessa' },
      { name: 'Travessa São José Baixo', locationType: 'travessa' },
      { name: 'Travessa São Manuel', locationType: 'travessa' },
      { name: 'Travessa São Miguel', locationType: 'travessa' },
      { name: 'Travessa Vieira Fazenda', locationType: 'travessa' },
      { name: 'Travessa Viúva Cláudio', locationType: 'travessa', individualFee: 3.0 },
    ],
  },
  {
    id: 'manguinhos',
    neighborhood: 'Manguinhos',
    defaultFee: 2.5,
    estimatedMinutes: 20,
    locations: [
      { name: 'Rua São Daniel', locationType: 'rua', reference: 'Manguinhos' },
      { name: 'Rua Caio Martins', locationType: 'rua', reference: 'Manguinhos' },
      {
        name: 'Conjunto Ex-Combatentes',
        locationType: 'conjunto',
        reference: 'Av. Dom Hélder Câmara · Manguinhos',
        aliases: [
          'Ex-Combatentes',
          'Ex Combatentes',
          'Rua dos Ex-Combatentes',
          'Av. Dom Hélder Câmara Ex-Combatentes',
        ],
        individualFee: 2.0,
      },
      {
        name: 'PAC Manguinhos',
        locationType: 'conjunto',
        reference: 'Av. Dom Hélder Câmara · Blocos 1 a 6',
        aliases: ['PAC', 'PAC Manguinhos', 'Av. Dom Hélder Câmara PAC'],
        complexStructure: PAC_COMPLEX_STRUCTURE,
        individualFee: 2.0,
      },
      {
        name: 'Conjunto CCPL',
        locationType: 'conjunto',
        reference: 'Av. Dom Hélder Câmara · Blocos 1 a 24 (4 andares)',
        aliases: ['CCPL', 'CCPL Manguinhos', 'CCPL Benfica', 'Av. Dom Hélder Câmara CCPL'],
        complexStructure: CCPL_COMPLEX_STRUCTURE,
        individualFee: 2.0,
      },
    ],
  },
  {
    id: 'mandela',
    neighborhood: 'Mandela',
    defaultFee: 3.0,
    estimatedMinutes: 20,
    locations: [
      {
        name: 'Mandela (Geral)',
        locationType: 'comunidade',
        classification: 'Mandela',
        subClassification: 'Genérico',
        subSectors: MANDELA_SUB_AREAS,
        reference: 'Atende Mandela 1, Mandela 2 e Embratel (Rua da Embratel)',
      },
      {
        name: 'Mandela 1',
        locationType: 'comunidade',
        classification: 'Mandela 1',
        subClassification: 'Setor / Área',
        reference: 'Comunidade Mandela 1',
      },
      {
        name: 'Mandela 2',
        locationType: 'comunidade',
        classification: 'Mandela 2',
        subClassification: 'Setor / Área',
        reference: 'Comunidade Mandela 2',
      },
      {
        name: 'Rua da Embratel',
        locationType: 'rua',
        classification: 'Embratel',
        subClassification: 'Rua da Embratel',
        reference: 'Empresa de comunicação — área Embratel (não usar nomenclatura 3)',
      },
      ...MANDELA_VALID_NUMBERS.map<RawLocationSeed>((n) => ({
        name: `Rua ${n}`,
        locationType: 'rua',
        classification: 'Mandela',
        subClassification: 'Ruas',
        subSectors: MANDELA_SUB_AREAS,
        reference: 'Mandela 1, Mandela 2 ou Embratel',
      })),
      ...MANDELA_VALID_NUMBERS.map<RawLocationSeed>((n) => ({
        name: `Quadra ${n}`,
        locationType: 'conjunto',
        classification: 'Mandela',
        subClassification: 'Quadras',
        subSectors: MANDELA_SUB_AREAS,
        reference: 'Mandela 1, Mandela 2 ou Embratel',
      })),
    ],
  },
  {
    id: 'fiocruz',
    neighborhood: 'Fiocruz',
    defaultFee: 3.0,
    estimatedMinutes: 25,
    locations: [
      {
        name: 'Fiocruz — Portaria / Geral',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Portarias / Campus Manguinhos',
        ceps: ['21040-900', '21040-360'],
        defaultNumber: '4365',
        aliases: [
          'Fiocruz',
          'Fundação Oswaldo Cruz',
          'Campus Manguinhos',
          'Av. Brasil 4365',
          'Avenida Brasil 4365',
          'Portaria Fiocruz',
        ],
        subSectors: [
          'Portaria Principal (Av. Brasil)',
          'Portaria Leopoldo Bulhões',
          'Portaria Expansão (Maré)',
          'Recepção Central',
          'Estacionamento / Transporte',
        ],
        reference: 'Campus Manguinhos · Av. Brasil, 4365 · Fundação Oswaldo Cruz',
      },
      {
        name: 'Fiocruz — Presidência & Castelo Mourisco',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Presidência / Gestão Central',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'Castelo Mourisco',
          'Castelo Fiocruz',
          'Presidência Fiocruz',
          'Vice-Presidência',
          'VPEIC',
          'VPPIS',
          'VPAAPS',
          'CCS Fiocruz',
        ],
        subSectors: [
          'Castelo Mourisco (Recepção)',
          'Gabinete da Presidência',
          'Vice-Presidências (VPEIC / VPPIS / VPAAPS)',
          'Comunicação Social (CCS)',
          'Residência Oficial',
        ],
        reference: 'Pavilhão Mourisco e Vice-Presidências · Campus Manguinhos',
      },
      {
        name: 'Fiocruz — Bio-Manguinhos',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Imunobiológicos',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'Bio-Manguinhos',
          'Biomanguinhos',
          'Bio Manguinhos',
          'Centro Henrique Penna',
          'CHP Bio-Manguinhos',
          'CPV',
          'CTV',
        ],
        subSectors: [
          'Portaria / Recepção Bio-Manguinhos',
          'Centro Henrique Penna (CHP)',
          'Pavilhão Rocha Lima (Bio)',
          'Produção de Vacinas (CPV / CTV)',
          'Administração / Gestão',
          'Almoxarifado / Logística',
        ],
        reference: 'Instituto de Tecnologia em Imunobiológicos · Av. Brasil, 4365',
      },
      {
        name: 'Fiocruz — ENSP',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Escola / Saúde Pública',
        ceps: ['21041-210', '21040-900'],
        defaultNumber: '1480',
        aliases: [
          'ENSP',
          'Escola Nacional de Saúde Pública',
          'Sergio Arouca',
          'Rua Leopoldo Bulhões 1480',
          'CSEGSF',
          'Centro de Saúde Escola',
          'CESTEH',
        ],
        subSectors: [
          'Prédio Ernani Braga (Principal)',
          'Centro de Saúde Escola (CSEGSF)',
          'CESTEH (Saúde do Trabalhador)',
          'Salão Internacional / Auditório',
          'Biblioteca / Secretaria Acadêmica',
          'Prédio Joaquim Cardoso de Melo',
        ],
        reference: 'Escola Nacional de Saúde Pública Sergio Arouca · R. Leopoldo Bulhões, 1480',
      },
      {
        name: 'Fiocruz — INI',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Hospital e Infectologia',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'INI',
          'IPEC',
          'Hospital Evandro Chagas',
          'Centro Hospitalar Fiocruz',
          'CH-INI',
          'Infectologia Fiocruz',
        ],
        subSectors: [
          'Centro Hospitalar (CH-INI)',
          'Hospital Evandro Chagas',
          'Ambulatório',
          'Pavilhão de Ensino',
          'Laboratórios',
          'Administração',
        ],
        reference: 'Instituto Nacional de Infectologia Evandro Chagas',
      },
      {
        name: 'Fiocruz — IOC',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Pesquisa Biomédica',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'IOC',
          'Instituto Oswaldo Cruz',
          'Pavilhão Leônidas Deane',
          'Pavilhão Arthur Neiva',
          'Pavilhão Ozório de Almeida',
          'Pavilhão Carlos Chagas',
          'Pavilhão Hélio e Peggy Pereira',
        ],
        subSectors: [
          'Pavilhão Leônidas Deane',
          'Pavilhão Arthur Neiva',
          'Pavilhão Ozório de Almeida',
          'Pavilhão Rocha Lima',
          'Pavilhão Carlos Chagas',
          'Pavilhão Hélio e Peggy Pereira',
          'Administração / Diretoria',
        ],
        reference: 'Instituto Oswaldo Cruz · Pavilhões de Pesquisa',
      },
      {
        name: 'Fiocruz — EPSJV',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Escola / Ensino Técnico',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'EPSJV',
          'Politécnico',
          'Escola Politécnica',
          'Joaquim Venâncio',
          'Poli Fiocruz',
        ],
        subSectors: [
          'Recepção / Secretaria Escolar',
          'Biblioteca Emília Bustamante',
          'Laboratórios de Ensino',
          'Auditório / Pátio Circular',
          'Administração',
        ],
        reference: 'Escola Politécnica de Saúde Joaquim Venâncio',
      },
      {
        name: 'Fiocruz — COC & Museu da Vida',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Cultura, História e Patrimônio',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'COC',
          'Casa de Oswaldo Cruz',
          'Museu da Vida',
          'CDHS',
          'Tenda da Ciência',
          'Cavalariça Fiocruz',
        ],
        subSectors: [
          'CDHS (Centro de Documentação)',
          'Museu da Vida (Recepção)',
          'Tenda da Ciência',
          'Prédio da Cavalariça',
          'Oficina-Escola / Restauração',
        ],
        reference: 'Casa de Oswaldo Cruz · CDHS e Museu da Vida',
      },
      {
        name: 'Fiocruz — ICICT',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Informação e Biblioteca',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'ICICT',
          'Biblioteca de Manguinhos',
          'Haity Moussatché',
          'VideoSaúde',
          'CTIC Fiocruz',
        ],
        subSectors: [
          'Pavilhão Haity Moussatché',
          'Biblioteca de Manguinhos',
          'VideoSaúde Distribuidora',
          'Centro de Tecnologia (CTIC)',
          'Administração',
        ],
        reference: 'Instituto de Comunicação e Informação Científica e Tecnológica em Saúde',
      },
      {
        name: 'Fiocruz — INCQS',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Controle de Qualidade',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'INCQS',
          'Controle de Qualidade Fiocruz',
          'Bloco INCQS',
        ],
        subSectors: [
          'Recepção / Protocolo',
          'Departamento de Química / Farmacologia',
          'Departamento de Microbiologia / Imunologia',
          'Laboratórios',
          'Administração',
        ],
        reference: 'Instituto Nacional de Controle de Qualidade em Saúde',
      },
      {
        name: 'Fiocruz — ICTB',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Biomodelos',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'ICTB',
          'CECAL',
          'Biomodelos Fiocruz',
          'Biotério Fiocruz',
        ],
        subSectors: [
          'Recepção / Portaria ICTB',
          'Coordenação de Criação / Biotério',
          'Laboratório de Controle de Qualidade',
          'Administração',
        ],
        reference: 'Instituto de Ciência e Tecnologia em Biomodelos (antigo Cecal)',
      },
      {
        name: 'Fiocruz — COGIC',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Coordenação / Infraestrutura',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'COGIC',
          'DIRAC',
          'Manutenção Fiocruz',
          'Infraestrutura Fiocruz',
          'Oficinas Fiocruz',
        ],
        subSectors: [
          'Administração / Recepção COGIC',
          'Serralheria',
          'Elétrica',
          'Alvenaria / Obras',
          'Refrigeração / Hidráulica',
          'Transporte / Garagem',
        ],
        reference: 'Coordenação-Geral de Infraestrutura dos Campi',
      },
      {
        name: 'Fiocruz — COGEAD & COGEPE',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Coordenações / Administração e RH',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'COGEAD',
          'COGEPE',
          'DIRAD',
          'DIREH',
          'Pavilhão Quinino',
          'Quinino Fiocruz',
          'NUST',
          'RH Fiocruz',
        ],
        subSectors: [
          'Pavilhão Quinino (Cogead / Diretoria)',
          'COGEPE (Gestão de Pessoas / RH)',
          'NUST (Saúde do Trabalhador)',
          'Almoxarifado Central / Patrimônio',
          'Protocolo / Licitações',
        ],
        reference: 'Gestão Administrativa (Cogead) e Gestão de Pessoas (Cogepe) · Pavilhão Quinino',
      },
      {
        name: 'Fiocruz — Campus Maré (Expansão)',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Campus Maré / Prédio da Expansão',
        ceps: ['21040-361'],
        defaultNumber: '4036',
        aliases: [
          'Expansão Fiocruz',
          'Prédio da Expansão',
          'Campus Maré',
          'Av. Brasil 4036',
          'Fiotec',
          'Canal Saúde',
          'Editora Fiocruz',
          'COGETIC',
          'COGEPLAN',
        ],
        subSectors: [
          'Portaria / Recepção Expansão',
          'Fiotec',
          'Canal Saúde / Editora Fiocruz',
          'COGETIC (TI / Informática)',
          'COGEPLAN (Planejamento)',
          'Salas de Ensino / Auditório',
        ],
        reference: 'Prédio da Expansão · Av. Brasil, 4036 (Maré / Manguinhos)',
      },
      {
        name: 'Fiocruz — Asfoc-SN & Convivência',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Sindicato, Creche e Serviços',
        ceps: ['21040-900'],
        defaultNumber: '4365',
        aliases: [
          'Asfoc',
          'Asfoc-SN',
          'Sindicato Fiocruz',
          'Estação Asfoc',
          'Creche Fiocruz',
          'Sede Asfoc',
        ],
        subSectors: [
          'Sede Asfoc-SN (Recepção)',
          'Estação Asfoc / Quadra',
          'Creche Fiocruz',
          'Posto Bancário / Correios',
        ],
        reference: 'Sede Asfoc-SN, Estação Asfoc e Creche Fiocruz · Campus Manguinhos',
      },
      {
        name: 'Fiocruz — Farmanguinhos (Manguinhos)',
        locationType: 'empresa',
        classification: 'Fiocruz',
        subClassification: 'Instituto / Tecnologia em Fármacos',
        ceps: ['21041-250', '21040-900'],
        defaultNumber: '100',
        aliases: [
          'Farmanguinhos',
          'Far-Manguinhos',
          'Rua Sizenando Nabuco 100',
          'Sizenando Nabuco',
        ],
        subSectors: [
          'Recepção / Portaria Farmanguinhos',
          'Laboratórios de Pesquisa',
          'Ensino / Pós-Graduação',
          'Administração',
        ],
        reference: 'Unidade Manguinhos · R. Sizenando Nabuco, 100 (Campus Manguinhos)',
      },
    ],
  },
  {
    id: 'mangueira',
    neighborhood: 'Mangueira',
    estimatedMinutes: 30,
    locations: [],
  },
  {
    id: 'maracana',
    neighborhood: 'Maracanã',
    estimatedMinutes: 35,
    locations: [],
  },
  {
    id: 'maria-da-graca',
    neighborhood: 'Maria da Graça',
    estimatedMinutes: 25,
    locations: [
      { name: 'Rua Ferreira Cardoso', locationType: 'rua' },
      { name: 'Rua Miguel Ângelo', locationType: 'rua' },
      { name: 'Rua Pires de Carvalho', locationType: 'rua' },
      { name: 'Rua Silva Rosa', locationType: 'rua' },
    ],
  },
  {
    id: 'pac',
    neighborhood: 'PAC',
    streets: 'Av. Dom Hélder Câmara · Blocos 1 a 6 (PAC Manguinhos)',
    defaultFee: 2.0,
    estimatedMinutes: 20,
    locations: [],
  },
  {
    id: 'piedade',
    neighborhood: 'Piedade',
    estimatedMinutes: 35,
    locations: [],
  },
  {
    id: 'pilares',
    neighborhood: 'Pilares',
    estimatedMinutes: 30,
    locations: [],
  },
  {
    id: 'riachuelo',
    neighborhood: 'Riachuelo',
    estimatedMinutes: 30,
    locations: [
      { name: 'Rua Carlos Costa', locationType: 'rua' },
      { name: 'Rua Dom Bôsco', locationType: 'rua' },
      { name: 'Rua Flack', locationType: 'rua' },
      { name: 'Rua Magalhães Castro', locationType: 'rua' },
    ],
  },
  {
    id: 'rocha',
    neighborhood: 'Rocha',
    estimatedMinutes: 30,
    locations: [
      { name: 'Rua Doutor Garnier', locationType: 'rua' },
      { name: 'Rua General Belford', locationType: 'rua' },
    ],
  },
  {
    id: 'sampaio',
    neighborhood: 'Sampaio',
    estimatedMinutes: 30,
    locations: [
      { name: 'Rua Cadete Polônia', locationType: 'rua' },
      { name: 'Rua Luís Zancheta', locationType: 'rua' },
      { name: 'Rua Manuel Cotrim', locationType: 'rua' },
      { name: 'Rua Mariana Portela', locationType: 'rua' },
    ],
  },
  {
    id: 'sao-cristovao',
    neighborhood: 'São Cristóvão',
    estimatedMinutes: 35,
    locations: [
      {
        name: 'Rua Ricardo Machado',
        locationType: 'rua',
        reference: 'Referência específica: nº 891 (cadastro único sem duplicação)',
      },
    ],
  },
  {
    id: 'tijuca',
    neighborhood: 'Tijuca',
    estimatedMinutes: 40,
    locations: [],
  },
  {
    id: 'triagem',
    neighborhood: 'Triagem',
    estimatedMinutes: 25,
    locations: [
      {
        name: 'Rua Bérgamo',
        locationType: 'rua',
        reference: 'Conjunto Habitacional de Triagem',
      },
    ],
  },
];

export interface OfficialDuplicateConsolidation {
  neighborhood: string;
  keptName: string;
  consolidatedVariants: string[];
  reason: string;
}

export const OFFICIAL_DUPLICATE_CONSOLIDATIONS: OfficialDuplicateConsolidation[] = [
  {
    neighborhood: 'Triagem',
    keptName: 'Rua Bérgamo',
    consolidatedVariants: ['Rua Bergamo', 'Rua Bérgamo'],
    reason:
      'Logradouro em Triagem consolidado com grafia oficial acentuada: Rua Bérgamo.',
  },
  {
    neighborhood: 'Jacarezinho',
    keptName: 'Rua Quinze de Agosto',
    consolidatedVariants: ['15 - Quinze de Agosto', 'Quinze de Agosto 15', 'Rua Quinze de Agosto'],
    reason:
      'Registros numéricos semelhantes consolidados em cadastro único oficial (Rua Quinze de Agosto).',
  },
  {
    neighborhood: 'Jacarezinho',
    keptName: 'Rua Santo Antônio',
    consolidatedVariants: ['Rua Santo Antônio', 'Rua Santos Antônio'],
    reason:
      'Variação ortográfica consolidada em cadastro único oficial (Rua Santo Antônio).',
  },
  {
    neighborhood: 'Jacaré',
    keptName: 'Conjunto Habitacional COHAB',
    consolidatedVariants: [
      'Apê/COHAB',
      'Av. Dom Hélder Câmara 1501',
      'Av. Dom Hélder Câmara 1495',
    ],
    reason:
      'Apelidos e números prediais unificados em entidade canônica única com aliases invisíveis e taxa fixa R$ 0,00.',
  },
];

export function isOfficialNeighborhood(neighborhoodName: string): boolean {
  const target = normalizeTextKey(neighborhoodName);
  if (!target) return false;
  return INITIAL_NEIGHBORHOOD_GROUPS.some(
    (g) => normalizeTextKey(g.neighborhood) === target
  );
}

export function isOfficialLocation(
  neighborhoodName: string,
  locationName: string,
  locationType?: DeliveryLocationType
): boolean {
  const targetNeighborhood = normalizeTextKey(neighborhoodName);
  const group = INITIAL_NEIGHBORHOOD_GROUPS.find(
    (g) => normalizeTextKey(g.neighborhood) === targetNeighborhood
  );
  if (!group) return false;

  const resolvedType = detectLocationType(locationName, locationType);
  const targetKey = canonicalLocationKey(locationName, resolvedType);

  return group.locations.some((raw) => {
    const rawType = detectLocationType(raw.name, raw.locationType);
    return canonicalLocationKey(raw.name, rawType) === targetKey;
  });
}

export interface ConferenceNeighborhoodSummary {
  id: string;
  neighborhood: string;
  defaultFee: number;
  active: boolean;
  inOfficialList: boolean;
  locationsCount: number;
  activeCount: number;
  inactiveCount: number;
  reviewPendingCount: number;
}

export interface ConferenceDuplicateEntry {
  neighborhood: string;
  key: string;
  names: string[];
  source: 'lista_inicial_consolidada' | 'duplicidade_banco';
  reason: string;
}

export interface DeliveryConferenceReport {
  generatedAtIso: string;
  registeredNeighborhoods: ConferenceNeighborhoodSummary[];
  locationsByNeighborhood: Array<{
    neighborhood: string;
    zoneId: string;
    inOfficialList: boolean;
    defaultFee: number;
    locations: DeliveryLocation[];
  }>;
  duplicatesFound: ConferenceDuplicateEntry[];
  recordsNeedingConfirmation: DeliveryLocation[];
  unlistedNeighborhoods: DeliveryZone[];
  unlistedLocations: DeliveryLocation[];
  totals: {
    totalNeighborhoods: number;
    totalLocations: number;
    totalValidUniqueLocations: number;
    totalActiveLocations: number;
    totalInitialZeroFeeLocations: number;
    totalDuplicatesFound: number;
    totalNeedingConfirmation: number;
    totalUnlistedRecords: number;
  };
}

export function buildDeliveryConferenceReport(
  zones: DeliveryZone[],
  locations: DeliveryLocation[]
): DeliveryConferenceReport {
  const zonesMap = new Map(zones.map((z) => [z.id, z]));

  const registeredNeighborhoods: ConferenceNeighborhoodSummary[] = zones
    .map((z) => {
      const zLocs = locations.filter((l) => l.zoneId === z.id);
      return {
        id: z.id,
        neighborhood: z.neighborhood,
        defaultFee: Number(z.fee ?? 0),
        active: z.active,
        inOfficialList: isOfficialNeighborhood(z.neighborhood),
        locationsCount: zLocs.length,
        activeCount: zLocs.filter((l) => l.active).length,
        inactiveCount: zLocs.filter((l) => !l.active).length,
        reviewPendingCount: zLocs.filter((l) => Boolean(l.reviewPending)).length,
      };
    })
    .sort((a, b) => a.neighborhood.localeCompare(b.neighborhood, 'pt-BR'));

  const locationsByNeighborhood = zones
    .map((z) => ({
      neighborhood: z.neighborhood,
      zoneId: z.id,
      inOfficialList: isOfficialNeighborhood(z.neighborhood),
      defaultFee: Number(z.fee ?? 0),
      locations: locations
        .filter((l) => l.zoneId === z.id)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }))
    .sort((a, b) => a.neighborhood.localeCompare(b.neighborhood, 'pt-BR'));

  // Detect any canonical duplicates in current DB + include known original-list consolidations
  const duplicatesFound: ConferenceDuplicateEntry[] = OFFICIAL_DUPLICATE_CONSOLIDATIONS.map(
    (c) => ({
      neighborhood: c.neighborhood,
      key: canonicalLocationKey(c.keptName, 'rua'),
      names: c.consolidatedVariants,
      source: 'lista_inicial_consolidada',
      reason: c.reason,
    })
  );

  const groupedByCanonical = new Map<string, DeliveryLocation[]>();
  for (const loc of locations) {
    const k = `${loc.zoneId}::${canonicalLocationKey(loc.name, loc.locationType)}`;
    const list = groupedByCanonical.get(k);
    if (list) list.push(loc);
    else groupedByCanonical.set(k, [loc]);
  }
  groupedByCanonical.forEach((group, key) => {
    if (group.length > 1) {
      duplicatesFound.push({
        neighborhood: group[0].neighborhood,
        key,
        names: group.map((g) => g.name),
        source: 'duplicidade_banco',
        reason: `${group.length} registros equivalentes encontrados no cadastro atual.`,
      });
    }
  });

  const recordsNeedingConfirmation = locations.filter((l) => Boolean(l.reviewPending));
  const unlistedNeighborhoods = zones.filter((z) => !isOfficialNeighborhood(z.neighborhood));
  const unlistedLocations = locations.filter(
    (l) => !isOfficialLocation(l.neighborhood, l.name, l.locationType)
  );

  const uniqueKeys = new Set(
    locations.map((l) => `${l.zoneId}::${canonicalLocationKey(l.name, l.locationType)}`)
  );

  const totalInitialZeroFeeLocations = locations.filter(
    (l) => computeEffectiveFee(l, zonesMap.get(l.zoneId)) === 0
  ).length;

  return {
    generatedAtIso: new Date().toISOString(),
    registeredNeighborhoods,
    locationsByNeighborhood,
    duplicatesFound,
    recordsNeedingConfirmation,
    unlistedNeighborhoods,
    unlistedLocations,
    totals: {
      totalNeighborhoods: zones.length,
      totalLocations: locations.length,
      totalValidUniqueLocations: uniqueKeys.size,
      totalActiveLocations: locations.filter((l) => l.active).length,
      totalInitialZeroFeeLocations,
      totalDuplicatesFound: duplicatesFound.length,
      totalNeedingConfirmation: recordsNeedingConfirmation.length,
      totalUnlistedRecords: unlistedNeighborhoods.length + unlistedLocations.length,
    },
  };
}

export function buildSeedDeliveryZones(): DeliveryZone[] {
  return INITIAL_NEIGHBORHOOD_GROUPS.map((group) => ({
    id: group.id,
    neighborhood: group.neighborhood,
    streets:
      group.streets ||
      (group.locations.length > 0
        ? `${group.locations.length} local(is) cadastrado(s)`
        : 'Cobertura por bairro · busca por CEP ativa'),
    fee: typeof group.defaultFee === 'number' ? group.defaultFee : 0.0,
    estimatedMinutes: group.estimatedMinutes,
    active: true,
  })).sort((a, b) => comparePtBrAlpha(a.neighborhood, b.neighborhood));
}

export function buildSeedDeliveryLocations(): DeliveryLocation[] {
  const result: DeliveryLocation[] = [];

  for (const group of INITIAL_NEIGHBORHOOD_GROUPS) {
    const zoneDefaultFee = typeof group.defaultFee === 'number' ? group.defaultFee : 0.0;
    const seenKeys = new Set<string>();
    for (const raw of group.locations) {
      const locType = detectLocationType(raw.name, raw.locationType);
      const key = canonicalLocationKey(raw.name, locType);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const hasIndividualFee = typeof raw.individualFee === 'number';
      const effectiveFee = hasIndividualFee ? raw.individualFee! : zoneDefaultFee;
      const id = `loc-${group.id}-${slugifyAscii(raw.name)}`;
      result.push({
        id,
        zoneId: group.id,
        neighborhood: group.neighborhood,
        name: raw.name,
        reference: raw.reference || '',
        ...(raw.ceps && raw.ceps.length > 0 ? { ceps: [...raw.ceps] } : {}),
        ...(raw.aliases && raw.aliases.length > 0 ? { aliases: [...raw.aliases] } : {}),
        ...(raw.defaultNumber ? { defaultNumber: raw.defaultNumber } : {}),
        ...(raw.complexStructure ? { complexStructure: raw.complexStructure } : {}),
        locationType: locType,
        ...(raw.classification ? { classification: raw.classification } : {}),
        ...(raw.subClassification ? { subClassification: raw.subClassification } : {}),
        ...(raw.subSectors && raw.subSectors.length > 0
          ? { subSectors: [...raw.subSectors] }
          : {}),
        usesZoneDefaultFee: !hasIndividualFee,
        individualFee: hasIndividualFee ? raw.individualFee! : null,
        effectiveFee,
        active: true,
        reviewPending: Boolean(raw.reviewPending),
        reviewNote: raw.reviewNote || '',
      });
    }
  }

  return result.sort(
    (a, b) =>
      comparePtBrAlpha(a.name, b.name) ||
      comparePtBrAlpha(a.neighborhood, b.neighborhood)
  );
}

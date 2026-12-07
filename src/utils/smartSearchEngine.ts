export type SearchScope = 'cliente' | 'adm' | 'dev';

export type SearchIntentId =
  | 'pix-payment-qr'
  | 'pix-voice-narrator'
  | 'marketing-app-qr'
  | 'domain-link-registro'
  | 'orders-queue'
  | 'kitchen-kds'
  | 'delivery-zones'
  | 'finance-control'
  | 'team-config'
  | 'safety-academy'
  | 'menu-catalog'
  | 'customer-delivery-address'
  | 'customer-payment-info'
  | 'customer-store-info'
  | 'customer-orders';

export interface SmartSearchEntry {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  pathLabel?: string;
  keywords?: string[];
  body?: string;
  intentId?: SearchIntentId;
  badgeText?: string;
  badgeTone?: 'olive' | 'gold' | 'neutral';
  thumbnailUrl?: string;
  priority?: number;
  onSelect: () => void;
}

export interface SmartSearchDetailedResult {
  entry: SmartSearchEntry;
  score: number;
  matchedTokens: number;
  totalTokens: number;
  intentLabel?: string;
}

export interface SmartSearchQuickChip {
  label: string;
  query?: string;
  onSelect?: () => void;
}

export interface QueryIntentSummary {
  meaningfulTokens: string[];
  topIntent: {
    id: SearchIntentId;
    label: string;
    matchedCount: number;
    confidence: number;
  } | null;
}

const RECENT_STORAGE_PREFIX = 'farofa_smart_search_recent_v1_';
const MAX_RECENT_SEARCHES = 4;

/**
 * Palavras de ligação comuns em português ignoradas em buscas compostas
 * para extrair apenas os termos que carregam intenção real (custo zero, 100% local).
 */
const PT_STOPWORDS = new Set<string>([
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
  'sem',
  'e',
  'ou',
  'um',
  'uma',
  'uns',
  'umas',
  'que',
  'qual',
  'onde',
  'fica',
  'esta',
  'estao',
  'ver',
  'abrir',
  'achar',
  'buscar',
  'procurar',
  'conferir',
  'checar',
  'testar',
  'meu',
  'minha',
  'meus',
  'minhas',
  'nosso',
  'nossa',
  'ao',
  'aos',
  'pelo',
  'pela',
  'como',
  'quero',
  'preciso',
  'fazer',
  'fazendo',
  'botar',
  'colocar',
  'aqui',
  'isso',
  'esse',
  'essa',
  'este',
  'tudo',
  'sobre',
  'posso',
  'consigo',
  'gostaria',
  'estou',
  'to',
  'ta',
  'nao',
  'achando',
  'usar',
  'ter',
  'dar',
  'ir',
]);

/**
 * Clusters de finalidade (intenções operacionais) — reconhecem quando 2, 3, 4 ou 5+
 * palavras-chave apontam juntas para o mesmo objetivo (ex: "pix pagamento bradesco walter loja").
 */
interface IntentClusterDef {
  id: SearchIntentId;
  label: string;
  coreTerms: readonly string[];
  supportingTerms: readonly string[];
}

const SEARCH_INTENT_CLUSTERS: readonly IntentClusterDef[] = [
  {
    id: 'pix-payment-qr',
    label: 'QR Code & Dados do PIX de Pagamento',
    coreTerms: [
      'pix',
      'qrcode',
      'qr',
      'pagamento',
      'pagar',
      'bradesco',
      'walter',
      'viana',
      'brcode',
      'copiacola',
      'chave',
      'titular',
      'banco',
      'conta',
    ],
    supportingTerms: [
      'loja',
      'codigo',
      'receber',
      'recebimento',
      'transferencia',
      'deposito',
      'conferencia',
      'oficial',
      'farofa',
      'suburbana',
      'balcao',
      'cliente',
      '99171',
      '9686',
    ],
  },
  {
    id: 'pix-voice-narrator',
    label: 'Central de Voz, Áudios & Narradora de PIX',
    coreTerms: ['narradora', 'voz', 'macrodroid', 'alerta', 'audio', 'audios', 'gravar', 'gravacao', 'microfone', 'falado', 'falar'],
    supportingTerms: ['pix', 'som', 'sons', 'notificacao', 'aviso', 'chegou', 'banco', 'walter', 'estudios', 'silenciar', 'mudo'],
  },
  {
    id: 'marketing-app-qr',
    label: 'Divulgação, Artes & QR Code do App',
    coreTerms: [
      'divulgacao',
      'panfleto',
      'panfletos',
      'marketing',
      'cartao',
      'visita',
      'uniforme',
      'camisa',
      'polo',
      'copo',
      'grafica',
      'filipeta',
      'banner',
      'oferta',
      'status',
      'feed',
      'instagram',
    ],
    supportingTerms: [
      'qrcode',
      'qr',
      'arte',
      'artes',
      'whatsapp',
      'app',
      'site',
      'link',
      'compartilhar',
      'cupom',
      'promocao',
      'suco',
      'faixa',
      'imprimir',
    ],
  },
  {
    id: 'domain-link-registro',
    label: 'Registrar Domínio Próprio (.com.br · Registro.br) & Link Oficial',
    coreTerms: [
      'dominio',
      'dominios',
      'combr',
      'registrobr',
      'registro',
      'registrar',
      'farofasuburbana',
      'dns',
      'cname',
      'url',
      'site',
      'hospedagem',
      'publicar',
    ],
    supportingTerms: [
      'link',
      'oficial',
      'endereco',
      'web',
      'comprar',
      'apontar',
      'conectar',
      'vincular',
      'qrcode',
      'compartilhar',
      'rota',
      'rotas',
      'br',
      'propio',
      'proprio',
    ],
  },
  {
    id: 'orders-queue',
    label: 'Pedidos, Comandas & Impressora 80mm',
    coreTerms: ['pedido', 'comanda', 'impressora', 'termica', '80mm', 'fila', 'bobina'],
    supportingTerms: ['imprimir', 'balcao', 'troco', 'talher', 'agendamento', 'bluetooth', 'pix'],
  },
  {
    id: 'kitchen-kds',
    label: 'Cozinha (KDS) & Estoque Rápido',
    coreTerms: ['cozinha', 'kds', 'lote', 'preparo', 'pausar', 'esgotado', 'falta', 'insumo'],
    supportingTerms: ['estoque', 'reposicao', 'compras', 'embalagem', 'h03', 'proteina', 'turno'],
  },
  {
    id: 'delivery-zones',
    label: 'Entregas, Motoboys & Taxas de Bairro',
    coreTerms: ['motoboy', 'entregador', 'taxa', 'bairro', 'logradouro', 'frete', 'rota'],
    supportingTerms: ['entrega', 'rua', 'moto', 'excel', 'csv', 'auditoria', 'retirada'],
  },
  {
    id: 'finance-control',
    label: 'Financeiro, Caixa & Custos',
    coreTerms: ['financeiro', 'caixa', 'lucro', 'custo', 'despesa', 'receita', 'faturamento', 'cmv'],
    supportingTerms: ['relatorio', 'fichatecnica', 'pagamento', 'pix', 'dinheiro', 'cartao', 'diario'],
  },
  {
    id: 'team-config',
    label: 'Equipe, Credenciais & Dados da Loja',
    coreTerms: ['equipe', 'funcionario', 'credencial', 'cracha', 'cnh', 'convite', 'permissao'],
    supportingTerms: ['dono', 'senha', 'acesso', 'loja', 'horario', 'endereco', 'whatsapp', 'logo'],
  },
  {
    id: 'safety-academy',
    label: 'Segurança, Primeiros Socorros & Sabedoria',
    coreTerms: [
      'primeiros',
      'primeiro',
      'socorros',
      'socorro',
      'seguranca',
      'queimadura',
      'emergencia',
      'engasgo',
      'alergia',
      'jejum',
      'higienizacao',
      'gastronomia',
      'anvisa',
      'academia',
      'manual',
      'manuais',
      'farmacia',
      'plantacao',
    ],
    supportingTerms: ['corte', 'vida', 'cura', 'natural', 'limpeza', 'agua', 'aula', 'saude', 'samu', 'bombeiro', 'ervas'],
  },
  {
    id: 'menu-catalog',
    label: 'Cardápio, Pratos & Vitrine',
    coreTerms: ['cardapio', 'pratododia', 'vitrine', 'cms', 'bife', 'frango', 'peixe', 'parmegiana'],
    supportingTerms: ['prato', 'bebida', 'porcao', 'preco', 'foto', 'arroz', 'guarnicao', 'domingo'],
  },
  {
    id: 'customer-delivery-address',
    label: 'Endereços, Ruas, Bairros & Taxas de Entrega',
    coreTerms: [
      'endereco',
      'bairro',
      'bairros',
      'rua',
      'beco',
      'travessa',
      'avenida',
      'praca',
      'logradouro',
      'cep',
      'frete',
      'taxa',
      'entrega',
      'locais',
      'cohab',
      'fiocruz',
      'mandela',
      'jacarezinho',
      'cachambi',
      'delcastilho',
      'benfica',
      'manguinhos',
      'higienopolis',
    ],
    supportingTerms: ['casa', 'trabalho', 'salvo', 'valor', 'quanto', 'custa', 'atende', 'chega', 'regiao', 'referencia'],
  },
  {
    id: 'customer-store-info',
    label: 'Horário, Endereço & Contato da Loja',
    coreTerms: ['horario', 'abre', 'fecha', 'funcionamento', 'retirar', 'retirada', 'balcao', 'telefone', 'whatsapp', 'contato', 'localizacao', 'mapa'],
    supportingTerms: ['loja', 'domingo', 'sabado', 'segunda', 'aberto', 'fechado', 'endereco', 'buscar', 'pegar', 'farofa'],
  },
  {
    id: 'customer-payment-info',
    label: 'Formas de Pagamento, Troco & Cupons',
    coreTerms: ['pagamento', 'pagar', 'cartao', 'credito', 'debito', 'voucher', 'dinheiro', 'troco', 'cupom', 'desconto', 'pix'],
    supportingTerms: ['aceita', 'forma', 'formas', 'promocao', 'codigo', 'aniversario', 'brinde'],
  },
  {
    id: 'customer-orders',
    label: 'Meus Pedidos & Acompanhamento',
    coreTerms: ['pedidos', 'acompanhar', 'rastrear', 'historico', 'repetir', 'favoritos'],
    supportingTerms: ['pedido', 'status', 'preparo', 'saiu', 'entregador', 'ultimo', 'anterior'],
  },
];

const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ['refri', 'refrigerante', 'coca', 'guarana', 'lata', 'bebida', 'suco', 'agua'],
  ['bife', 'carne', 'bovina', 'bovinas', 'contra', 'contrafile', 'alcatra', 'figado', 'carne moida'],
  ['frango', 'ave', 'parmegiana', 'grelhado', 'empanado', 'strogonoff'],
  ['peixe', 'pescado', 'file de peixe', 'tilapia', 'merluza'],
  ['porcao', 'porcoes', 'adicional', 'adicionais', 'batata', 'fritas', 'farofa', 'ovo', 'feijao', 'arroz', 'salada'],
  ['frete', 'taxa', 'taxas', 'entrega', 'entregas', 'bairro', 'bairros', 'logradouro', 'rua', 'beco', 'travessa', 'avenida', 'endereco', 'cep', 'locais', 'motoboy', 'entregador'],
  ['horario', 'horarios', 'abre', 'fecha', 'aberto', 'fechado', 'funcionamento', 'expediente'],
  ['retirar', 'retirada', 'balcao', 'buscar', 'pegar', 'localizacao', 'mapa', 'whatsapp', 'telefone', 'contato'],
  ['cupom', 'cupons', 'desconto', 'promocao', 'voucher', 'credito', 'debito', 'dinheiro', 'troco'],
  ['jejum', 'desjejum', 'leve', 'saudavel', 'quebrar jejum', 'digestao'],
  ['cartao', 'whatsapp', 'status', 'divulgacao', 'marketing', 'arte', 'filipeta', 'banner', 'panfleto'],
  ['qrcode', 'qr', 'codigo', 'escaneavel', 'leitura'],
  ['primeiros', 'primeiro', 'socorro', 'socorros', 'primeiros socorros', 'queimadura', 'corte', 'engasgo', 'emergencia', 'alergia', 'acidente', 'seguranca', 'samu', 'bombeiro', 'vida'],
  ['estoque', 'falta', 'pausar', 'esgotado', 'insumo', 'insumos', 'compra', 'reposicao'],
  ['pix', 'pagamento', 'pagar', 'receber', 'recebimento', 'comprovante', 'brcode', 'copiacola', 'chave', 'conta', 'banco', 'titular', 'bradesco'],
  ['caixa', 'financeiro', 'lucro', 'custo', 'ficha', 'dinheiro', 'troco'],
  ['dominio', 'dominios', 'combr', 'registrobr', 'registro', 'registrar', 'comprar', 'link', 'url', 'site', 'dns', 'cname', 'hospedagem', 'publicar', 'farofasuburbana', 'rota', 'rotas'],
  ['zerar', 'reset', 'limpar', 'estreia', 'teste', 'testes', 'cache'],
  ['impressora', 'termica', '80mm', 'imprimir', 'comanda', 'cupom'],
  ['agua', 'fogo', 'ar', 'terra', 'eter', 'elementos', 'hidratacao', 'respiracao'],
  ['paciencia', 'palavra', 'som', 'verbo', 'vibracao', 'espiritual', 'espiritualidade', 'oracao'],
  ['corpo', 'orgao', 'orgaos', 'sinais', 'saude', 'bem estar', 'sintoma', 'cura'],
  ['higiene', 'higienizacao', 'limpeza', 'vinagre', 'bicarbonato', 'sanitizacao', 'anvisa', 'pop'],
  ['prato do dia', 'pratododia', 'especial', 'promocao', 'agendamento', 'domingo'],
  ['pedido', 'pedidos', 'acompanhar', 'status do pedido', 'rastrear', 'carrinho', 'historico'],
  ['favorito', 'favoritos', 'aniversario', 'aniversariante', 'brinde', 'sugestao', 'sugestoes'],
  ['equipe', 'funcionario', 'funcionarios', 'cargo', 'convite', 'permissao', 'rbac', 'senha'],
  ['manutencao', 'flag', 'flags', 'voz', 'audio', 'audios', 'gravar', 'gravacao', 'mineira', 'narradora', 'cofre', 'servidor'],
];

const SYNONYM_LOOKUP: Map<string, string[]> = (() => {
  const map = new Map<string, string[]>();
  SYNONYM_GROUPS.forEach((group) => {
    const normalizedGroup = group.map((term) => normalizeSearchText(term));
    normalizedGroup.forEach((term) => {
      const existing = map.get(term) || [];
      normalizedGroup.forEach((peer) => {
        if (peer !== term && !existing.includes(peer)) {
          existing.push(peer);
        }
      });
      map.set(term, existing);
    });
  });
  return map;
})();

export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(?:\.|^|\s)com\s*(?:\.|\s)+\s*br\b/g, ' combr ')
    .replace(/\bregistro\s*(?:\.|\s)+\s*br\b/g, ' registrobr ')
    .replace(/\bqr\s*[- ]?\s*code\b/g, 'qrcode')
    .replace(/\bcopia\s+e\s+cola\b/g, 'copiacola')
    .replace(/\bprato\s+do\s+dia\b/g, 'pratododia')
    .replace(/\bficha\s+tecnica\b/g, 'fichatecnica')
    .replace(/\bh\s*-\s*03\b/g, 'h03')
    .replace(/[^a-z0-9\s+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PT_ROOT_ALIASES: Record<string, string> = {
  registrar: 'registr',
  registro: 'registr',
  registros: 'registr',
  registrando: 'registr',
  registrado: 'registr',
  configurar: 'configur',
  configuracao: 'configur',
  configuracoes: 'configur',
  cadastrar: 'cadastr',
  cadastro: 'cadastr',
  cadastrado: 'cadastr',
  compartilhar: 'compartilh',
  compartilhada: 'compartilh',
  compartilhado: 'compartilh',
  divulgar: 'divulg',
  divulgacao: 'divulg',
  atualizar: 'atualiz',
  atualizacao: 'atualiz',
  comprar: 'compr',
  compra: 'compr',
  compras: 'compr',
  publicar: 'public',
  publicacao: 'public',
  apontar: 'apont',
  conectar: 'conect',
  conexao: 'conect',
};

/**
 * Redução leve de plural/sufixo e verbos/substantivos em português (sem dependências externas).
 */
function stemPtToken(token: string): string {
  if (token.length <= 3) return token;
  if (PT_ROOT_ALIASES[token]) return PT_ROOT_ALIASES[token];
  if (token.endsWith('oes') && token.length >= 5) return `${token.slice(0, -3)}ao`;
  if (token.endsWith('aes') && token.length >= 5) return `${token.slice(0, -3)}ao`;
  if (token.endsWith('eis') && token.length >= 5) return `${token.slice(0, -3)}el`;
  if (token.endsWith('is') && token.length >= 5) return `${token.slice(0, -2)}il`;
  if (token.endsWith('es') && token.length >= 6 && !token.endsWith('tes')) {
    return token.slice(0, -2);
  }
  if (token.endsWith('s') && token.length >= 4 && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

/**
 * Distância de edição limitada a 1 erro (troca, inserção, remoção ou transposição adjacente)
 * para tolerar digitação rápida no celular (ex: "bradesko", "valter", "pagameto").
 */
function isWithinEditDistanceOne(a: string, b: string): boolean {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;
  if (Math.min(lenA, lenB) < 4) return false;

  let i = 0;
  let j = 0;
  let edits = 0;

  while (i < lenA && j < lenB) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;

    // Transposição adjacente (ex: "qrocde" -> "qrcode")
    if (i + 1 < lenA && j + 1 < lenB && a[i] === b[j + 1] && a[i + 1] === b[j]) {
      i += 2;
      j += 2;
    } else if (lenA > lenB) {
      i += 1;
    } else if (lenB > lenA) {
      j += 1;
    } else {
      i += 1;
      j += 1;
    }
  }

  if (i < lenA || j < lenB) edits += 1;
  return edits <= 1;
}

export function extractMeaningfulTokens(rawQuery: string): string[] {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) return [];

  const rawTokens = normalized.split(' ').filter((t) => t.length >= 1);
  const meaningful = rawTokens.filter(
    (t) => t.length >= 2 && !PT_STOPWORDS.has(t)
  );

  // Deduplica mantendo a ordem digitada
  const source = meaningful.length > 0 ? meaningful : rawTokens;
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const tok of source) {
    if (!seen.has(tok)) {
      seen.add(tok);
      unique.push(tok);
    }
  }
  return unique;
}

function expandTokenSynonyms(token: string): string[] {
  const stemmed = stemPtToken(token);
  const direct = SYNONYM_LOOKUP.get(token) || SYNONYM_LOOKUP.get(stemmed);
  if (direct && direct.length > 0) return direct;
  if (token.length < 3) return [];
  const matches: string[] = [];
  SYNONYM_LOOKUP.forEach((peers, key) => {
    if (key.startsWith(token) || token.startsWith(key) || key.startsWith(stemmed)) {
      if (!matches.includes(key)) matches.push(key);
      peers.slice(0, 4).forEach((p) => {
        if (!matches.includes(p)) matches.push(p);
      });
    }
  });
  return matches.slice(0, 8);
}

function matchesTermList(token: string, stemmed: string, list: readonly string[]): boolean {
  for (const term of list) {
    if (
      term === token ||
      term === stemmed ||
      (token.length >= 3 && (term.startsWith(token) || token.startsWith(term))) ||
      (token.length >= 5 && isWithinEditDistanceOne(token, term))
    ) {
      return true;
    }
  }
  return false;
}

function tokenMatchesText(token: string, stemmed: string, text: string, words: string[]): 'exact' | 'prefix' | 'fuzzy' | null {
  if (!text) return null;
  if (text.includes(token)) {
    return words.includes(token) ? 'exact' : 'prefix';
  }
  if (stemmed !== token && text.includes(stemmed)) {
    return 'prefix';
  }
  if (token.length >= 5) {
    for (const w of words) {
      if (w.length >= 4 && isWithinEditDistanceOne(token, w)) {
        return 'fuzzy';
      }
    }
  }
  return null;
}

/**
 * Analisa todas as palavras-chave digitadas em conjunto e detecta se convergem
 * para uma mesma finalidade (ex: "pix pagamento bradesco walter loja" -> QR Code & Dados do PIX).
 */
export function analyzeQueryIntents(rawQuery: string): QueryIntentSummary {
  const meaningfulTokens = extractMeaningfulTokens(rawQuery);
  if (meaningfulTokens.length === 0) {
    return { meaningfulTokens: [], topIntent: null };
  }

  let best: QueryIntentSummary['topIntent'] = null;
  let bestWeight = 0;

  for (const cluster of SEARCH_INTENT_CLUSTERS) {
    let coreHits = 0;
    let supportHits = 0;

    for (const tok of meaningfulTokens) {
      const stemmed = stemPtToken(tok);
      if (matchesTermList(tok, stemmed, cluster.coreTerms)) {
        coreHits += 1;
      } else if (matchesTermList(tok, stemmed, cluster.supportingTerms)) {
        supportHits += 1;
      }
    }

    const totalHits = coreHits + supportHits;
    if (coreHits === 0 || totalHits === 0) continue;

    // Peso forte para acertos centrais + convergência de múltiplos termos
    const weight = coreHits * 3.2 + supportHits * 1.4 + (totalHits >= 2 ? totalHits * 1.5 : 0);
    const confidence = Math.min(1, totalHits / meaningfulTokens.length);

    if (weight > bestWeight && (totalHits >= 2 || (meaningfulTokens.length === 1 && coreHits === 1))) {
      bestWeight = weight;
      best = {
        id: cluster.id,
        label: cluster.label,
        matchedCount: totalHits,
        confidence,
      };
    }
  }

  return { meaningfulTokens, topIntent: best };
}

export function searchSmartEntriesDetailed(
  entries: SmartSearchEntry[],
  rawQuery: string,
  maxResults = 24
): SmartSearchDetailedResult[] {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return [];

  const { meaningfulTokens: tokens, topIntent } = analyzeQueryIntents(rawQuery);
  if (tokens.length === 0) return [];

  const scored: SmartSearchDetailedResult[] = [];
  const partialFallback: SmartSearchDetailedResult[] = [];

  for (const entry of entries) {
    const normTitle = normalizeSearchText(entry.title);
    const normSubtitle = normalizeSearchText(entry.subtitle || '');
    const normCategory = normalizeSearchText(entry.category);
    const normPath = normalizeSearchText(entry.pathLabel || '');
    const normKeywords = (entry.keywords || []).map((k) => normalizeSearchText(k)).filter(Boolean);
    const normBody = normalizeSearchText(entry.body || '');

    const titleWords = normTitle.split(' ').filter(Boolean);
    const subtitleWords = normSubtitle.split(' ').filter(Boolean);
    const keywordWords = normKeywords.join(' ').split(' ').filter(Boolean);
    const allWords = Array.from(
      new Set([
        ...titleWords,
        ...subtitleWords,
        ...keywordWords,
        ...normCategory.split(' '),
        ...normPath.split(' '),
        ...normBody.split(' '),
      ])
    ).filter(Boolean);

    let score = 0;
    let matchedTokenCount = 0;
    let directMatchedTokenCount = 0;

    // Frase exata ou quase exata
    if (normTitle === normalizedQuery) {
      score += 240;
    } else if (normTitle.startsWith(normalizedQuery)) {
      score += 160;
    } else if (normTitle.includes(normalizedQuery)) {
      score += 125;
    }

    if (normKeywords.some((k) => k === normalizedQuery)) {
      score += 120;
    } else if (normKeywords.some((k) => k.includes(normalizedQuery))) {
      score += 85;
    }

    if (normSubtitle.includes(normalizedQuery)) {
      score += 62;
    }
    if (normCategory.includes(normalizedQuery) || normPath.includes(normalizedQuery)) {
      score += 48;
    }
    if (normBody.includes(normalizedQuery)) {
      score += 32;
    }

    for (const token of tokens) {
      const stemmed = stemPtToken(token);
      let tokenHit = false;
      let directHit = false;

      const titleMatch = tokenMatchesText(token, stemmed, normTitle, titleWords);
      if (titleMatch) {
        score += titleMatch === 'exact' ? 62 : titleMatch === 'prefix' ? 48 : 34;
        tokenHit = true;
        directHit = true;
      }

      const kwText = normKeywords.join(' ');
      const kwMatch = tokenMatchesText(token, stemmed, kwText, keywordWords);
      if (kwMatch) {
        score += kwMatch === 'exact' ? 48 : kwMatch === 'prefix' ? 38 : 26;
        tokenHit = true;
        directHit = true;
      }

      const subMatch = tokenMatchesText(token, stemmed, normSubtitle, subtitleWords);
      if (subMatch) {
        score += subMatch === 'exact' ? 30 : 22;
        tokenHit = true;
        directHit = true;
      }

      if (normCategory.includes(token) || normPath.includes(token)) {
        score += 22;
        tokenHit = true;
        directHit = true;
      }

      if (normBody.includes(token) || (stemmed !== token && normBody.includes(stemmed))) {
        score += 15;
        tokenHit = true;
        directHit = true;
      }

      // Expansão por sinônimos apenas se o termo não bateu diretamente
      if (!tokenHit && token.length >= 3) {
        const synonyms = expandTokenSynonyms(token);
        for (const syn of synonyms) {
          if (
            normTitle.includes(syn) ||
            kwText.includes(syn) ||
            normSubtitle.includes(syn) ||
            normCategory.includes(syn) ||
            normBody.includes(syn)
          ) {
            score += 18;
            tokenHit = true;
            break;
          }
        }
      }

      // Tolerância de digitação em qualquer campo
      if (!tokenHit && token.length >= 5) {
        if (allWords.some((w) => w.length >= 4 && isWithinEditDistanceOne(token, w))) {
          score += 20;
          tokenHit = true;
          directHit = true;
        }
      }

      if (tokenHit) matchedTokenCount += 1;
      if (directHit) directMatchedTokenCount += 1;
    }

    // Convergência de finalidade: quando múltiplas palavras apontam para a mesma intenção
    let intentLabel: string | undefined;
    if (topIntent && entry.intentId === topIntent.id) {
      const intentBoost = 95 + topIntent.matchedCount * 38;
      score += intentBoost;
      intentLabel = topIntent.label;
      // Garante que palavras de contexto da mesma finalidade contem na cobertura
      matchedTokenCount = Math.max(matchedTokenCount, topIntent.matchedCount);
    }

    // Bônus de sinergia multi-palavra: quanto maior a fração de palavras-chave combinando no mesmo alvo, maior o destaque
    if (tokens.length >= 2 && matchedTokenCount >= 2) {
      const coverageRatio = matchedTokenCount / tokens.length;
      score += Math.round(coverageRatio * 90 + directMatchedTokenCount * 16);
    }

    // Limiar inteligente: em buscas longas (3-6 palavras), aceita convergência a partir de >= 50% das palavras
    // (ou convergência direta de finalidade), evitando o erro antigo de zerar a busca por 1 palavra extra
    const minTokensNeeded =
      tokens.length <= 1
        ? 1
        : tokens.length === 2
          ? 2
          : Math.max(2, Math.ceil(tokens.length * 0.5));

    const passesThreshold =
      matchedTokenCount >= minTokensNeeded ||
      (topIntent !== null && entry.intentId === topIntent.id && topIntent.matchedCount >= 1);

    if (score > 0 && passesThreshold) {
      score += (entry.priority || 0) * 6 + 120;
      scored.push({
        entry,
        score,
        matchedTokens: Math.min(tokens.length, matchedTokenCount),
        totalTokens: tokens.length,
        intentLabel,
      });
    } else if (score > 0 && tokens.length >= 2 && directMatchedTokenCount >= 1) {
      // Fallback inteligente: evita tela vazia quando o usuário combina uma palavra-chave exata com um termo extra
      partialFallback.push({
        entry,
        score: score + (entry.priority || 0) * 4,
        matchedTokens: Math.min(tokens.length, matchedTokenCount),
        totalTokens: tokens.length,
        intentLabel,
      });
    }
  }

  const finalList =
    scored.length >= 3
      ? scored
      : [...scored, ...partialFallback.sort((a, b) => b.score - a.score).slice(0, Math.max(0, 6 - scored.length))];

  finalList.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.matchedTokens !== a.matchedTokens) return b.matchedTokens - a.matchedTokens;
    return a.entry.title.localeCompare(b.entry.title, 'pt-BR');
  });

  return finalList.slice(0, maxResults);
}

export function searchSmartEntries(
  entries: SmartSearchEntry[],
  rawQuery: string,
  maxResults = 24
): SmartSearchEntry[] {
  return searchSmartEntriesDetailed(entries, rawQuery, maxResults).map((r) => r.entry);
}

export interface AccordionIntentIndexItem {
  id: string;
  title: string;
  topics: string[];
  subsections?: string[];
  intentIds?: SearchIntentId[];
  priority?: number;
}

export interface AccordionIntentMatch {
  id: string;
  title: string;
  matchedLabel: string;
  score: number;
  matchedTokens: number;
  totalTokens: number;
  intentLabel?: string;
}

/**
 * Motor unificado multi-palavras para a barra global do Painel ADM e do Painel Dev.
 * Reconhece combinações naturais de 2 a 8+ palavras ligadas à mesma finalidade sem depender de IA paga.
 */
export function computeAccordionIntentMatches(
  query: string,
  index: AccordionIntentIndexItem[]
): Map<string, AccordionIntentMatch> {
  const result = new Map<string, AccordionIntentMatch>();
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return result;

  const { meaningfulTokens: tokens, topIntent } = analyzeQueryIntents(query);
  if (tokens.length === 0) return result;

  const fallbackMatches: AccordionIntentMatch[] = [];

  index.forEach((item) => {
    const subsections = item.subsections || [];
    const allTerms: { label: string; norm: string; words: string[]; weight: number }[] = [
      {
        label: item.title,
        norm: normalizeSearchText(item.title),
        words: normalizeSearchText(item.title).split(' ').filter(Boolean),
        weight: 3,
      },
      ...subsections.map((s) => {
        const norm = normalizeSearchText(s);
        return { label: s, norm, words: norm.split(' ').filter(Boolean), weight: 2.2 };
      }),
      ...item.topics.map((t) => {
        const norm = normalizeSearchText(t);
        return { label: t, norm, words: norm.split(' ').filter(Boolean), weight: 1.2 };
      }),
    ];

    const haystack = allTerms.map((t) => t.norm).join(' ');
    const hayWords = Array.from(new Set(haystack.split(' ').filter(Boolean)));

    let matchedTokenCount = 0;
    let directMatchedCount = 0;
    let totalScore = 0;

    for (const token of tokens) {
      const stemmed = stemPtToken(token);
      const direct = tokenMatchesText(token, stemmed, haystack, hayWords);
      if (direct) {
        matchedTokenCount += 1;
        directMatchedCount += 1;
        totalScore += direct === 'exact' ? 46 : direct === 'prefix' ? 36 : 24;
        continue;
      }

      if (token.length >= 3) {
        const synonyms = expandTokenSynonyms(token);
        if (synonyms.some((syn) => haystack.includes(syn))) {
          matchedTokenCount += 1;
          totalScore += 18;
        }
      }
    }

    let intentLabel: string | undefined;
    const matchesTopIntent = Boolean(topIntent && item.intentIds?.includes(topIntent.id));
    if (matchesTopIntent && topIntent) {
      totalScore += 105 + topIntent.matchedCount * 40;
      intentLabel = topIntent.label;
      matchedTokenCount = Math.max(matchedTokenCount, topIntent.matchedCount);
    }

    const minTokensNeeded =
      tokens.length <= 1
        ? 1
        : tokens.length === 2
          ? 2
          : Math.max(2, Math.ceil(tokens.length * 0.5));

    const passesStrict = matchedTokenCount >= minTokensNeeded || matchesTopIntent;
    if (!passesStrict && !(tokens.length >= 2 && directMatchedCount >= 1)) {
      return;
    }

    // Escolhe a subseção/rótulo mais relevante para exibir como dica visual
    let bestTermScore = 0;
    let bestLabel = item.title;

    for (const term of allTerms) {
      let termScore = 0;
      if (term.norm === normalizedQuery) {
        termScore = 120 * term.weight;
      } else if (term.norm.startsWith(normalizedQuery)) {
        termScore = 70 * term.weight;
      } else {
        let termTokenHits = 0;
        for (const tok of tokens) {
          const stemmed = stemPtToken(tok);
          if (tokenMatchesText(tok, stemmed, term.norm, term.words)) {
            termTokenHits += 1;
          }
        }
        if (termTokenHits > 0) {
          termScore = termTokenHits * 28 * term.weight;
        }
      }

      if (termScore > bestTermScore) {
        bestTermScore = termScore;
        bestLabel = term.label;
      }
    }

    // Sinergia multi-palavra + prioridade do item
    const synergyBonus =
      tokens.length >= 2
        ? Math.round((matchedTokenCount / tokens.length) * 85 + directMatchedCount * 14)
        : 0;

    const finalScore =
      Math.max(1, Math.round(totalScore + bestTermScore * 0.45 + synergyBonus)) +
      (item.priority || 0) * 10 +
      (passesStrict ? 100 : 0);

    const matchObj: AccordionIntentMatch = {
      id: item.id,
      title: item.title,
      matchedLabel: intentLabel && bestLabel === item.title ? intentLabel : bestLabel,
      score: finalScore,
      matchedTokens: Math.min(tokens.length, matchedTokenCount),
      totalTokens: tokens.length,
      intentLabel,
    };

    if (passesStrict) {
      result.set(item.id, matchObj);
    } else {
      fallbackMatches.push(matchObj);
    }
  });

  if (result.size === 0 && fallbackMatches.length > 0) {
    fallbackMatches
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .forEach((m) => result.set(m.id, m));
  }

  return result;
}

export function loadRecentSearches(scope: SearchScope): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${RECENT_STORAGE_PREFIX}${scope}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveRecentSearch(scope: SearchScope, query: string): string[] {
  const clean = query.trim().slice(0, 60);
  if (clean.length < 2) return loadRecentSearches(scope);
  const current = loadRecentSearches(scope);
  const normClean = normalizeSearchText(clean);
  const next = [
    clean,
    ...current.filter((item) => normalizeSearchText(item) !== normClean),
  ].slice(0, MAX_RECENT_SEARCHES);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${RECENT_STORAGE_PREFIX}${scope}`, JSON.stringify(next));
    } catch {
      // ignore storage quota / private mode errors
    }
  }
  return next;
}

export function clearRecentSearches(scope: SearchScope): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${RECENT_STORAGE_PREFIX}${scope}`);
  } catch {
    // ignore
  }
}

/**
 * Filtro rápido multi-palavras com tolerância de acento, plural e 1 erro de digitação.
 * Ideal para filtrar listas locais (Meus Pedidos, endereços salvos, catálogos) sem custo de API.
 */
export function matchesMultiKeywordText(
  rawQuery: string,
  ...fields: Array<string | undefined | null>
): boolean {
  const tokens = extractMeaningfulTokens(rawQuery);
  if (tokens.length === 0) return true;
  const combined = normalizeSearchText(fields.filter(Boolean).join(' '));
  if (!combined) return false;
  const words = Array.from(new Set(combined.split(' ').filter(Boolean)));

  let hits = 0;
  for (const token of tokens) {
    const stemmed = stemPtToken(token);
    if (tokenMatchesText(token, stemmed, combined, words)) {
      hits += 1;
      continue;
    }
    if (token.length >= 3) {
      const synonyms = expandTokenSynonyms(token);
      if (synonyms.some((syn) => combined.includes(syn))) {
        hits += 1;
      }
    }
  }

  const required =
    tokens.length <= 2 ? tokens.length : Math.max(2, Math.ceil(tokens.length * 0.65));
  return hits >= required;
}

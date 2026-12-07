export const DEFAULT_PIX_ACCOUNT_HOLDER = 'Walter Lopes Viana Junior';

export type PixAnnouncementSource =
  | 'notificacao_android'
  | 'gateway_pix'
  | 'comprovante_ocr'
  | 'teste_painel';

export interface IncomingPixAnnouncement {
  id: string;
  receivedAtMs: number;
  accountHolder: string;
  amount: number;
  payerName: string;
  institution: string;
  source: PixAnnouncementSource;
  rawPreview: string;
  speechText: string;
}

export interface ParsedBankPixNotification {
  amount: number | null;
  payerName: string;
  institution: string;
  accountHolder: string;
  rawPreview: string;
}

const PACKAGE_TO_INSTITUTION: Record<string, string> = {
  'com.nu.production': 'Nubank',
  'com.mercadopago.wallet': 'Mercado Pago',
  'br.com.intermedium': 'Banco Inter',
  'com.itau': 'Itaú',
  'com.itau.pers': 'Itaú Personnalité',
  'com.itau.empresas': 'Itaú Empresas',
  'com.bradesco': 'Bradesco',
  'com.bradesco.next': 'Next',
  'br.com.gabba.caixa': 'Caixa Econômica',
  'br.gov.caixa.tem': 'Caixa Tem',
  'br.com.bb.android': 'Banco do Brasil',
  'com.santander.app': 'Santander',
  'com.picpay': 'PicPay',
  'br.com.uol.ps.myaccount': 'PagBank',
  'com.c6bank.app': 'C6 Bank',
  'com.cora.app': 'Banco Cora',
  'co.stone.conta': 'Stone',
  'br.com.infinitepay': 'InfinitePay',
  'br.com.sicredi.app': 'Sicredi',
  'br.com.sicoob.sicoobnet': 'Sicoob',
  'br.com.neon': 'Neon',
  'com.btg.pactual.digital.mobile': 'BTG Pactual',
  'br.com.xp.carteira': 'XP Investimentos',
  'br.com.willbank': 'Will Bank',
  'br.com.original.bank': 'Banco Original',
  'br.com.banrisul': 'Banrisul',
  'br.com.safra.digital': 'Banco Safra',
  'com.bancobs2.app': 'Banco BS2',
  'com.taxis99': '99Pay',
  'com.recargapay': 'RecargaPay',
  'com.bancopan.app': 'Banco Pan',
  'com.agibank.app': 'Agibank',
};

const KNOWN_INSTITUTIONS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(nubank|nu\s+pagamentos|nu\s+invest)\b/i, label: 'Nubank' },
  { pattern: /\b(mercado\s*pago)\b/i, label: 'Mercado Pago' },
  { pattern: /\b(banco\s+inter|\binter\b|intermedium)\b/i, label: 'Banco Inter' },
  { pattern: /\b(ita[uú]\s*unibanco|ita[uú])\b/i, label: 'Itaú' },
  { pattern: /\b(bradesco)\b/i, label: 'Bradesco' },
  { pattern: /\b(santander)\b/i, label: 'Santander' },
  { pattern: /\b(caixa\s+tem)\b/i, label: 'Caixa Tem' },
  { pattern: /\b(caixa\s+econ[oô]mica|\bcaixa\b|cef)\b/i, label: 'Caixa Econômica' },
  { pattern: /\b(banco\s+do\s+brasil)\b/i, label: 'Banco do Brasil' },
  { pattern: /\b(picpay)\b/i, label: 'PicPay' },
  { pattern: /\b(pagbank|pagseguro)\b/i, label: 'PagBank' },
  { pattern: /\b(c6\s*bank|\bc6\b)\b/i, label: 'C6 Bank' },
  { pattern: /\b(banco\s+cora|\bcora\b)\b/i, label: 'Banco Cora' },
  { pattern: /\b(stone\s+pagamentos|\bstone\b|ton)\b/i, label: 'Stone' },
  { pattern: /\b(infinitepay|cloudwalk)\b/i, label: 'InfinitePay' },
  { pattern: /\b(sicredi)\b/i, label: 'Sicredi' },
  { pattern: /\b(sicoob)\b/i, label: 'Sicoob' },
  { pattern: /\b(banco\s+neon|\bneon\b)\b/i, label: 'Neon' },
  { pattern: /\b(banco\s+next|\bnext\b)\b/i, label: 'Next' },
  { pattern: /\b(btg\s*pactual|\bbtg\b)\b/i, label: 'BTG Pactual' },
  { pattern: /\b(xp\s+investimentos|\bbanco\s+xp\b)\b/i, label: 'XP Investimentos' },
  { pattern: /\b(will\s*bank)\b/i, label: 'Will Bank' },
  { pattern: /\b(banco\s+original)\b/i, label: 'Banco Original' },
  { pattern: /\b(banrisul)\b/i, label: 'Banrisul' },
  { pattern: /\b(banco\s+safra|\bsafra\b)\b/i, label: 'Banco Safra' },
  { pattern: /\b(banco\s+bs2|\bbs2\b)\b/i, label: 'Banco BS2' },
  { pattern: /\b(99\s*pay)\b/i, label: '99Pay' },
  { pattern: /\b(recargapay)\b/i, label: 'RecargaPay' },
  { pattern: /\b(banco\s+pan)\b/i, label: 'Banco Pan' },
  { pattern: /\b(agibank)\b/i, label: 'Agibank' },
  { pattern: /\b(banco\s+bv|\bbv\b)\b/i, label: 'Banco BV' },
  { pattern: /\b(asaas)\b/i, label: 'Asaas' },
  { pattern: /\b(efi\s*bank|gerencianet)\b/i, label: 'Efí Bank' },
  { pattern: /\b(sumup)\b/i, label: 'SumUp' },
  { pattern: /\b(celcoin)\b/i, label: 'Celcoin' },
];

function stripControlChars(raw: string): string {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseBrlAmount(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw * 100) / 100;
  }
  const str = stripControlChars(String(raw || ''));
  if (!str) return null;

  // Prefer explicit R$ pattern first
  const rsMatch = str.match(/R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}|[0-9]+(?:[.,][0-9]{1,2})?)/i);
  const candidate = rsMatch ? rsMatch[1] : str;

  // Brazilian format: 1.250,50 or 42,50
  if (candidate.includes(',')) {
    const normalized = candidate.replace(/\./g, '').replace(',', '.');
    const num = Number(normalized);
    if (Number.isFinite(num) && num > 0 && num <= 1_000_000) {
      return Math.round(num * 100) / 100;
    }
  }

  // Plain decimal or integer
  const plainMatch = candidate.match(/^([0-9]+(?:\.[0-9]{1,2})?)$/);
  if (plainMatch) {
    const num = Number(plainMatch[1]);
    if (Number.isFinite(num) && num > 0 && num <= 1_000_000) {
      return Math.round(num * 100) / 100;
    }
  }

  // Fallback inside longer text: "valor de 42,50" / "pix de 35"
  const contextMatch = str.match(
    /(?:valor(?:\s+de)?|recebeu|recebido(?:\s+de)?|transfer[eê]ncia\s+de)\s*(?:R\$\s*)?([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}|[0-9]+,[0-9]{2}|[0-9]+\.[0-9]{2})/i
  );
  if (contextMatch) {
    const num = Number(contextMatch[1].replace(/\./g, '').replace(',', '.'));
    if (Number.isFinite(num) && num > 0 && num <= 1_000_000) {
      return Math.round(num * 100) / 100;
    }
  }

  return null;
}

function cleanExtractedName(raw: string): string {
  const cleaned = stripControlChars(raw)
    .replace(/^[-:•–—\s]+/, '')
    .replace(
      /\s+(?:via\s+pix|pelo\s+pix|no\s+pix|na\s+sua\s+conta|em\s+sua\s+conta|no\s+valor|pelo\s+banco|pela\s+institui[cç][aã]o|do\s+banco|da\s+conta|institui[cç][aã]o|banco\b).*$/i,
      ''
    )
    .replace(/[.,;!?()\[\]]+$/g, '')
    .trim();

  if (cleaned.length < 2) return '';
  // Reject values that look like amounts or generic words
  if (/^(r\$|\d|pix|transfer[eê]ncia|valor|reais|conta|voc[eê])$/i.test(cleaned)) {
    return '';
  }
  return cleaned.slice(0, 120);
}

function extractPayerFromText(fullText: string): string {
  const patterns: RegExp[] = [
    // Explicit labels: "Pagador: Maria Silva", "Enviado por: João Pedro", "Remetente: Ana"
    /(?:enviado\s+por|pagador|remetente|de\s+quem\s+enviou)\s*[:\-]?\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]{2,80})/i,
    // "de R$ 42,50 de Maria Aparecida Silva"
    /R\$\s*[0-9.,]+\s+de\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]{2,80})/i,
    // "Pix recebido de Maria Aparecida Silva" / "transferência de Maria Silva"
    /(?:pix\s+recebido|transfer[eê]ncia\s+recebida|recebeu\s+(?:um\s+)?pix|recebeu\s+uma\s+transfer[eê]ncia)\s+de\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]{2,80})/i,
    // "Maria Aparecida Silva enviou um Pix" / "Maria Silva te enviou R$"
    /^([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]{2,70}?)\s+(?:te\s+)?(?:enviou|transferiu|fez\s+um\s+pix)/i,
    // Fallback " de <Nome Próprio>"
    /\bde\s+([A-ZÀ-Ý][A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]{2,}){1,5})/,
  ];

  for (const regex of patterns) {
    const match = fullText.match(regex);
    if (match && match[1]) {
      const candidate = cleanExtractedName(match[1]);
      if (candidate) return candidate;
    }
  }

  return '';
}

function extractInstitutionFromText(
  fullText: string,
  appName?: string,
  packageName?: string
): string {
  // 1. Explicit institution label in text ("Instituição: Banco Inter", "Banco: Itaú", "pelo Nubank")
  const explicitMatch = fullText.match(
    /(?:institui[cç][aã]o(?:\s+financeira)?|banco\s+de\s+origem|origem)\s*[:\-]\s*([A-Za-zÀ-ÿ0-9\s.&'-]{2,60})/i
  );
  if (explicitMatch && explicitMatch[1]) {
    const candidate = stripControlChars(explicitMatch[1])
      .replace(/[.,;!?]+$/g, '')
      .trim();
    if (candidate.length >= 2) return candidate.slice(0, 80);
  }

  // 2. Known Brazilian banks mentioned in notification text (often the sender's bank or receiving bank)
  for (const item of KNOWN_INSTITUTIONS) {
    if (item.pattern.test(fullText)) {
      return item.label;
    }
  }

  // 3. Match Android package name if provided by MacroDroid / Tasker
  const pkgKey = stripControlChars(packageName || '').toLowerCase();
  if (pkgKey && PACKAGE_TO_INSTITUTION[pkgKey]) {
    return PACKAGE_TO_INSTITUTION[pkgKey];
  }

  // 4. Match readable appName against known banks or use cleaned appName
  const cleanApp = stripControlChars(appName || '');
  if (cleanApp) {
    for (const item of KNOWN_INSTITUTIONS) {
      if (item.pattern.test(cleanApp)) {
        return item.label;
      }
    }
    if (cleanApp.length >= 2 && cleanApp.length <= 60) {
      return cleanApp;
    }
  }

  return '';
}

export function parseBankPixNotification(input: {
  title?: string;
  text?: string;
  appName?: string;
  packageName?: string;
  amount?: number | string;
  payerName?: string;
  institution?: string;
  accountHolder?: string;
}): ParsedBankPixNotification {
  const title = stripControlChars(input.title || '').slice(0, 200);
  const text = stripControlChars(input.text || '').slice(0, 600);
  const combined = [title, text].filter(Boolean).join(' · ');

  const amount =
    parseBrlAmount(input.amount) ??
    parseBrlAmount(text) ??
    parseBrlAmount(title);

  const explicitPayer = cleanExtractedName(input.payerName || '');
  const payerName = explicitPayer || extractPayerFromText(combined);

  const explicitInst = stripControlChars(input.institution || '').slice(0, 80);
  const institution =
    explicitInst || extractInstitutionFromText(combined, input.appName, input.packageName);

  const accountHolder =
    stripControlChars(input.accountHolder || '').slice(0, 120) ||
    DEFAULT_PIX_ACCOUNT_HOLDER;

  return {
    amount,
    payerName,
    institution,
    accountHolder,
    rawPreview: combined.slice(0, 280),
  };
}

export function formatAmountForBrazilianSpeech(amount: number): string {
  const rounded = Math.round(Math.max(0, amount) * 100);
  const reais = Math.floor(rounded / 100);
  const centavos = rounded % 100;

  if (reais > 0 && centavos > 0) {
    const reaisLabel = reais === 1 ? '1 real' : `${reais} reais`;
    const centavosLabel = centavos === 1 ? '1 centavo' : `${centavos} centavos`;
    return `${reaisLabel} e ${centavosLabel}`;
  }
  if (reais > 0) {
    return reais === 1 ? '1 real' : `${reais} reais`;
  }
  return centavos === 1 ? '1 centavo' : `${centavos} centavos`;
}

export function buildPixArrivalSpeechText(
  event: {
    amount: number;
    payerName: string;
    institution: string;
    accountHolder?: string;
  },
  options?: { includeHolder?: boolean }
): string {
  const includeHolder = options?.includeHolder !== false;
  const holder = stripControlChars(event.accountHolder || '') || DEFAULT_PIX_ACCOUNT_HOLDER;
  const amountSpoken = formatAmountForBrazilianSpeech(event.amount);
  const payer = stripControlChars(event.payerName || '');
  const institution = stripControlChars(event.institution || '');

  const parts: string[] = [];
  if (includeHolder) {
    parts.push(`Pix recebido na conta de ${holder}.`);
  } else {
    parts.push('Pix recebido na conta.');
  }

  parts.push(`Valor: ${amountSpoken}.`);

  if (payer) {
    parts.push(`Enviado por ${payer}.`);
  }

  if (institution) {
    parts.push(`Instituição financeira: ${institution}.`);
  }

  return parts.join(' ');
}

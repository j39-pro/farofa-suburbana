/**
 * Gerador oficial de PIX BR Code (padrão EMVCo / Banco Central do Brasil)
 * Compatível com todos os bancos brasileiros (Bradesco, Nubank, Itaú, Caixa, Inter, BB, Santander).
 */

export interface BuildPixBrCodeParams {
  pixKey: string;
  merchantName: string;
  merchantCity?: string;
  amount?: number;
  txid?: string;
  description?: string;
  /** Quando verdadeiro, trata 10/11 dígitos numéricos sem pontuação como telefone brasileiro (+55) caso pareça celular/fixo */
  preferPhoneKey?: boolean;
}

export interface PixBrCodeResult {
  payload: string;
  normalizedKey: string;
  keyType: 'telefone' | 'email' | 'cpf' | 'cnpj' | 'aleatoria';
  merchantName: string;
  merchantCity: string;
  txid: string;
  amountFormatted?: string;
}

function stripDiacriticsAscii(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 @._+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(digits[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(digits[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

function isLikelyBrPhone(digits: string): boolean {
  // DDD brasileiro (11..99) + 9 dígitos (celular começando com 9) ou 8 dígitos (fixo)
  if (digits.length === 11) {
    const ddd = Number(digits.slice(0, 2));
    return ddd >= 11 && ddd <= 99 && digits[2] === '9';
  }
  if (digits.length === 10) {
    const ddd = Number(digits.slice(0, 2));
    return ddd >= 11 && ddd <= 99;
  }
  if (digits.length === 13 && digits.startsWith('55')) {
    const local = digits.slice(2);
    const ddd = Number(local.slice(0, 2));
    return ddd >= 11 && ddd <= 99 && local[2] === '9';
  }
  if (digits.length === 12 && digits.startsWith('55')) {
    const local = digits.slice(2);
    const ddd = Number(local.slice(0, 2));
    return ddd >= 11 && ddd <= 99;
  }
  return false;
}

/**
 * Normaliza a chave PIX conforme Manual de Padrões para Iniciação do Pix (BACEN):
 * - Telefone BR OBRIGATORIAMENTE usa formato E.164: +5521991719686
 * - E-mail em minúsculas
 * - CPF / CNPJ somente dígitos
 * - Chave aleatória (UUID) mantida intacta
 */
export function normalizePixKeyForBrCode(
  rawKey: string,
  preferPhoneKey = true
): { normalizedKey: string; keyType: PixBrCodeResult['keyType'] } {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) {
    return { normalizedKey: '', keyType: 'telefone' };
  }

  if (trimmed.includes('@')) {
    return { normalizedKey: trimmed.toLowerCase(), keyType: 'email' };
  }

  // UUID / Chave aleatória EVP (36 chars com hifens)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return { normalizedKey: trimmed.toLowerCase(), keyType: 'aleatoria' };
  }

  // Já veio explícito com +55...
  if (trimmed.startsWith('+')) {
    const digits = trimmed.replace(/\D/g, '');
    return { normalizedKey: `+${digits}`, keyType: 'telefone' };
  }

  const digitsOnly = trimmed.replace(/\D/g, '');

  // Se tiver pontuação explícita de CPF (000.000.000-00)
  if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(trimmed)) {
    return { normalizedKey: digitsOnly, keyType: 'cpf' };
  }

  // CNPJ (14 dígitos)
  if (digitsOnly.length === 14) {
    return { normalizedKey: digitsOnly, keyType: 'cnpj' };
  }

  // Telefone brasileiro com ou sem DDI 55
  if (isLikelyBrPhone(digitsOnly)) {
    // Se preferPhoneKey=false e for CPF matematicamente válido, respeita CPF
    if (!preferPhoneKey && digitsOnly.length === 11 && isValidCpf(digitsOnly)) {
      return { normalizedKey: digitsOnly, keyType: 'cpf' };
    }
    const withDdi = digitsOnly.startsWith('55') && digitsOnly.length >= 12
      ? digitsOnly
      : `55${digitsOnly}`;
    return { normalizedKey: `+${withDdi}`, keyType: 'telefone' };
  }

  // CPF de 11 dígitos
  if (digitsOnly.length === 11) {
    return { normalizedKey: digitsOnly, keyType: 'cpf' };
  }

  return { normalizedKey: trimmed, keyType: 'aleatoria' };
}

function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * CRC16-CCITT (False) — Polinômio 0x1021, valor inicial 0xFFFF (Padrão EMVCo / BACEN)
 */
export function computeEmvCrc16(payloadWithoutCrc: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payloadWithoutCrc.length; i += 1) {
    crc ^= (payloadWithoutCrc.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixBrCode(params: BuildPixBrCodeParams): PixBrCodeResult {
  const { normalizedKey, keyType } = normalizePixKeyForBrCode(
    params.pixKey,
    params.preferPhoneKey ?? true
  );

  const merchantName = stripDiacriticsAscii(params.merchantName || 'FAROFA SUBURBANA')
    .toUpperCase()
    .slice(0, 25) || 'FAROFA SUBURBANA';

  const merchantCity = stripDiacriticsAscii(params.merchantCity || 'RIO DE JANEIRO')
    .toUpperCase()
    .slice(0, 15) || 'RIO DE JANEIRO';

  const rawTxid = stripDiacriticsAscii(params.txid || 'FAROFA')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 25);
  const txid = rawTxid || '***';

  const cleanDesc = params.description
    ? stripDiacriticsAscii(params.description).slice(0, 40)
    : '';

  // Campo 26: Merchant Account Information (GUI oficial do BACEN + Chave PIX)
  const gui = emvField('00', 'BR.GOV.BCB.PIX');
  const keyField = emvField('01', normalizedKey);
  const descField = cleanDesc ? emvField('02', cleanDesc) : '';
  const merchantAccountInfo = emvField('26', `${gui}${keyField}${descField}`);

  const parts: string[] = [
    emvField('00', '01'), // Payload Format Indicator
    merchantAccountInfo,
    emvField('52', '0000'), // Merchant Category Code
    emvField('53', '986'), // Transaction Currency (BRL = 986)
  ];

  let amountFormatted: string | undefined;
  if (typeof params.amount === 'number' && Number.isFinite(params.amount) && params.amount > 0) {
    amountFormatted = params.amount.toFixed(2);
    parts.push(emvField('54', amountFormatted));
  }

  parts.push(emvField('58', 'BR')); // Country Code
  parts.push(emvField('59', merchantName));
  parts.push(emvField('60', merchantCity));
  parts.push(emvField('62', emvField('05', txid))); // Additional Data Field (Reference Label / TXID)

  const payloadWithoutCrc = `${parts.join('')}6304`;
  const crc = computeEmvCrc16(payloadWithoutCrc);

  return {
    payload: `${payloadWithoutCrc}${crc}`,
    normalizedKey,
    keyType,
    merchantName,
    merchantCity,
    txid,
    amountFormatted,
  };
}

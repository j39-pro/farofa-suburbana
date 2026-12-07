/**
 * Formatador exclusivo para a mensagem do WhatsApp (Checkout -> WhatsApp da Loja).
 * Garante que pratos, porções, adicionais e bebidas caibam em 1 ÚNICA LINHA na tela
 * do celular, sem alterar o nome oficial exibido no cardápio da vitrine.
 *
 * Regras oficiais:
 * - Porções abreviadas para "prç." (ex.: "prç. Frango Grelhado", "prç. Contra Filé").
 * - Adicionais abreviados para "Adic." (ex.: "Adic. Arroz Bróc.").
 * - Bebidas condensadas (ex.: "Suco Maracujá 500ml", "Coca 2L", "Refri Limão 350ml").
 * - Pratos principais condensados para caber em "🍲 *PRATO #1: NOME* | 24,99".
 */

function normalizeKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const LOWERCASE_CONNECTORS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'à', 'ao', 'c/', 's/']);

function toConciseTitleCase(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      if (!word) return '';
      // Preserve compact volume tokens like 500ml, 350ml, 290ml, 2L
      if (/^\d+(ml|l)$/i.test(word)) {
        return word.endsWith('L') || word.endsWith('l')
          ? word.toUpperCase()
          : word.toLowerCase();
      }
      const lower = word.toLowerCase();
      if (idx > 0 && LOWERCASE_CONNECTORS.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function smartTrimToMax(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  // Remove optional filler words first
  const compact = clean
    .replace(/\bNatural\b/gi, '')
    .replace(/\bMineral\b/gi, '')
    .replace(/\bGarrafa\b/gi, '')
    .replace(/\bLata\b/gi, '')
    .replace(/\bEspecial\b/gi, '')
    .replace(/\bCom\b/gi, 'c/')
    .replace(/\bSem\b/gi, 's/')
    .replace(/\s+/g, ' ')
    .trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, Math.max(8, maxLen - 1)).trimEnd()}.`;
}

/**
 * Formata porções, adicionais e bebidas para caber em 1 linha no formato:
 * `${emoji} *${name}*(x${qty}) | ${price}` (~20 caracteres máx para o nome).
 */
export function formatWhatsappPortionName(rawName: string): string {
  const key = normalizeKey(rawName);

  // Explicit high-frequency mappings (exact matches & common variations)
  if (key.includes('FRANGUINHO GRELHADO')) return 'prç. Frango Grelhado';
  if (key.includes('CONTRA FILE') && key.includes('PORCAO')) return 'prç. Contra Filé';
  if (key.includes('CONTRA FILE')) return 'prç. Contra Filé';
  if (key.includes('BATATA FRITA')) return 'prç. Batata Frita';
  if (key.includes('SALADA VERDE')) return 'prç. Salada Verde';
  if (key.includes('LEGUMES') && key.includes('PORCAO')) return 'prç. Legumes';
  if (key.includes('FILE DE PEIXE') && key.includes('PORCAO')) return 'prç. Filé Peixe';
  if (key.includes('LINGUICA') && key.includes('PORCAO')) return 'prç. Linguiça';

  // Additionals
  if (key.startsWith('ADICIONAL ')) {
    let rest = rawName.trim().replace(/^ADICIONAL\s+(DE\s+)?/i, '');
    rest = rest
      .replace(/ARROZ\s+COM\s+BR[ÓO]COLIS/i, 'Arroz Bróc.')
      .replace(/ARROZ\s+BR[ÓO]COLIS/i, 'Arroz Bróc.')
      .replace(/ARROZ\s+SIMPLES/i, 'Arroz Simp.')
      .replace(/ARROZ\s+INTEGRAL/i, 'Arroz Integ.')
      .replace(/OVO\s+FRITO/i, 'Ovo Frito')
      .replace(/MACARR[ÃA]O/i, 'Macarrão')
      .replace(/FEIJ[ÃA]O/i, 'Feijão')
      .replace(/FAROFA/i, 'Farofa');
    return smartTrimToMax(`Adic. ${toConciseTitleCase(rest)}`, 20);
  }

  // Generic portions ("PORÇÃO ...", "PORÇÃO DE ...")
  if (key.startsWith('PORCAO')) {
    let rest = rawName.trim().replace(/^POR[ÇC][ÃA]O\s+(DE\s+)?/i, '');
    rest = rest
      .replace(/FRANGUINHO/i, 'Frango')
      .replace(/GRELHADO/i, 'Grelhado')
      .replace(/EMPANA?DO/i, 'Empan.')
      .replace(/ACEBOLADO/i, 'Acebol.')
      .replace(/PARMEGIANA/i, 'Parmeg.');
    return smartTrimToMax(`prç. ${toConciseTitleCase(rest)}`, 20);
  }

  // Beverages
  if (key.includes('SUCO') && key.includes('MARACUJA')) return 'Suco Maracujá 500ml';
  if (key.includes('SUCO') && key.includes('LARANJA')) return 'Suco Laranja 500ml';
  if (key.includes('SUCO') && key.includes('LIMAO')) return 'Suco Limão 500ml';
  if (key.includes('SUCO') && key.includes('ABACAXI')) return 'Suco Abacaxi 500ml';
  if (key.includes('SUCO') && key.includes('ACEROLA')) return 'Suco Acerola 500ml';
  if (key.includes('SUCO') && key.includes('MANGA')) return 'Suco Manga 500ml';

  if (key.includes('COCA') && key.includes('ZERO') && key.includes('2')) return 'Coca Zero 2L';
  if (key.includes('COCA') && key.includes('ZERO')) return 'Coca Zero 350ml';
  if (key.includes('COCA') && (key.includes('2 LITRO') || key.includes('2L'))) return 'Coca 2L';
  if (key.includes('COCA') && key.includes('350')) return 'Coca Lata 350ml';
  if (key.includes('COCA') && key.includes('600')) return 'Coca 600ml';

  if (key.includes('GUARANA') && key.includes('ZERO')) return 'Guaraná Zero 350ml';
  if (key.includes('GUARANA') && (key.includes('2 LITRO') || key.includes('2L'))) return 'Guaraná 2L';
  if (key.includes('GUARANA') && key.includes('350')) return 'Guaraná 350ml';

  if (key.includes('REFRI LIMAO') || key.includes('SPRITE')) return 'Refri Limão 350ml';
  if (key.includes('REFRI LARANJA') || key.includes('FANTA LARANJA')) return 'Refri Laranja 350ml';
  if (key.includes('REFRI UVA') || key.includes('FANTA UVA')) return 'Refri Uva 350ml';

  if (key.includes('GUARAVITON')) return 'Guaraviton 500ml';
  if (key.includes('GUARAVITA')) return 'Guaravita 290ml';

  if (key.includes('AGUA') && key.includes('COM GAS')) return 'Água c/ Gás 500ml';
  if (key.includes('AGUA') && key.includes('SEM GAS')) return 'Água s/ Gás 500ml';
  if (key.includes('AGUA')) return 'Água 500ml';

  // Generic beverage/item compact cleanup
  let cleaned = rawName
    .trim()
    .replace(/\b(\d+)\s*ML\b/gi, '$1ml')
    .replace(/\b(\d+)\s*LITROS?\b/gi, '$1L')
    .replace(/\bNATURAL\b/gi, '')
    .replace(/\bMINERAL\b/gi, '')
    .replace(/\bGARRAFA\b/gi, '')
    .replace(/\bLATA\b/gi, '')
    .replace(/\bSUCO\s+DE\b/gi, 'Suco')
    .replace(/\bREFRIGERANTE\b/gi, 'Refri')
    .replace(/\s+/g, ' ')
    .trim();

  cleaned = toConciseTitleCase(cleaned);
  return smartTrimToMax(cleaned, 20);
}

/**
 * Formata o nome do prato principal na linha:
 * `🍲 *PRATO #1: ${name}* | ${price}` (~20 caracteres máx para o nome).
 */
export function formatWhatsappDishName(rawName: string): string {
  const key = normalizeKey(rawName);

  if (key.includes('PRATO DO DIA')) return 'PRATO DO DIA';
  if (key.includes('CONTRA FILE') && key.includes('GRELHADO')) return 'CONTRA FILÉ GREL.';
  if (key.includes('CONTRA FILE') && key.includes('ACEBOLADO')) return 'CONTRA FILÉ ACEB.';
  if (key.includes('CONTRA FILE') && key.includes('CAVALO')) return 'CONTRA FILÉ CAVALO';
  if (key.includes('FRANGUINHO GRELHADO')) return 'FRANGO GRELHADO';
  if (key.includes('FRANGO') && key.includes('PARMEGIANA')) return 'FRANGO PARMEGIANA';
  if (key.includes('BIFE') && key.includes('PARMEGIANA')) return 'BIFE PARMEGIANA';
  if (key.includes('BIFE') && key.includes('CAVALO')) return 'BIFE À CAVALO';
  if (key.includes('BIFE') && key.includes('ACEBOLADO')) return 'BIFE ACEBOLADO';
  if (key.includes('PEIXE') && key.includes('DORE')) return 'PEIXE À DORÉ';
  if (key.includes('PEIXE') && key.includes('EMPANADO')) return 'PEIXE EMPANADO';
  if (key.includes('FILE DE PEIXE')) return 'FILÉ DE PEIXE';
  if (key.includes('STROGONOFF') && key.includes('CARNE')) return 'STROG. DE CARNE';
  if (key.includes('STROGONOFF') && key.includes('FRANGO')) return 'STROG. DE FRANGO';
  if (key.includes('CARNE ASSADA')) return 'CARNE ASSADA';
  if (key.includes('COSTELA')) return 'COSTELA NO BAFO';
  if (key.includes('LINGUICA') && key.includes('TOSCANA')) return 'LINGUIÇA TOSCANA';
  if (key.includes('OMELETE')) return 'OMELETE ESPECIAL';

  const compact = rawName
    .trim()
    .toUpperCase()
    .replace(/\bESPECIAL\s+/g, '')
    .replace(/\bFIL[ÉE]\s+DE\s+/g, '')
    .replace(/\bGRELHADO\b/g, 'GREL.')
    .replace(/\bACEBOLADO\b/g, 'ACEB.')
    .replace(/\bEMPANADO\b/g, 'EMPAN.')
    .replace(/\b[ÀA]\s+PARMEGIANA\b/g, 'PARMEG.')
    .replace(/\bFRANGUINHO\b/g, 'FRANGO')
    .replace(/\s+/g, ' ')
    .trim();

  return smartTrimToMax(compact, 20);
}

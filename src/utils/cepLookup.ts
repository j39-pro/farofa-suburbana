export interface CepLookupResult {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

const cepMemoryCache = new Map<string, CepLookupResult | null>();

export function extractCepDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 8);
}

export function formatCepDisplay(digitsOrRaw: string): string {
  const digits = extractCepDigits(digitsOrRaw);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

export function isExactCepQuery(raw: string): boolean {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  return digits.length === 8 && /^[\d\s.-]+$/.test(trimmed);
}

/**
 * Queries ViaCEP for an exact 8-digit Brazilian CEP with local memory caching
 * and a 4.5s timeout so it never blocks checkout or adds database read costs.
 */
export async function lookupBrazilianCep(
  rawCep: string
): Promise<CepLookupResult | null> {
  const digits = extractCepDigits(rawCep);
  if (!/^\d{8}$/.test(digits)) return null;

  if (cepMemoryCache.has(digits)) {
    return cepMemoryCache.get(digits) ?? null;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      erro?: boolean | string;
      cep?: string;
      logradouro?: string;
      bairro?: string;
      localidade?: string;
      uf?: string;
    };
    if (!data || data.erro === true || data.erro === 'true') {
      cepMemoryCache.set(digits, null);
      return null;
    }
    const result: CepLookupResult = {
      cep: formatCepDisplay(data.cep || digits),
      street: String(data.logradouro || '').trim().slice(0, 180),
      neighborhood: String(data.bairro || '').trim().slice(0, 120),
      city: String(data.localidade || '').trim().slice(0, 80),
      state: String(data.uf || '').trim().slice(0, 4),
    };
    cepMemoryCache.set(digits, result);
    return result;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

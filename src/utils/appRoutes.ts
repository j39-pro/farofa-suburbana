import type { ScreenId } from '../types/order';

export const BRAND_ROUTE_SLUG = 'farofasuburbana';
export const OFFICIAL_PRODUCTION_DOMAIN = 'farofasuburbana.ai.studio';
export const OFFICIAL_PRODUCTION_URL = `https://${OFFICIAL_PRODUCTION_DOMAIN}`;
export const OFFICIAL_CUSTOM_DOMAIN = 'farofasuburbana.com.br';
export const REGISTRO_BR_HOME_URL = 'https://registro.br/';
export const REGISTRO_BR_DOMAIN_CHECK_URL =
  'https://registro.br/busca-dominio/?fqdn=farofasuburbana.com.br';

function normalizePathSegment(raw: string): string {
  try {
    return decodeURIComponent(raw)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '')
      .trim();
  } catch {
    return raw.toLowerCase().replace(/[^a-z0-9-]+/g, '').trim();
  }
}

export function isCustomBrandHost(hostname?: string): boolean {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  ).toLowerCase();
  return host.includes(BRAND_ROUTE_SLUG);
}

export function getBrandBasePath(hostname?: string): string {
  return isCustomBrandHost(hostname) ? '' : `/${BRAND_ROUTE_SLUG}`;
}

export function buildRelativeScreenSuffix(screen: ScreenId): string {
  switch (screen) {
    case 'presentation':
      return '';
    case 'menu_main':
      return '/cardapio';
    case 'almoco_pratos':
      return '/cardapio/pratos';
    case 'almoco_arroz':
      return '/cardapio/arroz';
    case 'almoco_guarnicao':
      return '/cardapio/guarnicao';
    case 'almoco_acompanhamentos':
      return '/cardapio/acompanhamentos';
    case 'porcoes':
      return '/porcoes';
    case 'bebidas':
      return '/bebidas';
    case 'pos_selecao':
      return '/sacola';
    case 'finalize_pedido':
      return '/finalizar';
    case 'resumo_pedido':
      return '/resumo';
    case 'pedido_confirmado':
      return '/confirmado';
    case 'meus_pedidos':
      return '/pedidos';
    case 'gestao':
      return '/portal';
    case 'desenvolvedor':
      return '/dev';
    case 'verificar_credencial':
      return '/verificar-credencial';
  }
}

export function buildPathForScreen(screen: ScreenId, hostname?: string): string {
  const base = getBrandBasePath(hostname);
  const suffix = buildRelativeScreenSuffix(screen);
  if (!suffix) {
    return base || '/';
  }
  return `${base}${suffix}`;
}

export interface OfficialAppLinkValidation {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

export function validateOfficialAppLink(
  raw?: string | null
): OfficialAppLinkValidation {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: '' };
  }

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Formato de link não permitido. Use um endereço https:// válido.',
    };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, '')}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Digite um endereço web válido (ex.: https://farofasuburbana.com.br).',
    };
  }

  const isLocalHost =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalHost)) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Use sempre um endereço seguro iniciado por https://.',
    };
  }

  if (!isLocalHost && !parsed.hostname.includes('.')) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Informe um domínio completo (ex.: https://farofasuburbana.com.br).',
    };
  }

  const cleanPathname = parsed.pathname.replace(/\/+$/, '');
  const normalizedUrl = `${parsed.origin}${cleanPathname}`;

  if (normalizedUrl.length > 240) {
    return {
      valid: false,
      normalizedUrl,
      error: 'O link oficial precisa ter no máximo 240 caracteres.',
    };
  }

  if (!normalizedUrl.toLowerCase().includes(BRAND_ROUTE_SLUG)) {
    return {
      valid: false,
      normalizedUrl,
      error: `O link do app precisa conter "${BRAND_ROUTE_SLUG}" (ex.: https://${OFFICIAL_CUSTOM_DOMAIN} ou .../${BRAND_ROUTE_SLUG}).`,
    };
  }

  return { valid: true, normalizedUrl };
}

export function ensureFarofaInAppLink(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return OFFICIAL_PRODUCTION_URL;
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, '')}`;
  try {
    const parsed = new URL(withProtocol);
    const cleanPathname = parsed.pathname.replace(/\/+$/, '');
    const candidate = `${parsed.origin}${cleanPathname}`;
    if (candidate.toLowerCase().includes(BRAND_ROUTE_SLUG)) {
      return candidate;
    }
    return `${candidate}/${BRAND_ROUTE_SLUG}`;
  } catch {
    return OFFICIAL_PRODUCTION_URL;
  }
}

export function isAiStudioDevHost(hostname?: string): boolean {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  ).toLowerCase();
  return host.startsWith('ais-dev-') && host.endsWith('.run.app');
}

export function isTemporaryPreviewHost(hostname?: string): boolean {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  ).toLowerCase();
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1') return true;
  return (
    (host.startsWith('ais-dev-') || host.startsWith('ais-pre-')) &&
    host.endsWith('.run.app')
  );
}

export function isTemporaryPreviewUrl(rawUrl?: string | null): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, '')}`;
  try {
    const parsed = new URL(withProtocol);
    return isTemporaryPreviewHost(parsed.hostname);
  } catch {
    return false;
  }
}

export function sanitizePersistedPublicAppUrl(raw?: string | null): string {
  const validated = validateOfficialAppLink(raw);
  if (!validated.valid || !validated.normalizedUrl) return '';
  if (isTemporaryPreviewUrl(validated.normalizedUrl)) return '';
  return validated.normalizedUrl;
}

export function getConfiguredProductionUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_PUBLIC_APP_URL === 'string'
      ? import.meta.env.VITE_PUBLIC_APP_URL
      : '';
  const cleanEnv = sanitizePersistedPublicAppUrl(envUrl);
  return cleanEnv || OFFICIAL_PRODUCTION_URL;
}

export function getShareableOrigin(): string {
  const officialOrigin = getConfiguredProductionUrl();
  if (typeof window === 'undefined') {
    return officialOrigin;
  }
  const { hostname, origin } = window.location;
  // Never leak AI Studio temporary preview URLs (ais-dev-/ais-pre-) or localhost in share links.
  if (isTemporaryPreviewHost(hostname)) {
    return officialOrigin;
  }
  return origin;
}

export function buildStandaloneRuntimeUrl(screen: ScreenId = 'presentation'): string {
  if (typeof window === 'undefined') {
    const suffix = buildRelativeScreenSuffix(screen);
    return `${getConfiguredProductionUrl()}${suffix}`;
  }
  const { protocol, host, origin, hostname } = window.location;
  const runtimeOrigin = host.toLowerCase().startsWith('ais-dev-')
    ? `${protocol}//${host.replace(/^ais-dev-/i, 'ais-pre-')}`
    : origin;
  let runtimeHost = hostname;
  try {
    runtimeHost = new URL(runtimeOrigin).hostname;
  } catch {
    // keep current hostname
  }
  const path = buildPathForScreen(screen, runtimeHost);
  return `${runtimeOrigin}${path === '/' ? '' : path}`;
}

export function buildCanonicalStoreUrl(screen: ScreenId = 'presentation'): string {
  if (typeof window === 'undefined') {
    return getConfiguredProductionUrl();
  }
  const path = buildPathForScreen(screen, window.location.hostname);
  return `${window.location.origin}${path === '/' ? '' : path}`;
}

export function buildShareableStoreUrl(
  screen: ScreenId = 'presentation',
  customPublicUrl?: string | null
): string {
  const permanentCustomUrl = sanitizePersistedPublicAppUrl(customPublicUrl);
  if (permanentCustomUrl) {
    const suffix = buildRelativeScreenSuffix(screen);
    return `${permanentCustomUrl}${suffix}`;
  }

  const shareOrigin = getShareableOrigin();
  let shareHost = OFFICIAL_PRODUCTION_DOMAIN;
  try {
    shareHost = new URL(shareOrigin).hostname;
  } catch {
    // fallback to official production domain
  }
  const path = buildPathForScreen(screen, shareHost);
  return `${shareOrigin}${path === '/' ? '' : path}`;
}

export function buildDisplayPathForScreen(
  screen: ScreenId = 'presentation',
  customPublicUrl?: string | null
): string {
  const fullUrl = buildShareableStoreUrl(screen, customPublicUrl);
  try {
    const parsed = new URL(fullUrl);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (!cleanPath) {
      return `${parsed.hostname}/`;
    }
    return `${parsed.hostname}${cleanPath}`;
  } catch {
    return buildPathForScreen(screen);
  }
}

interface ResolveScreenContext {
  hasDraftDish?: boolean;
  hasCartItems?: boolean;
}

export function resolveScreenFromPathname(
  pathname: string,
  ctx?: ResolveScreenContext
): ScreenId | null {
  const rawSegments = pathname
    .split('/')
    .map(normalizePathSegment)
    .filter(Boolean);

  if (rawSegments.length === 0) return null;

  // Strip optional leading brand prefix (/farofasuburbana or /farofa-suburbana)
  const segments =
    rawSegments[0] === BRAND_ROUTE_SLUG || rawSegments[0] === 'farofa-suburbana'
      ? rawSegments.slice(1)
      : rawSegments;

  if (segments.length === 0) {
    return 'presentation';
  }

  const first = segments[0];
  const second = segments[1] || '';

  if (first === 'inicio' || first === 'home') {
    return 'presentation';
  }

  if (first === 'cardapio' || first === 'menu' || first === 'pedir' || first === 'almoco') {
    if (second === 'pratos' || second === 'prato' || first === 'almoco') {
      return 'almoco_pratos';
    }
    if (second === 'arroz') {
      return ctx?.hasDraftDish ? 'almoco_arroz' : 'almoco_pratos';
    }
    if (second === 'guarnicao' || second === 'guarnicoes') {
      return ctx?.hasDraftDish ? 'almoco_guarnicao' : 'almoco_pratos';
    }
    if (second === 'acompanhamentos' || second === 'acompanhamento') {
      return ctx?.hasDraftDish ? 'almoco_acompanhamentos' : 'almoco_pratos';
    }
    return 'menu_main';
  }

  if (first === 'pratos' || first === 'prato-do-dia') {
    return 'almoco_pratos';
  }
  if (first === 'porcoes' || first === 'adicionais') {
    return 'porcoes';
  }
  if (first === 'bebidas') {
    return 'bebidas';
  }
  if (first === 'sacola' || first === 'carrinho') {
    return ctx?.hasCartItems ? 'pos_selecao' : 'menu_main';
  }
  if (first === 'finalizar' || first === 'checkout') {
    return ctx?.hasCartItems ? 'finalize_pedido' : 'menu_main';
  }
  if (first === 'resumo') {
    return ctx?.hasCartItems ? 'resumo_pedido' : 'menu_main';
  }
  if (first === 'confirmado') {
    return 'meus_pedidos';
  }
  if (first === 'pedidos' || first === 'meus-pedidos' || first === 'acompanhar') {
    return 'meus_pedidos';
  }
  if (first === 'portal' || first === 'gestao' || first === 'admin' || first === 'equipe') {
    return 'gestao';
  }
  if (first === 'dev' || first === 'desenvolvedor') {
    return 'desenvolvedor';
  }
  if (first === 'verificar-credencial' || first === 'credencial') {
    return 'verificar_credencial';
  }

  return null;
}

export function syncBrowserUrlForScreen(
  screen: ScreenId,
  options?: { replace?: boolean }
): void {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    const targetPath = buildPathForScreen(screen, window.location.hostname);
    const currentPath = window.location.pathname;
    if (currentPath === targetPath) return;
    const nextUrl = `${targetPath}${window.location.search || ''}${window.location.hash || ''}`;
    if (options?.replace) {
      window.history.replaceState({ screen }, '', nextUrl);
    } else {
      window.history.pushState({ screen }, '', nextUrl);
    }
  } catch {
    // Ignore history restrictions in sandboxed environments
  }
}

export interface DirectStoreRouteItem {
  id: string;
  label: string;
  description: string;
  screen: ScreenId;
}

export const DIRECT_STORE_ROUTES: DirectStoreRouteItem[] = [
  {
    id: 'home',
    label: 'Vitrine Principal',
    description: 'Link principal para bio do Instagram, WhatsApp e cartões.',
    screen: 'presentation',
  },
  {
    id: 'cardapio',
    label: 'Cardápio Direto',
    description: 'Abre direto nas categorias de almoço, porções e bebidas.',
    screen: 'menu_main',
  },
  {
    id: 'pratos',
    label: 'Montar Almoço',
    description: 'Vai direto para o Prato do Dia e escolha da proteína.',
    screen: 'almoco_pratos',
  },
  {
    id: 'porcoes',
    label: 'Porções & Extras',
    description: 'Abre direto em proteínas extras, fritas e adicionais.',
    screen: 'porcoes',
  },
  {
    id: 'bebidas',
    label: 'Bebidas Geladas',
    description: 'Abre direto na aba de refrigerantes, sucos e águas.',
    screen: 'bebidas',
  },
  {
    id: 'pedidos',
    label: 'Meus Pedidos',
    description: 'Cliente acompanha o status da entrega em tempo real.',
    screen: 'meus_pedidos',
  },
  {
    id: 'portal',
    label: 'Portal da Equipe',
    description: 'Atalho limpo para cozinha, balcão, entregas e gestão.',
    screen: 'gestao',
  },
];

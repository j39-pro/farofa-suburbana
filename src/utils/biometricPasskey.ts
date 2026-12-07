/**
 * Client-side WebAuthn / Platform Biometric Passkey helper ("Senha Digital").
 * 100% optional authentication alternative alongside Email/Phone+Password and Google Sign-In.
 * Private keys remain inside the device secure enclave (Fingerprint / Face ID / Windows Hello);
 * challenge & signature verification happen exclusively on the server.
 */

import type { ScreenId, StaffMember } from '../types/order';
import { buildStandaloneRuntimeUrl } from './appRoutes';

const BIOMETRIC_HINT_STORAGE_KEY = 'farofa_staff_biometric_hint_v1';

export function getStandaloneBiometricUrl(
  screen: ScreenId = 'gestao',
  opts?: { openDigital?: boolean }
): string {
  const baseUrl = buildStandaloneRuntimeUrl(screen);
  if (!opts?.openDigital) return baseUrl;
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}digital=1`;
}

export interface BiometricPasskeySummary {
  credentialId: string;
  deviceLabel: string;
  createdAtMs: number;
  lastUsedAtMs?: number;
}

export interface BiometricTargetProfilePayload {
  name: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  role: 'admin' | 'funcionario';
  canOrders?: boolean;
  canKitchen?: boolean;
  canDelivery?: boolean;
  canFinance?: boolean;
  active?: boolean;
}

export interface BiometricEnvironmentDiagnostic {
  supported: boolean;
  isSecureContext: boolean;
  isEmbeddedIframe: boolean;
  platformAuthenticatorAvailable: boolean | null;
  standaloneUrl: string;
}

export function isRunningInsideIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isIframeBlockingWebAuthn(): boolean {
  if (!isRunningInsideIframe()) return false;
  if (typeof document !== 'undefined') {
    const docWithPolicy = document as Document & {
      featurePolicy?: { allowsFeature?: (feature: string) => boolean };
      permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
    };
    const policy = docWithPolicy.permissionsPolicy || docWithPolicy.featurePolicy;
    if (policy && typeof policy.allowsFeature === 'function') {
      try {
        return !policy.allowsFeature('publickey-credentials-create');
      } catch {
        return true;
      }
    }
  }
  return true;
}

export function isBiometricPasskeySupported(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.isSecureContext &&
    typeof window.PublicKeyCredential === 'function' &&
    Boolean(navigator.credentials) &&
    typeof navigator.credentials.create === 'function' &&
    typeof navigator.credentials.get === 'function'
  );
}

export async function inspectBiometricEnvironment(): Promise<BiometricEnvironmentDiagnostic> {
  const supported = isBiometricPasskeySupported();
  const isSecureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  const isEmbeddedIframe = isRunningInsideIframe();
  const standaloneUrl = getStandaloneBiometricUrl('gestao', { openDigital: true });

  let platformAuthenticatorAvailable: boolean | null = null;
  if (
    supported &&
    typeof window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
  ) {
    try {
      platformAuthenticatorAvailable =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      platformAuthenticatorAvailable = null;
    }
  }

  return {
    supported,
    isSecureContext,
    isEmbeddedIframe,
    platformAuthenticatorAvailable,
    standaloneUrl,
  };
}

export function hasLocalBiometricHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BIOMETRIC_HINT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setLocalBiometricHint(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(BIOMETRIC_HINT_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(BIOMETRIC_HINT_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota
  }
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padded = base64Url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(base64Url.length / 4) * 4, '=');
  const raw = window.atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function detectFriendlyDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Este aparelho';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone (Face ID / Touch ID)';
  if (/iPad/i.test(ua)) return 'iPad (Biometria)';
  if (/Android/i.test(ua)) return 'Android (Digital / Biometria)';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac (Touch ID)';
  if (/Windows/i.test(ua)) return 'Windows (Hello / Digital)';
  return 'Navegador / Aparelho Atual';
}

function mapWebAuthnErrorToPT(err: unknown): {
  message: string;
  needsStandaloneTab?: boolean;
  alreadyRegistered?: boolean;
} {
  const inIframe = isRunningInsideIframe();
  if (err instanceof DOMException) {
    const rawMsg = (err.message || '').toLowerCase();
    const mentionsIframeOrPolicy =
      rawMsg.includes('iframe') ||
      rawMsg.includes('publickey-credentials') ||
      rawMsg.includes('permissions policy') ||
      rawMsg.includes('cross-origin');

    if (err.name === 'NotAllowedError') {
      if (inIframe || mentionsIframeOrPolicy) {
        return {
          message:
            'O navegador bloqueia a digital enquanto o app está aberto na janela de prévia. Use o botão "Abrir Portal em Aba Direta" (ou copie o link para abrir no Chrome/Safari) e ative a digital lá.',
          needsStandaloneTab: true,
        };
      }
      return {
        message:
          'A janela de digital/PIN foi fechada antes da confirmação ou este aparelho está sem bloqueio de tela ativo (digital, Face ID ou PIN). Confira o bloqueio do aparelho e tente novamente.',
      };
    }
    if (err.name === 'InvalidStateError') {
      return {
        message:
          'A Senha Digital deste aparelho já está cadastrada para sua conta. Se quiser atualizar, clique em "Substituir / Recadastrar Digital".',
        alreadyRegistered: true,
      };
    }
    if (err.name === 'SecurityError' || err.name === 'NotSupportedError') {
      return {
        message:
          'Biometria indisponível nesta janela (se estiver em prévia embutida, abra o app em aba própria ou instalado no celular).',
        needsStandaloneTab: inIframe,
      };
    }
  }
  if (err instanceof Error && err.message) {
    return { message: err.message };
  }
  return { message: 'Não foi possível concluir a verificação por Senha Digital.' };
}

async function buildAuthHeaders(
  firebaseIdToken?: string | null,
  developerToken?: string | null
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'FarofaAuth',
  };
  if (firebaseIdToken) {
    headers['X-Firebase-Id-Token'] = firebaseIdToken;
  }
  if (developerToken && developerToken.trim()) {
    headers.Authorization = `Bearer ${developerToken.trim()}`;
  }
  return headers;
}

export async function fetchAdminBiometricSummary(
  firebaseIdToken?: string | null
): Promise<{
  ok: boolean;
  byUid: Record<string, BiometricPasskeySummary[]>;
}> {
  try {
    const resp = await fetch('/api/staff/biometric/admin/summary', {
      method: 'GET',
      credentials: 'include',
      headers: await buildAuthHeaders(firebaseIdToken),
    });
    if (!resp.ok) {
      return { ok: false, byUid: {} };
    }
    const data = (await resp.json()) as {
      ok?: boolean;
      byUid?: Record<string, BiometricPasskeySummary[]>;
    };
    return {
      ok: Boolean(data.ok),
      byUid: data.byUid && typeof data.byUid === 'object' ? data.byUid : {},
    };
  } catch {
    return { ok: false, byUid: {} };
  }
}

export async function fetchBiometricStatus(
  firebaseIdToken?: string | null,
  targetUid?: string,
  developerToken?: string | null
): Promise<{
  ok: boolean;
  credentials: BiometricPasskeySummary[];
}> {
  try {
    const query = targetUid ? `?targetUid=${encodeURIComponent(targetUid)}` : '';
    const resp = await fetch(`/api/staff/biometric/status${query}`, {
      method: 'GET',
      credentials: 'include',
      headers: await buildAuthHeaders(firebaseIdToken, developerToken),
    });
    if (!resp.ok) {
      return { ok: false, credentials: [] };
    }
    const data = (await resp.json()) as {
      ok?: boolean;
      credentials?: BiometricPasskeySummary[];
    };
    const creds = Array.isArray(data.credentials) ? data.credentials : [];
    if (!targetUid && creds.length > 0) setLocalBiometricHint(true);
    return { ok: Boolean(data.ok), credentials: creds };
  } catch {
    return { ok: false, credentials: [] };
  }
}

export async function registerStaffBiometricPasskey(params: {
  firebaseIdToken?: string | null;
  developerToken?: string | null;
  deviceLabel?: string;
  allowReplace?: boolean;
  targetUid?: string;
  targetProfile?: BiometricTargetProfilePayload;
}): Promise<{
  ok: boolean;
  credential?: BiometricPasskeySummary;
  error?: string;
  needsStandaloneTab?: boolean;
  alreadyRegistered?: boolean;
}> {
  if (!isBiometricPasskeySupported()) {
    return {
      ok: false,
      error:
        'Este navegador ou dispositivo não oferece suporte a Senha Digital (biometria/WebAuthn). Use seu login Google ou e-mail e senha normalmente.',
    };
  }

  if (isIframeBlockingWebAuthn()) {
    return {
      ok: false,
      needsStandaloneTab: true,
      error:
        'O navegador bloqueia o cadastro da digital enquanto o app está aberto na janela de prévia. Toque em "Abrir Portal em Aba Direta" (ou copie o link para o Chrome/Safari) e conclua o cadastro lá.',
    };
  }

  try {
    const headers = await buildAuthHeaders(params.firebaseIdToken, params.developerToken);
    const optResp = await fetch('/api/staff/biometric/register/options', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        allowReplace: Boolean(params.allowReplace),
        ...(params.targetUid ? { targetUid: params.targetUid } : {}),
        ...(params.targetProfile ? { targetProfile: params.targetProfile } : {}),
      }),
    });
    const optData = (await optResp.json().catch(() => ({}))) as {
      ok?: boolean;
      challengeId?: string;
      challenge?: string;
      rpId?: string;
      rpName?: string;
      user?: { id: string; name: string; displayName: string };
      excludeCredentialIds?: string[];
      error?: string;
    };

    if (
      !optResp.ok ||
      !optData.ok ||
      !optData.challengeId ||
      !optData.challenge ||
      !optData.rpId ||
      !optData.user
    ) {
      return {
        ok: false,
        error: optData.error || 'Não foi possível iniciar o cadastro da Senha Digital.',
      };
    }

    const userIdBytes = new TextEncoder().encode(optData.user.id);
    // Broadly compatible WebAuthn options:
    // - No rigid authenticatorAttachment lock (works with Android fingerprint, Face ID,
    //   Windows Hello, Google Password Manager, iCloud Keychain, and Phone-to-PC QR passkeys).
    // - userVerification: 'preferred' avoids spurious NotAllowedError on devices using PIN/pattern.
    const publicKeyOptions: PublicKeyCredentialCreationOptions = {
      challenge: toArrayBuffer(base64UrlToUint8Array(optData.challenge)),
      rp: {
        id: optData.rpId,
        name: optData.rpName || 'Farofa Suburbana',
      },
      user: {
        id: toArrayBuffer(userIdBytes),
        name: optData.user.name,
        displayName: optData.user.displayName,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256 (P-256)
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
      timeout: 120_000,
      attestation: 'none',
      ...(params.allowReplace
        ? {}
        : {
            excludeCredentials: (optData.excludeCredentialIds || []).map((id) => ({
              type: 'public-key',
              id: toArrayBuffer(base64UrlToUint8Array(id)),
            })),
          }),
    };

    const created = (await navigator.credentials.create({
      publicKey: publicKeyOptions,
    })) as PublicKeyCredential | null;

    if (!created) {
      return { ok: false, error: 'Cadastro biométrico cancelado.' };
    }

    const response = created.response as AuthenticatorAttestationResponse;
    const spkiBuffer =
      typeof response.getPublicKey === 'function' ? response.getPublicKey() : null;
    const authDataBuffer =
      typeof response.getAuthenticatorData === 'function'
        ? response.getAuthenticatorData()
        : null;
    const publicKeyAlg =
      typeof response.getPublicKeyAlgorithm === 'function'
        ? response.getPublicKeyAlgorithm()
        : -7;

    if (!spkiBuffer || !authDataBuffer) {
      return {
        ok: false,
        error:
          'Este navegador não expôs a chave pública biométrica padrão. Atualize o Chrome/Safari e tente novamente.',
      };
    }

    const verifyResp = await fetch('/api/staff/biometric/register/verify', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        challengeId: optData.challengeId,
        credentialId: arrayBufferToBase64Url(created.rawId),
        clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
        authenticatorData: arrayBufferToBase64Url(authDataBuffer),
        spkiPublicKey: arrayBufferToBase64Url(spkiBuffer),
        algorithm: publicKeyAlg,
        deviceLabel: (params.deviceLabel || detectFriendlyDeviceLabel()).slice(0, 80),
      }),
    });

    const verifyData = (await verifyResp.json().catch(() => ({}))) as {
      ok?: boolean;
      credential?: BiometricPasskeySummary;
      error?: string;
    };

    if (!verifyResp.ok || !verifyData.ok || !verifyData.credential) {
      return {
        ok: false,
        error: verifyData.error || 'Não foi possível validar a Senha Digital no servidor.',
      };
    }

    setLocalBiometricHint(true);
    return { ok: true, credential: verifyData.credential };
  } catch (err) {
    const mapped = mapWebAuthnErrorToPT(err);
    return {
      ok: false,
      error: mapped.message,
      needsStandaloneTab: mapped.needsStandaloneTab,
      alreadyRegistered: mapped.alreadyRegistered,
    };
  }
}

export async function loginWithStaffBiometricPasskey(params: {
  identifier?: string;
  rememberMe?: boolean;
  scope?: 'staff' | 'developer';
}): Promise<{
  authorized: boolean;
  staffProfile?: StaffMember;
  primaryEmail?: string | null;
  developerSession?: {
    unlocked: boolean;
    method: 'passcode' | 'google';
    email: string | null;
    token: string | null;
    expiresAtMs: number;
  };
  error?: string;
  needsStandaloneTab?: boolean;
}> {
  if (!isBiometricPasskeySupported()) {
    return {
      authorized: false,
      error:
        'Este navegador ou aparelho não oferece suporte a Senha Digital (biometria/WebAuthn).',
    };
  }

  if (isIframeBlockingWebAuthn()) {
    return {
      authorized: false,
      needsStandaloneTab: true,
      error:
        'O navegador bloqueia a leitura de digital na janela de prévia. Toque em "Abrir Portal em Aba Direta" para entrar com sua digital em tela cheia.',
    };
  }

  try {
    const headers = await buildAuthHeaders(null);
    const optResp = await fetch('/api/staff/biometric/login/options', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        identifier: (params.identifier || '').trim(),
        ...(params.scope ? { scope: params.scope } : {}),
      }),
    });

    const optData = (await optResp.json().catch(() => ({}))) as {
      ok?: boolean;
      challengeId?: string;
      challenge?: string;
      rpId?: string;
      allowCredentialIds?: string[];
      error?: string;
    };

    if (!optResp.ok || !optData.ok || !optData.challengeId || !optData.challenge || !optData.rpId) {
      return {
        authorized: false,
        error:
          optData.error ||
          'Nenhuma Senha Digital cadastrada ainda. Entre com sua senha ou Google e ative a Senha Digital no portal.',
      };
    }

    const allowCredentials: PublicKeyCredentialDescriptor[] = (
      optData.allowCredentialIds || []
    ).map((id) => ({
      type: 'public-key',
      id: toArrayBuffer(base64UrlToUint8Array(id)),
    }));

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: toArrayBuffer(base64UrlToUint8Array(optData.challenge)),
        rpId: optData.rpId,
        userVerification: 'preferred',
        timeout: 120_000,
        ...(allowCredentials.length > 0 ? { allowCredentials } : {}),
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { authorized: false, error: 'Autenticação biométrica cancelada.' };
    }

    const resp = assertion.response as AuthenticatorAssertionResponse;
    const verifyResp = await fetch('/api/staff/biometric/login/verify', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        challengeId: optData.challengeId,
        credentialId: arrayBufferToBase64Url(assertion.rawId),
        clientDataJSON: arrayBufferToBase64Url(resp.clientDataJSON),
        authenticatorData: arrayBufferToBase64Url(resp.authenticatorData),
        signature: arrayBufferToBase64Url(resp.signature),
        rememberMe: params.rememberMe !== false,
      }),
    });

    const verifyData = (await verifyResp.json().catch(() => ({}))) as {
      authorized?: boolean;
      staffProfile?: StaffMember;
      primaryEmail?: string | null;
      developerSession?: {
        unlocked: boolean;
        method: 'passcode' | 'google';
        email: string | null;
        token: string | null;
        expiresAtMs: number;
      };
      error?: string;
    };

    if (!verifyResp.ok || !verifyData.authorized || !verifyData.staffProfile) {
      return {
        authorized: false,
        error: verifyData.error || 'Senha Digital não reconhecida para acesso ao portal.',
      };
    }

    setLocalBiometricHint(true);
    return {
      authorized: true,
      staffProfile: verifyData.staffProfile,
      primaryEmail: verifyData.primaryEmail || null,
      ...(verifyData.developerSession ? { developerSession: verifyData.developerSession } : {}),
    };
  } catch (err) {
    const mapped = mapWebAuthnErrorToPT(err);
    return {
      authorized: false,
      error: mapped.message,
      needsStandaloneTab: mapped.needsStandaloneTab,
    };
  }
}

export async function removeBiometricPasskey(params: {
  credentialId: string;
  firebaseIdToken?: string | null;
  developerToken?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const resp = await fetch('/api/staff/biometric/remove', {
      method: 'POST',
      credentials: 'include',
      headers: await buildAuthHeaders(params.firebaseIdToken, params.developerToken),
      body: JSON.stringify({ credentialId: params.credentialId }),
    });
    const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return { ok: Boolean(resp.ok && data.ok), error: data.error };
  } catch {
    return { ok: false, error: 'Erro ao remover Senha Digital.' };
  }
}

export async function clearAdminAuthRateLimits(
  firebaseIdToken?: string | null,
  developerToken?: string | null
): Promise<{
  ok: boolean;
  clearedCount?: number;
  clearedAuthCount?: number;
  clearedApiBuckets?: number;
  clearedTtsCooldowns?: number;
  error?: string;
}> {
  try {
    const headers = await buildAuthHeaders(firebaseIdToken);
    if (developerToken && developerToken.trim()) {
      headers.Authorization = `Bearer ${developerToken.trim()}`;
    }
    const resp = await fetch('/api/admin/repair/clear-rate-limits', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({}),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      clearedCount?: number;
      clearedAuthCount?: number;
      clearedApiBuckets?: number;
      clearedTtsCooldowns?: number;
      error?: string;
    };
    return {
      ok: Boolean(resp.ok && data.ok),
      clearedCount: data.clearedCount,
      clearedAuthCount: data.clearedAuthCount,
      clearedApiBuckets: data.clearedApiBuckets,
      clearedTtsCooldowns: data.clearedTtsCooldowns,
      error: data.error,
    };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível comunicar com o servidor para limpar bloqueios.',
    };
  }
}

/**
 * Client-side WebAuthn Biometric Passkey helper for storefront customers ("Biometria do Celular").
 * Allows customers to sign in and save favorites/preferences/birthday using their phone's
 * native Fingerprint / Face ID / PIN or alongside their Google E-mail account.
 */

import type { CustomerProfile } from '../types/order';
import {
  BiometricPasskeySummary,
  getStandaloneBiometricUrl,
  isBiometricPasskeySupported,
  isIframeBlockingWebAuthn,
  isRunningInsideIframe,
} from './biometricPasskey';

export interface BiometricCustomerSession {
  uid: string;
  email: string;
  displayName: string;
}

export function getStandaloneCustomerBiometricUrl(): string {
  const baseUrl = getStandaloneBiometricUrl('menu_main');
  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}conta_digital=1`;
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

function detectCustomerDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Celular Atual';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone (Face ID / Touch ID)';
  if (/iPad/i.test(ua)) return 'iPad (Biometria)';
  if (/Android/i.test(ua)) return 'Android (Digital / Biometria)';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac (Touch ID)';
  if (/Windows/i.test(ua)) return 'Windows (Hello / Digital)';
  return 'Aparelho Atual';
}

function mapCustomerWebAuthnError(err: unknown): {
  message: string;
  needsStandaloneTab?: boolean;
  alreadyRegistered?: boolean;
} {
  const inIframe = isRunningInsideIframe();
  if (err instanceof DOMException) {
    const rawMsg = (err.message || '').toLowerCase();
    const mentionsIframe =
      rawMsg.includes('iframe') ||
      rawMsg.includes('publickey-credentials') ||
      rawMsg.includes('permissions policy') ||
      rawMsg.includes('cross-origin');

    if (err.name === 'NotAllowedError') {
      if (inIframe || mentionsIframe) {
        return {
          message:
            'O navegador bloqueia a biometria dentro da janela de prévia. Toque em "Abrir em Aba Direta" para usar sua digital ou Face ID normalmente.',
          needsStandaloneTab: true,
        };
      }
      return {
        message:
          'A confirmação de digital/Face ID foi cancelada ou este celular está sem bloqueio de tela ativo. Tente novamente ou entre com seu e-mail.',
      };
    }
    if (err.name === 'InvalidStateError') {
      return {
        message: 'A biometria deste celular já está cadastrada nesta conta.',
        alreadyRegistered: true,
      };
    }
    if (err.name === 'SecurityError' || err.name === 'NotSupportedError') {
      return {
        message:
          'Biometria indisponível nesta janela. Abra o app no Chrome ou Safari em tela cheia.',
        needsStandaloneTab: inIframe,
      };
    }
  }
  if (err instanceof Error && err.message) {
    return { message: err.message };
  }
  return { message: 'Não foi possível concluir a biometria agora. Tente novamente ou use seu e-mail.' };
}

function buildCustomerAuthHeaders(firebaseIdToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'FarofaAuth',
  };
  if (firebaseIdToken) {
    headers['X-Firebase-Id-Token'] = firebaseIdToken;
  }
  return headers;
}

export async function fetchCustomerBiometricStatus(
  firebaseIdToken?: string | null
): Promise<{ ok: boolean; credentials: BiometricPasskeySummary[] }> {
  try {
    const resp = await fetch('/api/customer/biometric/status', {
      method: 'GET',
      credentials: 'include',
      headers: buildCustomerAuthHeaders(firebaseIdToken),
    });
    if (!resp.ok) return { ok: false, credentials: [] };
    const data = (await resp.json()) as {
      ok?: boolean;
      credentials?: BiometricPasskeySummary[];
    };
    return {
      ok: Boolean(data.ok),
      credentials: Array.isArray(data.credentials) ? data.credentials : [],
    };
  } catch {
    return { ok: false, credentials: [] };
  }
}

export async function registerCustomerBiometricPasskey(params: {
  firebaseIdToken?: string | null;
  displayName?: string;
  email?: string;
  allowReplace?: boolean;
}): Promise<{
  ok: boolean;
  credential?: BiometricPasskeySummary;
  customerSession?: BiometricCustomerSession;
  profile?: CustomerProfile;
  error?: string;
  needsStandaloneTab?: boolean;
  alreadyRegistered?: boolean;
}> {
  if (!isBiometricPasskeySupported()) {
    return {
      ok: false,
      error:
        'Este navegador ou celular não suporta biometria aqui. Você pode entrar normalmente com seu e-mail.',
    };
  }
  if (isIframeBlockingWebAuthn()) {
    return {
      ok: false,
      needsStandaloneTab: true,
      error:
        'O navegador bloqueia a biometria dentro da janela de prévia. Toque em "Abrir em Aba Direta" para ativar sua digital ou Face ID.',
    };
  }

  try {
    const headers = buildCustomerAuthHeaders(params.firebaseIdToken);
    const optResp = await fetch('/api/customer/biometric/register/options', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        displayName: params.displayName?.trim() || undefined,
        email: params.email?.trim().toLowerCase() || undefined,
        allowReplace: Boolean(params.allowReplace),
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
        error: optData.error || 'Não foi possível iniciar o cadastro da biometria.',
      };
    }

    const userIdBytes = new TextEncoder().encode(optData.user.id);
    const created = (await navigator.credentials.create({
      publicKey: {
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
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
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
      },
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
        error: 'Este navegador não suportou o formato biométrico. Atualize o Chrome ou Safari.',
      };
    }

    const verifyResp = await fetch('/api/customer/biometric/register/verify', {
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
        deviceLabel: detectCustomerDeviceLabel(),
      }),
    });

    const verifyData = (await verifyResp.json().catch(() => ({}))) as {
      ok?: boolean;
      credential?: BiometricPasskeySummary;
      customerSession?: BiometricCustomerSession;
      profile?: CustomerProfile;
      error?: string;
    };

    if (!verifyResp.ok || !verifyData.ok || !verifyData.credential) {
      return {
        ok: false,
        error: verifyData.error || 'Não foi possível validar sua biometria no servidor.',
      };
    }

    return {
      ok: true,
      credential: verifyData.credential,
      customerSession: verifyData.customerSession,
      profile: verifyData.profile,
    };
  } catch (err) {
    const mapped = mapCustomerWebAuthnError(err);
    return {
      ok: false,
      error: mapped.message,
      needsStandaloneTab: mapped.needsStandaloneTab,
      alreadyRegistered: mapped.alreadyRegistered,
    };
  }
}

export async function loginCustomerWithBiometricPasskey(params?: {
  email?: string;
}): Promise<{
  authorized: boolean;
  customerSession?: BiometricCustomerSession;
  profile?: CustomerProfile;
  error?: string;
  needsStandaloneTab?: boolean;
  notRegisteredYet?: boolean;
}> {
  if (!isBiometricPasskeySupported()) {
    return {
      authorized: false,
      error: 'Este navegador ou celular não suporta biometria aqui. Entre com seu e-mail.',
    };
  }
  if (isIframeBlockingWebAuthn()) {
    return {
      authorized: false,
      needsStandaloneTab: true,
      error:
        'O navegador bloqueia a biometria dentro da janela de prévia. Toque em "Abrir em Aba Direta" para entrar com sua digital ou Face ID.',
    };
  }

  try {
    const headers = buildCustomerAuthHeaders(null);
    const optResp = await fetch('/api/customer/biometric/login/options', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        email: params?.email?.trim().toLowerCase() || undefined,
      }),
    });

    const optData = (await optResp.json().catch(() => ({}))) as {
      ok?: boolean;
      notRegisteredYet?: boolean;
      challengeId?: string;
      challenge?: string;
      rpId?: string;
      allowCredentialIds?: string[];
      error?: string;
    };

    if (!optResp.ok || !optData.ok || !optData.challengeId || !optData.challenge || !optData.rpId) {
      return {
        authorized: false,
        notRegisteredYet: Boolean(optData.notRegisteredYet || optResp.status === 404),
        error:
          optData.error ||
          'Nenhuma biometria cadastrada ainda. Use "Primeiro acesso com Biometria" ou entre com seu e-mail.',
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
      return { authorized: false, error: 'Leitura biométrica cancelada.' };
    }

    const resp = assertion.response as AuthenticatorAssertionResponse;
    const verifyResp = await fetch('/api/customer/biometric/login/verify', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        challengeId: optData.challengeId,
        credentialId: arrayBufferToBase64Url(assertion.rawId),
        clientDataJSON: arrayBufferToBase64Url(resp.clientDataJSON),
        authenticatorData: arrayBufferToBase64Url(resp.authenticatorData),
        signature: arrayBufferToBase64Url(resp.signature),
      }),
    });

    const verifyData = (await verifyResp.json().catch(() => ({}))) as {
      authorized?: boolean;
      customerSession?: BiometricCustomerSession;
      profile?: CustomerProfile;
      error?: string;
    };

    if (!verifyResp.ok || !verifyData.authorized || !verifyData.customerSession) {
      return {
        authorized: false,
        error: verifyData.error || 'Biometria não reconhecida. Tente novamente ou entre com seu e-mail.',
      };
    }

    return {
      authorized: true,
      customerSession: verifyData.customerSession,
      profile: verifyData.profile,
    };
  } catch (err) {
    const mapped = mapCustomerWebAuthnError(err);
    return {
      authorized: false,
      error: mapped.message,
      needsStandaloneTab: mapped.needsStandaloneTab,
    };
  }
}

export async function removeCustomerBiometricPasskey(params: {
  credentialId: string;
  firebaseIdToken?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const resp = await fetch('/api/customer/biometric/remove', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerAuthHeaders(params.firebaseIdToken),
      body: JSON.stringify({ credentialId: params.credentialId }),
    });
    const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return { ok: Boolean(resp.ok && data.ok), error: data.error };
  } catch {
    return { ok: false, error: 'Erro ao remover biometria deste celular.' };
  }
}

export async function saveServerCustomerProfile(
  profile: CustomerProfile,
  firebaseIdToken?: string | null
): Promise<{ ok: boolean; profile?: CustomerProfile }> {
  try {
    const resp = await fetch('/api/customer/profile', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerAuthHeaders(firebaseIdToken),
      body: JSON.stringify(profile),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      profile?: CustomerProfile;
    };
    return { ok: Boolean(resp.ok && data.ok), profile: data.profile };
  } catch {
    return { ok: false };
  }
}

export async function logoutServerCustomerSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FarofaAuth',
      },
      body: JSON.stringify({ scope: 'customer' }),
    });
  } catch {
    // ignore network errors on logout
  }
}

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  DEVELOPER_BRAND,
  DEVELOPER_BRAND_TAGLINE,
  isAuthorizedDeveloperEmail,
} from '../data/developer';
import { J9TekBrandLogo } from './J9TekBrandLogo';
import {
  getStandaloneBiometricUrl,
  isBiometricPasskeySupported,
  isRunningInsideIframe,
  loginWithStaffBiometricPasskey,
} from '../utils/biometricPasskey';
import { lockBodyScroll } from '../utils/bodyScrollLock';

export interface DeveloperSessionState {
  unlocked: boolean;
  method: 'passcode' | 'google';
  email: string | null;
  token: string | null;
  expiresAtMs: number;
}

interface DeveloperAccessModalProps {
  isOpen: boolean;
  currentUser: User | null;
  onClose: () => void;
  onUnlockDeveloper: (session: DeveloperSessionState) => void;
}

const LEGACY_DEV_LAST_LOGIN_KEY = 'farofa_dev_last_login_v1';

function clearLegacyDevLoginStorage(): void {
  try {
    localStorage.removeItem(LEGACY_DEV_LAST_LOGIN_KEY);
  } catch {
    // ignore storage errors
  }
}

export const DeveloperAccessModal: React.FC<DeveloperAccessModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onUnlockDeveloper,
}) => {
  const [devUsername, setDevUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricNeedsTab, setBiometricNeedsTab] = useState(false);

  const isCurrentUserDeveloper = isAuthorizedDeveloperEmail(currentUser?.email);
  const biometricSupported = isBiometricPasskeySupported();
  const inEmbeddedIframe = isRunningInsideIframe();
  const standaloneDevUrl = getStandaloneBiometricUrl('desenvolvedor');

  // Keep latest onClose in ref so parent re-renders NEVER wipe typed credentials
  const onCloseRef = useRef(onClose);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      clearLegacyDevLoginStorage();
      setDevUsername('');
      setPassword('');
      setShowPassword(false);
      setRememberMe(true);
      setError(null);
      setChecking(false);
      setBiometricLoading(false);
      setBiometricNeedsTab(false);
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const verifyWithGoogleUser = async (user: User) => {
    if (!user.emailVerified || !isAuthorizedDeveloperEmail(user.email)) {
      setError('A conta selecionada não possui autorização para este painel.');
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const idToken = await user.getIdToken();
      let serverToken: string | null = null;
      let expiresAtMs = Date.now() + 7 * 24 * 60 * 60 * 1000;

      try {
        const resp = await fetch('/api/developer/verify', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseIdToken: idToken, rememberMe }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          authorized?: boolean;
          token?: string;
          expiresAtMs?: number;
          error?: string;
        };
        if (resp.ok && data.authorized) {
          serverToken = data.token || null;
          if (data.expiresAtMs) expiresAtMs = data.expiresAtMs;
        } else {
          setError(data.error || 'Conta Google não autorizada.');
          return;
        }
      } catch {
        // Offline fallback ONLY when Firebase Auth verified an authorized developer email
        if (!user.emailVerified || !isAuthorizedDeveloperEmail(user.email)) {
          setError('Servidor indisponível para validar esta sessão.');
          return;
        }
      }

      onUnlockDeveloper({
        unlocked: true,
        method: 'google',
        email: user.email?.toLowerCase() || null,
        token: serverToken,
        expiresAtMs,
      });
    } finally {
      setChecking(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setChecking(true);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, googleProvider);
      await verifyWithGoogleUser(cred.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o login da conta autorizada.'
      );
      setChecking(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError(null);
    setChecking(true);
    try {
      await signOut(auth);
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, googleProvider);
      await verifyWithGoogleUser(cred.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível trocar de conta.'
      );
      setChecking(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = devUsername.trim().toLowerCase();
    if (!cleanUser || !password) {
      setError('Informe o usuário e a senha para desbloquear.');
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const resp = await fetch('/api/developer/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          passcode: password,
          rememberMe,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        authorized?: boolean;
        token?: string;
        expiresAtMs?: number;
        error?: string;
      };

      if (resp.ok && data.authorized && data.token) {
        setDevUsername('');
        setPassword('');
        onUnlockDeveloper({
          unlocked: true,
          method: isCurrentUserDeveloper ? 'google' : 'passcode',
          email: isCurrentUserDeveloper
            ? currentUser?.email?.toLowerCase() || null
            : cleanUser,
          token: data.token,
          expiresAtMs: data.expiresAtMs || Date.now() + 7 * 24 * 60 * 60 * 1000,
        });
        return;
      }

      setError(
        data.error ||
          (resp.status === 429
            ? 'Muitas tentativas incorretas. Aguarde alguns minutos.'
            : 'Usuário ou senha incorretos. Acesso negado.')
      );
    } catch {
      setError(
        'Não foi possível conectar ao servidor para validar o acesso. Use uma conta Google autorizada.'
      );
    } finally {
      setChecking(false);
    }
  };

  const handleDeveloperBiometricLogin = async () => {
    setBiometricLoading(true);
    setError(null);
    setBiometricNeedsTab(false);
    try {
      const result = await loginWithStaffBiometricPasskey({
        identifier: devUsername.trim(),
        rememberMe,
        scope: 'developer',
      });
      if (result.authorized && result.developerSession?.unlocked && result.developerSession.token) {
        onUnlockDeveloper({
          unlocked: true,
          method: result.developerSession.method === 'google' ? 'google' : 'passcode',
          email: result.developerSession.email || result.primaryEmail || null,
          token: result.developerSession.token,
          expiresAtMs:
            result.developerSession.expiresAtMs || Date.now() + 7 * 24 * 60 * 60 * 1000,
        });
        return;
      }
      if (result.needsStandaloneTab) {
        setBiometricNeedsTab(true);
      }
      setError(
        result.error ||
          'Nenhuma Senha Digital do Desenvolvedor reconhecida. Entre com Google ou senha e ative em "Digital" no topo do Painel Dev.'
      );
    } finally {
      setBiometricLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#2D1C15]/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="developer-access-title"
      onClick={() => onCloseRef.current()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#FFFFFF] text-[#2D1C15] rounded-[26px] border border-[#2D1C15]/12 shadow-[0_24px_64px_rgba(45,28,21,0.28)] overflow-hidden"
      >
        <div className="shrink-0 bg-[#2D1C15] px-4 py-3.5 flex items-center justify-between border-b border-[#FAF6EA]/12">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-gradient-to-br from-[#262A30] to-[#121418] border border-[#E5E7EB]/20 rounded-xl px-2.5 py-1.5 shadow-xs shrink-0">
              <J9TekBrandLogo
                variant="metallic-dark"
                layout="horizontal"
                className="h-8 w-auto"
                ariaLabel={`${DEVELOPER_BRAND} — ${DEVELOPER_BRAND_TAGLINE}`}
              />
            </div>
            <div className="min-w-0">
              <h2
                id="developer-access-title"
                className="sr-only"
              >
                {DEVELOPER_BRAND} — {DEVELOPER_BRAND_TAGLINE}
              </h2>
              <p className="text-[10px] font-bold text-[#9CC9E8] uppercase tracking-widest leading-snug">
                Painel Sigiloso do Desenvolvedor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            aria-label="Fechar acesso do desenvolvedor"
            className="min-h-[44px] min-w-[44px] rounded-[8px] bg-[#FDF7ED]/10 text-[#FDF7ED] flex items-center justify-center hover:bg-[#FDF7ED]/20 active:scale-95 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 font-brand-sans bg-[#FDF7ED]">
          <p className="text-xs text-[#4F362B] leading-relaxed text-center">
            Área restrita de engenharia, propriedade intelectual e controle operacional.
            Digite seu usuário e senha autorizados ou entre com sua conta Google.
          </p>

          {/* Authorized Account Section */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#2D1C15] uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#465032]" />
                Conta Autorizada
              </span>
              {isCurrentUserDeveloper && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#465032] bg-[#465032]/10 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  Sessão Ativa
                </span>
              )}
            </div>

            {isCurrentUserDeveloper && currentUser ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => void verifyWithGoogleUser(currentUser)}
                    className="flex-1 min-h-[44px] rounded-[8px] bg-[#264359] hover:bg-[#2F536E] disabled:opacity-60 text-[#FAF6EA] font-extrabold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Code2 className="w-4 h-4 text-[#9CC9E8]" />
                    <span>Continuar com Sessão Atual</span>
                  </button>
                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => void handleSwitchAccount()}
                    className="px-3.5 min-h-[44px] rounded-[8px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] text-[11px] font-bold hover:bg-[#F5EDE3] transition-colors"
                  >
                    Trocar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={checking}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-[44px] py-2.5 rounded-[8px] bg-[#FFFFFF] hover:bg-[#F5EDE3] disabled:opacity-60 border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4 text-[#3D637A]" />
                <span>Entrar com Conta Autorizada (Google)</span>
              </button>
            )}
          </div>

          {/* Strict User + Password Section (zero pre-filled identifiers) */}
          <form
            method="post"
            autoComplete="off"
            onSubmit={handlePasswordSubmit}
            className="space-y-3"
          >
            <div className="relative flex items-center">
              <div className="flex-1 border-t border-[#2D1C15]/10" />
              <span className="px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-[#6B4D3E]">
                ou usuário e senha
              </span>
              <div className="flex-1 border-t border-[#2D1C15]/10" />
            </div>

            <div>
              <label
                htmlFor="developer-user-input"
                className="block text-[11px] font-extrabold text-[#2D1C15] uppercase tracking-wider mb-1.5"
              >
                Usuário / E-mail Autorizado
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-[#6B4D3E] absolute left-3.5 pointer-events-none" />
                <input
                  id="developer-user-input"
                  name="dev_login_id"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={devUsername}
                  onChange={(e) => {
                    setDevUsername(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Digite seu usuário"
                  className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="developer-pass-input"
                className="block text-[11px] font-extrabold text-[#2D1C15] uppercase tracking-wider mb-1.5"
              >
                Senha do Desenvolvedor
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-[#6B4D3E] absolute left-3.5 pointer-events-none" />
                <input
                  id="developer-pass-input"
                  name="dev_login_secret"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  autoComplete="new-password"
                  placeholder="Digite a senha sigilosa"
                  className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-[#4F362B] font-semibold">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#465032] rounded"
              />
              <span>Manter conectado neste aparelho (mesmo se atualizar)</span>
            </label>

            {error && (
              <div
                role="alert"
                className="text-xs font-bold text-red-800 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center space-y-2"
              >
                <p>{error}</p>
                {(biometricNeedsTab || inEmbeddedIframe) && (
                  <a
                    href={standaloneDevUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#2D1C15] text-[#F0B41E] text-[11px] font-extrabold uppercase tracking-wider hover:brightness-110"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span>Abrir em Aba Direta (Tela Cheia)</span>
                  </a>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={checking || biometricLoading}
              className="w-full min-h-[48px] rounded-[8px] bg-[#1B3448] hover:bg-[#264863] disabled:opacity-60 text-[#FAF6EA] font-black text-xs sm:text-sm uppercase tracking-wider shadow-sm active:scale-[0.985] transition-all flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4 text-[#9CC9E8]" />
              <span>{checking ? 'Validando...' : 'Desbloquear Painel'}</span>
            </button>

            {biometricSupported && (
              <button
                type="button"
                disabled={checking || biometricLoading}
                onClick={() => void handleDeveloperBiometricLogin()}
                className="w-full min-h-[44px] rounded-[8px] bg-[#FFFFFF] hover:bg-[#F5EDE3] disabled:opacity-60 border border-[#2D1C15]/18 text-[#2D1C15] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <Fingerprint className="w-4 h-4 text-[#3D637A]" />
                <span>
                  {biometricLoading
                    ? 'Aguardando biometria...'
                    : 'Entrar com Senha Digital (Biometria)'}
                </span>
              </button>
            )}
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { StaffMember, StoreSettings } from '../types/order';
import {
  DeviceSavedStaffAccount,
  forgetDeviceStaffAccount,
  readDeviceSavedStaffAccounts,
  rememberDeviceStaffAccount,
  tryStoreBrowserPasswordCredential,
} from '../utils/staffDirectoryMatch';
import {
  getStandaloneBiometricUrl,
  isBiometricPasskeySupported,
  isRunningInsideIframe,
  loginWithStaffBiometricPasskey,
} from '../utils/biometricPasskey';
import { lockBodyScroll } from '../utils/bodyScrollLock';

interface AdminAccessModalProps {
  isOpen: boolean;
  storeSettings: StoreSettings;
  onClose: () => void;
  onUnlockAdmin: (hintEmail?: string, staffProfile?: StaffMember) => void;
  onAccessStaff: (hintEmail?: string) => void;
}

const LEGACY_ADMIN_LAST_LOGIN_KEY = 'farofa_admin_last_login_v1';

function clearLegacyAdminLoginStorage(): void {
  try {
    localStorage.removeItem(LEGACY_ADMIN_LAST_LOGIN_KEY);
  } catch {
    // ignore storage errors
  }
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  onUnlockAdmin,
  onAccessStaff,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricNeedsTab, setBiometricNeedsTab] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<DeviceSavedStaffAccount[]>([]);

  const biometricSupported = isBiometricPasskeySupported();
  const inEmbeddedIframe = isRunningInsideIframe();
  const standalonePortalUrl = getStandaloneBiometricUrl('gestao');

  // Keep latest onClose in ref so parent re-renders NEVER reset typed credentials
  const onCloseRef = useRef(onClose);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      clearLegacyAdminLoginStorage();
      const cached = readDeviceSavedStaffAccounts();
      setSavedAccounts(cached);
      setUsername(cached[0]?.primaryIdentifier || '');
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

  const handleSelectSavedAccount = (acc: DeviceSavedStaffAccount) => {
    setUsername(acc.primaryIdentifier);
    setError(null);
    window.requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });
  };

  const handleForgetSavedAccount = (accountId: string) => {
    setSavedAccounts(forgetDeviceStaffAccount(accountId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('Informe seu e-mail ou celular e a senha para acessar.');
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const resp = await fetch('/api/staff/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'FarofaAuth',
        },
        body: JSON.stringify({
          identifier: cleanUser,
          password,
          rememberMe,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        authorized?: boolean;
        primaryEmail?: string | null;
        staffProfile?: StaffMember;
        error?: string;
      };

      if (resp.ok && data.authorized) {
        const directEmail =
          data.primaryEmail ||
          data.staffProfile?.email ||
          (cleanUser.includes('@') ? cleanUser.toLowerCase() : undefined);

        if (rememberMe && data.staffProfile) {
          const updated = rememberDeviceStaffAccount({
            id: data.staffProfile.uid,
            name: data.staffProfile.name,
            jobTitle: data.staffProfile.jobTitle || 'Equipe',
            primaryIdentifier: directEmail || cleanUser,
            emails: directEmail ? [directEmail] : [],
            phones: data.staffProfile.phone ? [data.staffProfile.phone] : [],
            role: data.staffProfile.role,
          });
          setSavedAccounts(updated);
          await tryStoreBrowserPasswordCredential({
            id: directEmail || cleanUser,
            password,
            name: data.staffProfile.name,
          });
        }

        // Silent Firebase Email/Password sign-in if the project has Email/Password auth enabled
        if (directEmail && !directEmail.endsWith('.local')) {
          try {
            await signInWithEmailAndPassword(auth, directEmail, password);
          } catch {
            // Optional cloud Firebase session; server-verified session already unlocked
          }
        }

        setUsername('');
        setPassword('');
        onUnlockAdmin(directEmail, data.staffProfile);
        return;
      }

      setError(
        data.error ||
          (resp.status === 429
            ? 'Muitas tentativas incorretas. Aguarde alguns minutos.'
            : 'E-mail/celular ou senha incorretos. Tente novamente.')
      );
    } catch {
      setError(
        'Servidor indisponível para conferir o acesso. Entre pelo botão Google abaixo.'
      );
    } finally {
      setChecking(false);
    }
  };

  const handleBiometricLogin = async () => {
    setBiometricLoading(true);
    setError(null);
    setBiometricNeedsTab(false);
    try {
      const result = await loginWithStaffBiometricPasskey({
        identifier: username.trim(),
        rememberMe,
      });
      if (result.authorized && result.staffProfile) {
        const directEmail = result.primaryEmail || result.staffProfile.email || undefined;
        if (rememberMe) {
          const updated = rememberDeviceStaffAccount({
            id: result.staffProfile.uid,
            name: result.staffProfile.name,
            jobTitle: result.staffProfile.jobTitle || 'Equipe',
            primaryIdentifier:
              directEmail || result.staffProfile.phone || result.staffProfile.uid,
            emails: directEmail ? [directEmail] : [],
            phones: result.staffProfile.phone ? [result.staffProfile.phone] : [],
            role: result.staffProfile.role,
          });
          setSavedAccounts(updated);
        }
        setUsername('');
        setPassword('');
        onUnlockAdmin(directEmail, result.staffProfile);
        return;
      }
      if (result.needsStandaloneTab) {
        setBiometricNeedsTab(true);
      }
      setError(
        result.error ||
          'Não foi possível entrar com a biometria agora. Use seu e-mail e senha ou Google.'
      );
    } finally {
      setBiometricLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#2D1C15]/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-access-title"
      onClick={() => onCloseRef.current()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm max-h-[92dvh] flex flex-col bg-[#FFFFFF] text-[#2D1C15] rounded-[26px] border border-[#2D1C15]/10 shadow-[0_24px_60px_rgba(45,28,21,0.22)] overflow-hidden"
      >
        <div className="shrink-0 bg-[#FAF6EA] px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#3E482A]" />
            <h2
              id="admin-access-title"
              className="font-brand-impact text-lg tracking-wider text-[#2D1C15] uppercase"
            >
              ACESSO DA EQUIPE &amp; GESTÃO
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            aria-label="Fechar caixa de acesso"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#2D1C15] hover:text-[#3E482A] flex items-center justify-center active:scale-95 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          method="post"
          autoComplete="on"
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5 font-brand-sans bg-[#FDF7ED]"
        >
          <p className="text-xs sm:text-sm text-[#4F362B] font-medium text-center">
            Entre com seu e-mail ou celular cadastrado e sua senha individual.
          </p>

          {savedAccounts.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Contas salvas neste aparelho
              </p>
              <div className="flex flex-wrap gap-1.5">
                {savedAccounts.slice(0, 4).map((acc) => {
                  const isSelected =
                    username.trim().toLowerCase() ===
                    acc.primaryIdentifier.trim().toLowerCase();
                  return (
                    <div
                      key={acc.id}
                      className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                        isSelected
                          ? 'bg-[#EEF3EB] border-[#3E482A] text-[#55643A]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#55643A]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSavedAccount(acc)}
                        className="min-h-[38px] px-2.5 text-left"
                      >
                        <span className="font-bold block leading-tight">
                          {acc.name.split(/\s+/).slice(0, 2).join(' ')}
                        </span>
                        <span className="text-[10px] text-[#6B4D3E] block leading-tight">
                          {acc.jobTitle}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleForgetSavedAccount(acc.id)}
                        aria-label={`Remover atalho de ${acc.name}`}
                        className="min-h-[38px] min-w-[32px] flex items-center justify-center text-[#6B4D3E]/70 hover:text-red-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="staff-login-identifier"
              className="block text-[11px] font-extrabold text-[#6B4D3E] uppercase tracking-wider mb-1.5"
            >
              E-mail ou Celular
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-[#6B4D3E] absolute left-3.5 pointer-events-none" />
              <input
                id="staff-login-identifier"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus={savedAccounts.length === 0}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="E-mail ou celular com DDD"
                className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 focus:border-[#55643A] focus:outline-none text-xs sm:text-sm font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="staff-login-password"
              className="block text-[11px] font-extrabold text-[#6B4D3E] uppercase tracking-wider mb-1.5"
            >
              Senha Individual
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-[#6B4D3E] absolute left-3.5 pointer-events-none" />
              <input
                ref={passwordInputRef}
                id="staff-login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 focus:border-[#55643A] focus:outline-none text-sm font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/60"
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

          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-[#6B4D3E] font-semibold">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 accent-[#465032] rounded"
            />
            <span>Manter conectado e salvo neste aparelho</span>
          </label>

          {error && (
            <div
              role="alert"
              className="text-xs font-bold text-red-800 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center space-y-2"
            >
              <p>{error}</p>
              {(biometricNeedsTab || inEmbeddedIframe) && (
                <a
                  href={standalonePortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#3E482A] text-[#FAF6EA] text-[11px] font-extrabold uppercase tracking-wider hover:brightness-110"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                  <span>Abrir em Aba Direta</span>
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={checking || biometricLoading}
            className="w-full min-h-[46px] rounded-[8px] bg-[#3E482A] hover:brightness-110 disabled:opacity-60 text-[#FAF6EA] font-bold text-xs sm:text-sm uppercase tracking-wider active:scale-[0.985] transition-all"
          >
            {checking ? 'Verificando...' : 'Entrar no Painel'}
          </button>

          <div className="pt-2 space-y-2">
            {biometricSupported && (
              <button
                type="button"
                disabled={checking || biometricLoading}
                onClick={() => void handleBiometricLogin()}
                className="w-full min-h-[44px] py-2.5 rounded-[8px] bg-[#FFFFFF] hover:bg-[#F5EDE3] border border-[#2D1C15]/16 disabled:opacity-60 text-[#2D1C15] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
              >
                <Fingerprint className="w-4 h-4 text-[#3E482A]" />
                <span>
                  {biometricLoading
                    ? 'Aguardando biometria...'
                    : 'Entrar com Biometria do Celular'}
                </span>
              </button>
            )}
            <button
              type="button"
              disabled={checking || biometricLoading}
              onClick={() =>
                onAccessStaff(username.includes('@') ? username.trim().toLowerCase() : undefined)
              }
              className="w-full min-h-[44px] py-2.5 rounded-[8px] bg-[#FFFFFF] hover:bg-[#F5EDE3] disabled:opacity-60 border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors"
            >
              <Users className="w-4 h-4 text-[#465032]" />
              <span>Entrar com E-mail (Google)</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

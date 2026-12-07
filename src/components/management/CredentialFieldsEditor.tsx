import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  Image as ImageIcon,
  KeyRound,
  PenLine,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { HolderSignatureMode, StaffRole } from '../../types/order';
import {
  BiometricPasskeySummary,
  getStandaloneBiometricUrl,
  isBiometricPasskeySupported,
  isRunningInsideIframe,
} from '../../utils/biometricPasskey';
import { evaluateCnhValidity } from '../../utils/credentialAlertsAndVerify';
import {
  formatBrDateInput,
  formatBrazilPhoneInput,
  formatBrazilPlateInput,
  formatCpfInput,
  isValidOptionalBrDate,
  isValidOptionalEmail,
} from '../../utils/inputValidation';
import {
  MAX_ADDITIONAL_CONTACTS,
  TeamDirectoryProfile,
  findTeamProfileSuggestions,
  normalizeEmailList,
  normalizePhoneDigitsKey,
  normalizePhoneList,
} from '../../utils/staffDirectoryMatch';
import { normalizeJobTitleList } from '../../utils/credentialCnhDefaults';
import { CanvasAssinatura } from './CanvasAssinatura';
import { CredentialCameraModal } from './CredentialCameraModal';
import { StaffFunctionsField } from './StaffFunctionsField';

export interface CredentialFieldsDraft {
  name: string;
  jobTitle: string;
  additionalJobTitles?: string[];
  email: string;
  additionalEmails?: string[];
  phone: string;
  additionalPhones?: string[];
  loginPasswordEnabled?: boolean;
  plate: string;
  photoUrl: string;
  rg: string;
  cpf: string;
  hasCnh: boolean;
  cnh: string;
  cnhCategory: string;
  cnhValidity: string;
  cnhFirstLicense: string;
  cnhObservations: string;
  signatureName: string;
  holderSignatureMode: HolderSignatureMode;
  holderSignatureDataUrl: string;
  credentialIssuedAt?: string;
  credentialLastPrintedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
  active: boolean;
}

export interface StaffRolePermissionsDraft {
  role: StaffRole;
  canOrders: boolean;
  canKitchen: boolean;
  canDelivery: boolean;
  canFinance: boolean;
  active: boolean;
  disableRoleSelect?: boolean;
}

interface CredentialFieldsEditorProps {
  title?: string;
  draft: CredentialFieldsDraft;
  onChange: (next: CredentialFieldsDraft) => void;
  onPickPhoto: (file: File) => void;
  defaultResponsiblePlaceholder: string;
  jobTitleOptions?: string[];
  staffPerms?: StaffRolePermissionsDraft;
  onChangeStaffPerms?: (next: StaffRolePermissionsDraft) => void;
  knownProfiles?: TeamDirectoryProfile[];
  excludeProfileKey?: string;
  onApplyRecognizedProfile?: (profile: TeamDirectoryProfile) => void;
  passwordConfigured?: boolean;
  onSaveIndividualPassword?: (
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  onRemoveIndividualPassword?: () => Promise<{ ok: boolean; message: string }>;
  biometricPasskeys?: BiometricPasskeySummary[];
  digitalStatus?: CollaboratorDigitalStatus;
  onRegisterBiometric?: (opts?: {
    allowReplace?: boolean;
    deviceLabel?: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    needsStandaloneTab?: boolean;
    alreadyRegistered?: boolean;
  }>;
  onRemoveBiometric?: (
    credentialId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  initialOpenSection?: CredentialEditorSectionKey | null;
  saving?: boolean;
  saveLabel?: string;
  onSave: () => void;
  onCancel: () => void;
}

type PrimaryDocKind = 'rg' | 'cpf' | 'cnh';
export type CredentialEditorSectionKey = 'contato' | 'digital' | 'cnh' | 'assinatura';
export type CollaboratorDigitalStatus = 'ativa' | 'pendente' | 'ausente';

// Títulos em marrom, dados em verde musgo claro (diretriz oficial de formulários de dados)
const DISCREET_LABEL_CLS = 'text-[10.5px] font-semibold text-[#6B4D3E] leading-tight';
const VALUE_INPUT_CLS =
  'w-full min-h-[38px] bg-transparent border-0 border-b border-transparent hover:border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none px-0 py-0.5 text-[14px] font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/40 placeholder:font-normal rounded-none transition-colors';

/**
 * Editor minimalista de dados do colaborador e credencial:
 * - Títulos em marrom (#6B4D3E), dados preenchidos em verde musgo claro (#55643A).
 * - Múltiplas funções/cargos (com hierarquia tipográfica), múltiplos celulares e múltiplos e-mails.
 * - Login individual com senha (e-mail ou celular + senha) salvo no cofre seguro do servidor.
 * - Reconhecimento inteligente de dados para eliminar duplicatas.
 */
export const CredentialFieldsEditor: React.FC<CredentialFieldsEditorProps> = ({
  title = 'Dados do colaborador',
  draft,
  onChange,
  onPickPhoto,
  defaultResponsiblePlaceholder,
  jobTitleOptions,
  staffPerms,
  onChangeStaffPerms,
  knownProfiles,
  excludeProfileKey,
  onApplyRecognizedProfile,
  passwordConfigured,
  onSaveIndividualPassword,
  onRemoveIndividualPassword,
  biometricPasskeys = [],
  digitalStatus,
  onRegisterBiometric,
  onRemoveBiometric,
  initialOpenSection = null,
  saving = false,
  saveLabel = 'Salvar',
  onSave,
  onCancel,
}) => {
  const [primaryDocKind, setPrimaryDocKind] = useState<PrimaryDocKind>('rg');
  const [openSection, setOpenSection] = useState<CredentialEditorSectionKey | null>(
    initialOpenSection
  );
  const [confirmRevokeStep, setConfirmRevokeStep] = useState<boolean>(false);
  const [showCameraModal, setShowCameraModal] = useState<boolean>(false);

  const [newExtraJobTitle, setNewExtraJobTitle] = useState('');
  const [newExtraPhone, setNewExtraPhone] = useState('');
  const [newExtraEmail, setNewExtraEmail] = useState('');
  const [extraEmailError, setExtraEmailError] = useState<string | null>(null);

  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [biometricDeviceLabel, setBiometricDeviceLabel] = useState('');
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricNeedsTab, setBiometricNeedsTab] = useState(false);
  const [biometricAlreadyRegistered, setBiometricAlreadyRegistered] = useState(false);
  const [biometricLinkCopied, setBiometricLinkCopied] = useState(false);
  const [biometricFeedback, setBiometricFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const biometricSupported = useMemo(() => isBiometricPasskeySupported(), []);
  const runningInIframe = useMemo(() => isRunningInsideIframe(), []);
  const standalonePortalUrl = useMemo(
    () => getStandaloneBiometricUrl('gestao', { openDigital: true }),
    []
  );

  useEffect(() => {
    if (initialOpenSection) {
      setOpenSection(initialOpenSection);
    }
  }, [initialOpenSection]);

  const extraJobTitles = useMemo(
    () =>
      normalizeJobTitleList(draft.jobTitle, draft.additionalJobTitles).slice(
        draft.jobTitle.trim() ? 1 : 0
      ),
    [draft.jobTitle, draft.additionalJobTitles]
  );

  const extraPhones = useMemo(() => {
    const primaryDigits = normalizePhoneDigitsKey(draft.phone);
    return normalizePhoneList(draft.phone, draft.additionalPhones).filter(
      (ph) => !primaryDigits || normalizePhoneDigitsKey(ph) !== primaryDigits
    );
  }, [draft.phone, draft.additionalPhones]);

  const extraEmails = useMemo(() => {
    const primaryLower = draft.email.trim().toLowerCase();
    return normalizeEmailList(draft.email, draft.additionalEmails).filter(
      (em) => em !== primaryLower
    );
  }, [draft.email, draft.additionalEmails]);

  const recognizedSuggestions = useMemo(() => {
    if (!knownProfiles || knownProfiles.length === 0) return [];
    return findTeamProfileSuggestions(
      {
        name: draft.name,
        email: draft.email,
        phone: draft.phone,
        docValue: draft.cpf || draft.cnh || draft.rg,
        excludeKey: excludeProfileKey,
      },
      knownProfiles
    ).filter((m) => m.score >= 55);
  }, [
    knownProfiles,
    draft.name,
    draft.email,
    draft.phone,
    draft.cpf,
    draft.cnh,
    draft.rg,
    excludeProfileKey,
  ]);

  const effectivePrimaryDoc: PrimaryDocKind =
    !draft.hasCnh && primaryDocKind === 'cnh' ? 'rg' : primaryDocKind;

  const signatureMode: HolderSignatureMode =
    draft.holderSignatureMode === 'desenhada' ? 'desenhada' : 'caneta_impressa';

  const resolvedJobOptions =
    jobTitleOptions && jobTitleOptions.length > 0
      ? jobTitleOptions.includes(draft.jobTitle)
        ? jobTitleOptions
        : draft.jobTitle.trim()
          ? [draft.jobTitle, ...jobTitleOptions]
          : jobTitleOptions
      : null;

  const cnhEval = draft.hasCnh ? evaluateCnhValidity(draft.cnhValidity) : null;

  const emailInvalid = !isValidOptionalEmail(draft.email);
  const cnhValidityInvalid =
    draft.hasCnh && !isValidOptionalBrDate(draft.cnhValidity);
  const cnhFirstLicenseInvalid =
    draft.hasCnh && !isValidOptionalBrDate(draft.cnhFirstLicense);
  const hasValidationError =
    emailInvalid || cnhValidityInvalid || cnhFirstLicenseInvalid;

  const hasPasswordActive = Boolean(passwordConfigured ?? draft.loginPasswordEnabled);

  const toggleSection = (key: CredentialEditorSectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleSetHasCnh = (nextHasCnh: boolean) => {
    onChange({ ...draft, hasCnh: nextHasCnh });
    if (!nextHasCnh) {
      if (primaryDocKind === 'cnh') {
        setPrimaryDocKind('rg');
      }
      if (openSection === 'cnh') setOpenSection(null);
    }
  };

  const handleAddExtraJobTitle = () => {
    const clean = newExtraJobTitle.trim().slice(0, 80);
    if (!clean) return;
    if (extraJobTitles.length >= MAX_ADDITIONAL_CONTACTS) return;
    const merged = normalizeJobTitleList(draft.jobTitle, [...extraJobTitles, clean]);
    const nextPrimary = merged[0] || clean;
    const nextExtras = merged.slice(1);
    const needsCnh =
      draft.hasCnh ||
      merged.some((t) => /entregador|motoboy|motociclista/i.test(t));
    onChange({
      ...draft,
      jobTitle: nextPrimary,
      additionalJobTitles: nextExtras,
      hasCnh: needsCnh,
    });
    setNewExtraJobTitle('');
  };

  const handlePromoteJobTitle = (titleToPromote: string) => {
    const currentPrimary = draft.jobTitle.trim();
    const nextExtras = normalizeJobTitleList(titleToPromote, [
      ...(currentPrimary ? [currentPrimary] : []),
      ...extraJobTitles.filter((t) => t !== titleToPromote),
    ]).slice(1);
    onChange({
      ...draft,
      jobTitle: titleToPromote,
      additionalJobTitles: nextExtras,
    });
  };

  const handleRemoveExtraJobTitle = (titleToRemove: string) => {
    onChange({
      ...draft,
      additionalJobTitles: extraJobTitles.filter((t) => t !== titleToRemove),
    });
  };

  const handleAddExtraPhone = () => {
    const formatted = formatBrazilPhoneInput(newExtraPhone).trim();
    if (normalizePhoneDigitsKey(formatted).length < 8) return;
    if (extraPhones.length >= MAX_ADDITIONAL_CONTACTS) return;
    const nextList = normalizePhoneList(draft.phone, [...extraPhones, formatted]);
    const primaryDigits = normalizePhoneDigitsKey(draft.phone);
    onChange({
      ...draft,
      phone: draft.phone.trim() ? draft.phone : nextList[0] || formatted,
      additionalPhones: draft.phone.trim()
        ? nextList.filter((ph) => normalizePhoneDigitsKey(ph) !== primaryDigits)
        : nextList.slice(1),
    });
    setNewExtraPhone('');
  };

  const handleRemoveExtraPhone = (phoneToRemove: string) => {
    const targetDigits = normalizePhoneDigitsKey(phoneToRemove);
    onChange({
      ...draft,
      additionalPhones: extraPhones.filter(
        (ph) => normalizePhoneDigitsKey(ph) !== targetDigits
      ),
    });
  };

  const handleAddExtraEmail = () => {
    const clean = newExtraEmail.trim().toLowerCase();
    if (!clean) return;
    if (!isValidOptionalEmail(clean) || !clean.includes('@')) {
      setExtraEmailError('Informe um e-mail válido.');
      return;
    }
    if (extraEmails.length >= MAX_ADDITIONAL_CONTACTS) return;
    setExtraEmailError(null);
    const nextList = normalizeEmailList(draft.email, [...extraEmails, clean]);
    const primaryLower = draft.email.trim().toLowerCase();
    onChange({
      ...draft,
      email: draft.email.trim() ? draft.email : nextList[0] || clean,
      additionalEmails: draft.email.trim()
        ? nextList.filter((em) => em !== primaryLower)
        : nextList.slice(1),
    });
    setNewExtraEmail('');
  };

  const handleRemoveExtraEmail = (emailToRemove: string) => {
    const target = emailToRemove.trim().toLowerCase();
    onChange({
      ...draft,
      additionalEmails: extraEmails.filter((em) => em !== target),
    });
  };

  const handleSavePasswordClick = async () => {
    if (!onSaveIndividualPassword) return;
    const pwd = newPasswordInput.trim();
    if (pwd.length < 6) {
      setPasswordFeedback({
        ok: false,
        text: 'A senha precisa ter pelo menos 6 caracteres.',
      });
      return;
    }
    setPasswordBusy(true);
    setPasswordFeedback(null);
    try {
      const result = await onSaveIndividualPassword(pwd);
      setPasswordFeedback({ ok: result.ok, text: result.message });
      if (result.ok) {
        setNewPasswordInput('');
        setShowPasswordInput(false);
        onChange({ ...draft, loginPasswordEnabled: true });
      }
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleRemovePasswordClick = async () => {
    if (!onRemoveIndividualPassword) return;
    setPasswordBusy(true);
    setPasswordFeedback(null);
    try {
      const result = await onRemoveIndividualPassword();
      setPasswordFeedback({ ok: result.ok, text: result.message });
      if (result.ok) {
        onChange({ ...draft, loginPasswordEnabled: false });
      }
    } finally {
      setPasswordBusy(false);
    }
  };

  const firstWorkerName = (draft.name.trim().split(/\s+/)[0] || 'colaborador').slice(0, 32);

  const handleRegisterBiometricClick = async (allowReplace = false) => {
    if (!onRegisterBiometric) return;
    setBiometricBusy(true);
    setBiometricFeedback(null);
    setBiometricNeedsTab(false);
    setBiometricAlreadyRegistered(false);
    try {
      const cleanLabel = biometricDeviceLabel.trim().slice(0, 60);
      const res = await onRegisterBiometric({
        allowReplace,
        ...(cleanLabel ? { deviceLabel: cleanLabel } : {}),
      });
      if (res.ok) {
        setBiometricDeviceLabel('');
        setBiometricFeedback({
          ok: true,
          text: `Digital de ${firstWorkerName} cadastrada com sucesso neste aparelho!`,
        });
      } else {
        setBiometricNeedsTab(Boolean(res.needsStandaloneTab));
        setBiometricAlreadyRegistered(Boolean(res.alreadyRegistered));
        setBiometricFeedback({
          ok: false,
          text: res.error || 'Não foi possível cadastrar a digital neste aparelho.',
        });
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleRemoveBiometricClick = async (credentialId: string) => {
    if (!onRemoveBiometric) return;
    setBiometricBusy(true);
    setBiometricFeedback(null);
    try {
      const res = await onRemoveBiometric(credentialId);
      setBiometricFeedback({
        ok: res.ok,
        text: res.ok
          ? 'Digital removida deste colaborador.'
          : res.error || 'Não foi possível remover a digital.',
      });
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleCopyStandaloneBiometricLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(standalonePortalUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = standalonePortalUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setBiometricLinkCopied(true);
      window.setTimeout(() => setBiometricLinkCopied(false), 3500);
    } catch {
      setBiometricFeedback({
        ok: false,
        text: `Copie este link e abra no Chrome/Safari: ${standalonePortalUrl}`,
      });
    }
  };

  const resolvedDigitalStatus: CollaboratorDigitalStatus =
    biometricPasskeys.length > 0
      ? 'ativa'
      : digitalStatus ||
        (hasPasswordActive || Boolean(draft.email.trim()) || Boolean(staffPerms)
          ? 'pendente'
          : 'ausente');

  const digitalStatusMeta = (() => {
    if (resolvedDigitalStatus === 'ativa') {
      return {
        label: 'Ativa',
        toneClass: 'text-[#3E482A]',
        summary: `Ativa · ${biometricPasskeys.length} aparelho${biometricPasskeys.length > 1 ? 's' : ''} cadastrado${biometricPasskeys.length > 1 ? 's' : ''}`,
        detail: `A credencial digital de ${draft.name.trim() || 'colaborador'} está pronta para login rápido por biometria ou PIN.`,
      };
    }
    if (resolvedDigitalStatus === 'pendente') {
      return {
        label: 'Pendente',
        toneClass: 'text-[#9A6E00]',
        summary: 'Pendente · Acesso pronto, falta cadastrar a digital',
        detail: `O acesso ao portal já existe para ${draft.name.trim() || 'este colaborador'}, mas nenhuma digital foi gravada ainda. Cadastre neste aparelho abaixo.`,
      };
    }
    return {
      label: 'Sem digital',
      toneClass: 'text-[#B91C1C]',
      summary: 'Sem digital · Lacuna de cadastro (configure acesso ou biometria)',
      detail: `${draft.name.trim() || 'Este colaborador'} ainda não possui senha individual nem biometria vinculada. Grave a digital abaixo para ativar o acesso direto.`,
    };
  })();

  const contatoSummary = (() => {
    const parts: string[] = [];
    if (draft.phone.trim()) {
      parts.push(
        `${draft.phone.trim()}${extraPhones.length > 0 ? ` (+${extraPhones.length})` : ''}`
      );
    } else if (extraPhones.length > 0) {
      parts.push(`${extraPhones.length} celular(es)`);
    }
    if (draft.email.trim()) {
      parts.push(
        `${draft.email.trim()}${extraEmails.length > 0 ? ` (+${extraEmails.length})` : ''}`
      );
    } else if (extraEmails.length > 0) {
      parts.push(`${extraEmails.length} e-mail(s)`);
    }
    if (hasPasswordActive) {
      parts.push('Senha ativa');
    }
    if (staffPerms) {
      parts.push(staffPerms.role === 'admin' ? 'ADM' : 'Equipe');
    }
    return parts.length > 0 ? parts.join(' · ') : 'Telefones, e-mails, senha e acesso';
  })();

  const cnhSummary = (() => {
    if (cnhEval && (cnhEval.status === 'expired' || cnhEval.status === 'expiring_soon')) {
      return `${cnhEval.label}${draft.plate.trim() ? ` · ${draft.plate.trim()}` : ''}`;
    }
    const parts: string[] = [];
    if (draft.plate.trim()) parts.push(draft.plate.trim().toUpperCase());
    if (draft.cnhCategory.trim()) parts.push(`Cat. ${draft.cnhCategory.trim()}`);
    if (draft.cnhValidity.trim()) parts.push(`Val. ${draft.cnhValidity.trim()}`);
    return parts.length > 0 ? parts.join(' · ') : 'Placa, categoria e validade';
  })();

  const assinaturaSummary = (() => {
    const parts: string[] = [];
    parts.push(
      draft.credentialRevoked
        ? `Revogada${draft.credentialRevokedAt ? ` (${draft.credentialRevokedAt})` : ''}`
        : 'Ativa'
    );
    parts.push(signatureMode === 'desenhada' ? 'Na tela' : 'Caneta');
    if (draft.credentialLastPrintedAt) {
      parts.push(`Imp. ${draft.credentialLastPrintedAt}`);
    }
    return parts.join(' · ');
  })();

  const handleToggleRevoke = () => {
    if (draft.credentialRevoked) {
      onChange({
        ...draft,
        credentialRevoked: false,
        credentialRevokedAt: '',
      });
      setConfirmRevokeStep(false);
      return;
    }
    if (!confirmRevokeStep) {
      setConfirmRevokeStep(true);
      return;
    }
    const nowBr = new Date().toLocaleDateString('pt-BR');
    onChange({
      ...draft,
      credentialRevoked: true,
      credentialRevokedAt: nowBr,
    });
    setConfirmRevokeStep(false);
  };

  const orderedDocKinds: PrimaryDocKind[] = (() => {
    const base: PrimaryDocKind[] = draft.hasCnh ? ['rg', 'cpf', 'cnh'] : ['rg', 'cpf'];
    if (effectivePrimaryDoc === 'rg') return base;
    return [effectivePrimaryDoc, ...base.filter((k) => k !== effectivePrimaryDoc)];
  })();

  const docOptions: { id: PrimaryDocKind; label: string }[] = draft.hasCnh
    ? [
        { id: 'rg', label: 'RG' },
        { id: 'cpf', label: 'CPF' },
        { id: 'cnh', label: 'CNH' },
      ]
    : [
        { id: 'rg', label: 'RG' },
        { id: 'cpf', label: 'CPF' },
      ];

  return (
    <div className="space-y-3 py-1">
      {/* Compact Unboxed Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#6B4D3E] truncate">
          {title}
        </span>
        <div className="flex items-center gap-0.5 shrink-0 -mr-2">
          <button
            type="button"
            disabled={saving || !draft.name.trim() || hasValidationError}
            onClick={onSave}
            className="min-h-[44px] px-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#3E482A] hover:text-[#2D1C15] disabled:opacity-40 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : saveLabel}</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar"
            title="Fechar"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Smart Recognition Banner (prevents duplicate records & retrieves known data) */}
      {recognizedSuggestions.length > 0 && onApplyRecognizedProfile && (
        <div className="rounded-lg bg-[#FFF9EC] border border-[#F0B41E]/60 px-3 py-2 space-y-1.5">
          <p className="text-[10.5px] font-bold text-[#6B4D3E] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>Cadastro reconhecido na equipe (resgate de dados):</span>
          </p>
          <div className="space-y-1">
            {recognizedSuggestions.slice(0, 2).map((s) => (
              <div
                key={s.profile.key}
                className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0">
                  <span className="font-bold text-[#2D1C15]">{s.profile.name}</span>
                  <span className="text-[#55643A] font-medium">
                    {' '}
                    · {s.profile.allJobTitles.join(' · ')}
                  </span>
                  <span className="text-[#6B4D3E] block text-[10px]">
                    {s.reason}
                    {s.profile.allEmails[0] ? ` · ${s.profile.allEmails[0]}` : ''}
                    {s.profile.allPhones[0] ? ` · ${s.profile.allPhones[0]}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyRecognizedProfile(s.profile)}
                  className="min-h-[36px] px-2.5 rounded bg-[#3E482A] text-[#FAF6EA] text-[10.5px] font-bold hover:bg-[#465032] transition-colors shrink-0"
                >
                  Mesclar dados
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photo 3x4 */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-10 h-[52px] bg-[#F8F2EA] overflow-hidden shrink-0 flex items-center justify-center">
          {draft.photoUrl ? (
            <img
              src={draft.photoUrl}
              alt={`Foto 3×4 de ${draft.name || 'colaborador'}`}
              className="w-full h-full object-cover rounded-none"
            />
          ) : (
            <Camera className="w-4 h-4 text-[#6B4D3E]/45" />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCameraModal(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#3E482A] hover:text-[#2D1C15] transition-colors"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Tirar foto</span>
          </button>
          <label className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4D3E] hover:text-[#2D1C15] cursor-pointer transition-colors">
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Galeria</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onPickPhoto(file);
                }
                e.target.value = '';
              }}
            />
          </label>
        </div>
        <CredentialCameraModal
          isOpen={showCameraModal}
          holderName={draft.name || 'Colaborador'}
          onCaptured={(capturedUrl) => {
            onChange({ ...draft, photoUrl: capturedUrl });
          }}
          onClose={() => setShowCameraModal(false)}
        />
      </div>

      {/* ORDERED SEQUENCE: 1. Nome → 2. Funções/Cargos (com hierarquia) → 3. Contato → 4. Documentos */}
      <div className="space-y-2.5">
        {/* 1. Nome */}
        <label className="flex flex-col text-left">
          <span className={DISCREET_LABEL_CLS}>Nome</span>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
            maxLength={120}
            placeholder="Nome completo"
            className={VALUE_INPUT_CLS}
          />
        </label>

        {/* 2. Função + Funções Secundárias */}
        <StaffFunctionsField
          primaryTitle={draft.jobTitle}
          secondaryTitles={extraJobTitles}
          primaryOptions={resolvedJobOptions}
          suggestionOptions={jobTitleOptions || []}
          datalistId="credential-extra-job-titles-list"
          onChangePrimary={(nextPrimary) => {
            const needsCnh =
              draft.hasCnh ||
              /entregador|motoboy|motociclista/i.test(nextPrimary);
            onChange({
              ...draft,
              jobTitle: nextPrimary,
              additionalJobTitles: extraJobTitles.filter(
                (t) => t.trim().toLowerCase() !== nextPrimary.trim().toLowerCase()
              ),
              hasCnh: needsCnh,
            });
          }}
          onChangeSecondary={(nextExtras) => {
            const needsCnh =
              draft.hasCnh ||
              nextExtras.some((t) => /entregador|motoboy|motociclista/i.test(t));
            onChange({
              ...draft,
              additionalJobTitles: nextExtras,
              hasCnh: needsCnh,
            });
          }}
        />

        {/* 3. Contato (collapsible: múltiplos celulares, múltiplos e-mails, senha individual e acesso) */}
        <div>
          <button
            type="button"
            onClick={() => toggleSection('contato')}
            aria-expanded={openSection === 'contato'}
            className="w-full min-h-[48px] py-1 flex items-center justify-between gap-2 text-left hover:bg-[#F8F2EA]/60 transition-colors rounded"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-[#6B4D3E] leading-[1.2] truncate">
                Contato e Login Individual
              </p>
              <p className="text-[10.5px] font-medium text-[#55643A] leading-[1.25] truncate mt-0.5">
                {contatoSummary}
              </p>
            </div>
            {openSection === 'contato' ? (
              <ChevronDown className="w-4 h-4 text-[#3E482A] shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#6B4D3E]/60 shrink-0" />
            )}
          </button>

          {openSection === 'contato' && (
            <div className="pb-2 pl-3 space-y-3 pt-1">
              {/* Celulares (Principal + Adicionais) */}
              <div className="space-y-1.5">
                <label className="flex flex-col text-left">
                  <span className={DISCREET_LABEL_CLS}>Celular Principal</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={draft.phone}
                    onChange={(e) =>
                      onChange({
                        ...draft,
                        phone: formatBrazilPhoneInput(e.target.value),
                      })
                    }
                    maxLength={20}
                    placeholder="(21) 99999-9999"
                    className={`${VALUE_INPUT_CLS} font-price`}
                  />
                </label>

                {extraPhones.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {extraPhones.map((ph) => (
                      <span
                        key={ph}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/12 text-[11px] font-price font-semibold text-[#55643A]"
                      >
                        <span>{ph}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExtraPhone(ph)}
                          aria-label={`Remover celular ${ph}`}
                          className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-red-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {extraPhones.length < MAX_ADDITIONAL_CONTACTS && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="tel"
                      inputMode="tel"
                      value={newExtraPhone}
                      onChange={(e) =>
                        setNewExtraPhone(formatBrazilPhoneInput(e.target.value))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddExtraPhone();
                        }
                      }}
                      maxLength={20}
                      placeholder="+ Outro celular do colaborador"
                      className="flex-1 min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/12 focus:border-[#55643A] focus:outline-none px-0 py-0.5 text-xs font-price font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 placeholder:font-normal"
                    />
                    <button
                      type="button"
                      disabled={normalizePhoneDigitsKey(newExtraPhone).length < 8}
                      onClick={handleAddExtraPhone}
                      className="min-h-[40px] px-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#3E482A] hover:text-[#2D1C15] disabled:opacity-40 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Celular</span>
                    </button>
                  </div>
                )}
              </div>

              {/* E-mails (Principal + Adicionais) */}
              <div className="space-y-1.5">
                <label className="flex flex-col text-left">
                  <span className={DISCREET_LABEL_CLS}>E-mail Principal</span>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) => onChange({ ...draft, email: e.target.value })}
                    maxLength={160}
                    placeholder="exemplo@gmail.com"
                    aria-invalid={emailInvalid}
                    className={VALUE_INPUT_CLS}
                  />
                  {emailInvalid && (
                    <span className="text-[10px] font-medium text-red-700 mt-0.5">
                      Informe um e-mail válido ou deixe em branco.
                    </span>
                  )}
                </label>

                {extraEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {extraEmails.map((em) => (
                      <span
                        key={em}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/12 text-[11px] font-semibold text-[#55643A]"
                      >
                        <span className="truncate max-w-[200px]">{em}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExtraEmail(em)}
                          aria-label={`Remover e-mail ${em}`}
                          className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-red-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {extraEmails.length < MAX_ADDITIONAL_CONTACTS && (
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="email"
                        value={newExtraEmail}
                        onChange={(e) => {
                          setNewExtraEmail(e.target.value);
                          if (extraEmailError) setExtraEmailError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddExtraEmail();
                          }
                        }}
                        maxLength={160}
                        placeholder="+ Outro e-mail do colaborador"
                        className="flex-1 min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/12 focus:border-[#55643A] focus:outline-none px-0 py-0.5 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 placeholder:font-normal"
                      />
                      <button
                        type="button"
                        disabled={!newExtraEmail.trim()}
                        onClick={handleAddExtraEmail}
                        className="min-h-[40px] px-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#3E482A] hover:text-[#2D1C15] disabled:opacity-40 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>E-mail</span>
                      </button>
                    </div>
                    {extraEmailError && (
                      <span className="text-[10px] font-medium text-red-700 block">
                        {extraEmailError}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Login com Senha Individual (E-mail ou Celular) */}
              {onSaveIndividualPassword && (
                <div className="pt-2 border-t border-[#2D1C15]/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E] inline-flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Senha Individual (Login por E-mail ou Celular)</span>
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        hasPasswordActive ? 'text-[#3E482A]' : 'text-[#6B4D3E]/70'
                      }`}
                    >
                      {hasPasswordActive ? 'Ativa' : 'Sem senha'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 flex items-center">
                      <input
                        type={showPasswordInput ? 'text' : 'password'}
                        value={newPasswordInput}
                        onChange={(e) => {
                          setNewPasswordInput(e.target.value);
                          if (passwordFeedback) setPasswordFeedback(null);
                        }}
                        autoComplete="new-password"
                        maxLength={64}
                        placeholder={
                          hasPasswordActive
                            ? 'Nova senha (mín. 6 caracteres)'
                            : 'Criar senha individual (mín. 6 caracteres)'
                        }
                        className="w-full min-h-[40px] pr-9 bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 placeholder:font-normal"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordInput((prev) => !prev)}
                        aria-label={showPasswordInput ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-0 min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                      >
                        {showPasswordInput ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={passwordBusy || newPasswordInput.trim().length < 6}
                      onClick={() => void handleSavePasswordClick()}
                      className="min-h-[44px] px-3 rounded bg-[#3E482A] hover:bg-[#465032] disabled:opacity-45 text-[#FAF6EA] text-[11px] font-bold shrink-0 transition-colors"
                    >
                      {passwordBusy ? '...' : hasPasswordActive ? 'Trocar' : 'Definir'}
                    </button>
                  </div>

                  {hasPasswordActive && onRemoveIndividualPassword && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={passwordBusy}
                        onClick={() => void handleRemovePasswordClick()}
                        className="min-h-[36px] text-[10.5px] font-semibold text-red-700 hover:text-red-900"
                      >
                        Remover senha individual
                      </button>
                    </div>
                  )}

                  {passwordFeedback && (
                    <p
                      role="status"
                      className={`text-[10.5px] font-semibold ${
                        passwordFeedback.ok ? 'text-[#3E482A]' : 'text-red-700'
                      }`}
                    >
                      {passwordFeedback.text}
                    </p>
                  )}
                </div>
              )}

              {staffPerms && onChangeStaffPerms && (
                <>
                  <label className="flex flex-col text-left pt-1 border-t border-[#2D1C15]/10">
                    <span className={DISCREET_LABEL_CLS}>Acesso</span>
                    <select
                      value={staffPerms.role}
                      onChange={(e) =>
                        onChangeStaffPerms({
                          ...staffPerms,
                          role: e.target.value as StaffRole,
                        })
                      }
                      aria-label="Perfil de acesso"
                      disabled={staffPerms.disableRoleSelect}
                      className={`${VALUE_INPUT_CLS} disabled:opacity-60`}
                    >
                      <option value="funcionario">Funcionário</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </label>

                  {staffPerms.role === 'funcionario' && (
                    <div className="pt-1 flex flex-wrap gap-3 text-xs text-[#55643A] font-medium">
                      {(
                        [
                          ['canOrders', 'Pedidos'],
                          ['canKitchen', 'Cozinha'],
                          ['canDelivery', 'Entregas'],
                          ['canFinance', 'Financeiro'],
                          ['active', 'Ativo'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <label
                          key={k}
                          className="flex items-center gap-1.5 cursor-pointer min-h-[36px]"
                        >
                          <input
                            type="checkbox"
                            checked={staffPerms[k]}
                            onChange={(e) =>
                              onChangeStaffPerms({
                                ...staffPerms,
                                [k]: e.target.checked,
                              })
                            }
                            className="accent-[#3E482A] w-4 h-4"
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* 3b. Credencial Digital (Biometria) do Colaborador — seção dedicada no perfil */}
        {onRegisterBiometric && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => toggleSection('digital')}
              aria-expanded={openSection === 'digital'}
              className="w-full min-h-[48px] py-1 flex items-center justify-between gap-2 text-left hover:bg-[#F8F2EA]/60 transition-colors rounded"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-[#6B4D3E] leading-[1.2] truncate flex items-center gap-1.5">
                  {resolvedDigitalStatus === 'ativa' ? (
                    <Fingerprint className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  ) : resolvedDigitalStatus === 'pendente' ? (
                    <Clock className="w-3.5 h-3.5 text-[#9A6E00] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                  )}
                  <span className="truncate">Credencial Digital (Biometria)</span>
                </p>
                <p
                  className={`text-[10.5px] font-semibold leading-[1.25] truncate mt-0.5 ${digitalStatusMeta.toneClass}`}
                >
                  {digitalStatusMeta.summary}
                </p>
              </div>
              {openSection === 'digital' ? (
                <ChevronDown className="w-4 h-4 text-[#3E482A] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#6B4D3E]/60 shrink-0" />
              )}
            </button>

            {openSection === 'digital' && (
              <div className="pb-2 pl-3 space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] border-b border-[#2D1C15]/10 pb-1.5">
                  <span className="font-semibold text-[#6B4D3E]">Situação:</span>
                  <span className={`font-bold ${digitalStatusMeta.toneClass}`}>
                    {digitalStatusMeta.label}
                  </span>
                  <span className="text-[#6B4D3E]">
                    · {biometricPasskeys.length} aparelho{biometricPasskeys.length === 1 ? '' : 's'}
                  </span>
                  {hasPasswordActive && (
                    <span className="text-[#3E482A] font-medium">· Senha ativa</span>
                  )}
                </div>

                <p className="text-[11px] text-[#4F362B] leading-relaxed">
                  {digitalStatusMeta.detail}
                </p>

                {(!biometricSupported || runningInIframe || biometricNeedsTab) ? (
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/12 p-3 space-y-2 text-[11px] text-[#4F362B]">
                    <p className="leading-relaxed">
                      {runningInIframe || biometricNeedsTab
                        ? 'Na janela de prévia o navegador bloqueia o leitor de digital. Abra o portal em aba direta no Chrome/Safari e volte nesta tela do colaborador para gravar a digital.'
                        : 'Este navegador não liberou biometria nesta janela. Abra o portal no Chrome ou Safari com HTTPS.'}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-1.5">
                      <a
                        href={standalonePortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[40px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                        <span>Abrir em Aba Direta</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopyStandaloneBiometricLink()}
                        className="flex-1 min-h-[40px] px-3 rounded-[3px] bg-[#FAF6EA] hover:bg-[#F3ECDC] border border-[#2D1C15]/15 text-[#2D1C15] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {biometricLinkCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                            <span>Link Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                            <span>Copiar Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="flex flex-col text-left">
                      <span className={DISCREET_LABEL_CLS}>
                        Identificação do aparelho (opcional)
                      </span>
                      <input
                        type="text"
                        value={biometricDeviceLabel}
                        onChange={(e) => setBiometricDeviceLabel(e.target.value)}
                        maxLength={60}
                        placeholder={`Ex: Celular de ${firstWorkerName}`}
                        className="w-full min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 placeholder:font-normal"
                      />
                    </label>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        disabled={biometricBusy}
                        onClick={() => void handleRegisterBiometricClick(false)}
                        className="flex-1 min-h-[42px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#4B5734] disabled:opacity-55 text-[#FAF6EA] text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Fingerprint className="w-4 h-4 text-[#F0B41E] shrink-0" />
                        <span>
                          {biometricBusy
                            ? 'Aguardando biometria...'
                            : `Cadastrar Digital de ${firstWorkerName}`}
                        </span>
                      </button>

                      {(biometricAlreadyRegistered || biometricPasskeys.length > 0) && (
                        <button
                          type="button"
                          disabled={biometricBusy}
                          onClick={() => void handleRegisterBiometricClick(true)}
                          className="min-h-[42px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F3ECDC] border border-[#2D1C15]/18 text-[#2D1C15] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-55 transition-colors shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                          <span>Recadastrar</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {biometricFeedback && (
                  <p
                    role="status"
                    className={`text-[11px] font-semibold ${
                      biometricFeedback.ok ? 'text-[#3E482A]' : 'text-red-700'
                    }`}
                  >
                    {biometricFeedback.text}
                  </p>
                )}

                {biometricPasskeys.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-[#2D1C15]/10">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Aparelhos com digital ativa ({biometricPasskeys.length})
                    </span>
                    <div className="space-y-1">
                      {biometricPasskeys.map((cred) => (
                        <div
                          key={cred.credentialId}
                          className="flex items-center justify-between gap-2 bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-md px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#2D1C15] truncate">
                              {cred.deviceLabel}
                            </p>
                            <p className="text-[10px] text-[#6B4D3E]">
                              Cadastrada em{' '}
                              {new Date(cred.createdAtMs).toLocaleDateString('pt-BR')}
                              {cred.lastUsedAtMs
                                ? ` · Último uso: ${new Date(
                                    cred.lastUsedAtMs
                                  ).toLocaleDateString('pt-BR')}`
                                : ''}
                            </p>
                          </div>
                          {onRemoveBiometric && (
                            <button
                              type="button"
                              disabled={biometricBusy}
                              onClick={() => void handleRemoveBiometricClick(cred.credentialId)}
                              aria-label={`Remover digital ${cred.deviceLabel}`}
                              title="Remover digital deste aparelho"
                              className="min-h-[36px] min-w-[36px] rounded text-[#6B4D3E] hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4, 5, 6. Documentos: RG → CPF → CNH */}
        {orderedDocKinds.map((docKind) => {
          const isPrimary = effectivePrimaryDoc === docKind;
          if (docKind === 'rg') {
            return (
              <label key="doc-rg" className="flex flex-col text-left">
                <span className={DISCREET_LABEL_CLS}>
                  RG{isPrimary ? ' · Principal' : ''}
                </span>
                <input
                  type="text"
                  value={draft.rg}
                  onChange={(e) => onChange({ ...draft, rg: e.target.value })}
                  maxLength={30}
                  placeholder="00.000.000-0"
                  aria-label="RG do colaborador"
                  className={`${VALUE_INPUT_CLS} font-mono`}
                />
              </label>
            );
          }
          if (docKind === 'cpf') {
            return (
              <label key="doc-cpf" className="flex flex-col text-left">
                <span className={DISCREET_LABEL_CLS}>
                  CPF{isPrimary ? ' · Principal' : ''}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={draft.cpf}
                  onChange={(e) =>
                    onChange({ ...draft, cpf: formatCpfInput(e.target.value) })
                  }
                  maxLength={14}
                  placeholder="000.000.000-00"
                  aria-label="CPF do colaborador"
                  className={`${VALUE_INPUT_CLS} font-mono`}
                />
              </label>
            );
          }
          return (
            <label key="doc-cnh" className="flex flex-col text-left">
              <span className={DISCREET_LABEL_CLS}>
                CNH{isPrimary ? ' · Principal' : ''}
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={draft.cnh}
                onChange={(e) => onChange({ ...draft, cnh: e.target.value })}
                maxLength={30}
                placeholder="Nº da CNH"
                aria-label="CNH do colaborador"
                className={`${VALUE_INPUT_CLS} font-mono`}
              />
            </label>
          );
        })}

        {/* Documento Principal Selector */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className={DISCREET_LABEL_CLS}>Documento principal</span>
          <div
            role="radiogroup"
            aria-label="Escolher documento principal"
            className="inline-flex items-center gap-2.5 text-[11px] shrink-0"
          >
            {docOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={effectivePrimaryDoc === opt.id}
                onClick={() => setPrimaryDocKind(opt.id)}
                className={`min-h-[44px] px-1.5 transition-colors ${
                  effectivePrimaryDoc === opt.id
                    ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                    : 'font-normal text-[#6B4D3E]/60 hover:text-[#2D1C15]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Possui CNH? Toggle */}
        <div className="flex items-center justify-between gap-2">
          <span className={DISCREET_LABEL_CLS}>Possui CNH?</span>
          <div
            role="radiogroup"
            aria-label="Possui CNH"
            className="inline-flex items-center gap-3 shrink-0"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!draft.hasCnh}
              onClick={() => handleSetHasCnh(false)}
              className={`min-h-[44px] px-1.5 text-xs transition-colors ${
                !draft.hasCnh
                  ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                  : 'font-normal text-[#6B4D3E]/60 hover:text-[#2D1C15]'
              }`}
            >
              Não
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={draft.hasCnh}
              onClick={() => handleSetHasCnh(true)}
              className={`min-h-[44px] px-1.5 text-xs transition-colors ${
                draft.hasCnh
                  ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                  : 'font-normal text-[#6B4D3E]/60 hover:text-[#2D1C15]'
              }`}
            >
              Sim
            </button>
          </div>
        </div>
      </div>

      {/* SECONDARY ACCORDIONS (CNH e veículo + Assinatura) */}
      <div className="pt-1 space-y-0.5">
        {draft.hasCnh && (
          <div>
            <button
              type="button"
              onClick={() => toggleSection('cnh')}
              aria-expanded={openSection === 'cnh'}
              className="w-full min-h-[48px] py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#F8F2EA]/60 transition-colors rounded"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-[#6B4D3E] leading-[1.2] truncate flex items-center gap-1.5">
                  <span className="truncate">CNH e veículo</span>
                  {cnhEval &&
                    (cnhEval.status === 'expired' ||
                      cnhEval.status === 'expiring_soon') && (
                      <AlertTriangle
                        className={`w-3.5 h-3.5 shrink-0 ${
                          cnhEval.status === 'expired'
                            ? 'text-red-700'
                            : 'text-[#9A6E00]'
                        }`}
                      />
                    )}
                </p>
                <p
                  className={`text-[10.5px] leading-[1.25] truncate mt-0.5 ${
                    cnhEval?.status === 'expired'
                      ? 'text-red-700 font-semibold'
                      : cnhEval?.status === 'expiring_soon'
                        ? 'text-[#9A6E00] font-semibold'
                        : 'text-[#55643A] font-medium'
                  }`}
                >
                  {cnhSummary}
                </p>
              </div>
              {openSection === 'cnh' ? (
                <ChevronDown className="w-4 h-4 text-[#3E482A] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#6B4D3E]/60 shrink-0" />
              )}
            </button>

            {openSection === 'cnh' && (
              <div className="pb-2 pl-3 space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col text-left">
                    <span className={DISCREET_LABEL_CLS}>Placa</span>
                    <input
                      type="text"
                      value={draft.plate}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          plate: formatBrazilPlateInput(e.target.value),
                        })
                      }
                      maxLength={8}
                      placeholder="ABC1D23"
                      className={`${VALUE_INPUT_CLS} uppercase font-mono`}
                    />
                  </label>

                  <label className="flex flex-col text-left">
                    <span className={DISCREET_LABEL_CLS}>Categoria</span>
                    <input
                      type="text"
                      value={draft.cnhCategory}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          cnhCategory: e.target.value.toUpperCase(),
                        })
                      }
                      maxLength={10}
                      placeholder="AB"
                      className={`${VALUE_INPUT_CLS} font-mono uppercase`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col text-left">
                    <span className={DISCREET_LABEL_CLS}>Validade</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draft.cnhValidity}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          cnhValidity: formatBrDateInput(e.target.value),
                        })
                      }
                      maxLength={10}
                      placeholder="DD/MM/AAAA"
                      aria-invalid={cnhValidityInvalid}
                      className={`${VALUE_INPUT_CLS} font-mono`}
                    />
                    {cnhValidityInvalid && (
                      <span className="text-[10px] font-medium text-red-700 mt-0.5">
                        DD/MM/AAAA
                      </span>
                    )}
                  </label>

                  <label className="flex flex-col text-left">
                    <span className={DISCREET_LABEL_CLS}>1ª Habilitação</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draft.cnhFirstLicense}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          cnhFirstLicense: formatBrDateInput(e.target.value),
                        })
                      }
                      maxLength={10}
                      placeholder="DD/MM/AAAA"
                      aria-invalid={cnhFirstLicenseInvalid}
                      className={`${VALUE_INPUT_CLS} font-mono`}
                    />
                    {cnhFirstLicenseInvalid && (
                      <span className="text-[10px] font-medium text-red-700 mt-0.5">
                        DD/MM/AAAA
                      </span>
                    )}
                  </label>
                </div>

                <label className="flex flex-col text-left">
                  <span className={DISCREET_LABEL_CLS}>Observações</span>
                  <input
                    type="text"
                    value={draft.cnhObservations}
                    onChange={(e) =>
                      onChange({ ...draft, cnhObservations: e.target.value })
                    }
                    maxLength={180}
                    placeholder="EAR / observações"
                    className={VALUE_INPUT_CLS}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Assinatura e Status */}
        <div>
          <button
            type="button"
            onClick={() => toggleSection('assinatura')}
            aria-expanded={openSection === 'assinatura'}
            className="w-full min-h-[48px] py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#F8F2EA]/60 transition-colors rounded"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-[#6B4D3E] leading-[1.2] truncate">
                Assinatura
              </p>
              <p
                className={`text-[10.5px] leading-[1.25] truncate mt-0.5 ${
                  draft.credentialRevoked
                    ? 'text-red-700 font-semibold'
                    : 'text-[#55643A] font-medium'
                }`}
              >
                {assinaturaSummary}
              </p>
            </div>
            {openSection === 'assinatura' ? (
              <ChevronDown className="w-4 h-4 text-[#3E482A] shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#6B4D3E]/60 shrink-0" />
            )}
          </button>

          {openSection === 'assinatura' && (
            <div className="pb-2 pl-3 space-y-2.5 pt-1">
              <label className="flex flex-col text-left">
                <span className={DISCREET_LABEL_CLS}>Diretor</span>
                <input
                  type="text"
                  value={draft.signatureName}
                  onChange={(e) =>
                    onChange({ ...draft, signatureName: e.target.value })
                  }
                  maxLength={100}
                  placeholder={defaultResponsiblePlaceholder}
                  className="w-full min-h-[36px] bg-transparent border-0 border-b border-transparent hover:border-[#2D1C15]/12 focus:border-[#55643A]/60 focus:outline-none px-0 py-0.5 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/35 rounded-none transition-colors"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={DISCREET_LABEL_CLS}>Modo</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...draft,
                        holderSignatureMode: 'caneta_impressa',
                      })
                    }
                    className={`min-h-[44px] inline-flex items-center gap-1 text-xs transition-colors ${
                      signatureMode === 'caneta_impressa'
                        ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                        : 'font-normal text-[#6B4D3E]/65 hover:text-[#2D1C15]'
                    }`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Caneta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...draft, holderSignatureMode: 'desenhada' })
                    }
                    className={`min-h-[44px] inline-flex items-center gap-1 text-xs transition-colors ${
                      signatureMode === 'desenhada'
                        ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                        : 'font-normal text-[#6B4D3E]/65 hover:text-[#2D1C15]'
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Desenhar</span>
                  </button>
                </div>
              </div>

              {signatureMode === 'desenhada' && (
                <CanvasAssinatura
                  initialDataUrl={draft.holderSignatureDataUrl || undefined}
                  holderName={draft.name}
                  onSaveSignature={(dataUrl) =>
                    onChange({
                      ...draft,
                      holderSignatureMode: 'desenhada',
                      holderSignatureDataUrl: dataUrl,
                    })
                  }
                  onClearSignature={() =>
                    onChange({
                      ...draft,
                      holderSignatureDataUrl: '',
                    })
                  }
                />
              )}

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4D3E]">
                {draft.credentialRevoked ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Revogada{draft.credentialRevokedAt ? ` (${draft.credentialRevokedAt})` : ''}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-[#55643A]">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Ativa
                      {draft.credentialIssuedAt ? ` · ${draft.credentialIssuedAt}` : ''}
                    </span>
                  </span>
                )}

                <div className="flex items-center gap-2">
                  {confirmRevokeStep && !draft.credentialRevoked && (
                    <button
                      type="button"
                      onClick={() => setConfirmRevokeStep(false)}
                      className="min-h-[44px] px-1.5 text-xs font-medium text-[#6B4D3E] hover:text-[#2D1C15]"
                    >
                      Voltar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleRevoke}
                    className={`min-h-[44px] px-1.5 text-xs font-bold transition-colors ${
                      draft.credentialRevoked
                        ? 'text-[#3E482A] hover:text-[#2D1C15]'
                        : 'text-red-700 hover:text-red-900'
                    }`}
                  >
                    {draft.credentialRevoked
                      ? 'Reativar'
                      : confirmRevokeStep
                        ? 'Confirmar'
                        : 'Revogar'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {hasValidationError && (
        <p role="alert" className="text-[11px] font-medium text-red-700">
          Corrija e-mail ou data (DD/MM/AAAA) antes de salvar.
        </p>
      )}

      {/* Minimal Bottom Actions */}
      <div className="flex items-center justify-end gap-4 pt-1">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Fechar editor"
          title="Fechar"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={saving || !draft.name.trim() || hasValidationError}
          onClick={onSave}
          className="min-h-[44px] px-4 rounded-md bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold disabled:opacity-45 transition-colors"
        >
          {saving ? 'Salvando...' : saveLabel}
        </button>
      </div>
    </div>
  );
};

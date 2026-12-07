import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Camera,
  Check,
  Crop,
  Download,
  Image as ImageIcon,
  PenLine,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { HolderSignatureMode, StoreSettings } from '../../types/order';
import { CanvasAssinatura } from './CanvasAssinatura';
import {
  CredentialOrientation,
  OfficialCredentialCard,
  renderOfficialCredentialToCanvasDataUrl,
} from './OfficialCredentialCard';
import { StaffFunctionsField } from './StaffFunctionsField';
import {
  normalizeJobTitleList,
  resolveCanonicalHolderName,
  resolveDirectorFullName,
  resolveHydratedCnhFields,
  resolveOfficialRegistryCode,
  resolveOrderedJobTitlesForHolder,
} from '../../utils/credentialCnhDefaults';
import {
  normalizeEmailList,
  normalizePhoneList,
} from '../../utils/staffDirectoryMatch';
import {
  buildPublicCredentialVerifyUrl,
  evaluateCnhValidity,
} from '../../utils/credentialAlertsAndVerify';
import {
  compressCredentialDataUrlIfNeeded,
  prepareSafeCredentialPhotoFromFile,
} from '../../utils/credentialPhotoSafe';
import { CredentialCameraModal } from './CredentialCameraModal';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

const MobileImageCropperModal = lazy(() => import('./MobileImageCropperModal'));

export type WorkerCredentialTier =
  | 'entregador'
  | 'funcionario'
  | 'admin'
  | 'desenvolvedor';

export interface WorkerCredentialData {
  id: string;
  name: string;
  email?: string;
  additionalEmails?: string[];
  jobTitle: string;
  additionalJobTitles?: string[];
  isCourier: boolean;
  credentialTier?: WorkerCredentialTier;
  photoUrl?: string;
  rg?: string;
  cpf?: string;
  hasCnh?: boolean;
  cnh?: string;
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
  plate?: string;
  phone?: string;
  additionalPhones?: string[];
  signatureName?: string;
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialLastPrintedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
  active: boolean;
}

export interface WorkerCredentialSiblingOption {
  key: string;
  label: string;
  active: boolean;
}

interface WorkerCredentialModalProps {
  isOpen: boolean;
  worker: WorkerCredentialData | null;
  storeSettings: StoreSettings;
  siblingCredentials?: WorkerCredentialSiblingOption[];
  onSwitchSibling?: (key: string) => void;
  onSaveCredential?: (updated: WorkerCredentialData) => Promise<void> | void;
  onClose: () => void;
}

export const WorkerCredentialModal: React.FC<WorkerCredentialModalProps> = ({
  isOpen,
  worker,
  storeSettings,
  siblingCredentials,
  onSwitchSibling,
  onSaveCredential,
  onClose,
}) => {
  const [draft, setDraft] = useState<WorkerCredentialData | null>(worker);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [verifyQrDataUrl, setVerifyQrDataUrl] = useState<string>('');
  const [showQrOnCard, setShowQrOnCard] = useState<boolean>(false);
  const [orientation, setOrientation] = useState<CredentialOrientation>('horizontal');
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [newExtraJobTitle, setNewExtraJobTitle] = useState('');
  const [newExtraEmail, setNewExtraEmail] = useState('');
  const [newExtraPhone, setNewExtraPhone] = useState('');
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const initializedKeyRef = useRef<string | null>(null);

  const hydrateWorkerDraft = (source: WorkerCredentialData): WorkerCredentialData => {
    const hydratedCnh = resolveHydratedCnhFields(source);
    const tier =
      source.credentialTier || (source.isCourier ? 'entregador' : 'funcionario');
    const canonicalName = resolveCanonicalHolderName({
      name: source.name,
      email: source.email,
      tier,
    });
    const orderedTitles = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      email: source.email,
      jobTitle: source.jobTitle,
      additionalJobTitles: source.additionalJobTitles,
      tier,
    });
    const primaryEmail = (source.email || '').trim().toLowerCase();
    const extraEmails = normalizeEmailList(undefined, source.additionalEmails).filter(
      (e) => e !== primaryEmail
    );
    const primaryPhone = (source.phone || '').trim();
    const primaryDigits = primaryPhone.replace(/\D/g, '');
    const extraPhones = normalizePhoneList(undefined, source.additionalPhones).filter(
      (p) => p.replace(/\D/g, '') !== primaryDigits
    );

    return {
      ...source,
      ...hydratedCnh,
      name: canonicalName || source.name,
      jobTitle: orderedTitles.primaryTitle,
      additionalJobTitles: orderedTitles.secondaryTitles,
      additionalEmails: extraEmails,
      additionalPhones: extraPhones,
      holderSignatureMode:
        source.holderSignatureMode === 'desenhada' && source.holderSignatureDataUrl
          ? 'desenhada'
          : source.holderSignatureMode || 'caneta_impressa',
      hasCnh:
        source.hasCnh !== undefined
          ? source.hasCnh
          : Boolean(
              source.isCourier ||
                hydratedCnh.cnh.trim() ||
                source.plate?.trim()
            ),
    };
  };

  const workerIdentityKey = worker
    ? `${worker.id}::${worker.credentialTier || (worker.isCourier ? 'entregador' : 'funcionario')}`
    : null;

  useEffect(() => {
    if (!isOpen || !worker || !workerIdentityKey) {
      initializedKeyRef.current = null;
      return;
    }
    if (initializedKeyRef.current === workerIdentityKey) {
      return;
    }
    initializedKeyRef.current = workerIdentityKey;
    setDraft(hydrateWorkerDraft(worker));
    setIsEditing(false);
    setConfirmRevoke(false);
    setStatusMessage(null);
    setCropSourceUrl(null);
    setNewExtraJobTitle('');
    setNewExtraEmail('');
    setNewExtraPhone('');
  }, [isOpen, workerIdentityKey, worker]);

  const effectiveWorker = useMemo(() => {
    const base = draft || worker;
    if (!base) return null;
    if (draft) return draft;
    return hydrateWorkerDraft(base);
  }, [draft, worker]);
  const resolvedTier: WorkerCredentialTier =
    effectiveWorker?.credentialTier ||
    (effectiveWorker?.isCourier ? 'entregador' : 'funcionario');

  const registryCode = useMemo(() => {
    if (!effectiveWorker) return 'FS00.2627-001';
    return resolveOfficialRegistryCode({
      id: effectiveWorker.id,
      name: effectiveWorker.name,
      email: effectiveWorker.email,
      jobTitle: effectiveWorker.jobTitle,
      tier: resolvedTier,
      isCourier: effectiveWorker.isCourier,
    });
  }, [effectiveWorker, resolvedTier]);

  const verifyPublicUrl = useMemo(() => {
    if (!effectiveWorker) return '';
    return buildPublicCredentialVerifyUrl({
      name: effectiveWorker.name,
      jobTitle: effectiveWorker.jobTitle,
      plate: effectiveWorker.hasCnh === false ? undefined : effectiveWorker.plate,
      issuedAt: effectiveWorker.credentialIssuedAt,
      active: effectiveWorker.active !== false && !effectiveWorker.credentialRevoked,
      revoked: Boolean(effectiveWorker.credentialRevoked),
      revokedAt: effectiveWorker.credentialRevokedAt,
      tier: resolvedTier,
      storeName: storeSettings.storeName,
    });
  }, [effectiveWorker, resolvedTier, storeSettings.storeName]);

  useEffect(() => {
    if (!isOpen || !verifyPublicUrl) {
      setVerifyQrDataUrl('');
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(verifyPublicUrl, {
      width: 280,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#2D1C15',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setVerifyQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setVerifyQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, verifyPublicUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !cropSourceUrl) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, cropSourceUrl]);

  if (!isOpen || !effectiveWorker || typeof document === 'undefined') return null;

  const issuedDate =
    effectiveWorker.credentialIssuedAt?.trim() ||
    new Date().toLocaleDateString('pt-BR');
  const signatureMode: HolderSignatureMode =
    effectiveWorker.holderSignatureMode || 'caneta_impressa';

  const handlePhotoFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setPreparingPhoto(true);
    setStatusMessage(null);
    try {
      const safeDataUrl = await prepareSafeCredentialPhotoFromFile(file);
      setCropSourceUrl(safeDataUrl);
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível abrir a foto. Tente usar o botão Câmera Leve.',
      });
    } finally {
      setPreparingPhoto(false);
    }
  };

  const handleSaveDirectEdits = async () => {
    if (!draft) return;
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      setStatusMessage({
        type: 'err',
        text: 'Informe o nome completo antes de salvar a credencial.',
      });
      return;
    }
    const primaryTitle = draft.jobTitle.trim() || 'Colaborador';
    const extraTitles = normalizeJobTitleList(undefined, draft.additionalJobTitles)
      .filter((t) => t.toLowerCase() !== primaryTitle.toLowerCase())
      .slice(0, 6);
    const primaryEmail = (draft.email || '').trim().toLowerCase();
    const extraEmails = normalizeEmailList(undefined, draft.additionalEmails)
      .filter((e) => e !== primaryEmail)
      .slice(0, 6);
    const primaryPhone = (draft.phone || '').trim();
    const primaryPhoneDigits = primaryPhone.replace(/\D/g, '');
    const extraPhones = normalizePhoneList(undefined, draft.additionalPhones)
      .filter((p) => p.replace(/\D/g, '') !== primaryPhoneDigits)
      .slice(0, 6);

    const normalized: WorkerCredentialData = {
      ...draft,
      name: trimmedName,
      jobTitle: primaryTitle,
      additionalJobTitles: extraTitles,
      email: primaryEmail || undefined,
      additionalEmails: extraEmails,
      phone: primaryPhone || undefined,
      additionalPhones: extraPhones,
      plate: draft.plate ? draft.plate.trim().toUpperCase().slice(0, 20) : '',
      rg: draft.rg ? draft.rg.trim().slice(0, 30) : '',
      cpf: draft.cpf ? draft.cpf.trim().slice(0, 20) : '',
      cnh: draft.cnh ? draft.cnh.trim().slice(0, 30) : '',
      cnhCategory: draft.cnhCategory
        ? draft.cnhCategory.trim().toUpperCase().slice(0, 10)
        : '',
      cnhValidity: draft.cnhValidity ? draft.cnhValidity.trim().slice(0, 20) : '',
      cnhFirstLicense: draft.cnhFirstLicense
        ? draft.cnhFirstLicense.trim().slice(0, 20)
        : '',
      cnhObservations: draft.cnhObservations
        ? draft.cnhObservations.trim().slice(0, 180)
        : '',
      signatureName: draft.signatureName ? draft.signatureName.trim().slice(0, 100) : '',
      holderSignatureMode:
        draft.holderSignatureMode === 'desenhada' && draft.holderSignatureDataUrl
          ? 'desenhada'
          : 'caneta_impressa',
      holderSignatureDataUrl:
        draft.holderSignatureMode === 'desenhada'
          ? draft.holderSignatureDataUrl
          : undefined,
      hasCnh: draft.hasCnh,
      credentialIssuedAt: draft.credentialIssuedAt?.trim() || issuedDate,
      credentialLastPrintedAt: draft.credentialLastPrintedAt,
      credentialRevoked: Boolean(draft.credentialRevoked),
      credentialRevokedAt: draft.credentialRevoked
        ? draft.credentialRevokedAt || new Date().toLocaleDateString('pt-BR')
        : '',
    };

    if (!onSaveCredential) {
      setDraft(normalized);
      setIsEditing(false);
      setStatusMessage({
        type: 'ok',
        text: 'Credencial atualizada na prévia pronta para baixar ou imprimir!',
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      await onSaveCredential(normalized);
      setDraft(normalized);
      setIsEditing(false);
      setStatusMessage({
        type: 'ok',
        text: 'Dados e assinatura salvos permanentemente na credencial!',
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível salvar as alterações da credencial.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    setStatusMessage(null);
    try {
      const dataUrl = await renderOfficialCredentialToCanvasDataUrl({
        worker: effectiveWorker,
        storeSettings,
        verifyQrDataUrl,
        showQrOnCard,
        orientation,
      });
      const slug = effectiveWorker.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `credencial-farofa-${slug || 'colaborador'}-${orientation === 'vertical' ? '54x85' : '85x54'}.png`;
      a.click();
      setStatusMessage({
        type: 'ok',
        text: `Credencial ISO/IEC 7810 ID-1 (${orientation === 'vertical' ? '54:85 Vertical' : '85:54 Horizontal'}) em alta resolução baixada com sucesso!`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível gerar o PNG da credencial.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintNow = () => {
    const stamp = new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    if (onSaveCredential && effectiveWorker) {
      const updated = {
        ...effectiveWorker,
        credentialLastPrintedAt: stamp,
      };
      setDraft(updated);
      void Promise.resolve(onSaveCredential(updated)).catch(() => null);
    }
    window.print();
  };

  const handleAddDraftExtraTitle = () => {
    if (!draft) return;
    const cleaned = newExtraJobTitle.trim().slice(0, 80);
    if (!cleaned) return;
    if (cleaned.toLowerCase() === draft.jobTitle.trim().toLowerCase()) {
      setNewExtraJobTitle('');
      return;
    }
    const existing = draft.additionalJobTitles || [];
    if (existing.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setNewExtraJobTitle('');
      return;
    }
    setDraft({
      ...draft,
      additionalJobTitles: [...existing, cleaned].slice(0, 6),
    });
    setNewExtraJobTitle('');
  };

  const handlePromoteDraftTitle = (index: number) => {
    if (!draft) return;
    const list = draft.additionalJobTitles || [];
    const target = list[index];
    if (!target) return;
    const prevPrimary = draft.jobTitle.trim();
    const rest = list.filter((_, i) => i !== index);
    if (prevPrimary && !rest.some((t) => t.toLowerCase() === prevPrimary.toLowerCase())) {
      rest.unshift(prevPrimary);
    }
    setDraft({
      ...draft,
      jobTitle: target,
      additionalJobTitles: rest.slice(0, 6),
    });
  };

  const handleAddDraftExtraEmail = () => {
    if (!draft) return;
    const cleaned = newExtraEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) return;
    const primary = (draft.email || '').trim().toLowerCase();
    const existing = draft.additionalEmails || [];
    if (cleaned === primary || existing.includes(cleaned)) {
      setNewExtraEmail('');
      return;
    }
    setDraft({
      ...draft,
      additionalEmails: [...existing, cleaned].slice(0, 6),
    });
    setNewExtraEmail('');
  };

  const handleAddDraftExtraPhone = () => {
    if (!draft) return;
    const cleaned = newExtraPhone.trim().slice(0, 40);
    if (!cleaned || cleaned.replace(/\D/g, '').length < 8) return;
    const primaryDigits = (draft.phone || '').replace(/\D/g, '');
    const cleanedDigits = cleaned.replace(/\D/g, '');
    const existing = draft.additionalPhones || [];
    if (
      cleanedDigits === primaryDigits ||
      existing.some((p) => p.replace(/\D/g, '') === cleanedDigits)
    ) {
      setNewExtraPhone('');
      return;
    }
    setDraft({
      ...draft,
      additionalPhones: [...existing, cleaned].slice(0, 6),
    });
    setNewExtraPhone('');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-[#2D1C15]/78 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="worker-credential-modal-title"
      onClick={onClose}
    >
      <span id="worker-credential-modal-title" className="sr-only">
        Credencial de {effectiveWorker.name}
      </span>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full my-auto flex flex-col gap-2.5 ${
          isEditing
            ? 'max-w-[540px]'
            : orientation === 'vertical'
              ? 'max-w-[430px]'
              : 'max-w-[740px]'
        }`}
      >
        {/* Discreet External Controls Bar — OUTSIDE the Credential Card */}
        <div className="gerenciador-credenciais-controles flex items-center justify-between gap-2 px-0.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setIsEditing((prev) => {
                  const next = !prev;
                  if (next && !draft && effectiveWorker) {
                    setDraft(effectiveWorker);
                  }
                  return next;
                });
                setStatusMessage(null);
                bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`min-h-[44px] px-3 rounded-[3px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors border ${
                isEditing
                  ? 'bg-[#F0B41E] border-[#F0B41E] text-[#2D1C15]'
                  : 'bg-[#FAF6EA]/92 hover:bg-[#FFFFFF] border-[#FAF6EA]/40 text-[#2D1C15] shadow-xs'
              }`}
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>{isEditing ? 'Ver Credencial' : 'Editar'}</span>
            </button>

            {!isEditing && (
              <>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownloadPng()}
                  className="min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA]/14 hover:bg-[#FAF6EA]/24 border border-[#FAF6EA]/25 disabled:opacity-60 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                  <span>{downloading ? 'Gerando...' : 'PNG HD'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintNow}
                  className="min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA]/14 hover:bg-[#FAF6EA]/24 border border-[#FAF6EA]/25 text-[#FAF6EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  aria-pressed={showQrOnCard}
                  onClick={() => setShowQrOnCard((prev) => !prev)}
                  className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    showQrOnCard
                      ? 'bg-[#3E482A] border-[#F0B41E]/60 text-[#FAF6EA]'
                      : 'bg-[#FAF6EA]/14 hover:bg-[#FAF6EA]/24 border-[#FAF6EA]/25 text-[#FAF6EA]'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                  <span>{showQrOnCard ? 'QR Ativo' : 'Incluir QR'}</span>
                </button>
                <div
                  role="group"
                  aria-label="Orientação ISO/IEC 7810 ID-1"
                  className="inline-flex items-center border border-[#FAF6EA]/25 rounded-[3px] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-pressed={orientation === 'horizontal'}
                    onClick={() => setOrientation('horizontal')}
                    className={`min-h-[44px] px-2.5 text-[11px] font-bold transition-colors ${
                      orientation === 'horizontal'
                        ? 'bg-[#F0B41E] text-[#2D1C15]'
                        : 'bg-[#FAF6EA]/14 hover:bg-[#FAF6EA]/24 text-[#FAF6EA]'
                    }`}
                  >
                    85:54
                  </button>
                  <button
                    type="button"
                    aria-pressed={orientation === 'vertical'}
                    onClick={() => setOrientation('vertical')}
                    className={`min-h-[44px] px-2.5 text-[11px] font-bold transition-colors ${
                      orientation === 'vertical'
                        ? 'bg-[#F0B41E] text-[#2D1C15]'
                        : 'bg-[#FAF6EA]/14 hover:bg-[#FAF6EA]/24 text-[#FAF6EA]'
                    }`}
                  >
                    54:85
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar credencial"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#FAF6EA]/80 hover:text-[#F0B41E] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Optional Sibling Switcher outside credential card */}
        {siblingCredentials && siblingCredentials.length > 1 && onSwitchSibling && (
          <div className="gerenciador-credenciais-controles flex items-center gap-1.5 overflow-x-auto px-0.5">
            {siblingCredentials.map((sib) => (
              <button
                key={sib.key}
                type="button"
                disabled={sib.active}
                onClick={() => onSwitchSibling(sib.key)}
                className={`min-h-[40px] px-3 rounded-[3px] text-[11px] font-bold transition-colors whitespace-nowrap ${
                  sib.active
                    ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#F0B41E]/55'
                    : 'bg-[#FAF6EA]/90 text-[#2D1C15] hover:bg-[#FFFFFF]'
                }`}
              >
                {sib.label}
              </button>
            ))}
          </div>
        )}

        <div ref={bodyScrollRef} className="max-h-[84dvh] overflow-y-auto space-y-3">
          {/* Edit Screen — ONLY opens when clicking the discreet external "Editar" button */}
          {isEditing && draft ? (
            <div className="gerenciador-credenciais-controles bg-[#FFFFFF] border border-[#2D1C15]/20 rounded-xl p-4 space-y-3.5 shadow-[0_24px_64px_rgba(45,28,21,0.34)]">
              <div className="flex items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                  Editar Dados da Credencial
                </p>
                <span className="text-[10px] font-mono text-[#6B4D3E]">
                  Reg. {registryCode}
                </span>
              </div>

              {/* Photo 3x4 Direct Upload + Crop */}
              <div className="flex flex-wrap items-center gap-2.5 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg p-2.5">
                <div className="w-14 h-[72px] bg-[#FFFFFF] border border-[#2D1C15]/25 overflow-hidden shrink-0 flex items-center justify-center">
                  {draft.photoUrl ? (
                    <img
                      src={draft.photoUrl}
                      alt={draft.name}
                      className="w-full h-full object-cover rounded-none"
                    />
                  ) : (
                    <UserRound className="w-6 h-6 text-[#6B4D3E]/60" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[180px]">
                  <button
                    type="button"
                    onClick={() => setShowCameraModal(true)}
                    className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4 text-[#F0B41E]" />
                    <span>Tirar Foto</span>
                  </button>
                  <label className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>{preparingPhoto ? 'Otimizando...' : 'Galeria'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={preparingPhoto}
                      className="sr-only"
                      onChange={(e) => {
                        void handlePhotoFileSelected(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {draft.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setCropSourceUrl(draft.photoUrl || null)}
                      className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                    >
                      <Crop className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Ajustar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Vertical Minimalist Borderless Fields Stack: Brown Titles + Light Moss Green Values */}
              <div className="flex flex-col divide-y divide-[#2D1C15]/10">
                <label className="flex flex-col py-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Nome Completo *
                  </span>
                  <input
                    type="text"
                    value={draft.name}
                    maxLength={120}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="Nome completo"
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                  />
                </label>

                <div className="py-1.5">
                  <StaffFunctionsField
                    primaryTitle={draft.jobTitle}
                    secondaryTitles={draft.additionalJobTitles || []}
                    primaryPlaceholder="Ex.: Arquiteto de Produtos e Serviços / Diretor"
                    datalistId="worker-cred-secondary-functions"
                    onChangePrimary={(nextPrimary) =>
                      setDraft({
                        ...draft,
                        jobTitle: nextPrimary,
                        additionalJobTitles: (draft.additionalJobTitles || []).filter(
                          (t) => t.trim().toLowerCase() !== nextPrimary.trim().toLowerCase()
                        ),
                      })
                    }
                    onChangeSecondary={(nextSecondary) =>
                      setDraft({
                        ...draft,
                        additionalJobTitles: nextSecondary,
                      })
                    }
                  />
                </div>

                <label className="flex flex-col py-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    E-mail Principal
                  </span>
                  <input
                    type="email"
                    value={draft.email || ''}
                    maxLength={160}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    placeholder="exemplo@gmail.com"
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                  />
                </label>

                <div className="py-2 space-y-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] block">
                    E-mails Adicionais
                  </span>
                  {(draft.additionalEmails || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(draft.additionalEmails || []).map((em, idx) => (
                        <span
                          key={`${em}-${idx}`}
                          className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 bg-[#FAF6EA] border border-[#2D1C15]/14 text-[11px] font-semibold text-[#55643A]"
                        >
                          <span className="break-all">{em}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                additionalEmails: (draft.additionalEmails || []).filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            aria-label={`Remover e-mail ${em}`}
                            className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="email"
                      value={newExtraEmail}
                      maxLength={160}
                      onChange={(e) => setNewExtraEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddDraftExtraEmail();
                        }
                      }}
                      placeholder="outro-email@dominio.com"
                      className="flex-1 min-h-[42px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddDraftExtraEmail}
                      aria-label="Adicionar e-mail"
                      className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#3E482A] inline-flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <label className="flex flex-col py-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Telefone / WhatsApp Principal
                  </span>
                  <input
                    type="text"
                    value={draft.phone || ''}
                    maxLength={40}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    placeholder="(21) 99999-9999"
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-price font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                  />
                </label>

                <div className="py-2 space-y-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] block">
                    Celulares Adicionais
                  </span>
                  {(draft.additionalPhones || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(draft.additionalPhones || []).map((ph, idx) => (
                        <span
                          key={`${ph}-${idx}`}
                          className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 bg-[#FAF6EA] border border-[#2D1C15]/14 text-[11px] font-price font-semibold text-[#55643A]"
                        >
                          <span>{ph}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                additionalPhones: (draft.additionalPhones || []).filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            aria-label={`Remover celular ${ph}`}
                            className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newExtraPhone}
                      maxLength={40}
                      onChange={(e) => setNewExtraPhone(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddDraftExtraPhone();
                        }
                      }}
                      placeholder="(21) 98888-7777"
                      className="flex-1 min-h-[42px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-price font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddDraftExtraPhone}
                      aria-label="Adicionar celular"
                      className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#3E482A] inline-flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                    Possui CNH?
                  </span>
                  <div className="inline-flex border border-[#2D1C15]/18 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, hasCnh: false })}
                      className={`min-h-[40px] px-3 text-[11px] font-bold uppercase ${
                        draft.hasCnh === false
                          ? 'bg-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] text-[#6B4D3E]'
                      }`}
                    >
                      Não
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, hasCnh: true })}
                      className={`min-h-[40px] px-3 text-[11px] font-bold uppercase ${
                        draft.hasCnh !== false
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] text-[#6B4D3E]'
                      }`}
                    >
                      Sim
                    </button>
                  </div>
                </div>

                {draft.hasCnh !== false && (
                  <label className="flex flex-col py-1.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Placa do Veículo
                    </span>
                    <input
                      type="text"
                      value={draft.plate || ''}
                      maxLength={20}
                      onChange={(e) =>
                        setDraft({ ...draft, plate: e.target.value.toUpperCase() })
                      }
                      placeholder="ABC1D23"
                      className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-bold uppercase text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                  </label>
                )}

                <label className="flex flex-col py-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    RG (Identidade)
                  </span>
                  <input
                    type="text"
                    value={draft.rg || ''}
                    maxLength={30}
                    onChange={(e) => setDraft({ ...draft, rg: e.target.value })}
                    placeholder="00.000.000-0"
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                  />
                </label>

                <label className="flex flex-col py-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    CPF
                  </span>
                  <input
                    type="text"
                    value={draft.cpf || ''}
                    maxLength={20}
                    onChange={(e) => setDraft({ ...draft, cpf: e.target.value })}
                    placeholder="000.000.000-00"
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                  />
                </label>

                <label className="flex flex-col py-1.5 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Diretor
                  </span>
                  <input
                    type="text"
                    value={draft.signatureName || ''}
                    maxLength={100}
                    onChange={(e) =>
                      setDraft({ ...draft, signatureName: e.target.value })
                    }
                    placeholder={resolveDirectorFullName(
                      undefined,
                      storeSettings.pixHolder,
                      storeSettings.storeName
                    )}
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A]/60 focus:outline-none px-0 py-1 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                  />
                </label>
              </div>

              {draft.hasCnh !== false && (
              <div className="pt-2 space-y-1.5 border-t border-[#2D1C15]/12">
                {(() => {
                  const cnhEval = evaluateCnhValidity(draft.cnhValidity);
                  return (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                        Dados da CNH
                      </p>
                      {(cnhEval.status === 'expired' ||
                        cnhEval.status === 'expiring_soon') && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase ${
                            cnhEval.status === 'expired'
                              ? 'text-red-700'
                              : 'text-[#9A6E00]'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{cnhEval.label}</span>
                        </span>
                      )}
                    </div>
                  );
                })()}
                <div className="flex flex-col divide-y divide-[#2D1C15]/10 pl-2.5 border-l-2 border-[#3E482A]/25">
                  <label className="flex flex-col py-1.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Nº do Registro
                    </span>
                    <input
                      type="text"
                      value={draft.cnh || ''}
                      maxLength={30}
                      onChange={(e) => setDraft({ ...draft, cnh: e.target.value })}
                      placeholder="Ex.: 9159014220"
                      className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                  </label>

                  <label className="flex flex-col py-1.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Categoria
                    </span>
                    <input
                      type="text"
                      value={draft.cnhCategory || ''}
                      maxLength={10}
                      onChange={(e) =>
                        setDraft({ ...draft, cnhCategory: e.target.value.toUpperCase() })
                      }
                      placeholder="Ex.: AB"
                      className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-bold uppercase text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                  </label>

                  <label className="flex flex-col py-1.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Validade
                    </span>
                    <input
                      type="text"
                      value={draft.cnhValidity || ''}
                      maxLength={20}
                      onChange={(e) =>
                        setDraft({ ...draft, cnhValidity: e.target.value })
                      }
                      placeholder="DD/MM/AAAA"
                      className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                  </label>

                  <label className="flex flex-col py-1.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      1ª Habilitação
                    </span>
                    <input
                      type="text"
                      value={draft.cnhFirstLicense || ''}
                      maxLength={20}
                      onChange={(e) =>
                        setDraft({ ...draft, cnhFirstLicense: e.target.value })
                      }
                      placeholder="DD/MM/AAAA"
                      className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-mono font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                  </label>

                  <label className="flex flex-col py-1.5 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Observações
                    </span>
                    <input
                      type="text"
                      value={draft.cnhObservations || ''}
                      maxLength={180}
                      onChange={(e) =>
                        setDraft({ ...draft, cnhObservations: e.target.value })
                      }
                      placeholder="Ex.: Apto para Transporte Remunerado ao veículo"
                      className="w-full min-h-[42px] bg-transparent border-0 border-b border-transparent focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                    />
                  </label>
                </div>
              </div>
              )}

              {/* Authentic Holder Signature Mode Selector */}
              <div className="space-y-2 pt-1 border-t border-[#2D1C15]/10">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
                  Assinatura do Portador (Feita pelo Próprio Portador)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        holderSignatureMode: 'caneta_impressa',
                      })
                    }
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-[3px] border text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                      signatureMode === 'caneta_impressa'
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA] border-[#2D1C15]/15 text-[#2D1C15]'
                    }`}
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Caneta (Impresso)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        holderSignatureMode: 'desenhada',
                      })
                    }
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-[3px] border text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                      signatureMode === 'desenhada'
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#F8F2EA] border-[#2D1C15]/15 text-[#2D1C15]'
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Desenhar na Tela</span>
                  </button>
                </div>

                {signatureMode === 'caneta_impressa' ? (
                  <p className="text-[11px] text-[#6B4D3E] bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-md px-3 py-2">
                    A linha de assinatura do portador ficará <strong>em branco</strong> no documento para ser assinada à caneta após a impressão.
                  </p>
                ) : (
                  <CanvasAssinatura
                    initialDataUrl={draft.holderSignatureDataUrl}
                    holderName={draft.name}
                    onSaveSignature={(sigUrl) =>
                      setDraft({
                        ...draft,
                        holderSignatureMode: 'desenhada',
                        holderSignatureDataUrl: sigUrl,
                      })
                    }
                    onClearSignature={() =>
                      setDraft({
                        ...draft,
                        holderSignatureDataUrl: undefined,
                      })
                    }
                  />
                )}
              </div>

              {/* History & 2-Step Revocation Control */}
              <div className="pt-2 border-t border-[#2D1C15]/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#6B4D3E]">
                  <span>
                    Emissão:{' '}
                    <strong className="font-mono text-[#2D1C15]">{issuedDate}</strong>
                  </span>
                  <span>
                    Última impressão:{' '}
                    <strong className="font-mono text-[#2D1C15]">
                      {draft.credentialLastPrintedAt || 'Ainda não impressa'}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      draft.credentialRevoked ? 'text-red-700' : 'text-[#3E482A]'
                    }`}
                  >
                    {draft.credentialRevoked ? (
                      <>
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Revogada{draft.credentialRevokedAt ? ` (${draft.credentialRevokedAt})` : ''}
                        </span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>QR Code válido</span>
                      </>
                    )}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {confirmRevoke && !draft.credentialRevoked && (
                      <button
                        type="button"
                        onClick={() => setConfirmRevoke(false)}
                        className="min-h-[40px] px-2 text-[11px] font-semibold text-[#6B4D3E]"
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (draft.credentialRevoked) {
                          setDraft({ ...draft, credentialRevoked: false, credentialRevokedAt: '' });
                          setConfirmRevoke(false);
                        } else if (!confirmRevoke) {
                          setConfirmRevoke(true);
                        } else {
                          setDraft({
                            ...draft,
                            credentialRevoked: true,
                            credentialRevokedAt: new Date().toLocaleDateString('pt-BR'),
                          });
                          setConfirmRevoke(false);
                        }
                      }}
                      className={`min-h-[40px] px-2.5 rounded-[3px] text-[10px] font-extrabold uppercase tracking-wider ${
                        draft.credentialRevoked
                          ? 'bg-[#EEF3EB] text-[#3E482A]'
                          : confirmRevoke
                            ? 'bg-red-700 text-white'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {draft.credentialRevoked
                        ? 'Reativar'
                        : confirmRevoke
                          ? 'Confirmar Revogação'
                          : 'Revogar'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Save / Cancel Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDirectEdits()}
                  className="w-full min-h-[46px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-55 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  <span>{saving ? 'Salvando...' : 'Salvar e Ver Credencial'}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (worker) {
                      setDraft(hydrateWorkerDraft(worker));
                    }
                    setIsEditing(false);
                    bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full min-h-[46px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
          /* Official ISO/IEC 7810 ID-1 Document Preview (Exclusive Print Target) */
          <OfficialCredentialCard
            worker={effectiveWorker}
            storeSettings={storeSettings}
            verifyQrDataUrl={verifyQrDataUrl}
            showQrOnCard={showQrOnCard}
            orientation={orientation}
            className="gerenciador-credenciais-print-target shadow-[0_14px_38px_rgba(45,28,21,0.24)]"
          />
          )}

          {statusMessage && (
            <p
              role="status"
              className={`gerenciador-credenciais-controles text-xs font-semibold rounded-lg px-3 py-2 flex items-center gap-1.5 border ${
                statusMessage.type === 'ok'
                  ? 'text-[#3E482A] bg-[#EEF3EB] border-[#3E482A]/25'
                  : 'text-red-800 bg-red-50 border-red-300'
              }`}
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{statusMessage.text}</span>
            </p>
          )}
        </div>
      </div>

      {cropSourceUrl && (
        <Suspense fallback={null}>
          <MobileImageCropperModal
            isOpen={Boolean(cropSourceUrl)}
            title={`Enquadrar Foto 3×4 · ${effectiveWorker.name}`}
            imageSrc={cropSourceUrl}
            initialAspectRatio="3:4"
            allowedRatios={['3:4', '1:1']}
            captionTitle={effectiveWorker.name}
            captionSubtitle="Foto oficial da Credencial (3×4)"
            confirmLabel="Aplicar Foto na Credencial"
            onConfirm={async (croppedUrl) => {
              const compactUrl = await compressCredentialDataUrlIfNeeded(croppedUrl);
              setDraft((prev) => (prev ? { ...prev, photoUrl: compactUrl } : prev));
            }}
            onClose={() => setCropSourceUrl(null)}
          />
        </Suspense>
      )}

      <CredentialCameraModal
        isOpen={showCameraModal}
        holderName={effectiveWorker.name}
        onCaptured={(capturedUrl) => {
          setDraft((prev) => (prev ? { ...prev, photoUrl: capturedUrl } : prev));
          setStatusMessage({
            type: 'ok',
            text: 'Foto 3×4 capturada em modo leve! Toque em "Salvar Credencial" para gravar.',
          });
        }}
        onClose={() => setShowCameraModal(false)}
      />
    </div>,
    document.body
  );
};

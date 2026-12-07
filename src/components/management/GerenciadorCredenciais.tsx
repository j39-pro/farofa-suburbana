import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Camera,
  Check,
  Crop,
  Image as ImageIcon,
  Maximize2,
  PenLine,
  Pencil,
  Plus,
  Printer,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  Courier,
  HolderSignatureMode,
  OfficialCredentialRecord,
  StaffMember,
  StoreSettings,
} from '../../types/order';
import { OWNER_PRIMARY_EMAIL } from '../../data/catalog';
import {
  deleteOfficialCredential,
  saveCourier,
  saveOfficialCredential,
  subscribeCouriers,
  subscribeOfficialCredentials,
  subscribeStaffMembers,
  updateStaffMember,
} from '../../services/firestoreService';
import {
  JULIO_CANONICAL_TITLES,
  JULIO_OFFICIAL_CNH,
  OFFICIAL_ALAN_NAME,
  OFFICIAL_DIRECTOR_NAME,
  OFFICIAL_JULIO_NAME,
  WALTER_CANONICAL_TITLES,
  isAlanCredentialHolder,
  isJulioCredentialHolder,
  isWalterCredentialHolder,
  normalizeJobTitleList,
  resolveCanonicalHolderName,
  resolveDirectorFullName,
  resolveOfficialRegistryCode,
  resolveOrderedJobTitlesForHolder,
  resolvePersonHierarchyRank,
} from '../../utils/credentialCnhDefaults';
import {
  isSyntheticInternalEmail,
  normalizeEmailList,
  normalizePhoneDigitsKey,
  normalizePhoneList,
  resolveCanonicalPersonKey,
} from '../../utils/staffDirectoryMatch';
import {
  buildPublicCredentialVerifyUrl,
  evaluateCnhValidity,
} from '../../utils/credentialAlertsAndVerify';
import { CanvasAssinatura } from './CanvasAssinatura';
import { StaffFunctionsField } from './StaffFunctionsField';
import {
  WorkerCredentialData,
  WorkerCredentialModal,
} from './WorkerCredentialModal';
import {
  CredentialOrientation,
  OfficialCredentialCard,
} from './OfficialCredentialCard';
import { BatchCredentialPrintModal } from './BatchCredentialPrintModal';
import { CredentialCameraModal } from './CredentialCameraModal';
import {
  compressCredentialDataUrlIfNeeded,
  prepareSafeCredentialPhotoFromFile,
} from '../../utils/credentialPhotoSafe';

const MobileImageCropperModal = lazy(() => import('./MobileImageCropperModal'));

const LOCAL_CACHE_KEY = 'farofa_official_credentials_v1';

interface GerenciadorCredenciaisProps {
  storeSettings: StoreSettings;
  canSyncCloud?: boolean;
  staffMembers?: StaffMember[];
  couriers?: Courier[];
  onCountChange?: (count: number) => void;
}

export const CANONICAL_JULIO_CRED_ID = 'julio-cesar-araujo-miceli';
export const CANONICAL_WALTER_CRED_ID = 'walter-proprietario-adm';
export const CANONICAL_ALAN_CRED_ID = 'allan-entregador';

function buildDefaultCredentials(): OfficialCredentialRecord[] {
  const today = new Date().toLocaleDateString('pt-BR');
  return [
    {
      id: CANONICAL_WALTER_CRED_ID,
      name: OFFICIAL_DIRECTOR_NAME,
      jobTitle: WALTER_CANONICAL_TITLES[0],
      additionalJobTitles: [...WALTER_CANONICAL_TITLES.slice(1)],
      tier: 'admin',
      isCourier: false,
      email: OWNER_PRIMARY_EMAIL,
      additionalEmails: [],
      additionalPhones: [],
      plate: '',
      rg: '',
      cpf: '',
      cnh: '',
      cnhCategory: '',
      cnhValidity: '',
      cnhFirstLicense: '',
      cnhObservations: '',
      holderSignatureMode: 'caneta_impressa',
      credentialIssuedAt: today,
      active: true,
      updatedAtMs: 0,
    },
    {
      id: CANONICAL_JULIO_CRED_ID,
      name: OFFICIAL_JULIO_NAME,
      jobTitle: JULIO_CANONICAL_TITLES[0],
      additionalJobTitles: [...JULIO_CANONICAL_TITLES.slice(1)],
      tier: 'desenvolvedor',
      isCourier: true,
      hasCnh: true,
      email: 'j39.pro@gmail.com',
      additionalEmails: [],
      additionalPhones: [],
      plate: '',
      rg: '',
      cpf: '',
      ...JULIO_OFFICIAL_CNH,
      holderSignatureMode: 'caneta_impressa',
      credentialIssuedAt: today,
      active: true,
      updatedAtMs: 0,
    },
    {
      id: CANONICAL_ALAN_CRED_ID,
      name: OFFICIAL_ALAN_NAME,
      jobTitle: 'Motociclista',
      additionalJobTitles: [],
      tier: 'entregador',
      isCourier: true,
      hasCnh: true,
      additionalEmails: [],
      additionalPhones: [],
      plate: '',
      rg: '',
      cpf: '',
      cnh: '',
      cnhCategory: '',
      cnhValidity: '',
      cnhFirstLicense: '',
      cnhObservations: '',
      holderSignatureMode: 'caneta_impressa',
      credentialIssuedAt: today,
      active: true,
      updatedAtMs: 0,
    },
  ];
}

function mergeTwoOfficialRecords(
  base: OfficialCredentialRecord | undefined,
  rec: OfficialCredentialRecord,
  targetId: string,
  flags: { isJulio: boolean; isWalter: boolean; isAlan: boolean }
): OfficialCredentialRecord {
  const baseTs = base?.updatedAtMs || 0;
  const recTs = rec.updatedAtMs || 0;
  // Rule: "o novo prevalece, pois é o atual que deve permanecer"
  // Real records (recTs > 0) always beat seed defaults (baseTs === 0).
  const recWins = !base || recTs >= baseTs;
  const newer = recWins ? rec : base;
  const older = recWins ? base : rec;

  const combinedEmails = normalizeEmailList(
    newer.email || older?.email,
    [
      newer.email || '',
      ...(newer.additionalEmails || []),
      older?.email || '',
      ...(older?.additionalEmails || []),
    ].filter(Boolean)
  );
  const combinedPhones = normalizePhoneList(
    newer.phone || older?.phone,
    [
      newer.phone || '',
      ...(newer.additionalPhones || []),
      older?.phone || '',
      ...(older?.additionalPhones || []),
    ].filter(Boolean)
  );

  // Preserve the latest user-edited spelling (e.g., "Alan" prevails over legacy "Allan")
  const rawPreferredName = (newer.name || older?.name || '').trim();
  const canonicalName =
    resolveCanonicalHolderName({
      name: rawPreferredName,
      email: combinedEmails[0],
      additionalEmails: combinedEmails.slice(1),
      tier: flags.isJulio ? 'desenvolvedor' : newer.tier || older?.tier,
    }) || rawPreferredName;

  const orderedTitles = resolveOrderedJobTitlesForHolder({
    name: canonicalName,
    email: combinedEmails[0],
    additionalEmails: combinedEmails.slice(1),
    jobTitle: newer.jobTitle || older?.jobTitle,
    additionalJobTitles: [
      ...(newer.additionalJobTitles || []),
      ...(older?.additionalJobTitles || []),
    ],
    tier: flags.isJulio
      ? 'desenvolvedor'
      : flags.isWalter
        ? 'admin'
        : newer.tier || older?.tier,
  });

  const mergedPhoto = newer.photoUrl?.trim() || older?.photoUrl?.trim() || '';
  const mergedSigData =
    newer.holderSignatureDataUrl?.trim() || older?.holderSignatureDataUrl?.trim();
  const mergedSigMode: HolderSignatureMode =
    (newer.holderSignatureMode === 'desenhada' && mergedSigData) ||
    (!newer.holderSignatureMode &&
      older?.holderSignatureMode === 'desenhada' &&
      mergedSigData)
      ? 'desenhada'
      : 'caneta_impressa';

  const resolvedTier = flags.isJulio
    ? 'desenvolvedor'
    : flags.isWalter
      ? 'admin'
      : newer.tier || older?.tier || (flags.isAlan ? 'entregador' : 'funcionario');

  return {
    ...(older || newer),
    ...newer,
    id: targetId,
    name: canonicalName || (flags.isAlan ? OFFICIAL_ALAN_NAME : 'Colaborador'),
    tier: resolvedTier,
    isCourier: flags.isJulio
      ? true
      : flags.isAlan
        ? true
        : Boolean(newer.isCourier || older?.isCourier),
    hasCnh:
      newer.hasCnh !== undefined
        ? newer.hasCnh
        : older?.hasCnh !== undefined
          ? older.hasCnh
          : Boolean(
              flags.isJulio ||
                flags.isAlan ||
                newer.isCourier ||
                newer.cnh?.trim() ||
                older?.cnh?.trim() ||
                newer.plate?.trim() ||
                older?.plate?.trim()
            ),
    jobTitle: orderedTitles.primaryTitle,
    additionalJobTitles: orderedTitles.secondaryTitles,
    email: combinedEmails[0] || undefined,
    additionalEmails: combinedEmails.slice(1, 7),
    phone: combinedPhones[0] || undefined,
    additionalPhones: combinedPhones.slice(1, 7),
    photoUrl: mergedPhoto || undefined,
    rg: newer.rg?.trim() || older?.rg?.trim() || '',
    cpf: newer.cpf?.trim() || older?.cpf?.trim() || '',
    plate: newer.plate?.trim() || older?.plate?.trim() || '',
    signatureName: newer.signatureName?.trim() || older?.signatureName?.trim() || '',
    cnh:
      newer.cnh?.trim() ||
      older?.cnh?.trim() ||
      (flags.isJulio ? JULIO_OFFICIAL_CNH.cnh : ''),
    cnhCategory:
      newer.cnhCategory?.trim() ||
      older?.cnhCategory?.trim() ||
      (flags.isJulio ? JULIO_OFFICIAL_CNH.cnhCategory : ''),
    cnhValidity:
      newer.cnhValidity?.trim() ||
      older?.cnhValidity?.trim() ||
      (flags.isJulio ? JULIO_OFFICIAL_CNH.cnhValidity : ''),
    cnhFirstLicense:
      newer.cnhFirstLicense?.trim() ||
      older?.cnhFirstLicense?.trim() ||
      (flags.isJulio ? JULIO_OFFICIAL_CNH.cnhFirstLicense : ''),
    cnhObservations:
      newer.cnhObservations?.trim() ||
      older?.cnhObservations?.trim() ||
      (flags.isJulio ? JULIO_OFFICIAL_CNH.cnhObservations : ''),
    holderSignatureMode: mergedSigMode,
    holderSignatureDataUrl:
      mergedSigMode === 'desenhada' ? mergedSigData : undefined,
    credentialIssuedAt:
      newer.credentialIssuedAt?.trim() ||
      older?.credentialIssuedAt?.trim() ||
      new Date().toLocaleDateString('pt-BR'),
    credentialLastPrintedAt:
      newer.credentialLastPrintedAt?.trim() ||
      older?.credentialLastPrintedAt?.trim() ||
      undefined,
    credentialRevoked:
      newer.credentialRevoked !== undefined
        ? Boolean(newer.credentialRevoked)
        : Boolean(older?.credentialRevoked),
    credentialRevokedAt:
      newer.credentialRevoked
        ? newer.credentialRevokedAt || older?.credentialRevokedAt
        : undefined,
    active: newer.active !== false,
    updatedAtMs: Math.max(recTs, baseTs),
  };
}

function mergeWithDefaults(
  incoming: OfficialCredentialRecord[]
): OfficialCredentialRecord[] {
  const defaults = buildDefaultCredentials();
  const byId = new Map<string, OfficialCredentialRecord>();
  defaults.forEach((d) => byId.set(d.id, d));

  const findExistingMatchId = (rec: OfficialCredentialRecord): string | null => {
    const recEmails = normalizeEmailList(rec.email, rec.additionalEmails);
    const recPhones = normalizePhoneList(rec.phone, rec.additionalPhones).map((p) =>
      normalizePhoneDigitsKey(p)
    );
    const recCpf = (rec.cpf || '').replace(/\D/g, '');
    const recPersonKey = resolveCanonicalPersonKey({
      name: rec.name,
      email: recEmails[0],
      additionalEmails: recEmails.slice(1),
    });

    for (const [existingId, existing] of byId.entries()) {
      if (existingId === rec.id) return existingId;
      const exEmails = normalizeEmailList(existing.email, existing.additionalEmails);
      const exPhones = normalizePhoneList(existing.phone, existing.additionalPhones).map((p) =>
        normalizePhoneDigitsKey(p)
      );
      const exCpf = (existing.cpf || '').replace(/\D/g, '');
      const exPersonKey = resolveCanonicalPersonKey({
        name: existing.name,
        email: exEmails[0],
        additionalEmails: exEmails.slice(1),
      });

      if (recPersonKey !== 'name::' && recPersonKey === exPersonKey) return existingId;
      if (recEmails.some((e) => exEmails.includes(e))) return existingId;
      if (recPhones.some((d) => d.length >= 8 && exPhones.includes(d))) return existingId;
      if (recCpf.length >= 11 && exCpf === recCpf) return existingId;
    }
    return null;
  };

  incoming.forEach((rawRec) => {
    const rec: OfficialCredentialRecord = {
      ...rawRec,
      // Give real cloud/user records a minimum timestamp of 1 so they always prevail over seed defaults (0)
      updatedAtMs: rawRec.updatedAtMs && rawRec.updatedAtMs > 0 ? rawRec.updatedAtMs : 1,
    };
    const isJulio =
      rec.id === 'julio-entregador' ||
      rec.id === 'julio-dev' ||
      rec.id === CANONICAL_JULIO_CRED_ID ||
      isJulioCredentialHolder({
        name: rec.name,
        email: rec.email,
        additionalEmails: rec.additionalEmails,
        tier: rec.tier,
      });
    const isWalter =
      rec.id === CANONICAL_WALTER_CRED_ID ||
      isWalterCredentialHolder({
        name: rec.name,
        email: rec.email,
        additionalEmails: rec.additionalEmails,
      });
    const isAlan =
      rec.id === CANONICAL_ALAN_CRED_ID ||
      isAlanCredentialHolder({ name: rec.name });

    const targetId = isJulio
      ? CANONICAL_JULIO_CRED_ID
      : isWalter
        ? CANONICAL_WALTER_CRED_ID
        : isAlan
          ? CANONICAL_ALAN_CRED_ID
          : findExistingMatchId(rec) || rec.id;

    const base = byId.get(targetId);
    byId.set(
      targetId,
      mergeTwoOfficialRecords(base, rec, targetId, { isJulio, isWalter, isAlan })
    );
  });

  return Array.from(byId.values()).sort((a, b) => {
    const rankA = resolvePersonHierarchyRank({
      name: a.name,
      email: a.email,
      additionalEmails: a.additionalEmails,
      tier: a.tier,
      jobTitle: a.jobTitle,
      additionalJobTitles: a.additionalJobTitles,
      isCourier: a.isCourier,
    });
    const rankB = resolvePersonHierarchyRank({
      name: b.name,
      email: b.email,
      additionalEmails: b.additionalEmails,
      tier: b.tier,
      jobTitle: b.jobTitle,
      additionalJobTitles: b.additionalJobTitles,
      isCourier: b.isCourier,
    });
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
  });
}

function staffMemberToOfficialRecord(m: StaffMember): OfficialCredentialRecord {
  const emails = normalizeEmailList(
    isSyntheticInternalEmail(m.email) ? '' : m.email,
    m.additionalEmails
  );
  const phones = normalizePhoneList(m.phone, m.additionalPhones);
  const ordered = resolveOrderedJobTitlesForHolder({
    name: m.name,
    email: emails[0],
    additionalEmails: emails.slice(1),
    jobTitle: m.jobTitle || (m.role === 'admin' ? 'Administrador' : 'Colaborador'),
    additionalJobTitles: m.additionalJobTitles,
    tier: m.role === 'admin' ? 'admin' : 'funcionario',
  });
  const isCourierRole = ordered.allTitles.some((t) =>
    /entregador|motoboy|motociclista/i.test(t)
  );
  return {
    id: `staff-${m.uid}`,
    name: m.name,
    jobTitle: ordered.primaryTitle,
    additionalJobTitles: ordered.secondaryTitles,
    tier:
      m.role === 'admin'
        ? 'admin'
        : isCourierRole
          ? 'entregador'
          : 'funcionario',
    isCourier: isCourierRole,
    hasCnh:
      m.hasCnh !== undefined
        ? m.hasCnh
        : Boolean(isCourierRole || m.cnh?.trim() || m.plate?.trim()),
    email: emails[0] || undefined,
    additionalEmails: emails.slice(1),
    phone: phones[0] || undefined,
    additionalPhones: phones.slice(1),
    plate: m.plate,
    photoUrl: m.photoUrl,
    rg: m.rg,
    cpf: m.cpf,
    cnh: m.cnh,
    cnhCategory: m.cnhCategory,
    cnhValidity: m.cnhValidity,
    cnhFirstLicense: m.cnhFirstLicense,
    cnhObservations: m.cnhObservations,
    signatureName: m.signatureName,
    holderSignatureMode: m.holderSignatureMode || 'caneta_impressa',
    holderSignatureDataUrl: m.holderSignatureDataUrl,
    credentialIssuedAt: m.credentialIssuedAt,
    credentialLastPrintedAt: m.credentialLastPrintedAt,
    credentialRevoked: m.credentialRevoked,
    credentialRevokedAt: m.credentialRevokedAt,
    active: m.active !== false,
    updatedAtMs:
      (m as { updatedAtMs?: number; createdAtMs?: number }).updatedAtMs ||
      (m as { createdAtMs?: number }).createdAtMs ||
      1,
  };
}

function courierToOfficialRecord(c: Courier): OfficialCredentialRecord {
  const emails = normalizeEmailList(c.email, c.additionalEmails);
  const phones = normalizePhoneList(c.phone, c.additionalPhones);
  const ordered = resolveOrderedJobTitlesForHolder({
    name: c.name,
    email: emails[0],
    additionalEmails: emails.slice(1),
    jobTitle: c.jobTitle || 'Motociclista',
    additionalJobTitles: c.additionalJobTitles,
    tier: 'entregador',
  });
  return {
    id: `courier-${c.id}`,
    name: c.name,
    jobTitle: ordered.primaryTitle,
    additionalJobTitles: ordered.secondaryTitles,
    tier: 'entregador',
    isCourier: true,
    hasCnh: c.hasCnh !== false,
    email: emails[0] || undefined,
    additionalEmails: emails.slice(1),
    phone: phones[0] || undefined,
    additionalPhones: phones.slice(1),
    plate: c.plate,
    photoUrl: c.photoUrl,
    rg: c.rg,
    cpf: c.cpf,
    cnh: c.cnh,
    cnhCategory: c.cnhCategory,
    cnhValidity: c.cnhValidity,
    cnhFirstLicense: c.cnhFirstLicense,
    cnhObservations: c.cnhObservations,
    signatureName: c.signatureName,
    holderSignatureMode: c.holderSignatureMode || 'caneta_impressa',
    holderSignatureDataUrl: c.holderSignatureDataUrl,
    credentialIssuedAt: c.credentialIssuedAt,
    credentialLastPrintedAt: c.credentialLastPrintedAt,
    credentialRevoked: c.credentialRevoked,
    credentialRevokedAt: c.credentialRevokedAt,
    active: c.active !== false,
    updatedAtMs:
      (c as { updatedAtMs?: number; createdAtMs?: number }).updatedAtMs ||
      (c as { createdAtMs?: number }).createdAtMs ||
      1,
  };
}

export const OFFICIAL_CREDENTIALS_CACHE_KEY = LOCAL_CACHE_KEY;

export function mergeOfficialCredentialsWithDefaults(
  incoming: OfficialCredentialRecord[]
): OfficialCredentialRecord[] {
  return mergeWithDefaults(incoming);
}

export function readCachedOfficialCredentials(): OfficialCredentialRecord[] {
  return readCachedCredentials();
}

function readCachedCredentials(): OfficialCredentialRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return buildDefaultCredentials();
    const parsed = JSON.parse(raw) as OfficialCredentialRecord[];
    if (!Array.isArray(parsed)) return buildDefaultCredentials();
    return mergeWithDefaults(parsed);
  } catch {
    return buildDefaultCredentials();
  }
}

export const GerenciadorCredenciais: React.FC<GerenciadorCredenciaisProps> = ({
  storeSettings,
  canSyncCloud = true,
  staffMembers: staffMembersProp,
  couriers: couriersProp,
  onCountChange,
}) => {
  const [cloudOfficialRecords, setCloudOfficialRecords] = useState<OfficialCredentialRecord[]>(
    () => readCachedCredentials()
  );
  const [internalStaff, setInternalStaff] = useState<StaffMember[]>([]);
  const [internalCouriers, setInternalCouriers] = useState<Courier[]>([]);

  const effectiveStaff = staffMembersProp ?? internalStaff;
  const effectiveCouriers = couriersProp ?? internalCouriers;

  const records = useMemo<OfficialCredentialRecord[]>(() => {
    const combined: OfficialCredentialRecord[] = [
      ...effectiveStaff.map(staffMemberToOfficialRecord),
      ...effectiveCouriers.map(courierToOfficialRecord),
      ...cloudOfficialRecords,
    ];
    return mergeWithDefaults(combined);
  }, [effectiveStaff, effectiveCouriers, cloudOfficialRecords]);

  useEffect(() => {
    onCountChange?.(records.length);
  }, [records.length, onCountChange]);

  const [selectedId, setSelectedId] = useState<string>(CANONICAL_WALTER_CRED_ID);
  const [draft, setDraft] = useState<OfficialCredentialRecord>(
    () => readCachedCredentials()[0]
  );
  const [isEditing, setIsEditing] = useState(false);
  const [newExtraEmail, setNewExtraEmail] = useState('');
  const [newExtraPhone, setNewExtraPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteDraft, setConfirmDeleteDraft] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [verifyQrDataUrl, setVerifyQrDataUrl] = useState<string>('');
  const [showFullModal, setShowFullModal] = useState(false);
  const [showBatchPrintModal, setShowBatchPrintModal] = useState(false);
  const [confirmRevokeDraft, setConfirmRevokeDraft] = useState(false);
  const [cardOrientation, setCardOrientation] =
    useState<CredentialOrientation>('horizontal');

  // Real-time Firestore subscription for official credentials
  useEffect(() => {
    if (!canSyncCloud) return;
    const unsub = subscribeOfficialCredentials((cloudList) => {
      if (cloudList.length === 0) return;
      const merged = mergeWithDefaults(cloudList);
      setCloudOfficialRecords(merged);
      try {
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged));
      } catch {
        // ignore quota
      }
    });
    return () => unsub();
  }, [canSyncCloud]);

  // Subscribe to staff & couriers when rendered standalone (e.g., DEV portal) so ADM & DEV share the exact same team roster
  useEffect(() => {
    if (!canSyncCloud || staffMembersProp !== undefined) return;
    return subscribeStaffMembers(setInternalStaff);
  }, [canSyncCloud, staffMembersProp]);

  useEffect(() => {
    if (!canSyncCloud || couriersProp !== undefined) return;
    return subscribeCouriers(setInternalCouriers);
  }, [canSyncCloud, couriersProp]);

  // Clicking a credential shows ONLY the requested credential cleanly (edit opens only via external Editar button)
  const handleSelectRecord = (id: string) => {
    setSelectedId(id);
    const found = records.find((r) => r.id === id);
    if (found) {
      setDraft(found);
    }
    setIsEditing(false);
    setConfirmDeleteDraft(false);
    setConfirmRevokeDraft(false);
    setNewExtraEmail('');
    setNewExtraPhone('');
    setFeedback(null);
  };

  // Keep selectedId and draft hydrated when cloud/staff/courier records update or deduplicate
  useEffect(() => {
    if (records.length === 0) return;
    const found = records.find((r) => r.id === selectedId);
    if (!found) {
      setSelectedId(records[0].id);
      if (!saving && !isEditing) {
        setDraft(records[0]);
      }
      return;
    }
    if (!saving && !isEditing) {
      setDraft((prev) =>
        prev.id === found.id && prev.updatedAtMs === found.updatedAtMs
          ? prev
          : found
      );
    }
  }, [records, selectedId, saving, isEditing]);

  const registryCode = useMemo(() => {
    return resolveOfficialRegistryCode({
      id: draft.id,
      name: draft.name,
      email: draft.email,
      jobTitle: draft.jobTitle,
      tier: draft.tier,
      isCourier: draft.isCourier,
    });
  }, [draft.id, draft.name, draft.email, draft.jobTitle, draft.tier, draft.isCourier]);

  const verifyPublicUrl = useMemo(() => {
    return buildPublicCredentialVerifyUrl({
      name: draft.name,
      jobTitle: draft.jobTitle,
      plate: draft.hasCnh === false ? undefined : draft.plate,
      issuedAt: draft.credentialIssuedAt,
      active: draft.active !== false && !draft.credentialRevoked,
      revoked: Boolean(draft.credentialRevoked),
      revokedAt: draft.credentialRevokedAt,
      tier: draft.tier,
      storeName: storeSettings.storeName,
    });
  }, [
    draft.name,
    draft.jobTitle,
    draft.plate,
    draft.hasCnh,
    draft.credentialIssuedAt,
    draft.credentialRevoked,
    draft.credentialRevokedAt,
    draft.active,
    draft.tier,
    storeSettings.storeName,
  ]);

  const cnhExpiryAlerts = useMemo(() => {
    return records
      .map((rec) => ({
        rec,
        evalResult: evaluateCnhValidity(rec.cnhValidity),
      }))
      .filter(
        (item) =>
          item.evalResult.status === 'expired' ||
          item.evalResult.status === 'expiring_soon'
      );
  }, [records]);

  const draftCnhEval = useMemo(
    () => evaluateCnhValidity(draft.cnhValidity),
    [draft.cnhValidity]
  );

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(verifyPublicUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#2D1C15', light: '#FFFFFF' },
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
  }, [verifyPublicUrl]);

  const handlePhotoFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setPreparingPhoto(true);
    setFeedback(null);
    try {
      const safeDataUrl = await prepareSafeCredentialPhotoFromFile(file);
      setCropSourceUrl(safeDataUrl);
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível abrir a foto. Tente usar "Tirar Foto".',
      });
    } finally {
      setPreparingPhoto(false);
    }
  };

  const persistRecord = async (recordToSave: OfficialCredentialRecord) => {
    const trimmedName = recordToSave.name.trim();
    if (!trimmedName) {
      setFeedback({
        type: 'err',
        text: 'Informe o nome completo antes de salvar.',
      });
      return;
    }

    const primaryTitle = recordToSave.jobTitle.trim().slice(0, 80) || 'Colaborador';
    const extraTitles = normalizeJobTitleList(
      undefined,
      recordToSave.additionalJobTitles
    )
      .filter((t) => t.toLowerCase() !== primaryTitle.toLowerCase())
      .slice(0, 6);
    const primaryEmail = (recordToSave.email || '').trim().toLowerCase();
    const extraEmails = normalizeEmailList(undefined, recordToSave.additionalEmails)
      .filter((e) => e !== primaryEmail)
      .slice(0, 6);
    const primaryPhone = (recordToSave.phone || '').trim();
    const primaryDigits = primaryPhone.replace(/\D/g, '');
    const extraPhones = normalizePhoneList(undefined, recordToSave.additionalPhones)
      .filter((p) => p.replace(/\D/g, '') !== primaryDigits)
      .slice(0, 6);

    const normalized: OfficialCredentialRecord = {
      ...recordToSave,
      name: trimmedName.slice(0, 120),
      jobTitle: primaryTitle,
      additionalJobTitles: extraTitles,
      email: primaryEmail || undefined,
      additionalEmails: extraEmails,
      phone: primaryPhone || undefined,
      additionalPhones: extraPhones,
      plate: (recordToSave.plate || '').trim().toUpperCase().slice(0, 20),
      rg: (recordToSave.rg || '').trim().slice(0, 30),
      cpf: (recordToSave.cpf || '').trim().slice(0, 20),
      cnh: (recordToSave.cnh || '').trim().slice(0, 30),
      cnhCategory: (recordToSave.cnhCategory || '').trim().toUpperCase().slice(0, 10),
      cnhValidity: (recordToSave.cnhValidity || '').trim().slice(0, 20),
      cnhFirstLicense: (recordToSave.cnhFirstLicense || '').trim().slice(0, 20),
      cnhObservations: (recordToSave.cnhObservations || '').trim().slice(0, 180),
      signatureName: (recordToSave.signatureName || '').trim().slice(0, 100),
      holderSignatureMode:
        recordToSave.holderSignatureMode === 'desenhada' &&
        recordToSave.holderSignatureDataUrl
          ? 'desenhada'
          : 'caneta_impressa',
      holderSignatureDataUrl:
        recordToSave.holderSignatureMode === 'desenhada'
          ? recordToSave.holderSignatureDataUrl
          : undefined,
      credentialIssuedAt:
        recordToSave.credentialIssuedAt?.trim() ||
        new Date().toLocaleDateString('pt-BR'),
      updatedAtMs: Date.now(),
    };

    setSaving(true);
    setFeedback(null);
    try {
      const nextCloud = mergeWithDefaults([
        ...cloudOfficialRecords.filter((r) => r.id !== normalized.id),
        normalized,
      ]);
      setCloudOfficialRecords(nextCloud);
      setDraft(normalized);
      try {
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(nextCloud));
      } catch {
        // ignore storage quota
      }

      if (canSyncCloud) {
        await saveOfficialCredential(normalized);

        // Bidirectional sync: propagate latest name, jobTitle, contacts & docs to matching staff/courier records
        const targetKey = resolveCanonicalPersonKey({
          name: normalized.name,
          email: normalized.email,
          additionalEmails: normalized.additionalEmails,
        });
        const targetEmails = normalizeEmailList(normalized.email, normalized.additionalEmails);
        const targetPhoneDigits = normalizePhoneList(
          normalized.phone,
          normalized.additionalPhones
        ).map((p) => normalizePhoneDigitsKey(p));

        const matchesPerson = (p: {
          name?: string;
          email?: string;
          additionalEmails?: string[];
          phone?: string;
          additionalPhones?: string[];
        }) => {
          const pEmails = normalizeEmailList(p.email, p.additionalEmails);
          const pPhoneDigits = normalizePhoneList(p.phone, p.additionalPhones).map((ph) =>
            normalizePhoneDigitsKey(ph)
          );
          const pKey = resolveCanonicalPersonKey({
            name: p.name,
            email: pEmails[0],
            additionalEmails: pEmails.slice(1),
          });
          return (
            (targetKey !== 'name::' && pKey === targetKey) ||
            targetEmails.some((em) => pEmails.includes(em)) ||
            targetPhoneDigits.some((d) => d.length >= 8 && pPhoneDigits.includes(d))
          );
        };

        const matchingStaff = effectiveStaff.filter(
          (m) => normalized.id === `staff-${m.uid}` || matchesPerson(m)
        );
        const matchingCouriers = effectiveCouriers.filter(
          (c) => normalized.id === `courier-${c.id}` || matchesPerson(c)
        );

        await Promise.all([
          ...matchingStaff.map((m) =>
            updateStaffMember({
              ...m,
              name: normalized.name,
              jobTitle: normalized.jobTitle,
              additionalJobTitles:
                normalized.additionalJobTitles && normalized.additionalJobTitles.length > 0
                  ? normalized.additionalJobTitles
                  : undefined,
              email: normalized.email || m.email,
              additionalEmails:
                normalized.additionalEmails && normalized.additionalEmails.length > 0
                  ? normalized.additionalEmails
                  : undefined,
              phone: normalized.phone || m.phone,
              additionalPhones:
                normalized.additionalPhones && normalized.additionalPhones.length > 0
                  ? normalized.additionalPhones
                  : undefined,
              plate: normalized.plate || undefined,
              photoUrl: normalized.photoUrl || undefined,
              rg: normalized.rg || undefined,
              cpf: normalized.cpf || undefined,
              hasCnh: normalized.hasCnh,
              cnh: normalized.cnh || undefined,
              cnhCategory: normalized.cnhCategory || undefined,
              cnhValidity: normalized.cnhValidity || undefined,
              cnhFirstLicense: normalized.cnhFirstLicense || undefined,
              cnhObservations: normalized.cnhObservations || undefined,
              signatureName: normalized.signatureName || undefined,
              holderSignatureMode: normalized.holderSignatureMode,
              holderSignatureDataUrl: normalized.holderSignatureDataUrl,
              credentialIssuedAt: normalized.credentialIssuedAt,
              credentialLastPrintedAt: normalized.credentialLastPrintedAt,
              credentialRevoked: normalized.credentialRevoked,
              credentialRevokedAt: normalized.credentialRevokedAt,
            }).catch(() => undefined)
          ),
          ...matchingCouriers.map((c) =>
            saveCourier({
              ...c,
              name: normalized.name,
              jobTitle: normalized.jobTitle,
              additionalJobTitles:
                normalized.additionalJobTitles && normalized.additionalJobTitles.length > 0
                  ? normalized.additionalJobTitles
                  : undefined,
              email: normalized.email || c.email,
              additionalEmails:
                normalized.additionalEmails && normalized.additionalEmails.length > 0
                  ? normalized.additionalEmails
                  : undefined,
              phone: normalized.phone || c.phone,
              additionalPhones:
                normalized.additionalPhones && normalized.additionalPhones.length > 0
                  ? normalized.additionalPhones
                  : undefined,
              plate: normalized.plate || '',
              photoUrl: normalized.photoUrl || undefined,
              rg: normalized.rg || undefined,
              cpf: normalized.cpf || undefined,
              hasCnh: normalized.hasCnh,
              cnh: normalized.cnh || undefined,
              cnhCategory: normalized.cnhCategory || undefined,
              cnhValidity: normalized.cnhValidity || undefined,
              cnhFirstLicense: normalized.cnhFirstLicense || undefined,
              cnhObservations: normalized.cnhObservations || undefined,
              signatureName: normalized.signatureName || undefined,
              holderSignatureMode: normalized.holderSignatureMode,
              holderSignatureDataUrl: normalized.holderSignatureDataUrl,
              credentialIssuedAt: normalized.credentialIssuedAt,
              credentialLastPrintedAt: normalized.credentialLastPrintedAt,
              credentialRevoked: normalized.credentialRevoked,
              credentialRevokedAt: normalized.credentialRevokedAt,
            }).catch(() => undefined)
          ),
        ]);

        setFeedback({
          type: 'ok',
          text: `Credencial de ${normalized.name} sincronizada em ADM e DEV com sucesso!`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Credencial de ${normalized.name} salva neste aparelho. Faça login Google para sincronizar na nuvem.`,
        });
      }
      setIsEditing(false);
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível salvar a credencial no Firestore.',
      });
    } finally {
      setSaving(false);
    }
  };

  const canDeleteSelectedCredential =
    draft.id !== CANONICAL_WALTER_CRED_ID &&
    draft.id !== CANONICAL_JULIO_CRED_ID &&
    draft.id !== CANONICAL_ALAN_CRED_ID &&
    !draft.id.startsWith('staff-') &&
    !draft.id.startsWith('courier-');

  const handleDeleteExtraCredential = async () => {
    if (!canDeleteSelectedCredential) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (canSyncCloud) {
        await deleteOfficialCredential(draft.id);
      }
      const remaining = cloudOfficialRecords.filter((r) => r.id !== draft.id);
      setCloudOfficialRecords(remaining);
      try {
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(remaining));
      } catch {
        // ignore
      }
      setConfirmDeleteDraft(false);
      setIsEditing(false);
      setFeedback({
        type: 'ok',
        text: `Credencial avulsa de ${draft.name} removida.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível remover esta credencial.',
      });
    } finally {
      setSaving(false);
    }
  };

  const issuedDate =
    draft.credentialIssuedAt?.trim() || new Date().toLocaleDateString('pt-BR');
  const signatureMode: HolderSignatureMode =
    draft.holderSignatureMode || 'caneta_impressa';

  const modalWorkerData: WorkerCredentialData = {
    id: draft.id,
    name: draft.name,
    email: draft.email,
    additionalEmails: draft.additionalEmails,
    jobTitle: draft.jobTitle,
    additionalJobTitles: draft.additionalJobTitles,
    isCourier: draft.isCourier,
    credentialTier: draft.tier,
    photoUrl: draft.photoUrl,
    rg: draft.rg,
    cpf: draft.cpf,
    hasCnh: draft.hasCnh,
    cnh: draft.cnh,
    cnhCategory: draft.cnhCategory,
    cnhValidity: draft.cnhValidity,
    cnhFirstLicense: draft.cnhFirstLicense,
    cnhObservations: draft.cnhObservations,
    plate: draft.plate,
    phone: draft.phone,
    additionalPhones: draft.additionalPhones,
    signatureName: draft.signatureName,
    holderSignatureMode: draft.holderSignatureMode,
    holderSignatureDataUrl: draft.holderSignatureDataUrl,
    credentialIssuedAt: draft.credentialIssuedAt,
    credentialLastPrintedAt: draft.credentialLastPrintedAt,
    credentialRevoked: draft.credentialRevoked,
    credentialRevokedAt: draft.credentialRevokedAt,
    active: draft.active,
  };

  const handleAddExtraEmail = () => {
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

  const handleAddExtraPhone = () => {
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

  const handlePrintActiveCredential = () => {
    const stamp = new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    void persistRecord({ ...draft, credentialLastPrintedAt: stamp });
    window.print();
  };

  return (
    <div className="space-y-4 font-brand-sans">
      {/* Header + Credential Switcher (Hidden on Print) */}
      <div className="gerenciador-credenciais-controles bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-brand-impact text-base sm:text-lg text-[#2D1C15] tracking-wide uppercase flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#3E482A] shrink-0" />
              <span>Gerenciador de Credenciais Oficiais</span>
            </h3>
            <p className="text-xs text-[#6B4D3E]">
              Selecione uma credencial para visualizar. Para alterar foto, cargos, contatos ou documentos, clique no botão Editar fora da credencial.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBatchPrintModal(true)}
            className="min-h-[44px] px-3.5 rounded-[3px] bg-[#2D1C15] hover:bg-[#3B261D] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Printer className="w-4 h-4 text-[#F0B41E] shrink-0" />
            <span>Imprimir em Lote (A4)</span>
          </button>
        </div>

        {/* Roster Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {records.map((rec) => {
            const active = rec.id === selectedId;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => handleSelectRecord(rec.id)}
                className={`min-h-[58px] px-3 py-2 rounded-[3px] border text-left flex items-center gap-2.5 transition-colors ${
                  active
                    ? 'bg-[#2D1C15] border-[#F0B41E] text-[#FAF6EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15]'
                }`}
              >
                <div className="w-9 h-11 bg-[#FFFFFF] border border-[#2D1C15]/25 overflow-hidden shrink-0 flex items-center justify-center">
                  {rec.photoUrl ? (
                    <img
                      src={rec.photoUrl}
                      alt={rec.name}
                      className="w-full h-full object-cover rounded-none"
                    />
                  ) : (
                    <UserRound className="w-4 h-4 text-[#6B4D3E]/70" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase truncate leading-tight">
                    {rec.name}
                  </p>
                  <p
                    className={`text-[10px] font-semibold truncate mt-0.5 ${
                      active ? 'text-[#F0B41E]' : 'text-[#3E482A]'
                    }`}
                  >
                    {rec.jobTitle}
                  </p>
                  {(rec.additionalJobTitles || []).length > 0 && (
                    <p
                      className={`text-[9px] font-medium truncate ${
                        active ? 'text-[#FAF6EA]/75' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {(rec.additionalJobTitles || []).join(' · ')}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Automatic 60-day CNH Expiry Alert */}
        {cnhExpiryAlerts.length > 0 && (
          <div className="flex items-start gap-2 px-3 py-2 bg-[#FAF6EA] border-l-2 border-[#F0B41E] text-xs text-[#2D1C15]">
            <AlertTriangle className="w-4 h-4 text-[#9A6E00] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-extrabold uppercase tracking-wider text-[#9A6E00]">
                Atenção à Validade da CNH:
              </span>{' '}
              {cnhExpiryAlerts
                .map((item) => `${item.rec.name} (${item.evalResult.label})`)
                .join(' · ')}
            </div>
          </div>
        )}
      </div>

      {/* Exclusive View: By default ONLY the selected Credential Card + discreet external toolbar; Edit screen opens ONLY when clicking Editar */}
      {isEditing ? (
        <div className="gerenciador-credenciais-controles max-w-[680px] mx-auto bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-4 shadow-[0_2px_8px_rgba(45,28,21,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                Editar Credencial · {draft.name}
              </p>
              <span className="text-[11px] font-mono font-bold text-[#6B4D3E]">
                Reg. {registryCode}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider"
            >
              Ver Credencial
            </button>
          </div>

          {/* Photo 3x4 Input (Julio, Walter & Allan) */}
          <div className="flex flex-wrap items-center gap-3 pb-2 border-b border-[#2D1C15]/10">
            <div className="w-14 h-[72px] bg-[#FFFFFF] border border-[#2D1C15]/25 overflow-hidden shrink-0 flex items-center justify-center">
              {draft.photoUrl ? (
                <img
                  src={draft.photoUrl}
                  alt={`Foto 3x4 de ${draft.name}`}
                  className="w-full h-full object-cover rounded-none"
                />
              ) : (
                <UserRound className="w-6 h-6 text-[#6B4D3E]/60" />
              )}
            </div>
            <div className="flex-1 min-w-[200px] space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                Foto 3×4 do Portador
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCameraModal(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>Tirar Foto</span>
                </button>
                <label className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4D3E] hover:text-[#2D1C15] cursor-pointer transition-colors">
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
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
                    className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Enquadrar</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Core Identity & Multi-Role / Multi-Contact Fields: Brown Titles + Light Moss Green Values */}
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
                primaryPlaceholder="Ex.: Arquiteto de Produtos e Serviços / Diretor / Motociclista"
                datalistId="gerenciador-cred-secondary-functions"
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
                      handleAddExtraEmail();
                    }
                  }}
                  placeholder="outro-email@dominio.com"
                  className="flex-1 min-h-[42px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                />
                <button
                  type="button"
                  onClick={handleAddExtraEmail}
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
                      handleAddExtraPhone();
                    }
                  }}
                  placeholder="(21) 98888-7777"
                  className="flex-1 min-h-[42px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#3E482A] focus:outline-none px-0 py-1 text-xs font-price font-semibold text-[#55643A] placeholder:text-[#6B4D3E]/45 rounded-none"
                />
                <button
                  type="button"
                  onClick={handleAddExtraPhone}
                  aria-label="Adicionar celular"
                  className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#3E482A] inline-flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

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

          {/* Structured Dados da CNH */}
          <div className="pt-2 space-y-1.5 border-t border-[#2D1C15]/12">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                Dados da CNH
              </p>
              {(draftCnhEval.status === 'expired' ||
                draftCnhEval.status === 'expiring_soon') && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase ${
                    draftCnhEval.status === 'expired'
                      ? 'text-red-700'
                      : 'text-[#9A6E00]'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{draftCnhEval.label}</span>
                </span>
              )}
            </div>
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

          <div className="space-y-2.5 pt-1 border-t border-[#2D1C15]/10">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
              Assinatura do Portador
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, holderSignatureMode: 'caneta_impressa' })
                }
                className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors ${
                  signatureMode === 'caneta_impressa'
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#F8F2EA] border-[#2D1C15]/15 text-[#2D1C15]'
                }`}
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span className="truncate">Caneta (Impresso)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, holderSignatureMode: 'desenhada' })
                }
                className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors ${
                  signatureMode === 'desenhada'
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#F8F2EA] border-[#2D1C15]/15 text-[#2D1C15]'
                }`}
              >
                <PenLine className="w-4 h-4 shrink-0" />
                <span className="truncate">Desenhar na Tela</span>
              </button>
            </div>

            {signatureMode === 'caneta_impressa' ? (
              <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-md px-3 py-2">
                A linha de assinatura do portador fica <strong>em branco</strong> na impressão para assinatura física à caneta.
              </p>
            ) : (
              <CanvasAssinatura
                initialDataUrl={draft.holderSignatureDataUrl}
                holderName={draft.name}
                onSaveSignature={(dataUrl) =>
                  setDraft({
                    ...draft,
                    holderSignatureMode: 'desenhada',
                    holderSignatureDataUrl: dataUrl,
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

          {/* History & 2-Step Revocation */}
          <div className="pt-2 border-t border-[#2D1C15]/10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4D3E]">
              <span>
                Emissão: <strong className="font-mono text-[#2D1C15]">{issuedDate}</strong>
              </span>
              <span>
                Última impressão:{' '}
                <strong className="font-mono text-[#2D1C15]">
                  {draft.credentialLastPrintedAt || 'Ainda não impressa'}
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {draft.credentialRevoked ? (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-red-700">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    Credencial Revogada{draft.credentialRevokedAt ? ` em ${draft.credentialRevokedAt}` : ''}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3E482A]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>QR Code válido para verificação</span>
                </span>
              )}
              <div className="flex items-center gap-2">
                {confirmRevokeDraft && !draft.credentialRevoked && (
                  <button
                    type="button"
                    onClick={() => setConfirmRevokeDraft(false)}
                    className="min-h-[44px] px-2 text-xs font-semibold text-[#6B4D3E]"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (draft.credentialRevoked) {
                      const next = { ...draft, credentialRevoked: false, credentialRevokedAt: '' };
                      setDraft(next);
                      setConfirmRevokeDraft(false);
                      void persistRecord(next);
                    } else if (!confirmRevokeDraft) {
                      setConfirmRevokeDraft(true);
                    } else {
                      const next = {
                        ...draft,
                        credentialRevoked: true,
                        credentialRevokedAt: new Date().toLocaleDateString('pt-BR'),
                      };
                      setDraft(next);
                      setConfirmRevokeDraft(false);
                      void persistRecord(next);
                    }
                  }}
                  className={`min-h-[44px] px-3 rounded-[3px] text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                    draft.credentialRevoked
                      ? 'bg-[#EEF3EB] text-[#3E482A] hover:bg-[#DFE8D9]'
                      : confirmRevokeDraft
                        ? 'bg-red-700 text-white hover:bg-red-800'
                        : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  {draft.credentialRevoked
                    ? 'Reativar Credencial'
                    : confirmRevokeDraft
                      ? 'Confirmar Revogação'
                      : 'Revogar Credencial'}
                </button>
              </div>
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className={`text-xs font-semibold rounded-lg px-3 py-2 flex items-center gap-1.5 border ${
                feedback.type === 'ok'
                  ? 'text-[#3E482A] bg-[#EEF3EB] border-[#3E482A]/25'
                  : 'text-red-800 bg-red-50 border-red-300'
              }`}
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void persistRecord(draft)}
              className="w-full min-h-[46px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-55 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4 text-[#F0B41E] shrink-0" />
              <span>{saving ? 'Salvando...' : 'Salvar e Ver Credencial'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setConfirmDeleteDraft(false);
              }}
              className="w-full min-h-[46px] px-3 rounded-[3px] bg-[#FAF6EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider"
            >
              Cancelar
            </button>
          </div>

          {canDeleteSelectedCredential && (
            <div className="pt-2 border-t border-[#2D1C15]/10 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#6B4D3E]">
                Credencial avulsa sem vínculo direto com cadastro ativo
              </span>
              {confirmDeleteDraft ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDeleteDraft(false)}
                    className="min-h-[38px] px-2.5 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-bold text-[#2D1C15]"
                  >
                    Manter
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteExtraCredential()}
                    className="min-h-[38px] px-3 rounded-[3px] bg-red-700 hover:bg-red-800 text-white text-xs font-bold uppercase tracking-wider"
                  >
                    Confirmar Exclusão
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmDeleteDraft(true)}
                  className="min-h-[38px] px-3 rounded-[3px] bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Clean ISO/IEC 7810 ID-1 Official Credential View + Discreet External Controls Outside the Card */
        <div
          className={`${
            cardOrientation === 'vertical' ? 'max-w-[430px]' : 'max-w-[720px]'
          } mx-auto space-y-2.5`}
        >
          <div className="gerenciador-credenciais-controles flex flex-wrap items-center justify-between gap-2 px-0.5">
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setFeedback(null);
              }}
              className="min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/20 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Editar</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label="Orientação ISO/IEC 7810 ID-1"
                className="inline-flex items-center border border-[#2D1C15]/18 rounded-[3px] bg-[#FFFFFF] overflow-hidden"
              >
                <button
                  type="button"
                  aria-pressed={cardOrientation === 'horizontal'}
                  onClick={() => setCardOrientation('horizontal')}
                  className={`min-h-[44px] px-2.5 text-[11px] font-bold transition-colors ${
                    cardOrientation === 'horizontal'
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'text-[#2D1C15] hover:bg-[#FAF6EA]'
                  }`}
                >
                  85:54
                </button>
                <button
                  type="button"
                  aria-pressed={cardOrientation === 'vertical'}
                  onClick={() => setCardOrientation('vertical')}
                  className={`min-h-[44px] px-2.5 text-[11px] font-bold transition-colors ${
                    cardOrientation === 'vertical'
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'text-[#2D1C15] hover:bg-[#FAF6EA]'
                  }`}
                >
                  54:85
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowFullModal(true)}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>PNG HD</span>
              </button>
              <button
                type="button"
                onClick={handlePrintActiveCredential}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>Imprimir</span>
              </button>
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className={`gerenciador-credenciais-controles text-xs font-semibold rounded-lg px-3 py-2 flex items-center gap-1.5 border ${
                feedback.type === 'ok'
                  ? 'text-[#3E482A] bg-[#EEF3EB] border-[#3E482A]/25'
                  : 'text-red-800 bg-red-50 border-red-300'
              }`}
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </p>
          )}

          <OfficialCredentialCard
            worker={modalWorkerData}
            storeSettings={storeSettings}
            verifyQrDataUrl={verifyQrDataUrl}
            showQrOnCard={false}
            orientation={cardOrientation}
            className="gerenciador-credenciais-print-target shadow-[0_12px_32px_rgba(45,28,21,0.14)]"
          />
        </div>
      )}

      {/* Fullscreen HD PNG Modal */}
      {showFullModal && (
        <WorkerCredentialModal
          isOpen={showFullModal}
          worker={modalWorkerData}
          storeSettings={storeSettings}
          onSaveCredential={async (updated) => {
            await persistRecord({
              ...draft,
              name: updated.name,
              jobTitle: updated.jobTitle,
              additionalJobTitles: updated.additionalJobTitles,
              email: updated.email,
              additionalEmails: updated.additionalEmails,
              phone: updated.phone,
              additionalPhones: updated.additionalPhones,
              photoUrl: updated.photoUrl,
              plate: updated.plate,
              rg: updated.rg,
              cpf: updated.cpf,
              cnh: updated.cnh,
              cnhCategory: updated.cnhCategory,
              cnhValidity: updated.cnhValidity,
              cnhFirstLicense: updated.cnhFirstLicense,
              cnhObservations: updated.cnhObservations,
              signatureName: updated.signatureName,
              holderSignatureMode: updated.holderSignatureMode,
              holderSignatureDataUrl: updated.holderSignatureDataUrl,
              hasCnh: updated.hasCnh,
              credentialIssuedAt: updated.credentialIssuedAt,
              credentialLastPrintedAt: updated.credentialLastPrintedAt,
              credentialRevoked: updated.credentialRevoked,
              credentialRevokedAt: updated.credentialRevokedAt,
            });
          }}
          onClose={() => setShowFullModal(false)}
        />
      )}

      {/* Batch A4 2x2 Print Modal */}
      {showBatchPrintModal && (
        <BatchCredentialPrintModal
          isOpen={showBatchPrintModal}
          items={records.map((r) => ({
            id: r.id,
            name: r.name,
            email: r.email,
            jobTitle: r.jobTitle,
            additionalJobTitles: r.additionalJobTitles,
            tier: r.tier,
            active: r.active,
            photoUrl: r.photoUrl,
            cpf: r.cpf,
            rg: r.rg,
            hasCnh: r.hasCnh,
            plate: r.plate,
            cnh: r.cnh,
            cnhCategory: r.cnhCategory,
            cnhValidity: r.cnhValidity,
            cnhFirstLicense: r.cnhFirstLicense,
            cnhObservations: r.cnhObservations,
            signatureName: r.signatureName,
            holderSignatureMode: r.holderSignatureMode,
            holderSignatureDataUrl: r.holderSignatureDataUrl,
            credentialIssuedAt: r.credentialIssuedAt,
            credentialRevoked: r.credentialRevoked,
            credentialRevokedAt: r.credentialRevokedAt,
          }))}
          storeSettings={storeSettings}
          onMarkPrinted={async (ids, stamp) => {
            const targets = records.filter((r) => ids.includes(r.id));
            await Promise.all(
              targets.map((rec) =>
                persistRecord({ ...rec, credentialLastPrintedAt: stamp })
              )
            );
          }}
          onClose={() => setShowBatchPrintModal(false)}
        />
      )}

      {/* 3:4 Portrait Cropper */}
      {cropSourceUrl && (
        <Suspense fallback={null}>
          <MobileImageCropperModal
            isOpen={Boolean(cropSourceUrl)}
            title={`Enquadrar Foto 3×4 · ${draft.name}`}
            imageSrc={cropSourceUrl}
            initialAspectRatio="3:4"
            allowedRatios={['3:4', '1:1']}
            captionTitle={draft.name}
            captionSubtitle="Foto oficial da Credencial (3×4)"
            confirmLabel="Aplicar Foto 3×4"
            onConfirm={async (croppedUrl) => {
              const compactUrl = await compressCredentialDataUrlIfNeeded(croppedUrl);
              setDraft((prev) => ({ ...prev, photoUrl: compactUrl }));
            }}
            onClose={() => setCropSourceUrl(null)}
          />
        </Suspense>
      )}

      <CredentialCameraModal
        isOpen={showCameraModal}
        holderName={draft.name}
        onCaptured={(capturedUrl) => {
          setDraft((prev) => ({ ...prev, photoUrl: capturedUrl }));
          setFeedback({
            type: 'ok',
            text: 'Foto 3×4 capturada em modo leve! Clique em "Salvar Credencial" para gravar.',
          });
        }}
        onClose={() => setShowCameraModal(false)}
      />
    </div>
  );
};

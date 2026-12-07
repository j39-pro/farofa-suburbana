import type {
  Courier,
  OfficialCredentialRecord,
  StaffInvite,
  StaffMember,
  StaffRole,
} from '../types/order';
import {
  isAlanCredentialHolder,
  isJulioCredentialHolder,
  isWalterCredentialHolder,
  normalizeJobTitleList,
  resolveCanonicalHolderName,
  resolveOrderedJobTitlesForHolder,
  resolvePersonHierarchyRank,
} from './credentialCnhDefaults';
import { DEVELOPER_NAME, isAuthorizedDeveloperEmail } from '../data/developer';

export const MAX_ADDITIONAL_CONTACTS = 6;
const DEVICE_SAVED_STAFF_KEY = 'farofa_device_saved_staff_v1';

export function normalizeTextKey(raw?: string | null): string {
  return (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizePhoneDigitsKey(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

export function isSyntheticInternalEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  return (
    clean.endsWith('@equipe.farofasuburbana.local') ||
    clean.endsWith('@equipe.farofasuburbana.internal')
  );
}

export function normalizeEmailList(
  primaryEmail?: string | null,
  additionalEmails?: string[] | null
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const pushIfValid = (val?: string | null) => {
    const clean = (val || '').trim().toLowerCase().slice(0, 160);
    if (!clean || !clean.includes('@') || isSyntheticInternalEmail(clean)) return;
    if (seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };
  pushIfValid(primaryEmail);
  if (Array.isArray(additionalEmails)) {
    additionalEmails.forEach(pushIfValid);
  }
  return out.slice(0, MAX_ADDITIONAL_CONTACTS + 1);
}

export function normalizePhoneList(
  primaryPhone?: string | null,
  additionalPhones?: string[] | null
): string[] {
  const seenDigits = new Set<string>();
  const out: string[] = [];
  const pushIfValid = (val?: string | null) => {
    const clean = (val || '').trim().slice(0, 40);
    const digits = normalizePhoneDigitsKey(clean);
    if (!clean || digits.length < 8) return;
    if (seenDigits.has(digits)) return;
    seenDigits.add(digits);
    out.push(clean);
  };
  pushIfValid(primaryPhone);
  if (Array.isArray(additionalPhones)) {
    additionalPhones.forEach(pushIfValid);
  }
  return out.slice(0, MAX_ADDITIONAL_CONTACTS + 1);
}

/**
 * Returns a stable canonical person key so aliases like
 * "Julio Miceli", "Julio Araujo", and "Julio Cesar Araujo Miceli"
 * always collapse into the exact same person/user without duplicates.
 */
export function resolveCanonicalPersonKey(params: {
  name?: string | null;
  email?: string | null;
  additionalEmails?: string[] | null;
}): string {
  if (
    isJulioCredentialHolder({
      name: params.name || undefined,
      email: params.email || undefined,
      additionalEmails: params.additionalEmails || undefined,
    })
  ) {
    return 'canonical::julio-cesar-araujo-miceli';
  }
  if (
    isWalterCredentialHolder({
      name: params.name || undefined,
      email: params.email || undefined,
      additionalEmails: params.additionalEmails || undefined,
    })
  ) {
    return 'canonical::walter-lopes-viana-junior';
  }
  if (isAlanCredentialHolder({ name: params.name || undefined })) {
    return 'canonical::alan-entregador';
  }
  return `name::${normalizeTextKey(params.name)}`;
}

export interface TeamDirectoryProfile {
  key: string;
  canonicalKey: string;
  source: 'staff' | 'invite' | 'courier' | 'official';
  id: string;
  name: string;
  jobTitle: string;
  additionalJobTitles: string[];
  allJobTitles: string[];
  role: StaffRole;
  primaryEmail: string;
  additionalEmails: string[];
  allEmails: string[];
  primaryPhone: string;
  additionalPhones: string[];
  allPhones: string[];
  cpf: string;
  rg: string;
  cnh: string;
  plate: string;
  hasCnh: boolean;
  canOrders: boolean;
  canKitchen: boolean;
  canDelivery: boolean;
  canFinance: boolean;
  loginPasswordEnabled: boolean;
  updatedAtMs?: number;
}

function mergeProfileData(
  target: TeamDirectoryProfile,
  incoming: {
    name?: string;
    allEmails: string[];
    allPhones: string[];
    allJobTitles: string[];
    cpf?: string;
    rg?: string;
    cnh?: string;
    plate?: string;
    hasCnh?: boolean;
    loginPasswordEnabled?: boolean;
    updatedAtMs?: number;
    preferIncomingIfNewer?: boolean;
  }
): void {
  const incomingTs = incoming.updatedAtMs || 0;
  const targetTs = target.updatedAtMs || 0;
  const incomingWins =
    Boolean(incoming.preferIncomingIfNewer) &&
    incomingTs > 0 &&
    incomingTs >= targetTs;

  if (incomingWins && incoming.name?.trim()) {
    target.name = incoming.name.trim();
  }

  const mergedEmails = normalizeEmailList(
    incomingWins
      ? incoming.allEmails[0] || target.primaryEmail
      : target.primaryEmail || incoming.allEmails[0],
    incomingWins
      ? [...incoming.allEmails, target.primaryEmail, ...target.additionalEmails]
      : [...target.additionalEmails, ...incoming.allEmails]
  );
  target.primaryEmail = mergedEmails[0] || '';
  target.additionalEmails = mergedEmails.slice(1);
  target.allEmails = mergedEmails;

  const mergedPhones = normalizePhoneList(
    incomingWins
      ? incoming.allPhones[0] || target.primaryPhone
      : target.primaryPhone || incoming.allPhones[0],
    incomingWins
      ? [...incoming.allPhones, target.primaryPhone, ...target.additionalPhones]
      : [...target.additionalPhones, ...incoming.allPhones]
  );
  target.primaryPhone = mergedPhones[0] || '';
  target.additionalPhones = mergedPhones.slice(1);
  target.allPhones = mergedPhones;

  const mergedTitles = normalizeJobTitleList(
    incomingWins ? incoming.allJobTitles[0] || target.jobTitle : target.jobTitle,
    incomingWins
      ? [...incoming.allJobTitles, target.jobTitle, ...target.additionalJobTitles]
      : [...target.additionalJobTitles, ...incoming.allJobTitles]
  );
  target.jobTitle = mergedTitles[0] || target.jobTitle;
  target.additionalJobTitles = mergedTitles.slice(1);
  target.allJobTitles = mergedTitles;

  if (incomingWins) {
    if (incoming.cpf) target.cpf = incoming.cpf;
    if (incoming.rg) target.rg = incoming.rg;
    if (incoming.cnh) target.cnh = incoming.cnh;
    if (incoming.plate) target.plate = incoming.plate;
    target.updatedAtMs = incomingTs;
  } else {
    if (!target.cpf && incoming.cpf) target.cpf = incoming.cpf;
    if (!target.rg && incoming.rg) target.rg = incoming.rg;
    if (!target.cnh && incoming.cnh) target.cnh = incoming.cnh;
    if (!target.plate && incoming.plate) target.plate = incoming.plate;
    if (incomingTs > targetTs) target.updatedAtMs = incomingTs;
  }
  if (incoming.hasCnh) target.hasCnh = true;
  if (incoming.loginPasswordEnabled) target.loginPasswordEnabled = true;
}

export function buildTeamDirectoryProfiles(params: {
  staffMembers: StaffMember[];
  staffInvites: StaffInvite[];
  couriers: Courier[];
  officialCredentials?: OfficialCredentialRecord[];
}): TeamDirectoryProfile[] {
  const profiles: TeamDirectoryProfile[] = [];

  const findExisting = (
    canonicalKey: string,
    allEmails: string[],
    allPhones: string[]
  ): TeamDirectoryProfile | undefined => {
    return profiles.find(
      (p) =>
        (canonicalKey && canonicalKey !== 'name::' && p.canonicalKey === canonicalKey) ||
        allEmails.some((em) => p.allEmails.includes(em)) ||
        allPhones.some((ph) =>
          p.allPhones.some(
            (existingPh) =>
              normalizePhoneDigitsKey(existingPh) === normalizePhoneDigitsKey(ph)
          )
        )
    );
  };

  params.staffMembers.forEach((m) => {
    const allEmails = normalizeEmailList(m.email, m.additionalEmails);
    const allPhones = normalizePhoneList(m.phone, m.additionalPhones);
    const canonicalName = resolveCanonicalHolderName({
      name: m.name,
      email: m.email,
      additionalEmails: m.additionalEmails,
      tier: m.role === 'admin' ? 'admin' : 'funcionario',
    });
    const orderedTitles = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      email: m.email,
      additionalEmails: m.additionalEmails,
      jobTitle: m.jobTitle || (m.role === 'admin' ? 'Administrador' : 'Funcionário'),
      additionalJobTitles: m.additionalJobTitles,
      tier: m.role === 'admin' ? 'admin' : 'funcionario',
    });
    const canonicalKey = resolveCanonicalPersonKey({
      name: canonicalName,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
    });

    const existing = findExisting(canonicalKey, allEmails, allPhones);
    if (existing) {
      mergeProfileData(existing, {
        name: canonicalName || m.name,
        allEmails,
        allPhones,
        allJobTitles: orderedTitles.allTitles,
        cpf: m.cpf,
        rg: m.rg,
        cnh: m.cnh,
        plate: m.plate,
        hasCnh: Boolean(m.hasCnh || m.cnh || m.plate),
        loginPasswordEnabled: Boolean(m.loginPasswordEnabled),
        updatedAtMs:
          (m as { updatedAtMs?: number; createdAtMs?: number }).updatedAtMs ||
          (m as { createdAtMs?: number }).createdAtMs ||
          1,
        preferIncomingIfNewer: true,
      });
      return;
    }

    profiles.push({
      key: `staff::${m.uid}`,
      canonicalKey,
      source: 'staff',
      id: m.uid,
      name: canonicalName || m.name,
      jobTitle: orderedTitles.primaryTitle,
      additionalJobTitles: orderedTitles.secondaryTitles,
      allJobTitles: orderedTitles.allTitles,
      role: m.role,
      primaryEmail: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      allEmails,
      primaryPhone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      allPhones,
      cpf: m.cpf || '',
      rg: m.rg || '',
      cnh: m.cnh || '',
      plate: m.plate || '',
      hasCnh: Boolean(
        m.hasCnh ||
          m.cnh ||
          m.plate ||
          orderedTitles.allTitles.some((t) => /entregador|motoboy|motociclista/i.test(t))
      ),
      canOrders: Boolean(m.canOrders),
      canKitchen: Boolean(m.canKitchen),
      canDelivery: Boolean(m.canDelivery),
      canFinance: Boolean(m.canFinance),
      loginPasswordEnabled: Boolean(m.loginPasswordEnabled),
      updatedAtMs:
        (m as { updatedAtMs?: number; createdAtMs?: number }).updatedAtMs ||
        (m as { createdAtMs?: number }).createdAtMs ||
        1,
    });
  });

  params.staffInvites.forEach((inv) => {
    const allEmails = normalizeEmailList(inv.email, inv.additionalEmails);
    const allPhones = normalizePhoneList(inv.phone, inv.additionalPhones);
    const canonicalName = resolveCanonicalHolderName({
      name: inv.name,
      email: inv.email,
      additionalEmails: inv.additionalEmails,
      tier: inv.role === 'admin' ? 'admin' : 'funcionario',
    });
    const orderedTitles = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      email: inv.email,
      additionalEmails: inv.additionalEmails,
      jobTitle: inv.jobTitle || 'Funcionário',
      additionalJobTitles: inv.additionalJobTitles,
      tier: inv.role === 'admin' ? 'admin' : 'funcionario',
    });
    const canonicalKey = resolveCanonicalPersonKey({
      name: canonicalName,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
    });

    const existing = findExisting(canonicalKey, allEmails, allPhones);
    if (existing) {
      mergeProfileData(existing, {
        allEmails,
        allPhones,
        allJobTitles: orderedTitles.allTitles,
      });
      return;
    }

    profiles.push({
      key: `invite::${inv.email.toLowerCase()}`,
      canonicalKey,
      source: 'invite',
      id: inv.email.toLowerCase(),
      name: canonicalName || inv.name,
      jobTitle: orderedTitles.primaryTitle,
      additionalJobTitles: orderedTitles.secondaryTitles,
      allJobTitles: orderedTitles.allTitles,
      role: inv.role,
      primaryEmail: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      allEmails,
      primaryPhone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      allPhones,
      cpf: '',
      rg: '',
      cnh: '',
      plate: '',
      hasCnh: orderedTitles.allTitles.some((t) =>
        /entregador|motoboy|motociclista/i.test(t)
      ),
      canOrders: Boolean(inv.canOrders),
      canKitchen: Boolean(inv.canKitchen),
      canDelivery: Boolean(inv.canDelivery),
      canFinance: Boolean(inv.canFinance),
      loginPasswordEnabled: false,
    });
  });

  params.couriers.forEach((c) => {
    const allEmails = normalizeEmailList(c.email, c.additionalEmails);
    const allPhones = normalizePhoneList(c.phone, c.additionalPhones);
    const canonicalName = resolveCanonicalHolderName({
      name: c.name,
      email: c.email,
      additionalEmails: c.additionalEmails,
      tier: 'entregador',
    });
    const orderedTitles = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      email: c.email,
      additionalEmails: c.additionalEmails,
      jobTitle: c.jobTitle || 'Motociclista',
      additionalJobTitles: c.additionalJobTitles,
      tier: 'entregador',
    });
    const canonicalKey = resolveCanonicalPersonKey({
      name: canonicalName,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
    });

    const existing = findExisting(canonicalKey, allEmails, allPhones);
    if (existing) {
      mergeProfileData(existing, {
        allEmails,
        allPhones,
        allJobTitles: orderedTitles.allTitles,
        cpf: c.cpf,
        rg: c.rg,
        cnh: c.cnh,
        plate: c.plate,
        hasCnh: c.hasCnh !== false,
        loginPasswordEnabled: Boolean(c.loginPasswordEnabled),
      });
      return;
    }

    profiles.push({
      key: `courier::${c.id}`,
      canonicalKey,
      source: 'courier',
      id: c.id,
      name: canonicalName || c.name,
      jobTitle: orderedTitles.primaryTitle,
      additionalJobTitles: orderedTitles.secondaryTitles,
      allJobTitles: orderedTitles.allTitles,
      role: 'funcionario',
      primaryEmail: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      allEmails,
      primaryPhone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      allPhones,
      cpf: c.cpf || '',
      rg: c.rg || '',
      cnh: c.cnh || '',
      plate: c.plate || '',
      hasCnh: c.hasCnh !== false,
      canOrders: false,
      canKitchen: false,
      canDelivery: true,
      canFinance: false,
      loginPasswordEnabled: Boolean(c.loginPasswordEnabled),
    });
  });

  (params.officialCredentials || []).forEach((o) => {
    const allEmails = normalizeEmailList(o.email, o.additionalEmails);
    const allPhones = normalizePhoneList(o.phone, o.additionalPhones);
    const canonicalName = resolveCanonicalHolderName({
      name: o.name,
      email: o.email,
      additionalEmails: o.additionalEmails,
      tier: o.tier,
    });
    const orderedTitles = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      email: o.email,
      additionalEmails: o.additionalEmails,
      jobTitle: o.jobTitle,
      additionalJobTitles: o.additionalJobTitles,
      tier: o.tier,
    });
    const canonicalKey = resolveCanonicalPersonKey({
      name: canonicalName,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
    });

    const existing = findExisting(canonicalKey, allEmails, allPhones);
    if (existing) {
      mergeProfileData(existing, {
        name: canonicalName || o.name,
        allEmails,
        allPhones,
        allJobTitles: orderedTitles.allTitles,
        cpf: o.cpf,
        rg: o.rg,
        cnh: o.cnh,
        plate: o.plate,
        hasCnh: Boolean(o.hasCnh || o.isCourier || o.cnh),
        updatedAtMs: o.updatedAtMs || 0,
        preferIncomingIfNewer: Boolean(o.updatedAtMs && o.updatedAtMs > 0),
      });
      return;
    }

    profiles.push({
      key: `official::${o.id}`,
      canonicalKey,
      source: 'official',
      id: o.id,
      name: canonicalName || o.name,
      jobTitle: orderedTitles.primaryTitle,
      additionalJobTitles: orderedTitles.secondaryTitles,
      allJobTitles: orderedTitles.allTitles,
      role: o.tier === 'admin' || o.tier === 'desenvolvedor' ? 'admin' : 'funcionario',
      primaryEmail: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      allEmails,
      primaryPhone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      allPhones,
      cpf: o.cpf || '',
      rg: o.rg || '',
      cnh: o.cnh || '',
      plate: o.plate || '',
      hasCnh: Boolean(o.hasCnh || o.isCourier || o.cnh),
      canOrders: o.tier === 'admin' || o.tier === 'desenvolvedor',
      canKitchen: o.tier === 'admin' || o.tier === 'desenvolvedor',
      canDelivery: o.isCourier || o.tier === 'admin' || o.tier === 'desenvolvedor',
      canFinance: o.tier === 'admin' || o.tier === 'desenvolvedor',
      loginPasswordEnabled: false,
      updatedAtMs: o.updatedAtMs || 0,
    });
  });

  return profiles.sort((a, b) => {
    const rankA = resolvePersonHierarchyRank({
      name: a.name,
      email: a.primaryEmail,
      additionalEmails: a.additionalEmails,
      role: a.role,
      jobTitle: a.jobTitle,
      additionalJobTitles: a.additionalJobTitles,
      isCourier: a.source === 'courier' || a.canDelivery,
    });
    const rankB = resolvePersonHierarchyRank({
      name: b.name,
      email: b.primaryEmail,
      additionalEmails: b.additionalEmails,
      role: b.role,
      jobTitle: b.jobTitle,
      additionalJobTitles: b.additionalJobTitles,
      isCourier: b.source === 'courier' || b.canDelivery,
    });
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
  });
}

export interface TeamMatchSuggestion {
  profile: TeamDirectoryProfile;
  reason: string;
  isExactDuplicate: boolean;
  score: number;
}

export function findTeamProfileSuggestions(
  input: {
    name?: string;
    email?: string;
    phone?: string;
    jobTitle?: string;
    docValue?: string;
    excludeKey?: string;
  },
  directory: TeamDirectoryProfile[]
): TeamMatchSuggestion[] {
  const qName = normalizeTextKey(input.name);
  const qEmail = (input.email || '').trim().toLowerCase();
  const qPhoneDigits = normalizePhoneDigitsKey(input.phone);
  const qJob = normalizeTextKey(input.jobTitle);
  const qDocDigits = (input.docValue || '').replace(/\D/g, '');
  const qCanonical = resolveCanonicalPersonKey({
    name: input.name,
    email: qEmail || undefined,
  });

  const hasMeaningfulInput =
    qName.length >= 2 ||
    qEmail.length >= 3 ||
    qPhoneDigits.length >= 6 ||
    qDocDigits.length >= 6;

  const matches: TeamMatchSuggestion[] = [];

  for (const profile of directory) {
    if (input.excludeKey && profile.key === input.excludeKey) continue;

    let score = 0;
    let isExactDuplicate = false;
    const reasons: string[] = [];

    if (
      qCanonical.startsWith('canonical::') &&
      profile.canonicalKey === qCanonical
    ) {
      score += 140;
      isExactDuplicate = true;
      reasons.push('mesma pessoa unificada');
    }

    if (qEmail && profile.allEmails.some((em) => em === qEmail)) {
      score += 120;
      isExactDuplicate = true;
      reasons.push('mesmo e-mail');
    } else if (qEmail.length >= 3 && profile.allEmails.some((em) => em.includes(qEmail))) {
      score += 45;
      reasons.push('e-mail parecido');
    }

    if (
      qPhoneDigits.length >= 8 &&
      profile.allPhones.some((ph) => normalizePhoneDigitsKey(ph) === qPhoneDigits)
    ) {
      score += 120;
      isExactDuplicate = true;
      reasons.push('mesmo celular');
    } else if (
      qPhoneDigits.length >= 6 &&
      profile.allPhones.some((ph) => normalizePhoneDigitsKey(ph).includes(qPhoneDigits))
    ) {
      score += 45;
      reasons.push('celular parecido');
    }

    if (qDocDigits.length >= 6) {
      const pCpf = profile.cpf.replace(/\D/g, '');
      const pRg = profile.rg.replace(/\D/g, '');
      const pCnh = profile.cnh.replace(/\D/g, '');
      if (
        (pCpf && pCpf === qDocDigits) ||
        (pRg && pRg === qDocDigits) ||
        (pCnh && pCnh === qDocDigits)
      ) {
        score += 130;
        isExactDuplicate = true;
        reasons.push('mesmo documento');
      }
    }

    const pName = normalizeTextKey(profile.name);
    if (qName.length >= 2) {
      if (pName === qName) {
        score += 100;
        isExactDuplicate = true;
        reasons.push('mesmo nome');
      } else if (pName.includes(qName) || (qName.length >= 4 && qName.includes(pName))) {
        score += 55;
        reasons.push('nome reconhecido');
      }
    }

    if (!hasMeaningfulInput && qJob.length >= 3) {
      const hasMatchingJob = profile.allJobTitles.some((jt) => {
        const nj = normalizeTextKey(jt);
        return nj === qJob || nj.includes(qJob);
      });
      if (hasMatchingJob) {
        score += 20;
        reasons.push(`função ${profile.jobTitle}`);
      }
    }

    if (score > 0) {
      matches.push({
        profile,
        reason: reasons.join(' · '),
        isExactDuplicate,
        score,
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 4);
}

/**
 * Non-secret device account hints saved locally for 1-tap selection on shared devices.
 * Passwords are NEVER stored here — they are delegated exclusively to the browser/OS
 * Password Manager via standard autocomplete + Credential Management API.
 */
export interface DeviceSavedStaffAccount {
  id: string;
  name: string;
  jobTitle: string;
  primaryIdentifier: string;
  emails: string[];
  phones: string[];
  role: StaffRole;
  lastUsedAtMs: number;
}

function healSavedDeveloperDeviceAccount(
  item: DeviceSavedStaffAccount
): { account: DeviceSavedStaffAccount; changed: boolean } {
  const candidates = [item.primaryIdentifier, ...(Array.isArray(item.emails) ? item.emails : [])]
    .map((v) => String(v || '').trim().toLowerCase())
    .filter((v) => v.includes('@'));
  const devEmail = candidates.find((email) => isAuthorizedDeveloperEmail(email));
  if (!devEmail) {
    return { account: item, changed: false };
  }
  const needsHeal =
    item.id === 'owner-session' ||
    /walter\s+lopes/i.test(item.name || '') ||
    /^diretor$/i.test((item.jobTitle || '').trim());
  if (!needsHeal) {
    return { account: item, changed: false };
  }
  return {
    changed: true,
    account: {
      ...item,
      id: item.id === 'owner-session' ? `dev-${devEmail}` : item.id,
      name: DEVELOPER_NAME,
      jobTitle: 'Arquiteto de Produtos e Serviços',
      primaryIdentifier: devEmail,
      emails: normalizeEmailList(devEmail, item.emails),
    },
  };
}

export function readDeviceSavedStaffAccounts(): DeviceSavedStaffAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEVICE_SAVED_STAFF_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    let mutated = false;
    const list = parsed
      .filter(
        (item): item is DeviceSavedStaffAccount =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as DeviceSavedStaffAccount).primaryIdentifier === 'string' &&
          typeof (item as DeviceSavedStaffAccount).name === 'string'
      )
      .map((item) => {
        const res = healSavedDeveloperDeviceAccount(item);
        if (res.changed) mutated = true;
        return res.account;
      })
      .sort((a, b) => (b.lastUsedAtMs || 0) - (a.lastUsedAtMs || 0))
      .slice(0, 12);
    if (mutated) {
      try {
        window.localStorage.setItem(DEVICE_SAVED_STAFF_KEY, JSON.stringify(list));
      } catch {
        // Ignore storage quota errors
      }
    }
    return list;
  } catch {
    return [];
  }
}

export function rememberDeviceStaffAccount(
  account: Omit<DeviceSavedStaffAccount, 'lastUsedAtMs'>
): DeviceSavedStaffAccount[] {
  if (typeof window === 'undefined') return [];
  const healed = healSavedDeveloperDeviceAccount({
    ...account,
    lastUsedAtMs: Date.now(),
  }).account;
  const existing = readDeviceSavedStaffAccounts();
  const normId = normalizeTextKey(healed.primaryIdentifier);
  const normName = normalizeTextKey(healed.name);
  const filtered = existing.filter(
    (item) =>
      item.id !== healed.id &&
      normalizeTextKey(item.primaryIdentifier) !== normId &&
      normalizeTextKey(item.name) !== normName
  );
  const updated: DeviceSavedStaffAccount[] = [
    {
      ...healed,
      emails: normalizeEmailList(healed.emails[0], healed.emails.slice(1)),
      phones: normalizePhoneList(healed.phones[0], healed.phones.slice(1)),
      lastUsedAtMs: Date.now(),
    },
    ...filtered,
  ].slice(0, 12);
  try {
    window.localStorage.setItem(DEVICE_SAVED_STAFF_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function forgetDeviceStaffAccount(accountId: string): DeviceSavedStaffAccount[] {
  if (typeof window === 'undefined') return [];
  const updated = readDeviceSavedStaffAccounts().filter((a) => a.id !== accountId);
  try {
    window.localStorage.setItem(DEVICE_SAVED_STAFF_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

/**
 * Safely prompts the device/browser native encrypted Password Manager to remember
 * the staff login identifier + password (never writing plaintext passwords to localStorage).
 */
export async function tryStoreBrowserPasswordCredential(params: {
  id: string;
  password: string;
  name?: string;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const win = window as unknown as {
      PasswordCredential?: new (data: {
        id: string;
        password: string;
        name?: string;
      }) => Credential;
    };
    if (
      win.PasswordCredential &&
      navigator.credentials &&
      typeof navigator.credentials.store === 'function'
    ) {
      const cred = new win.PasswordCredential({
        id: params.id,
        password: params.password,
        name: params.name,
      });
      await navigator.credentials.store(cred);
    }
  } catch {
    // Browser doesn't support Credential Management API or user declined
  }
}

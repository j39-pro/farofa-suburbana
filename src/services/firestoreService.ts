import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  reconnectFirestoreNetwork,
} from '../firebase';
import {
  normalizeCouponCode,
  sanitizePromoCouponsList,
} from '../utils/promoCoupons';
import {
  sanitizePersistedPublicAppUrl,
  validateOfficialAppLink,
} from '../utils/appRoutes';
import {
  CommunityWinnerShowcase,
  CompletedOrder,
  Courier,
  CourierStatus,
  CustomerProfile,
  DeliveryBenefitToken,
  DeliveryFeeAuditLog,
  DeliveryFeeOverride,
  DeliveryLocation,
  DeliveryZone,
  DeveloperCredentialRecord,
  DeveloperRuntimeConfig,
  DeveloperVaultCategory,
  DeveloperVaultEntry,
  DishSuggestion,
  DishSuggestionStatus,
  FeeAuditAction,
  FinancialEntry,
  MenuItemRecord,
  OfficialCredentialRecord,
  OrderWorkflowStatus,
  PratoDiaLibraryItem,
  PratoDiaSchedule,
  SharedDeliveryBatchRecord,
  SharedDeliveryBatchStatus,
  SharedDeliveryConfig,
  SharedDeliveryFeeMode,
  SiteCmsConfig,
  StaffInvite,
  StaffMember,
  StoreSettings,
  SupplyCategory,
  SupplyItem,
  TeamNotice,
  TeamNoticeCategory,
} from '../types/order';
import {
  normalizeSharedBatchCode,
  sanitizeSharedDeliveryConfig,
} from '../utils/sharedDelivery';
import { buildSeedSupplyItems } from '../data/suppliesCatalog';
import {
  DishCostSnapshot,
  normalizeDishCostName,
  syncCloudDishCostSnapshots,
} from '../utils/dishCostSnapshots';
import {
  DEFAULT_DEVELOPER_RUNTIME_CONFIG,
  isAuthorizedDeveloperEmail,
} from '../data/developer';
import {
  isLegacyOrEmptyBeverageImage,
  resolveBeverageImage,
  resolveGenericBeverageName,
} from '../data/beverageImages';
import {
  buildSeedMenuItems,
  DEFAULT_COURIERS,
  DEFAULT_DELIVERY_ZONES,
  DEFAULT_STAFF_JOB_TITLES,
  DEFAULT_STAFF_MEMBERS,
  DEFAULT_STORE_SETTINGS,
  getTodayDateKey,
  normalizeWhatsappDigitsForWaMe,
  OWNER_DEFAULT_PHONE,
  OWNER_PRIMARY_EMAIL,
} from '../data/catalog';
import { DEFAULT_SITE_CMS, mergeSiteCms } from '../data/siteCms';
import {
  buildSeedDeliveryLocations,
  buildSeedDeliveryZones,
  canonicalLocationKey,
  computeEffectiveFee,
  findDuplicateLocation,
  findDuplicateNeighborhood,
  isOfficialLocation,
  isOfficialNeighborhood,
  LEGACY_OBSOLETE_LOCATION_IDS,
  LEGACY_RENAMED_LOCATION_ID_MAP,
  slugifyAscii,
} from '../data/deliveryCatalog';
import {
  buildBenefitTokenLabel,
  computeDeliveryBenefitTokenHash,
  normalizeBenefitPhoneDigits,
} from '../utils/deliveryBenefits';
import type { ImportedDeliveryRow } from '../data/deliverySpreadsheet';
import {
  clearAllPendingOps,
  clearLocalSnapshots,
  enqueuePendingOp,
  getPendingOps,
  loadLocalSnapshot,
  loadLocalSnapshotWithMeta,
  removePendingOp,
  saveLocalSnapshot,
  updatePendingOp,
} from './offlineDb';
import { clearWorkboxOrdersCache } from '../utils/workboxDataCache';
import { StockShift } from '../utils/shiftStock';
import { isSundayInRio } from '../utils/sundaySchedule';
import {
  isPermanentPermissionError,
  translateAppErrorToPortuguese,
} from '../utils/errorTranslator';
import {
  normalizeEmailList,
  normalizePhoneDigitsKey,
  normalizePhoneList,
} from '../utils/staffDirectoryMatch';
import {
  JULIO_CANONICAL_TITLES,
  OFFICIAL_DIRECTOR_NAME,
  OFFICIAL_JULIO_NAME,
  WALTER_CANONICAL_TITLES,
  normalizeJobTitleList,
} from '../utils/credentialCnhDefaults';

function isTransientOfflineError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  );
}

function extractExtraEmails(
  primary?: string | null,
  extras?: string[] | null
): string[] {
  const primaryNorm = (primary || '').trim().toLowerCase();
  return normalizeEmailList(primary, extras)
    .filter((em) => em !== primaryNorm)
    .slice(0, 6);
}

function extractExtraPhones(
  primary?: string | null,
  extras?: string[] | null
): string[] {
  const primaryDigits = normalizePhoneDigitsKey(primary);
  return normalizePhoneList(primary, extras)
    .filter((ph) => !primaryDigits || normalizePhoneDigitsKey(ph) !== primaryDigits)
    .slice(0, 6);
}

function extractExtraJobTitles(
  primary?: string | null,
  extras?: string[] | null
): string[] {
  const ordered = normalizeJobTitleList(primary, extras);
  const hasPrimary = Boolean((primary || '').trim());
  return (hasPrimary ? ordered.slice(1) : ordered).slice(0, 6);
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export function workflowToOrderStatus(wf: OrderWorkflowStatus): {
  status: 'em_aberto' | 'finalizado';
  label: string;
} {
  switch (wf) {
    case 'recebido':
      return { status: 'em_aberto', label: 'Pedido Recebido' };
    case 'em_preparo':
      return { status: 'em_aberto', label: 'Em Preparo na Cozinha' };
    case 'pronto':
      return { status: 'em_aberto', label: 'Pronto p/ Retirada ou Entrega' };
    case 'saiu_entrega':
      return { status: 'em_aberto', label: 'Saiu para Entrega' };
    case 'entregue':
      return { status: 'finalizado', label: 'Entregue / Finalizado' };
    case 'cancelado':
      return { status: 'finalizado', label: 'Cancelado' };
  }
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

// --- Public / Storefront Subscriptions ---
export function subscribeStoreSettings(
  onData: (settings: StoreSettings) => void
): () => void {
  const path = 'store_settings/main';
  return onSnapshot(
    doc(db, 'store_settings', 'main'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<StoreSettings>;
        const existingOwnerEmails = Array.isArray(d.ownerEmails)
          ? d.ownerEmails.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean)
          : [];
        const mergedOwnerEmails = Array.from(
          new Set([OWNER_PRIMARY_EMAIL, ...existingOwnerEmails, BOOTSTRAP_ADMIN_EMAIL.toLowerCase()])
        );
        const rawJobTitles = Array.isArray(d.staffJobTitles)
          ? d.staffJobTitles
              .map((t) => String(t || '').trim().slice(0, 80))
              .filter(Boolean)
          : [];
        const normalizedJobTitles =
          rawJobTitles.length > 0
            ? Array.from(new Set(rawJobTitles)).slice(0, 40)
            : DEFAULT_STAFF_JOB_TITLES;
        const merged: StoreSettings = {
          ...DEFAULT_STORE_SETTINGS,
          ...d,
          whatsappDigits: normalizeWhatsappDigitsForWaMe(
            d.whatsappDigits,
            d.whatsapp || DEFAULT_STORE_SETTINGS.whatsappDigits
          ),
          ownerPhone: d.ownerPhone || OWNER_DEFAULT_PHONE,
          ownerEmails: mergedOwnerEmails,
          staffJobTitles: normalizedJobTitles,
          pixEnabled: d.pixEnabled !== false,
          blockScreenCapture: d.blockScreenCapture === true,
          publicAppUrl: sanitizePersistedPublicAppUrl(
            typeof d.publicAppUrl === 'string' ? d.publicAppUrl : ''
          ),
          promoCoupons: sanitizePromoCouponsList(d.promoCoupons),
          sharedDeliveryConfig: sanitizeSharedDeliveryConfig(d.sharedDeliveryConfig),
        };
        saveLocalSnapshot('store_settings', merged);
        onData(merged);
      } else {
        onData({
          ...DEFAULT_STORE_SETTINGS,
          sharedDeliveryConfig: sanitizeSharedDeliveryConfig(
            DEFAULT_STORE_SETTINGS.sharedDeliveryConfig
          ),
        });
      }
    },
    (err) => {
      console.warn('Erro ao ler store_settings:', err);
    }
  );
}

const LEGACY_BEVERAGE_PRICE_BY_ID: Record<string, number> = {
  'bebida-coca-cola-350ml': 6,
  'bebida-coca-cola-zero-350ml': 6,
  'bebida-guarana-350ml': 6,
  'bebida-sprite-350ml': 6,
  'bebida-fanta-laranja-350ml': 6,
  'bebida-fanta-uva-350ml': 6,
  'bebida-coca-cola-2l': 14,
  'bebida-guarana-2l': 12,
  'bebida-suco-laranja-500ml': 8,
  'bebida-suco-maracuja-500ml': 8,
  'bebida-agua-sem-gas-500ml': 3,
  'bebida-guaravita-290ml': 2.5,
  'bebida-guaraviton-500ml': 5,
};

function resolveUpdatedBeveragePrice(item: {
  id: string;
  name?: string;
  subCategory?: string;
}): number | null {
  const key = `${item.id} ${item.subCategory || ''} ${item.name || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (key.includes('guaraviton')) return 6.0;
  if (key.includes('guaravita')) return 3.0;
  if (key.includes('agua')) return 2.0;
  if (item.subCategory === 'sucos-500ml' || key.includes('suco')) return 9.0;
  if (
    item.subCategory === 'garrafas-2l' ||
    key.includes('2l') ||
    key.includes('2 litro') ||
    key.includes('2-litro')
  ) {
    return key.includes('coca') ? 15.0 : 13.0;
  }
  if (
    item.subCategory === 'latas-350ml' ||
    key.includes('lata') ||
    key.includes('350ml') ||
    key.includes('350 ml')
  ) {
    return 7.0;
  }
  return null;
}

function hasLegacyBeveragePriceTable(
  items: Array<{ id: string; price?: unknown }>
): boolean {
  let legacyHits = 0;
  for (const item of items) {
    const legacyPrice = LEGACY_BEVERAGE_PRICE_BY_ID[item.id];
    if (
      typeof legacyPrice === 'number' &&
      typeof item.price === 'number' &&
      Math.abs(item.price - legacyPrice) < 0.001
    ) {
      legacyHits += 1;
    }
  }
  return legacyHits >= 5;
}

function normalizeLoadedMenuItem(
  raw: MenuItemRecord,
  applyLegacyBeveragePriceSync = false
): MenuItemRecord {
  if (
    raw.id === 'prato-do-dia' &&
    raw.active !== false &&
    raw.quantity === 0 &&
    raw.lunchDailyLimit == null &&
    raw.image === '/assets/cropped/prato_dia_carne_assada.webp?v=1'
  ) {
    return {
      ...raw,
      quantity: 50,
      lunchDailyLimit: 50,
    };
  }
  if (raw.category !== 'bebida') return raw;
  const resolvedName = resolveGenericBeverageName(raw.id, raw.name);
  const resolvedImage = resolveBeverageImage(
    raw.id,
    raw.subCategory,
    raw.image,
    resolvedName
  );
  const updatedPrice = applyLegacyBeveragePriceSync
    ? resolveUpdatedBeveragePrice({
        id: raw.id,
        name: resolvedName,
        subCategory: raw.subCategory,
      })
    : null;
  const nextPrice = updatedPrice !== null ? updatedPrice : raw.price;
  if (
    resolvedName === raw.name &&
    resolvedImage === raw.image &&
    nextPrice === raw.price
  ) {
    return raw;
  }
  return {
    ...raw,
    name: resolvedName,
    image: resolvedImage,
    price: nextPrice,
  };
}

export function normalizeLoadedMenuItemsList(
  rawItems: MenuItemRecord[]
): MenuItemRecord[] {
  const applyPriceSync = hasLegacyBeveragePriceTable(rawItems);
  const normalized = rawItems.map((item) =>
    normalizeLoadedMenuItem(item, applyPriceSync)
  );
  if (!applyPriceSync) {
    return normalized;
  }
  const existingIds = new Set(normalized.map((item) => item.id));
  const missing2LFlavors = buildSeedMenuItems().filter(
    (seed) =>
      seed.category === 'bebida' &&
      seed.subCategory === 'garrafas-2l' &&
      !existingIds.has(seed.id)
  );
  return missing2LFlavors.length > 0
    ? [...normalized, ...missing2LFlavors].sort(
        (a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)
      )
    : normalized;
}

export function subscribeMenuItems(
  onData: (items: MenuItemRecord[]) => void
): () => void {
  const path = 'menu_items';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (!snap.empty) {
        const list = normalizeLoadedMenuItemsList(
          snap.docs.map((d) => d.data() as MenuItemRecord)
        );
        saveLocalSnapshot('menu_items', list);
        onData(list);
      } else {
        onData(buildSeedMenuItems());
      }
    },
    (err) => {
      console.warn('Erro ao ler menu_items:', err);
    }
  );
}

function sanitizeDeliveryLocationSubSectors(raw?: string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const clean = String(item || '').trim().slice(0, 80);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 30) break;
  }
  return out;
}

function mergeOfficialZonesFallback(loadedZones: DeliveryZone[]): DeliveryZone[] {
  const seedZones = buildSeedDeliveryZones();
  const byId = new Map<string, DeliveryZone>();
  for (const z of loadedZones) {
    byId.set(z.id, z);
  }
  for (const seed of seedZones) {
    const existing = byId.get(seed.id);
    if (!existing) {
      byId.set(seed.id, seed);
    } else if (
      Number(existing.fee || 0) === 0 &&
      Number(seed.fee || 0) > 0 &&
      !existing.updatedByUid
    ) {
      byId.set(seed.id, { ...existing, fee: seed.fee });
    }
  }
  return Array.from(byId.values()).sort((a, b) =>
    a.neighborhood.localeCompare(b.neighborhood, 'pt-BR', {
      numeric: true,
      sensitivity: 'base',
    })
  );
}

function mergeOfficialLocationsFallback(
  loadedLocations: DeliveryLocation[]
): DeliveryLocation[] {
  const seedLocs = buildSeedDeliveryLocations();
  const byId = new Map<string, DeliveryLocation>();
  const canonicalKeys = new Set<string>();

  for (const loc of loadedLocations) {
    if (LEGACY_OBSOLETE_LOCATION_IDS.has(loc.id)) continue;
    byId.set(loc.id, loc);
    canonicalKeys.add(`${loc.zoneId}::${canonicalLocationKey(loc.name, loc.locationType)}`);
  }

  for (const seed of seedLocs) {
    const existing = byId.get(seed.id);
    const key = `${seed.zoneId}::${canonicalLocationKey(seed.name, seed.locationType)}`;
    if (!existing) {
      if (!canonicalKeys.has(key)) {
        byId.set(seed.id, seed);
        canonicalKeys.add(key);
      }
    } else {
      let patched = existing;
      if (
        !seed.usesZoneDefaultFee &&
        typeof seed.individualFee === 'number' &&
        existing.usesZoneDefaultFee &&
        existing.individualFee == null &&
        Number(existing.effectiveFee || 0) === 0
      ) {
        patched = {
          ...patched,
          usesZoneDefaultFee: false,
          individualFee: seed.individualFee,
          effectiveFee: seed.individualFee,
        };
      }
      const mergeUniqueStrings = (
        existingList: string[] | undefined,
        seedList: string[] | undefined,
        maxItems: number
      ): string[] | undefined => {
        if ((!existingList || existingList.length === 0) && (!seedList || seedList.length === 0)) {
          return existingList;
        }
        const seen = new Set<string>();
        const merged: string[] = [];
        for (const item of [...(existingList || []), ...(seedList || [])]) {
          const clean = String(item || '').trim();
          if (!clean) continue;
          const k = clean.toLowerCase();
          if (seen.has(k)) continue;
          seen.add(k);
          merged.push(clean);
          if (merged.length >= maxItems) break;
        }
        return merged.length > 0 ? merged : undefined;
      };

      const mergedSubSectors = mergeUniqueStrings(patched.subSectors, seed.subSectors, 30);
      const mergedCeps = mergeUniqueStrings(patched.ceps, seed.ceps, 10);
      const mergedAliases = mergeUniqueStrings(patched.aliases, seed.aliases, 30);

      if (
        (!patched.classification && seed.classification) ||
        (!patched.subClassification && seed.subClassification) ||
        (mergedSubSectors && mergedSubSectors.length !== (patched.subSectors?.length || 0)) ||
        (mergedCeps && mergedCeps.length !== (patched.ceps?.length || 0)) ||
        (mergedAliases && mergedAliases.length !== (patched.aliases?.length || 0)) ||
        (!patched.defaultNumber && seed.defaultNumber) ||
        (!patched.complexStructure && seed.complexStructure)
      ) {
        patched = {
          ...patched,
          classification: patched.classification || seed.classification,
          subClassification: patched.subClassification || seed.subClassification,
          ...(mergedSubSectors ? { subSectors: mergedSubSectors } : {}),
          ...(mergedCeps ? { ceps: mergedCeps } : {}),
          ...(mergedAliases ? { aliases: mergedAliases } : {}),
          defaultNumber: patched.defaultNumber || seed.defaultNumber,
          complexStructure: patched.complexStructure || seed.complexStructure,
        };
      }
      byId.set(seed.id, patched);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const byName = a.name.localeCompare(b.name, 'pt-BR', {
      numeric: true,
      sensitivity: 'base',
    });
    if (byName !== 0) return byName;
    return a.neighborhood.localeCompare(b.neighborhood, 'pt-BR', {
      numeric: true,
      sensitivity: 'base',
    });
  });
}

export function subscribeDeliveryZones(
  onData: (zones: DeliveryZone[]) => void
): () => void {
  const path = 'delivery_zones';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      if (!snap.empty) {
        const rawList = snap.docs.map((d) => {
          const raw = d.data() as DeliveryZone & { updatedAt?: unknown };
          return {
            ...raw,
            id: raw.id || d.id,
            updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
          };
        });
        const list = mergeOfficialZonesFallback(rawList);
        saveLocalSnapshot('delivery_zones', list);
        onData(list);
      } else {
        onData(buildSeedDeliveryZones());
      }
    },
    (err) => {
      console.warn('Erro ao ler delivery_zones:', err);
    }
  );
}

export function subscribeDeliveryLocations(
  onData: (locations: DeliveryLocation[]) => void
): () => void {
  const path = 'delivery_locations';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      if (!snap.empty) {
        const rawList = snap.docs.map((d) => {
          const raw = d.data() as DeliveryLocation & { updatedAt?: unknown };
          return {
            ...raw,
            id: raw.id || d.id,
            updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
          };
        });
        const list = mergeOfficialLocationsFallback(rawList);
        saveLocalSnapshot('delivery_locations', list);
        onData(list);
      } else {
        onData(buildSeedDeliveryLocations());
      }
    },
    (err) => {
      console.warn('Erro ao ler delivery_locations:', err);
    }
  );
}

// --- High-Scale Public Storefront TTL Cache (Memory + IndexedDB) ---
// Cuts ~80% of daily Firestore reads at 270+ meals/day while keeping Management Portal 100% real-time.
interface MemoryCacheEntry<T> {
  data: T;
  fetchedAtMs: number;
}

const publicMemoryCache = new Map<string, MemoryCacheEntry<unknown>>();
const publicInFlight = new Map<string, Promise<unknown>>();

const MENU_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes (memory + IndexedDB TTL cache per session)
const ZONES_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes (lazy on-demand for 11 zones + 163 streets)
const CMS_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function invalidatePublicReadCache(keys?: string[]): void {
  if (!keys || keys.length === 0) {
    publicMemoryCache.clear();
    return;
  }
  keys.forEach((k) => publicMemoryCache.delete(k));
}

async function fetchWithTtlCache<T>(
  cacheKey: string,
  ttlMs: number,
  loader: () => Promise<T>,
  force = false
): Promise<T> {
  const now = Date.now();
  if (!force) {
    const mem = publicMemoryCache.get(cacheKey) as MemoryCacheEntry<T> | undefined;
    if (mem && now - mem.fetchedAtMs < ttlMs) {
      return mem.data;
    }
    const idb = await loadLocalSnapshotWithMeta<T>(cacheKey);
    if (idb && idb.updatedAtMs > 0 && now - idb.updatedAtMs < ttlMs) {
      publicMemoryCache.set(cacheKey, { data: idb.data, fetchedAtMs: idb.updatedAtMs });
      return idb.data;
    }
  }

  const existing = publicInFlight.get(cacheKey) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = loader()
    .then((fresh) => {
      publicMemoryCache.set(cacheKey, { data: fresh, fetchedAtMs: Date.now() });
      void saveLocalSnapshot(cacheKey, fresh);
      return fresh;
    })
    .finally(() => {
      publicInFlight.delete(cacheKey);
    });

  publicInFlight.set(cacheKey, promise);
  return promise;
}

export async function fetchMenuItemsCached(force = false): Promise<MenuItemRecord[]> {
  return fetchWithTtlCache<MenuItemRecord[]>(
    'menu_items',
    MENU_CACHE_TTL_MS,
    async () => {
      const q = query(collection(db, 'menu_items'), orderBy('sortOrder', 'asc'));
      const snap = await getDocs(q);
      if (snap.empty) return buildSeedMenuItems();
      return normalizeLoadedMenuItemsList(
        snap.docs.map((d) => d.data() as MenuItemRecord)
      );
    },
    force
  );
}

export async function fetchDeliveryZonesCached(force = false): Promise<DeliveryZone[]> {
  return fetchWithTtlCache<DeliveryZone[]>(
    'delivery_zones',
    ZONES_CACHE_TTL_MS,
    async () => {
      const snap = await getDocs(collection(db, 'delivery_zones'));
      if (snap.empty) return buildSeedDeliveryZones();
      const rawList = snap.docs.map((d) => {
        const raw = d.data() as DeliveryZone & { updatedAt?: unknown };
        return {
          ...raw,
          id: raw.id || d.id,
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
      });
      return mergeOfficialZonesFallback(rawList);
    },
    force
  );
}

export async function fetchDeliveryLocationsCached(
  force = false
): Promise<DeliveryLocation[]> {
  return fetchWithTtlCache<DeliveryLocation[]>(
    'delivery_locations',
    ZONES_CACHE_TTL_MS,
    async () => {
      const snap = await getDocs(collection(db, 'delivery_locations'));
      if (snap.empty) return buildSeedDeliveryLocations();
      const rawList = snap.docs.map((d) => {
        const raw = d.data() as DeliveryLocation & { updatedAt?: unknown };
        return {
          ...raw,
          id: raw.id || d.id,
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
      });
      return mergeOfficialLocationsFallback(rawList);
    },
    force
  );
}

export async function fetchPratoDiaSchedulesCached(
  force = false
): Promise<PratoDiaSchedule[]> {
  return fetchWithTtlCache<PratoDiaSchedule[]>(
    'prato_dia_schedules',
    CMS_CACHE_TTL_MS,
    async () => {
      const q = query(collection(db, 'prato_dia_schedules'), orderBy('sortOrder', 'asc'));
      const snap = await getDocs(q);
      if (snap.empty) {
        return wasDefaultFridayFeijoadaDeleted() ? [] : [DEFAULT_FRIDAY_FEIJOADA_SCHEDULE];
      }
      const list = snap.docs.map((d) => {
        const raw = d.data() as PratoDiaSchedule & { updatedAt?: unknown };
        return {
          ...raw,
          id: raw.id || d.id,
          image: normalizeFeijoadaPhotoVersion(raw.image),
          daysOfWeek: Array.isArray(raw.daysOfWeek) ? raw.daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
      });
      const hasFridayFeijoada = list.some(
        (s) => s.id === DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id || /feijoada/i.test(s.title || '')
      );
      return !hasFridayFeijoada && !wasDefaultFridayFeijoadaDeleted()
        ? [...list, DEFAULT_FRIDAY_FEIJOADA_SCHEDULE]
        : list;
    },
    force
  );
}

export async function fetchSiteCmsCached(force = false): Promise<SiteCmsConfig> {
  return fetchWithTtlCache<SiteCmsConfig>(
    'site_cms',
    CMS_CACHE_TTL_MS,
    async () => {
      const snap = await getDoc(doc(db, 'site_cms', 'main'));
      if (!snap.exists()) return DEFAULT_SITE_CMS;
      return mergeSiteCms(snap.data() as Partial<SiteCmsConfig>);
    },
    force
  );
}

function hasVerifiedFirebaseAuth(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

export function subscribeDeliveryFeeLogs(
  onData: (logs: DeliveryFeeAuditLog[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const path = 'delivery_fee_logs';
  const q = query(collection(db, path), orderBy('changedAt', 'desc'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const list: DeliveryFeeAuditLog[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          targetType: (raw.targetType as 'bairro' | 'local' | 'lote') || 'local',
          targetId: String(raw.targetId || ''),
          targetName: String(raw.targetName || ''),
          neighborhood: String(raw.neighborhood || ''),
          action: (raw.action as FeeAuditAction) || 'edicao_local',
          previousFee:
            raw.previousFee === null || raw.previousFee === undefined
              ? null
              : Number(raw.previousFee),
          newFee: Number(raw.newFee || 0),
          previousRule: raw.previousRule,
          newRule: raw.newRule,
          affectedLocationsCount:
            typeof raw.affectedLocationsCount === 'number'
              ? raw.affectedLocationsCount
              : undefined,
          note: raw.note ? String(raw.note) : '',
          changedByUid: String(raw.changedByUid || ''),
          changedByName: String(raw.changedByName || 'Administrador'),
          changedByEmail: String(raw.changedByEmail || ''),
          changedAtMs: toMillis(raw.changedAt),
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler delivery_fee_logs:', err);
    }
  );
}

// --- Staff / RBAC Resolution & Auto-Seed ---
export async function resolveStaffProfile(user: User): Promise<StaffMember | null> {
  if (!user.email || !user.emailVerified) return null;

  const emailLower = user.email.toLowerCase();
  const isPrimaryOwner = emailLower === OWNER_PRIMARY_EMAIL.toLowerCase();
  const isJ9Developer = isAuthorizedDeveloperEmail(emailLower);
  const isBootstrap = emailLower === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  let isOwnerBySettings = false;

  if (!isPrimaryOwner && !isJ9Developer && !isBootstrap) {
    try {
      const settingsSnap = await getDoc(doc(db, 'store_settings', 'main'));
      if (settingsSnap.exists()) {
        const settingsData = settingsSnap.data() as { ownerEmails?: unknown };
        if (Array.isArray(settingsData.ownerEmails)) {
          isOwnerBySettings = settingsData.ownerEmails.some(
            (e) => typeof e === 'string' && e.trim().toLowerCase() === emailLower
          );
        }
      }
    } catch {
      // ignore if store_settings unreadable
    }
  }

  if (isPrimaryOwner || isJ9Developer || isBootstrap || isOwnerBySettings) {
    const resolvedTitle = isPrimaryOwner || isOwnerBySettings
      ? WALTER_CANONICAL_TITLES[0]
      : isJ9Developer
      ? JULIO_CANONICAL_TITLES[0]
      : 'Administrador';
    const resolvedExtraTitles = isPrimaryOwner || isOwnerBySettings
      ? [...WALTER_CANONICAL_TITLES.slice(1)]
      : isJ9Developer
      ? [...JULIO_CANONICAL_TITLES.slice(1)]
      : [];
    const resolvedDefaultName = isPrimaryOwner
      ? OFFICIAL_DIRECTOR_NAME
      : isJ9Developer
      ? OFFICIAL_JULIO_NAME
      : user.displayName || resolvedTitle;
    const adminProfile: StaffMember = {
      uid: user.uid,
      email: emailLower,
      name: resolvedDefaultName,
      role: 'admin',
      jobTitle: resolvedTitle,
      ...(resolvedExtraTitles.length > 0
        ? { additionalJobTitles: resolvedExtraTitles }
        : {}),
      canOrders: true,
      canKitchen: true,
      canDelivery: true,
      canFinance: true,
      active: true,
    };
    // Ensure admin staff record exists in Firestore
    try {
      const ref = doc(db, 'staff', user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...adminProfile,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Bootstrap/owner/developer admin still works via email rule
    }
    return adminProfile;
  }

  // Check existing staff/{uid}
  const readStaffOrInvite = async (): Promise<StaffMember | null> => {
    const staffSnap = await getDoc(doc(db, 'staff', user.uid));
    if (staffSnap.exists()) {
      const data = staffSnap.data() as StaffMember;
      return data.active ? data : null;
    }

    // Check staff_invites/{emailLower}
    const inviteSnap = await getDoc(doc(db, 'staff_invites', emailLower));
    if (inviteSnap.exists()) {
      const invite = inviteSnap.data() as StaffInvite;
      if (!invite.active) return null;
      const extraEmails = extractExtraEmails(emailLower, invite.additionalEmails);
      const extraPhones = extractExtraPhones(invite.phone, invite.additionalPhones);
      const resolvedInviteJob = invite.jobTitle || 'Funcionário';
      const extraTitles = extractExtraJobTitles(
        resolvedInviteJob,
        invite.additionalJobTitles
      );
      const member: StaffMember = {
        uid: user.uid,
        email: emailLower,
        ...(extraEmails.length > 0 ? { additionalEmails: extraEmails } : {}),
        ...(invite.phone?.trim() ? { phone: invite.phone.trim().slice(0, 40) } : {}),
        ...(extraPhones.length > 0 ? { additionalPhones: extraPhones } : {}),
        name: invite.name || user.displayName || emailLower,
        role: invite.role,
        jobTitle: resolvedInviteJob,
        ...(extraTitles.length > 0 ? { additionalJobTitles: extraTitles } : {}),
        canOrders: Boolean(invite.canOrders),
        canKitchen: Boolean(invite.canKitchen),
        canDelivery: Boolean(invite.canDelivery),
        canFinance: Boolean(invite.canFinance),
        active: true,
      };
      await setDoc(doc(db, 'staff', user.uid), {
        ...member,
        updatedAt: serverTimestamp(),
      });
      return member;
    }
    return null;
  };

  try {
    return await readStaffOrInvite();
  } catch (err) {
    if (isTransientOfflineError(err)) {
      await reconnectFirestoreNetwork(true);
      try {
        return await readStaffOrInvite();
      } catch {
        const cachedStaff = await loadLocalSnapshot<StaffMember[]>('staff_members');
        const matched = cachedStaff?.find(
          (m) =>
            m.active !== false &&
            (m.uid === user.uid || m.email.toLowerCase() === emailLower)
        );
        if (matched) return matched;
      }
    }
    handleFirestoreError(err, OperationType.GET, `staff/${user.uid}`);
  }

  return null;
}

export async function seedDefaultsIfAdmin(user: User): Promise<void> {
  if (!user.emailVerified) return;

  try {
    // 1. store_settings/main
    const settingsRef = doc(db, 'store_settings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        ...DEFAULT_STORE_SETTINGS,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    }

    // 2. menu_items (adiciona itens novos faltantes sem sobrescrever edições existentes)
    const menuSnap = await getDocs(collection(db, 'menu_items'));
    const existingMenuMap = new Map<string, Record<string, unknown>>();
    menuSnap.docs.forEach((d) => existingMenuMap.set(d.id, d.data()));

    const legacyGenericBeverages = [
      'bebida-guaravita',
      'bebida-refri-lata',
      'bebida-agua-mineral',
      'bebida-suco-natural',
    ];
    for (const oldId of legacyGenericBeverages) {
      if (existingMenuMap.has(oldId)) {
        await deleteDoc(doc(db, 'menu_items', oldId));
      }
    }

    const items = buildSeedMenuItems();
    const shouldMigrateLegacyBeveragePrices = hasLegacyBeveragePriceTable(
      Array.from(existingMenuMap.entries()).map(([id, data]) => ({
        id,
        price: data.price,
      }))
    );

    for (const item of items) {
      const existing = existingMenuMap.get(item.id);
      if (!existing) {
        await setDoc(doc(db, 'menu_items', item.id), {
          ...item,
          updatedAt: serverTimestamp(),
        });
      } else if (
        item.id === 'prato-do-dia' &&
        (existing.image === '/assets/cropped/prato_dia_silhueta.webp' ||
          existing.price === 0 ||
          existing.name === 'ESPECIAL PRATO DO DIA' ||
          (existing.active !== false &&
            existing.quantity === 0 &&
            existing.lunchDailyLimit == null &&
            existing.image === item.image))
      ) {
        await updateDoc(doc(db, 'menu_items', item.id), {
          name: item.name,
          description: item.description,
          price: item.price,
          image: item.image,
          quantity: item.quantity ?? 50,
          lunchDailyLimit: item.quantity ?? 50,
          subCategory: item.subCategory,
          updatedAt: serverTimestamp(),
        });
      } else if (item.category === 'prato' && existing.subCategory === 'principal') {
        await updateDoc(doc(db, 'menu_items', item.id), {
          subCategory: item.subCategory,
          updatedAt: serverTimestamp(),
        });
      } else if (item.category === 'bebida') {
        const existingName = typeof existing.name === 'string' ? existing.name : '';
        const existingImage = typeof existing.image === 'string' ? existing.image : '';
        const existingPrice = typeof existing.price === 'number' ? existing.price : null;
        const nextName = resolveGenericBeverageName(item.id, existingName);
        const needsNameUpdate = nextName !== existingName;
        const needsImageUpdate = isLegacyOrEmptyBeverageImage(existingImage);
        const needsPriceUpdate =
          shouldMigrateLegacyBeveragePrices && existingPrice !== item.price;
        if (needsNameUpdate || needsImageUpdate || needsPriceUpdate) {
          await updateDoc(doc(db, 'menu_items', item.id), {
            ...(needsNameUpdate ? { name: nextName } : {}),
            ...(needsImageUpdate ? { image: item.image } : {}),
            ...(needsPriceUpdate ? { price: item.price } : {}),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    // Atualiza também eventuais bebidas cadastradas manualmente (ex.: outros refri 2L, latas ou sucos)
    // caso o banco ainda esteja na tabela anterior de preços.
    if (shouldMigrateLegacyBeveragePrices) {
      const seedIds = new Set(items.map((i) => i.id));
      for (const [docId, existing] of existingMenuMap.entries()) {
        if (seedIds.has(docId) || existing.category !== 'bebida') continue;
        const targetPrice = resolveUpdatedBeveragePrice({
          id: docId,
          name: typeof existing.name === 'string' ? existing.name : '',
          subCategory: typeof existing.subCategory === 'string' ? existing.subCategory : '',
        });
        const existingPrice = typeof existing.price === 'number' ? existing.price : null;
        if (targetPrice !== null && existingPrice !== targetPrice) {
          await updateDoc(doc(db, 'menu_items', docId), {
            price: targetPrice,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    // 3. delivery_zones & delivery_locations (carga inicial e sincronização dos 11 bairros + 163 locais)
    const zonesSnap = await getDocs(collection(db, 'delivery_zones'));
    const locsSnap = await getDocs(collection(db, 'delivery_locations'));

    if (locsSnap.empty) {
      const seedZones = buildSeedDeliveryZones();
      const seedLocs = buildSeedDeliveryLocations();
      const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

      // Remove antigas zonas demonstrativas caso existam da versão anterior
      const legacyZoneIds = ['higienopolis', 'del-castilho', 'meier'];
      zonesSnap.docs.forEach((d) => {
        if (legacyZoneIds.includes(d.id)) {
          ops.push((b) => b.delete(doc(db, 'delivery_zones', d.id)));
        }
      });

      for (const z of seedZones) {
        ops.push((b) =>
          b.set(doc(db, 'delivery_zones', z.id), {
            ...z,
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const loc of seedLocs) {
        ops.push((b) =>
          b.set(doc(db, 'delivery_locations', loc.id), {
            ...loc,
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (let i = 0; i < ops.length; i += 400) {
        const batch = writeBatch(db);
        ops.slice(i, i + 400).forEach((fn) => fn(batch));
        await batch.commit();
      }
    } else {
      const existingZones: DeliveryZone[] = zonesSnap.docs.map((d) => {
        const raw = d.data() as DeliveryZone;
        return { ...raw, id: raw.id || d.id };
      });
      const existingLocations: DeliveryLocation[] = locsSnap.docs.map((d) => {
        const raw = d.data() as DeliveryLocation;
        return { ...raw, id: raw.id || d.id };
      });

      await syncOfficialDeliveryCatalog(existingZones, existingLocations, {
        actor: {
          uid: user.uid,
          name: user.displayName || 'Administrador',
          email: user.email || BOOTSTRAP_ADMIN_EMAIL,
        },
        preserveCustomFees: true,
      });
    }

    // 4. couriers
    const couriersSnap = await getDocs(collection(db, 'couriers'));
    if (couriersSnap.empty) {
      for (const c of DEFAULT_COURIERS) {
        await setDoc(doc(db, 'couriers', c.id), {
          ...c,
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 4b. Annual Prato do Dia deduplicated library seed (Carne Assada à Gaúcha + Feijoada Completa)
    const librarySnap = await getDocs(query(collection(db, 'prato_dia_library'), limit(50)));
    const existingLibIds = new Set(librarySnap.docs.map((d) => d.id));
    for (const seedDish of DEFAULT_PRATO_DIA_LIBRARY_SEED) {
      if (!existingLibIds.has(seedDish.id)) {
        await setDoc(doc(db, 'prato_dia_library', seedDish.id), {
          ...seedDish,
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 4c. Recurring Friday Feijoada pre-schedule (every Friday: couve, farofa, torresmo e laranja)
    if (!wasDefaultFridayFeijoadaDeleted()) {
      const schedSnap = await getDocs(query(collection(db, 'prato_dia_schedules'), limit(50)));
      const hasFeijoadaSchedule = schedSnap.docs.some((d) => {
        const data = d.data() as { id?: string; title?: string };
        return (
          d.id === DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id ||
          /feijoada/i.test(data.title || '')
        );
      });
      if (!hasFeijoadaSchedule) {
        const { updatedAtMs: _omit, ...schedPayload } = DEFAULT_FRIDAY_FEIJOADA_SCHEDULE;
        void _omit;
        await setDoc(doc(db, 'prato_dia_schedules', DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id), {
          ...schedPayload,
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 5. Initial team members (Almeirinda - Cozinheira, Fabio - Ajudante) if no employees registered yet
    const staffSnap = await getDocs(collection(db, 'staff'));
    const hasExistingEmployee = staffSnap.docs.some((d) => {
      const data = d.data() as { role?: string };
      return data.role === 'funcionario';
    });
    if (!hasExistingEmployee) {
      for (const member of DEFAULT_STAFF_MEMBERS) {
        await setDoc(doc(db, 'staff', member.uid), {
          ...member,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    console.warn('Seed inicial ignorado ou parcial:', err);
  }
}

// --- Management Real-Time Subscriptions ---
export function subscribeOrdersForStaff(
  onData: (orders: CompletedOrder[]) => void,
  options?: { limitCount?: number; onError?: (err: unknown) => void }
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    if (options?.onError) {
      options.onError(new Error('Autenticação verificada necessária para listar pedidos.'));
    }
    return () => {};
  }
  const path = 'orders';
  const maxDocs = Math.max(50, Math.min(2000, options?.limitCount ?? 250));
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxDocs));
  return onSnapshot(
    q,
    (snap) => {
      const list: CompletedOrder[] = snap.docs.map((d) => {
        const raw = d.data();
        const wf = (raw.status as OrderWorkflowStatus) || 'recebido';
        const mapped = workflowToOrderStatus(wf);
        const createdAtMs = toMillis(raw.createdAt);
        const timeStr = new Date(createdAtMs).toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        return {
          id: d.id,
          orderNumber: String(raw.orderNumber || ''),
          createdAt: timeStr,
          createdAtMs,
          dateKey: String(raw.dateKey || getTodayDateKey()),
          status: mapped.status,
          workflowStatus: wf,
          statusLabel: mapped.label,
          source: raw.source || 'online',
          customerUid: raw.customerUid || 'guest',
          customerName: String(raw.customerName || ''),
          customerPhone: String(raw.customerPhone || ''),
          serviceType: raw.serviceType === 'retirar' ? 'retirar' : 'entregar',
          zoneId: String(raw.zoneId || ''),
          locationId: String(raw.locationId || ''),
          address: {
            street: String(raw.street || ''),
            number: String(raw.number || ''),
            complement: String(raw.complement || ''),
            neighborhood: String(raw.neighborhood || ''),
            deliveryNotes: String(raw.deliveryNotes || ''),
          },
          dishes: Array.isArray(raw.dishes) ? raw.dishes : [],
          portions: Array.isArray(raw.portions) ? raw.portions : [],
          beverages: Array.isArray(raw.beverages) ? raw.beverages : [],
          portionsNotes: String(raw.portionsNotes || ''),
          cutlery: raw.cutlery === 'nao' ? 'nao' : 'sim',
          paymentMethod: raw.paymentMethod || 'pix',
          pixPaid: Boolean(raw.pixPaid),
          paymentConfirmed: Boolean(raw.paymentConfirmed),
          pixVerificationStatus: raw.pixVerificationStatus || undefined,
          pixGatewayProvider: raw.pixGatewayProvider ? String(raw.pixGatewayProvider) : undefined,
          pixGatewayPaymentId: raw.pixGatewayPaymentId ? String(raw.pixGatewayPaymentId) : undefined,
          pixEndToEndId: raw.pixEndToEndId ? String(raw.pixEndToEndId) : undefined,
          pixVerifiedAmount:
            typeof raw.pixVerifiedAmount === 'number' ? raw.pixVerifiedAmount : undefined,
          pixVerifiedAtMs:
            typeof raw.pixVerifiedAtMs === 'number' ? raw.pixVerifiedAtMs : undefined,
          pixVerificationMessage: raw.pixVerificationMessage
            ? String(raw.pixVerificationMessage)
            : undefined,
          pixPayerName: raw.pixPayerName ? String(raw.pixPayerName) : undefined,
          needsChange: raw.needsChange ?? null,
          changeFor: String(raw.changeFor || ''),
          changeAmount:
            typeof raw.changeAmount === 'number' ? raw.changeAmount : null,
          cardSubType: raw.cardSubType ?? null,
          itemsTotal: Number(raw.itemsTotal || 0),
          deliveryFee: Number(raw.deliveryFee || 0),
          deliveryFeeRule: raw.deliveryFeeRule || undefined,
          deliveryFeeSnapshotLabel: raw.deliveryFeeSnapshotLabel
            ? String(raw.deliveryFeeSnapshotLabel)
            : undefined,
          deliveryFeeLocked:
            typeof raw.deliveryFeeLocked === 'boolean' ? raw.deliveryFeeLocked : true,
          sharedDeliveryBatchId: raw.sharedDeliveryBatchId
            ? String(raw.sharedDeliveryBatchId)
            : undefined,
          sharedDeliveryCompanyName: raw.sharedDeliveryCompanyName
            ? String(raw.sharedDeliveryCompanyName)
            : undefined,
          sharedDeliverySector: raw.sharedDeliverySector
            ? String(raw.sharedDeliverySector)
            : undefined,
          sharedDeliveryRole:
            raw.sharedDeliveryRole === 'organizador' ||
            raw.sharedDeliveryRole === 'participante'
              ? raw.sharedDeliveryRole
              : undefined,
          couponCode: raw.couponCode ? String(raw.couponCode) : undefined,
          discountAmount:
            typeof raw.discountAmount === 'number' && Number.isFinite(raw.discountAmount)
              ? Number(raw.discountAmount)
              : undefined,
          total: Number(raw.total || 0),
          whatsappSent: Boolean(raw.whatsappSent),
          whatsappSentAtMs:
            typeof raw.whatsappSentAtMs === 'number' ? raw.whatsappSentAtMs : undefined,
          confirmedByTeam:
            Boolean(raw.confirmedByTeam) ||
            (wf !== 'recebido' && wf !== 'cancelado'),
          stockDeducted: Boolean(raw.stockDeducted),
          stockRestored: Boolean(raw.stockRestored),
          courierId: String(raw.courierId || ''),
          courierName: String(raw.courierName || ''),
          outForDeliveryAtMs:
            typeof raw.outForDeliveryAtMs === 'number'
              ? raw.outForDeliveryAtMs
              : undefined,
          deliveredAtMs:
            typeof raw.deliveredAtMs === 'number' ? raw.deliveredAtMs : undefined,
          deliveryDurationMinutes:
            typeof raw.deliveryDurationMinutes === 'number'
              ? raw.deliveryDurationMinutes
              : undefined,
          latestTeamNotice: raw.latestTeamNotice ? String(raw.latestTeamNotice) : undefined,
          latestTeamNoticeAtMs:
            typeof raw.latestTeamNoticeAtMs === 'number'
              ? raw.latestTeamNoticeAtMs
              : undefined,
          schedule:
            raw.schedule && typeof raw.schedule === 'object' && raw.schedule.isScheduled
              ? {
                  isScheduled: Boolean(raw.schedule.isScheduled),
                  scheduledDayLabel: String(raw.schedule.scheduledDayLabel || ''),
                  scheduledDateISO: String(raw.schedule.scheduledDateISO || ''),
                  scheduledDateBR: String(raw.schedule.scheduledDateBR || ''),
                  scheduledWindow: String(raw.schedule.scheduledWindow || ''),
                  kdsBadgeText: String(raw.schedule.kdsBadgeText || ''),
                  whatsappLine: String(raw.schedule.whatsappLine || ''),
                  thermal80mmBlock: String(raw.schedule.thermal80mmBlock || ''),
                }
              : undefined,
          isTestOrder: Boolean(raw.isTestOrder),
        };
      });
      saveLocalSnapshot('staff_orders', list);
      onData(list);
    },
    (err) => {
      if (options?.onError) {
        options.onError(err);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeCustomerOrders(
  customerUid: string,
  onData: (orders: CompletedOrder[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth() || !customerUid) {
    return () => {};
  }
  const q = query(
    collection(db, 'orders'),
    where('customerUid', '==', customerUid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CompletedOrder[] = snap.docs
        .map((d): CompletedOrder => {
          const raw = d.data();
          const wf = (raw.status as OrderWorkflowStatus) || 'recebido';
          const mapped = workflowToOrderStatus(wf);
          const createdAtMs = toMillis(raw.createdAt);
          const timeStr = new Date(createdAtMs).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          });
          return {
            id: d.id,
            orderNumber: String(raw.orderNumber || ''),
            createdAt: timeStr,
            createdAtMs,
            dateKey: String(raw.dateKey || getTodayDateKey()),
            status: mapped.status,
            workflowStatus: wf,
            statusLabel: mapped.label,
            source: raw.source || 'online',
            customerUid: String(raw.customerUid || customerUid),
            customerName: String(raw.customerName || ''),
            customerPhone: String(raw.customerPhone || ''),
            serviceType: raw.serviceType === 'retirar' ? 'retirar' : 'entregar',
            zoneId: String(raw.zoneId || ''),
            locationId: String(raw.locationId || ''),
            address: {
              street: String(raw.street || ''),
              number: String(raw.number || ''),
              complement: String(raw.complement || ''),
              neighborhood: String(raw.neighborhood || ''),
              deliveryNotes: String(raw.deliveryNotes || ''),
            },
            dishes: Array.isArray(raw.dishes) ? raw.dishes : [],
            portions: Array.isArray(raw.portions) ? raw.portions : [],
            beverages: Array.isArray(raw.beverages) ? raw.beverages : [],
            portionsNotes: String(raw.portionsNotes || ''),
            cutlery: raw.cutlery === 'nao' ? 'nao' : 'sim',
            paymentMethod: raw.paymentMethod || 'pix',
            pixPaid: Boolean(raw.pixPaid),
            paymentConfirmed: Boolean(raw.paymentConfirmed),
            pixVerificationStatus: raw.pixVerificationStatus || undefined,
            needsChange: raw.needsChange ?? null,
            changeFor: String(raw.changeFor || ''),
            changeAmount:
              typeof raw.changeAmount === 'number' ? raw.changeAmount : null,
            cardSubType: raw.cardSubType ?? null,
            itemsTotal: Number(raw.itemsTotal || 0),
            deliveryFee: Number(raw.deliveryFee || 0),
            deliveryFeeRule: raw.deliveryFeeRule || undefined,
            deliveryFeeSnapshotLabel: raw.deliveryFeeSnapshotLabel
              ? String(raw.deliveryFeeSnapshotLabel)
              : undefined,
            deliveryFeeLocked:
              typeof raw.deliveryFeeLocked === 'boolean' ? raw.deliveryFeeLocked : true,
            sharedDeliveryBatchId: raw.sharedDeliveryBatchId
              ? String(raw.sharedDeliveryBatchId)
              : undefined,
            sharedDeliveryCompanyName: raw.sharedDeliveryCompanyName
              ? String(raw.sharedDeliveryCompanyName)
              : undefined,
            sharedDeliverySector: raw.sharedDeliverySector
              ? String(raw.sharedDeliverySector)
              : undefined,
            sharedDeliveryRole:
              raw.sharedDeliveryRole === 'organizador' ||
              raw.sharedDeliveryRole === 'participante'
                ? raw.sharedDeliveryRole
                : undefined,
            couponCode: raw.couponCode ? String(raw.couponCode) : undefined,
            discountAmount:
              typeof raw.discountAmount === 'number' && Number.isFinite(raw.discountAmount)
                ? Number(raw.discountAmount)
                : undefined,
            total: Number(raw.total || 0),
            whatsappSent: Boolean(raw.whatsappSent),
            whatsappSentAtMs:
              typeof raw.whatsappSentAtMs === 'number' ? raw.whatsappSentAtMs : undefined,
            confirmedByTeam:
              Boolean(raw.confirmedByTeam) ||
              (wf !== 'recebido' && wf !== 'cancelado'),
            stockDeducted: Boolean(raw.stockDeducted),
            stockRestored: Boolean(raw.stockRestored),
            courierId: String(raw.courierId || ''),
            courierName: String(raw.courierName || ''),
            outForDeliveryAtMs:
              typeof raw.outForDeliveryAtMs === 'number'
                ? raw.outForDeliveryAtMs
                : undefined,
            deliveredAtMs:
              typeof raw.deliveredAtMs === 'number' ? raw.deliveredAtMs : undefined,
            deliveryDurationMinutes:
              typeof raw.deliveryDurationMinutes === 'number'
                ? raw.deliveryDurationMinutes
                : undefined,
            latestTeamNotice: raw.latestTeamNotice
              ? String(raw.latestTeamNotice)
              : undefined,
            latestTeamNoticeAtMs:
              typeof raw.latestTeamNoticeAtMs === 'number'
                ? raw.latestTeamNoticeAtMs
                : undefined,
            isTestOrder: Boolean(raw.isTestOrder),
          };
        })
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    (err) => {
      console.warn('Erro ao sincronizar pedidos do cliente:', err);
    }
  );
}

export function subscribeCouriers(onData: (list: Courier[]) => void): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const path = 'couriers';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Courier);
      saveLocalSnapshot('couriers', list);
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeFinancialEntries(
  onData: (list: FinancialEntry[]) => void,
  options?: { limitCount?: number; onError?: (err: unknown) => void }
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    if (options?.onError) {
      options.onError(new Error('Autenticação verificada necessária para listar financeiro.'));
    }
    return () => {};
  }
  const path = 'financial_entries';
  const maxDocs = Math.max(50, Math.min(2000, options?.limitCount ?? 300));
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxDocs));
  return onSnapshot(
    q,
    (snap) => {
      const list: FinancialEntry[] = snap.docs.map((d) => {
        const raw = d.data();
        const rawStatus = raw.paymentStatus;
        const paymentStatus: FinancialEntry['paymentStatus'] =
          rawStatus === 'pendente' || rawStatus === 'agendado' || rawStatus === 'pago'
            ? rawStatus
            : 'pago';
        const rawRecurrence = raw.recurrence;
        const recurrence: FinancialEntry['recurrence'] =
          rawRecurrence === 'semanal' ||
          rawRecurrence === 'quinzenal' ||
          rawRecurrence === 'mensal' ||
          rawRecurrence === 'unico'
            ? rawRecurrence
            : undefined;
        return {
          id: d.id,
          type: raw.type === 'saida' ? 'saida' : 'entrada',
          category: String(raw.category || ''),
          description: String(raw.description || ''),
          amount: Number(raw.amount || 0),
          paymentMethod: raw.paymentMethod || 'outro',
          orderNumber: raw.orderNumber ? String(raw.orderNumber) : undefined,
          dateKey: String(raw.dateKey || getTodayDateKey()),
          paymentStatus,
          dueDate:
            typeof raw.dueDate === 'string' && raw.dueDate.length === 10
              ? raw.dueDate
              : undefined,
          paidDateKey:
            typeof raw.paidDateKey === 'string' && raw.paidDateKey.length === 10
              ? raw.paidDateKey
              : undefined,
          payeeName: raw.payeeName ? String(raw.payeeName) : undefined,
          recurrence,
          notes: raw.notes ? String(raw.notes) : undefined,
          createdByUid: String(raw.createdByUid || ''),
          createdAtMs: toMillis(raw.createdAt),
        };
      });
      saveLocalSnapshot('financial_entries', list);
      onData(list);
    },
    (err) => {
      if (options?.onError) {
        options.onError(err);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeStaffMembers(onData: (list: StaffMember[]) => void): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const path = 'staff';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as StaffMember));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeStaffInvites(onData: (list: StaffInvite[]) => void): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const path = 'staff_invites';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as StaffInvite));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// --- Orders Create & Mutations (with IndexedDB Offline Fallback) ---
const ALLOWED_ORDER_SOURCES = new Set(['online', 'whatsapp', 'balcao']);
const ALLOWED_SERVICE_TYPES = new Set(['entregar', 'retirar']);
const ALLOWED_PAYMENT_METHODS = new Set(['pix', 'dinheiro', 'cartao']);
const ALLOWED_PIX_VERIFICATION_STATUSES = new Set([
  'aguardando_confirmacao',
  'confirmado_gateway',
  'confirmado_comprovante',
  'confirmado_manual',
  'divergente',
]);
const ALLOWED_DELIVERY_FEE_RULES = new Set([
  'taxa_individual',
  'taxa_padrao_bairro',
  'cadastro_inicial',
  'nao_cadastrado',
  'retirada',
  'isencao_cliente',
  'taxa_personalizada',
  'entrega_compartilhada',
]);

function buildOrderFirestorePayload(
  order: CompletedOrder,
  orderId: string,
  customerUid: string
): Record<string, unknown> {
  const safeItemsTotal =
    Number.isFinite(Number(order.itemsTotal))
      ? Math.max(0, Math.min(50000, Number(Number(order.itemsTotal).toFixed(2))))
      : 0;
  const safeDeliveryFee =
    Number.isFinite(Number(order.deliveryFee))
      ? Math.max(0, Math.min(500, Number(Number(order.deliveryFee).toFixed(2))))
      : 0;
  const safeTotal =
    Number.isFinite(Number(order.total))
      ? Math.max(0, Math.min(50500, Number(Number(order.total).toFixed(2))))
      : Math.min(50500, Number((safeItemsTotal + safeDeliveryFee).toFixed(2)));
  const minRequiredPixAmount = Math.max(0, safeTotal - safeDeliveryFee) - 0.05;

  const safeSource =
    typeof order.source === 'string' && ALLOWED_ORDER_SOURCES.has(order.source)
      ? order.source
      : 'online';
  const safeServiceType =
    typeof order.serviceType === 'string' && ALLOWED_SERVICE_TYPES.has(order.serviceType)
      ? order.serviceType
      : 'retirar';
  const safePaymentMethod =
    typeof order.paymentMethod === 'string' && ALLOWED_PAYMENT_METHODS.has(order.paymentMethod)
      ? order.paymentMethod
      : 'pix';
  const safePixVerificationStatus =
    typeof order.pixVerificationStatus === 'string' &&
    ALLOWED_PIX_VERIFICATION_STATUSES.has(order.pixVerificationStatus)
      ? order.pixVerificationStatus
      : undefined;
  const safeDeliveryFeeRule =
    typeof order.deliveryFeeRule === 'string' &&
    ALLOWED_DELIVERY_FEE_RULES.has(order.deliveryFeeRule)
      ? order.deliveryFeeRule
      : safeServiceType === 'retirar'
        ? 'retirada'
        : 'nao_cadastrado';

  const hasValidGatewayProof =
    safePaymentMethod === 'pix' &&
    safePixVerificationStatus === 'confirmado_gateway' &&
    typeof order.pixGatewayPaymentId === 'string' &&
    order.pixGatewayPaymentId.trim().length >= 4 &&
    typeof order.pixVerifiedAtMs === 'number' &&
    order.pixVerifiedAtMs > 0 &&
    typeof order.pixVerifiedAmount === 'number' &&
    Number.isFinite(order.pixVerifiedAmount) &&
    order.pixVerifiedAmount >= minRequiredPixAmount;

  const hasValidReceiptProof =
    safePaymentMethod === 'pix' &&
    safePixVerificationStatus === 'confirmado_comprovante' &&
    typeof order.pixEndToEndId === 'string' &&
    order.pixEndToEndId.trim().length >= 6 &&
    typeof order.pixVerifiedAtMs === 'number' &&
    order.pixVerifiedAtMs > 0 &&
    typeof order.pixVerifiedAmount === 'number' &&
    Number.isFinite(order.pixVerifiedAmount) &&
    order.pixVerifiedAmount >= minRequiredPixAmount;

  const isStaffManualSource = safeSource === 'whatsapp' || safeSource === 'balcao';
  const safePixPaid = isStaffManualSource
    ? Boolean(order.pixPaid)
    : Boolean(order.pixPaid && (hasValidGatewayProof || hasValidReceiptProof));
  const safePaymentConfirmed = isStaffManualSource
    ? Boolean(order.paymentConfirmed)
    : Boolean(order.paymentConfirmed && (hasValidGatewayProof || hasValidReceiptProof));

  const rawDateKey = typeof order.dateKey === 'string' ? order.dateKey.trim() : '';
  const safeDateKey =
    rawDateKey.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(rawDateKey)
      ? rawDateKey
      : getTodayDateKey();
  const safeOrderNumber = (order.orderNumber || `#FS-${Date.now().toString().slice(-6)}`)
    .trim()
    .slice(0, 24);
  const safeCustomerName = (order.customerName || 'Cliente').trim().slice(0, 120) || 'Cliente';

  const safeAddress = order.address || {
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    deliveryNotes: '',
  };
  const customerPhone = (order.customerPhone || '').trim().slice(0, 40);
  const zoneId = (order.zoneId || '').trim().slice(0, 128);
  const locationId = (order.locationId || '').trim().slice(0, 128);
  const neighborhood = (safeAddress.neighborhood || '').trim().slice(0, 120);
  const street = (safeAddress.street || '').trim().slice(0, 200);
  const number = (safeAddress.number || '').trim().slice(0, 40);
  const complement = (safeAddress.complement || '').trim().slice(0, 120);
  const deliveryNotes = (safeAddress.deliveryNotes || '').trim().slice(0, 300);
  const portionsNotes = (order.portionsNotes || '').trim().slice(0, 300);
  const changeFor = (order.changeFor || '').trim().slice(0, 40);
  const deliveryFeeSnapshotLabel = (order.deliveryFeeSnapshotLabel || '').trim().slice(0, 240);
  const pixGatewayProvider = (order.pixGatewayProvider || '').trim().slice(0, 40);
  const pixGatewayPaymentId = (order.pixGatewayPaymentId || '').trim().slice(0, 128);
  const pixEndToEndId = (order.pixEndToEndId || '').trim().slice(0, 128);
  const pixVerificationMessage = (order.pixVerificationMessage || '').trim().slice(0, 300);
  const pixPayerName = (order.pixPayerName || '').trim().slice(0, 120);
  const cardSubType =
    typeof order.cardSubType === 'string' && order.cardSubType.trim()
      ? order.cardSubType.trim().slice(0, 30)
      : '';
  const dishesList = (Array.isArray(order.dishes) ? order.dishes : [])
    .filter((d) => Boolean(d && d.dish))
    .slice(0, 30)
    .map((d) => ({
      uid: String(d.uid || ''),
      dishId: String(d.dish.id || ''),
      dishName: String(d.dish.name || ''),
      price: Number.isFinite(Number(d.dish.price)) ? Number(d.dish.price) : 0,
      riceName: String(d.rice?.name || ''),
      garnishName: String(d.garnish?.name || ''),
      accompaniments: Array.isArray(d.accompaniments)
        ? d.accompaniments.filter((a) => Boolean(a?.name)).map((a) => String(a.name))
        : [],
      notes: String(d.notes || ''),
    }));
  const portionsList = (Array.isArray(order.portions) ? order.portions : [])
    .filter((p) => Boolean(p && p.item))
    .slice(0, 50)
    .map((p) => ({
      itemId: String(p.item.id || ''),
      name: String(p.item.name || ''),
      price: Number.isFinite(Number(p.item.price)) ? Number(p.item.price) : 0,
      quantity: Number.isFinite(Number(p.quantity)) ? Math.max(1, Number(p.quantity)) : 1,
    }));
  const beveragesList = (Array.isArray(order.beverages) ? order.beverages : [])
    .filter((b) => Boolean(b && b.item))
    .slice(0, 50)
    .map((b) => ({
      itemId: String(b.item.id || ''),
      name: String(b.item.name || ''),
      price: Number.isFinite(Number(b.item.price)) ? Number(b.item.price) : 0,
      quantity: Number.isFinite(Number(b.quantity)) ? Math.max(1, Number(b.quantity)) : 1,
    }));

  const schedulePayload = (() => {
    if (!order.schedule?.isScheduled) return undefined;
    const iso = String(order.schedule.scheduledDateISO || '').trim();
    const br = String(order.schedule.scheduledDateBR || '').trim();
    if (iso.length !== 10 || br.length !== 10) return undefined;
    return {
      isScheduled: true,
      scheduledDayLabel: String(order.schedule.scheduledDayLabel || '').slice(0, 80),
      scheduledDateISO: iso,
      scheduledDateBR: br,
      scheduledWindow: String(order.schedule.scheduledWindow || '').slice(0, 60),
      kdsBadgeText: String(order.schedule.kdsBadgeText || '').slice(0, 120),
      whatsappLine: String(order.schedule.whatsappLine || '').slice(0, 240),
      thermal80mmBlock: String(order.schedule.thermal80mmBlock || '').slice(0, 400),
    };
  })();

  return {
    id: orderId,
    orderNumber: safeOrderNumber.length >= 3 ? safeOrderNumber : `#FS-${Date.now().toString().slice(-4)}`,
    customerUid,
    customerName: safeCustomerName,
    ...(customerPhone ? { customerPhone } : {}),
    source: safeSource,
    serviceType: safeServiceType,
    ...(zoneId ? { zoneId } : {}),
    ...(locationId ? { locationId } : {}),
    ...(neighborhood ? { neighborhood } : {}),
    ...(street ? { street } : {}),
    ...(number ? { number } : {}),
    ...(complement ? { complement } : {}),
    ...(deliveryNotes ? { deliveryNotes } : {}),
    ...(dishesList.length > 0 ? { dishes: dishesList } : {}),
    ...(portionsList.length > 0 ? { portions: portionsList } : {}),
    ...(beveragesList.length > 0 ? { beverages: beveragesList } : {}),
    ...(portionsNotes ? { portionsNotes } : {}),
    cutlery: order.cutlery === 'nao' ? 'nao' : 'sim',
    paymentMethod: safePaymentMethod,
    ...(safePixPaid ? { pixPaid: true } : {}),
    ...(safePaymentConfirmed ? { paymentConfirmed: true } : {}),
    ...(safePixVerificationStatus
      ? { pixVerificationStatus: safePixVerificationStatus }
      : {}),
    ...(pixGatewayProvider ? { pixGatewayProvider } : {}),
    ...(pixGatewayPaymentId ? { pixGatewayPaymentId } : {}),
    ...(pixEndToEndId ? { pixEndToEndId } : {}),
    ...(typeof order.pixVerifiedAmount === 'number' && Number.isFinite(order.pixVerifiedAmount)
      ? { pixVerifiedAmount: Math.max(0, Math.min(50500, Number(order.pixVerifiedAmount))) }
      : {}),
    ...(typeof order.pixVerifiedAtMs === 'number' && Number.isFinite(order.pixVerifiedAtMs) && order.pixVerifiedAtMs > 0
      ? { pixVerifiedAtMs: Number(order.pixVerifiedAtMs) }
      : {}),
    ...(pixVerificationMessage ? { pixVerificationMessage } : {}),
    ...(pixPayerName ? { pixPayerName } : {}),
    ...(typeof order.needsChange === 'boolean' ? { needsChange: order.needsChange } : {}),
    ...(changeFor ? { changeFor } : {}),
    ...(typeof order.changeAmount === 'number' && Number.isFinite(order.changeAmount)
      ? { changeAmount: Math.max(0, Math.min(50000, Number(order.changeAmount))) }
      : {}),
    ...(cardSubType ? { cardSubType } : {}),
    itemsTotal: safeItemsTotal,
    deliveryFee: safeDeliveryFee,
    deliveryFeeRule: safeDeliveryFeeRule,
    ...(deliveryFeeSnapshotLabel ? { deliveryFeeSnapshotLabel } : {}),
    deliveryFeeLocked: true,
    ...(order.sharedDeliveryBatchId &&
    normalizeSharedBatchCode(order.sharedDeliveryBatchId)
      ? {
          sharedDeliveryBatchId: normalizeSharedBatchCode(order.sharedDeliveryBatchId).slice(
            0,
            64
          ),
        }
      : {}),
    ...(order.sharedDeliveryCompanyName?.trim()
      ? {
          sharedDeliveryCompanyName: order.sharedDeliveryCompanyName.trim().slice(0, 120),
        }
      : {}),
    ...(order.sharedDeliverySector?.trim()
      ? {
          sharedDeliverySector: order.sharedDeliverySector.trim().slice(0, 100),
        }
      : {}),
    ...(order.sharedDeliveryRole === 'organizador' ||
    order.sharedDeliveryRole === 'participante'
      ? { sharedDeliveryRole: order.sharedDeliveryRole }
      : {}),
    ...(order.couponCode && normalizeCouponCode(order.couponCode)
      ? { couponCode: normalizeCouponCode(order.couponCode) }
      : {}),
    ...(typeof order.discountAmount === 'number' &&
    Number.isFinite(order.discountAmount) &&
    order.discountAmount > 0
      ? {
          discountAmount: Math.max(
            0,
            Math.min(5000, Number(order.discountAmount.toFixed(2)))
          ),
        }
      : {}),
    total: safeTotal,
    status: 'recebido',
    ...(order.whatsappSent ? { whatsappSent: true } : {}),
    ...(typeof order.whatsappSentAtMs === 'number' && Number.isFinite(order.whatsappSentAtMs) && order.whatsappSentAtMs > 0
      ? { whatsappSentAtMs: order.whatsappSentAtMs }
      : {}),
    ...(order.confirmedByTeam ? { confirmedByTeam: true } : {}),
    ...(order.stockDeducted ? { stockDeducted: true } : {}),
    ...(order.stockRestored ? { stockRestored: true } : {}),
    ...(order.birthdayBenefitApplied
      ? {
          birthdayBenefitApplied: true,
          ...(order.birthdayGiftPortionName
            ? { birthdayGiftPortionName: order.birthdayGiftPortionName.slice(0, 120) }
            : {}),
          ...(order.birthdayGiftBeverageName
            ? { birthdayGiftBeverageName: order.birthdayGiftBeverageName.slice(0, 120) }
            : {}),
        }
      : {}),
    ...(order.customerPreferencesNote
      ? { customerPreferencesNote: order.customerPreferencesNote.slice(0, 600) }
      : {}),
    ...(schedulePayload ? { schedule: schedulePayload } : {}),
    ...(order.isTestOrder ? { isTestOrder: true } : {}),
    dateKey: safeDateKey,
  };
}

export async function submitOrderToCloud(
  order: CompletedOrder,
  currentUser: User | null
): Promise<{ synced: boolean; orderId: string }> {
  const orderId = sanitizeId(
    order.id || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  );
  const customerUid =
    currentUser && currentUser.emailVerified && currentUser.email
      ? currentUser.uid
      : 'guest';
  const payload = buildOrderFirestorePayload(order, orderId, customerUid);

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueuePendingOp({
      id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action: 'CREATE_ORDER',
      collection: 'orders',
      docId: orderId,
      payload,
      createdAtMs: Date.now(),
    });
    return { synced: false, orderId };
  }

  const writeOrderDoc = async () => {
    await setDoc(doc(db, 'orders', orderId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  try {
    await writeOrderDoc();
    return { synced: true, orderId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const lowerMsg = msg.toLowerCase();
    if (
      currentUser &&
      (lowerMsg.includes('permission') || lowerMsg.includes('insufficient'))
    ) {
      try {
        await currentUser.getIdToken(true);
        await writeOrderDoc();
        return { synced: true, orderId };
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.CREATE, `orders/${orderId}`);
      }
    }
    if (msg.includes('offline') || msg.includes('network') || msg.includes('Failed to fetch')) {
      await enqueuePendingOp({
        id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        action: 'CREATE_ORDER',
        collection: 'orders',
        docId: orderId,
        payload,
        createdAtMs: Date.now(),
      });
      return { synced: false, orderId };
    }
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderWorkflow(
  orderId: string,
  patch: {
    status?: OrderWorkflowStatus;
    courierId?: string;
    courierName?: string;
    outForDeliveryAtMs?: number;
    deliveredAtMs?: number;
    deliveryDurationMinutes?: number;
    latestTeamNotice?: string;
    latestTeamNoticeAtMs?: number;
    pixPaid?: boolean;
    paymentConfirmed?: boolean;
    pixVerificationStatus?: CompletedOrder['pixVerificationStatus'];
    pixGatewayProvider?: string;
    pixGatewayPaymentId?: string;
    pixEndToEndId?: string;
    pixVerifiedAmount?: number;
    pixVerifiedAtMs?: number;
    pixVerificationMessage?: string;
    pixPayerName?: string;
    confirmedByTeam?: boolean;
    stockDeducted?: boolean;
    stockRestored?: boolean;
    whatsappSent?: boolean;
    whatsappSentAtMs?: number;
  },
  options?: { silentOnError?: boolean }
): Promise<{ synced: boolean }> {
  const nowMs = Date.now();
  const autoTimingPatch: Record<string, unknown> = {};
  if (patch.status === 'saiu_entrega' && typeof patch.outForDeliveryAtMs !== 'number') {
    autoTimingPatch.outForDeliveryAtMs = nowMs;
  }
  if (patch.status === 'entregue' && typeof patch.deliveredAtMs !== 'number') {
    autoTimingPatch.deliveredAtMs = nowMs;
  }
  const sanitizedPatch = {
    ...patch,
    ...autoTimingPatch,
    ...(typeof patch.latestTeamNotice === 'string'
      ? { latestTeamNotice: patch.latestTeamNotice.trim().slice(0, 200) }
      : {}),
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueuePendingOp({
      id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action: 'UPDATE_ORDER_WORKFLOW',
      collection: 'orders',
      docId: orderId,
      payload: sanitizedPatch as Record<string, unknown>,
      createdAtMs: Date.now(),
    });
    return { synced: false };
  }

  try {
    const orderRef = doc(db, 'orders', orderId);
    const existingSnap = await getDoc(orderRef);
    if (!existingSnap.exists()) {
      return { synced: false };
    }
    await updateDoc(orderRef, {
      ...sanitizedPatch,
      updatedAt: serverTimestamp(),
    });
    return { synced: true };
  } catch (err) {
    if (options?.silentOnError) {
      return { synced: false };
    }
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function deleteOrderDoc(orderId: string): Promise<void> {
  if (!hasVerifiedFirebaseAuth()) {
    throw new Error(
      'Conecte sua conta Google de Administrador para apagar pedidos na nuvem.'
    );
  }
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
  }
}

export async function deleteMultipleOrderDocs(
  orderIds: string[]
): Promise<{ deletedCount: number }> {
  if (!hasVerifiedFirebaseAuth()) {
    throw new Error(
      'Conecte sua conta Google de Administrador para apagar pedidos na nuvem.'
    );
  }
  const uniqueIds = Array.from(
    new Set(
      orderIds
        .filter((id) => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim())
    )
  );
  if (uniqueIds.length === 0) return { deletedCount: 0 };

  const CHUNK_SIZE = 400;
  let deletedCount = 0;
  try {
    for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
      const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((id) => {
        batch.delete(doc(db, 'orders', id));
      });
      await batch.commit();
      deletedCount += chunk.length;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'orders');
  }
  return { deletedCount };
}

/**
 * Safely deletes ONLY training/test orders (isTestOrder === true) from Firestore.
 * Never touches real customer sales.
 */
export async function deleteTestOrdersFromCloud(
  orders: CompletedOrder[]
): Promise<{ deletedCount: number }> {
  const testIds = orders
    .filter((o) => o.isTestOrder === true && typeof o.id === 'string' && o.id.trim().length > 0)
    .map((o) => sanitizeId(o.id!));
  if (testIds.length === 0) {
    return { deletedCount: 0 };
  }
  const uniqueIds = Array.from(new Set(testIds));
  const CHUNK_SIZE = 400;
  let deletedCount = 0;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      batch.delete(doc(db, 'orders', id));
    });
    await batch.commit();
    deletedCount += chunk.length;
  }
  return { deletedCount };
}

/**
 * Safely deletes ONLY cancelled orders (workflowStatus === 'cancelado') from Firestore.
 * Never touches active, confirmed, or delivered customer orders.
 */
export async function deleteCancelledOrdersFromCloud(
  orders: CompletedOrder[]
): Promise<{ deletedCount: number }> {
  const cancelledIds = orders
    .filter(
      (o) =>
        o.workflowStatus === 'cancelado' &&
        typeof o.id === 'string' &&
        o.id.trim().length > 0
    )
    .map((o) => sanitizeId(o.id!));
  if (cancelledIds.length === 0) {
    return { deletedCount: 0 };
  }
  const uniqueIds = Array.from(new Set(cancelledIds));
  const CHUNK_SIZE = 400;
  let deletedCount = 0;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      batch.delete(doc(db, 'orders', id));
    });
    await batch.commit();
    deletedCount += chunk.length;
  }
  return { deletedCount };
}

export interface LaunchResetResult {
  ordersDeleted: number;
  financialDeleted: number;
  dailyMetricsDeleted: number;
  feeLogsDeleted: number;
  suggestionsDeleted: number;
  couriersReset: number;
  menuQuotasRestored: number;
  birthdayClaimsReset: number;
  communityWinnerCleared: boolean;
}

export interface FirstSaleResetResult {
  ordersDeleted: number;
  financialDeleted: number;
  dailyMetricsDeleted: number;
  couriersReset: number;
  menuQuotasRestored: number;
  birthdayClaimsReset: number;
  localKeysCleared: number;
}

/**
 * Admin pre-launch reset ("Zerar Pedidos e Ganhos — Pronto para a 1ª Venda"):
 * Removes all test orders, financial entries, and daily funnel metrics from Firestore,
 * releases couriers to 'disponivel', restores menu daily stock quotas, resets test
 * birthday gift claims, and clears local order/cart caches — while keeping 100% of
 * menu, neighborhoods, streets, fees, team, supplies, cost sheets, customers, and settings.
 */
export async function resetOrdersAndEarningsForFirstSale(): Promise<FirstSaleResetResult> {
  if (!hasVerifiedFirebaseAuth()) {
    throw new Error(
      'Conecte sua conta Google de Administrador para zerar os pedidos e ganhos na nuvem.'
    );
  }
  const CHUNK_SIZE = 400;

  const deleteEntireCollection = async (collectionName: string): Promise<number> => {
    const snap = await getDocs(collection(db, collectionName));
    if (snap.empty) return 0;
    const refs = snap.docs.map((d) => d.ref);
    for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      refs.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
    return refs.length;
  };

  let ordersDeleted = 0;
  let financialDeleted = 0;
  let dailyMetricsDeleted = 0;
  try {
    ordersDeleted = await deleteEntireCollection('orders');
    financialDeleted = await deleteEntireCollection('financial_entries');
    dailyMetricsDeleted = await deleteEntireCollection('daily_metrics');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'orders/financial_entries/daily_metrics');
  }

  let couriersReset = 0;
  try {
    const couriersSnap = await getDocs(collection(db, 'couriers'));
    if (!couriersSnap.empty) {
      const busyDocs = couriersSnap.docs.filter((d) => {
        const data = d.data() as { status?: string; activeOrderId?: unknown };
        return data.status !== 'disponivel' || data.activeOrderId !== undefined;
      });
      for (let i = 0; i < busyDocs.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const slice = busyDocs.slice(i, i + CHUNK_SIZE);
        slice.forEach((d) => {
          const data = d.data() as { activeOrderId?: unknown };
          const patch: Record<string, unknown> = {
            status: 'disponivel',
            updatedAt: serverTimestamp(),
          };
          if (data.activeOrderId !== undefined) {
            patch.activeOrderId = deleteField();
          }
          batch.update(d.ref, patch);
        });
        await batch.commit();
        couriersReset += slice.length;
      }
    }
  } catch (err) {
    console.warn('Falha parcial ao liberar motoboys durante reset:', err);
  }

  let menuQuotasRestored = 0;
  try {
    const menuSnap = await getDocs(collection(db, 'menu_items'));
    if (!menuSnap.empty) {
      const docsToRestore = menuSnap.docs.filter((d) => {
        const data = d.data() as {
          quantity?: number;
          sundayQuantity?: number | null;
          lunchDailyLimit?: number | null;
          sundayDailyLimit?: number | null;
        };
        const needsLunchRestore =
          typeof data.lunchDailyLimit === 'number' &&
          data.lunchDailyLimit >= 0 &&
          data.quantity !== data.lunchDailyLimit;
        const needsSundayRestore =
          typeof data.sundayDailyLimit === 'number' &&
          data.sundayDailyLimit >= 0 &&
          data.sundayQuantity !== data.sundayDailyLimit;
        return needsLunchRestore || needsSundayRestore;
      });
      for (let i = 0; i < docsToRestore.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const slice = docsToRestore.slice(i, i + CHUNK_SIZE);
        slice.forEach((d) => {
          const data = d.data() as {
            quantity?: number;
            sundayQuantity?: number | null;
            lunchDailyLimit?: number | null;
            sundayDailyLimit?: number | null;
          };
          const patch: Record<string, unknown> = {
            updatedAt: serverTimestamp(),
          };
          if (
            typeof data.lunchDailyLimit === 'number' &&
            data.lunchDailyLimit >= 0 &&
            data.quantity !== data.lunchDailyLimit
          ) {
            patch.quantity = data.lunchDailyLimit;
          }
          if (
            typeof data.sundayDailyLimit === 'number' &&
            data.sundayDailyLimit >= 0 &&
            data.sundayQuantity !== data.sundayDailyLimit
          ) {
            patch.sundayQuantity = data.sundayDailyLimit;
          }
          batch.update(d.ref, patch);
        });
        await batch.commit();
        menuQuotasRestored += slice.length;
      }
    }
  } catch (err) {
    console.warn('Falha parcial ao restaurar cotas de cardápio durante reset:', err);
  }

  let birthdayClaimsReset = 0;
  try {
    const profilesSnap = await getDocs(collection(db, 'customer_profiles'));
    if (!profilesSnap.empty) {
      const claimedProfiles = profilesSnap.docs.filter((d) => {
        const data = d.data() as { birthdayGiftClaimedYear?: number };
        return typeof data.birthdayGiftClaimedYear === 'number' && data.birthdayGiftClaimedYear > 0;
      });
      for (let i = 0; i < claimedProfiles.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const slice = claimedProfiles.slice(i, i + CHUNK_SIZE);
        slice.forEach((d) => {
          batch.update(d.ref, {
            birthdayGiftClaimedYear: 0,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        birthdayClaimsReset += slice.length;
      }
    }
  } catch (err) {
    console.warn('Falha parcial ao zerar resgates de aniversário durante reset:', err);
  }

  // Clear local IndexedDB offline queues, cached snapshots, and Workbox SWR orders cache
  await clearAllPendingOps();
  await clearLocalSnapshots();
  await clearWorkboxOrdersCache();

  // Clear local browser order/cart/shift-event test traces while preserving active admin session
  let localKeysCleared = 0;
  try {
    const exactKeys = new Set([
      'farofa_suburbana_orders_v1',
      'farofa_suburbana_cart_draft_v1',
      'farofa_packed_change_orders_v1',
      'farofa_last_printed_order_key_v1',
      'farofa_funnel_menu_view_date_v1',
    ]);
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (
        exactKeys.has(key) ||
        key.startsWith('farofa_shift_stock_events_') ||
        key.startsWith('fs_kds_prep11h_v1_') ||
        key.startsWith('fs_kds_closing_sent_v1_')
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    localKeysCleared = keysToRemove.length;
    window.dispatchEvent(new CustomEvent('farofa:orders-reset'));
  } catch {
    // ignore storage errors
  }

  // Clear transient server-side PIX / WhatsApp test queues (best-effort)
  try {
    const idToken = await auth.currentUser?.getIdToken().catch(() => null);
    await fetch('/api/admin/reset-runtime-orders', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FarofaAuth',
        ...(idToken ? { 'X-Firebase-Id-Token': idToken } : {}),
      },
      body: JSON.stringify({}),
    });
  } catch {
    // ignore network failure during optional RAM queue reset
  }

  return {
    ordersDeleted,
    financialDeleted,
    dailyMetricsDeleted,
    couriersReset,
    menuQuotasRestored,
    birthdayClaimsReset,
    localKeysCleared,
  };
}

/**
 * Developer pre-launch clean-slate tool ("Zerar Movimentos · Manter Cadastros"):
 * Removes ALL operational movements (orders, financial entries, daily metrics, fee audit logs,
 * test dish suggestions, active community winner), resets couriers to 'disponivel',
 * restores menu stock quotas to their configured daily limits, and resets test
 * birthday gift claims — while strictly preserving 100% of registrations
 * (menu_items, delivery_zones, delivery_locations, store_settings, site_cms,
 * staff, staff_invites, couriers, official_credentials, developer_credentials,
 * supply_items, dish_cost_sheets, prato_dia_schedules, customer_profiles, and developer_vault).
 */
export async function wipeAllTestTracesForLaunch(): Promise<LaunchResetResult> {
  const CHUNK_SIZE = 400;

  const deleteEntireCollection = async (collectionName: string): Promise<number> => {
    const snap = await getDocs(collection(db, collectionName));
    if (snap.empty) return 0;
    const refs = snap.docs.map((d) => d.ref);
    for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      refs.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
    return refs.length;
  };

  const ordersDeleted = await deleteEntireCollection('orders');
  const financialDeleted = await deleteEntireCollection('financial_entries');
  const dailyMetricsDeleted = await deleteEntireCollection('daily_metrics');
  const feeLogsDeleted = await deleteEntireCollection('delivery_fee_logs');
  const suggestionsDeleted = await deleteEntireCollection('dish_suggestions');

  // Reset couriers back to 'disponivel' strictly adhering to isValidCourier rules (no forbidden fields)
  let couriersReset = 0;
  const couriersSnap = await getDocs(collection(db, 'couriers'));
  if (!couriersSnap.empty) {
    const busyDocs = couriersSnap.docs.filter((d) => {
      const data = d.data() as { status?: string; activeOrderId?: unknown };
      return data.status !== 'disponivel' || data.activeOrderId !== undefined;
    });
    for (let i = 0; i < busyDocs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const slice = busyDocs.slice(i, i + CHUNK_SIZE);
      slice.forEach((d) => {
        const data = d.data() as { activeOrderId?: unknown };
        const patch: Record<string, unknown> = {
          status: 'disponivel',
          updatedAt: serverTimestamp(),
        };
        if (data.activeOrderId !== undefined) {
          patch.activeOrderId = deleteField();
        }
        batch.update(d.ref, patch);
      });
      await batch.commit();
      couriersReset += slice.length;
    }
  }

  // Restore menu_items stock quantities to their configured daily limits (keeping 100% of menu data)
  let menuQuotasRestored = 0;
  const menuSnap = await getDocs(collection(db, 'menu_items'));
  if (!menuSnap.empty) {
    const docsToRestore = menuSnap.docs.filter((d) => {
      const data = d.data() as {
        quantity?: number;
        sundayQuantity?: number | null;
        lunchDailyLimit?: number | null;
        sundayDailyLimit?: number | null;
      };
      const needsLunchRestore =
        typeof data.lunchDailyLimit === 'number' &&
        data.lunchDailyLimit >= 0 &&
        data.quantity !== data.lunchDailyLimit;
      const needsSundayRestore =
        typeof data.sundayDailyLimit === 'number' &&
        data.sundayDailyLimit >= 0 &&
        data.sundayQuantity !== data.sundayDailyLimit;
      return needsLunchRestore || needsSundayRestore;
    });
    for (let i = 0; i < docsToRestore.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const slice = docsToRestore.slice(i, i + CHUNK_SIZE);
      slice.forEach((d) => {
        const data = d.data() as {
          quantity?: number;
          sundayQuantity?: number | null;
          lunchDailyLimit?: number | null;
          sundayDailyLimit?: number | null;
        };
        const patch: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (
          typeof data.lunchDailyLimit === 'number' &&
          data.lunchDailyLimit >= 0 &&
          data.quantity !== data.lunchDailyLimit
        ) {
          patch.quantity = data.lunchDailyLimit;
        }
        if (
          typeof data.sundayDailyLimit === 'number' &&
          data.sundayDailyLimit >= 0 &&
          data.sundayQuantity !== data.sundayDailyLimit
        ) {
          patch.sundayQuantity = data.sundayDailyLimit;
        }
        batch.update(d.ref, patch);
      });
      await batch.commit();
      menuQuotasRestored += slice.length;
    }
  }

  // Keep 100% of customer profiles intact; only reset test birthday gift claims back to 0
  let birthdayClaimsReset = 0;
  const profilesSnap = await getDocs(collection(db, 'customer_profiles'));
  if (!profilesSnap.empty) {
    const claimedProfiles = profilesSnap.docs.filter((d) => {
      const data = d.data() as { birthdayGiftClaimedYear?: number };
      return typeof data.birthdayGiftClaimedYear === 'number' && data.birthdayGiftClaimedYear > 0;
    });
    for (let i = 0; i < claimedProfiles.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const slice = claimedProfiles.slice(i, i + CHUNK_SIZE);
      slice.forEach((d) => {
        batch.update(d.ref, {
          birthdayGiftClaimedYear: 0,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      birthdayClaimsReset += slice.length;
    }
  }

  // Clear active test community winner banner in app_settings/main without altering other settings
  let communityWinnerCleared = false;
  const appSettingsRef = doc(db, 'app_settings', 'main');
  const appSettingsSnap = await getDoc(appSettingsRef);
  if (appSettingsSnap.exists()) {
    const appData = appSettingsSnap.data() as { communityWinner?: unknown };
    if (appData.communityWinner) {
      await updateDoc(appSettingsRef, {
        communityWinner: null,
        updatedAt: serverTimestamp(),
      });
      communityWinnerCleared = true;
    }
  }

  await clearWorkboxOrdersCache();

  // Clear transient server-side PIX / WhatsApp test queues (best-effort)
  try {
    const idToken = await auth.currentUser?.getIdToken().catch(() => null);
    await fetch('/api/admin/reset-runtime-orders', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FarofaAuth',
        ...(idToken ? { 'X-Firebase-Id-Token': idToken } : {}),
      },
      body: JSON.stringify({}),
    });
  } catch {
    // ignore network failure during optional RAM queue reset
  }

  return {
    ordersDeleted,
    financialDeleted,
    dailyMetricsDeleted,
    feeLogsDeleted,
    suggestionsDeleted,
    couriersReset,
    menuQuotasRestored,
    birthdayClaimsReset,
    communityWinnerCleared,
  };
}

// --- Admin Settings, Catalog, Zones, Couriers, Staff, Finance ---
export async function saveStoreSettings(
  settings: StoreSettings,
  userUid: string
): Promise<void> {
  const cleanOwnerPhone = (settings.ownerPhone || OWNER_DEFAULT_PHONE).trim().slice(0, 25);
  const rawOwnerEmails = Array.isArray(settings.ownerEmails) ? settings.ownerEmails : [];
  const normalizedOwnerEmails = Array.from(
    new Set([
      OWNER_PRIMARY_EMAIL.toLowerCase(),
      ...rawOwnerEmails
        .map((e) => String(e || '').trim().toLowerCase().slice(0, 160))
        .filter((e) => e.includes('@')),
      BOOTSTRAP_ADMIN_EMAIL.toLowerCase(),
    ])
  ).slice(0, 20);

  const rawJobTitles = Array.isArray(settings.staffJobTitles)
    ? settings.staffJobTitles
        .map((t) => String(t || '').trim().slice(0, 80))
        .filter(Boolean)
    : [];
  const normalizedJobTitles =
    rawJobTitles.length > 0
      ? Array.from(new Set(rawJobTitles)).slice(0, 40)
      : DEFAULT_STAFF_JOB_TITLES;

  const linkValidation = validateOfficialAppLink(settings.publicAppUrl);
  if (!linkValidation.valid) {
    throw new Error(
      linkValidation.error ||
        'O link oficial do app precisa conter "farofasuburbana".'
    );
  }

  try {
    await setDoc(doc(db, 'store_settings', 'main'), {
      ...settings,
      whatsappDigits: normalizeWhatsappDigitsForWaMe(
        settings.whatsappDigits,
        settings.whatsapp
      ),
      hours: (settings.hours || '').trim().slice(0, 80),
      pixKey: (settings.pixKey || '').trim().slice(0, 120),
      pixHolder: (settings.pixHolder || '').trim().slice(0, 120),
      pixBank: (settings.pixBank || '').trim().slice(0, 80),
      pixEnabled: settings.pixEnabled !== false,
      ownerPhone: cleanOwnerPhone,
      ownerEmails: normalizedOwnerEmails,
      staffJobTitles: normalizedJobTitles,
      blockScreenCapture: settings.blockScreenCapture === true,
      publicAppUrl: sanitizePersistedPublicAppUrl(linkValidation.normalizedUrl),
      promoCoupons: sanitizePromoCouponsList(settings.promoCoupons),
      sharedDeliveryConfig: sanitizeSharedDeliveryConfig(settings.sharedDeliveryConfig),
      updatedBy: userUid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'store_settings/main');
  }
}

export interface MenuItemImageAuditInput {
  changed: boolean;
  uid?: string;
  name?: string;
  email?: string;
}

export async function saveMenuItem(
  item: MenuItemRecord,
  imageAudit?: MenuItemImageAuditInput
): Promise<void> {
  const id = sanitizeId(item.id);
  const cleanPromoBadge = (item.promoBadge || '').trim().slice(0, 24);
  const payload: Record<string, unknown> = {
    id,
    name: item.name,
    description: item.description || '',
    category: item.category,
    subCategory: item.subCategory || '',
    price: Number(item.price) || 0,
    image: item.image || '',
    ...(cleanPromoBadge ? { promoBadge: cleanPromoBadge } : {}),
    isSpecial: Boolean(item.isSpecial),
    active: item.active !== false,
    quantity:
      typeof item.quantity === 'number' && !Number.isNaN(item.quantity)
        ? Math.max(0, Math.round(item.quantity))
        : 0,
    sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : 50,
    updatedAt: serverTimestamp(),
  };

  if (item.sundayQuantity === null) {
    payload.sundayQuantity = null;
  } else if (
    typeof item.sundayQuantity === 'number' &&
    !Number.isNaN(item.sundayQuantity)
  ) {
    payload.sundayQuantity = Math.max(0, Math.round(item.sundayQuantity));
  }

  if (
    typeof item.lunchDailyLimit === 'number' &&
    !Number.isNaN(item.lunchDailyLimit)
  ) {
    payload.lunchDailyLimit = Math.max(0, Math.round(item.lunchDailyLimit));
  }

  if (
    typeof item.sundayDailyLimit === 'number' &&
    !Number.isNaN(item.sundayDailyLimit)
  ) {
    payload.sundayDailyLimit = Math.max(0, Math.round(item.sundayDailyLimit));
  }

  const effectiveActorUid =
    imageAudit?.uid?.trim() || auth.currentUser?.uid || '';

  if (imageAudit?.changed && effectiveActorUid) {
    payload.imageUpdatedAt = serverTimestamp();
    payload.imageUpdatedByUid = effectiveActorUid.slice(0, 128);
    const actorName = (
      imageAudit.name ||
      auth.currentUser?.displayName ||
      'Gestor'
    )
      .trim()
      .slice(0, 120);
    if (actorName) {
      payload.imageUpdatedByName = actorName;
    }
    const actorEmail = (imageAudit.email || auth.currentUser?.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    if (actorEmail) {
      payload.imageUpdatedByEmail = actorEmail;
    }
  } else {
    // Preserve existing image change audit metadata untouched on non-image edits
    if (item.imageUpdatedAt !== undefined && item.imageUpdatedAt !== null) {
      payload.imageUpdatedAt = item.imageUpdatedAt;
    }
    if (item.imageUpdatedByUid?.trim()) {
      payload.imageUpdatedByUid = item.imageUpdatedByUid.trim().slice(0, 128);
    }
    if (item.imageUpdatedByName?.trim()) {
      payload.imageUpdatedByName = item.imageUpdatedByName.trim().slice(0, 120);
    }
    if (item.imageUpdatedByEmail?.trim()) {
      payload.imageUpdatedByEmail = item.imageUpdatedByEmail
        .trim()
        .toLowerCase()
        .slice(0, 160);
    }
  }

  try {
    await setDoc(doc(db, 'menu_items', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `menu_items/${id}`);
  }
}

export async function updateMenuItemShiftStock(
  itemId: string,
  patch: {
    quantity?: number;
    sundayQuantity?: number | null;
    active?: boolean;
  },
  fallbackItem?: MenuItemRecord
): Promise<void> {
  const id = sanitizeId(itemId);
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.quantity === 'number' && !Number.isNaN(patch.quantity)) {
    cleanPatch.quantity = Math.max(0, Math.round(patch.quantity));
  }
  if (patch.sundayQuantity === null) {
    cleanPatch.sundayQuantity = null;
  } else if (
    typeof patch.sundayQuantity === 'number' &&
    !Number.isNaN(patch.sundayQuantity)
  ) {
    cleanPatch.sundayQuantity = Math.max(0, Math.round(patch.sundayQuantity));
  }
  if (typeof patch.active === 'boolean') {
    cleanPatch.active = patch.active;
  }
  try {
    await updateDoc(doc(db, 'menu_items', id), cleanPatch);
  } catch (err) {
    if (fallbackItem) {
      try {
        await saveMenuItem({
          ...fallbackItem,
          ...(typeof patch.quantity === 'number' && !Number.isNaN(patch.quantity)
            ? { quantity: Math.max(0, Math.round(patch.quantity)) }
            : {}),
          ...(patch.sundayQuantity === null
            ? { sundayQuantity: undefined }
            : typeof patch.sundayQuantity === 'number' && !Number.isNaN(patch.sundayQuantity)
              ? { sundayQuantity: Math.max(0, Math.round(patch.sundayQuantity)) }
              : {}),
          ...(typeof patch.active === 'boolean' ? { active: patch.active } : {}),
        });
        return;
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.WRITE, `menu_items/${id}`);
      }
    }
    handleFirestoreError(err, OperationType.UPDATE, `menu_items/${id}`);
  }
}

export async function resetShiftStockToQuotas(
  menuItems: MenuItemRecord[],
  shift: StockShift
): Promise<number> {
  const batch = writeBatch(db);
  let count = 0;

  for (const item of menuItems) {
    const id = sanitizeId(item.id);
    if (shift === 'domingo') {
      const targetQuota =
        typeof item.sundayDailyLimit === 'number'
          ? Math.max(0, Math.round(item.sundayDailyLimit))
          : typeof item.lunchDailyLimit === 'number'
          ? Math.max(0, Math.round(item.lunchDailyLimit))
          : item.category === 'prato'
          ? 20
          : 15;
      batch.update(doc(db, 'menu_items', id), {
        sundayQuantity: targetQuota,
        updatedAt: serverTimestamp(),
      });
      count += 1;
    } else {
      const targetQuota =
        typeof item.lunchDailyLimit === 'number'
          ? Math.max(0, Math.round(item.lunchDailyLimit))
          : item.category === 'prato'
          ? 30
          : 25;
      batch.update(doc(db, 'menu_items', id), {
        quantity: targetQuota,
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
  }

  if (count === 0) return 0;
  try {
    await batch.commit();
    return count;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'menu_items/reset_shift_stock');
  }
}

export async function deductStockForOrderIfNeeded(
  order: CompletedOrder,
  menuItems: MenuItemRecord[]
): Promise<{ deductedCount: number; alreadyDeducted: boolean }> {
  if (!order.id || order.isTestOrder === true || order.stockDeducted === true) {
    return { deductedCount: 0, alreadyDeducted: true };
  }

  const orderId = sanitizeId(order.id);
  const orderRef = doc(db, 'orders', orderId);

  const targetShift: StockShift = order.schedule?.isScheduled
    ? 'domingo'
    : isSundayInRio(new Date(order.createdAtMs || Date.now()))
    ? 'domingo'
    : 'almoco';

  const consumption = new Map<string, number>();

  for (const d of order.dishes || []) {
    const rawDish = d as unknown as {
      dishId?: string;
      dish?: { id?: string };
    };
    const id = rawDish.dish?.id || rawDish.dishId;
    if (id) {
      consumption.set(id, (consumption.get(id) || 0) + 1);
    }
  }

  const seenPortionIds = new Set<string>();
  for (const p of order.portions || []) {
    const rawPortion = p as unknown as {
      itemId?: string;
      item?: { id?: string };
      quantity?: number;
    };
    const id = rawPortion.item?.id || rawPortion.itemId;
    const qty = Math.max(1, Number(rawPortion.quantity) || 1);
    if (id) {
      seenPortionIds.add(id);
      consumption.set(id, (consumption.get(id) || 0) + qty);
    }
  }

  for (const b of order.beverages || []) {
    const rawBev = b as unknown as {
      itemId?: string;
      item?: { id?: string };
      quantity?: number;
    };
    const id = rawBev.item?.id || rawBev.itemId;
    const qty = Math.max(1, Number(rawBev.quantity) || 1);
    if (id && !seenPortionIds.has(id)) {
      consumption.set(id, (consumption.get(id) || 0) + qty);
    }
  }

  const knownIds = new Set(menuItems.map((m) => m.id));
  const itemEntries = Array.from(consumption.entries()).filter(([id]) => knownIds.has(id));

  try {
    return await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        return { deductedCount: 0, alreadyDeducted: false };
      }
      const existingData = orderSnap.data();
      if (existingData.isTestOrder === true || existingData.stockDeducted === true) {
        return { deductedCount: 0, alreadyDeducted: true };
      }

      // Read all menu items atomically before writing (Firestore transaction rule)
      const itemSnaps = await Promise.all(
        itemEntries.map(async ([itemId, usedQty]) => {
          const itemRef = doc(db, 'menu_items', sanitizeId(itemId));
          const snap = await tx.get(itemRef);
          return { itemRef, snap, usedQty };
        })
      );

      let deductedCount = 0;
      for (const { itemRef, snap, usedQty } of itemSnaps) {
        if (!snap.exists()) continue;
        const data = snap.data();
        if (targetShift === 'domingo' && typeof data.sundayQuantity === 'number') {
          const nextSun = Math.max(0, data.sundayQuantity - usedQty);
          tx.update(itemRef, {
            sundayQuantity: nextSun,
            updatedAt: serverTimestamp(),
          });
          deductedCount += usedQty;
        } else if (typeof data.quantity === 'number') {
          const nextQty = Math.max(0, data.quantity - usedQty);
          tx.update(itemRef, {
            quantity: nextQty,
            updatedAt: serverTimestamp(),
          });
          deductedCount += usedQty;
        }
      }

      tx.update(orderRef, {
        stockDeducted: true,
        updatedAt: serverTimestamp(),
      });

      return { deductedCount, alreadyDeducted: false };
    });
  } catch (err) {
    console.warn('Baixa automática de estoque ignorada:', err);
    return { deductedCount: 0, alreadyDeducted: false };
  }
}

export async function restoreStockForCancelledOrderIfNeeded(
  order: CompletedOrder,
  menuItems: MenuItemRecord[]
): Promise<{ restoredCount: number; alreadyRestoredOrNotDeducted: boolean }> {
  if (!order.id || order.isTestOrder === true || order.stockRestored === true) {
    return { restoredCount: 0, alreadyRestoredOrNotDeducted: true };
  }

  const orderId = sanitizeId(order.id);
  const orderRef = doc(db, 'orders', orderId);

  const targetShift: StockShift = order.schedule?.isScheduled
    ? 'domingo'
    : isSundayInRio(new Date(order.createdAtMs || Date.now()))
    ? 'domingo'
    : 'almoco';

  const consumption = new Map<string, number>();

  for (const d of order.dishes || []) {
    const rawDish = d as unknown as {
      dishId?: string;
      dish?: { id?: string };
    };
    const id = rawDish.dish?.id || rawDish.dishId;
    if (id) {
      consumption.set(id, (consumption.get(id) || 0) + 1);
    }
  }

  const seenPortionIds = new Set<string>();
  for (const p of order.portions || []) {
    const rawPortion = p as unknown as {
      itemId?: string;
      item?: { id?: string };
      quantity?: number;
    };
    const id = rawPortion.item?.id || rawPortion.itemId;
    const qty = Math.max(1, Number(rawPortion.quantity) || 1);
    if (id) {
      seenPortionIds.add(id);
      consumption.set(id, (consumption.get(id) || 0) + qty);
    }
  }

  for (const b of order.beverages || []) {
    const rawBev = b as unknown as {
      itemId?: string;
      item?: { id?: string };
      quantity?: number;
    };
    const id = rawBev.item?.id || rawBev.itemId;
    const qty = Math.max(1, Number(rawBev.quantity) || 1);
    if (id && !seenPortionIds.has(id)) {
      consumption.set(id, (consumption.get(id) || 0) + qty);
    }
  }

  const knownIds = new Set(menuItems.map((m) => m.id));
  const itemEntries = Array.from(consumption.entries()).filter(([id]) => knownIds.has(id));

  try {
    return await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        return { restoredCount: 0, alreadyRestoredOrNotDeducted: true };
      }
      const existingData = orderSnap.data();
      if (
        existingData.isTestOrder === true ||
        existingData.stockDeducted !== true ||
        existingData.stockRestored === true
      ) {
        return { restoredCount: 0, alreadyRestoredOrNotDeducted: true };
      }

      const itemSnaps = await Promise.all(
        itemEntries.map(async ([itemId, usedQty]) => {
          const itemRef = doc(db, 'menu_items', sanitizeId(itemId));
          const snap = await tx.get(itemRef);
          return { itemRef, snap, usedQty };
        })
      );

      let restoredCount = 0;
      for (const { itemRef, snap, usedQty } of itemSnaps) {
        if (!snap.exists()) continue;
        const data = snap.data();
        if (targetShift === 'domingo' && typeof data.sundayQuantity === 'number') {
          tx.update(itemRef, {
            sundayQuantity: increment(usedQty),
            updatedAt: serverTimestamp(),
          });
          restoredCount += usedQty;
        } else if (typeof data.quantity === 'number') {
          tx.update(itemRef, {
            quantity: increment(usedQty),
            updatedAt: serverTimestamp(),
          });
          restoredCount += usedQty;
        }
      }

      tx.update(orderRef, {
        stockRestored: true,
        updatedAt: serverTimestamp(),
      });

      return { restoredCount, alreadyRestoredOrNotDeducted: false };
    });
  } catch (err) {
    console.warn('Estorno automático de estoque ao cancelar ignorado:', err);
    return { restoredCount: 0, alreadyRestoredOrNotDeducted: false };
  }
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'menu_items', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `menu_items/${itemId}`);
  }
}

export interface FeeAuditActor {
  uid?: string;
  name?: string;
  email?: string;
}

function resolveFeeAuditActor(actor?: FeeAuditActor): {
  uid: string;
  name: string;
  email: string;
} {
  const current = auth.currentUser;
  const uid = sanitizeId(actor?.uid || current?.uid || 'admin');
  const email = (actor?.email || current?.email || BOOTSTRAP_ADMIN_EMAIL)
    .trim()
    .slice(0, 160);
  const name = (actor?.name || current?.displayName || email || 'Administrador')
    .trim()
    .slice(0, 120);
  return { uid, name, email };
}

function buildAuditLogDoc(params: {
  targetType: 'bairro' | 'local' | 'lote';
  targetId: string;
  targetName: string;
  neighborhood: string;
  action: FeeAuditAction;
  previousFee: number | null;
  newFee: number;
  previousRule?: 'padrao' | 'individual' | 'nenhuma';
  newRule?: 'padrao' | 'individual';
  affectedLocationsCount?: number;
  note?: string;
  actor: { uid: string; name: string; email: string };
}): { id: string; payload: Record<string, unknown> } {
  const id = sanitizeId(
    `fee-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  );
  const payload: Record<string, unknown> = {
    id,
    targetType: params.targetType,
    targetId: params.targetId.slice(0, 128),
    targetName: params.targetName.slice(0, 200),
    neighborhood: params.neighborhood.slice(0, 120),
    action: params.action,
    previousFee: params.previousFee,
    newFee: Number(params.newFee),
    changedByUid: params.actor.uid,
    changedByName: params.actor.name,
    changedByEmail: params.actor.email,
    changedAt: serverTimestamp(),
  };
  if (params.previousRule) payload.previousRule = params.previousRule;
  if (params.newRule) payload.newRule = params.newRule;
  if (typeof params.affectedLocationsCount === 'number') {
    payload.affectedLocationsCount = params.affectedLocationsCount;
  }
  if (params.note) payload.note = params.note.slice(0, 300);
  return { id, payload };
}

function sanitizeServiceModeField(
  raw: unknown
): 'normal' | 'ponto_encontro' | 'nao_atendida' | undefined {
  if (raw === 'normal' || raw === 'ponto_encontro' || raw === 'nao_atendida') {
    return raw;
  }
  return undefined;
}

function buildDeliveryZonePayload(
  zone: DeliveryZone,
  id: string,
  actor: FeeAuditActor,
  feeOverride?: number
): Record<string, unknown> {
  const {
    updatedAtMs: _ignoreMs,
    serviceMode: rawServiceMode,
    courierGuidance: rawCourierGuidance,
    ...cleanZone
  } = zone;
  const cleanMode = sanitizeServiceModeField(rawServiceMode);
  const cleanGuidance = String(rawCourierGuidance || '').trim().slice(0, 240);
  const payload: Record<string, unknown> = {
    ...cleanZone,
    id,
    neighborhood: String(zone.neighborhood || '').trim().slice(0, 120),
    streets: String(zone.streets || '').trim().slice(0, 400),
    fee: typeof feeOverride === 'number' ? Number(feeOverride) : Number(zone.fee),
    updatedByUid: actor.uid,
    updatedByName: actor.name,
    updatedByEmail: actor.email,
    updatedAt: serverTimestamp(),
  };
  if (cleanMode) payload.serviceMode = cleanMode;
  if (cleanGuidance) payload.courierGuidance = cleanGuidance;
  return payload;
}

export async function saveDeliveryZone(
  zone: DeliveryZone,
  options?: {
    actor?: FeeAuditActor;
    previousZone?: DeliveryZone | null;
    skipAuditLog?: boolean;
  }
): Promise<void> {
  const id = sanitizeId(zone.id);
  const actor = resolveFeeAuditActor(options?.actor);
  const prev = options?.previousZone;
  const shouldLog =
    !options?.skipAuditLog &&
    (!prev || Number(prev.fee) !== Number(zone.fee));

  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'delivery_zones', id),
      buildDeliveryZonePayload(zone, id, actor)
    );

    if (shouldLog) {
      const log = buildAuditLogDoc({
        targetType: 'bairro',
        targetId: id,
        targetName: zone.neighborhood,
        neighborhood: zone.neighborhood,
        action: prev ? 'taxa_padrao_bairro' : 'criacao_bairro',
        previousFee: prev ? Number(prev.fee) : null,
        newFee: Number(zone.fee),
        previousRule: prev ? 'padrao' : 'nenhuma',
        newRule: 'padrao',
        note: prev
          ? `Taxa padrão do bairro alterada de R$ ${Number(prev.fee).toFixed(2)} para R$ ${Number(zone.fee).toFixed(2)}.`
          : `Bairro cadastrado com taxa padrão R$ ${Number(zone.fee).toFixed(2)}.`,
        actor,
      });
      batch.set(doc(db, 'delivery_fee_logs', log.id), log.payload);
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `delivery_zones/${id}`);
  }
}

export async function deleteDeliveryZone(zoneId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'delivery_zones', zoneId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `delivery_zones/${zoneId}`);
  }
}

export async function saveDeliveryLocation(
  loc: DeliveryLocation,
  zone?: DeliveryZone,
  options?: {
    actor?: FeeAuditActor;
    previousLocation?: DeliveryLocation | null;
    actionOverride?: FeeAuditAction;
    noteOverride?: string;
  }
): Promise<void> {
  const id = sanitizeId(loc.id);
  const effectiveFee = computeEffectiveFee(loc, zone);
  const actor = resolveFeeAuditActor(options?.actor);
  const prev = options?.previousLocation;
  const prevEffective = prev ? computeEffectiveFee(prev, zone) : null;
  const ruleChanged =
    prev !== undefined &&
    prev !== null &&
    prev.usesZoneDefaultFee !== loc.usesZoneDefaultFee;
  const feeChanged = prevEffective === null || prevEffective !== effectiveFee;
  const shouldLog = !prev || ruleChanged || feeChanged;

  let action: FeeAuditAction = options?.actionOverride || 'edicao_local';
  if (!options?.actionOverride) {
    if (!prev) action = 'criacao_local';
    else if (!loc.usesZoneDefaultFee) action = 'taxa_individual';
    else if (ruleChanged && loc.usesZoneDefaultFee) action = 'retorno_padrao';
  }

  try {
    const batch = writeBatch(db);
    const {
      updatedAtMs: _ignoreMs,
      updatedAt: _ignoreTs,
      classification: rawClassification,
      subClassification: rawSubClassification,
      subSectors: rawSubSectors,
      ceps: rawCeps,
      aliases: rawAliases,
      defaultNumber: rawDefaultNumber,
      complexStructure: rawComplexStructure,
      serviceMode: rawServiceMode,
      courierGuidance: rawCourierGuidance,
      ...cleanLoc
    } = loc;
    const cleanClassification = String(rawClassification || '').trim().slice(0, 100);
    const cleanSubClassification = String(rawSubClassification || '').trim().slice(0, 100);
    const cleanSubSectors = sanitizeDeliveryLocationSubSectors(rawSubSectors);
    const cleanCeps = Array.isArray(rawCeps)
      ? Array.from(
          new Set(
            rawCeps
              .map((c) => String(c || '').trim().slice(0, 12))
              .filter(Boolean)
          )
        ).slice(0, 10)
      : [];
    const cleanAliases = sanitizeDeliveryLocationSubSectors(rawAliases);
    const cleanDefaultNumber = String(rawDefaultNumber || '').trim().slice(0, 24);
    const cleanServiceMode = sanitizeServiceModeField(rawServiceMode);
    const cleanCourierGuidance = String(rawCourierGuidance || '').trim().slice(0, 240);
    const locationPayload: Record<string, unknown> = {
      ...cleanLoc,
      id,
      neighborhood: (zone?.neighborhood || loc.neighborhood).slice(0, 120),
      name: loc.name.slice(0, 180),
      reference: (loc.reference || '').slice(0, 240),
      reviewNote: (loc.reviewNote || '').slice(0, 300),
      effectiveFee,
      updatedByUid: actor.uid,
      updatedByName: actor.name,
      updatedByEmail: actor.email,
      updatedAt: serverTimestamp(),
    };
    if (cleanClassification) locationPayload.classification = cleanClassification;
    if (cleanSubClassification) locationPayload.subClassification = cleanSubClassification;
    if (cleanSubSectors.length > 0) locationPayload.subSectors = cleanSubSectors;
    if (cleanCeps.length > 0) locationPayload.ceps = cleanCeps;
    if (cleanAliases.length > 0) locationPayload.aliases = cleanAliases;
    if (cleanDefaultNumber) locationPayload.defaultNumber = cleanDefaultNumber;
    if (rawComplexStructure) locationPayload.complexStructure = rawComplexStructure;
    if (cleanServiceMode) locationPayload.serviceMode = cleanServiceMode;
    if (cleanCourierGuidance) locationPayload.courierGuidance = cleanCourierGuidance;

    batch.set(doc(db, 'delivery_locations', id), locationPayload);

    if (shouldLog) {
      const log = buildAuditLogDoc({
        targetType: 'local',
        targetId: id,
        targetName: loc.name,
        neighborhood: zone?.neighborhood || loc.neighborhood,
        action,
        previousFee: prevEffective,
        newFee: effectiveFee,
        previousRule: prev
          ? prev.usesZoneDefaultFee
            ? 'padrao'
            : 'individual'
          : 'nenhuma',
        newRule: loc.usesZoneDefaultFee ? 'padrao' : 'individual',
        note:
          options?.noteOverride ||
          (!prev
            ? `Local cadastrado (${loc.usesZoneDefaultFee ? 'herda padrão do bairro' : 'taxa individual'}).`
            : loc.usesZoneDefaultFee
              ? `Regra definida para taxa padrão do bairro (R$ ${effectiveFee.toFixed(2)}).`
              : `Taxa individual definida em R$ ${effectiveFee.toFixed(2)}.`),
        actor,
      });
      batch.set(doc(db, 'delivery_fee_logs', log.id), log.payload);
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `delivery_locations/${id}`);
  }
}

export async function deleteDeliveryLocation(locationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'delivery_locations', locationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `delivery_locations/${locationId}`);
  }
}

export async function applyNeighborhoodDefaultFee(
  zone: DeliveryZone,
  newFee: number,
  currentLocations: DeliveryLocation[],
  options?: {
    actor?: FeeAuditActor;
    previousFee?: number;
  }
): Promise<{ updatedInheritedCount: number }> {
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const zoneId = sanitizeId(zone.id);
  const zoneLocations = currentLocations.filter((l) => l.zoneId === zoneId);
  const actor = resolveFeeAuditActor(options?.actor);
  const previousFee =
    typeof options?.previousFee === 'number' ? options.previousFee : Number(zone.fee);

  ops.push((b) =>
    b.set(
      doc(db, 'delivery_zones', zoneId),
      buildDeliveryZonePayload(zone, zoneId, actor, Number(newFee))
    )
  );

  let updatedInheritedCount = 0;
  for (const loc of zoneLocations) {
    if (loc.usesZoneDefaultFee) {
      updatedInheritedCount++;
      ops.push((b) =>
        b.update(doc(db, 'delivery_locations', loc.id), {
          effectiveFee: Number(newFee),
          neighborhood: zone.neighborhood.slice(0, 120),
          updatedByUid: actor.uid,
          updatedByName: actor.name,
          updatedByEmail: actor.email,
          updatedAt: serverTimestamp(),
        })
      );
    } else if (loc.neighborhood !== zone.neighborhood) {
      ops.push((b) =>
        b.update(doc(db, 'delivery_locations', loc.id), {
          neighborhood: zone.neighborhood.slice(0, 120),
          updatedByUid: actor.uid,
          updatedByName: actor.name,
          updatedByEmail: actor.email,
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  const log = buildAuditLogDoc({
    targetType: 'bairro',
    targetId: zoneId,
    targetName: zone.neighborhood,
    neighborhood: zone.neighborhood,
    action: 'taxa_padrao_bairro',
    previousFee,
    newFee: Number(newFee),
    previousRule: 'padrao',
    newRule: 'padrao',
    affectedLocationsCount: updatedInheritedCount,
    note: `Taxa padrão de ${zone.neighborhood} atualizada para R$ ${Number(newFee).toFixed(2)}. ${updatedInheritedCount} local(is) herdando padrão foram sincronizados.`,
    actor,
  });
  ops.push((b) => b.set(doc(db, 'delivery_fee_logs', log.id), log.payload));

  try {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      ops.slice(i, i + 400).forEach((fn) => fn(batch));
      await batch.commit();
    }
    return { updatedInheritedCount };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `delivery_zones/${zoneId}`);
  }
}

export async function deleteZoneWithLocations(
  zoneId: string,
  currentLocations: DeliveryLocation[]
): Promise<void> {
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  ops.push((b) => b.delete(doc(db, 'delivery_zones', zoneId)));
  currentLocations
    .filter((l) => l.zoneId === zoneId)
    .forEach((loc) => {
      ops.push((b) => b.delete(doc(db, 'delivery_locations', loc.id)));
    });

  try {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      ops.slice(i, i + 400).forEach((fn) => fn(batch));
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `delivery_zones/${zoneId}`);
  }
}

export interface SyncOfficialCatalogResult {
  addedZones: number;
  addedLocations: number;
  updatedLocations: number;
  removedLegacyLocations: number;
}

export async function syncOfficialDeliveryCatalog(
  existingZones: DeliveryZone[],
  existingLocations: DeliveryLocation[],
  options?: {
    actor?: FeeAuditActor;
    preserveCustomFees?: boolean;
  }
): Promise<SyncOfficialCatalogResult> {
  const preserveCustomFees = options?.preserveCustomFees !== false;
  const seedZones = buildSeedDeliveryZones();
  const seedLocations = buildSeedDeliveryLocations();
  const resolvedActor = resolveFeeAuditActor(options?.actor);

  const existingZoneMap = new Map<string, DeliveryZone>(
    existingZones.map((z) => [z.id, z])
  );
  const existingLocMap = new Map<string, DeliveryLocation>(
    existingLocations.map((l) => [l.id, l])
  );

  // Also map target canonical IDs -> legacy renamed records so custom fees carry over seamlessly
  const renamedSourceByTargetId = new Map<string, DeliveryLocation>();
  Object.entries(LEGACY_RENAMED_LOCATION_ID_MAP).forEach(([oldId, newId]) => {
    const legacyRec = existingLocMap.get(oldId);
    if (legacyRec && !renamedSourceByTargetId.has(newId)) {
      renamedSourceByTargetId.set(newId, legacyRec);
    }
  });

  const resolvedZoneMap = new Map<string, DeliveryZone>(existingZoneMap);
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  let addedZones = 0;
  let addedLocations = 0;
  let updatedLocations = 0;
  let removedLegacyLocations = 0;

  const existingCanonicalByZone = new Set<string>(
    existingLocations.map((l) => `${l.zoneId}::${canonicalLocationKey(l.name, l.locationType)}`)
  );

  // 1. Reconcile official neighborhoods
  for (const seedZone of seedZones) {
    const existing = existingZoneMap.get(seedZone.id);
    if (!existing) {
      addedZones++;
      resolvedZoneMap.set(seedZone.id, seedZone);
      ops.push((b) =>
        b.set(doc(db, 'delivery_zones', seedZone.id), {
          ...seedZone,
          updatedByUid: resolvedActor.uid,
          updatedByName: resolvedActor.name,
          updatedByEmail: resolvedActor.email,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      const existingFee = Number(existing.fee ?? 0);
      const seedFee = Number(seedZone.fee ?? 0);
      const nextFee = preserveCustomFees
        ? existingFee > 0
          ? existingFee
          : seedFee
        : seedFee;
      const needsZoneSync =
        existing.neighborhood !== seedZone.neighborhood ||
        existing.streets !== seedZone.streets ||
        existingFee !== nextFee;

      const mergedZone: DeliveryZone = {
        ...existing,
        neighborhood: seedZone.neighborhood,
        streets: seedZone.streets,
        fee: nextFee,
        estimatedMinutes: existing.estimatedMinutes || seedZone.estimatedMinutes,
        active: preserveCustomFees ? existing.active : true,
      };
      resolvedZoneMap.set(seedZone.id, mergedZone);

      if (needsZoneSync) {
        ops.push((b) =>
          b.set(
            doc(db, 'delivery_zones', seedZone.id),
            buildDeliveryZonePayload(mergedZone, seedZone.id, resolvedActor, nextFee)
          )
        );
      }
    }
  }

  // 2. Reconcile official locations (skipping canonical duplicates per zone)
  for (const seedLoc of seedLocations) {
    const existing = existingLocMap.get(seedLoc.id);
    const renamedPrev = !existing ? renamedSourceByTargetId.get(seedLoc.id) : undefined;
    const feeSource = existing || renamedPrev;
    const parentZone = resolvedZoneMap.get(seedLoc.zoneId);
    const canonicalKey = `${seedLoc.zoneId}::${canonicalLocationKey(seedLoc.name, seedLoc.locationType)}`;

    // Avoid duplicating a street/sector that an admin already registered under a custom ID
    if (!existing && !renamedPrev && existingCanonicalByZone.has(canonicalKey)) {
      continue;
    }

    const seedHasIndividualFee =
      !seedLoc.usesZoneDefaultFee &&
      typeof seedLoc.individualFee === 'number' &&
      seedLoc.individualFee >= 0;

    let usesZoneDefaultFee: boolean;
    let individualFee: number | null;

    if (!preserveCustomFees || !feeSource) {
      usesZoneDefaultFee = seedLoc.usesZoneDefaultFee;
      individualFee = seedLoc.individualFee;
    } else if (!feeSource.usesZoneDefaultFee && feeSource.individualFee != null) {
      // Preserve admin's explicit individual fee
      usesZoneDefaultFee = false;
      individualFee = feeSource.individualFee;
    } else if (seedHasIndividualFee && Number(feeSource.effectiveFee || 0) === 0) {
      // Upgrade previously zero-fee locations to their new official individual fee
      usesZoneDefaultFee = false;
      individualFee = seedLoc.individualFee;
    } else {
      usesZoneDefaultFee = Boolean(feeSource.usesZoneDefaultFee);
      individualFee = feeSource.usesZoneDefaultFee ? null : feeSource.individualFee;
    }

    const active = preserveCustomFees && feeSource ? Boolean(feeSource.active) : true;
    const effectiveFee = computeEffectiveFee(
      { usesZoneDefaultFee, individualFee },
      parentZone
    );

    const nextClassification =
      (preserveCustomFees && existing?.classification) || seedLoc.classification || '';
    const nextSubClassification =
      (preserveCustomFees && existing?.subClassification) ||
      seedLoc.subClassification ||
      '';
    const nextSubSectors = sanitizeDeliveryLocationSubSectors(
      preserveCustomFees && existing?.subSectors && existing.subSectors.length > 0
        ? [...existing.subSectors, ...(seedLoc.subSectors || [])]
        : seedLoc.subSectors || []
    );

    const buildLocPayload = () => {
      const payload: Record<string, unknown> = {
        id: seedLoc.id,
        zoneId: seedLoc.zoneId,
        neighborhood: parentZone?.neighborhood || seedLoc.neighborhood,
        name: seedLoc.name,
        reference: seedLoc.reference || '',
        locationType: seedLoc.locationType,
        usesZoneDefaultFee,
        individualFee,
        effectiveFee,
        active,
        reviewPending: false,
        reviewNote: '',
        updatedByUid: resolvedActor.uid,
        updatedByName: resolvedActor.name,
        updatedByEmail: resolvedActor.email,
        updatedAt: serverTimestamp(),
      };
      if (nextClassification) payload.classification = nextClassification.slice(0, 100);
      if (nextSubClassification)
        payload.subClassification = nextSubClassification.slice(0, 100);
      if (nextSubSectors.length > 0) payload.subSectors = nextSubSectors;
      if (seedLoc.ceps && seedLoc.ceps.length > 0) {
        payload.ceps = seedLoc.ceps.slice(0, 10).map((c) => c.trim().slice(0, 12));
      }
      if (seedLoc.aliases && seedLoc.aliases.length > 0) {
        payload.aliases = seedLoc.aliases.slice(0, 30).map((a) => a.trim().slice(0, 120));
      }
      if (seedLoc.defaultNumber) {
        payload.defaultNumber = seedLoc.defaultNumber.trim().slice(0, 24);
      }
      if (seedLoc.complexStructure) payload.complexStructure = seedLoc.complexStructure;
      const preservedMode = sanitizeServiceModeField(existing?.serviceMode);
      if (preservedMode) payload.serviceMode = preservedMode;
      const preservedGuidance = String(existing?.courierGuidance || '').trim().slice(0, 240);
      if (preservedGuidance) payload.courierGuidance = preservedGuidance;
      return payload;
    };

    if (!existing) {
      addedLocations++;
      existingCanonicalByZone.add(canonicalKey);
      ops.push((b) => b.set(doc(db, 'delivery_locations', seedLoc.id), buildLocPayload()));
    } else {
      const existingSubSectorsStr = (existing.subSectors || []).join('|');
      const nextSubSectorsStr = nextSubSectors.join('|');
      const existingCepsStr = (existing.ceps || []).join('|');
      const nextCepsStr = (seedLoc.ceps || []).join('|');
      const existingAliasesStr = (existing.aliases || []).join('|');
      const nextAliasesStr = (seedLoc.aliases || []).join('|');
      const needsUpdate =
        existing.name !== seedLoc.name ||
        existing.locationType !== seedLoc.locationType ||
        (existing.reference || '') !== (seedLoc.reference || '') ||
        (existing.classification || '') !== nextClassification ||
        (existing.subClassification || '') !== nextSubClassification ||
        existingSubSectorsStr !== nextSubSectorsStr ||
        existingCepsStr !== nextCepsStr ||
        existingAliasesStr !== nextAliasesStr ||
        (existing.defaultNumber || '') !== (seedLoc.defaultNumber || '') ||
        Boolean(existing.complexStructure) !== Boolean(seedLoc.complexStructure) ||
        existing.neighborhood !== (parentZone?.neighborhood || seedLoc.neighborhood) ||
        Boolean(existing.reviewPending) !== false ||
        Boolean(existing.usesZoneDefaultFee) !== usesZoneDefaultFee ||
        Number(existing.effectiveFee) !== effectiveFee;

      if (needsUpdate) {
        updatedLocations++;
        ops.push((b) => b.set(doc(db, 'delivery_locations', seedLoc.id), buildLocPayload()));
      }
    }
  }

  // 3. Remove obsolete / consolidated legacy records no longer in official backup
  for (const existing of existingLocations) {
    if (LEGACY_OBSOLETE_LOCATION_IDS.has(existing.id)) {
      removedLegacyLocations++;
      ops.push((b) => b.delete(doc(db, 'delivery_locations', existing.id)));
    }
  }

  if (ops.length === 0) {
    return {
      addedZones: 0,
      addedLocations: 0,
      updatedLocations: 0,
      removedLegacyLocations: 0,
    };
  }

  const log = buildAuditLogDoc({
    targetType: 'lote',
    targetId: 'lista-oficial-2026',
    targetName: `Atualização Cadastro Oficial (${seedZones.length} áreas / ${seedLocations.length} locais)`,
    neighborhood: 'Vários Bairros',
    action: 'importacao_planilha',
    previousFee: null,
    newFee: 0,
    affectedLocationsCount: addedLocations + updatedLocations + removedLegacyLocations,
    note: `Cadastro oficial sincronizado: +${addedZones} bairro(s)/área(s), +${addedLocations} novo(s), ${updatedLocations} atualizado(s), ${removedLegacyLocations} legado(s) removido(s).`,
    actor: resolvedActor,
  });
  ops.push((b) => b.set(doc(db, 'delivery_fee_logs', log.id), log.payload));

  try {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      ops.slice(i, i + 400).forEach((fn) => fn(batch));
      await batch.commit();
    }
    invalidatePublicReadCache(['delivery_zones', 'delivery_locations']);
    return {
      addedZones,
      addedLocations,
      updatedLocations,
      removedLegacyLocations,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'delivery_locations');
  }
}

export async function importMissingDeliveryCatalog(
  existingZones: DeliveryZone[],
  existingLocations: DeliveryLocation[],
  actor?: FeeAuditActor
): Promise<{
  addedZones: number;
  addedLocations: number;
  updatedLocations: number;
  removedLegacyLocations: number;
}> {
  return syncOfficialDeliveryCatalog(existingZones, existingLocations, {
    actor,
    preserveCustomFees: true,
  });
}

export async function applyDefaultFeeToSelectedLocations(
  selectedLocations: DeliveryLocation[],
  zones: DeliveryZone[],
  actor?: FeeAuditActor
): Promise<{ updatedCount: number; revertedFromIndividual: number }> {
  const zonesMap = new Map(zones.map((z) => [z.id, z]));
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const resolvedActor = resolveFeeAuditActor(actor);
  let revertedFromIndividual = 0;

  for (const loc of selectedLocations) {
    const zone = zonesMap.get(loc.zoneId);
    const defaultFee = Number(zone?.fee ?? 0);
    if (!loc.usesZoneDefaultFee) revertedFromIndividual++;

    ops.push((b) =>
      b.update(doc(db, 'delivery_locations', loc.id), {
        usesZoneDefaultFee: true,
        individualFee: null,
        effectiveFee: defaultFee,
        neighborhood: (zone?.neighborhood || loc.neighborhood).slice(0, 120),
        updatedByUid: resolvedActor.uid,
        updatedByName: resolvedActor.name,
        updatedByEmail: resolvedActor.email,
        updatedAt: serverTimestamp(),
      })
    );
  }

  if (ops.length === 0) return { updatedCount: 0, revertedFromIndividual: 0 };

  const uniqueNeighborhoods = Array.from(
    new Set(selectedLocations.map((l) => l.neighborhood))
  );
  const log = buildAuditLogDoc({
    targetType: 'lote',
    targetId: 'lote-padrao',
    targetName: `Aplicação em Lote (${selectedLocations.length} locais)`,
    neighborhood:
      uniqueNeighborhoods.length === 1
        ? uniqueNeighborhoods[0]
        : `${uniqueNeighborhoods.length} bairros`,
    action: 'lote_padrao',
    previousFee: null,
    newFee:
      uniqueNeighborhoods.length === 1
        ? Number(zonesMap.get(selectedLocations[0].zoneId)?.fee ?? 0)
        : 0,
    previousRule: revertedFromIndividual > 0 ? 'individual' : 'padrao',
    newRule: 'padrao',
    affectedLocationsCount: selectedLocations.length,
    note: `Taxa padrão aplicada em ${selectedLocations.length} local(is) selecionado(s) (${revertedFromIndividual} passaram de taxa individual para padrão).`,
    actor: resolvedActor,
  });
  ops.push((b) => b.set(doc(db, 'delivery_fee_logs', log.id), log.payload));

  try {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      ops.slice(i, i + 400).forEach((fn) => fn(batch));
      await batch.commit();
    }
    return {
      updatedCount: selectedLocations.length,
      revertedFromIndividual,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'delivery_locations');
  }
}

// --- Customer Delivery Fee Overrides & Zero-PII Benefit Tokens ---

const BENEFIT_LOOKUP_TTL_MS = 5 * 60 * 1000;
const benefitLookupCache = new Map<
  string,
  { token: DeliveryBenefitToken | null; fetchedAtMs: number }
>();

export function clearDeliveryBenefitLookupCache(rawPhone?: string): void {
  if (!rawPhone) {
    benefitLookupCache.clear();
    return;
  }
  const digits = normalizeBenefitPhoneDigits(rawPhone);
  if (digits) benefitLookupCache.delete(digits);
}

export function subscribeDeliveryFeeOverrides(
  onData: (items: DeliveryFeeOverride[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'delivery_fee_overrides'),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const raw = d.data() as DeliveryFeeOverride & { updatedAt?: unknown };
          return {
            ...raw,
            id: raw.id || d.id,
            updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : raw.updatedAtMs,
          };
        })
        .sort((a, b) => a.customerName.localeCompare(b.customerName, 'pt-BR'));
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler delivery_fee_overrides:', err);
    }
  );
}

export async function saveDeliveryFeeOverride(
  input: {
    id?: string;
    customerName: string;
    customerPhone: string;
    mode: DeliveryFeeOverride['mode'];
    value: number;
    reason?: string;
    active: boolean;
    previousTokenHash?: string;
  },
  actor?: FeeAuditActor
): Promise<DeliveryFeeOverride> {
  const customerName = String(input.customerName || '').trim().slice(0, 140);
  const customerPhone = String(input.customerPhone || '').trim().slice(0, 32);
  const phoneDigits = normalizeBenefitPhoneDigits(customerPhone);

  if (!customerName) {
    throw new Error('Informe o nome do cliente.');
  }
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    throw new Error('Informe um WhatsApp/telefone válido com DDD (10 ou 11 dígitos).');
  }

  const tokenHash = await computeDeliveryBenefitTokenHash(phoneDigits);
  if (!tokenHash) {
    throw new Error('Não foi possível gerar o identificador seguro do benefício.');
  }

  const resolvedActor = resolveFeeAuditActor(actor);
  const safeValue =
    input.mode === 'isento'
      ? 0
      : Math.max(0, Math.min(500, Number(input.value) || 0));
  const id = sanitizeId(input.id || `beneficio-${phoneDigits}`);
  const reason = String(input.reason || '').trim().slice(0, 200);
  const tokenLabel = buildBenefitTokenLabel(input.mode, safeValue).slice(0, 120);

  const overrideDoc: Record<string, unknown> = {
    id,
    customerName,
    customerPhone,
    phoneDigits,
    tokenHash,
    mode: input.mode,
    value: safeValue,
    active: Boolean(input.active),
    updatedByUid: resolvedActor.uid,
    updatedByName: resolvedActor.name,
    updatedByEmail: resolvedActor.email,
    updatedAt: serverTimestamp(),
  };
  if (reason) overrideDoc.reason = reason;

  const tokenDoc: Record<string, unknown> = {
    id: tokenHash,
    mode: input.mode,
    value: safeValue,
    label: tokenLabel,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'delivery_fee_overrides', id), overrideDoc);
    batch.set(doc(db, 'delivery_benefit_tokens', tokenHash), tokenDoc);

    if (input.previousTokenHash && input.previousTokenHash !== tokenHash) {
      batch.delete(doc(db, 'delivery_benefit_tokens', input.previousTokenHash));
    }

    await batch.commit();
    clearDeliveryBenefitLookupCache(phoneDigits);

    return {
      id,
      customerName,
      customerPhone,
      phoneDigits,
      tokenHash,
      mode: input.mode,
      value: safeValue,
      reason: reason || undefined,
      active: Boolean(input.active),
      updatedAtMs: Date.now(),
      updatedByUid: resolvedActor.uid,
      updatedByName: resolvedActor.name,
      updatedByEmail: resolvedActor.email,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `delivery_fee_overrides/${id}`);
  }
}

export async function deleteDeliveryFeeOverride(
  overrideId: string,
  tokenHash?: string,
  phoneDigits?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'delivery_fee_overrides', overrideId));
    if (tokenHash && /^[a-f0-9]{64}$/.test(tokenHash)) {
      batch.delete(doc(db, 'delivery_benefit_tokens', tokenHash));
    }
    await batch.commit();
    clearDeliveryBenefitLookupCache(phoneDigits);
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `delivery_fee_overrides/${overrideId}`
    );
  }
}

export async function lookupDeliveryBenefitByPhone(
  rawPhone: string
): Promise<DeliveryBenefitToken | null> {
  const digits = normalizeBenefitPhoneDigits(rawPhone);
  if (digits.length < 10) return null;

  const now = Date.now();
  const cached = benefitLookupCache.get(digits);
  if (cached && now - cached.fetchedAtMs < BENEFIT_LOOKUP_TTL_MS) {
    return cached.token;
  }

  const tokenHash = await computeDeliveryBenefitTokenHash(digits);
  if (!tokenHash) return null;

  try {
    const snap = await getDoc(doc(db, 'delivery_benefit_tokens', tokenHash));
    if (!snap.exists()) {
      benefitLookupCache.set(digits, { token: null, fetchedAtMs: now });
      return null;
    }
    const raw = snap.data() as DeliveryBenefitToken;
    const token: DeliveryBenefitToken | null = raw && raw.active ? {
      id: raw.id || tokenHash,
      mode: raw.mode,
      value: Number(raw.value) || 0,
      label: raw.label,
      active: true,
    } : null;
    benefitLookupCache.set(digits, { token, fetchedAtMs: now });
    return token;
  } catch {
    return null;
  }
}

export async function importDeliverySpreadsheetRows(
  rows: ImportedDeliveryRow[],
  existingZones: DeliveryZone[],
  existingLocations: DeliveryLocation[],
  options?: {
    allowUnlistedCreation?: boolean;
    actor?: FeeAuditActor;
  }
): Promise<{
  addedZones: number;
  addedLocations: number;
  updatedLocations: number;
  skippedUnlistedZones: number;
  skippedUnlistedLocations: number;
}> {
  const allowUnlisted = Boolean(options?.allowUnlistedCreation);
  const resolvedActor = resolveFeeAuditActor(options?.actor);
  const workingZones = [...existingZones];
  const workingLocations = [...existingLocations];
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  let addedZones = 0;
  let addedLocations = 0;
  let updatedLocations = 0;
  let skippedUnlistedZones = 0;
  let skippedUnlistedLocations = 0;

  for (const row of rows) {
    let zone = findDuplicateNeighborhood(workingZones, row.neighborhood);
    if (!zone) {
      if (!allowUnlisted && !isOfficialNeighborhood(row.neighborhood)) {
        skippedUnlistedZones++;
        skippedUnlistedLocations++;
        continue;
      }

      const newZoneId =
        slugifyAscii(row.neighborhood) || `zone-${Date.now()}-${addedZones}`;
      zone = {
        id: newZoneId,
        neighborhood: row.neighborhood.slice(0, 120),
        streets: '',
        fee: row.zoneDefaultFee ?? 0,
        estimatedMinutes: 30,
        active: true,
      };
      workingZones.push(zone);
      addedZones++;
      const zoneSnapshot = zone;
      ops.push((b) =>
        b.set(doc(db, 'delivery_zones', zoneSnapshot.id), {
          ...zoneSnapshot,
          updatedByUid: resolvedActor.uid,
          updatedByName: resolvedActor.name,
          updatedByEmail: resolvedActor.email,
          updatedAt: serverTimestamp(),
        })
      );
    }

    const existingLoc = findDuplicateLocation(
      workingLocations,
      zone.id,
      row.name,
      row.locationType
    );

    if (existingLoc) {
      updatedLocations++;
      const nextLoc: DeliveryLocation = {
        ...existingLoc,
        reference: (row.reference || existingLoc.reference || '').slice(0, 240),
        usesZoneDefaultFee: row.usesZoneDefaultFee,
        individualFee: row.usesZoneDefaultFee ? null : (row.individualFee ?? 0),
        effectiveFee: computeEffectiveFee(
          {
            usesZoneDefaultFee: row.usesZoneDefaultFee,
            individualFee: row.usesZoneDefaultFee ? null : (row.individualFee ?? 0),
          },
          zone
        ),
        active: row.active,
      };
      const idx = workingLocations.findIndex((l) => l.id === existingLoc.id);
      if (idx >= 0) workingLocations[idx] = nextLoc;

      const {
        updatedAtMs: _ignoreMs,
        updatedAt: _ignoreTs,
        ...cleanNext
      } = nextLoc;
      ops.push((b) =>
        b.set(doc(db, 'delivery_locations', nextLoc.id), {
          ...cleanNext,
          updatedByUid: resolvedActor.uid,
          updatedByName: resolvedActor.name,
          updatedByEmail: resolvedActor.email,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      if (
        !allowUnlisted &&
        !isOfficialLocation(zone.neighborhood, row.name, row.locationType)
      ) {
        skippedUnlistedLocations++;
        continue;
      }

      addedLocations++;
      const baseSlug = slugifyAscii(row.name) || `local-${addedLocations}`;
      let candidateId = `loc-${zone.id}-${baseSlug}`.slice(0, 120);
      if (workingLocations.some((l) => l.id === candidateId)) {
        candidateId = `loc-${zone.id}-${baseSlug.slice(0, 60)}-${Date.now().toString().slice(-4)}`;
      }
      const nextLoc: DeliveryLocation = {
        id: candidateId,
        zoneId: zone.id,
        neighborhood: zone.neighborhood.slice(0, 120),
        name: row.name.slice(0, 180),
        reference: (row.reference || '').slice(0, 240),
        locationType: row.locationType,
        usesZoneDefaultFee: row.usesZoneDefaultFee,
        individualFee: row.usesZoneDefaultFee ? null : (row.individualFee ?? 0),
        effectiveFee: computeEffectiveFee(
          {
            usesZoneDefaultFee: row.usesZoneDefaultFee,
            individualFee: row.usesZoneDefaultFee ? null : (row.individualFee ?? 0),
          },
          zone
        ),
        active: row.active,
        reviewPending: false,
        reviewNote: '',
      };
      workingLocations.push(nextLoc);

      ops.push((b) =>
        b.set(doc(db, 'delivery_locations', nextLoc.id), {
          ...nextLoc,
          updatedByUid: resolvedActor.uid,
          updatedByName: resolvedActor.name,
          updatedByEmail: resolvedActor.email,
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  if (ops.length === 0) {
    return {
      addedZones: 0,
      addedLocations: 0,
      updatedLocations: 0,
      skippedUnlistedZones,
      skippedUnlistedLocations,
    };
  }

  const log = buildAuditLogDoc({
    targetType: 'lote',
    targetId: 'importacao-planilha',
    targetName: 'Importação de Planilha',
    neighborhood: 'Múltiplos',
    action: 'importacao_planilha',
    previousFee: null,
    newFee: 0,
    affectedLocationsCount: addedLocations + updatedLocations,
    note: `Planilha: +${addedZones} bairro(s), +${addedLocations} local(is) novos, ${updatedLocations} atualizado(s)${skippedUnlistedLocations > 0 ? `, ${skippedUnlistedLocations} fora da lista oficial bloqueado(s)` : ''}.`,
    actor: resolvedActor,
  });
  ops.push((b) => b.set(doc(db, 'delivery_fee_logs', log.id), log.payload));

  try {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      ops.slice(i, i + 400).forEach((fn) => fn(batch));
      await batch.commit();
    }
    return {
      addedZones,
      addedLocations,
      updatedLocations,
      skippedUnlistedZones,
      skippedUnlistedLocations,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'delivery_locations');
  }
}

export async function saveCourier(courier: Courier): Promise<void> {
  const id = sanitizeId(courier.id);
  const payload: Record<string, unknown> = {
    id,
    name: courier.name.trim().slice(0, 100),
    phone: (courier.phone || '').trim().slice(0, 40),
    plate: (courier.plate || '').trim().toUpperCase().slice(0, 20),
    status: courier.status,
    active: courier.active !== false,
    updatedAt: serverTimestamp(),
  };
  if (courier.email?.trim()) payload.email = courier.email.trim().toLowerCase().slice(0, 160);
  const extraCourierEmails = extractExtraEmails(courier.email, courier.additionalEmails);
  if (extraCourierEmails.length > 0) payload.additionalEmails = extraCourierEmails;
  const extraCourierPhones = extractExtraPhones(courier.phone, courier.additionalPhones);
  if (extraCourierPhones.length > 0) payload.additionalPhones = extraCourierPhones;
  if (typeof courier.loginPasswordEnabled === 'boolean') {
    payload.loginPasswordEnabled = courier.loginPasswordEnabled;
  }
  if (courier.jobTitle?.trim()) payload.jobTitle = courier.jobTitle.trim().slice(0, 80);
  const extraCourierTitles = extractExtraJobTitles(
    courier.jobTitle,
    courier.additionalJobTitles
  );
  if (extraCourierTitles.length > 0) payload.additionalJobTitles = extraCourierTitles;
  if (courier.photoUrl?.trim()) payload.photoUrl = courier.photoUrl.trim().slice(0, 450000);
  if (courier.rg?.trim()) payload.rg = courier.rg.trim().slice(0, 30);
  if (courier.cpf?.trim()) payload.cpf = courier.cpf.trim().slice(0, 20);
  if (courier.cnh?.trim()) payload.cnh = courier.cnh.trim().slice(0, 30);
  if (courier.cnhCategory?.trim()) {
    payload.cnhCategory = courier.cnhCategory.trim().toUpperCase().slice(0, 10);
  }
  if (courier.cnhValidity?.trim()) {
    payload.cnhValidity = courier.cnhValidity.trim().slice(0, 20);
  }
  if (courier.cnhFirstLicense?.trim()) {
    payload.cnhFirstLicense = courier.cnhFirstLicense.trim().slice(0, 20);
  }
  if (courier.cnhObservations?.trim()) {
    payload.cnhObservations = courier.cnhObservations.trim().slice(0, 180);
  }
  if (courier.signatureName?.trim()) {
    payload.signatureName = courier.signatureName.trim().slice(0, 100);
  }
  if (courier.holderSignatureMode === 'caneta_impressa' || courier.holderSignatureMode === 'desenhada') {
    payload.holderSignatureMode = courier.holderSignatureMode;
  }
  if (courier.holderSignatureDataUrl?.trim()) {
    payload.holderSignatureDataUrl = courier.holderSignatureDataUrl.trim().slice(0, 120000);
  }
  if (typeof courier.hasCnh === 'boolean') {
    payload.hasCnh = courier.hasCnh;
  }
  if (courier.credentialIssuedAt?.trim()) {
    payload.credentialIssuedAt = courier.credentialIssuedAt.trim().slice(0, 20);
  }
  if (courier.credentialLastPrintedAt?.trim()) {
    payload.credentialLastPrintedAt = courier.credentialLastPrintedAt.trim().slice(0, 32);
  }
  if (typeof courier.credentialRevoked === 'boolean') {
    payload.credentialRevoked = courier.credentialRevoked;
  }
  if (courier.credentialRevokedAt?.trim()) {
    payload.credentialRevokedAt = courier.credentialRevokedAt.trim().slice(0, 32);
  }
  try {
    await setDoc(doc(db, 'couriers', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `couriers/${id}`);
  }
}

export async function updateCourierStatus(
  courierId: string,
  status: CourierStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'couriers', courierId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `couriers/${courierId}`);
  }
}

export async function deleteCourier(courierId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'couriers', courierId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `couriers/${courierId}`);
  }
}

export async function saveStaffInvite(invite: StaffInvite): Promise<void> {
  const emailLower = invite.email.trim().toLowerCase().slice(0, 160);
  const cleanName = (invite.name || emailLower).trim().slice(0, 120);
  const cleanJobTitle = (invite.jobTitle || 'Funcionário').trim().slice(0, 80);
  const payload: Record<string, unknown> = {
    email: emailLower,
    name: cleanName,
    role: invite.role,
    jobTitle: cleanJobTitle,
    canOrders: invite.role === 'admin' ? true : Boolean(invite.canOrders),
    canKitchen: invite.role === 'admin' ? true : Boolean(invite.canKitchen),
    canDelivery: invite.role === 'admin' ? true : Boolean(invite.canDelivery),
    canFinance: invite.role === 'admin' ? true : Boolean(invite.canFinance),
    active: invite.active !== false,
    updatedAt: serverTimestamp(),
  };
  if (invite.phone?.trim()) payload.phone = invite.phone.trim().slice(0, 40);
  const extraInviteEmails = extractExtraEmails(emailLower, invite.additionalEmails);
  if (extraInviteEmails.length > 0) payload.additionalEmails = extraInviteEmails;
  const extraInvitePhones = extractExtraPhones(invite.phone, invite.additionalPhones);
  if (extraInvitePhones.length > 0) payload.additionalPhones = extraInvitePhones;
  const extraInviteTitles = extractExtraJobTitles(
    cleanJobTitle,
    invite.additionalJobTitles
  );
  if (extraInviteTitles.length > 0) payload.additionalJobTitles = extraInviteTitles;
  try {
    await setDoc(doc(db, 'staff_invites', emailLower), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `staff_invites/${emailLower}`);
  }
}

export async function deleteStaffInvite(email: string): Promise<void> {
  const emailLower = email.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, 'staff_invites', emailLower));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staff_invites/${emailLower}`);
  }
}

export async function updateStaffMember(member: StaffMember): Promise<void> {
  const cleanUid = sanitizeId(member.uid);
  const cleanEmail = member.email.trim().toLowerCase().slice(0, 160);
  const cleanName = (member.name || cleanEmail).trim().slice(0, 120);
  const cleanJobTitle = (member.jobTitle || 'Funcionário').trim().slice(0, 80);
  const payload: Record<string, unknown> = {
    uid: cleanUid,
    email: cleanEmail,
    name: cleanName,
    role: member.role,
    jobTitle: cleanJobTitle,
    canOrders: member.role === 'admin' ? true : Boolean(member.canOrders),
    canKitchen: member.role === 'admin' ? true : Boolean(member.canKitchen),
    canDelivery: member.role === 'admin' ? true : Boolean(member.canDelivery),
    canFinance: member.role === 'admin' ? true : Boolean(member.canFinance),
    active: member.active !== false,
    updatedAt: serverTimestamp(),
  };
  if (member.phone?.trim()) payload.phone = member.phone.trim().slice(0, 40);
  const extraStaffEmails = extractExtraEmails(cleanEmail, member.additionalEmails);
  if (extraStaffEmails.length > 0) payload.additionalEmails = extraStaffEmails;
  const extraStaffPhones = extractExtraPhones(member.phone, member.additionalPhones);
  if (extraStaffPhones.length > 0) payload.additionalPhones = extraStaffPhones;
  const extraStaffTitles = extractExtraJobTitles(
    cleanJobTitle,
    member.additionalJobTitles
  );
  if (extraStaffTitles.length > 0) payload.additionalJobTitles = extraStaffTitles;
  if (typeof member.loginPasswordEnabled === 'boolean') {
    payload.loginPasswordEnabled = member.loginPasswordEnabled;
  }
  if (member.photoUrl?.trim()) payload.photoUrl = member.photoUrl.trim().slice(0, 450000);
  if (member.plate?.trim()) payload.plate = member.plate.trim().toUpperCase().slice(0, 20);
  if (member.rg?.trim()) payload.rg = member.rg.trim().slice(0, 30);
  if (member.cpf?.trim()) payload.cpf = member.cpf.trim().slice(0, 20);
  if (member.cnh?.trim()) payload.cnh = member.cnh.trim().slice(0, 30);
  if (member.cnhCategory?.trim()) {
    payload.cnhCategory = member.cnhCategory.trim().toUpperCase().slice(0, 10);
  }
  if (member.cnhValidity?.trim()) {
    payload.cnhValidity = member.cnhValidity.trim().slice(0, 20);
  }
  if (member.cnhFirstLicense?.trim()) {
    payload.cnhFirstLicense = member.cnhFirstLicense.trim().slice(0, 20);
  }
  if (member.cnhObservations?.trim()) {
    payload.cnhObservations = member.cnhObservations.trim().slice(0, 180);
  }
  if (member.signatureName?.trim()) {
    payload.signatureName = member.signatureName.trim().slice(0, 100);
  }
  if (member.holderSignatureMode === 'caneta_impressa' || member.holderSignatureMode === 'desenhada') {
    payload.holderSignatureMode = member.holderSignatureMode;
  }
  if (member.holderSignatureDataUrl?.trim()) {
    payload.holderSignatureDataUrl = member.holderSignatureDataUrl.trim().slice(0, 120000);
  }
  if (typeof member.hasCnh === 'boolean') {
    payload.hasCnh = member.hasCnh;
  }
  if (member.credentialIssuedAt?.trim()) {
    payload.credentialIssuedAt = member.credentialIssuedAt.trim().slice(0, 20);
  }
  if (member.credentialLastPrintedAt?.trim()) {
    payload.credentialLastPrintedAt = member.credentialLastPrintedAt.trim().slice(0, 32);
  }
  if (typeof member.credentialRevoked === 'boolean') {
    payload.credentialRevoked = member.credentialRevoked;
  }
  if (member.credentialRevokedAt?.trim()) {
    payload.credentialRevokedAt = member.credentialRevokedAt.trim().slice(0, 32);
  }
  try {
    await setDoc(doc(db, 'staff', cleanUid), payload);
  } catch (err) {
    if (isTransientOfflineError(err)) {
      await reconnectFirestoreNetwork(true);
      try {
        await setDoc(doc(db, 'staff', cleanUid), payload);
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.WRITE, `staff/${cleanUid}`);
      }
    }
    handleFirestoreError(err, OperationType.WRITE, `staff/${cleanUid}`);
  }
}

export async function saveDeveloperCredential(
  cred: DeveloperCredentialRecord
): Promise<void> {
  const cleanId = sanitizeId(cred.id);
  const payload: Record<string, unknown> = {
    id: cleanId,
    name: cred.name.trim().slice(0, 120) || 'Desenvolvedor',
    jobTitle: cred.jobTitle.trim().slice(0, 80) || JULIO_CANONICAL_TITLES[0],
    active: cred.active !== false,
    updatedAt: serverTimestamp(),
  };
  const extraDevTitles = extractExtraJobTitles(
    cred.jobTitle,
    cred.additionalJobTitles
  );
  if (extraDevTitles.length > 0) payload.additionalJobTitles = extraDevTitles;
  if (cred.email?.trim()) payload.email = cred.email.trim().toLowerCase().slice(0, 160);
  if (cred.phone?.trim()) payload.phone = cred.phone.trim().slice(0, 40);
  if (cred.plate?.trim()) payload.plate = cred.plate.trim().toUpperCase().slice(0, 20);
  if (cred.photoUrl?.trim()) payload.photoUrl = cred.photoUrl.trim().slice(0, 450000);
  if (cred.rg?.trim()) payload.rg = cred.rg.trim().slice(0, 30);
  if (cred.cpf?.trim()) payload.cpf = cred.cpf.trim().slice(0, 20);
  if (cred.cnh?.trim()) payload.cnh = cred.cnh.trim().slice(0, 30);
  if (cred.cnhCategory?.trim()) {
    payload.cnhCategory = cred.cnhCategory.trim().toUpperCase().slice(0, 10);
  }
  if (cred.cnhValidity?.trim()) {
    payload.cnhValidity = cred.cnhValidity.trim().slice(0, 20);
  }
  if (cred.cnhFirstLicense?.trim()) {
    payload.cnhFirstLicense = cred.cnhFirstLicense.trim().slice(0, 20);
  }
  if (cred.cnhObservations?.trim()) {
    payload.cnhObservations = cred.cnhObservations.trim().slice(0, 180);
  }
  if (cred.signatureName?.trim()) {
    payload.signatureName = cred.signatureName.trim().slice(0, 100);
  }
  if (cred.holderSignatureMode === 'caneta_impressa' || cred.holderSignatureMode === 'desenhada') {
    payload.holderSignatureMode = cred.holderSignatureMode;
  }
  if (cred.holderSignatureDataUrl?.trim()) {
    payload.holderSignatureDataUrl = cred.holderSignatureDataUrl.trim().slice(0, 120000);
  }
  if (typeof cred.hasCnh === 'boolean') {
    payload.hasCnh = cred.hasCnh;
  }
  if (cred.credentialIssuedAt?.trim()) {
    payload.credentialIssuedAt = cred.credentialIssuedAt.trim().slice(0, 20);
  }
  if (cred.credentialLastPrintedAt?.trim()) {
    payload.credentialLastPrintedAt = cred.credentialLastPrintedAt.trim().slice(0, 32);
  }
  if (typeof cred.credentialRevoked === 'boolean') {
    payload.credentialRevoked = cred.credentialRevoked;
  }
  if (cred.credentialRevokedAt?.trim()) {
    payload.credentialRevokedAt = cred.credentialRevokedAt.trim().slice(0, 32);
  }
  try {
    await setDoc(doc(db, 'developer_credentials', cleanId), payload);
  } catch (err) {
    if (isTransientOfflineError(err)) {
      await reconnectFirestoreNetwork(true);
      try {
        await setDoc(doc(db, 'developer_credentials', cleanId), payload);
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.WRITE, `developer_credentials/${cleanId}`);
      }
    }
    handleFirestoreError(err, OperationType.WRITE, `developer_credentials/${cleanId}`);
  }
}

export function subscribeDeveloperCredentials(
  onData: (list: DeveloperCredentialRecord[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  return onSnapshot(
    collection(db, 'developer_credentials'),
    (snap) => {
      const list: DeveloperCredentialRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          name: String(raw.name || ''),
          jobTitle: String(raw.jobTitle || JULIO_CANONICAL_TITLES[0]),
          additionalJobTitles: Array.isArray(raw.additionalJobTitles)
            ? extractExtraJobTitles(
                String(raw.jobTitle || JULIO_CANONICAL_TITLES[0]),
                raw.additionalJobTitles as string[]
              )
            : undefined,
          email: raw.email ? String(raw.email) : undefined,
          phone: raw.phone ? String(raw.phone) : undefined,
          plate: raw.plate ? String(raw.plate) : undefined,
          hasCnh: typeof raw.hasCnh === 'boolean' ? raw.hasCnh : undefined,
          photoUrl: raw.photoUrl ? String(raw.photoUrl) : undefined,
          rg: raw.rg ? String(raw.rg) : undefined,
          cpf: raw.cpf ? String(raw.cpf) : undefined,
          cnh: raw.cnh ? String(raw.cnh) : undefined,
          cnhCategory: raw.cnhCategory ? String(raw.cnhCategory) : undefined,
          cnhValidity: raw.cnhValidity ? String(raw.cnhValidity) : undefined,
          cnhFirstLicense: raw.cnhFirstLicense ? String(raw.cnhFirstLicense) : undefined,
          cnhObservations: raw.cnhObservations ? String(raw.cnhObservations) : undefined,
          signatureName: raw.signatureName ? String(raw.signatureName) : undefined,
          holderSignatureMode:
            raw.holderSignatureMode === 'desenhada' ? 'desenhada' : 'caneta_impressa',
          holderSignatureDataUrl: raw.holderSignatureDataUrl
            ? String(raw.holderSignatureDataUrl)
            : undefined,
          credentialIssuedAt: raw.credentialIssuedAt
            ? String(raw.credentialIssuedAt)
            : undefined,
          credentialLastPrintedAt: raw.credentialLastPrintedAt
            ? String(raw.credentialLastPrintedAt)
            : undefined,
          credentialRevoked:
            typeof raw.credentialRevoked === 'boolean' ? raw.credentialRevoked : undefined,
          credentialRevokedAt: raw.credentialRevokedAt
            ? String(raw.credentialRevokedAt)
            : undefined,
          active: raw.active !== false,
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Erro ao sincronizar credenciais de desenvolvedor:', err);
    }
  );
}

export async function saveOfficialCredential(
  cred: OfficialCredentialRecord
): Promise<void> {
  const cleanId = sanitizeId(cred.id);
  const validTier =
    cred.tier === 'entregador' ||
    cred.tier === 'funcionario' ||
    cred.tier === 'admin' ||
    cred.tier === 'desenvolvedor'
      ? cred.tier
      : 'funcionario';
  const payload: Record<string, unknown> = {
    id: cleanId,
    name: cred.name.trim().slice(0, 120) || 'Colaborador',
    jobTitle: cred.jobTitle.trim().slice(0, 80) || 'Colaborador',
    tier: validTier,
    isCourier: Boolean(cred.isCourier),
    active: cred.active !== false,
    updatedAt: serverTimestamp(),
  };
  if (cred.email?.trim()) payload.email = cred.email.trim().toLowerCase().slice(0, 160);
  const extraOfficialEmails = extractExtraEmails(cred.email, cred.additionalEmails);
  if (extraOfficialEmails.length > 0) payload.additionalEmails = extraOfficialEmails;
  if (cred.phone?.trim()) payload.phone = cred.phone.trim().slice(0, 40);
  const extraOfficialPhones = extractExtraPhones(cred.phone, cred.additionalPhones);
  if (extraOfficialPhones.length > 0) payload.additionalPhones = extraOfficialPhones;
  const extraOfficialTitles = extractExtraJobTitles(
    cred.jobTitle,
    cred.additionalJobTitles
  );
  if (extraOfficialTitles.length > 0) payload.additionalJobTitles = extraOfficialTitles;
  if (cred.plate?.trim()) payload.plate = cred.plate.trim().toUpperCase().slice(0, 20);
  if (cred.photoUrl?.trim()) payload.photoUrl = cred.photoUrl.trim().slice(0, 450000);
  if (cred.rg?.trim()) payload.rg = cred.rg.trim().slice(0, 30);
  if (cred.cpf?.trim()) payload.cpf = cred.cpf.trim().slice(0, 20);
  if (cred.cnh?.trim()) payload.cnh = cred.cnh.trim().slice(0, 30);
  if (cred.cnhCategory?.trim()) {
    payload.cnhCategory = cred.cnhCategory.trim().toUpperCase().slice(0, 10);
  }
  if (cred.cnhValidity?.trim()) {
    payload.cnhValidity = cred.cnhValidity.trim().slice(0, 20);
  }
  if (cred.cnhFirstLicense?.trim()) {
    payload.cnhFirstLicense = cred.cnhFirstLicense.trim().slice(0, 20);
  }
  if (cred.cnhObservations?.trim()) {
    payload.cnhObservations = cred.cnhObservations.trim().slice(0, 180);
  }
  if (cred.signatureName?.trim()) {
    payload.signatureName = cred.signatureName.trim().slice(0, 100);
  }
  if (cred.holderSignatureMode === 'caneta_impressa' || cred.holderSignatureMode === 'desenhada') {
    payload.holderSignatureMode = cred.holderSignatureMode;
  }
  if (cred.holderSignatureDataUrl?.trim()) {
    payload.holderSignatureDataUrl = cred.holderSignatureDataUrl.trim().slice(0, 120000);
  }
  if (typeof cred.hasCnh === 'boolean') {
    payload.hasCnh = cred.hasCnh;
  }
  if (cred.credentialIssuedAt?.trim()) {
    payload.credentialIssuedAt = cred.credentialIssuedAt.trim().slice(0, 20);
  }
  if (cred.credentialLastPrintedAt?.trim()) {
    payload.credentialLastPrintedAt = cred.credentialLastPrintedAt.trim().slice(0, 32);
  }
  if (typeof cred.credentialRevoked === 'boolean') {
    payload.credentialRevoked = cred.credentialRevoked;
  }
  if (cred.credentialRevokedAt?.trim()) {
    payload.credentialRevokedAt = cred.credentialRevokedAt.trim().slice(0, 32);
  }
  try {
    await setDoc(doc(db, 'official_credentials', cleanId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `official_credentials/${cleanId}`);
  }
}

export function subscribeOfficialCredentials(
  onData: (list: OfficialCredentialRecord[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  return onSnapshot(
    collection(db, 'official_credentials'),
    (snap) => {
      const list: OfficialCredentialRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const tier =
          raw.tier === 'entregador' ||
          raw.tier === 'funcionario' ||
          raw.tier === 'admin' ||
          raw.tier === 'desenvolvedor'
            ? raw.tier
            : 'funcionario';
        return {
          id: String(raw.id || d.id),
          name: String(raw.name || ''),
          jobTitle: String(raw.jobTitle || 'Colaborador'),
          additionalJobTitles: Array.isArray(raw.additionalJobTitles)
            ? extractExtraJobTitles(
                String(raw.jobTitle || 'Colaborador'),
                raw.additionalJobTitles as string[]
              )
            : undefined,
          tier,
          isCourier: Boolean(raw.isCourier),
          hasCnh: typeof raw.hasCnh === 'boolean' ? raw.hasCnh : undefined,
          email: raw.email ? String(raw.email) : undefined,
          additionalEmails: Array.isArray(raw.additionalEmails)
            ? extractExtraEmails(
                raw.email ? String(raw.email) : undefined,
                raw.additionalEmails as string[]
              )
            : undefined,
          phone: raw.phone ? String(raw.phone) : undefined,
          additionalPhones: Array.isArray(raw.additionalPhones)
            ? extractExtraPhones(
                raw.phone ? String(raw.phone) : undefined,
                raw.additionalPhones as string[]
              )
            : undefined,
          plate: raw.plate ? String(raw.plate) : undefined,
          photoUrl: raw.photoUrl ? String(raw.photoUrl) : undefined,
          rg: raw.rg ? String(raw.rg) : undefined,
          cpf: raw.cpf ? String(raw.cpf) : undefined,
          cnh: raw.cnh ? String(raw.cnh) : undefined,
          cnhCategory: raw.cnhCategory ? String(raw.cnhCategory) : undefined,
          cnhValidity: raw.cnhValidity ? String(raw.cnhValidity) : undefined,
          cnhFirstLicense: raw.cnhFirstLicense ? String(raw.cnhFirstLicense) : undefined,
          cnhObservations: raw.cnhObservations ? String(raw.cnhObservations) : undefined,
          signatureName: raw.signatureName ? String(raw.signatureName) : undefined,
          holderSignatureMode:
            raw.holderSignatureMode === 'desenhada' ? 'desenhada' : 'caneta_impressa',
          holderSignatureDataUrl: raw.holderSignatureDataUrl
            ? String(raw.holderSignatureDataUrl)
            : undefined,
          credentialIssuedAt: raw.credentialIssuedAt
            ? String(raw.credentialIssuedAt)
            : undefined,
          credentialLastPrintedAt: raw.credentialLastPrintedAt
            ? String(raw.credentialLastPrintedAt)
            : undefined,
          credentialRevoked:
            typeof raw.credentialRevoked === 'boolean' ? raw.credentialRevoked : undefined,
          credentialRevokedAt: raw.credentialRevokedAt
            ? String(raw.credentialRevokedAt)
            : undefined,
          active: raw.active !== false,
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Erro ao sincronizar credenciais oficiais:', err);
    }
  );
}

export async function deleteOfficialCredential(credId: string): Promise<void> {
  const cleanId = sanitizeId(credId);
  try {
    await deleteDoc(doc(db, 'official_credentials', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `official_credentials/${cleanId}`);
  }
}

export async function deleteStaffMember(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staff/${uid}`);
  }
}

function buildCleanFinancialPayload(
  entry: Omit<FinancialEntry, 'createdAtMs'>,
  id: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id,
    type: entry.type,
    category: entry.category.trim().slice(0, 80),
    description: entry.description.trim().slice(0, 240),
    amount: Math.max(0, Math.min(100000, Number(entry.amount) || 0)),
    paymentMethod: entry.paymentMethod,
    dateKey: entry.dateKey.slice(0, 10),
    createdByUid: entry.createdByUid,
  };
  if (entry.orderNumber && entry.orderNumber.trim()) {
    payload.orderNumber = entry.orderNumber.trim().slice(0, 24);
  }
  if (entry.paymentStatus) {
    payload.paymentStatus = entry.paymentStatus;
  }
  if (entry.dueDate && entry.dueDate.trim().length === 10) {
    payload.dueDate = entry.dueDate.trim();
  }
  if (entry.paidDateKey && entry.paidDateKey.trim().length === 10) {
    payload.paidDateKey = entry.paidDateKey.trim();
  }
  if (entry.payeeName && entry.payeeName.trim()) {
    payload.payeeName = entry.payeeName.trim().slice(0, 120);
  }
  if (entry.recurrence) {
    payload.recurrence = entry.recurrence;
  }
  if (entry.notes && entry.notes.trim()) {
    payload.notes = entry.notes.trim().slice(0, 300);
  }
  return payload;
}

export async function saveFinancialEntry(
  entry: Omit<FinancialEntry, 'createdAtMs'>
): Promise<{ synced: boolean }> {
  const id = sanitizeId(entry.id);
  const payload = buildCleanFinancialPayload(entry, id);

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueuePendingOp({
      id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action: 'SAVE_FINANCE_ENTRY',
      collection: 'financial_entries',
      docId: id,
      payload,
      createdAtMs: Date.now(),
    });
    return { synced: false };
  }

  try {
    await setDoc(doc(db, 'financial_entries', id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { synced: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `financial_entries/${id}`);
  }
}

export async function updateFinancialEntry(
  entryId: string,
  patch: Partial<
    Pick<
      FinancialEntry,
      | 'type'
      | 'category'
      | 'description'
      | 'amount'
      | 'paymentMethod'
      | 'dateKey'
      | 'paymentStatus'
      | 'dueDate'
      | 'paidDateKey'
      | 'payeeName'
      | 'recurrence'
      | 'notes'
    >
  >
): Promise<void> {
  const id = sanitizeId(entryId);
  const cleanPatch: Record<string, unknown> = {};
  if (patch.type) cleanPatch.type = patch.type;
  if (patch.category !== undefined) cleanPatch.category = patch.category.trim().slice(0, 80);
  if (patch.description !== undefined) {
    cleanPatch.description = patch.description.trim().slice(0, 240);
  }
  if (patch.amount !== undefined) {
    cleanPatch.amount = Math.max(0, Math.min(100000, Number(patch.amount) || 0));
  }
  if (patch.paymentMethod) cleanPatch.paymentMethod = patch.paymentMethod;
  if (patch.dateKey && patch.dateKey.trim().length === 10) {
    cleanPatch.dateKey = patch.dateKey.trim();
  }
  if (patch.paymentStatus) cleanPatch.paymentStatus = patch.paymentStatus;
  if (patch.dueDate !== undefined) {
    cleanPatch.dueDate =
      patch.dueDate && patch.dueDate.trim().length === 10
        ? patch.dueDate.trim()
        : deleteField();
  }
  if (patch.paidDateKey !== undefined) {
    cleanPatch.paidDateKey =
      patch.paidDateKey && patch.paidDateKey.trim().length === 10
        ? patch.paidDateKey.trim()
        : deleteField();
  }
  if (patch.payeeName !== undefined) {
    cleanPatch.payeeName = patch.payeeName.trim()
      ? patch.payeeName.trim().slice(0, 120)
      : deleteField();
  }
  if (patch.recurrence) cleanPatch.recurrence = patch.recurrence;
  if (patch.notes !== undefined) {
    cleanPatch.notes = patch.notes.trim()
      ? patch.notes.trim().slice(0, 300)
      : deleteField();
  }

  try {
    await updateDoc(doc(db, 'financial_entries', id), cleanPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `financial_entries/${id}`);
  }
}

export async function deleteFinancialEntry(entryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'financial_entries', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `financial_entries/${entryId}`);
  }
}

// --- IndexedDB Sync Queue Processor (Self-Healing with Quarantine) ---
export async function flushPendingOperations(): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

  const MAX_RETRIES = 5;
  const MAX_AGE_MS = 24 * 60 * 60 * 1000;
  const ops = await getPendingOps();
  let flushed = 0;

  for (const op of ops) {
    if (op.quarantined) continue;
    const isExpired = Date.now() - op.createdAtMs > MAX_AGE_MS;
    if (isExpired) {
      await updatePendingOp({
        ...op,
        quarantined: true,
        lastError: 'Operação expirada (mais de 24h na fila local).',
      });
      continue;
    }

    try {
      if (op.action === 'CREATE_ORDER') {
        await setDoc(doc(db, 'orders', op.docId), {
          ...op.payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (op.action === 'UPDATE_ORDER_WORKFLOW') {
        await updateDoc(doc(db, 'orders', op.docId), {
          ...op.payload,
          updatedAt: serverTimestamp(),
        });
      } else if (op.action === 'SAVE_FINANCE_ENTRY') {
        await setDoc(doc(db, 'financial_entries', op.docId), {
          ...op.payload,
          createdAt: serverTimestamp(),
        });
      } else if (op.action === 'UPDATE_COURIER_STATUS') {
        await updateDoc(doc(db, 'couriers', op.docId), {
          ...op.payload,
          updatedAt: serverTimestamp(),
        });
      }
      await removePendingOp(op.id);
      flushed++;
    } catch (err) {
      const nextAttempts = (op.attempts || 0) + 1;
      const translated = translateAppErrorToPortuguese(err, op.action);
      const shouldQuarantine =
        isPermanentPermissionError(err) || nextAttempts >= MAX_RETRIES;
      await updatePendingOp({
        ...op,
        attempts: nextAttempts,
        quarantined: shouldQuarantine,
        lastError: `${translated.title} — ${translated.whatHappened}`,
      });
      console.warn(`Sincronização pendente falhou para ${op.id}:`, err);
    }
  }

  return flushed;
}

const DELETED_FRIDAY_FEIJOADA_KEY = 'farofa_deleted_default_feijoada_friday';

function wasDefaultFridayFeijoadaDeleted(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(DELETED_FRIDAY_FEIJOADA_KEY) === '1';
  } catch {
    return false;
  }
}

const OFFICIAL_FEIJOADA_CARD_URL = '/assets/cropped/prato_dia_feijoada.webp?v=2';

function normalizeFeijoadaPhotoVersion(imageUrl?: string): string {
  const clean = String(imageUrl || '').trim();
  if (
    clean === '/assets/cropped/prato_dia_feijoada.webp' ||
    clean === '/assets/cropped/prato_dia_feijoada.webp?v=1'
  ) {
    return OFFICIAL_FEIJOADA_CARD_URL;
  }
  return clean;
}

export const DEFAULT_FRIDAY_FEIJOADA_SCHEDULE: PratoDiaSchedule = {
  id: 'sextas-feijoada-completa',
  title: 'FEIJOADA COMPLETA',
  description: 'Acompanha couve, farofa, torresmo e laranja.',
  price: 25.0,
  image: OFFICIAL_FEIJOADA_CARD_URL,
  frequency: 'semanal',
  startDate: '2026-01-01',
  endDate: '2030-12-31',
  daysOfWeek: [5], // Todas as sextas-feiras
  active: true,
  sortOrder: 5,
  libraryDishId: 'feijoada-completa',
};

// --- Prato do Dia Scheduler & Full Site CMS (Admin writes, public reads) ---
export function subscribePratoDiaSchedules(
  onData: (schedules: PratoDiaSchedule[]) => void
): () => void {
  const q = query(collection(db, 'prato_dia_schedules'), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      const rawList: PratoDiaSchedule[] = snap.docs.map((d) => {
        const raw = d.data() as PratoDiaSchedule & { updatedAt?: unknown };
        return {
          ...raw,
          id: raw.id || d.id,
          image: normalizeFeijoadaPhotoVersion(raw.image),
          daysOfWeek: Array.isArray(raw.daysOfWeek) ? raw.daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
      });
      const hasFridayFeijoada = rawList.some(
        (s) => s.id === DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id || /feijoada/i.test(s.title || '')
      );
      const list =
        !hasFridayFeijoada && !wasDefaultFridayFeijoadaDeleted()
          ? [...rawList, DEFAULT_FRIDAY_FEIJOADA_SCHEDULE]
          : rawList;
      saveLocalSnapshot('prato_dia_schedules', list);
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler prato_dia_schedules:', err);
    }
  );
}

export async function savePratoDiaSchedule(
  entry: Omit<PratoDiaSchedule, 'updatedAtMs'>
): Promise<void> {
  const id = sanitizeId(entry.id);
  const cleanPromoBadge = (entry.promoBadge || '').trim().slice(0, 24);
  const payload = {
    id,
    title: entry.title.trim().slice(0, 120),
    description: (entry.description || '').trim().slice(0, 300),
    price: Number(entry.price || 0),
    image: (entry.image || '').slice(0, 450000),
    frequency: entry.frequency,
    startDate: entry.startDate,
    endDate: entry.endDate,
    daysOfWeek: Array.isArray(entry.daysOfWeek)
      ? entry.daysOfWeek.slice(0, 7)
      : [0, 1, 2, 3, 4, 5, 6],
    active: Boolean(entry.active),
    sortOrder: Number(entry.sortOrder || 1),
    ...(entry.libraryDishId ? { libraryDishId: sanitizeId(entry.libraryDishId) } : {}),
    ...(cleanPromoBadge ? { promoBadge: cleanPromoBadge } : {}),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'prato_dia_schedules', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `prato_dia_schedules/${id}`);
  }
}

export async function deletePratoDiaSchedule(scheduleId: string): Promise<void> {
  if (scheduleId === DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id) {
    try {
      localStorage.setItem(DELETED_FRIDAY_FEIJOADA_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }
  try {
    await deleteDoc(doc(db, 'prato_dia_schedules', scheduleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `prato_dia_schedules/${scheduleId}`);
  }
}

/**
 * Generates a deterministic, accent-free slug ID from a dish name so the
 * annual Prato do Dia library never creates duplicate photos for the same dish
 * (e.g., "Feijoada Completa" always maps to `feijoada-completa`).
 */
export function buildPratoDiaLibraryId(title: string): string {
  const slug = String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  return slug || `prato-${Date.now()}`;
}

export const DEFAULT_PRATO_DIA_LIBRARY_SEED: PratoDiaLibraryItem[] = [
  {
    id: 'carne-assada-a-gaucha',
    title: 'CARNE ASSADA À GAÚCHA',
    description:
      'Arroz, feijão, nossa suculenta carne assada regada ao molho, vinagrete e fritas.',
    price: 25.0,
    image: '/assets/cropped/prato_dia_carne_assada.webp?v=1',
    preferredWeekday: null,
    timesUsed: 1,
    lastUsedDateKey: getTodayDateKey(),
    publishedDates: [getTodayDateKey()],
  },
  {
    id: 'feijoada-completa',
    title: 'FEIJOADA COMPLETA',
    description: 'Acompanha couve, farofa, torresmo e laranja.',
    price: 25.0,
    image: OFFICIAL_FEIJOADA_CARD_URL,
    preferredWeekday: 5,
    timesUsed: 1,
    publishedDates: [],
  },
];

export function subscribePratoDiaLibrary(
  onData: (items: PratoDiaLibraryItem[]) => void
): () => void {
  const q = query(collection(db, 'prato_dia_library'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const list: PratoDiaLibraryItem[] = snap.docs
        .map((d) => {
          const raw = d.data() as PratoDiaLibraryItem & { updatedAt?: unknown };
          const rawDates = Array.isArray(raw.publishedDates)
            ? raw.publishedDates
                .filter((dk): dk is string => typeof dk === 'string' && dk.length === 10)
                .slice(0, 60)
            : raw.lastUsedDateKey && raw.lastUsedDateKey.length === 10
              ? [raw.lastUsedDateKey]
              : [];
          return {
            ...raw,
            id: raw.id || d.id,
            title: String(raw.title || '').trim(),
            description: String(raw.description || '').trim(),
            price: Number(raw.price || 0),
            image: normalizeFeijoadaPhotoVersion(raw.image),
            promoBadge:
              typeof raw.promoBadge === 'string' && raw.promoBadge.trim()
                ? raw.promoBadge.trim().slice(0, 24)
                : undefined,
            preferredWeekday:
              typeof raw.preferredWeekday === 'number' &&
              raw.preferredWeekday >= 0 &&
              raw.preferredWeekday <= 6
                ? raw.preferredWeekday
                : null,
            timesUsed: Math.max(0, Number(raw.timesUsed || 0)),
            lastUsedDateKey:
              typeof raw.lastUsedDateKey === 'string'
                ? raw.lastUsedDateKey
                : rawDates[0],
            publishedDates: rawDates,
            updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
          };
        })
        .sort((a, b) => (b.timesUsed - a.timesUsed) || a.title.localeCompare(b.title, 'pt-BR'));
      saveLocalSnapshot('prato_dia_library', list);
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler prato_dia_library:', err);
    }
  );
}

export async function upsertPratoDiaLibraryItem(input: {
  id?: string;
  title: string;
  description?: string;
  price: number;
  image?: string;
  promoBadge?: string;
  preferredWeekday?: number | null;
  incrementUsage?: boolean;
  lastUsedDateKey?: string;
}): Promise<PratoDiaLibraryItem> {
  const cleanTitle = input.title.trim().toUpperCase().slice(0, 120);
  const id = sanitizeId(input.id || buildPratoDiaLibraryId(cleanTitle));
  const ref = doc(db, 'prato_dia_library', id);

  let existing: Partial<PratoDiaLibraryItem> | null = null;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      existing = snap.data() as Partial<PratoDiaLibraryItem>;
    }
  } catch {
    // Proceed with upsert if offline/read cache unavailable
  }

  const incomingImg = (input.image || '').trim();
  const isIncomingRealPhoto =
    Boolean(incomingImg) && !incomingImg.includes('prato_dia_silhueta');
  const existingImg = (existing?.image || '').trim();
  const resolvedImage = (
    isIncomingRealPhoto
      ? incomingImg
      : existingImg || incomingImg || '/assets/cropped/prato_dia_silhueta.webp'
  ).slice(0, 450000);

  const prevTimes = Math.max(0, Number(existing?.timesUsed || 0));
  const nextTimesUsed = input.incrementUsage
    ? Math.min(10000, prevTimes + 1)
    : Math.max(1, prevTimes);

  const nextPreferredWeekday =
    input.preferredWeekday !== undefined
      ? input.preferredWeekday
      : existing?.preferredWeekday ?? null;

  const incomingDate =
    input.lastUsedDateKey && input.lastUsedDateKey.length === 10
      ? input.lastUsedDateKey
      : '';
  const prevDates = Array.isArray(existing?.publishedDates)
    ? existing!.publishedDates.filter(
        (dk): dk is string => typeof dk === 'string' && dk.length === 10
      )
    : existing?.lastUsedDateKey && existing.lastUsedDateKey.length === 10
      ? [existing.lastUsedDateKey]
      : [];
  const nextPublishedDates = Array.from(
    new Set(incomingDate ? [incomingDate, ...prevDates] : prevDates)
  )
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 60);

  const nextLastUsed = incomingDate || nextPublishedDates[0] || '';

  const resolvedPromoBadge =
    input.promoBadge !== undefined
      ? input.promoBadge.trim().slice(0, 24)
      : (existing?.promoBadge || '').trim().slice(0, 24);

  const payload = {
    id,
    title: cleanTitle,
    description: (input.description ?? existing?.description ?? '')
      .trim()
      .slice(0, 300),
    price: Math.max(0, Math.min(5000, Number(input.price || 0))),
    image: resolvedImage,
    ...(resolvedPromoBadge ? { promoBadge: resolvedPromoBadge } : {}),
    preferredWeekday:
      typeof nextPreferredWeekday === 'number' &&
      nextPreferredWeekday >= 0 &&
      nextPreferredWeekday <= 6
        ? nextPreferredWeekday
        : null,
    timesUsed: nextTimesUsed,
    ...(nextLastUsed ? { lastUsedDateKey: nextLastUsed } : {}),
    publishedDates: nextPublishedDates,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `prato_dia_library/${id}`);
  }

  return {
    id,
    title: payload.title,
    description: payload.description,
    price: payload.price,
    image: payload.image,
    promoBadge: resolvedPromoBadge || undefined,
    preferredWeekday: payload.preferredWeekday,
    timesUsed: payload.timesUsed,
    lastUsedDateKey: nextLastUsed || undefined,
    publishedDates: nextPublishedDates,
    updatedAtMs: Date.now(),
  };
}

export async function deletePratoDiaLibraryItem(dishId: string): Promise<void> {
  const id = sanitizeId(dishId);
  try {
    await deleteDoc(doc(db, 'prato_dia_library', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `prato_dia_library/${id}`);
  }
}

export function subscribeSiteCms(
  onData: (cms: SiteCmsConfig) => void
): () => void {
  return onSnapshot(
    doc(db, 'site_cms', 'main'),
    (snap) => {
      if (snap.exists()) {
        const raw = snap.data() as Partial<SiteCmsConfig> & { updatedAt?: unknown };
        const merged = mergeSiteCms({
          ...raw,
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        });
        saveLocalSnapshot('site_cms', merged);
        onData(merged);
      } else {
        onData(DEFAULT_SITE_CMS);
      }
    },
    (err) => {
      console.warn('Erro ao ler site_cms:', err);
    }
  );
}

export async function saveSiteCms(
  cms: Omit<SiteCmsConfig, 'updatedAtMs'>,
  uid: string
): Promise<void> {
  try {
    await setDoc(doc(db, 'site_cms', 'main'), {
      sections: cms.sections,
      riceOptions: cms.riceOptions.slice(0, 30),
      garnishOptions: cms.garnishOptions.slice(0, 30),
      accompanimentOptions: cms.accompanimentOptions.slice(0, 30),
      customFields: (cms.customFields || []).slice(0, 30),
      updatedBy: uid.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_cms/main');
  }
}

// --- Customer Favorites, Restrictions, Preferences & Birthday Profile ---
function clampInt(value: number, min: number, max: number): number {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export async function loadCustomerProfile(uid: string): Promise<CustomerProfile | null> {
  const cleanUid = sanitizeId(uid);
  if (!cleanUid) return null;
  try {
    const snap = await getDoc(doc(db, 'customer_profiles', cleanUid));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<CustomerProfile>;
    return {
      uid: cleanUid,
      email: String(raw.email || ''),
      displayName: String(raw.displayName || 'Cliente'),
      phone: String(raw.phone || ''),
      birthDay: clampInt(raw.birthDay ?? 0, 0, 31),
      birthMonth: clampInt(raw.birthMonth ?? 0, 0, 12),
      restrictions: String(raw.restrictions || ''),
      preferences: String(raw.preferences || ''),
      otherNotes: String(raw.otherNotes || ''),
      favoriteItemIds: Array.isArray(raw.favoriteItemIds)
        ? raw.favoriteItemIds.map((id) => String(id).slice(0, 128)).slice(0, 40)
        : [],
      includeInOrders: raw.includeInOrders !== false,
      birthdayGiftClaimedYear: clampInt(raw.birthdayGiftClaimedYear ?? 0, 0, 2100),
    };
  } catch (err) {
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (msg.includes('offline') || msg.includes('target id already exists')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, `customer_profiles/${cleanUid}`);
  }
}

export async function saveCustomerProfile(
  profile: CustomerProfile,
  existsInCloud: boolean
): Promise<void> {
  const cleanUid = sanitizeId(profile.uid);
  const safePayload = {
    uid: cleanUid,
    email: profile.email.trim().slice(0, 160),
    displayName: (profile.displayName.trim() || 'Cliente').slice(0, 120),
    phone: profile.phone.trim().slice(0, 40),
    birthDay: clampInt(profile.birthDay, 0, 31),
    birthMonth: clampInt(profile.birthMonth, 0, 12),
    restrictions: profile.restrictions.trim().slice(0, 400),
    preferences: profile.preferences.trim().slice(0, 400),
    otherNotes: profile.otherNotes.trim().slice(0, 400),
    favoriteItemIds: profile.favoriteItemIds
      .map((id) => String(id).trim().slice(0, 128))
      .filter(Boolean)
      .slice(0, 40),
    includeInOrders: Boolean(profile.includeInOrders),
    birthdayGiftClaimedYear: existsInCloud
      ? clampInt(profile.birthdayGiftClaimedYear, 0, 2100)
      : 0,
    updatedAt: serverTimestamp(),
  };

  try {
    if (!existsInCloud) {
      await setDoc(doc(db, 'customer_profiles', cleanUid), {
        ...safePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'customer_profiles', cleanUid), {
        displayName: safePayload.displayName,
        phone: safePayload.phone,
        birthDay: safePayload.birthDay,
        birthMonth: safePayload.birthMonth,
        restrictions: safePayload.restrictions,
        preferences: safePayload.preferences,
        otherNotes: safePayload.otherNotes,
        favoriteItemIds: safePayload.favoriteItemIds,
        includeInOrders: safePayload.includeInOrders,
        birthdayGiftClaimedYear: safePayload.birthdayGiftClaimedYear,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(
      err,
      existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
      `customer_profiles/${cleanUid}`
    );
  }
}

export async function claimCustomerBirthdayGift(
  uid: string,
  year: number
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  if (!cleanUid) return;
  try {
    await updateDoc(doc(db, 'customer_profiles', cleanUid), {
      birthdayGiftClaimedYear: clampInt(year, 2024, 2100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Erro ao registrar resgate do brinde de aniversário:', err);
  }
}

// --- J9 Soluções Developer Runtime Flags & Confidential Vault ---
export function subscribeDeveloperRuntimeConfig(
  onData: (config: DeveloperRuntimeConfig) => void
): () => void {
  return onSnapshot(
    doc(db, 'developer_runtime', 'global'),
    (snap) => {
      if (snap.exists()) {
        const raw = snap.data() as Partial<DeveloperRuntimeConfig> & {
          updatedAt?: unknown;
        };
        const merged: DeveloperRuntimeConfig = {
          ...DEFAULT_DEVELOPER_RUNTIME_CONFIG,
          ...raw,
          blockScreenCapture: raw.blockScreenCapture === true,
          updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
        };
        saveLocalSnapshot('developer_runtime', merged);
        onData(merged);
      } else {
        onData(DEFAULT_DEVELOPER_RUNTIME_CONFIG);
      }
    },
    (err) => {
      console.warn('Erro ao observar developer_runtime:', err);
      onData(DEFAULT_DEVELOPER_RUNTIME_CONFIG);
    }
  );
}

export async function saveDeveloperRuntimeConfig(
  config: DeveloperRuntimeConfig,
  actorEmail: string
): Promise<void> {
  const safePayload = {
    maintenanceMode: Boolean(config.maintenanceMode),
    maintenanceTitle: (config.maintenanceTitle || '').trim().slice(0, 120),
    maintenanceMessage: (config.maintenanceMessage || '').trim().slice(0, 300),
    subscriptionSuspended: Boolean(config.subscriptionSuspended),
    subscriptionNotice: (config.subscriptionNotice || '').trim().slice(0, 300),
    enableVoiceAssistant: Boolean(config.enableVoiceAssistant),
    enablePixReceiptValidation: Boolean(config.enablePixReceiptValidation),
    enableBirthdayBenefit: Boolean(config.enableBirthdayBenefit),
    enableConfetti: Boolean(config.enableConfetti),
    enableOrderSoundFx: Boolean(config.enableOrderSoundFx),
    blockScreenCapture: config.blockScreenCapture === true,
    appVersion: (config.appVersion.trim() || '6.2.0-j9').slice(0, 40),
    updatedByEmail: actorEmail.trim().toLowerCase().slice(0, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'developer_runtime', 'global'), safePayload, {
      merge: true,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'developer_runtime/global');
  }
}

export function subscribeDeveloperVault(
  onData: (entries: DeveloperVaultEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const q = query(collection(db, 'developer_vault'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: DeveloperVaultEntry[] = snap.docs
        .map((d) => {
          const raw = d.data() as Partial<DeveloperVaultEntry> & {
            createdAt?: unknown;
            updatedAt?: unknown;
          };
          return {
            id: sanitizeId(String(raw.id || d.id)),
            title: String(raw.title || 'Sem título'),
            category: (
              raw.category === 'changelog' ||
              raw.category === 'seguranca' ||
              raw.category === 'runbook'
                ? raw.category
                : 'nota_tecnica'
            ) as DeveloperVaultCategory,
            content: String(raw.content || ''),
            versionTag: raw.versionTag ? String(raw.versionTag) : '',
            pinned: Boolean(raw.pinned),
            updatedByUid: raw.updatedByUid ? String(raw.updatedByUid) : undefined,
            updatedByEmail: String(raw.updatedByEmail || ''),
            createdAtMs: raw.createdAt ? toMillis(raw.createdAt) : undefined,
            updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
          };
        })
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
        });
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Erro ao ler developer_vault:', err);
    }
  );
}

export async function saveDeveloperVaultEntry(
  entry: Omit<DeveloperVaultEntry, 'createdAtMs' | 'updatedAtMs'> & {
    isNew?: boolean;
  },
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const cleanId = sanitizeId(entry.id || `j9-${Date.now()}`);
  const basePayload = {
    id: cleanId,
    title: (entry.title.trim() || 'Registro Técnico').slice(0, 140),
    category: entry.category,
    content: (entry.content.trim() || '-').slice(0, 4000),
    versionTag: (entry.versionTag || '').trim().slice(0, 40),
    pinned: Boolean(entry.pinned),
    updatedByUid: sanitizeId(actorUid),
    updatedByEmail: actorEmail.trim().toLowerCase().slice(0, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    if (entry.isNew) {
      await setDoc(doc(db, 'developer_vault', cleanId), {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'developer_vault', cleanId), basePayload);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      entry.isNew ? OperationType.CREATE : OperationType.UPDATE,
      `developer_vault/${cleanId}`
    );
  }
}

export async function deleteDeveloperVaultEntry(docId: string): Promise<void> {
  const cleanId = sanitizeId(docId);
  try {
    await deleteDoc(doc(db, 'developer_vault', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `developer_vault/${cleanId}`);
  }
}

/* ============================================================================
 * SUPPLY ITEMS (Insumos: Descartáveis, Ingredientes, Proteínas, Limpeza)
 * ============================================================================ */

const VALID_SUPPLY_CATEGORIES: SupplyCategory[] = [
  'armazem',
  'horta',
  'proteinas',
  'descartaveis',
  'limpeza',
  'outros',
];

function normalizeSupplyCategory(raw: unknown): SupplyCategory {
  if (raw === 'ingredientes') return 'armazem';
  if (VALID_SUPPLY_CATEGORIES.includes(raw as SupplyCategory)) {
    return raw as SupplyCategory;
  }
  return 'outros';
}

export function subscribeSupplyItems(
  onData: (items: SupplyItem[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  return onSnapshot(
    collection(db, 'supply_items'),
    (snap) => {
      const list: SupplyItem[] = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            id: sanitizeId(String(raw.id || d.id)),
            name: String(raw.name || 'Insumo'),
            category: normalizeSupplyCategory(raw.category),
            subGroup: raw.subGroup ? String(raw.subGroup) : '',
            unit: String(raw.unit || 'un'),
            currentStock: Math.max(0, Number(raw.currentStock) || 0),
            minStock: Math.max(0, Number(raw.minStock) || 0),
            supplier: raw.supplier ? String(raw.supplier) : '',
            lastPrice:
              typeof raw.lastPrice === 'number' && !Number.isNaN(raw.lastPrice)
                ? Math.max(0, raw.lastPrice)
                : undefined,
            notes: raw.notes ? String(raw.notes) : '',
            active: raw.active !== false,
            sortOrder:
              typeof raw.sortOrder === 'number' ? raw.sortOrder : 50,
            updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      saveLocalSnapshot('supply_items', list).catch(() => {});
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler supply_items:', err);
    }
  );
}

export async function saveSupplyItem(
  item: Omit<SupplyItem, 'updatedAtMs'>
): Promise<void> {
  const cleanId = sanitizeId(item.id || `insumo-${Date.now()}`);
  const payload = {
    id: cleanId,
    name: (item.name.trim() || 'Insumo').slice(0, 140),
    category: normalizeSupplyCategory(item.category),
    subGroup: (item.subGroup || '').trim().slice(0, 80),
    unit: (item.unit.trim() || 'un').slice(0, 30),
    currentStock: Math.max(0, Math.min(1000000, Number(item.currentStock) || 0)),
    minStock: Math.max(0, Math.min(1000000, Number(item.minStock) || 0)),
    supplier: (item.supplier || '').trim().slice(0, 100),
    ...(typeof item.lastPrice === 'number' && !Number.isNaN(item.lastPrice) && item.lastPrice >= 0
      ? { lastPrice: Math.min(1000000, item.lastPrice) }
      : { lastPrice: null }),
    notes: (item.notes || '').trim().slice(0, 300),
    active: item.active !== false,
    sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : 50,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'supply_items', cleanId), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `supply_items/${cleanId}`);
  }
}

export async function updateSupplyStock(
  supplyId: string,
  nextStock: number
): Promise<void> {
  const cleanId = sanitizeId(supplyId);
  const clamped = Math.max(0, Math.min(1000000, Number(nextStock) || 0));
  try {
    await updateDoc(doc(db, 'supply_items', cleanId), {
      currentStock: clamped,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supply_items/${cleanId}`);
  }
}

export async function deleteSupplyItem(supplyId: string): Promise<void> {
  const cleanId = sanitizeId(supplyId);
  try {
    await deleteDoc(doc(db, 'supply_items', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `supply_items/${cleanId}`);
  }
}

export async function seedDefaultSuppliesIfEmpty(): Promise<number> {
  try {
    const existingSnap = await getDocs(collection(db, 'supply_items'));
    const existingMap = new Map(
      existingSnap.docs.map((d) => [d.id, d.data()])
    );
    const allSeeds = buildSeedSupplyItems();
    const batch = writeBatch(db);
    let changesCount = 0;

    allSeeds.forEach((item) => {
      const existing = existingMap.get(item.id);
      if (!existing) {
        batch.set(doc(db, 'supply_items', item.id), {
          id: item.id,
          name: item.name,
          category: item.category,
          subGroup: item.subGroup || '',
          unit: item.unit,
          currentStock: item.currentStock,
          minStock: item.minStock,
          notes: item.notes || '',
          active: item.active,
          sortOrder: item.sortOrder ?? 50,
          updatedAt: serverTimestamp(),
        });
        changesCount += 1;
      } else if (!existing.subGroup && item.subGroup) {
        // Backfill subGroup on previously seeded disposables without overwriting currentStock
        batch.set(
          doc(db, 'supply_items', item.id),
          {
            subGroup: item.subGroup,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        changesCount += 1;
      }
    });

    if (changesCount === 0) return 0;
    await batch.commit();
    return changesCount;
  } catch (err) {
    console.warn('Falha ao semear catálogo de insumos:', err);
    return 0;
  }
}

/* ============================================================================
 * DISH SUGGESTIONS ("Sugira um Prato do Bairro" — 1 por cliente/mês)
 * ============================================================================ */

const VALID_SUGGESTION_STATUSES: DishSuggestionStatus[] = [
  'pendente',
  'destaque',
  'vencedora',
  'premio_entregue',
  'arquivada',
];

export function getCurrentSuggestionCycleKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatSuggestionCycleLabel(cycleKey: string): string {
  const match = cycleKey.match(/^(\d{4})-(\d{2})$/);
  if (!match) return cycleKey;
  const monthNames = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];
  const monthIdx = Number(match[2]) - 1;
  return `${monthNames[monthIdx] || match[2]}/${match[1]}`;
}

function mapDishSuggestionDoc(docId: string, raw: Record<string, unknown>): DishSuggestion {
  const statusRaw = String(raw.status || 'pendente') as DishSuggestionStatus;
  const status: DishSuggestionStatus = VALID_SUGGESTION_STATUSES.includes(statusRaw)
    ? statusRaw
    : 'pendente';
  return {
    id: String(raw.id || docId),
    cycleKey: String(raw.cycleKey || getCurrentSuggestionCycleKey()),
    customerUid: String(raw.customerUid || ''),
    customerName: String(raw.customerName || 'Cliente'),
    customerEmail: String(raw.customerEmail || ''),
    customerPhone: raw.customerPhone ? String(raw.customerPhone) : undefined,
    neighborhood: raw.neighborhood ? String(raw.neighborhood) : undefined,
    dishName: String(raw.dishName || ''),
    reason: String(raw.reason || ''),
    status,
    adminNote: raw.adminNote ? String(raw.adminNote) : undefined,
    createdAtMs: raw.createdAt ? toMillis(raw.createdAt) : undefined,
    updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
  };
}

export function subscribeMyDishSuggestions(
  uid: string,
  onData: (suggestions: DishSuggestion[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth() || !uid) {
    return () => {};
  }
  const q = query(
    collection(db, 'dish_suggestions'),
    where('customerUid', '==', uid),
    limit(24)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapDishSuggestionDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler minhas sugestões de pratos:', err);
    }
  );
}

export function subscribeAllDishSuggestions(
  onData: (suggestions: DishSuggestion[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const q = query(collection(db, 'dish_suggestions'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapDishSuggestionDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler sugestões de pratos:', err);
    }
  );
}

export async function submitDishSuggestion(
  user: User,
  input: {
    customerName: string;
    customerPhone?: string;
    neighborhood?: string;
    dishName: string;
    reason: string;
  }
): Promise<DishSuggestion> {
  if (!user.email) {
    throw new Error('Sua conta precisa ter um e-mail verificado para enviar uma sugestão.');
  }
  const cycleKey = getCurrentSuggestionCycleKey();
  const suggestionId = `${user.uid}_${cycleKey}`;
  const docRef = doc(db, 'dish_suggestions', suggestionId);

  const dishName = input.dishName.trim().slice(0, 100);
  const reason = input.reason.trim().slice(0, 400);
  const customerName = (input.customerName.trim() || user.displayName || user.email.split('@')[0] || 'Cliente').slice(0, 120);
  const customerPhone = (input.customerPhone || '').trim().slice(0, 40);
  const neighborhood = (input.neighborhood || '').trim().slice(0, 100);

  if (dishName.length < 2) {
    throw new Error('Informe o nome do prato sugerido (mínimo 2 caracteres).');
  }
  if (reason.length < 5) {
    throw new Error('Conte rapidamente por que esse prato combina com a Farofa (mínimo 5 caracteres).');
  }

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      throw new Error(
        `Você já enviou sua sugestão no ciclo de ${formatSuggestionCycleLabel(cycleKey)}. Uma nova participação abre no próximo mês.`
      );
    }

    const payload: Record<string, unknown> = {
      id: suggestionId,
      cycleKey,
      customerUid: user.uid,
      customerName,
      customerEmail: user.email.trim().toLowerCase().slice(0, 160),
      dishName,
      reason,
      status: 'pendente' as DishSuggestionStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (customerPhone) payload.customerPhone = customerPhone;
    if (neighborhood) payload.neighborhood = neighborhood;

    await setDoc(docRef, payload);

    return {
      id: suggestionId,
      cycleKey,
      customerUid: user.uid,
      customerName,
      customerEmail: user.email.trim().toLowerCase().slice(0, 160),
      customerPhone: customerPhone || undefined,
      neighborhood: neighborhood || undefined,
      dishName,
      reason,
      status: 'pendente',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('Você já enviou sua sugestão')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, `dish_suggestions/${suggestionId}`);
  }
}

export async function updateDishSuggestionStatus(
  suggestionId: string,
  status: DishSuggestionStatus,
  adminNote?: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (adminNote !== undefined) {
    payload.adminNote = adminNote.trim().slice(0, 240);
  }
  try {
    await updateDoc(doc(db, 'dish_suggestions', suggestionId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `dish_suggestions/${suggestionId}`);
  }
}

export async function deleteDishSuggestion(suggestionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'dish_suggestions', suggestionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `dish_suggestions/${suggestionId}`);
  }
}

export function extractPublicFirstName(fullName: string): string {
  const cleaned = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Vizinho';
  const first = cleaned.split(' ')[0] || 'Vizinho';
  return first.slice(0, 40);
}

export function subscribeCommunityWinner(
  onData: (winner: CommunityWinnerShowcase | null) => void
): () => void {
  const docRef = doc(db, 'app_settings', 'community_winner');
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const raw = data.communityWinner as Record<string, unknown> | null | undefined;
      if (!raw || typeof raw !== 'object' || raw.active !== true) {
        onData(null);
        return;
      }
      onData({
        active: true,
        dishName: String(raw.dishName || ''),
        firstName: String(raw.firstName || 'Vizinho'),
        neighborhood: raw.neighborhood ? String(raw.neighborhood) : undefined,
        cycleKey: String(raw.cycleKey || getCurrentSuggestionCycleKey()),
        suggestionId: raw.suggestionId ? String(raw.suggestionId) : undefined,
        updatedAtMs: data.updatedAt ? toMillis(data.updatedAt) : undefined,
      });
    },
    (err) => {
      console.warn('Erro ao ler selo comunitário da vitrine:', err);
      onData(null);
    }
  );
}

export async function saveCommunityWinner(
  winner: CommunityWinnerShowcase | null,
  updatedByUid?: string
): Promise<void> {
  const docRef = doc(db, 'app_settings', 'community_winner');
  const sanitizedWinner = winner
    ? {
        active: Boolean(winner.active),
        dishName: winner.dishName.trim().slice(0, 100),
        firstName: extractPublicFirstName(winner.firstName),
        cycleKey: winner.cycleKey.trim().slice(0, 7),
        ...(winner.neighborhood?.trim()
          ? { neighborhood: winner.neighborhood.trim().slice(0, 100) }
          : {}),
        ...(winner.suggestionId?.trim()
          ? { suggestionId: winner.suggestionId.trim().slice(0, 128) }
          : {}),
      }
    : null;

  const payload: Record<string, unknown> = {
    communityWinner: sanitizedWinner,
    updatedAt: serverTimestamp(),
  };
  if (updatedByUid?.trim()) {
    payload.updatedBy = updatedByUid.trim().slice(0, 128);
  }

  try {
    await setDoc(docRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'app_settings/community_winner');
  }
}

// --- Fichas Técnicas de Custo por Prato (Admin-only cloud sync) ---
export function subscribeDishCostSheets(
  onData: (sheets: DishCostSnapshot[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    return () => {};
  }
  const q = query(collection(db, 'dish_cost_sheets'), orderBy('updatedAtMs', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: DishCostSnapshot[] = snap.docs.map((d) => {
        const raw = d.data() as Partial<DishCostSnapshot> & { updatedAt?: unknown };
        const items = Array.isArray(raw.items)
          ? raw.items.slice(0, 40).map((it, idx) => ({
              id: String(it?.id || `item_${idx}`).slice(0, 80),
              label: String(it?.label || 'Insumo').slice(0, 120),
              unitCost: Number.isFinite(Number(it?.unitCost)) ? Math.max(0, Number(it?.unitCost)) : 0,
            }))
          : [];
        return {
          id: String(raw.id || d.id),
          dishId: typeof raw.dishId === 'string' && raw.dishId.trim() ? raw.dishId.trim() : undefined,
          dishName: String(raw.dishName || 'Prato sem nome'),
          normalizedName: String(raw.normalizedName || normalizeDishCostName(String(raw.dishName || ''))),
          salePrice: Number.isFinite(Number(raw.salePrice)) ? Number(raw.salePrice) : 0,
          dailyVolume: Number.isFinite(Number(raw.dailyVolume)) ? Number(raw.dailyVolume) : 80,
          workDaysPerMonth: Number.isFinite(Number(raw.workDaysPerMonth)) ? Number(raw.workDaysPerMonth) : 26,
          monthlyFixedCost: Number.isFinite(Number(raw.monthlyFixedCost)) ? Number(raw.monthlyFixedCost) : 0,
          variableUnitCost: Number.isFinite(Number(raw.variableUnitCost)) ? Number(raw.variableUnitCost) : 0,
          fixedPerUnit: Number.isFinite(Number(raw.fixedPerUnit)) ? Number(raw.fixedPerUnit) : 0,
          totalUnitCost: Number.isFinite(Number(raw.totalUnitCost)) ? Number(raw.totalUnitCost) : 0,
          netUnitProfit: Number.isFinite(Number(raw.netUnitProfit)) ? Number(raw.netUnitProfit) : 0,
          netMarginPct: Number.isFinite(Number(raw.netMarginPct)) ? Number(raw.netMarginPct) : 0,
          cmvPct: Number.isFinite(Number(raw.cmvPct)) ? Number(raw.cmvPct) : 0,
          items,
          updatedAtMs:
            typeof raw.updatedAtMs === 'number' && Number.isFinite(raw.updatedAtMs)
              ? raw.updatedAtMs
              : raw.updatedAt
                ? toMillis(raw.updatedAt)
                : Date.now(),
        };
      });
      const synced = syncCloudDishCostSnapshots(list);
      onData(synced);
    },
    (err) => {
      console.warn('Erro ao ler dish_cost_sheets:', err);
    }
  );
}

export async function saveDishCostSheetCloud(
  snapshot: DishCostSnapshot,
  actor?: { uid?: string | null; email?: string | null }
): Promise<void> {
  const id = sanitizeId(snapshot.id);
  const clamp = (n: number, min: number, max: number) =>
    Number.isFinite(n) ? Math.min(max, Math.max(min, Number(n.toFixed(4)))) : min;

  const cleanDishName = (snapshot.dishName || 'Prato sem nome').trim().slice(0, 140) || 'Prato sem nome';
  const cleanNormalized = (normalizeDishCostName(cleanDishName) || id).slice(0, 140);

  const payload: Record<string, unknown> = {
    id,
    dishName: cleanDishName,
    normalizedName: cleanNormalized,
    salePrice: clamp(snapshot.salePrice, 0, 10000),
    dailyVolume: clamp(snapshot.dailyVolume, 0, 100000),
    workDaysPerMonth: clamp(snapshot.workDaysPerMonth, 1, 31),
    monthlyFixedCost: clamp(snapshot.monthlyFixedCost, 0, 10000000),
    variableUnitCost: clamp(snapshot.variableUnitCost, 0, 10000),
    fixedPerUnit: clamp(snapshot.fixedPerUnit, 0, 10000),
    totalUnitCost: clamp(snapshot.totalUnitCost, 0, 20000),
    netUnitProfit: clamp(snapshot.netUnitProfit, -20000, 20000),
    netMarginPct: clamp(snapshot.netMarginPct, -1000, 1000),
    cmvPct: clamp(snapshot.cmvPct, 0, 1000),
    items: (snapshot.items || []).slice(0, 40).map((it, idx) => ({
      id: String(it.id || `item_${idx}`).slice(0, 80),
      label: String(it.label || 'Insumo').trim().slice(0, 120) || 'Insumo',
      unitCost: clamp(it.unitCost, 0, 10000),
    })),
    updatedAtMs: clamp(snapshot.updatedAtMs || Date.now(), 0, 9999999999999),
    updatedAt: serverTimestamp(),
  };

  if (snapshot.dishId?.trim()) {
    payload.dishId = snapshot.dishId.trim().slice(0, 128);
  }
  if (actor?.uid?.trim()) {
    payload.updatedByUid = actor.uid.trim().slice(0, 128);
  }
  if (actor?.email?.trim()) {
    payload.updatedByEmail = actor.email.trim().slice(0, 160);
  }

  try {
    await setDoc(doc(db, 'dish_cost_sheets', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `dish_cost_sheets/${id}`);
  }
}

export async function deleteDishCostSheetCloud(sheetId: string): Promise<void> {
  const id = sanitizeId(sheetId);
  try {
    await deleteDoc(doc(db, 'dish_cost_sheets', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `dish_cost_sheets/${id}`);
  }
}

// --- Entrega Compartilhada (Empresas & Salas Sob Demanda) ---
function mapSharedDeliveryBatchDoc(
  id: string,
  raw: Record<string, unknown>
): SharedDeliveryBatchRecord {
  const feeModeRaw = String(raw.feeMode || 'taxa_colaborativa_fixa');
  const feeMode: SharedDeliveryFeeMode =
    feeModeRaw === 'organizador_paga_colegas_gratis' ||
    feeModeRaw === 'gratis_por_meta'
      ? feeModeRaw
      : 'taxa_colaborativa_fixa';

  const statusRaw = String(raw.status || 'aberto');
  const status: SharedDeliveryBatchStatus =
    statusRaw === 'fechado' ||
    statusRaw === 'em_rota' ||
    statusRaw === 'concluido' ||
    statusRaw === 'cancelado'
      ? statusRaw
      : 'aberto';

  return {
    id,
    mode: raw.mode === 'partner_company' ? 'partner_company' : 'on_demand',
    partnerCompanyId: raw.partnerCompanyId ? String(raw.partnerCompanyId) : undefined,
    companyLabel: String(raw.companyLabel || 'Entrega Compartilhada'),
    zoneId: String(raw.zoneId || ''),
    locationId: raw.locationId ? String(raw.locationId) : undefined,
    neighborhood: String(raw.neighborhood || ''),
    street: String(raw.street || ''),
    number: String(raw.number || ''),
    reference: raw.reference ? String(raw.reference) : undefined,
    organizerFirstName: String(raw.organizerFirstName || 'Organizador'),
    organizerUid: String(raw.organizerUid || 'guest'),
    feeMode,
    baseZoneFee: Number.isFinite(Number(raw.baseZoneFee)) ? Number(raw.baseZoneFee) : 0,
    collaborativeFee: Number.isFinite(Number(raw.collaborativeFee))
      ? Number(raw.collaborativeFee)
      : 2,
    freeGoalMinParticipants: Number.isFinite(Number(raw.freeGoalMinParticipants))
      ? Number(raw.freeGoalMinParticipants)
      : 4,
    maxDishes: Number.isFinite(Number(raw.maxDishes)) ? Number(raw.maxDishes) : 10,
    participantsCount: Number.isFinite(Number(raw.participantsCount))
      ? Number(raw.participantsCount)
      : 1,
    dishesCount: Number.isFinite(Number(raw.dishesCount)) ? Number(raw.dishesCount) : 1,
    closesAtMs: Number.isFinite(Number(raw.closesAtMs)) ? Number(raw.closesAtMs) : Date.now(),
    cutoffLabel: String(raw.cutoffLabel || ''),
    status,
    dateKey: String(raw.dateKey || getTodayDateKey()),
    createdAtMs: toMillis(raw.createdAt),
    updatedAtMs: toMillis(raw.updatedAt),
  };
}

export async function getSharedDeliveryBatch(
  batchCode: string
): Promise<SharedDeliveryBatchRecord | null> {
  const code = normalizeSharedBatchCode(batchCode);
  if (!code) return null;
  try {
    const snap = await getDoc(doc(db, 'shared_delivery_batches', code));
    if (!snap.exists()) return null;
    return mapSharedDeliveryBatchDoc(
      snap.id,
      snap.data() as Record<string, unknown>
    );
  } catch (err) {
    console.warn('Erro ao buscar lote compartilhado:', err);
    return null;
  }
}

export function subscribeSharedDeliveryBatch(
  batchCode: string,
  onData: (batch: SharedDeliveryBatchRecord | null) => void
): () => void {
  const code = normalizeSharedBatchCode(batchCode);
  if (!code) {
    onData(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'shared_delivery_batches', code),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(
        mapSharedDeliveryBatchDoc(snap.id, snap.data() as Record<string, unknown>)
      );
    },
    (err) => {
      console.warn('Erro ao assinar lote compartilhado:', err);
    }
  );
}

export function subscribeTodaySharedDeliveryBatchesForStaff(
  dateKey: string,
  onData: (list: SharedDeliveryBatchRecord[]) => void
): () => void {
  if (!hasVerifiedFirebaseAuth()) {
    onData([]);
    return () => {};
  }
  const safeDateKey = /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    ? dateKey
    : getTodayDateKey();
  const q = query(
    collection(db, 'shared_delivery_batches'),
    where('dateKey', '==', safeDateKey),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) =>
          mapSharedDeliveryBatchDoc(d.id, d.data() as Record<string, unknown>)
        )
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    (err) => {
      console.warn('Erro ao listar lotes compartilhados do dia:', err);
    }
  );
}

export interface CreateOrJoinSharedBatchInput {
  batchCode: string;
  mode: 'on_demand' | 'partner_company';
  partnerCompanyId?: string;
  companyLabel: string;
  zoneId?: string;
  locationId?: string;
  neighborhood: string;
  street: string;
  number?: string;
  reference?: string;
  organizerFirstName: string;
  organizerUid: string;
  feeMode: SharedDeliveryFeeMode;
  baseZoneFee: number;
  collaborativeFee: number;
  freeGoalMinParticipants: number;
  maxDishes: number;
  dishesToAdd: number;
  closesAtMs: number;
  cutoffLabel?: string;
  dateKey?: string;
}

export async function createOrJoinSharedDeliveryBatch(
  input: CreateOrJoinSharedBatchInput
): Promise<{ batch: SharedDeliveryBatchRecord; role: 'organizador' | 'participante' }> {
  const code = normalizeSharedBatchCode(input.batchCode);
  if (!code) {
    throw new Error('Código de lote compartilhado inválido.');
  }
  const ref = doc(db, 'shared_delivery_batches', code);
  const safeDishesToAdd = Math.max(1, Math.min(25, Math.round(input.dishesToAdd || 1)));
  const safeMaxDishes = Math.max(2, Math.min(25, Math.round(input.maxDishes || 10)));
  const safeDateKey =
    input.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(input.dateKey)
      ? input.dateKey
      : getTodayDateKey();
  const safeFirstName =
    (input.organizerFirstName || 'Cliente').trim().split(/\s+/)[0].slice(0, 40) ||
    'Cliente';
  const safeUid = (input.organizerUid || 'guest').trim().slice(0, 128) || 'guest';

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        const existing = mapSharedDeliveryBatchDoc(
          snap.id,
          snap.data() as Record<string, unknown>
        );
        if (existing.status !== 'aberto') {
          throw new Error('Este lote já foi fechado para novos pedidos.');
        }
        if (Date.now() > existing.closesAtMs) {
          throw new Error('O horário de corte deste lote já passou.');
        }
        const nextDishes = existing.dishesCount + safeDishesToAdd;
        if (nextDishes > existing.maxDishes) {
          const remaining = Math.max(0, existing.maxDishes - existing.dishesCount);
          throw new Error(
            remaining > 0
              ? `A bag deste lote comporta mais ${remaining} marmita(s).`
              : 'A bag deste lote já atingiu a capacidade máxima.'
          );
        }
        const nextParticipants = existing.participantsCount + 1;
        tx.update(ref, {
          participantsCount: nextParticipants,
          dishesCount: nextDishes,
          updatedAt: serverTimestamp(),
        });
        return {
          role: 'participante' as const,
          batch: {
            ...existing,
            participantsCount: nextParticipants,
            dishesCount: nextDishes,
            updatedAtMs: Date.now(),
          },
        };
      }

      if (safeDishesToAdd > safeMaxDishes) {
        throw new Error(
          `O limite da bag para este lote é de ${safeMaxDishes} marmitas.`
        );
      }

      const payload: Record<string, unknown> = {
        id: code,
        mode: input.mode === 'partner_company' ? 'partner_company' : 'on_demand',
        ...(input.partnerCompanyId?.trim()
          ? { partnerCompanyId: input.partnerCompanyId.trim().slice(0, 64) }
          : {}),
        companyLabel:
          (input.companyLabel || 'Entrega Compartilhada').trim().slice(0, 120) ||
          'Entrega Compartilhada',
        ...(input.zoneId?.trim() ? { zoneId: input.zoneId.trim().slice(0, 128) } : {}),
        ...(input.locationId?.trim()
          ? { locationId: input.locationId.trim().slice(0, 128) }
          : {}),
        neighborhood:
          (input.neighborhood || 'Bairro').trim().slice(0, 120) || 'Bairro',
        street: (input.street || 'Endereço').trim().slice(0, 200) || 'Endereço',
        ...(input.number?.trim() ? { number: input.number.trim().slice(0, 40) } : {}),
        ...(input.reference?.trim()
          ? { reference: input.reference.trim().slice(0, 180) }
          : {}),
        organizerFirstName: safeFirstName,
        organizerUid: safeUid,
        feeMode: input.feeMode,
        baseZoneFee: Math.max(0, Math.min(500, Number(input.baseZoneFee || 0))),
        collaborativeFee: Math.max(0, Math.min(100, Number(input.collaborativeFee || 0))),
        freeGoalMinParticipants: Math.max(
          2,
          Math.min(30, Math.round(input.freeGoalMinParticipants || 4))
        ),
        maxDishes: safeMaxDishes,
        participantsCount: 1,
        dishesCount: safeDishesToAdd,
        closesAtMs: Math.max(Date.now() + 60_000, Math.round(input.closesAtMs)),
        ...(input.cutoffLabel?.trim()
          ? { cutoffLabel: input.cutoffLabel.trim().slice(0, 80) }
          : {}),
        status: 'aberto',
        dateKey: safeDateKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.set(ref, payload);
      return {
        role: 'organizador' as const,
        batch: mapSharedDeliveryBatchDoc(code, {
          ...payload,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }),
      };
    });
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('permission')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `shared_delivery_batches/${code}`);
    throw err;
  }
}

export async function updateSharedDeliveryBatchStatus(
  batchCode: string,
  status: SharedDeliveryBatchStatus
): Promise<void> {
  const code = normalizeSharedBatchCode(batchCode);
  if (!code) return;
  try {
    await updateDoc(doc(db, 'shared_delivery_batches', code), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `shared_delivery_batches/${code}`);
  }
}

export async function saveSharedDeliveryConfig(
  currentSettings: StoreSettings,
  config: SharedDeliveryConfig,
  userUid: string
): Promise<void> {
  await saveStoreSettings(
    {
      ...currentSettings,
      sharedDeliveryConfig: sanitizeSharedDeliveryConfig(config),
    },
    userUid
  );
}

// --- Team Notices (Recados da Equipe / Conferência no Bloco de Notas) ---
const VALID_TEAM_NOTICE_CATEGORIES: TeamNoticeCategory[] = [
  'conferencia',
  'operacao',
  'caixa',
  'entrega',
  'aviso',
];

function normalizeTeamNoticeCategory(raw: unknown): TeamNoticeCategory {
  if (
    typeof raw === 'string' &&
    VALID_TEAM_NOTICE_CATEGORIES.includes(raw as TeamNoticeCategory)
  ) {
    return raw as TeamNoticeCategory;
  }
  return 'conferencia';
}

function mapTeamNoticeDoc(
  docId: string,
  raw: Record<string, unknown>
): TeamNotice {
  const ackedByUids = Array.isArray(raw.ackedByUids)
    ? raw.ackedByUids
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 128))
        .slice(0, 40)
    : [];
  const ackedByNames = Array.isArray(raw.ackedByNames)
    ? raw.ackedByNames
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 80))
        .slice(0, 40)
    : [];
  const targetUids = Array.isArray(raw.targetUids)
    ? raw.targetUids
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 128))
        .slice(0, 20)
    : [];
  const targetNames = Array.isArray(raw.targetNames)
    ? raw.targetNames
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 80))
        .slice(0, 20)
    : [];
  const targetMode: 'all' | 'direct' =
    raw.targetMode === 'direct' && targetUids.length > 0 ? 'direct' : 'all';

  return {
    id: sanitizeId(String(raw.id || docId)),
    category: normalizeTeamNoticeCategory(raw.category),
    text: String(raw.text || '').trim().slice(0, 600),
    authorUid: String(raw.authorUid || '').trim().slice(0, 128),
    authorName: String(raw.authorName || 'Equipe').trim().slice(0, 80) || 'Equipe',
    authorRole: raw.authorRole === 'admin' ? 'admin' : 'funcionario',
    pinned: raw.pinned === true,
    ackedByUids,
    ackedByNames,
    targetMode,
    ...(targetUids.length > 0 ? { targetUids, targetNames } : {}),
    dateKey:
      typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)
        ? raw.dateKey
        : getTodayDateKey(),
    createdAtMs: raw.createdAt ? toMillis(raw.createdAt) : Date.now(),
    updatedAtMs: raw.updatedAt ? toMillis(raw.updatedAt) : undefined,
  };
}

export function subscribeTeamNotices(
  onData: (notices: TeamNotice[]) => void,
  options?: {
    limitCount?: number;
    onError?: (err: unknown) => void;
  }
): () => void {
  const maxItems = Math.max(10, Math.min(80, options?.limitCount ?? 40));
  let emittedLive = false;

  // Serve local cached snapshot immediately so offline / slow networks render smoothly
  void loadLocalSnapshot<TeamNotice[]>('team_notices')
    .then((cached) => {
      if (!emittedLive && Array.isArray(cached) && cached.length > 0) {
        onData(cached);
      }
    })
    .catch(() => {
      // ignore local snapshot read errors
    });

  const q = query(
    collection(db, 'team_notices'),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );

  return onSnapshot(
    q,
    (snap) => {
      emittedLive = true;
      const list: TeamNotice[] = snap.docs
        .map((d) => mapTeamNoticeDoc(d.id, d.data() as Record<string, unknown>))
        .filter((n) => n.text.length > 0);
      saveLocalSnapshot('team_notices', list).catch(() => {});
      onData(list);
    },
    (err) => {
      console.warn('Erro ao ler team_notices:', err);
      options?.onError?.(err);
    }
  );
}

export interface CreateTeamNoticeInput {
  category: TeamNoticeCategory;
  text: string;
  authorName: string;
  authorRole: 'admin' | 'funcionario';
  pinned?: boolean;
  targetMode?: 'all' | 'direct';
  targetUids?: string[];
  targetNames?: string[];
}

export async function createTeamNotice(
  input: CreateTeamNoticeInput
): Promise<TeamNotice> {
  const currentUid = auth.currentUser?.uid?.trim();
  if (!currentUid) {
    throw new Error(
      'Entre com sua conta Google/e-mail verificada para enviar recados à equipe.'
    );
  }

  const cleanText = input.text.trim().slice(0, 600);
  if (!cleanText) {
    throw new Error('Digite o texto do recado antes de enviar.');
  }

  const cleanAuthorName = (
    input.authorName ||
    auth.currentUser?.displayName ||
    'Equipe'
  )
    .trim()
    .slice(0, 80) || 'Equipe';

  const id = sanitizeId(
    `notice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  ).slice(0, 64);

  const safeCategory = normalizeTeamNoticeCategory(input.category);
  const safeRole: 'admin' | 'funcionario' =
    input.authorRole === 'admin' ? 'admin' : 'funcionario';
  const safePinned = safeRole === 'admin' && input.pinned === true;
  const dateKey = getTodayDateKey();

  const cleanTargetUids = Array.isArray(input.targetUids)
    ? Array.from(
        new Set(
          input.targetUids
            .map((u) => String(u || '').trim().slice(0, 128))
            .filter((u) => u.length > 0 && u !== currentUid)
        )
      ).slice(0, 20)
    : [];
  const cleanTargetNames = Array.isArray(input.targetNames)
    ? input.targetNames
        .map((n) => String(n || '').trim().slice(0, 80))
        .filter((n) => n.length > 0)
        .slice(0, 20)
    : [];
  const isDirect = input.targetMode === 'direct' && cleanTargetUids.length > 0;

  const payload: Record<string, unknown> = {
    id,
    category: safeCategory,
    text: cleanText,
    authorUid: currentUid,
    authorName: cleanAuthorName,
    authorRole: safeRole,
    pinned: safePinned,
    ackedByUids: [currentUid],
    ackedByNames: [cleanAuthorName],
    targetMode: isDirect ? 'direct' : 'all',
    ...(isDirect
      ? {
          targetUids: cleanTargetUids,
          targetNames:
            cleanTargetNames.length > 0 ? cleanTargetNames : cleanTargetUids,
        }
      : {}),
    dateKey,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'team_notices', id), payload);
    return {
      id,
      category: safeCategory,
      text: cleanText,
      authorUid: currentUid,
      authorName: cleanAuthorName,
      authorRole: safeRole,
      pinned: safePinned,
      ackedByUids: [currentUid],
      ackedByNames: [cleanAuthorName],
      targetMode: isDirect ? 'direct' : 'all',
      ...(isDirect
        ? {
            targetUids: cleanTargetUids,
            targetNames:
              cleanTargetNames.length > 0 ? cleanTargetNames : cleanTargetUids,
          }
        : {}),
      dateKey,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `team_notices/${id}`);
    throw err;
  }
}

export async function toggleAckTeamNotice(
  notice: TeamNotice,
  staffUid: string,
  staffName: string
): Promise<void> {
  const uid = (auth.currentUser?.uid || staffUid || '').trim().slice(0, 128);
  if (!uid) {
    throw new Error('Faça login verificado para marcar como conferido.');
  }
  const cleanName = (staffName || auth.currentUser?.displayName || 'Equipe')
    .trim()
    .slice(0, 80) || 'Equipe';

  const currentUids = Array.isArray(notice.ackedByUids) ? [...notice.ackedByUids] : [];
  const currentNames = Array.isArray(notice.ackedByNames) ? [...notice.ackedByNames] : [];
  const existingIdx = currentUids.indexOf(uid);

  let nextUids: string[];
  let nextNames: string[];
  if (existingIdx >= 0) {
    nextUids = currentUids.filter((_, idx) => idx !== existingIdx);
    nextNames = currentNames.filter((_, idx) => idx !== existingIdx);
  } else {
    nextUids = [...currentUids, uid].slice(0, 40);
    nextNames = [...currentNames, cleanName].slice(0, 40);
  }

  try {
    await updateDoc(doc(db, 'team_notices', sanitizeId(notice.id)), {
      ackedByUids: nextUids,
      ackedByNames: nextNames,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `team_notices/${notice.id}`);
    throw err;
  }
}

export async function togglePinTeamNotice(notice: TeamNotice): Promise<void> {
  try {
    await updateDoc(doc(db, 'team_notices', sanitizeId(notice.id)), {
      pinned: !notice.pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `team_notices/${notice.id}`);
    throw err;
  }
}

export async function deleteTeamNotice(noticeId: string): Promise<void> {
  const id = sanitizeId(noticeId);
  try {
    await deleteDoc(doc(db, 'team_notices', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `team_notices/${id}`);
    throw err;
  }
}







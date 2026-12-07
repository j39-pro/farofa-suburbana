export interface SavedFavoriteAddress {
  id: string;
  label: string;
  zoneId: string;
  locationId: string;
  neighborhood: string;
  street: string;
  number: string;
  complement: string;
  reference: string;
  deliveryNotes: string;
  updatedAt: number;
}

const STORAGE_KEY_FAVORITE_ADDRESSES = 'farofa_suburbana_favorite_addresses_v1';
const MAX_SAVED_ADDRESSES = 4;

function normalizeLabelKey(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function loadSavedAddresses(): SavedFavoriteAddress[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(STORAGE_KEY_FAVORITE_ADDRESSES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedFavoriteAddress =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        typeof item.street === 'string' &&
        item.street.trim().length > 0
    );
  } catch {
    return [];
  }
}

function persistSavedAddresses(list: SavedFavoriteAddress[]): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      STORAGE_KEY_FAVORITE_ADDRESSES,
      JSON.stringify(list)
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function upsertSavedAddress(
  input: Omit<SavedFavoriteAddress, 'id' | 'updatedAt'>
): SavedFavoriteAddress[] {
  const cleanLabel = input.label.trim().slice(0, 18) || 'Casa';
  const cleanStreet = input.street.trim();
  if (!cleanStreet) return loadSavedAddresses();

  const current = loadSavedAddresses();
  const labelKey = normalizeLabelKey(cleanLabel);
  const existing = current.find(
    (entry) => normalizeLabelKey(entry.label) === labelKey
  );

  const nextEntry: SavedFavoriteAddress = {
    id: existing?.id || `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: cleanLabel,
    zoneId: input.zoneId,
    locationId: input.locationId,
    neighborhood: input.neighborhood.trim(),
    street: cleanStreet,
    number: input.number.trim(),
    complement: input.complement.trim(),
    reference: input.reference.trim(),
    deliveryNotes: input.deliveryNotes.trim(),
    updatedAt: Date.now(),
  };

  const filtered = current.filter(
    (entry) => normalizeLabelKey(entry.label) !== labelKey
  );
  const next = [nextEntry, ...filtered].slice(0, MAX_SAVED_ADDRESSES);
  persistSavedAddresses(next);
  return next;
}

export function removeSavedAddressById(id: string): SavedFavoriteAddress[] {
  const next = loadSavedAddresses().filter((entry) => entry.id !== id);
  persistSavedAddresses(next);
  return next;
}

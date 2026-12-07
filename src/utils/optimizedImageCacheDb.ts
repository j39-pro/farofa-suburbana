/**
 * Local IndexedDB Cache Layer for Optimized Images.
 *
 * Uses the SHA-256 hash of the original image bytes (combined with pipeline
 * parameters like width, format, quality, and crop) as the primary lookup key,
 * eliminating redundant Canvas re-encoding as managers navigate across tabs.
 */

const IDB_NAME = 'farofa_optimized_image_cache_v1';
const IDB_VERSION = 1;
const STORE_NAME = 'optimized_images';
const MAX_CACHED_ENTRIES = 80;
const MAX_TOTAL_BYTES = 24 * 1024 * 1024; // 24 MB soft budget

export interface CachedOptimizedImageRecord {
  /** Composite key: `${originalHash}::${variantSignature}` */
  cacheKey: string;
  /** SHA-256 hex digest of the original image content */
  originalHash: string;
  variantSignature: string;
  dataUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  processedBytes: number;
  savingsPercent: number;
  wasResized: boolean;
  mimeType: string;
  cachedAtMs: number;
  lastAccessedAtMs: number;
}

export interface OptimizedImageCacheStats {
  count: number;
  totalKb: number;
  supported: boolean;
}

let dbOpenPromise: Promise<IDBDatabase | null> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbOpenPromise) return dbOpenPromise;

  dbOpenPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'cacheKey' });
          store.createIndex('by_lastAccessedAtMs', 'lastAccessedAtMs', { unique: false });
          store.createIndex('by_originalHash', 'originalHash', { unique: false });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbOpenPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbOpenPromise = null;
        resolve(null);
      };
      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbOpenPromise = null;
      resolve(null);
    }
  });

  return dbOpenPromise;
}

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function fnv1aFallbackHash(bytes: Uint8Array): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i += 1) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= bytes[i];
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `fnv-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}-${bytes.length}`;
}

export async function computeBytesHash(buffer: ArrayBuffer): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      return bufferToHex(digest);
    }
  } catch {
    // Fallback below
  }
  return fnv1aFallbackHash(new Uint8Array(buffer));
}

export async function computeBlobHash(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  return computeBytesHash(buffer);
}

/**
 * Computes a stable content hash for either a data URL, object URL, or asset URL.
 * Falls back to hashing the string itself if network fetch is unavailable.
 */
export async function computeImageSourceHash(src: string): Promise<string> {
  if (!src) return 'empty';
  try {
    if (src.startsWith('blob:') || src.startsWith('data:image/')) {
      const resp = await fetch(src);
      const buffer = await resp.arrayBuffer();
      return computeBytesHash(buffer);
    }
    const resp = await fetch(src, { cache: 'force-cache' });
    if (resp.ok) {
      const buffer = await resp.arrayBuffer();
      return computeBytesHash(buffer);
    }
  } catch {
    // Fall back to deterministic URL hash below
  }
  const encoded = new TextEncoder().encode(src);
  return computeBytesHash(encoded.buffer);
}

export function buildOptimizedImageCacheKey(
  originalHash: string,
  variantSignature: string
): string {
  return `${originalHash}::${variantSignature}`;
}

export async function getCachedOptimizedImage(
  cacheKey: string
): Promise<CachedOptimizedImageRecord | null> {
  const db = await openCacheDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(cacheKey);
      getReq.onsuccess = () => {
        const record = getReq.result as CachedOptimizedImageRecord | undefined;
        if (!record || !record.dataUrl) {
          resolve(null);
          return;
        }
        // Refresh LRU timestamp silently
        try {
          store.put({
            ...record,
            lastAccessedAtMs: Date.now(),
          });
        } catch {
          // ignore LRU touch failure
        }
        resolve(record);
      };
      getReq.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function pruneCacheIfNeeded(db: IDBDatabase): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const all = (getAllReq.result as CachedOptimizedImageRecord[]) || [];
        let totalBytes = all.reduce((acc, rec) => acc + (rec.dataUrl?.length || 0), 0);
        if (all.length <= MAX_CACHED_ENTRIES && totalBytes <= MAX_TOTAL_BYTES) {
          resolve();
          return;
        }
        const sortedOldest = [...all].sort(
          (a, b) => (a.lastAccessedAtMs || a.cachedAtMs) - (b.lastAccessedAtMs || b.cachedAtMs)
        );
        let remainingCount = sortedOldest.length;
        for (const entry of sortedOldest) {
          if (remainingCount <= MAX_CACHED_ENTRIES && totalBytes <= MAX_TOTAL_BYTES) {
            break;
          }
          store.delete(entry.cacheKey);
          totalBytes -= entry.dataUrl?.length || 0;
          remainingCount -= 1;
        }
        resolve();
      };
      getAllReq.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function putCachedOptimizedImage(
  record: Omit<CachedOptimizedImageRecord, 'cachedAtMs' | 'lastAccessedAtMs'>
): Promise<boolean> {
  const db = await openCacheDb();
  if (!db) return false;

  const now = Date.now();
  const fullRecord: CachedOptimizedImageRecord = {
    ...record,
    cachedAtMs: now,
    lastAccessedAtMs: now,
  };

  const saved = await new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(fullRecord);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });

  if (saved) {
    void pruneCacheIfNeeded(db);
  }
  return saved;
}

export async function getOptimizedImageCacheStats(): Promise<OptimizedImageCacheStats> {
  if (!isIndexedDbAvailable()) {
    return { count: 0, totalKb: 0, supported: false };
  }
  const db = await openCacheDb();
  if (!db) {
    return { count: 0, totalKb: 0, supported: false };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result as CachedOptimizedImageRecord[]) || [];
        const totalBytes = all.reduce(
          (acc, rec) => acc + (rec.processedBytes || Math.round((rec.dataUrl?.length || 0) * 0.75)),
          0
        );
        resolve({
          count: all.length,
          totalKb: Math.round(totalBytes / 1024),
          supported: true,
        });
      };
      req.onerror = () => resolve({ count: 0, totalKb: 0, supported: true });
    } catch {
      resolve({ count: 0, totalKb: 0, supported: true });
    }
  });
}

export async function clearOptimizedImageCache(): Promise<boolean> {
  const db = await openCacheDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

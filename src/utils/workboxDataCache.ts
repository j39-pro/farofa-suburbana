import { CompletedOrder, MenuItemRecord, SupplyItem } from '../types/order';
import { loadLocalSnapshot, saveLocalSnapshot } from '../services/offlineDb';

/**
 * Shared Workbox Cache Storage bucket aligned with the StaleWhileRevalidate
 * runtimeCaching rule in vite.config.ts (`farofa-items-orders-swr-v1`).
 *
 * Ensures the main product catalog, latest orders list, and supplies list
 * hydrate instantaneously even when offline — backed by both Cache API
 * (Workbox SWR cache) and IndexedDB snapshots.
 */
export const WORKBOX_SWR_DATA_CACHE = 'farofa-items-orders-swr-v1';

const CATALOG_CACHE_PATH = '/api/offline-swr/catalog';
const ORDERS_CACHE_PATH = '/api/offline-swr/orders';
const SUPPLIES_CACHE_PATH = '/api/offline-swr/supplies';

interface CachedEnvelope<T> {
  updatedAt: number;
  data: T;
}

function canUseCacheStorage(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

async function writeSwrJsonCache<T>(path: string, data: T): Promise<void> {
  if (!canUseCacheStorage()) return;
  try {
    const cache = await window.caches.open(WORKBOX_SWR_DATA_CACHE);
    const envelope: CachedEnvelope<T> = {
      updatedAt: Date.now(),
      data,
    };
    const response = new Response(JSON.stringify(envelope), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=604800',
        'X-Farofa-Swr-Cached-At': String(envelope.updatedAt),
      },
    });
    await cache.put(new Request(path, { method: 'GET' }), response);
  } catch {
    // Cache API may be unavailable in restricted contexts; IndexedDB remains active.
  }
}

async function readSwrJsonCache<T>(path: string): Promise<T | null> {
  if (!canUseCacheStorage()) return null;
  try {
    const cache = await window.caches.open(WORKBOX_SWR_DATA_CACHE);
    const match = await cache.match(path);
    if (!match) return null;
    const envelope = (await match.json()) as CachedEnvelope<T> | T;
    if (
      envelope &&
      typeof envelope === 'object' &&
      'data' in envelope &&
      'updatedAt' in envelope
    ) {
      return (envelope as CachedEnvelope<T>).data;
    }
    return envelope as T;
  } catch {
    return null;
  }
}

/**
 * Pre-warms static product catalog images into Workbox's CacheFirst image cache
 * so menu thumbnails appear instantaneously even with zero network connection.
 */
export async function prewarmCatalogStaticImages(
  items: MenuItemRecord[]
): Promise<void> {
  if (!canUseCacheStorage() || typeof navigator === 'undefined' || !navigator.onLine) {
    return;
  }
  try {
    const imageUrls = Array.from(
      new Set(
        items
          .map((item) => item.image)
          .filter(
            (src): src is string =>
              typeof src === 'string' &&
              src.startsWith('/') &&
              /\.(webp|png|jpg|jpeg|svg|avif)(\?[^#]*)?$/i.test(src)
          )
      )
    ).slice(0, 48);

    if (imageUrls.length === 0) return;

    const imageCache = await window.caches.open('farofa-static-images-v6');
    await Promise.allSettled(
      imageUrls.map(async (url) => {
        const existing = await imageCache.match(url);
        if (!existing) {
          await imageCache.add(url);
        }
      })
    );
  } catch {
    // Non-blocking background prewarm
  }
}

export async function writeWorkboxCatalogCache(
  items: MenuItemRecord[]
): Promise<void> {
  if (!items || items.length === 0) return;
  await Promise.allSettled([
    writeSwrJsonCache(CATALOG_CACHE_PATH, items),
    saveLocalSnapshot('menu_items', items),
  ]);
}

export async function readWorkboxCatalogCache(): Promise<MenuItemRecord[] | null> {
  const fromSwr = await readSwrJsonCache<MenuItemRecord[]>(CATALOG_CACHE_PATH);
  if (fromSwr && fromSwr.length > 0) return fromSwr;
  const fromIdb = await loadLocalSnapshot<MenuItemRecord[]>('menu_items');
  if (fromIdb && fromIdb.length > 0) {
    void writeSwrJsonCache(CATALOG_CACHE_PATH, fromIdb);
    return fromIdb;
  }
  return null;
}

export async function writeWorkboxOrdersCache(
  orders: CompletedOrder[]
): Promise<void> {
  if (!orders) return;
  await Promise.allSettled([
    writeSwrJsonCache(ORDERS_CACHE_PATH, orders),
    saveLocalSnapshot('staff_orders', orders),
  ]);
}

export async function readWorkboxOrdersCache(): Promise<CompletedOrder[] | null> {
  const fromSwr = await readSwrJsonCache<CompletedOrder[]>(ORDERS_CACHE_PATH);
  if (Array.isArray(fromSwr)) return fromSwr;
  const fromIdb = await loadLocalSnapshot<CompletedOrder[]>('staff_orders');
  if (Array.isArray(fromIdb)) {
    void writeSwrJsonCache(ORDERS_CACHE_PATH, fromIdb);
    return fromIdb;
  }
  return null;
}

export async function clearWorkboxOrdersCache(): Promise<void> {
  const tasks: Promise<unknown>[] = [saveLocalSnapshot('staff_orders', [])];
  if (canUseCacheStorage()) {
    tasks.push(
      window.caches
        .open(WORKBOX_SWR_DATA_CACHE)
        .then((cache) => cache.delete(new Request(ORDERS_CACHE_PATH, { method: 'GET' })))
        .catch(() => {})
    );
  }
  await Promise.allSettled(tasks);
}

export async function writeWorkboxSuppliesCache(
  supplies: SupplyItem[]
): Promise<void> {
  if (!supplies) return;
  await Promise.allSettled([
    writeSwrJsonCache(SUPPLIES_CACHE_PATH, supplies),
    saveLocalSnapshot('supply_items', supplies),
  ]);
}

export async function readWorkboxSuppliesCache(): Promise<SupplyItem[] | null> {
  const fromSwr = await readSwrJsonCache<SupplyItem[]>(SUPPLIES_CACHE_PATH);
  if (fromSwr && fromSwr.length > 0) return fromSwr;
  const fromIdb = await loadLocalSnapshot<SupplyItem[]>('supply_items');
  if (fromIdb && fromIdb.length > 0) {
    void writeSwrJsonCache(SUPPLIES_CACHE_PATH, fromIdb);
    return fromIdb;
  }
  return null;
}

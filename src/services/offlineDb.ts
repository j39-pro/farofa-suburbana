export type PendingOpAction =
  | 'CREATE_ORDER'
  | 'UPDATE_ORDER_WORKFLOW'
  | 'SAVE_FINANCE_ENTRY'
  | 'UPDATE_COURIER_STATUS';

export interface PendingOperation {
  id: string;
  action: PendingOpAction;
  collection: string;
  docId: string;
  payload: Record<string, unknown>;
  createdAtMs: number;
  attempts?: number;
  lastError?: string;
  quarantined?: boolean;
}

export interface OfflineQueueSummary {
  total: number;
  active: number;
  quarantined: number;
  items: PendingOperation[];
}

const DB_NAME = 'farofa_suburbana_offline_db';
const DB_VERSION = 1;
const STORE_PENDING = 'pending_operations';
const STORE_SNAPSHOTS = 'cached_snapshots';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        db.createObjectStore(STORE_PENDING, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueuePendingOp(op: PendingOperation): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, 'readwrite');
      tx.objectStore(STORE_PENDING).put({
        attempts: 0,
        quarantined: false,
        ...op,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) {
    console.warn('Falha ao gravar operação no IndexedDB:', e);
  }
}

export async function updatePendingOp(op: PendingOperation): Promise<void> {
  return enqueuePendingOp(op);
}

export async function getPendingOps(): Promise<PendingOperation[]> {
  try {
    const db = await openDb();
    const list = await new Promise<PendingOperation[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, 'readonly');
      const req = tx.objectStore(STORE_PENDING).getAll();
      req.onsuccess = () => resolve((req.result as PendingOperation[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch {
    return [];
  }
}

export async function getOfflineQueueSummary(): Promise<OfflineQueueSummary> {
  const items = await getPendingOps();
  const quarantined = items.filter((op) => op.quarantined === true).length;
  return {
    total: items.length,
    active: items.length - quarantined,
    quarantined,
    items,
  };
}

export async function removePendingOp(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, 'readwrite');
      tx.objectStore(STORE_PENDING).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearQuarantinedPendingOps(): Promise<number> {
  const ops = await getPendingOps();
  let removed = 0;
  for (const op of ops) {
    if (op.quarantined) {
      await removePendingOp(op.id);
      removed += 1;
    }
  }
  return removed;
}

export async function clearAllPendingOps(): Promise<number> {
  const ops = await getPendingOps();
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING, 'readwrite');
      tx.objectStore(STORE_PENDING).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return ops.length;
  } catch {
    return 0;
  }
}

export async function clearLocalSnapshots(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function saveLocalSnapshot<T>(key: string, data: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).put({ key, data, updatedAtMs: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function loadLocalSnapshot<T>(key: string): Promise<T | null> {
  const result = await loadLocalSnapshotWithMeta<T>(key);
  return result ? result.data : null;
}

export async function loadLocalSnapshotWithMeta<T>(
  key: string
): Promise<{ data: T; updatedAtMs: number } | null> {
  try {
    const db = await openDb();
    const record = await new Promise<
      { data: T; updatedAtMs?: number } | undefined
    >((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const req = tx.objectStore(STORE_SNAPSHOTS).get(key);
      req.onsuccess = () =>
        resolve(req.result as { data: T; updatedAtMs?: number } | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!record) return null;
    return {
      data: record.data,
      updatedAtMs: typeof record.updatedAtMs === 'number' ? record.updatedAtMs : 0,
    };
  } catch {
    return null;
  }
}

/**
 * Resizes and compresses an uploaded/captured photo file using `browser-image-compression`
 * so it loads fast on limited mobile connections and fits safely inside Firestore.
 */
export { compressImageFile } from './imageCompressionService';

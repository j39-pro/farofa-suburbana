import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  setLogLevel,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

const isBrowser = typeof window !== 'undefined';

// Suppress internal SDK transient offline noise ("Connection failed 1 times") in this
// offline-first PWA; real permission/config failures still surface via handleFirestoreError
// and the startup testConnection() check below.
setLogLevel('silent');

let firestoreInstance: Firestore;
try {
  // Use memoryLocalCache (app already persists offline snapshots/queue in offlineDb.ts)
  // and experimentalForceLongPolling with a 15s timeout so iframe previews, mobile NATs,
  // and buffering proxies never fail the initial WebChannel streaming handshake.
  firestoreInstance = initializeFirestore(
    app,
    {
      ...(isBrowser
        ? {
            experimentalForceLongPolling: true,
            experimentalLongPollingOptions: { timeoutSeconds: 15 },
          }
        : {}),
      ignoreUndefinedProperties: true,
      localCache: memoryLocalCache(),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreInstance;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

if (isBrowser) {
  void setPersistence(auth, browserLocalPersistence).catch(() => {
    // Fallback to default Firebase persistence if storage is restricted
  });
}

let networkWasOffline =
  typeof navigator !== 'undefined' && navigator.onLine === false;
let inFlightReconnect: Promise<void> | null = null;

if (isBrowser && networkWasOffline) {
  void disableNetwork(db).catch(() => {
    // Ignore transient disable errors during offline startup
  });
}

/**
 * Safely re-enables Firestore network ONLY when the client actually dropped offline.
 * Avoids redundant enableNetwork() calls on an already-connected channel, which can
 * trigger duplicate watch targets ("Target ID already exists") in Firestore Web SDK.
 */
export async function reconnectFirestoreNetwork(force = false): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    networkWasOffline = true;
    return;
  }
  if (!force && !networkWasOffline) return;
  if (inFlightReconnect) return inFlightReconnect;

  inFlightReconnect = (async () => {
    try {
      await enableNetwork(db);
      networkWasOffline = false;
    } catch {
      // Ignore transient network re-enable errors
    } finally {
      inFlightReconnect = null;
    }
  })();

  return inFlightReconnect;
}

if (isBrowser) {
  window.addEventListener('offline', () => {
    networkWasOffline = true;
    void disableNetwork(db).catch(() => {
      // Ignore transient disable errors
    });
  });
  window.addEventListener('online', () => {
    if (networkWasOffline) {
      void reconnectFirestoreNetwork(false);
    }
  });
}

export const BOOTSTRAP_ADMIN_EMAIL = 'j39.pro@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let inFlightConnectionTest: Promise<boolean> | null = null;

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    networkWasOffline = true;
    return false;
  }
  // Avoid redundant server reads on routine tab focus when already connected
  if (!networkWasOffline) {
    return true;
  }
  if (inFlightConnectionTest) {
    return inFlightConnectionTest;
  }
  inFlightConnectionTest = (async () => {
    try {
      await reconnectFirestoreNetwork(false);
      await getDocFromServer(doc(db, 'store_settings', 'main'));
      networkWasOffline = false;
      return true;
    } catch (error) {
      if (isOfflineOrUnavailableError(error)) {
        networkWasOffline = true;
        console.warn('Firestore offline: operando com cache local e fila IndexedDB.');
        return false;
      }
      // Server responded (e.g. permission-denied), proving connectivity is restored
      networkWasOffline = false;
      return true;
    } finally {
      inFlightConnectionTest = null;
    }
  })();
  return inFlightConnectionTest;
}

function isOfflineOrUnavailableError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  const code = (error as { code?: string }).code?.toLowerCase() || '';
  return (
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('unavailable') ||
    code === 'unavailable'
  );
}

async function verifyFirestoreConfigIsInvalid(): Promise<boolean> {
  if (typeof fetch === 'undefined') return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/test/connection`;
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);

    // 200 or 403 (PERMISSION_DENIED) proves projectId & databaseId exist and are reachable
    if (response.status === 200 || response.status === 403) {
      return false;
    }
    if (response.status === 400 || response.status === 404) {
      const bodyText = (await response.text().catch(() => '')).toLowerCase();
      if (
        bodyText.includes('database') &&
        (bodyText.includes('does not exist') || bodyText.includes('not found'))
      ) {
        return true;
      }
      if (bodyText.includes('project') && bodyText.includes('not found')) {
        return true;
      }
      // Standard 404 for missing document /test/connection still proves DB exists
      return false;
    }
    return false;
  } catch {
    // Network/abort failure means device connectivity is unavailable, not invalid Firebase config
    return false;
  }
}

if (isBrowser) {
  void (async function testConnection() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      networkWasOffline = true;
      return;
    }
    const probe = async () => {
      await getDocFromServer(doc(db, 'test', 'connection'));
    };

    const retryDelaysMs = [2500, 5000];
    for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
      try {
        await probe();
        networkWasOffline = false;
        return;
      } catch (error) {
        // Any server-side response (e.g. permission-denied) proves Cloud Firestore was reached
        if (!isOfflineOrUnavailableError(error)) {
          networkWasOffline = false;
          return;
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          networkWasOffline = true;
          return;
        }
        if (attempt < retryDelaysMs.length) {
          await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
          continue;
        }
        networkWasOffline = true;
        // Distinguish real Firebase misconfiguration from transient client/proxy offline states
        if (
          error instanceof Error &&
          error.message.includes('the client is offline') &&
          (typeof navigator === 'undefined' || navigator.onLine !== false)
        ) {
          const isConfigInvalid = await verifyFirestoreConfigIsInvalid();
          if (isConfigInvalid) {
            console.error('Please check your Firebase configuration.');
          }
        }
      }
    }
  })();
}

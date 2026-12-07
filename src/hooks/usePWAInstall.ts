import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isAppleTouch =
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes('macintosh') && 'ontouchend' in document);
  return isAppleTouch;
}

function detectInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

// Module-level singleton store so `beforeinstallprompt` is captured on initial boot
// and never lost when navigating between screens or mounting buttons later.
let currentSnapshot: PWAInstallSnapshot = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: detectIOS(),
  isInIframe: detectInIframe(),
};

const listeners = new Set<() => void>();
let globalListenersAttached = false;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function ensureGlobalPwaListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: e as BeforeInstallPromptEvent,
    };
    emitChange();
  };

  const handleAppInstalled = () => {
    currentSnapshot = {
      ...currentSnapshot,
      isInstalled: true,
      deferredPrompt: null,
    };
    emitChange();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  const mq = window.matchMedia?.('(display-mode: standalone)');
  if (mq && typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', (ev) => {
      if (ev.matches) {
        currentSnapshot = {
          ...currentSnapshot,
          isInstalled: true,
          deferredPrompt: null,
        };
        emitChange();
      }
    });
  }
}

// Attach immediately at module import time
ensureGlobalPwaListeners();

export async function triggerSharedPwaInstall(): Promise<
  'installed' | 'dismissed' | 'manual'
> {
  const promptEvent = currentSnapshot.deferredPrompt;
  if (!promptEvent) return 'manual';
  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: null,
      isInstalled: outcome === 'accepted' ? true : currentSnapshot.isInstalled,
    };
    emitChange();
    return outcome === 'accepted' ? 'installed' : 'dismissed';
  } catch {
    currentSnapshot = { ...currentSnapshot, deferredPrompt: null };
    emitChange();
    return 'manual';
  }
}

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState<PWAInstallSnapshot>(currentSnapshot);

  useEffect(() => {
    ensureGlobalPwaListeners();
    const update = () => setSnapshot({ ...currentSnapshot });
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    const result = await triggerSharedPwaInstall();
    return result === 'installed';
  };

  return {
    isInstallable: Boolean(snapshot.deferredPrompt),
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    isInIframe: snapshot.isInIframe,
    install,
  };
}

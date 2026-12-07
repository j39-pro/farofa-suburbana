import { useCallback, useEffect, useState } from 'react';
import { triggerSharedPwaInstall, usePWAInstall } from './usePWAInstall';

export type EconomyMode = 'standard' | 'eco' | 'ultra';

const STORAGE_KEY = 'farofa_economy_mode_v1';

function readInitialMode(): EconomyMode {
  if (typeof window === 'undefined') return 'standard';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'standard' || saved === 'eco' || saved === 'ultra') {
      return saved;
    }
  } catch {
    // Ignora falhas de acesso ao storage em navegação restrita
  }
  return 'standard';
}

export function useEconomyMode() {
  const [mode, setModeState] = useState<EconomyMode>(readInitialMode);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const { isInstallable: canPromptInstall, isInstalled: isStandalone } = usePWAInstall();

  // Aplica atributo global no <html> para estilização CSS e bloqueio seletivo de imagens
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-economy', mode);
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignora erro de quota
    }
  }, [mode]);

  // Monitora status online/offline
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const setMode = useCallback((nextMode: EconomyMode) => {
    setModeState(nextMode);
  }, []);

  const promptInstallPwa = useCallback(async (): Promise<'installed' | 'dismissed' | 'ios-guide'> => {
    const result = await triggerSharedPwaInstall();
    if (result === 'installed') return 'installed';
    if (result === 'dismissed') return 'dismissed';
    return 'ios-guide';
  }, []);

  const clearServiceWorkerCache = useCallback(async () => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_FAROFA_SW_CACHE' });
    }
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  }, []);

  return {
    mode,
    setMode,
    isOnline,
    isStandalone,
    canPromptInstall,
    promptInstallPwa,
    clearServiceWorkerCache,
    shouldPrewarmAudio: mode === 'standard' && isOnline,
    shouldHideFoodPhotos: mode === 'ultra',
    shouldReduceMotionEffects: mode !== 'standard',
  };
}

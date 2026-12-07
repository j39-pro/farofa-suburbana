import { useCallback, useEffect, useState } from 'react';

export type AppThemePreference = 'light' | 'dark' | 'auto';
export type AppThemeMode = AppThemePreference;
export type ResolvedAppTheme = 'light' | 'dark';

const APP_THEME_STORAGE_KEY = 'farofa_app_theme_v1';
const LEGACY_PORTAL_THEME_KEY = 'farofa_portal_theme_mode';
const APP_THEME_EVENT = 'farofa:app-theme-change';

export function resolveEffectiveAppTheme(
  preference: AppThemePreference,
  now: Date = new Date()
): ResolvedAppTheme {
  if (preference === 'dark' || preference === 'light') {
    return preference;
  }
  const hour = now.getHours();
  return hour >= 18 || hour < 6 ? 'dark' : 'light';
}

export function readStoredAppTheme(): AppThemePreference {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored =
      window.localStorage.getItem(APP_THEME_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_PORTAL_THEME_KEY);
    if (stored === 'dark' || stored === 'light' || stored === 'auto') {
      return stored;
    }
  } catch {
    // Ignore restricted storage environments
  }
  return 'light';
}

export function applyAppTheme(preference: AppThemePreference): ResolvedAppTheme {
  const resolved = resolveEffectiveAppTheme(preference);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-app-theme', resolved);
    document.documentElement.setAttribute('data-app-theme-pref', preference);
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(APP_THEME_STORAGE_KEY, preference);
      window.localStorage.setItem(LEGACY_PORTAL_THEME_KEY, preference);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(
      new CustomEvent<AppThemePreference>(APP_THEME_EVENT, { detail: preference })
    );
  }
  return resolved;
}

export function useAppTheme(): [
  AppThemePreference,
  (next: AppThemePreference) => void,
  () => void,
  ResolvedAppTheme,
] {
  const [preference, setPreferenceState] = useState<AppThemePreference>(() =>
    readStoredAppTheme()
  );
  const [resolved, setResolved] = useState<ResolvedAppTheme>(() =>
    resolveEffectiveAppTheme(readStoredAppTheme())
  );

  useEffect(() => {
    const syncEffective = () => {
      const nextResolved = resolveEffectiveAppTheme(preference);
      setResolved(nextResolved);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-app-theme', nextResolved);
        document.documentElement.setAttribute('data-app-theme-pref', preference);
      }
    };

    syncEffective();
    if (preference !== 'auto' || typeof window === 'undefined') return;

    const timer = window.setInterval(syncEffective, 60_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncEffective();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [preference]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleEvent = (event: Event) => {
      const custom = event as CustomEvent<AppThemePreference>;
      if (
        custom.detail === 'dark' ||
        custom.detail === 'light' ||
        custom.detail === 'auto'
      ) {
        setPreferenceState(custom.detail);
        setResolved(resolveEffectiveAppTheme(custom.detail));
      }
    };
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === APP_THEME_STORAGE_KEY ||
        event.key === LEGACY_PORTAL_THEME_KEY
      ) {
        const stored = readStoredAppTheme();
        setPreferenceState(stored);
        setResolved(resolveEffectiveAppTheme(stored));
      }
    };
    window.addEventListener(APP_THEME_EVENT, handleEvent);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(APP_THEME_EVENT, handleEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setTheme = useCallback((next: AppThemePreference) => {
    setPreferenceState(next);
    const nextResolved = applyAppTheme(next);
    setResolved(nextResolved);
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferenceState((prev) => {
      const currentResolved = resolveEffectiveAppTheme(prev);
      const next: AppThemePreference = currentResolved === 'dark' ? 'light' : 'dark';
      const nextResolved = applyAppTheme(next);
      setResolved(nextResolved);
      return next;
    });
  }, []);

  return [preference, setTheme, toggleTheme, resolved];
}

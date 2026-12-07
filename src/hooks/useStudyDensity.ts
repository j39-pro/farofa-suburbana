import { useCallback, useState } from 'react';

export type StudyDensityMode = 'conforto' | 'compacto';

const STUDY_DENSITY_STORAGE_KEY = 'farofa_study_density_v1';

function loadStudyDensity(): StudyDensityMode {
  try {
    const raw = window.localStorage.getItem(STUDY_DENSITY_STORAGE_KEY);
    return raw === 'compacto' ? 'compacto' : 'conforto';
  } catch {
    return 'conforto';
  }
}

export function useStudyDensity(): {
  density: StudyDensityMode;
  isCompact: boolean;
  toggleDensity: () => void;
} {
  const [density, setDensity] = useState<StudyDensityMode>(() =>
    typeof window !== 'undefined' ? loadStudyDensity() : 'conforto'
  );

  const toggleDensity = useCallback(() => {
    setDensity((prev) => {
      const next: StudyDensityMode = prev === 'compacto' ? 'conforto' : 'compacto';
      try {
        window.localStorage.setItem(STUDY_DENSITY_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors in private browsing
      }
      return next;
    });
  }, []);

  return {
    density,
    isCompact: density === 'compacto',
    toggleDensity,
  };
}

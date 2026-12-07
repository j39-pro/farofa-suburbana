// Zero-cost native browser Performance Guardian metrics (rolling session average, no polling, R$ 0)

const STOREFRONT_RENDER_SAMPLES_KEY = 'fs_storefront_render_samples_v1';
const MAX_STORED_SAMPLES = 8;
const appBootstrapStartMs =
  typeof performance !== 'undefined' ? performance.now() : 0;

export interface StorefrontPerformanceSnapshot {
  renderMs: number;
  avgRenderMs: number;
  samplesCount: number;
  source: 'navigation' | 'session' | 'runtime';
  exceedsThreshold: boolean;
  thresholdMs: number;
}

export const STOREFRONT_RENDER_THRESHOLD_MS = 1500;

function readStoredSamples(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STOREFRONT_RENDER_SAMPLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n > 0 && n < 60_000);
  } catch {
    return [];
  }
}

export function markStorefrontRendered(): void {
  if (typeof window === 'undefined' || typeof performance === 'undefined') return;
  try {
    const navEntries = performance.getEntriesByType(
      'navigation'
    ) as PerformanceNavigationTiming[];
    const nav = navEntries[0];
    let measuredMs = 0;

    if (nav && nav.domInteractive > 0) {
      measuredMs = Math.round(nav.domInteractive);
    } else {
      measuredMs = Math.round(Math.max(120, performance.now() - appBootstrapStartMs));
    }

    if (measuredMs > 0 && measuredMs < 60_000) {
      const next = [...readStoredSamples(), measuredMs].slice(-MAX_STORED_SAMPLES);
      window.sessionStorage.setItem(
        STOREFRONT_RENDER_SAMPLES_KEY,
        JSON.stringify(next)
      );
    }
  } catch {
    // Ignore storage/performance API restrictions
  }
}

export function readStorefrontPerformanceSnapshot(): StorefrontPerformanceSnapshot {
  if (typeof window === 'undefined' || typeof performance === 'undefined') {
    return {
      renderMs: 0,
      avgRenderMs: 0,
      samplesCount: 0,
      source: 'runtime',
      exceedsThreshold: false,
      thresholdMs: STOREFRONT_RENDER_THRESHOLD_MS,
    };
  }

  try {
    const samples = readStoredSamples();
    if (samples.length > 0) {
      const latest = Math.round(samples[samples.length - 1]);
      const avg = Math.round(
        samples.reduce((sum, v) => sum + v, 0) / samples.length
      );
      return {
        renderMs: latest,
        avgRenderMs: avg,
        samplesCount: samples.length,
        source: 'session',
        exceedsThreshold:
          avg > STOREFRONT_RENDER_THRESHOLD_MS ||
          latest > STOREFRONT_RENDER_THRESHOLD_MS,
        thresholdMs: STOREFRONT_RENDER_THRESHOLD_MS,
      };
    }

    const navEntries = performance.getEntriesByType(
      'navigation'
    ) as PerformanceNavigationTiming[];
    const nav = navEntries[0];
    if (nav && nav.domInteractive > 0) {
      const renderMs = Math.round(nav.domInteractive);
      return {
        renderMs,
        avgRenderMs: renderMs,
        samplesCount: 1,
        source: 'navigation',
        exceedsThreshold: renderMs > STOREFRONT_RENDER_THRESHOLD_MS,
        thresholdMs: STOREFRONT_RENDER_THRESHOLD_MS,
      };
    }
  } catch {
    // Ignore restricted environments
  }

  const fallbackMs = Math.round(Math.max(150, performance.now() - appBootstrapStartMs));
  return {
    renderMs: fallbackMs,
    avgRenderMs: fallbackMs,
    samplesCount: 1,
    source: 'runtime',
    exceedsThreshold: fallbackMs > STOREFRONT_RENDER_THRESHOLD_MS,
    thresholdMs: STOREFRONT_RENDER_THRESHOLD_MS,
  };
}

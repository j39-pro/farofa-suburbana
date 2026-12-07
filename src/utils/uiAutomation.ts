import { useCallback, useEffect, useState } from 'react';

/**
 * Measures all visible fixed/sticky top bars (header, portal top bar, portal search bar)
 * so initial framing and section jumps land cleanly right below them with comfortable margin.
 */
export function getStickyHeaderOffset(): number {
  if (typeof document === 'undefined' || typeof window === 'undefined') return 0;

  let maxBottom = 0;
  const candidates = document.querySelectorAll<HTMLElement>(
    'header, [data-portal-sticky-top="true"], [data-portal-search-bar="true"]'
  );

  candidates.forEach((node) => {
    if (!node.isConnected) return;
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    if (style.position !== 'sticky' && style.position !== 'fixed') return;

    const rect = node.getBoundingClientRect();
    if (rect.height <= 0 || rect.bottom <= 0) return;
    if (rect.top <= 160 && rect.bottom > maxBottom) {
      maxBottom = rect.bottom;
    }
  });

  // Never exceed 32% of viewport height on compact screens
  const capped = Math.min(maxBottom, window.innerHeight * 0.32);
  return capped > 0 ? Math.round(capped + 12) : 0;
}

/**
 * Measures any visible sticky/fixed bottom bar (mobile bottom nav, sticky checkout footer)
 * so framed elements are never hidden underneath bottom controls.
 */
export function getStickyBottomOffset(): number {
  if (typeof document === 'undefined' || typeof window === 'undefined') return 16;

  let maxReserve = 16;
  const candidates = document.querySelectorAll<HTMLElement>(
    '[data-sticky-bottom-bar="true"], nav[data-mobile-bottom-nav="true"]'
  );

  candidates.forEach((node) => {
    if (!node.isConnected) return;
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const rect = node.getBoundingClientRect();
    if (rect.height <= 0) return;
    if (rect.bottom >= window.innerHeight - 12 && rect.top >= window.innerHeight * 0.55) {
      const reserve = window.innerHeight - rect.top + 14;
      if (reserve > maxReserve) maxReserve = reserve;
    }
  });

  return Math.min(Math.round(maxReserve), Math.round(window.innerHeight * 0.28));
}

/**
 * Universal screen entry framing: guarantees the viewport begins cleanly at the top
 * after React commits the newly mounted screen or step, preventing mid-scroll landings.
 */
export function frameScreenTop(behavior: ScrollBehavior = 'auto'): void {
  if (typeof window === 'undefined') return;
  const run = () => {
    window.scrollTo({ top: 0, left: 0, behavior });
    document.querySelectorAll<HTMLElement>('[data-screen-scroll-root="true"]').forEach((el) => {
      if (el.scrollTop > 0) {
        el.scrollTo({ top: 0, behavior });
      }
    });
  };
  run();
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(run);
  });
}

/**
 * Aligns an opened section, accordion, or heading cleanly right below the active
 * sticky header/search bar stack with breathing room (never clipped under sticky bars).
 */
export function frameElementAtTop(
  el: HTMLElement | null,
  options?: { extraMargin?: number; behavior?: ScrollBehavior }
): void {
  if (typeof window === 'undefined' || !el || !el.isConnected) return;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const headerOffset = getStickyHeaderOffset();
  const extraMargin = options?.extraMargin ?? 6;
  const targetScrollY = Math.max(0, window.scrollY + rect.top - headerOffset - extraMargin);

  window.scrollTo({
    top: targetScrollY,
    behavior: options?.behavior ?? 'smooth',
  });
}

/**
 * Automatically frames an element inside the visible viewport (accounting for
 * both sticky top bars and sticky bottom controls) when clicking reveals or
 * activates content outside comfortable eye-level bounds.
 */
export function ensureElementFramed(
  el: HTMLElement | null,
  options?: { preferCenter?: boolean; onlyIfOutOfView?: boolean; behavior?: ScrollBehavior }
): void {
  if (typeof window === 'undefined' || !el || !el.isConnected) return;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const safeTop = getStickyHeaderOffset() + 8;
  const safeBottom = window.innerHeight - getStickyBottomOffset();

  const isFullyVisible = rect.top >= safeTop && rect.bottom <= safeBottom;
  if (options?.onlyIfOutOfView !== false && isFullyVisible) {
    return;
  }

  let targetScrollY: number;
  if (options?.preferCenter) {
    targetScrollY =
      window.scrollY +
      rect.top -
      safeTop -
      Math.max(0, (safeBottom - safeTop - rect.height) / 2);
  } else if (rect.top < safeTop || rect.height > safeBottom - safeTop) {
    // Tall elements align cleanly at the top of the comfort zone instead of jumping to their bottom
    targetScrollY = window.scrollY + rect.top - safeTop - 4;
  } else {
    targetScrollY = window.scrollY + (rect.bottom - safeBottom) + 14;
  }

  window.scrollTo({
    top: Math.max(0, targetScrollY),
    behavior: options?.behavior ?? 'smooth',
  });
}

/**
 * Smoothly frames an element into comfortable view, focuses it when interactive,
 * and triggers a calm 1-shot gold highlight halo so the user immediately sees
 * which field or button needs attention.
 */
export function frameAndHighlightElement(
  el: HTMLElement | null,
  options?: { focus?: boolean; preferCenter?: boolean }
): void {
  if (typeof window === 'undefined' || !el || !el.isConnected) return;
  ensureElementFramed(el, {
    preferCenter: options?.preferCenter ?? true,
    onlyIfOutOfView: false,
  });

  if (options?.focus !== false) {
    const focusable =
      el.matches('input, select, textarea, button, [tabindex]')
        ? el
        : el.querySelector<HTMLElement>('input, select, textarea, button');
    if (focusable && typeof focusable.focus === 'function') {
      window.setTimeout(() => {
        try {
          focusable.focus({ preventScroll: true });
        } catch {
          // ignore
        }
      }, 220);
    }
  }

  el.classList.remove('animate-guided-focus-ring');
  // Force reflow so repeat triggers replay smoothly
  void el.offsetWidth;
  el.classList.add('animate-guided-focus-ring');
  window.setTimeout(() => {
    el.classList.remove('animate-guided-focus-ring');
  }, 1900);
}

let pendingAutoFrameTimer: number | null = null;

/**
 * Frames newly revealed inline sub-panels or explicit guided targets.
 * By default only frames `[data-auto-focus-target="true"]` so initial screen entry
 * stays cleanly at the top instead of yanking the user to the bottom CTA.
 */
export function scheduleAutoFrameNextTarget(options?: {
  includeNextStepCta?: boolean;
  delayMs?: number;
}): void {
  if (typeof window === 'undefined') return;
  if (pendingAutoFrameTimer !== null) {
    window.clearTimeout(pendingAutoFrameTimer);
    pendingAutoFrameTimer = null;
  }

  const delayMs = options?.delayMs ?? 110;
  pendingAutoFrameTimer = window.setTimeout(() => {
    pendingAutoFrameTimer = null;
    const focusTarget = document.querySelector<HTMLElement>(
      '[data-auto-focus-target="true"]'
    );
    if (focusTarget) {
      ensureElementFramed(focusTarget, { preferCenter: false, onlyIfOutOfView: true });
      return;
    }
    if (options?.includeNextStepCta) {
      const guidedChoice = document.querySelector<HTMLElement>(
        '[data-guided-primary-target="true"]'
      );
      if (guidedChoice) {
        ensureElementFramed(guidedChoice, { preferCenter: false, onlyIfOutOfView: true });
        return;
      }
      const nextBtn = document.querySelector<HTMLElement>('[data-next-step="true"]');
      if (nextBtn) {
        ensureElementFramed(nextBtn, { preferCenter: false, onlyIfOutOfView: true });
      }
    }
  }, delayMs);
}

export interface StepBlinkState {
  isBlinking: boolean;
  cycle: 1 | 2 | 3 | 0;
  cycleLabel: string;
  resetBlinkCycle: () => void;
}

/**
 * Next-step calm visual guidance automation in 3 progressive timing cycles:
 * - Cycle 1: gentle warm glow at 3s and 6.5s
 * - Cycle 2: gentle warm glow at 12.5s and 18.5s
 * - Last cycle (Cycle 3): gentle warm glow at 27.5s and 36.5s, then calm steady state
 * Resets automatically when stepKey changes or user interacts.
 */
export function useStepBlinkAutomation(
  stepKey: string,
  enabled = true
): StepBlinkState {
  const [isBlinking, setIsBlinking] = useState(false);
  const [cycle, setCycle] = useState<1 | 2 | 3 | 0>(1);
  const [resetCounter, setResetCounter] = useState(0);

  const resetBlinkCycle = useCallback(() => {
    setResetCounter((c) => c + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setIsBlinking(false);
      setCycle(0);
      return;
    }

    const timers: number[] = [];
    setCycle(1);
    setIsBlinking(false);

    const schedulePulse = (atMs: number, nextCycle: 1 | 2 | 3 | 0) => {
      const startTimer = window.setTimeout(() => {
        setCycle(nextCycle);
        setIsBlinking(true);
        const stopTimer = window.setTimeout(() => {
          setIsBlinking(false);
        }, 1600);
        timers.push(stopTimer);
      }, atMs);
      timers.push(startTimer);
    };

    // Cycle 1: 3s, 6.5s
    schedulePulse(3000, 1);
    schedulePulse(6500, 1);

    // Cycle 2: 12.5s, 18.5s
    schedulePulse(12500, 2);
    schedulePulse(18500, 2);

    // Last Cycle: 27.5s, 36.5s, then calm steady state
    schedulePulse(27500, 3);
    schedulePulse(36500, 3);

    const endTimer = window.setTimeout(() => {
      setIsBlinking(false);
      setCycle(0);
    }, 38500);
    timers.push(endTimer);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [stepKey, enabled, resetCounter]);

  const cycleLabel =
    cycle === 1
      ? 'Ciclo 1 (3s)'
      : cycle === 2
        ? 'Ciclo 2 (6s)'
        : cycle === 3
          ? 'Último ciclo (9s)'
          : 'Aguardando';

  return { isBlinking, cycle, cycleLabel, resetBlinkCycle };
}

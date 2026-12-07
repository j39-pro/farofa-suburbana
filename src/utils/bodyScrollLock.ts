/**
 * Reference-counted body scroll lock manager.
 * Prevents overlapping modals/lightboxes from capturing `overflow: hidden`
 * as their "previous" value and permanently freezing screen scrolling.
 */

let activeLocks = 0;

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  activeLocks += 1;
  if (activeLocks === 1) {
    document.body.style.overflow = 'hidden';
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks === 0) {
      document.body.style.overflow = '';
      if (document.documentElement.style.overflow === 'hidden') {
        document.documentElement.style.overflow = '';
      }
    }
  };
}

export function forceUnlockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  activeLocks = 0;
  document.body.style.overflow = '';
  document.documentElement.style.overflow = '';
}

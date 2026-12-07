import { useCallback, useEffect, useRef, useState } from 'react';

interface UseScreenCaptureGuardOptions {
  enabled: boolean;
}

interface UseScreenCaptureGuardResult {
  privacyCurtainActive: boolean;
  captureNotice: string | null;
  dismissNotice: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

export function useScreenCaptureGuard({
  enabled,
}: UseScreenCaptureGuardOptions): UseScreenCaptureGuardResult {
  const [privacyCurtainActive, setPrivacyCurtainActive] = useState(false);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const printCurtainTimerRef = useRef<number | null>(null);

  const dismissNotice = useCallback(() => {
    setCaptureNotice(null);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  const flashNotice = useCallback((message: string) => {
    setCaptureNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setCaptureNotice(null);
      noticeTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!enabled) {
      document.documentElement.removeAttribute('data-capture-shield');
      setPrivacyCurtainActive(false);
      setCaptureNotice(null);
      return;
    }

    document.documentElement.setAttribute('data-capture-shield', 'on');

    const handleVisibilityChange = () => {
      setPrivacyCurtainActive(document.visibilityState === 'hidden');
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      flashNotice('Proteção anti-captura ativa pelo Administrador.');
    };

    const handleDragStart = (e: DragEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      flashNotice('Cópia bloqueada enquanto a proteção anti-captura estiver ativa.');
    };

    const triggerPrintScreenDeterrence = () => {
      setPrivacyCurtainActive(true);
      if (printCurtainTimerRef.current !== null) {
        window.clearTimeout(printCurtainTimerRef.current);
      }
      printCurtainTimerRef.current = window.setTimeout(() => {
        setPrivacyCurtainActive(document.visibilityState === 'hidden');
        printCurtainTimerRef.current = null;
      }, 1400);
      flashNotice('Captura de tela protegida pelo Administrador da loja.');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = typeof e.key === 'string' ? e.key : '';
      if (!key) return;
      const lowerKey = key.toLowerCase();
      const hasMod = e.ctrlKey || e.metaKey;

      if (key === 'PrintScreen') {
        e.preventDefault();
        triggerPrintScreenDeterrence();
        return;
      }

      if (hasMod && lowerKey === 'p') {
        // Always keep 80mm thermal receipts and credential printing functional
        if (
          document.querySelector(
            '.comanda-print-root, .gerenciador-credenciais-print-target, .credential-print-root, .batch-credential-print-root'
          )
        ) {
          return;
        }
        e.preventDefault();
        flashNotice('Impressão direta restrita enquanto a proteção de tela estiver ligada.');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        triggerPrintScreenDeterrence();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      document.documentElement.removeAttribute('data-capture-shield');
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      if (printCurtainTimerRef.current !== null) {
        window.clearTimeout(printCurtainTimerRef.current);
        printCurtainTimerRef.current = null;
      }
    };
  }, [enabled, flashNotice]);

  return {
    privacyCurtainActive,
    captureNotice,
    dismissNotice,
  };
}

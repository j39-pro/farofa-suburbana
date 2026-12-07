import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // Purge any previously installed dev Service Worker / stale Vite deps cache
    // that could serve mismatched ?v= hashes of React and react-dom.
    void (async () => {
      try {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter(
                (key) =>
                  key.includes('farofa-static-assets') ||
                  key.includes('workbox-precache')
              )
              .map((key) => caches.delete(key))
          );
        }
        if (hadController && !sessionStorage.getItem('farofa_dev_sw_cleaned')) {
          sessionStorage.setItem('farofa_dev_sw_cleaned', '1');
          window.location.reload();
        }
      } catch {
        // Ignore cleanup errors in restricted frames
      }
    })();
  } else {
    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        // Check for updated Workbox service worker hourly while app stays open
        window.setInterval(() => {
          if (navigator.onLine) {
            void registration.update().catch(() => {});
          }
        }, 60 * 60 * 1000);
      },
      onRegisterError() {
        // Non-fatal in preview iframes where SW scope may be restricted
      },
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);

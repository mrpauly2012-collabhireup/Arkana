import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { APPROVED_MAPPED_SPRITES } from './approvedSpritesManifest';
import { CHARACTERS } from './roster';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type OfflineStateStatus =
  | 'checking'
  | 'unsupported'
  | 'not_installed'
  | 'downloading'
  | 'ready'
  | 'error';

export interface OfflineManagerState {
  status: OfflineStateStatus;
  isOnline: boolean;
  isStandalone: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  inIframe: boolean;
  swSupported: boolean;
  swActive: boolean;
  progressPct: number;
  cachedFileCount: number;
  estimatedSizeLabel: string | null;
  statusMessage: string;
  environmentNote: string | null;
  lastUpdatedAt: string | null;
  downloadForOffline: () => Promise<boolean>;
  removeOfflineInstallation: () => Promise<void>;
  installApp: () => Promise<boolean>;
  refreshStatus: () => Promise<void>;
}

const OFFLINE_CACHE_NAME = 'arkana-offline-assets-v1';

/**
 * Do not report offline readiness just because a worker is installing or waiting.
 * The active worker must control this page, otherwise offline navigations can fail.
 */
async function waitForControlledServiceWorker(timeoutMs = 12000): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;

  const registration = await Promise.race<ServiceWorkerRegistration | null>([
    navigator.serviceWorker.ready,
    new Promise((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
  ]);

  if (!registration?.active || registration.active.state !== 'activated') return null;

  if (!navigator.serviceWorker.controller) {
    await Promise.race([
      new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
      }),
      new Promise<void>((resolve) => window.setTimeout(resolve, 3500)),
    ]);
  }

  return navigator.serviceWorker.controller ? registration : null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function collectAppAssetUrls(): string[] {
  const urls = new Set<string>([
    '/',
    '/index.html',
    '/manifest.webmanifest',
    '/icon.svg',
    '/apple-touch-icon.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-maskable-512x512.png',
  ]);

  // Include every newly added Rosebud WebP sprite in the manual offline package.
  for (const character of CHARACTERS) {
    if (character.spritePath) urls.add(character.spritePath);
  }

  for (const entry of Object.values(APPROVED_MAPPED_SPRITES)) {
    for (const form of Object.values(entry.forms)) {
      for (const strip of Object.values(form.animations)) {
        if (strip?.src) urls.add(strip.src);
      }
      if (form.vfxAttack?.src) urls.add(form.vfxAttack.src);
      if (form.vfxSpecial?.src) urls.add(form.vfxSpecial.src);
    }
  }

  if (typeof document !== 'undefined') {
    document.querySelectorAll<HTMLScriptElement>('script[src]').forEach((el) => {
      if (el.src && el.src.startsWith(window.location.origin)) {
        urls.add(new URL(el.src).pathname);
      }
    });
    document.querySelectorAll<HTMLLinkElement>('link[href]').forEach((el) => {
      const rel = (el.rel || '').toLowerCase();
      if (
        el.href &&
        el.href.startsWith(window.location.origin) &&
        (rel.includes('stylesheet') ||
          rel.includes('modulepreload') ||
          rel.includes('manifest') ||
          rel.includes('icon'))
      ) {
        urls.add(new URL(el.href).pathname);
      }
    });
  }

  if (typeof performance !== 'undefined' && performance.getEntriesByType) {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    for (const entry of entries) {
      if (entry.name.startsWith(window.location.origin)) {
        try {
          const parsed = new URL(entry.name);
          if (
            !parsed.pathname.includes('hot-update') &&
            !parsed.pathname.startsWith('/@vite') &&
            !parsed.pathname.startsWith('/__vite')
          ) {
            urls.add(parsed.pathname);
          }
        } catch {
          // ignore invalid URL
        }
      }
    }
  }

  return Array.from(urls);
}

export function useOfflineManager(
  savedLastCachedAt: string | null,
  onPersistOfflineStatus?: (installed: boolean, cachedAt: string | null) => void
): OfflineManagerState {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [inIframe, setInIframe] = useState<boolean>(false);

  const [status, setStatus] = useState<OfflineStateStatus>('checking');
  const [swActive, setSwActive] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [cachedFileCount, setCachedFileCount] = useState<number>(0);
  const [estimatedSizeLabel, setEstimatedSizeLabel] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Checking offline capabilities...');
  const [environmentNote, setEnvironmentNote] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(savedLastCachedAt);

  const swSupported = (() => {
    try {
      return (
        typeof window !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        'serviceWorker' in navigator &&
        'caches' in window &&
        Boolean(window.isSecureContext)
      );
    } catch {
      return false;
    }
  })();

  const inspectOfflineState = useCallback(async () => {
    const embedded = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    setInIframe(embedded);

    if (!swSupported) {
      setSwActive(false);
      setStatus('unsupported');
      setStatusMessage('Offline caching requires HTTPS or localhost.');
      setEnvironmentNote(
        'Your current browser context does not expose a secure Service Worker environment. Deploy or open the game directly over HTTPS to enable full offline play and home-screen installation.'
      );
      return;
    }

    try {
      // An installing/waiting worker is NOT sufficient: it must be active and controlling this page.
      const controlledRegistration = await waitForControlledServiceWorker(4500);
      const hasActiveSw = Boolean(
        controlledRegistration?.active &&
        controlledRegistration.active.state === 'activated' &&
        navigator.serviceWorker.controller
      );
      setSwActive(hasActiveSw);

      let totalEntries = 0;
      const cacheNames = await caches.keys();
      for (const name of cacheNames) {
        if (name === OFFLINE_CACHE_NAME || name.includes('workbox') || name.includes('arkana')) {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          totalEntries += keys.length;
        }
      }
      setCachedFileCount(totalEntries);

      const offlineCache = await caches.open(OFFLINE_CACHE_NAME);
      const rootCached = Boolean(await offlineCache.match(new URL('/', window.location.origin).href));
      const indexCached = Boolean(await offlineCache.match(new URL('/index.html', window.location.origin).href));
      const shellCached = rootCached && indexCached;

      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (typeof est.usage === 'number' && est.usage > 0) {
          setEstimatedSizeLabel(formatBytes(est.usage));
        } else {
          setEstimatedSizeLabel(null);
        }
      }

      if (embedded) {
        setEnvironmentNote(
          'You are viewing inside an embedded preview frame. Opening the shared HTTPS URL directly in Chrome, Edge, or Safari unlocks full Home Screen installation and reliable airplane-mode launches.'
        );
      } else {
        setEnvironmentNote(null);
      }

      if (hasActiveSw && totalEntries > 0 && shellCached) {
        setStatus('ready');
        setProgressPct(100);
        setStatusMessage('Offline package verified. The service worker controls this app and the game shell is cached.');
      } else {
        setStatus('not_installed');
        setProgressPct(0);
        setStatusMessage(
          !hasActiveSw
            ? 'The offline service worker is not controlling this app yet. Close ARKANA completely, reopen it while online, then retry the offline download.'
            : 'The offline package is incomplete. Download it again while connected to the internet.'
        );
      }
    } catch {
      setStatus('unsupported');
      setStatusMessage('Offline cache access is restricted in this browser tab.');
      setEnvironmentNote(
        'Browser privacy mode or embedded iframe security rules blocked Service Worker inspection. Open the HTTPS app URL in a normal browser tab to install for offline play.'
      );
    }
  }, [swSupported]);

  useEffect(() => {
    const standalone = (() => {
      try {
        return (
          Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
          (window.navigator as unknown as { standalone?: boolean }).standalone === true
        );
      } catch {
        return false;
      }
    })();
    setIsStandalone(standalone);

    const ua = (window.navigator?.userAgent ?? '').toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      void inspectOfflineState();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    const embedded = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    // Clean up any stale service worker in dev mode so cached sw.js never interferes with embedded preview iframes
    if (import.meta.env.DEV) {
      try {
        if ('serviceWorker' in navigator && navigator.serviceWorker?.getRegistrations) {
          navigator.serviceWorker
            .getRegistrations()
            .then((regs) => {
              for (const reg of regs) {
                void reg.unregister();
              }
            })
            .catch(() => {
              // Ignore restricted iframe contexts
            });
        }
      } catch {
        // Ignore synchronous SecurityError in restricted cross-origin iframes
      }
    }

    // Register service worker quietly in production outside embedded iframes so precaching is ready
    if (swSupported && !import.meta.env.DEV && !embedded) {
      try {
        registerSW({
          immediate: true,
          onOfflineReady() {
            const nowIso = new Date().toISOString();
            setLastUpdatedAt(nowIso);
            onPersistOfflineStatus?.(true, nowIso);
            void inspectOfflineState();
          },
          onRegisterError() {
            void inspectOfflineState();
          },
        });
      } catch {
        // Handled cleanly by inspectOfflineState
      }
    }

    void inspectOfflineState();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [inspectOfflineState, swSupported]);

  const downloadForOffline = useCallback(async (): Promise<boolean> => {
    if (!swSupported) {
      setStatus('unsupported');
      setStatusMessage('Offline download requires HTTPS with Service Worker support.');
      return false;
    }

    setStatus('downloading');
    setProgressPct(8);
    setStatusMessage('Registering offline service worker...');

    try {
      // 1. Register the worker, then wait for an activated worker that actually controls this page.
      try {
        const updateSW = registerSW({ immediate: true });
        void updateSW(false);
      } catch {
        // The explicit controlled-worker check below reports the real failure.
      }

      const controlledRegistration = await waitForControlledServiceWorker(12000);
      if (!controlledRegistration) {
        setStatus('error');
        setProgressPct(0);
        setStatusMessage(
          'The offline service worker has not taken control of this app yet. Close ARKANA completely, reopen it while online, then try Download for Offline Play again.'
        );
        setEnvironmentNote(
          'The download button must be running inside the installed HTTPS app after its service worker has activated. No data has been deleted.'
        );
        return false;
      }

      setProgressPct(22);
      setStatusMessage('Preparing game shell, all 54 character sprites, Story Mode maps & unit renderers...');

      // 2. Cache core app shell, scripts, styles, manifest, and icons explicitly with live progress
      const assetUrls = collectAppAssetUrls();
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      let cachedOk = 0;

      for (let i = 0; i < assetUrls.length; i++) {
        const url = assetUrls[i];
        try {
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok) {
            await cache.put(url, response.clone());
            cachedOk += 1;
          }
        } catch {
          // Skip optional or unresolvable dev-only entries safely
        }
        const pct = Math.min(94, 24 + Math.round(((i + 1) / Math.max(1, assetUrls.length)) * 70));
        setProgressPct(pct);
      }

      // 3. Verify the actual app shell and every new Rosebud sprite are in the same
      // cache that the service worker's NetworkFirst route reads while offline.
      const rootUrl = new URL('/', window.location.origin).href;
      const indexUrl = new URL('/index.html', window.location.origin).href;
      const rootCached = Boolean(await cache.match(rootUrl));
      const indexCached = Boolean(await cache.match(indexUrl));
      const missingSprites: string[] = [];
      for (const character of CHARACTERS) {
        if (!character.spritePath) continue;
        const spriteUrl = new URL(character.spritePath, window.location.origin).href;
        if (!(await cache.match(spriteUrl))) missingSprites.push(character.name);
      }

      const workerStillControlsPage = Boolean(
        controlledRegistration.active?.state === 'activated' &&
        navigator.serviceWorker.controller
      );

      if (!workerStillControlsPage) {
        setStatus('error');
        setProgressPct(0);
        setStatusMessage(
          'The service worker lost control of this page during the download. Close ARKANA, reopen it while online, and download the package again.'
        );
        return false;
      }

      if (cachedOk === 0 || !rootCached || !indexCached || missingSprites.length > 0) {
        setStatus('error');
        setProgressPct(0);
        setStatusMessage(
          missingSprites.length > 0
            ? `Offline package is incomplete: ${missingSprites.length} character images could not be cached.`
            : 'The offline app shell could not be verified in the service-worker cache. Please retry while online.'
        );
        return false;
      }

      const nowIso = new Date().toISOString();
      setLastUpdatedAt(nowIso);
      onPersistOfflineStatus?.(true, nowIso);
      await inspectOfflineState();
      setProgressPct(100);
      setStatus('ready');
      setStatusMessage('Available Offline! Local AI battles & Story Mode work without internet.');
      return true;
    } catch {
      setStatus('error');
      setProgressPct(0);
      setStatusMessage('Offline download failed in this browser environment.');
      setEnvironmentNote(
        'Ensure the app is served over HTTPS in a standard (non-incognito) browser tab.'
      );
      return false;
    }
  }, [inspectOfflineState, onPersistOfflineStatus, swSupported]);

  const removeOfflineInstallation = useCallback(async () => {
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter(
              (n) =>
                n === OFFLINE_CACHE_NAME ||
                n.includes('workbox') ||
                n.includes('arkana') ||
                n.includes('fonts-cache')
            )
            .map((n) => caches.delete(n))
        );
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      setSwActive(false);
      setCachedFileCount(0);
      setProgressPct(0);
      setLastUpdatedAt(null);
      setStatus('not_installed');
      setStatusMessage('Offline files removed. Your local save data was kept safe.');
      onPersistOfflineStatus?.(false, null);
    } catch {
      setStatusMessage('Could not remove offline cache in this browser context.');
    }
  }, [onPersistOfflineStatus]);

  const installApp = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsStandalone(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    status,
    isOnline,
    isStandalone,
    isInstallable: Boolean(deferredPrompt),
    isIOS,
    inIframe,
    swSupported,
    swActive,
    progressPct,
    cachedFileCount,
    estimatedSizeLabel,
    statusMessage,
    environmentNote,
    lastUpdatedAt,
    downloadForOffline,
    removeOfflineInstallation,
    installApp,
    refreshStatus: inspectOfflineState,
  };
}

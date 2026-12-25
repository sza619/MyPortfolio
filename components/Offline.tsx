'use client';
import { useEffect } from 'react';

/** Keeps a copy of the site on the phone, so the installed app opens without a connection. Waits for the opening to finish. */
export default function Offline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const t = setTimeout(async () => {
      try {
        await navigator.serviceWorker.register('/sw.js');
        const { active } = await navigator.serviceWorker.ready;
        const files = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(`${location.origin}/_next/static/`));
        active?.postMessage([`${location.origin}/`, ...new Set(files)]);
      } catch { /* the site works the same without it */ }
    }, 4000);
    return () => clearTimeout(t);
  }, []);
  return null;
}

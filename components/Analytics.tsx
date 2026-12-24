'use client';
import { useEffect } from 'react';
import { Analytics as Vercel } from '@vercel/analytics/next';

const CLARITY = 'omnb8tipvu';

/** Visitor stats. Clarity waits for the opening to finish so it never competes with it. */
export default function Analytics() {
  useEffect(() => {
    if (location.hostname === 'localhost') return;
    const t = setTimeout(() => {
      const w = window as unknown as { clarity?: { (...a: unknown[]): void; q?: unknown[] } };
      w.clarity ??= Object.assign((...a: unknown[]) => { (w.clarity!.q ??= []).push(a); }, { q: [] as unknown[] });
      const s = document.createElement('script'); s.async = true; s.src = `https://www.clarity.ms/tag/${CLARITY}`; document.head.append(s);
    }, 4000);
    return () => clearTimeout(t);
  }, []);
  return <Vercel />;
}

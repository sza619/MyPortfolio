'use client';
import { useEffect } from 'react';
import { Stage } from '@/lib/engine';

/** Starts the scroll engine on the markup that the server already sent. */
export default function Motion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-r="track"]');
    if (!root) return;
    const stage = new Stage(root);
    return () => stage.destroy();
  }, []);
  return null;
}

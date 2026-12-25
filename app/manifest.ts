import type { MetadataRoute } from 'next';
import { site } from '@/lib/content';

export default function manifest(): MetadataRoute.Manifest {
  const icon = (n: number, kind = '') => ({ src: `/icon-${kind}${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: kind ? 'maskable' as const : 'any' as const });
  return {
    id: '/', start_url: '/', scope: '/', display: 'standalone',
    name: site.name, short_name: site.name, description: site.description, background_color: '#070707', theme_color: '#070707',
    icons: [icon(192), icon(512), icon(192, 'full-'), icon(512, 'full-')],
    shortcuts: ['Work', 'Experience', 'Contact'].map((name) => ({ name, url: `/#${name.toLowerCase()}` })),
  };
}

import type { MetadataRoute } from 'next';
import { site } from '@/lib/content';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.title, short_name: site.name, description: site.description, start_url: '/', display: 'browser', background_color: '#070707', theme_color: '#070707',
    icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  };
}

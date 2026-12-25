import type { MetadataRoute } from 'next';
import { links, site } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, priority: 1 }, { url: site.url + links.resume, priority: 0.6 }];
}

import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/instrument-sans/index.css';
import './globals.css';
import Analytics from '@/components/Analytics';
import { site } from '@/lib/content';

export const metadata: Metadata = { title: site.title, description: site.description, openGraph: { title: site.title, description: site.description, type: 'website' } };
export const viewport: Viewport = { themeColor: '#070707', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="plain" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.remove('plain')" }} />{children}<Analytics /></body></html>;
}

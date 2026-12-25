import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/instrument-sans/index.css';
import './globals.css';
import Analytics from '@/components/Analytics';
import Offline from '@/components/Offline';
import { layers, links, projects, site } from '@/lib/content';

const card = { title: site.title, description: site.description };

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  ...card,
  applicationName: site.name,
  authors: [{ name: site.fullName, url: site.url }],
  creator: site.fullName,
  keywords: [site.name, site.fullName, 'Full Stack Developer', 'SDE-2', ...layers.flatMap((l) => l.skills)],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  openGraph: { ...card, type: 'profile', firstName: 'Syed', lastName: 'Zain', url: '/', siteName: site.name, locale: 'en_IN' },
  twitter: { ...card, card: 'summary_large_image' },
  appleWebApp: { capable: true, title: site.name, statusBarStyle: 'black' },
  formatDetection: { telephone: false, email: false, address: false },
};
export const viewport: Viewport = { themeColor: '#070707', colorScheme: 'dark', width: 'device-width', initialScale: 1 };

/** Tells search engines who this page is about. */
const person = {
  '@context': 'https://schema.org', '@type': 'ProfilePage', url: site.url, name: site.title, inLanguage: 'en',
  mainEntity: {
    '@type': 'Person', '@id': `${site.url}/#person`, name: site.name, alternateName: site.fullName, url: site.url, image: `${site.url}/opengraph-image.jpg`,
    description: site.description, jobTitle: site.job, worksFor: { '@type': 'Organization', name: site.company },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'KS Institute of Technology' },
    knowsAbout: layers.flatMap((l) => l.skills), sameAs: [links.github, links.linkedin],
    subjectOf: [projects.queue, projects.moments].map((p) => ({ '@type': 'CreativeWork', name: p.title.join(' '), description: p.line })),
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="plain" suppressHydrationWarning><body>
    <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.remove('plain')" }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
    {children}<Analytics /><Offline />
  </body></html>;
}

import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import JsonLd from '@/components/JsonLd';
import { getHomeContent } from '@/lib/getData';
import { orgLd, pageMeta, SITE_URL } from '@/lib/seo';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-poppins',
});

const home = pageMeta({
  title: 'CLATians — CLAT Coaching in Patna, Bihar & Online',
  description: 'CLAT, AILET, CUET and MH-CET Law coaching in Patna and online: classroom batches, live classes, mock tests and one-to-one mentorship by NLU alumni.',
  path: '/',
});

export const metadata: Metadata = {
  ...home,
  metadataBase: new URL(SITE_URL),
  // Canonical is set per page; inheriting "/" would point every page at the homepage.
  alternates: undefined,
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const homeContent = await getHomeContent();

  return (
    <html lang="en-IN" className={poppins.variable}>
      <body className={poppins.className} style={{ overflowX: 'clip', maxWidth: '100%' }}>
        <JsonLd graph={[orgLd(homeContent.site)]} />
        <SiteSettingsProvider settings={homeContent.site}>{children}</SiteSettingsProvider>
      </body>
    </html>
  );
}

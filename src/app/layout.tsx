import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import { getHomeContent } from '@/lib/getData';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: 'CLATians — Best CLAT Coaching in Patna | Bihar',
  description: 'India\'s leading CLAT coaching institute. Expert faculty, real mock tests, 15,000+ students mentored. Join CLATians for CLAT 2026 preparation.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const homeContent = await getHomeContent();

  return (
    <html lang="en" className={poppins.variable}>
      <body className={poppins.className} style={{ overflowX: 'clip', maxWidth: '100%' }}>
        <SiteSettingsProvider settings={homeContent.site}>{children}</SiteSettingsProvider>
      </body>
    </html>
  );
}

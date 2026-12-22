import JsonLd from '@/components/JsonLd';
import { breadcrumbLd, pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'Contact CLATians — CLAT Coaching in Patna',
  description: 'Call, WhatsApp or visit CLATians at Boring Road, Patna. Free counselling for CLAT, AILET, CUET and MH-CET Law admissions, Monday to Saturday.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <><JsonLd graph={[breadcrumbLd([['Contact', '/contact']])]} />{children}</>;
}

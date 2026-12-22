import type { Metadata } from 'next';
import type { Batch } from '@/data/batches';
import type { Blog } from '@/data/blogs';
import type { Course } from '@/data/courses';
import type { Exam } from '@/data/exams';
import type { FacultyMember } from '@/data/faculty';
import type { SiteSettings } from '@/data/homeContent';
import { parseBlogDate } from './blogDate';

/** Single source of truth for titles, canonicals and structured data. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://clatians.com').replace(/\/+$/, '');
export const abs = (path: string) => (/^https?:/.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`);

export const ORG = {
  name: 'CLATians',
  street: '2nd Floor, Gangotri Palace, Boring Road',
  city: 'Patna',
  region: 'Bihar',
  postalCode: '800001',
  country: 'IN',
};
const ORG_ID = `${SITE_URL}/#organization`;

/** Plain text cut at a word boundary, for meta descriptions. */
export function clip(text: string | undefined, max = 155): string {
  const t = (text ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 30)).replace(/[\s,;:–—-]+$/, '')}…`;
}

export function pageMeta({ title, description, path, type = 'website', image, publishedTime, noindex }: {
  title: string; description: string; path: string; type?: 'website' | 'article'; image?: string; publishedTime?: string; noindex?: boolean;
}): Metadata {
  const desc = clip(description, 160);
  const images = image ? [{ url: image }] : [{ url: '/opengraph-image', width: 1200, height: 630 }];
  return {
    title,
    description: desc,
    alternates: { canonical: path },
    openGraph: { title, description: desc, url: path, siteName: ORG.name, locale: 'en_IN', type, images, ...(type === 'article' && publishedTime ? { publishedTime } : {}) },
    twitter: { card: 'summary_large_image', title, description: desc, images: images.map((i) => i.url) },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** "₹2,999" / "110000" → 2999 / 110000. Anything unclear ("Call for fee", ranges) → null. */
export function feeNumber(fee?: string): number | null {
  const m = (fee ?? '').replace(/,/g, '').trim().match(/^(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)(?:\s*\/-)?$/i);
  return m ? Number(m[1]) : null;
}

/** The exam year the page's own dates talk about ("CLAT 2028 Exam Date" → 2028). */
export function examYear(exam: Pick<Exam, 'code' | 'importantDates'>): string {
  const code = exam.code.trim().toLowerCase();
  const years = (exam.importantDates ?? [])
    .filter((d) => d.event?.toLowerCase().includes(code))
    .flatMap((d) => d.event.match(/\b20\d\d\b/g) ?? []);
  return years.sort().at(-1) ?? '';
}

export const batchPath = (b: Pick<Batch, 'slug' | 'courseSlug'>) => `/courses/${b.courseSlug}/${b.slug}`;
export const blogPath = (slug: string) => `/blogs/${encodeURIComponent(slug)}`;

export function isoDate(date: string): string | undefined {
  const d = parseBlogDate(date);
  if (!d) return undefined;
  // parseBlogDate builds local midnight; read it back as the same calendar day.
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ── JSON-LD builders ─────────────────────────────────────────────────────── */

export function orgLd(site: SiteSettings) {
  const sameAs = site.socials.map((s) => s.href).filter((h) => /^https?:\/\//.test(h));
  return {
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    '@id': ORG_ID,
    name: ORG.name,
    url: SITE_URL,
    logo: abs('/logo.png'),
    image: abs('/opengraph-image'),
    description: site.footerDescription,
    telephone: `+91${site.phone.replace(/\D/g, '').slice(-10)}`,
    address: { '@type': 'PostalAddress', streetAddress: ORG.street, addressLocality: ORG.city, addressRegion: ORG.region, postalCode: ORG.postalCode, addressCountry: ORG.country },
    areaServed: 'IN',
    knowsAbout: ['CLAT', 'AILET', 'CUET', 'MH-CET Law', 'AIL LET', 'Law entrance exams in India'],
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export const websiteLd = () => ({ '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: ORG.name, inLanguage: 'en-IN', publisher: { '@id': ORG_ID } });

export const breadcrumbLd = (items: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'] as [string, string], ...items].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});

export function faqLd(items: { q: string; a: string }[]) {
  const qa = items.filter((f) => f.q?.trim() && f.a?.trim());
  return qa.length ? { '@type': 'FAQPage', mainEntity: qa.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null;
}

export const listLd = (name: string, items: { name: string; path: string }[]) => ({
  '@type': 'ItemList', name, numberOfItems: items.length,
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: abs(it.path) })),
});

const courseMode = (mode: string) => {
  const m = mode.toLowerCase();
  const on = m.includes('online'), off = m.includes('offline');
  return on && off ? 'Blended' : on ? 'Online' : 'Onsite';
};

export function courseLd({ name, description, path, mode, fees }: { name: string; description: string; path: string; mode: string; fees: (string | undefined)[] }) {
  const prices = fees.map(feeNumber).filter((n): n is number => n !== null);
  return {
    '@type': 'Course', name, description: clip(description, 300), url: abs(path), inLanguage: 'en-IN',
    provider: { '@id': ORG_ID },
    ...(prices.length ? { offers: prices.map((price) => ({ '@type': 'Offer', price, priceCurrency: 'INR', category: 'Paid', url: abs(path) })) } : {}),
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: courseMode(mode), ...(courseMode(mode) === 'Online' ? {} : { location: { '@id': ORG_ID } }) },
  };
}

export const courseTitle = (c: Course) =>
  `${c.title}${/coaching|course|batch|test|mentorship/i.test(c.title) ? '' : ' Coaching'}${c.category === 'online' && !/online/i.test(c.title) ? ' Online' : c.category === 'offline' ? ' in Patna' : ''} | CLATians`;

export function articleLd(b: Blog) {
  const published = isoDate(b.date);
  return {
    '@type': 'BlogPosting', headline: b.title.slice(0, 110), description: clip(b.excerpt, 200), url: abs(blogPath(b.slug)),
    mainEntityOfPage: abs(blogPath(b.slug)), image: abs('/opengraph-image'), inLanguage: 'en-IN',
    ...(published ? { datePublished: published } : {}),
    articleSection: b.category, keywords: (b.tags ?? []).join(', '),
    author: b.author && !/clatians/i.test(b.author) ? { '@type': 'Person', name: b.author } : { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
  };
}

export const personLd = (f: FacultyMember) => ({
  '@type': 'Person', name: f.name, jobTitle: f.designation, description: clip(f.bio, 300), url: abs(`/faculty/${f.slug}`),
  ...(f.photo ? { image: abs(f.photo) } : {}), knowsAbout: [f.subject, f.specialization].filter(Boolean), worksFor: { '@id': ORG_ID },
});

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminFetch } from '@/lib/adminFetch';
import type {
  HomeBanner,
  HomeContent,
  HomeFaqItem,
  HomeFaqPromoPoint,
  HomeRankBadge,
  HomeSectionHeader,
  HomeTestimonial,
} from '@/data/homeContent';
import {
  FieldGroup,
  FormActions,
  NumberInput,
  StringArrayEditor,
  TextareaInput,
  TextInput,
  Toast,
} from '@/components/admin/AdminFormHelpers';
import { ColorInput } from '@/components/admin/ContentEditors';
import ImageField from '@/components/admin/ImageField';

type ToastState = { msg: string; type: 'success' | 'error' } | null;

const addBtn = 'text-sm font-semibold px-4 py-2 rounded-xl border-2 border-dashed border-[#B8D0FF] text-[#0056D2] hover:bg-[#E7EEFF]';
const itemBox = 'rounded-xl border border-[#E5E9F2] bg-[#F7F9FB] p-4 space-y-3';

const SECTIONS = [
  ['banners', 'Top banner slider'],
  ['faculty', 'Faculty strip'],
  ['courses', 'Courses'],
  ['exams', 'Choose your exam'],
  ['results', 'Student success'],
  ['predictor', 'College predictor'],
  ['blogs', 'Blogs'],
  ['faq', 'FAQ'],
  ['bottom', 'Bottom banner'],
] as const;

function Section({ id, num, title, help, children }: { id: string; num: number; title: string; help?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="bg-white rounded-2xl border border-[#E5E9F2] overflow-hidden scroll-mt-24">
      <div className="px-6 py-4 border-b border-[#E5E9F2] flex items-start gap-3">
        <span className="w-7 h-7 rounded-full bg-[#E7EEFF] text-[#0056D2] text-xs font-bold flex items-center justify-center flex-shrink-0">{num}</span>
        <div>
          <h2 className="font-bold text-[#07133B]">{title}</h2>
          {help && <p className="text-xs text-[#7A8B94] mt-0.5">{help}</p>}
        </div>
      </div>
      <div className="px-6 py-5 space-y-5">{children}</div>
    </section>
  );
}

function ItemHeader({ label, onRemove, onUp, onDown }: { label: string; onRemove: () => void; onUp?: () => void; onDown?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-bold text-[#07133B]">{label}</h3>
      <div className="flex items-center gap-1">
        {onUp && <button type="button" onClick={onUp} className="w-8 h-8 rounded-lg text-[#5a6a75] hover:bg-white" title="Move up">↑</button>}
        {onDown && <button type="button" onClick={onDown} className="w-8 h-8 rounded-lg text-[#5a6a75] hover:bg-white" title="Move down">↓</button>}
        <button type="button" onClick={onRemove} className="text-xs font-semibold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg">Remove</button>
      </div>
    </div>
  );
}

function HeaderFields({ value, onChange, eyebrow = true, subtitle = true, link = true }: {
  value: HomeSectionHeader; onChange: (v: HomeSectionHeader) => void; eyebrow?: boolean; subtitle?: boolean; link?: boolean;
}) {
  const set = (k: keyof HomeSectionHeader) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {eyebrow && <FieldGroup label="Small label above title" hint="Leave empty to hide"><TextInput value={value.eyebrow} onChange={set('eyebrow')} /></FieldGroup>}
      <FieldGroup label="Section title"><TextInput value={value.title} onChange={set('title')} /></FieldGroup>
      {subtitle && <div className="md:col-span-2"><FieldGroup label="Line below title" hint="Leave empty to hide"><TextInput value={value.subtitle} onChange={set('subtitle')} /></FieldGroup></div>}
      {link && <FieldGroup label="Button / link text"><TextInput value={value.linkLabel} onChange={set('linkLabel')} /></FieldGroup>}
      {link && <FieldGroup label="Button / link opens"><TextInput value={value.linkHref} onChange={set('linkHref')} placeholder="/page" /></FieldGroup>}
    </div>
  );
}

function ManagedElsewhere({ href, label }: { href: string; label: string }) {
  return (
    <div className="rounded-xl px-4 py-3 text-sm bg-[#E7EEFF] text-[#0E2A6B] flex flex-wrap items-center justify-between gap-2">
      <span>ℹ️ {label}</span>
      <Link href={href} className="font-semibold text-[#0056D2] hover:underline">Open →</Link>
    </div>
  );
}

const move = <T,>(items: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
};
const replaceAt = <T,>(items: T[], i: number, item: T): T[] => items.map((x, j) => (j === i ? item : x));

export default function HomeContentForm({ initialContent }: { initialContent: HomeContent }) {
  const router = useRouter();
  const [data, setData] = useState<HomeContent>(initialContent);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  const set = <K extends keyof HomeContent>(key: K, value: HomeContent[K]) => setData((c) => ({ ...c, [key]: value }));
  const setPart = <K extends 'courses' | 'testimonials' | 'faq' | 'predictor'>(key: K) =>
    <F extends keyof HomeContent[K]>(field: F, value: HomeContent[K][F]) =>
      setData((c) => ({ ...c, [key]: { ...c[key], [field]: value } }));
  const setCourses = setPart('courses');
  const setTesti = setPart('testimonials');
  const setFaq = setPart('faq');
  const setPred = setPart('predictor');

  const slide0 = data.hero.slides[0];
  const seoHeading = slide0 ? `${slide0.heading} ${slide0.highlight}`.trim() : '';
  const setSeoHeading = (v: string) => {
    const slides = data.hero.slides.length ? data.hero.slides : [{ exam: '', tag: '', heading: '', highlight: '', sub: '', cta: '', ctaLink: '', secondaryCta: '', secondaryCtaLink: '', pill: '' }];
    set('hero', { ...data.hero, slides: replaceAt(slides, 0, { ...slides[0], heading: v, highlight: '' }) });
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/home-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || 'Failed to save home page');
      }
      setData((await res.json()) as HomeContent);
      showToast('Home page saved! Changes are live on the website.', 'success');
      router.refresh();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Error saving home page', 'error');
    }
    setLoading(false);
  }

  const { banners, testimonials: t, faq, predictor: p } = data;

  return (
    <div className="max-w-5xl">
      {toast && <Toast message={toast.msg} type={toast.type} />}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 text-[#0056D2]"><span className="w-1.5 h-1.5 rounded-full bg-[#0056D2]" />Website Management</p>
          <h1 className="text-2xl font-bold" style={{ color: '#1043E9' }}>Home Page</h1>
          <p className="text-sm text-[#7A8B94] mt-1">Sections are in the same order as on the website, top to bottom.</p>
        </div>
        <a href="/" target="_blank" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#0056D2] bg-[#E7EEFF] hover:bg-[#DCE6FF]">🌐 View Home Page</a>
      </div>

      {/* Jump links */}
      <div className="sticky top-0 z-10 -mx-1 px-1 py-2 mb-4 bg-[#F7F9FB]">
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {SECTIONS.map(([id, label], i) => (
            <a key={id} href={`#${id}`} className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#E5E9F2] text-[#5a6a75] hover:border-[#B8D0FF] hover:text-[#0056D2]">
              {i + 1}. {label}
            </a>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Banners */}
        <Section id="banners" num={1} title="Top banner slider" help="The big photo banners at the top of the home page. Best size: 1920 × 720 px. Use ↑ ↓ to change order.">
          <div className="grid md:grid-cols-2 gap-4">
            {banners.map((b, i) => {
              const upd = (patch: Partial<HomeBanner>) => set('banners', replaceAt(banners, i, { ...b, ...patch }));
              return (
                <div key={i} className={itemBox}>
                  <ItemHeader
                    label={`Banner ${i + 1}`}
                    onRemove={() => set('banners', banners.filter((_, j) => j !== i))}
                    onUp={i > 0 ? () => set('banners', move(banners, i, i - 1)) : undefined}
                    onDown={i < banners.length - 1 ? () => set('banners', move(banners, i, i + 1)) : undefined}
                  />
                  <ImageField value={b.src} onChange={(src) => upd({ src })} />
                  <FieldGroup label="Opens page when clicked"><TextInput value={b.href} onChange={(href) => upd({ href })} placeholder="/courses" /></FieldGroup>
                  <FieldGroup label="Image description" hint="For Google & screen readers"><TextInput value={b.alt} onChange={(alt) => upd({ alt })} /></FieldGroup>
                </div>
              );
            })}
          </div>
          <button type="button" className={addBtn} onClick={() => set('banners', [...banners, { src: '', alt: '', href: '/' }])}>+ Add banner</button>
          <FieldGroup label="Page heading for Google (not shown on screen)">
            <TextInput value={seoHeading} onChange={setSeoHeading} />
          </FieldGroup>
        </Section>

        {/* 2. Faculty strip */}
        <Section id="faculty" num={2} title="Faculty strip" help="The row of teachers just below the banners.">
          <HeaderFields value={data.facultyStrip} onChange={(v) => set('facultyStrip', v)} eyebrow={false} />
          <ManagedElsewhere href="/admin/faculty" label="Teacher names, photos and details are edited in LMS › Faculty." />
        </Section>

        {/* 3. Courses */}
        <Section id="courses" num={3} title="Courses" help="Heading of the courses / batches section.">
          <div className="grid md:grid-cols-2 gap-4">
            <FieldGroup label="Small label above title"><TextInput value={data.courses.eyebrow} onChange={(v) => setCourses('eyebrow', v)} /></FieldGroup>
            <FieldGroup label="Section title"><TextInput value={data.courses.title} onChange={(v) => setCourses('title', v)} /></FieldGroup>
            <div className="md:col-span-2"><FieldGroup label="Line below title"><TextInput value={data.courses.subtitle} onChange={(v) => setCourses('subtitle', v)} /></FieldGroup></div>
            <FieldGroup label="Mobile: small label"><TextInput value={data.courses.mobileEyebrow} onChange={(v) => setCourses('mobileEyebrow', v)} /></FieldGroup>
            <FieldGroup label="Mobile: title"><TextInput value={data.courses.mobileTitle} onChange={(v) => setCourses('mobileTitle', v)} /></FieldGroup>
            <FieldGroup label="Mobile: “See all” text"><TextInput value={data.courses.seeAllLabel} onChange={(v) => setCourses('seeAllLabel', v)} /></FieldGroup>
            <FieldGroup label="Mobile: “See all” opens"><TextInput value={data.courses.seeAllLink} onChange={(v) => setCourses('seeAllLink', v)} /></FieldGroup>
          </div>
          <ManagedElsewhere href="/admin/batches" label="Course cards, fees and batch dates are edited in LMS › Courses / Batches." />
        </Section>

        {/* 4. Exams */}
        <Section id="exams" num={4} title="Choose your exam" help="Heading of the exam cards section.">
          <HeaderFields value={data.examsHeader} onChange={(v) => set('examsHeader', v)} eyebrow={false} />
          <ManagedElsewhere href="/admin/exams" label="Exam cards (CLAT, AILET…) are edited in Exams." />
        </Section>

        {/* 5. Student success */}
        <Section id="results" num={5} title="Student success" help="Dark blue section with rank badges and student testimonial cards.">
          <div className="grid md:grid-cols-2 gap-4">
            <FieldGroup label="Small label above title"><TextInput value={t.eyebrow} onChange={(v) => setTesti('eyebrow', v)} /></FieldGroup>
            <div />
            <FieldGroup label="Title (white part)"><TextInput value={t.titleLine1} onChange={(v) => setTesti('titleLine1', v)} /></FieldGroup>
            <FieldGroup label="Title (yellow part)"><TextInput value={t.titleLine2} onChange={(v) => setTesti('titleLine2', v)} /></FieldGroup>
            <div className="md:col-span-2"><FieldGroup label="Line below title"><TextInput value={t.subtitle} onChange={(v) => setTesti('subtitle', v)} /></FieldGroup></div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#07133B] mb-2">Rank badges</h3>
            <div className="grid md:grid-cols-2 gap-3">
              {t.badges.map((b, i) => {
                const upd = (patch: Partial<HomeRankBadge>) => setTesti('badges', replaceAt(t.badges, i, { ...b, ...patch }));
                return (
                  <div key={i} className={itemBox}>
                    <ItemHeader label={`Badge ${i + 1}`} onRemove={() => setTesti('badges', t.badges.filter((_, j) => j !== i))} />
                    <div className="grid grid-cols-[70px_1fr_1fr] gap-2">
                      <FieldGroup label="Icon"><TextInput value={b.icon} onChange={(icon) => upd({ icon })} /></FieldGroup>
                      <FieldGroup label="Text"><TextInput value={b.label} onChange={(label) => upd({ label })} placeholder="AIR 1–50" /></FieldGroup>
                      <FieldGroup label="Number"><TextInput value={b.count} onChange={(count) => upd({ count })} placeholder="47 students" /></FieldGroup>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <FieldGroup label="Badge colour"><ColorInput value={b.bg} onChange={(bg) => upd({ bg })} /></FieldGroup>
                      <FieldGroup label="Text colour"><ColorInput value={b.color} onChange={(color) => upd({ color })} /></FieldGroup>
                    </div>
                  </div>
                );
              })}
            </div>
            <button type="button" className={`${addBtn} mt-3`} onClick={() => setTesti('badges', [...t.badges, { label: '', count: '', bg: '#E7EEFF', color: '#0056D2', icon: '🏛️' }])}>+ Add badge</button>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#07133B] mb-2">Student cards</h3>
            <div className="grid md:grid-cols-2 gap-3">
              {t.testimonials.map((s, i) => {
                const upd = (patch: Partial<HomeTestimonial>) => setTesti('testimonials', replaceAt(t.testimonials, i, { ...s, ...patch }));
                return (
                  <div key={i} className={itemBox}>
                    <ItemHeader
                      label={s.name || `Student ${i + 1}`}
                      onRemove={() => setTesti('testimonials', t.testimonials.filter((_, j) => j !== i))}
                      onUp={i > 0 ? () => setTesti('testimonials', move(t.testimonials, i, i - 1)) : undefined}
                      onDown={i < t.testimonials.length - 1 ? () => setTesti('testimonials', move(t.testimonials, i, i + 1)) : undefined}
                    />
                    <FieldGroup label="Student photo" hint="Empty = a placeholder photo is shown">
                      <ImageField value={s.photo || ''} onChange={(photo) => upd({ photo })} aspect="aspect-[16/9]" />
                    </FieldGroup>
                    <div className="grid grid-cols-2 gap-2">
                      <FieldGroup label="Name"><TextInput value={s.name} onChange={(name) => upd({ name })} /></FieldGroup>
                      <FieldGroup label="Rank"><TextInput value={s.rank} onChange={(rank) => upd({ rank })} placeholder="AIR 12" /></FieldGroup>
                      <FieldGroup label="College"><TextInput value={s.college} onChange={(college) => upd({ college })} /></FieldGroup>
                      <FieldGroup label="Year"><TextInput value={s.year} onChange={(year) => upd({ year })} placeholder="CLAT 2025" /></FieldGroup>
                      <FieldGroup label="Initials (if no photo)"><TextInput value={s.avatar} onChange={(avatar) => upd({ avatar })} placeholder="RS" /></FieldGroup>
                      <FieldGroup label="Stars (1–5)"><NumberInput value={s.stars} onChange={(stars) => upd({ stars: Math.max(1, Math.min(5, stars)) })} min={1} /></FieldGroup>
                    </div>
                    <FieldGroup label="Card colour"><ColorInput value={s.color} onChange={(color) => upd({ color })} /></FieldGroup>
                    <FieldGroup label="What the student says"><TextareaInput value={s.quote} onChange={(quote) => upd({ quote })} rows={3} /></FieldGroup>
                  </div>
                );
              })}
            </div>
            <button type="button" className={`${addBtn} mt-3`} onClick={() => setTesti('testimonials', [...t.testimonials, { name: '', rank: '', college: '', year: '', avatar: '', photo: '', color: '#0056D2', quote: '', stars: 5 }])}>+ Add student</button>
          </div>

          <StringArrayEditor label="Numbers strip at the bottom" items={t.statsBar} onChange={(items) => setTesti('statsBar', items)} placeholder="1000+ NLU Selections" />
        </Section>

        {/* 6. Predictor */}
        <Section id="predictor" num={6} title="College predictor" help="Left: text and button. Right: the predictor card.">
          <div className="grid md:grid-cols-2 gap-4">
            <FieldGroup label="Small label above title"><TextInput value={p.eyebrow} onChange={(v) => setPred('eyebrow', v)} /></FieldGroup>
            <FieldGroup label="Section title"><TextInput value={p.title} onChange={(v) => setPred('title', v)} /></FieldGroup>
          </div>
          <FieldGroup label="Description"><TextareaInput value={p.description} onChange={(v) => setPred('description', v)} rows={3} /></FieldGroup>
          <StringArrayEditor label="✓ Points" items={p.features} onChange={(items) => setPred('features', items)} />
          <div className="grid md:grid-cols-2 gap-4">
            <FieldGroup label="Button text"><TextInput value={p.ctaLabel} onChange={(v) => setPred('ctaLabel', v)} /></FieldGroup>
            <FieldGroup label="Button opens"><TextInput value={p.ctaLink} onChange={(v) => setPred('ctaLink', v)} /></FieldGroup>
          </div>
          <h3 className="text-sm font-bold text-[#07133B] pt-2">Predictor card</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <FieldGroup label="Icon"><TextInput value={p.cardIcon} onChange={(v) => setPred('cardIcon', v)} /></FieldGroup>
            <FieldGroup label="Card title"><TextInput value={p.cardTitle} onChange={(v) => setPred('cardTitle', v)} /></FieldGroup>
            <FieldGroup label="Badge"><TextInput value={p.cardBadge} onChange={(v) => setPred('cardBadge', v)} /></FieldGroup>
            <FieldGroup label="Rank field label"><TextInput value={p.rankLabel} onChange={(v) => setPred('rankLabel', v)} /></FieldGroup>
            <FieldGroup label="Rank field example"><TextInput value={p.rankPlaceholder} onChange={(v) => setPred('rankPlaceholder', v)} /></FieldGroup>
            <FieldGroup label="Category field label"><TextInput value={p.categoryLabel} onChange={(v) => setPred('categoryLabel', v)} /></FieldGroup>
            <FieldGroup label="Card button text"><TextInput value={p.cardButtonLabel} onChange={(v) => setPred('cardButtonLabel', v)} /></FieldGroup>
            <FieldGroup label="Card button opens"><TextInput value={p.cardButtonLink} onChange={(v) => setPred('cardButtonLink', v)} /></FieldGroup>
            <FieldGroup label="Small note under card"><TextInput value={p.footnote} onChange={(v) => setPred('footnote', v)} /></FieldGroup>
          </div>
          <StringArrayEditor label="Category options" items={p.categories} onChange={(items) => setPred('categories', items)} />
        </Section>

        {/* 7. Blogs */}
        <Section id="blogs" num={7} title="Blogs" help="Heading of the blog section.">
          <HeaderFields value={data.blogsHeader} onChange={(v) => set('blogsHeader', v)} />
          <ManagedElsewhere href="/admin/blogs" label="Blog posts shown here are written in Blogs." />
        </Section>

        {/* 8. FAQ */}
        <Section id="faq" num={8} title="FAQ" help="Questions on the right, blue admission card on the left.">
          <div className="grid md:grid-cols-2 gap-4">
            <FieldGroup label="Small label above title"><TextInput value={faq.eyebrow} onChange={(v) => setFaq('eyebrow', v)} /></FieldGroup>
            <FieldGroup label="Section title"><TextInput value={faq.title} onChange={(v) => setFaq('title', v)} /></FieldGroup>
            <div className="md:col-span-2"><FieldGroup label="Line below title"><TextInput value={faq.subtitle} onChange={(v) => setFaq('subtitle', v)} /></FieldGroup></div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#07133B] mb-2">Questions</h3>
            <div className="space-y-3">
              {faq.items.map((q, i) => (
                <div key={i} className={itemBox}>
                  <ItemHeader
                    label={`Question ${i + 1}`}
                    onRemove={() => setFaq('items', faq.items.filter((_, j) => j !== i))}
                    onUp={i > 0 ? () => setFaq('items', move(faq.items, i, i - 1)) : undefined}
                    onDown={i < faq.items.length - 1 ? () => setFaq('items', move(faq.items, i, i + 1)) : undefined}
                  />
                  <FieldGroup label="Question"><TextInput value={q.q} onChange={(v) => setFaq('items', replaceAt<HomeFaqItem>(faq.items, i, { ...q, q: v }))} /></FieldGroup>
                  <FieldGroup label="Answer"><TextareaInput value={q.a} onChange={(v) => setFaq('items', replaceAt<HomeFaqItem>(faq.items, i, { ...q, a: v }))} rows={3} /></FieldGroup>
                </div>
              ))}
            </div>
            <button type="button" className={`${addBtn} mt-3`} onClick={() => setFaq('items', [...faq.items, { q: '', a: '' }])}>+ Add question</button>
          </div>

          <div className="rounded-xl border border-[#B8D0FF] p-4 space-y-4">
            <h3 className="text-sm font-bold text-[#07133B]">Blue admission card (left side)</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <FieldGroup label="Yellow tag" hint="Leave empty to hide"><TextInput value={faq.promoBadge} onChange={(v) => setFaq('promoBadge', v)} /></FieldGroup>
              <FieldGroup label="Card title"><TextInput value={faq.promoTitle} onChange={(v) => setFaq('promoTitle', v)} /></FieldGroup>
              <div className="md:col-span-2"><FieldGroup label="Line below title"><TextInput value={faq.promoText} onChange={(v) => setFaq('promoText', v)} /></FieldGroup></div>
            </div>
            <div className="space-y-2">
              {faq.promoPoints.map((pt, i) => {
                const upd = (patch: Partial<HomeFaqPromoPoint>) => setFaq('promoPoints', replaceAt(faq.promoPoints, i, { ...pt, ...patch }));
                return (
                  <div key={i} className="grid grid-cols-[60px_1fr_1.4fr_auto] gap-2 items-end">
                    <FieldGroup label={i === 0 ? 'Icon' : ''}><TextInput value={pt.icon} onChange={(icon) => upd({ icon })} /></FieldGroup>
                    <FieldGroup label={i === 0 ? 'Point' : ''}><TextInput value={pt.title} onChange={(title) => upd({ title })} /></FieldGroup>
                    <FieldGroup label={i === 0 ? 'Small text' : ''}><TextInput value={pt.desc} onChange={(desc) => upd({ desc })} /></FieldGroup>
                    <button type="button" onClick={() => setFaq('promoPoints', faq.promoPoints.filter((_, j) => j !== i))} className="h-10 w-10 rounded-xl text-red-500 hover:bg-red-50 text-lg font-bold">×</button>
                  </div>
                );
              })}
              <button type="button" className={addBtn} onClick={() => setFaq('promoPoints', [...faq.promoPoints, { icon: '✅', title: '', desc: '' }])}>+ Add point</button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <FieldGroup label="White button text"><TextInput value={faq.promoButtonLabel} onChange={(v) => setFaq('promoButtonLabel', v)} /></FieldGroup>
              <FieldGroup label="White button opens"><TextInput value={faq.promoButtonLink} onChange={(v) => setFaq('promoButtonLink', v)} /></FieldGroup>
              <FieldGroup label="Small button 1 text"><TextInput value={faq.primaryLabel} onChange={(v) => setFaq('primaryLabel', v)} /></FieldGroup>
              <FieldGroup label="Small button 1 opens"><TextInput value={faq.primaryLink} onChange={(v) => setFaq('primaryLink', v)} /></FieldGroup>
              <FieldGroup label="Small button 2 text"><TextInput value={faq.secondaryLabel} onChange={(v) => setFaq('secondaryLabel', v)} /></FieldGroup>
              <FieldGroup label="Small button 2 opens"><TextInput value={faq.secondaryLink} onChange={(v) => setFaq('secondaryLink', v)} /></FieldGroup>
              <div className="md:col-span-2"><FieldGroup label="Text before phone number" hint="Phone number itself is set in Footer & Global"><TextInput value={faq.ctaTitle} onChange={(v) => setFaq('ctaTitle', v)} /></FieldGroup></div>
            </div>
          </div>
        </Section>

        {/* 9. Bottom banner */}
        <Section id="bottom" num={9} title="Bottom banner" help="Blue banner just above the footer.">
          <FieldGroup label="Banner title"><TextInput value={p.bannerTitle} onChange={(v) => setPred('bannerTitle', v)} /></FieldGroup>
          <StringArrayEditor label="✓ Points" items={p.bannerFeatures} onChange={(items) => setPred('bannerFeatures', items)} />
          <div className="grid md:grid-cols-2 gap-4">
            <FieldGroup label="Button text"><TextInput value={p.bannerCtaLabel} onChange={(v) => setPred('bannerCtaLabel', v)} /></FieldGroup>
            <FieldGroup label="Button opens"><TextInput value={p.bannerCtaLink} onChange={(v) => setPred('bannerCtaLink', v)} /></FieldGroup>
          </div>
          <ManagedElsewhere href="/admin/footer" label="Navbar, footer, phone number and social links are in Footer & Global." />
        </Section>

        <div className="sticky bottom-0 -mx-1 px-1 py-3 bg-[#F7F9FB]/95 backdrop-blur">
          <FormActions loading={loading} onCancel={() => router.push('/admin/cms')} saveLabel="Save Home Page" />
        </div>
      </form>
    </div>
  );
}

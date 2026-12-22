'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import type { BatchPrice as Batch, CoursePlan as Course } from '@/lib/cards';
import type { CourseCategory } from '@/data/courseCategories';
import { useSiteSettings } from '@/components/SiteSettingsProvider';

/**
 * "Choose your CLATians plan" pricing & courses block for the admission page.
 * Renders the real courses from the database/CMS, enriched with live batch
 * pricing, EMI, and batch counts, with category filter tabs.
 */
const toNum = (v?: string) => {
  const n = Number(String(v ?? '').replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export default function AdmissionPlans({
  courses = [],
  categories = [],
  batches = [],
  onChoose,
  showScholarship = true,
}: {
  courses?: Course[];
  categories?: CourseCategory[];
  batches: Batch[];
  onChoose: (program: string) => void;
  showScholarship?: boolean;
}) {
  const { phone } = useSiteSettings();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [announcement, setAnnouncement] = useState('');

  const categoryMap = useMemo(() => {
    const map = new Map<string, CourseCategory>();
    for (const c of categories) map.set(c.key, c);
    return map;
  }, [categories]);

  const batchesByCourse = useMemo(() => {
    const map = new Map<string, Batch[]>();
    for (const b of batches) {
      if (!b.courseSlug) continue;
      map.set(b.courseSlug, [...(map.get(b.courseSlug) ?? []), b]);
    }
    return map;
  }, [batches]);

  const availableCategories = useMemo(() => {
    const usedKeys = new Set(courses.map((c) => c.category));
    const ordered = categories.filter((cat) => usedKeys.has(cat.key));
    for (const key of usedKeys) {
      if (!categoryMap.has(key)) {
        ordered.push({
          key,
          label: key.charAt(0).toUpperCase() + key.slice(1),
          icon: '📚',
          color: '#0056D2',
          accent: '#0056D2',
          bg: '#E7EEFF',
        });
      }
    }
    return ordered;
  }, [courses, categories, categoryMap]);

  const filteredCourses = useMemo(() => {
    if (activeCategory === 'all') return courses;
    return courses.filter((c) => c.category === activeCategory);
  }, [courses, activeCategory]);

  const updateScrollButtons = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const { scrollLeft, scrollWidth, clientWidth } = track;
    setCanPrev(scrollLeft > 4);
    setCanNext(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [updateScrollButtons, filteredCourses.length, activeCategory]);

  const handleSelectCategory = (key: string) => {
    setActiveCategory(key);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  };

  const slideBy = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = Math.max(300, Math.round(track.clientWidth * 0.7));
    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    setAnnouncement(direction === 1 ? 'Showing next courses' : 'Showing previous courses');
  };

  if (!courses.length) return null;

  return (
    <section id="plans" className="py-10 md:py-16 scroll-mt-16" style={{ background: '#F2F3F8' }}>
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="text-center mb-7 md:mb-9">
          <span
            className="inline-block text-xs font-semibold px-3.5 py-1.5 rounded-full mb-3"
            style={{ background: '#E7EEFF', color: '#0056D2' }}
          >
            Fees &amp; Courses 2026–27
          </span>
          <h2
            className="font-bold leading-tight"
            style={{ color: '#1043E9', fontSize: 'clamp(24px, 3.2vw, 38px)' }}
          >
            Choose your CLATians plan
          </h2>
          <p className="mt-2 mx-auto max-w-xl text-[15px]" style={{ color: '#4B5563' }}>
            Explore our real courses with transparent fees and EMI options. Pick what fits your preparation — a counsellor will help you finalise the right batch.
          </p>
        </div>

        {/* Category Filter Tabs */}
        {availableCategories.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs md:text-sm font-semibold transition cursor-pointer"
              style={
                activeCategory === 'all'
                  ? { background: '#0056D2', color: '#FFFFFF', boxShadow: '0 4px 12px rgba(0,86,210,0.28)' }
                  : { background: '#FFFFFF', color: '#374151', border: '1px solid #DCE4F5' }
              }
            >
              <span>All Courses</span>
              <span
                className="text-[11px] px-1.5 py-0.5 rounded-full"
                style={{
                  background: activeCategory === 'all' ? 'rgba(255,255,255,0.22)' : '#F2F3F8',
                  color: activeCategory === 'all' ? '#FFFFFF' : '#4B5563',
                }}
              >
                {courses.length}
              </span>
            </button>

            {availableCategories.map((cat) => {
              const count = courses.filter((c) => c.category === cat.key).length;
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleSelectCategory(cat.key)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs md:text-sm font-semibold transition cursor-pointer"
                  style={
                    isActive
                      ? { background: '#0056D2', color: '#FFFFFF', boxShadow: '0 4px 12px rgba(0,86,210,0.28)' }
                      : { background: '#FFFFFF', color: '#374151', border: '1px solid #DCE4F5' }
                  }
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                  <span
                    className="text-[11px] px-1.5 py-0.5 rounded-full"
                    style={{
                      background: isActive ? 'rgba(255,255,255,0.22)' : '#F2F3F8',
                      color: isActive ? '#FFFFFF' : '#4B5563',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Courses Horizontal Slider */}
        <div className="relative" aria-roledescription="carousel" aria-label="CLATians courses slider">
          <button
            type="button"
            onClick={() => slideBy(-1)}
            disabled={!canPrev}
            aria-label="Previous courses"
            className={`hidden sm:flex absolute -left-3 md:-left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center shadow-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] ${
              canPrev ? 'opacity-100 hover:scale-105 text-slate-800' : 'opacity-0 pointer-events-none'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div
            ref={trackRef}
            onScroll={updateScrollButtons}
            role="group"
            aria-label="Courses list"
            tabIndex={0}
            className="admission-courses-track flex items-stretch gap-5 overflow-x-auto pb-3 pt-1 px-0.5 scrollbar-none"
          >
            {filteredCourses.map((course, idx) => {
            const cat = categoryMap.get(course.category);
            const courseBatches = batchesByCourse.get(course.slug) ?? [];
            const pricedBatches = courseBatches
              .map((b) => ({ b, fee: toNum(b.fee) }))
              .filter((x): x is { b: Batch; fee: number } => x.fee !== null)
              .sort((a, z) => a.fee - z.fee);

            const cheapestBatch = pricedBatches[0];
            const courseFeeNum = toNum(course.fee);
            const displayFee = cheapestBatch ? inr(cheapestBatch.fee) : courseFeeNum ? inr(courseFeeNum) : '';
            const originalFeeNum = cheapestBatch ? toNum(cheapestBatch.b.originalFee) : null;
            const currentFeeNum = cheapestBatch?.fee ?? courseFeeNum ?? 0;
            const save =
              originalFeeNum && currentFeeNum > 0 && originalFeeNum > currentFeeNum
                ? Math.round((1 - currentFeeNum / originalFeeNum) * 100)
                : 0;

            const batchEmis = courseBatches
              .filter((b) => /month/i.test(b.emi))
              .map((b) => toNum(b.emi))
              .filter((n): n is number => n !== null);
            const displayEmi = batchEmis.length
              ? `${inr(Math.min(...batchEmis))}/month`
              : /month/i.test(course.emi ?? '') ? course.emi : '';
            const emiOnRequest = courseBatches.some((b) => /ask/i.test(b.emi ?? ''));

            const isFeatured = course.slug === 'clat' || (activeCategory === 'all' && idx === 0);
            const accentColor = course.color || cat?.accent || '#0056D2';
            const iconBg = course.bg || cat?.bg || '#E7EEFF';
            const features = (course.features ?? []).filter((f) => f.trim()).slice(0, 4);

            return (
              <div
                key={course.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={course.title}
                className={`relative snap-start flex flex-col rounded-[14px] bg-white overflow-hidden transition hover:-translate-y-1 ${
                  filteredCourses.length <= 3
                    ? 'flex-shrink-0 w-[290px] sm:w-[310px] lg:flex-1 lg:w-auto lg:min-w-[290px]'
                    : 'flex-shrink-0 w-[290px] sm:w-[310px]'
                }`}
                style={
                  isFeatured
                    ? { border: '2px solid #0056D2', boxShadow: '0 12px 28px rgba(36,88,206,0.22)' }
                    : { border: '1px solid #E5E9F2', boxShadow: '0 2px 8px rgba(99,99,99,0.12)' }
                }
              >
                {/* Category / Featured strip */}
                <div
                  className="px-5 py-2 text-center text-xs font-semibold flex items-center justify-center gap-1.5"
                  style={
                    isFeatured
                      ? { background: 'linear-gradient(90deg,#0047B3,#0056D2,#3FA9F5)', color: 'white' }
                      : { background: iconBg, color: accentColor }
                  }
                >
                  <span>{cat?.icon ?? course.icon}</span>
                  <span>{isFeatured ? `Flagship · ${cat?.label ?? 'Course'}` : cat?.label ?? course.category}</span>
                </div>

                <div className="px-5 pt-5 pb-5 flex-1 flex flex-col">
                  {/* Title & Tagline */}
                  <div className="flex items-start gap-3">
                    <span
                      className="w-11 h-11 rounded-full flex items-center justify-center text-2xl flex-shrink-0"
                      style={{ background: iconBg }}
                    >
                      {course.icon}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-bold text-[17px] leading-snug" style={{ color: '#111827' }}>
                        {course.title}
                      </h3>
                      <p className="text-xs line-clamp-3 mt-0.5" style={{ color: '#6B7280' }}>
                        {course.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mt-5">
                    <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: '#6B7280' }}>
                      {courseBatches.length > 1 && cheapestBatch ? 'Starting at' : 'Course Fee'}
                    </div>
                    <div className="flex items-end gap-2 flex-wrap">
                      <span className={`${displayFee ? 'text-[28px]' : 'text-xl'} font-bold leading-none`} style={{ color: '#111827' }}>
                        {displayFee || 'Ask for fee'}
                      </span>
                      {originalFeeNum && originalFeeNum > currentFeeNum && (
                        <span className="text-sm line-through mb-0.5" style={{ color: '#9CA3AF' }}>
                          {inr(originalFeeNum)}
                        </span>
                      )}
                      {save > 0 && (
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded mb-1"
                          style={{ background: '#CAF4DE', color: '#0F7A4E' }}
                        >
                          Save {save}%
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-xs" style={{ color: '#4B5563' }}>
                      {displayEmi ? (
                        <>
                          EMI from <span className="font-semibold" style={{ color: '#0056D2' }}>{displayEmi}</span>
                        </>
                      ) : (
                        emiOnRequest ? 'EMI available on request' : displayFee ? 'One-time payment' : 'Call us for fee and dates'
                      )}
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="mt-5 pt-4 space-y-2.5 flex-1" style={{ borderTop: '1px dashed #DCE4F5' }}>
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-[13px] leading-snug" style={{ color: '#374151' }}>
                        <span
                          className="mt-0.5 w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white"
                          style={{ background: '#0056D2' }}
                        >
                          ✓
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                    {/* No features written yet: show the batches themselves. */}
                    {!features.length && courseBatches.slice(0, 4).map((b) => {
                      const fee = toNum(b.fee);
                      return (
                        <li key={b.slug}>
                          <Link href={`/courses/${course.slug}/${b.slug}`} className="block text-[13px] leading-snug hover:underline" style={{ color: '#374151' }}>
                            <span className="font-semibold">{b.name}</span>
                            <span className="block text-xs mt-0.5" style={{ color: '#6B7280' }}>
                              {[b.startDate && `Starts: ${b.startDate}`, fee && inr(fee)].filter(Boolean).join(' · ')}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                    {!features.length && !courseBatches.length && (
                      <li className="text-[13px] leading-snug" style={{ color: '#6B7280' }}>No batch is listed yet. Contact us for the next batch.</li>
                    )}
                  </ul>

                  {/* Course Meta */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {course.duration && (
                      <span className="text-[11px] font-medium px-2 py-1 rounded" style={{ background: '#F2F3F8', color: '#374151' }}>
                        ⏱️ {course.duration}
                      </span>
                    )}
                    {course.mode && (
                      <span className="text-[11px] font-medium px-2 py-1 rounded" style={{ background: '#F2F3F8', color: '#374151' }}>
                        📍 {course.mode}
                      </span>
                    )}
                    {courseBatches.length > 0 && (
                      <span className="text-[11px] font-medium px-2 py-1 rounded" style={{ background: '#E7EEFF', color: '#0056D2' }}>
                        🎓 {courseBatches.length} {courseBatches.length === 1 ? 'batch' : 'batches'}
                      </span>
                    )}
                  </div>

                  {/* CTAs */}
                  <button
                    type="button"
                    onClick={() => onChoose(course.category)}
                    className="mt-5 w-full py-3 rounded-lg text-sm font-semibold transition hover:-translate-y-0.5 cursor-pointer"
                    style={
                      isFeatured
                        ? { background: '#0056D2', color: 'white', boxShadow: '0 7px 16px rgba(36,88,206,0.3)' }
                        : { background: '#E7EEFF', color: '#0056D2' }
                    }
                  >
                    Enroll now →
                  </button>
                  <Link
                    href={`/courses/${course.slug}`}
                    className="mt-2.5 block text-center text-xs font-medium hover:underline"
                    style={{ color: '#0056D2' }}
                  >
                    View course details →
                  </Link>
                </div>
              </div>
            );
          })}
          </div>

          <button
            type="button"
            onClick={() => slideBy(1)}
            disabled={!canNext}
            aria-label="Next courses"
            className={`hidden sm:flex absolute -right-3 md:-right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center shadow-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] ${
              canNext ? 'opacity-100 hover:scale-105 text-slate-800' : 'opacity-0 pointer-events-none'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <p className="sr-only" role="status" aria-live="polite">
            {announcement}
          </p>
        </div>

        <style jsx>{`
          .admission-courses-track {
            scroll-snap-type: x proximity;
            overscroll-behavior-x: contain;
            touch-action: manipulation;
          }
        `}</style>

        {/* Assurance strip */}
        <div
          className="mt-8 rounded-[12px] bg-white px-5 py-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[13px]"
          style={{ border: '1px solid #E5E9F2', color: '#374151' }}
        >
          <span>
            ✅ <b>Free counselling</b> before you pay
          </span>
          <span>
            💳 <b>EMI</b> on long-term batches
          </span>
          {showScholarship && (
            <span>
              🎓 Up to <b>100% scholarship</b> via CSAT
            </span>
          )}
          {phone && (
            <span>
              📞 Questions? Call{' '}
              <a href={`tel:${phone}`} className="font-semibold" style={{ color: '#0056D2' }}>
                {phone}
              </a>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

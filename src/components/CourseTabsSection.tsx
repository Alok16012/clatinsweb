'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { batches as staticBatches, type Batch } from '@/data/batches';
import { courses as staticCourses, type Course } from '@/data/courses';

type CatKey = 'offline' | 'online' | 'mentorship' | 'mock';

const tabs: { key: CatKey; label: string; subtitle: string; icon: string }[] = [
  { key: 'offline', label: 'Offline Course', subtitle: 'Classroom Coaching', icon: '🏫' },
  { key: 'online', label: 'Online Course', subtitle: 'Live Interactive', icon: '💻' },
  { key: 'mentorship', label: 'Mentorship', subtitle: '1-on-1 Guidance', icon: '🎯' },
  { key: 'mock', label: 'Mock Tests', subtitle: 'CLAT & AILET Mocks', icon: '📝' },
];

const badgeStyles: Record<string, { bg: string; color: string }> = {
  'Target Batch': { bg: '#DCFCE7', color: '#15803D' },
  'Foundation Batch': { bg: '#DBEAFE', color: '#1D4ED8' },
  'Dream Batch': { bg: '#EDE9FE', color: '#6D28D9' },
  'Crash Course': { bg: '#FFEDD5', color: '#C2410C' },
  'Starter Pack': { bg: '#DCFCE7', color: '#15803D' },
  'Pro Pack': { bg: '#DBEAFE', color: '#1D4ED8' },
  'Ultimate Pack': { bg: '#FEF3C7', color: '#B45309' },
};

const iconBgByCategory: Record<string, string> = {
  offline: '#E7EEFF',
  online: '#ECFDF5',
  mentorship: '#F3E8FF',
  mock: '#FFF7ED',
};

interface SliderCardItem {
  id: string;
  href: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  icon: string;
  iconBg: string;
  title: string;
  meta: string;
  fee: string;
  ctaLabel: string;
}

function mapBatchesToCards(batchList: Batch[], courseList: Course[]): SliderCardItem[] {
  return batchList.map((batch) => {
    const course = courseList.find((c) => c.slug === batch.courseSlug);
    const style = badgeStyles[batch.batchType] ?? { bg: '#E7EEFF', color: '#0056D2' };
    const badgeText =
      batch.status === 'filling-fast'
        ? `🔥 ${batch.batchType}`
        : batch.status === 'upcoming'
        ? `⚡ ${batch.batchType}`
        : batch.batchType;

    return {
      id: batch.slug,
      href: `/courses/${batch.courseSlug}/${batch.slug}`,
      badgeText,
      badgeBg: style.bg,
      badgeColor: style.color,
      icon: course?.icon ?? '📚',
      iconBg: course?.bg ?? iconBgByCategory[batch.category] ?? '#E7EEFF',
      title: batch.name,
      meta: `${batch.startDate} · ${batch.language}`,
      fee: batch.fee,
      ctaLabel: 'Enroll Now →',
    };
  });
}

function mapCoursesToCards(courseList: Course[]): SliderCardItem[] {
  return courseList.map((course) => ({
    id: course.slug,
    href: `/courses/${course.slug}`,
    badgeText: `✦ ${course.mode}`,
    badgeBg: '#E7EEFF',
    badgeColor: '#0056D2',
    icon: course.icon || '📚',
    iconBg: course.bg || '#E7EEFF',
    title: course.title,
    meta: course.duration,
    fee: course.fee,
    ctaLabel: 'Explore Course →',
  }));
}

function CourseSliderCard({ item }: { item: SliderCardItem }) {
  return (
    <a
      href={item.href}
      role="group"
      aria-roledescription="slide"
      aria-label={item.title}
      className="group flex-shrink-0 w-[210px] sm:w-[222px] snap-start bg-white rounded-2xl border border-slate-200/90 p-3.5 pt-0 flex flex-col items-center text-center transition-all duration-200 hover:-translate-y-1 hover:border-[#0056D2] hover:shadow-lg"
      style={{ boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)' }}
    >
      {/* Top Centered Badge */}
      <span
        className="inline-block text-[10px] font-bold px-3 py-1 rounded-b-xl mb-3 max-w-full truncate"
        style={{ background: item.badgeBg, color: item.badgeColor }}
      >
        {item.badgeText}
      </span>

      {/* Center Icon Box */}
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-3 transition-transform duration-200 group-hover:scale-105"
        style={{ background: item.iconBg }}
      >
        {item.icon}
      </div>

      {/* Title */}
      <h3
        className="font-bold text-[13px] leading-snug line-clamp-2 min-h-[2.4rem] mb-1 group-hover:text-[#0056D2] transition-colors"
        style={{ color: '#07133B' }}
      >
        {item.title}
      </h3>

      {/* Meta + Fee */}
      <p className="text-[11px] text-slate-500 truncate w-full mb-1">{item.meta}</p>
      <p className="text-xs font-bold mb-3" style={{ color: '#07133B' }}>
        {item.fee}
      </p>

      {/* Bottom Pill Button */}
      <span
        className="mt-auto w-full py-2 px-3 rounded-lg text-xs font-semibold text-white transition group-hover:brightness-110"
        style={{ background: '#0056D2' }}
      >
        {item.ctaLabel}
      </span>
    </a>
  );
}

export default function CourseTabsSection() {
  const [activeTab, setActiveTab] = useState<CatKey>('offline');
  const [selectedCourseSlug, setSelectedCourseSlug] = useState<string>('all');
  const [courses, setCourses] = useState<Course[]>(staticCourses);
  const [batches, setBatches] = useState<Batch[]>(staticBatches);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    fetch('/api/courses')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setCourses(data);
      })
      .catch(() => {});
    fetch('/api/batches')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setBatches(data);
      })
      .catch(() => {});
  }, []);

  const handleSelectTab = (key: CatKey) => {
    setActiveTab(key);
    setSelectedCourseSlug('all');
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  };

  const categoryCourses = courses.filter((c) => c.category === activeTab);
  const categoryBatches = batches.filter((b) => {
    if (selectedCourseSlug !== 'all') return b.courseSlug === selectedCourseSlug;
    return b.category === activeTab || categoryCourses.some((c) => c.slug === b.courseSlug);
  });

  const cards: SliderCardItem[] =
    categoryBatches.length > 0
      ? mapBatchesToCards(categoryBatches, courses)
      : mapCoursesToCards(categoryCourses);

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
  }, [updateScrollButtons, cards.length, activeTab, selectedCourseSlug]);

  const slideBy = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = Math.max(230, Math.round(track.clientWidth * 0.7));
    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    setAnnouncement(direction === 1 ? 'Showing next courses' : 'Showing previous courses');
  };

  return (
    <div aria-roledescription="carousel" aria-label="Courses and batches slider">
      <div className="flex flex-col md:flex-row gap-5 md:gap-6 items-stretch md:items-start">
        {/* ── Left Sidebar (Desktop) / Horizontal Pills (Mobile) ── */}
        <div className="md:w-64 lg:w-72 flex-shrink-0">
          {/* Mobile horizontal category pills */}
          <div className="flex md:hidden items-center gap-2 overflow-x-auto scrollbar-none px-4 pb-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleSelectTab(tab.key)}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer"
                  style={
                    isActive
                      ? { background: '#0056D2', color: '#FFFFFF', boxShadow: '0 2px 8px rgba(0,86,210,0.25)' }
                      : { background: '#FFFFFF', color: '#111827', border: '1px solid #E5E9F2' }
                  }
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop vertical category sidebar (CollegeVidya style) */}
          <div
            className="hidden md:flex flex-col gap-1.5 bg-white rounded-2xl p-2.5 border border-slate-200/80"
            style={{ boxShadow: '0 2px 12px rgba(15, 23, 42, 0.05)' }}
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleSelectTab(tab.key)}
                  className={`w-full text-left px-4 py-3 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isActive ? '' : 'hover:bg-slate-50'
                  }`}
                  style={
                    isActive
                      ? { background: '#0056D2', color: '#FFFFFF' }
                      : { background: 'transparent', color: '#111827' }
                  }
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm leading-tight truncate">{tab.label}</div>
                    <span
                      className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1"
                      style={
                        isActive
                          ? { background: '#FFFFFF', color: '#0056D2' }
                          : { background: '#F1F5F9', color: '#64748B' }
                      }
                    >
                      {tab.subtitle}
                    </span>
                  </div>
                  <span className="text-lg flex-shrink-0">{tab.icon}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right Panel: Sub-filter pills + Horizontal Card Slider ── */}
        <div className="flex-1 min-w-0 px-4 md:px-0">
          {/* Course filter chips when a category has multiple courses */}
          {categoryCourses.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none mb-3.5 pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCourseSlug('all')}
                className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer"
                style={
                  selectedCourseSlug === 'all'
                    ? { background: '#E7EEFF', color: '#0056D2', border: '1px solid #B8D0FF' }
                    : { background: '#FFFFFF', color: '#4B5563', border: '1px solid #E5E9F2' }
                }
              >
                All {tabs.find((t) => t.key === activeTab)?.label}s
              </button>
              {categoryCourses.map((c) => {
                const isSelected = selectedCourseSlug === c.slug;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setSelectedCourseSlug(c.slug)}
                    className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer"
                    style={
                      isSelected
                        ? { background: '#E7EEFF', color: '#0056D2', border: '1px solid #B8D0FF' }
                        : { background: '#FFFFFF', color: '#4B5563', border: '1px solid #E5E9F2' }
                    }
                  >
                    {c.icon} {c.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Horizontal Slider */}
          {cards.length === 0 ? (
            <div
              className="text-center py-14 rounded-2xl bg-white"
              style={{ border: '1.5px dashed #E5E9F2' }}
            >
              <div className="text-4xl mb-2">📚</div>
              <p className="font-semibold text-sm text-slate-500">Courses coming soon</p>
            </div>
          ) : (
            <div className="relative">
              {/* Left Arrow */}
              <button
                type="button"
                onClick={() => slideBy(-1)}
                disabled={!canPrev}
                aria-label="Previous courses"
                className={`hidden sm:flex absolute -left-3 md:-left-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] ${
                  canPrev ? 'opacity-100 hover:scale-105 text-slate-800' : 'opacity-0 pointer-events-none'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              {/* Scroll-snap Track */}
              <div
                ref={trackRef}
                onScroll={updateScrollButtons}
                role="group"
                aria-label="Courses slider"
                tabIndex={0}
                className="courses-slider-track flex items-stretch gap-4 overflow-x-auto pb-2 pt-1 px-0.5 scrollbar-none"
              >
                {cards.map((item) => (
                  <CourseSliderCard key={item.id} item={item} />
                ))}
              </div>

              {/* Right Arrow */}
              <button
                type="button"
                onClick={() => slideBy(1)}
                disabled={!canNext}
                aria-label="Next courses"
                className={`hidden sm:flex absolute -right-3 md:-right-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] ${
                  canNext ? 'opacity-100 hover:scale-105 text-slate-800' : 'opacity-0 pointer-events-none'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}

          {/* View All CTA */}
          <div className="mt-4 flex justify-center md:justify-start">
            <a
              href={`/courses?cat=${activeTab}`}
              className="inline-flex items-center gap-1.5 text-xs md:text-sm font-bold px-4 py-2 rounded-xl border transition-colors hover:bg-[#E7EEFF]"
              style={{ color: '#0056D2', borderColor: '#B8D0FF', background: '#FFFFFF' }}
            >
              View All {tabs.find((t) => t.key === activeTab)?.label}s →
            </a>
          </div>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <style jsx>{`
        .courses-slider-track {
          scroll-snap-type: x proximity;
          overscroll-behavior-x: contain;
          touch-action: manipulation;
        }
      `}</style>
    </div>
  );
}

'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { facultyMembers as defaultFaculty, type FacultyMember } from '@/data/faculty';
import { defaultHomeContent, type HomeSectionHeader } from '@/data/homeContent';

/**
 * Compact horizontal faculty slider sitting directly below the Hero section.
 * Displays a bold headline, subtitle, "Meet Our Faculty" CTA button, and
 * a scrollable horizontal slider of faculty avatars with prev/next controls.
 */
export default function FacultyStrip({ faculty, header = defaultHomeContent.facultyStrip }: { faculty: FacultyMember[]; header?: HomeSectionHeader }) {
  // Ensure at least the default 8 teachers are available to slide through
  const seen = new Set(faculty.map((f) => f.slug));
  const merged =
    faculty.length >= 6
      ? faculty
      : [...faculty, ...defaultFaculty.filter((f) => !seen.has(f.slug))];

  const people = merged.slice(0, 10);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [announcement, setAnnouncement] = useState('');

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
  }, [updateScrollButtons, people.length]);

  const slideBy = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = Math.max(220, Math.round(track.clientWidth * 0.65));
    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    setAnnouncement(direction === 1 ? 'Showing next teachers' : 'Showing previous teachers');
  };

  if (!people.length) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Our Faculty"
      className="bg-white border-b border-slate-100 py-7 md:py-9"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        {/* Top Row: Heading + CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-7">
          <div>
            <h2
              className="font-bold leading-snug"
              style={{ color: '#0056D2', fontSize: 'clamp(20px, 2.4vw, 28px)' }}
            >
              {header.title}
            </h2>
            {header.subtitle && (
              <p className="mt-1 text-sm md:text-[15px]" style={{ color: '#4B5563' }}>
                {header.subtitle}
              </p>
            )}
          </div>

          <Link
            href={header.linkHref || '/faculty'}
            className="inline-flex items-center justify-center flex-shrink-0 px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition hover:brightness-110 shadow-sm self-start sm:self-auto"
            style={{ background: '#0056D2' }}
          >
            {header.linkLabel}
          </Link>
        </div>

        {/* Bottom Row: Horizontal Faculty Slider */}
        <div className="relative">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => slideBy(-1)}
            disabled={!canPrev}
            aria-label="Previous teachers"
            className={`hidden sm:flex absolute -left-3 md:-left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-slate-200 items-center justify-center shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] ${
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
            aria-label="Faculty members slider"
            tabIndex={0}
            className="faculty-slider-track flex items-center gap-4 md:gap-6 overflow-x-auto pb-1 scrollbar-none px-1"
          >
            {people.map((f, idx) => {
              const color = f.color || '#0056D2';
              return (
                <Link
                  key={f.slug}
                  href={`/faculty/${f.slug}`}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${idx + 1} of ${people.length}: ${f.name}`}
                  className="group flex items-center gap-3 flex-shrink-0 w-[190px] md:w-[205px] snap-start transition hover:opacity-90 py-1"
                >
                  <span
                    className="relative w-12 h-12 rounded-full overflow-hidden flex items-center justify-center text-sm font-bold text-white flex-shrink-0 transition-transform group-hover:scale-105"
                    style={{
                      background: color,
                      border: '2px solid #E5E9F2',
                      boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
                    }}
                  >
                    {f.avatar}
                    {f.photo && (
                      <img
                        src={f.photo}
                        alt={f.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                  </span>

                  <div className="min-w-0">
                    <div
                      className="text-sm font-bold leading-tight truncate group-hover:text-[#0056D2] transition-colors"
                      style={{ color: '#111827' }}
                    >
                      {f.name}
                    </div>
                    <div className="text-xs leading-tight mt-0.5 truncate" style={{ color: '#6B7280' }}>
                      {f.designation}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => slideBy(1)}
            disabled={!canNext}
            aria-label="Next teachers"
            className={`hidden sm:flex absolute -right-3 md:-right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-slate-200 items-center justify-center shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] ${
              canNext ? 'opacity-100 hover:scale-105 text-slate-800' : 'opacity-0 pointer-events-none'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </div>

      <style jsx>{`
        .faculty-slider-track {
          scroll-snap-type: x proximity;
          overscroll-behavior-x: contain;
          touch-action: manipulation;
        }
      `}</style>
    </section>
  );
}

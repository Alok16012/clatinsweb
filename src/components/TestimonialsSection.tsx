'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { defaultHomeContent, type HomeTestimonial, type HomeTestimonialsContent } from '@/data/homeContent';

function TestiCard({ t }: { t: HomeTestimonial }) {
  return (
    <article
      role="group"
      aria-roledescription="slide"
      aria-label={`${t.name} — ${t.rank}`}
      className="testi-card snap-start flex flex-col justify-between flex-shrink-0 bg-white relative overflow-hidden"
      style={{
        ['--accent' as string]: t.color,
      }}
    >
      {/* Accent top bar */}
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ background: `linear-gradient(90deg, ${t.color}, ${t.color}99)` }}
      />

      <div>
        {/* Top row: Quote mark + College badge */}
        <div className="flex items-start justify-between gap-2 mb-2.5 pt-1">
          <span
            aria-hidden="true"
            style={{
              color: t.color,
              fontSize: '34px',
              fontWeight: 700,
              lineHeight: 0.9,
              fontFamily: 'Georgia, serif',
            }}
          >
            &ldquo;
          </span>
          <span
            className="text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap"
            style={{ background: `${t.color}15`, color: t.color }}
          >
            {t.college}
          </span>
        </div>

        {/* Stars */}
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="text-amber-500 text-xs tracking-wider" aria-label={`${t.stars} out of 5 stars`}>
            {'★'.repeat(t.stars)}
          </span>
        </div>

        {/* Quote */}
        <p className="text-[13px] leading-relaxed text-slate-700 mb-4">{t.quote}</p>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-3 border-t border-slate-100 pt-3 mt-auto">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-sm"
          style={{ background: `linear-gradient(135deg, ${t.color}, ${t.color}cc)` }}
        >
          {t.avatar}
        </div>
        <div className="min-w-0">
          <div className="text-[#07133B] font-bold text-[13px] truncate">{t.name}</div>
          <div className="font-bold text-[11px] truncate" style={{ color: t.color }}>
            {t.rank} · {t.year}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function TestimonialsSection({
  content = defaultHomeContent.testimonials,
}: {
  content?: HomeTestimonialsContent;
}) {
  const testimonials = content.testimonials?.length
    ? content.testimonials
    : defaultHomeContent.testimonials.testimonials;
  const badges = content.badges?.length ? content.badges : defaultHomeContent.testimonials.badges;
  const statsBar = content.statsBar?.length ? content.statsBar : defaultHomeContent.testimonials.statsBar;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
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
  }, [updateScrollButtons, testimonials.length]);

  const slideBy = useCallback((direction: -1 | 1, loop = false) => {
    const track = trackRef.current;
    if (!track) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';
    const step = Math.max(300, Math.round(track.clientWidth * 0.7));

    if (loop && direction === 1 && track.scrollLeft + track.clientWidth >= track.scrollWidth - 8) {
      track.scrollTo({ left: 0, behavior });
      return;
    }

    track.scrollBy({ left: direction * step, behavior });
    if (!loop) {
      setAnnouncement(direction === 1 ? 'Showing next testimonials' : 'Showing previous testimonials');
    }
  }, []);

  useEffect(() => {
    if (userPaused || hoverPaused) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      slideBy(1, true);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [userPaused, hoverPaused, slideBy]);

  return (
    <>
      <style>{`
        .testi-slider-track {
          scroll-snap-type: x proximity;
          overscroll-behavior-x: contain;
          touch-action: manipulation;
        }
        .testi-card {
          width: 286px;
          min-height: 236px;
          border-radius: 18px;
          padding: 20px;
          border: 1.5px solid rgba(255, 255, 255, 0.9);
          box-shadow: 0 8px 24px rgba(3, 10, 36, 0.22);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        @media (min-width: 768px) {
          .testi-card {
            width: 316px;
          }
        }
        .testi-card:hover {
          transform: translateY(-4px);
          border-color: var(--accent, #FFC531);
          box-shadow: 0 14px 34px rgba(3, 10, 36, 0.34);
        }
      `}</style>

      <section
        aria-roledescription="carousel"
        aria-label="Student testimonials"
        className="relative overflow-hidden py-12 md:py-16"
        style={{ background: 'linear-gradient(135deg, #07133B 0%, #0B2A80 100%)' }}
      >
        {/* Subtle ambient background glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] h-[260px] rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2563EB 0%, transparent 70%)' }}
        />

        {/* Header */}
        <div className="relative max-w-7xl mx-auto px-4 md:px-10 text-center mb-8 md:mb-10">
          <div
            className="inline-flex items-center gap-2 mb-3 px-3.5 py-1.5 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: '#FFC531' }} />
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: '#FFC531' }}
            >
              {content.eyebrow}
            </span>
          </div>

          <h2
            className="text-white font-bold leading-tight mb-2.5"
            style={{ fontSize: 'clamp(26px, 3.2vw, 42px)' }}
          >
            {content.titleLine1}{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #FFC531, #FFE082)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {content.titleLine2}
            </span>
          </h2>

          <p className="text-slate-300/80 text-sm md:text-[15px] max-w-xl mx-auto mb-6">
            {content.subtitle}
          </p>

          {/* Rank badges + Pause/Play control */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {badges.map((b) => (
              <div
                key={b.label}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold shadow-sm"
                style={{
                  background: b.bg,
                  color: b.color,
                }}
              >
                <span>{b.icon}</span>
                <span>{b.label}</span>
                <span className="opacity-50">·</span>
                <span>{b.count}</span>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? 'Resume testimonials auto-slide' : 'Pause testimonials auto-slide'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-white/90 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC531]"
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              {userPaused ? (
                <>
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  <span>Play</span>
                </>
              ) : (
                <>
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                  </svg>
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Interactive Horizontal Slider */}
        <div
          className="relative max-w-7xl mx-auto px-4 md:px-10"
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
          onFocusCapture={() => setHoverPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setHoverPaused(false);
            }
          }}
        >
          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => slideBy(-1)}
            disabled={!canPrev}
            aria-label="Previous testimonials"
            className={`hidden sm:flex absolute left-1 md:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-[#07133B] items-center justify-center shadow-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC531] ${
              canPrev ? 'opacity-95 hover:scale-105' : 'opacity-0 pointer-events-none'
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
            aria-label="Student testimonials slider"
            tabIndex={0}
            className="testi-slider-track flex items-stretch gap-4 overflow-x-auto pb-2 pt-1 scrollbar-none"
          >
            {testimonials.map((t, i) => (
              <TestiCard key={`${t.name}-${i}`} t={t} />
            ))}
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => slideBy(1)}
            disabled={!canNext}
            aria-label="Next testimonials"
            className={`hidden sm:flex absolute right-1 md:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-[#07133B] items-center justify-center shadow-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC531] ${
              canNext ? 'opacity-95 hover:scale-105' : 'opacity-0 pointer-events-none'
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

        {/* Bottom Stats Bar */}
        <div className="max-w-5xl mx-auto px-4 md:px-10 mt-9">
          <div
            className="rounded-2xl px-6 py-4 flex flex-wrap justify-center items-center gap-x-6 gap-y-2"
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              backdropFilter: 'blur(8px)',
            }}
          >
            {statsBar.map((stat, i, arr) => (
              <div key={stat} className="flex items-center gap-6">
                <span className="text-white font-bold text-sm">{stat}</span>
                {i < arr.length - 1 && (
                  <span aria-hidden="true" className="hidden sm:inline text-[#FFC531]/60 text-base">
                    •
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

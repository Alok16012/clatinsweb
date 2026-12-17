'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { defaultHomeContent, type HomeTestimonial, type HomeTestimonialsContent } from '@/data/homeContent';

function TestiCard({ t, fallbackPhoto }: { t: HomeTestimonial; fallbackPhoto?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const photoSrc = t.photo || fallbackPhoto;
  const showPhoto = Boolean(photoSrc) && !imgFailed;

  return (
    <article
      role="group"
      aria-roledescription="slide"
      aria-label={`${t.name} — ${t.rank}`}
      className="testi-card flex flex-col flex-shrink-0 bg-white relative overflow-hidden"
      style={{
        ['--accent' as string]: t.color,
      }}
    >
      {/* Top Visual / Student Photo Frame */}
      <div
        className="relative h-40 w-full overflow-hidden flex items-center justify-center"
        style={{
          background: `linear-gradient(135deg, ${t.color} 0%, #07133B 100%)`,
        }}
      >
        {/* Decorative ambient circles when using portrait avatar fallback */}
        <div
          aria-hidden="true"
          className="absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-20"
          style={{ background: '#FFFFFF' }}
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-10 -left-8 w-32 h-32 rounded-full opacity-15"
          style={{ background: '#FFC531' }}
        />

        {showPhoto ? (
          <img
            src={photoSrc}
            alt={t.name}
            className="w-full h-full object-cover object-top"
            draggable={false}
            onError={() => setImgFailed(true)}
          />
        ) : (
          /* Clean Portrait Frame Fallback */
          <div className="relative z-10 flex flex-col items-center justify-center pb-4">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-lg border-2 border-white/60"
              style={{
                background: `linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.08))`,
                backdropFilter: 'blur(6px)',
              }}
            >
              {t.avatar}
            </div>
          </div>
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-sm"
            style={{ background: '#FFC531', color: '#07133B' }}
          >
            {t.rank}
          </span>
          <span
            className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/95 shadow-sm truncate max-w-[140px]"
            style={{ color: '#07133B' }}
          >
            {t.college}
          </span>
        </div>

        {/* Bottom Gradient Overlay with Student Name */}
        <div
          className="absolute inset-x-0 bottom-0 z-10 px-4 pt-6 pb-2.5 flex items-end justify-between"
          style={{ background: 'linear-gradient(to top, rgba(4,11,38,0.88) 0%, rgba(4,11,38,0) 100%)' }}
        >
          <div className="min-w-0">
            <div className="text-white font-bold text-sm leading-tight truncate">{t.name}</div>
            <div className="text-white/80 text-[11px] font-medium">{t.year}</div>
          </div>
          <span className="text-amber-400 text-xs tracking-wider flex-shrink-0" aria-label={`${t.stars} out of 5 stars`}>
            {'★'.repeat(t.stars)}
          </span>
        </div>
      </div>

      {/* Bottom Quote Box */}
      <div className="p-4 flex flex-col flex-1 justify-between bg-white">
        <div>
          <span
            aria-hidden="true"
            className="block leading-none mb-1"
            style={{
              color: t.color,
              fontSize: '28px',
              fontWeight: 700,
              fontFamily: 'Georgia, serif',
            }}
          >
            &ldquo;
          </span>
          <p className="text-[13px] leading-relaxed text-slate-700 line-clamp-4">
            {t.quote}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold">
          <span style={{ color: t.color }}>Verified NLU Selection</span>
          <span className="text-slate-400">CLATians</span>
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

  // Duplicate list once for seamless continuous single-track loop
  const trackItems = [...testimonials, ...testimonials];

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Continuous smooth side-to-side auto-glide ("ek hi slider idhar se udhar jaate rahe")
  useEffect(() => {
    const track = trackRef.current;
    if (!track || userPaused || hoverPaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId: number;
    let lastTime = performance.now();
    const speedPxPerSec = 42; // smooth gentle glide

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > 0) {
        track.scrollLeft += speedPxPerSec * dt;
        if (track.scrollLeft >= halfWidth) {
          track.scrollLeft -= halfWidth;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [userPaused, hoverPaused, testimonials.length]);

  const slideBy = useCallback((direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const halfWidth = track.scrollWidth / 2;
    const step = 320;

    if (direction === -1 && track.scrollLeft < step && halfWidth > 0) {
      track.scrollLeft += halfWidth;
    }

    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    setAnnouncement(direction === 1 ? 'Showing next testimonials' : 'Showing previous testimonials');
  }, []);

  return (
    <>
      <style>{`
        .testi-slider-track {
          overscroll-behavior-x: contain;
          touch-action: manipulation;
        }
        .testi-card {
          width: 280px;
          min-height: 332px;
          border-radius: 18px;
          border: 1.5px solid rgba(255, 255, 255, 0.92);
          box-shadow: 0 10px 26px rgba(3, 10, 36, 0.24);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        @media (min-width: 768px) {
          .testi-card {
            width: 304px;
          }
        }
        .testi-card:hover {
          transform: translateY(-4px);
          border-color: var(--accent, #FFC531);
          box-shadow: 0 16px 36px rgba(3, 10, 36, 0.36);
        }
      `}</style>

      <section
        aria-roledescription="carousel"
        aria-label="Student testimonials"
        className="relative overflow-hidden py-12 md:py-16"
        style={{ background: 'linear-gradient(135deg, #07133B 0%, #0B2A80 100%)' }}
      >
        {/* Subtle ambient background glow */}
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
              aria-label={userPaused ? 'Resume testimonials slider' : 'Pause testimonials slider'}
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

        {/* Single Continuous Moving Horizontal Slider */}
        <div
          className="relative w-full"
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
          onFocusCapture={() => setHoverPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setHoverPaused(false);
            }
          }}
          onTouchStart={() => setHoverPaused(true)}
          onTouchEnd={() => setHoverPaused(false)}
        >
          {/* Edge fades */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-y-0 left-0 w-16 z-10"
            style={{ background: 'linear-gradient(to right, #07133B, transparent)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-y-0 right-0 w-16 z-10"
            style={{ background: 'linear-gradient(to left, #0B2A80, transparent)' }}
          />

          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => slideBy(-1)}
            aria-label="Previous testimonial"
            className="hidden sm:flex absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 text-[#07133B] items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC531]"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Single Horizontal Track */}
          <div
            ref={trackRef}
            role="group"
            aria-label="Student testimonials slider"
            tabIndex={0}
            className="testi-slider-track flex items-stretch gap-4 overflow-x-auto px-4 md:px-10 py-2 scrollbar-none"
          >
            {trackItems.map((t, i) => (
              <TestiCard
                key={`${t.name}-${i}`}
                t={t}
                fallbackPhoto={i % 2 === 0 ? '/students/student-1.jpg' : '/students/student-4.jpg'}
              />
            ))}
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => slideBy(1)}
            aria-label="Next testimonial"
            className="hidden sm:flex absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 text-[#07133B] items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC531]"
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

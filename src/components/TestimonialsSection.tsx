'use client';

import { useState, useEffect, useRef } from 'react';
import { defaultHomeContent, type HomeTestimonial, type HomeTestimonialsContent } from '@/data/homeContent';

function useReveal(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

function TestiCard({ t }: { t: HomeTestimonial }) {
  return (
    <article
      className="testi-card flex flex-col justify-between flex-shrink-0 bg-white relative overflow-hidden"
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

function buildFilledHalf(cards: HomeTestimonial[], minItems = 6): HomeTestimonial[] {
  if (cards.length === 0) return [];
  const out: HomeTestimonial[] = [];
  while (out.length < minItems) {
    out.push(...cards);
  }
  return out;
}

function MarqueeRow({
  cards,
  reverse,
  paused,
  duration = 36,
}: {
  cards: HomeTestimonial[];
  reverse?: boolean;
  paused: boolean;
  duration?: number;
}) {
  const half = buildFilledHalf(cards, 6);
  const trackItems = [...half, ...half];

  return (
    <div className="testi-marquee-wrap relative overflow-hidden py-1.5">
      <div
        className={`testi-marquee-track flex gap-4 ${reverse ? 'is-reverse' : ''}`}
        style={{
          width: 'max-content',
          animationDuration: `${duration}s`,
          animationPlayState: paused ? 'paused' : 'running',
        }}
      >
        {trackItems.map((t, i) => (
          <TestiCard key={`${t.name}-${i}`} t={t} />
        ))}
      </div>
    </div>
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
  const mid = Math.ceil(testimonials.length / 2);
  const row1 = testimonials.slice(0, mid);
  const row2 = testimonials.slice(mid);
  const badges = content.badges?.length ? content.badges : defaultHomeContent.testimonials.badges;
  const statsBar = content.statsBar?.length ? content.statsBar : defaultHomeContent.testimonials.statsBar;

  const { ref, visible } = useReveal(0.1);
  const [userPaused, setUserPaused] = useState(false);

  return (
    <>
      <style>{`
        @keyframes testiMarquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        @keyframes testiMarqueeRev {
          from { transform: translateX(-50%); }
          to { transform: translateX(0); }
        }
        .testi-card {
          width: 286px;
          min-height: 232px;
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
        .testi-marquee-track {
          will-change: transform;
        }
        @media (prefers-reduced-motion: no-preference) {
          .testi-marquee-track {
            animation-name: testiMarquee;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
          .testi-marquee-track.is-reverse {
            animation-name: testiMarqueeRev;
          }
          .testi-marquee-wrap:hover .testi-marquee-track,
          .testi-marquee-wrap:focus-within .testi-marquee-track {
            animation-play-state: paused !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .testi-marquee-wrap {
            overflow-x: auto;
            padding-left: 16px;
            padding-right: 16px;
          }
          .testi-marquee-track {
            animation: none !important;
          }
        }
      `}</style>

      <section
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
        <div
          ref={ref}
          className="relative max-w-7xl mx-auto px-4 md:px-10 text-center mb-8 md:mb-10"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'none' : 'translateY(18px)',
            transition: 'opacity 0.6s ease, transform 0.6s ease',
          }}
        >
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
            {badges.map((b, i) => (
              <div
                key={b.label}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold shadow-sm"
                style={{
                  background: b.bg,
                  color: b.color,
                  opacity: visible ? 1 : 0,
                  transform: visible ? 'none' : 'translateY(10px)',
                  transition: `opacity 0.5s ease ${0.15 + i * 0.07}s, transform 0.5s ease ${0.15 + i * 0.07}s`,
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
              aria-label={userPaused ? 'Resume testimonials scroll' : 'Pause testimonials scroll'}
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

        {/* Desktop: two full-bleed marquee rows with matching dark edge fades */}
        <div className="relative hidden md:flex flex-col gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-16 z-10"
            style={{ background: 'linear-gradient(to right, #07133B, transparent)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-16 z-10"
            style={{ background: 'linear-gradient(to left, #0B2A80, transparent)' }}
          />
          <MarqueeRow cards={row1} paused={userPaused} duration={38} />
          <MarqueeRow cards={row2.length ? row2 : row1} reverse paused={userPaused} duration={42} />
        </div>

        {/* Mobile: single smooth marquee row */}
        <div className="relative md:hidden">
          <MarqueeRow cards={testimonials} paused={userPaused} duration={44} />
        </div>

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

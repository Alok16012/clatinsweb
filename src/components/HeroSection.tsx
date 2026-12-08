'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { defaultHomeContent, type HomeHeroContent } from '@/data/homeContent';

/**
 * CollegeVidya-style hero: a wide banner carousel with rounded slides,
 * neighbouring slides peeking in at the edges, arrows on desktop,
 * swipe on mobile and dots underneath.
 */
const banners = [
  { src: '/hero1.png', alt: 'A.K. Singh — Director, IEE CLATians', href: '/faculty/ak-singh' },
  { src: '/hero4.png', alt: 'Personalized CLAT Mentorship Programs', href: '/mentorship-programs' },
  { src: '/hero3.png', alt: 'Become & Excel as CLATians with guidance by expert mentors', href: '/courses' },
  { src: '/hero2.png', alt: 'Why CLATians? Leading CLAT preparation institute', href: '/about' },
];

export default function HeroSection({ content = defaultHomeContent.hero }: { content?: HomeHeroContent }) {
  const slide = content.slides?.[0] ?? defaultHomeContent.hero.slides[0];
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = banners.length;

  const go = useCallback((i: number) => setCurrent((i + count) % count), [count]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setCurrent((c) => (c + 1) % count), 5000);
    return () => clearInterval(t);
  }, [paused, count]);

  return (
    <section className="bg-white pt-3 md:pt-5 pb-2">
      {/* SEO heading — the banners carry the visual message */}
      <h1 className="sr-only">{slide.heading} {slide.highlight} — CLATians, Patna</h1>

      <div
        className="hero-wrap relative overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
        onTouchEnd={(e) => {
          if (touchX.current !== null) {
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
          }
          touchX.current = null;
          setPaused(false);
        }}
      >
        <div className="hero-track flex" style={{ transform: `translateX(calc(var(--hero-offset) - ${current} * var(--hero-step)))` }}>
          {banners.map((b, i) => (
            <a
              key={b.src}
              href={b.href}
              className="hero-slide flex-shrink-0 block overflow-hidden"
              aria-hidden={i !== current}
              tabIndex={i === current ? 0 : -1}
              style={{ opacity: i === current ? 1 : 0.5 }}
            >
              <img src={b.src} alt={b.alt} className="w-full h-full object-cover" draggable={false} />
            </a>
          ))}
        </div>

        {/* Arrows (desktop) */}
        <button
          onClick={() => go(current - 1)}
          aria-label="Previous banner"
          className="hidden md:flex absolute top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white items-center justify-center transition hover:scale-105"
          style={{ left: 'calc(var(--hero-offset) - 20px)', boxShadow: '0 2px 8px rgba(99,99,99,0.3)', color: '#111' }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <button
          onClick={() => go(current + 1)}
          aria-label="Next banner"
          className="hidden md:flex absolute top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white items-center justify-center transition hover:scale-105"
          style={{ right: 'calc(var(--hero-offset) - 20px)', boxShadow: '0 2px 8px rgba(99,99,99,0.3)', color: '#111' }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      {/* Dots */}
      <div className="flex justify-center gap-2 mt-3 md:mt-4">
        {banners.map((_, i) => (
          <button
            key={i}
            onClick={() => go(i)}
            aria-label={`Banner ${i + 1}`}
            className="rounded-full transition-all duration-300"
            style={{ width: i === current ? '22px' : '8px', height: '8px', background: i === current ? '#0056D2' : '#C9D6F2' }}
          />
        ))}
      </div>

      <style jsx>{`
        .hero-wrap {
          --hero-w: 92%;
          --hero-gap: 2%;
          --hero-step: calc(var(--hero-w) + var(--hero-gap));
          --hero-offset: calc((100% - var(--hero-w)) / 2);
        }
        .hero-track {
          gap: var(--hero-gap);
          transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .hero-slide {
          width: var(--hero-w);
          aspect-ratio: 1024 / 416;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(99, 99, 99, 0.2);
          transition: opacity 0.6s ease;
        }
        @media (min-width: 768px) {
          .hero-wrap { --hero-w: 86%; --hero-gap: 1.2%; }
        }
        @media (min-width: 1280px) {
          .hero-wrap { --hero-w: 80%; --hero-gap: 1%; }
        }
      `}</style>
    </section>
  );
}

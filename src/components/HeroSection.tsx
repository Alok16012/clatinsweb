'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import SiteImage from '@/components/SiteImage';
import { type HomeBanner, type HomeHeroContent } from '@/data/homeContent';

/**
 * Full-width hero banner carousel: displays one slide at a time edge-to-edge
 * with native scroll-snap, seamless looping via CSS order parking, smooth
 * auto-advance, and accessible controls.
 */
export default function HeroSection({
  content,
  banners: allBanners,
}: {
  content: HomeHeroContent;
  banners: HomeBanner[];
}) {
  const banners = allBanners.filter((b) => b.src);
  const slide = content.slides[0];
  const count = banners.length;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const pendingTargetRef = useRef<number | null>(null);
  const lastScrollLeftRef = useRef<number | null>(null);
  const lastSettledRef = useRef(0);
  const announceOnSettleRef = useRef(false);
  const rafScrollRef = useRef<number | null>(null);
  const scrollFallbackTimerRef = useRef<number | null>(null);

  const [current, setCurrent] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Only the first banner competes with the page load; the rest follow once it is done.
  const [pageLoaded, setPageLoaded] = useState(false);
  useEffect(() => {
    const done = () => setPageLoaded(true);
    if (document.readyState === 'complete') { const t = window.setTimeout(done); return () => window.clearTimeout(t); }
    window.addEventListener('load', done, { once: true });
    return () => window.removeEventListener('load', done);
  }, []);

  const isPaused = userPaused || interactionPaused || reducedMotion;

  const getSlides = useCallback((): HTMLElement[] => {
    const track = trackRef.current;
    if (!track) return [];
    return Array.from(track.children) as HTMLElement[];
  }, []);

  const findNearestSlideIndex = useCallback((): number => {
    const track = trackRef.current;
    const slides = getSlides();
    if (!track || slides.length === 0) return 0;

    const scrollLeft = track.scrollLeft;
    let bestIdx = 0;
    let bestDist = Infinity;
    slides.forEach((el, idx) => {
      const dist = Math.abs(el.offsetLeft - scrollLeft);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [getSlides]);

  const syncParking = useCallback(
    (anchorIndex: number, options?: { removeCurrent?: boolean; lockOverflow?: boolean }) => {
      const track = trackRef.current;
      const slides = getSlides();
      const anchor = slides[anchorIndex];
      if (!track || !anchor) return;

      const { removeCurrent = false, lockOverflow = true } = options ?? {};
      const before = anchor.offsetLeft;

      track.style.scrollSnapType = 'none';
      if (lockOverflow) {
        track.style.overflowX = 'hidden';
      }

      if (removeCurrent) {
        track.style.removeProperty('--current');
      } else {
        track.style.setProperty('--current', String(anchorIndex));
      }

      const after = anchor.offsetLeft;
      if (after !== before) {
        track.scrollBy({ left: after - before, behavior: 'instant' as ScrollBehavior });
      }

      track.style.scrollSnapType = '';

      if (lockOverflow) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (trackRef.current) {
              trackRef.current.style.overflowX = '';
            }
          });
        });
      }
    },
    [getSlides]
  );

  const handleSettle = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    // Ignore stale settle events that arrive before a newly requested scroll has moved.
    if (
      pendingTargetRef.current !== null &&
      lastScrollLeftRef.current !== null &&
      Math.abs(track.scrollLeft - lastScrollLeftRef.current) < 2
    ) {
      return;
    }

    const settled = findNearestSlideIndex();
    pendingTargetRef.current = null;
    lastScrollLeftRef.current = null;

    syncParking(settled, { lockOverflow: true });
    setCurrent(settled);

    if (settled !== lastSettledRef.current) {
      lastSettledRef.current = settled;
      if (announceOnSettleRef.current) {
        setAnnouncement(`Slide ${settled + 1} of ${count}`);
      }
    }
    announceOnSettleRef.current = false;
  }, [count, findNearestSlideIndex, syncParking]);

  const scrollToSlide = useCallback(
    (targetIndex: number, { fromMarker = false, announce = true } = {}) => {
      const track = trackRef.current;
      const slides = getSlides();
      if (!track || slides.length === 0) return;

      const next = ((targetIndex % count) + count) % count;
      const activeIdx = pendingTargetRef.current ?? findNearestSlideIndex();

      if (fromMarker && next !== activeIdx) {
        // Restore DOM order so direct marker navigation travels in natural sequence order.
        syncParking(activeIdx, { removeCurrent: true, lockOverflow: false });
      }

      const targetEl = slides[next];
      if (!targetEl) return;

      pendingTargetRef.current = next;
      lastScrollLeftRef.current = track.scrollLeft;
      announceOnSettleRef.current = announce;
      setCurrent(next);

      track.scrollTo({
        left: targetEl.offsetLeft,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [count, findNearestSlideIndex, getSlides, reducedMotion, syncParking]
  );

  // Initialize reduced-motion preference, sibling-count fallback, and initial parking.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(mq.matches);
    updateMotion();
    mq.addEventListener('change', updateMotion);

    const track = trackRef.current;
    if (track) {
      if (!CSS.supports('order: sibling-count()')) {
        track.style.setProperty('--children-count', String(count));
      }
      syncParking(0, { lockOverflow: false });
    }

    return () => {
      mq.removeEventListener('change', updateMotion);
    };
  }, [count, syncParking]);

  // Wire scroll (rAF-throttled live dot sync) and scrollend (with debounced scroll fallback).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const supportsScrollEnd = 'onscrollend' in window;

    const onScroll = () => {
      announceOnSettleRef.current = true;

      if (pendingTargetRef.current === null) {
        if (rafScrollRef.current !== null) cancelAnimationFrame(rafScrollRef.current);
        rafScrollRef.current = requestAnimationFrame(() => {
          const nearest = findNearestSlideIndex();
          setCurrent((prev) => (prev === nearest ? prev : nearest));
        });
      }

      if (!supportsScrollEnd) {
        if (scrollFallbackTimerRef.current !== null) {
          window.clearTimeout(scrollFallbackTimerRef.current);
        }
        scrollFallbackTimerRef.current = window.setTimeout(() => {
          handleSettle();
        }, 120);
      }
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', handleSettle);
    }

    return () => {
      track.removeEventListener('scroll', onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener('scrollend', handleSettle);
      }
      if (rafScrollRef.current !== null) cancelAnimationFrame(rafScrollRef.current);
      if (scrollFallbackTimerRef.current !== null) window.clearTimeout(scrollFallbackTimerRef.current);
    };
  }, [findNearestSlideIndex, handleSettle]);

  // Smooth auto-advance one slide at a time.
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      const base = pendingTargetRef.current ?? current;
      scrollToSlide(base + 1, { announce: false });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused, current, scrollToSlide]);

  return (
    <section
      className="bg-white pb-3"
      aria-roledescription="carousel"
      aria-label="Featured CLATians banners"
    >
      {/* SEO heading — the banners carry the visual message */}
      <h1 className="sr-only">
        {slide.heading} {slide.highlight} — CLATians, Patna
      </h1>

      <div
        className="relative w-full"
        onMouseEnter={() => setInteractionPaused(true)}
        onMouseLeave={() => setInteractionPaused(false)}
        onFocusCapture={() => setInteractionPaused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setInteractionPaused(false);
          }
        }}
        onTouchStart={() => setInteractionPaused(true)}
        onTouchEnd={() => setInteractionPaused(false)}
      >
        {/* Previous / Next controls (before track in DOM order) */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-3 md:px-5">
          <button
            type="button"
            onClick={() => scrollToSlide((pendingTargetRef.current ?? current) - 1)}
            aria-label="Previous slide"
            className="hero-ctrl pointer-events-auto hidden md:flex w-10 h-10 rounded-full bg-white/95 items-center justify-center transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2]"
            style={{ boxShadow: '0 2px 10px rgba(15, 23, 42, 0.25)', color: '#111' }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide((pendingTargetRef.current ?? current) + 1)}
            aria-label="Next slide"
            className="hero-ctrl pointer-events-auto hidden md:flex w-10 h-10 rounded-full bg-white/95 items-center justify-center transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2]"
            style={{ boxShadow: '0 2px 10px rgba(15, 23, 42, 0.25)', color: '#111' }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Full-width native scroll-snap track */}
        <div
          ref={trackRef}
          className="hero-track flex w-full"
          tabIndex={0}
          role="group"
          aria-label="Slides"
        >
          {banners.map((b, i) => (
            <a
              key={`${b.src}-${i}`}
              href={b.href}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              className="hero-slide block w-full flex-shrink-0 overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#0056D2]"
            >
              <SiteImage
                src={b.src}
                alt={b.alt}
                width={1024}
                height={416}
                sizes="(max-width: 767px) 140vw, 100vw"
                loading={i === 0 || pageLoaded ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
                className="w-full h-full object-cover block"
                draggable={false}
              />
            </a>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {/* Slide markers + pause/play control */}
      <div className="flex items-center justify-center gap-3 mt-2.5 md:mt-3">
        <nav className="flex items-center gap-1" aria-label="Choose a slide">
          {banners.map((_, i) => {
            const isActive = i === current;
            return (
              <button
                key={i}
                type="button"
                onClick={() => scrollToSlide(i, { fromMarker: true })}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={isActive ? 'true' : undefined}
                className="flex items-center justify-center min-w-[24px] min-h-[24px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2] rounded-full"
              >
                <span
                  className="block rounded-full transition-all duration-300"
                  style={{
                    width: isActive ? '24px' : '8px',
                    height: '8px',
                    background: isActive ? '#0056D2' : '#94A3B8',
                  }}
                />
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? 'Play carousel' : 'Pause carousel'}
          className="flex items-center justify-center w-6 h-6 rounded-full border border-slate-300 text-slate-600 hover:text-slate-900 hover:border-slate-400 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056D2]"
          title={userPaused ? 'Play' : 'Pause'}
        >
          {userPaused ? (
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          )}
        </button>
      </div>

      <style jsx>{`
        .hero-track {
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          overscroll-behavior-x: contain;
          touch-action: manipulation;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .hero-track::-webkit-scrollbar {
          display: none;
        }
        @media (prefers-reduced-motion: no-preference) {
          .hero-track {
            scroll-behavior: smooth;
          }
        }
        .hero-slide {
          flex: 0 0 100%;
          scroll-snap-align: center;
          scroll-snap-stop: always;
          height: clamp(185px, 42vw, 240px);
        }
        @media (min-width: 768px) {
          .hero-slide {
            height: 290px;
          }
        }
        @media (min-width: 1024px) {
          .hero-slide {
            height: 330px;
          }
        }
        @media (min-width: 1280px) {
          .hero-slide {
            height: 350px;
          }
        }
        .hero-ctrl {
          touch-action: manipulation;
        }
        /* Park first slide after last when --current is last or second-to-last */
        .hero-track > :first-child {
          order: clamp(0, var(--current) - (var(--children-count, sibling-count()) - 3), 1);
        }
        /* Park last slide before first when --current is 0 or 1 */
        .hero-track > :last-child {
          order: calc(-1 * clamp(0, 2 - var(--current), 1));
        }
      `}</style>
    </section>
  );
}

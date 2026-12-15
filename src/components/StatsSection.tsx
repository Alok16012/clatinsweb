'use client';

import { useState, useEffect, useRef } from 'react';
import { defaultHomeContent, type HomeStatCard } from '@/data/homeContent';

const PALETTE = [
  { color: '#0056D2', softBg: '#E7EEFF', border: '#DBEAFE', glow: 'rgba(0, 86, 210, 0.14)' },
  { color: '#4F46E5', softBg: '#EEF2FF', border: '#E0E7FF', glow: 'rgba(79, 70, 229, 0.14)' },
  { color: '#0D9488', softBg: '#CCFBF1', border: '#99F6E4', glow: 'rgba(13, 148, 136, 0.14)' },
  { color: '#D97706', softBg: '#FEF3C7', border: '#FDE68A', glow: 'rgba(217, 119, 6, 0.14)' },
];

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

function AnimNum({
  target,
  suffix,
  active,
  isDecimal,
  accentColor,
}: {
  target: number;
  suffix: string;
  active: boolean;
  isDecimal?: boolean;
  accentColor: string;
}) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!active) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduced ? 0 : 1400;
    const t0 = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const p = dur === 0 ? 1 : Math.min((now - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = e * target;
      setVal(isDecimal ? parseFloat(cur.toFixed(1)) : Math.floor(cur));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setVal(target);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, target, isDecimal]);

  return (
    <>
      <span>{isDecimal ? val.toFixed(1) : val.toLocaleString()}</span>
      <span style={{ color: accentColor }}>{suffix}</span>
    </>
  );
}

export default function StatsSection({ stats = defaultHomeContent.stats }: { stats?: HomeStatCard[] }) {
  const cards = stats.length ? stats : defaultHomeContent.stats;
  const { ref, visible } = useReveal(0.15);

  return (
    <>
      <style>{`
        @keyframes statPopIn {
          0% { transform: translateY(14px) scale(0.97); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        .stat-card {
          background: #FFFFFF;
          border: 1px solid #E5E9F2;
          border-radius: 18px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .stat-card:hover {
          transform: translateY(-4px);
          border-color: var(--stat-accent);
          box-shadow: 0 12px 28px var(--stat-glow);
        }
        @media (prefers-reduced-motion: reduce) {
          .stat-card {
            animation: none !important;
            opacity: 1 !important;
          }
        }
      `}</style>

      <section aria-label="CLATians key achievements" style={{ background: '#F2F3F8' }} className="py-6 md:py-9">
        <div ref={ref} className="max-w-7xl mx-auto px-4 md:px-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-5">
            {cards.map((s, i) => {
              const theme = PALETTE[i % PALETTE.length];
              return (
                <div
                  key={s.label}
                  className="stat-card relative overflow-hidden p-4 sm:p-5 md:p-6 flex flex-col justify-between"
                  style={{
                    ['--stat-accent' as string]: theme.color,
                    ['--stat-glow' as string]: theme.glow,
                    opacity: visible ? 1 : 0,
                    animation: visible ? `statPopIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${i * 0.08}s both` : 'none',
                    boxShadow: '0 4px 18px rgba(7, 19, 59, 0.05)',
                  }}
                >
                  {/* Top accent bar */}
                  <div
                    className="absolute top-0 left-0 right-0 h-1"
                    style={{ background: `linear-gradient(90deg, ${theme.color}, ${theme.color}88)` }}
                  />

                  {/* Subtle watermark icon */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute -right-2 -bottom-2 text-5xl md:text-6xl opacity-[0.06] leading-none"
                  >
                    {s.icon}
                  </div>

                  {/* Icon badge */}
                  <div
                    className="w-10 h-10 md:w-11 md:h-11 rounded-xl flex items-center justify-center text-lg md:text-xl mb-3.5 md:mb-4"
                    style={{ background: theme.softBg, border: `1px solid ${theme.border}` }}
                  >
                    {s.icon}
                  </div>

                  {/* Number + Label */}
                  <div>
                    <div
                      className="font-extrabold leading-none tracking-tight mb-1.5 text-[26px] sm:text-[32px] md:text-[38px]"
                      style={{ color: '#07133B', fontVariantNumeric: 'tabular-nums' }}
                    >
                      <AnimNum
                        target={s.num}
                        suffix={s.suffix}
                        active={visible}
                        isDecimal={s.isDecimal}
                        accentColor={theme.color}
                      />
                    </div>

                    <div className="text-[11px] md:text-xs font-bold uppercase tracking-wider text-slate-500">
                      {s.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

'use client';

import Link from 'next/link';
import type { FacultyMember } from '@/data/faculty';

/**
 * Compact horizontal faculty strip sitting directly below the Hero section.
 * Displays a bold headline, subtitle, "Meet Our Faculty" CTA button, and
 * a horizontal row of faculty avatars with names and designations.
 */
export default function FacultyStrip({ faculty }: { faculty: FacultyMember[] }) {
  const people = faculty.slice(0, 6);
  if (!people.length) return null;

  return (
    <section aria-label="Our Faculty" className="bg-white border-b border-slate-100 py-7 md:py-9">
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        {/* Top Row: Heading + CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-7">
          <div>
            <h2
              className="font-bold leading-snug"
              style={{ color: '#0056D2', fontSize: 'clamp(20px, 2.4vw, 28px)' }}
            >
              Your CLAT Preparation is guided by them.
            </h2>
            <p className="mt-1 text-sm md:text-[15px]" style={{ color: '#4B5563' }}>
              Experienced NLU mentors, senior advocates, and subject specialists backing every step of your journey.
            </p>
          </div>

          <Link
            href="/faculty"
            className="inline-flex items-center justify-center flex-shrink-0 px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition hover:brightness-110 shadow-sm self-start sm:self-auto"
            style={{ background: '#0056D2' }}
          >
            Meet Our Faculty
          </Link>
        </div>

        {/* Bottom Row: Horizontal Faculty Avatars */}
        <div className="flex items-center gap-6 md:gap-8 overflow-x-auto pb-1 scrollbar-none lg:grid lg:grid-cols-[repeat(auto-fit,minmax(175px,1fr))] lg:overflow-visible">
          {people.map((f) => {
            const color = f.color || '#0056D2';
            return (
              <Link
                key={f.slug}
                href={`/faculty/${f.slug}`}
                className="group flex items-center gap-3 flex-shrink-0 min-w-0 transition hover:opacity-90"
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
      </div>
    </section>
  );
}

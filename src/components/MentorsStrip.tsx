'use client';
import type { FacultyMember } from '@/data/faculty';
import type { HomeHeroStat } from '@/data/homeContent';

/**
 * CollegeVidya-style "trained by them" block under the hero banners:
 * a light-blue panel with the pitch + key numbers on the left and
 * the faculty as profile cards on the right.
 */
export default function MentorsStrip({ faculty, stats = [] }: { faculty: FacultyMember[]; stats?: HomeHeroStat[] }) {
  const people = faculty.slice(0, 4);
  if (!people.length) return null;

  return (
    <section className="bg-white py-6 md:py-10">
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div
          className="rounded-[14px] p-5 md:p-8 lg:p-10 grid lg:grid-cols-[1fr_1.35fr] gap-6 lg:gap-10 items-center"
          style={{ background: 'linear-gradient(135deg,#EEF3FF 0%,#F7F9FF 100%)', border: '1px solid #DCE6FF' }}
        >
          {/* Left — pitch */}
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white" style={{ color: '#0056D2', border: '1px solid #B8D0FF' }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#0056D2' }} /> Our Mentors
            </span>
            <h2 className="mt-3 font-bold leading-tight" style={{ color: '#1043E9', fontSize: 'clamp(22px, 2.6vw, 32px)' }}>
              Your CLAT preparation is guided by them.
            </h2>
            <p className="mt-2 text-sm md:text-[15px] leading-relaxed" style={{ color: '#374151' }}>
              Led by A.K. Singh with 15+ years in law-entrance coaching — every CLATians batch is taught and mentored by subject specialists, with personal doubt sessions and weekly progress reviews.
            </p>

            {stats.length > 0 && (
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
                {stats.slice(0, 4).map((s) => (
                  <div key={s.label} className="bg-white rounded-[10px] px-3.5 py-2.5" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                    <div className="text-lg md:text-xl font-bold leading-tight" style={{ color: '#0056D2' }}>{s.val}</div>
                    <div className="text-[11px] md:text-xs" style={{ color: '#6B7280' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            <a
              href="/faculty"
              className="hidden lg:inline-flex mt-6 items-center justify-center px-7 py-3 rounded-lg text-white text-sm font-semibold transition hover:-translate-y-0.5"
              style={{ background: '#2458CE', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}
            >
              Meet the Faculty →
            </a>
          </div>

          {/* Right — faculty cards */}
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            {people.map((f) => (
              <a
                key={f.slug}
                href={`/faculty/${f.slug}`}
                className="group bg-white rounded-[10px] p-3.5 md:p-4 flex flex-col sm:flex-row gap-2.5 sm:gap-3.5 items-center sm:items-start text-center sm:text-left transition hover:-translate-y-0.5"
                style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.15)' }}
              >
                <span
                  className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center text-base font-semibold text-white"
                  style={{ background: f.color || '#0056D2', border: '2px solid #B8D0FF' }}
                >
                  {f.avatar}
                  {f.photo && (
                    <img src={f.photo} alt={f.name} className="absolute inset-0 w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm sm:text-[15px] font-semibold leading-snug group-hover:text-[#0056D2] transition-colors" style={{ color: '#111' }}>{f.name}</span>
                  <span className="block text-[11px] sm:text-xs mt-0.5 leading-snug line-clamp-2" style={{ color: '#6B7280' }}>{f.subject}</span>
                  <span className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mt-2">
                    {f.experience && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ background: '#E7EEFF', color: '#0056D2' }}>{f.experience}</span>
                    )}
                    {f.rating > 0 && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ background: '#FDF0DC', color: '#A1450F' }}>★ {f.rating}</span>
                    )}
                  </span>
                </span>
              </a>
            ))}
          </div>

          <a
            href="/faculty"
            className="lg:hidden flex items-center justify-center py-3 rounded-lg text-white text-sm font-semibold"
            style={{ background: '#2458CE', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}
          >
            Meet the Faculty →
          </a>
        </div>
      </div>
    </section>
  );
}

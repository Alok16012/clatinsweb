'use client';
import type { FacultyMember } from '@/data/faculty';

/**
 * Faculty showcase (sits after the Courses section).
 * Profile cards with a coloured cover, overlapping avatar, quick stats
 * and a profile link. Horizontal swipe on mobile, 4-up grid on desktop.
 */
export default function MentorsStrip({ faculty }: { faculty: FacultyMember[] }) {
  const people = faculty.slice(0, 4);
  if (!people.length) return null;

  return (
    <section className="bg-white py-8 md:py-14">
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="flex items-end justify-between gap-4 mb-5 md:mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#0056D2' }}>Our Faculty</p>
            <h2 className="font-bold leading-tight" style={{ color: '#1043E9', fontSize: 'clamp(20px, 2.6vw, 32px)' }}>
              Learn from mentors who know CLAT inside out
            </h2>
            <p className="mt-1.5 text-sm md:text-[15px] max-w-2xl" style={{ color: '#4B5563' }}>
              Led by A.K. Singh with 15+ years in law-entrance coaching — every batch is taught by subject specialists.
            </p>
          </div>
          <a href="/faculty" className="hidden md:inline-flex flex-shrink-0 items-center px-5 py-2.5 rounded-lg text-sm font-semibold transition hover:bg-[#E7EEFF]" style={{ color: '#0056D2', border: '2px solid #B8D0FF' }}>
            Meet all faculty →
          </a>
        </div>

        <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 overflow-x-auto md:overflow-visible -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0 snap-x snap-mandatory scrollbar-none">
          {people.map((f) => {
            const color = f.color || '#0056D2';
            return (
              <a
                key={f.slug}
                href={`/faculty/${f.slug}`}
                className="group snap-start flex-shrink-0 w-[240px] md:w-auto bg-white rounded-[12px] overflow-hidden flex flex-col transition hover:-translate-y-1"
                style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}
              >
                {/* Cover */}
                <div className="relative h-20" style={{ background: `linear-gradient(120deg, ${color} 0%, ${color}cc 60%, #3FA9F5 100%)` }}>
                  <span className="absolute -right-6 -top-8 w-24 h-24 rounded-full" style={{ background: 'rgba(255,255,255,0.12)' }} />
                  {f.rating > 0 && (
                    <span className="absolute top-2.5 right-2.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white" style={{ color: '#A1450F' }}>★ {f.rating}</span>
                  )}
                </div>

                {/* Avatar */}
                <div className="-mt-10 flex justify-center">
                  <span
                    className="relative w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-xl font-semibold text-white"
                    style={{ background: color, border: '4px solid white', boxShadow: '0 2px 8px rgba(0,0,0,0.12)' }}
                  >
                    {f.avatar}
                    {f.photo && (
                      <img src={f.photo} alt={f.name} className="absolute inset-0 w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    )}
                  </span>
                </div>

                {/* Body */}
                <div className="flex-1 flex flex-col text-center px-4 pt-3 pb-4">
                  <span className="text-base font-semibold leading-snug group-hover:text-[#0056D2] transition-colors" style={{ color: '#111' }}>{f.name}</span>
                  <span className="text-xs mt-0.5" style={{ color: '#0056D2' }}>{f.designation}</span>
                  <span className="text-xs mt-1.5 leading-snug line-clamp-2 min-h-[2.6em]" style={{ color: '#6B7280' }}>{f.subject}</span>

                  {/* Quick stats */}
                  <div className="mt-4 mb-4 grid grid-cols-2 rounded-lg overflow-hidden" style={{ background: '#F2F3F8' }}>
                    <div className="py-2">
                      <div className="text-sm font-bold" style={{ color: '#111' }}>{f.experience || '—'}</div>
                      <div className="text-[10px]" style={{ color: '#6B7280' }}>Experience</div>
                    </div>
                    <div className="py-2" style={{ borderLeft: '1px solid #E0E5EF' }}>
                      <div className="text-sm font-bold" style={{ color: '#111' }}>{f.students || '—'}</div>
                      <div className="text-[10px]" style={{ color: '#6B7280' }}>Students</div>
                    </div>
                  </div>

                  <span className="mt-auto pt-0 block py-2 rounded-lg text-xs font-semibold text-white transition group-hover:brightness-110" style={{ background: '#0056D2' }}>
                    View profile →
                  </span>
                </div>
              </a>
            );
          })}
        </div>

        <a href="/faculty" className="md:hidden mt-4 flex items-center justify-center py-3 rounded-lg text-sm font-semibold" style={{ color: '#0056D2', border: '2px solid #B8D0FF' }}>
          Meet all faculty →
        </a>
      </div>
    </section>
  );
}

'use client';
import { useMemo, useState } from 'react';
import type { Exam } from '@/data/exams';
import { defaultHomeContent, type HomeSectionHeader } from '@/data/homeContent';

/**
 * CollegeVidya-style program explorer: category list on the left,
 * compact exam cards on the right with a badge on top and a blue
 * action strip at the bottom. On mobile the categories become chips.
 */
type Category = { key: string; label: string; sub: string; codes: string[] | null };

const CATEGORIES: Category[] = [
  { key: 'all', label: 'All Law Exams', sub: 'After 12th', codes: null },
  { key: 'national', label: 'National Level', sub: 'NLUs & Top Colleges', codes: ['CLAT', 'AILET'] },
  { key: 'central', label: 'Central Universities', sub: 'BHU · DU · AMU & more', codes: ['CUET'] },
  { key: 'state', label: 'State Level', sub: 'Maharashtra Colleges', codes: ['MH-CET LAW', 'MH-CET'] },
  { key: 'private', label: 'Private & Defence', sub: 'AIL · Private Universities', codes: ['AIL-LET', 'LSAT'] },
];

const BADGES = [
  { bg: '#CAF4DE', color: '#0F7A4E' },
  { bg: '#FDF0DC', color: '#A1450F' },
  { bg: '#E7EEFF', color: '#0056D2' },
];

export default function ExamsSection({ exams, header = defaultHomeContent.examsHeader }: { exams: Exam[]; header?: HomeSectionHeader }) {
  const categories = useMemo(
    () => CATEGORIES.filter((c) => !c.codes || exams.some((e) => c.codes!.includes(e.code.toUpperCase()))),
    [exams],
  );
  const [active, setActive] = useState('all');
  const cat = categories.find((c) => c.key === active) ?? categories[0];
  const list = cat?.codes ? exams.filter((e) => cat.codes!.includes(e.code.toUpperCase())) : exams;

  return (
    <section id="exams" className="py-8 md:py-12" style={{ background: '#FFFFFF' }}>
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="flex items-end justify-between gap-4 mb-5 md:mb-7">
          <div>
            <h2 className="font-bold leading-tight" style={{ color: '#111827', fontSize: 'clamp(20px, 2.4vw, 30px)' }}>
              {header.title}
            </h2>
            {header.subtitle && (
              <p className="mt-1 text-sm" style={{ color: '#6B7280' }}>
                {header.subtitle}
              </p>
            )}
          </div>
          {header.linkLabel && (
            <a href={header.linkHref || '/exams/clat'} className="hidden md:inline text-sm font-semibold flex-shrink-0" style={{ color: '#0056D2' }}>
              {header.linkLabel}
            </a>
          )}
        </div>

        {/* Mobile category chips */}
        <div className="md:hidden flex gap-2 overflow-x-auto -mx-4 px-4 pb-3 scrollbar-none">
          {categories.map((c) => {
            const on = c.key === cat.key;
            return (
              <button
                key={c.key}
                onClick={() => setActive(c.key)}
                className="flex-shrink-0 px-3.5 py-2 rounded-lg text-xs font-medium transition"
                style={on
                  ? { background: 'linear-gradient(90deg,#0056D2,#2F7BEA)', color: 'white' }
                  : { background: '#F2F3F8', color: '#444' }}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="flex gap-6 items-start">
          {/* Desktop sidebar */}
          <aside
            className="hidden md:block w-[250px] flex-shrink-0 rounded-[10px] bg-white p-2.5"
            style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}
          >
            {categories.map((c) => {
              const on = c.key === cat.key;
              return (
                <button
                  key={c.key}
                  onClick={() => setActive(c.key)}
                  className="w-full text-left rounded-lg px-3.5 py-3 transition mb-1 last:mb-0"
                  style={on ? { background: 'linear-gradient(90deg,#0056D2,#2F7BEA)' } : undefined}
                  onMouseEnter={(e) => { if (!on) e.currentTarget.style.background = '#F2F3F8'; }}
                  onMouseLeave={(e) => { if (!on) e.currentTarget.style.background = 'transparent'; }}
                >
                  <span className="block text-[15px] font-medium" style={{ color: on ? 'white' : '#111' }}>{c.label}</span>
                  <span
                    className="inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded"
                    style={on ? { background: 'white', color: '#0056D2' } : { background: '#E7EEFF', color: '#0056D2' }}
                  >
                    {c.sub}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Exam cards */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {list.map((exam, i) => {
              const badge = BADGES[i % BADGES.length];
              return (
                <a
                  key={exam.code}
                  href={`/exams/${exam.slug}`}
                  className="group relative flex flex-col rounded-[10px] bg-white overflow-hidden transition hover:-translate-y-1"
                  style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}
                >
                  <span
                    className="absolute top-0 right-0 text-[10px] font-semibold px-2.5 py-1 rounded-bl-[10px]"
                    style={{ background: badge.bg, color: badge.color }}
                  >
                    ⚡ {exam.seats} Seats
                  </span>

                  <div className="flex-1 flex flex-col items-center text-center px-3 pt-8 pb-4">
                    <span
                      className="w-12 h-12 rounded-full flex items-center justify-center text-2xl mb-2.5 transition group-hover:scale-110"
                      style={{ background: '#F2F3F8' }}
                    >
                      {exam.icon}
                    </span>
                    <span className="text-sm font-semibold leading-snug" style={{ color: '#111' }}>{exam.name}</span>
                    <span className="mt-1 text-[11px] leading-snug line-clamp-2" style={{ color: '#6B7280' }}>{exam.fullName}</span>
                    <span className="mt-2 text-[10px] font-medium" style={{ color: '#444' }}>📅 {getExamDate(exam)}</span>
                  </div>

                  <span
                    className="block text-center text-[11px] md:text-xs font-semibold text-white py-2 transition group-hover:brightness-110"
                    style={{ background: '#0056D2', borderRadius: '0 0 10px 10px' }}
                  >
                    Prepare for {exam.code.replace(' LAW', '')} →
                  </span>
                </a>
              );
            })}

            {/* Predictor tile */}
            <a
              href="/college-predictor"
              className={`group col-span-2 flex items-center gap-4 rounded-[10px] px-5 py-5 transition hover:-translate-y-1 relative overflow-hidden ${list.length % 2 === 0 ? 'sm:col-span-2' : 'sm:col-span-1'} lg:col-span-2`}
              style={{ background: 'linear-gradient(120deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}
            >
              <span className="absolute -right-8 -bottom-10 w-36 h-36 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <span className="w-14 h-14 flex-shrink-0 rounded-full flex items-center justify-center text-3xl bg-white/15">🔮</span>
              <span className="relative min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider" style={{ color: '#FFC531' }}>Free tool</span>
                <span className="block text-base md:text-lg font-semibold text-white leading-snug">NLU College Predictor</span>
                <span className="block mt-0.5 text-xs" style={{ color: 'rgba(255,255,255,0.8)' }}>Enter your expected rank and see which NLUs you can get.</span>
                <span className="inline-block mt-2.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-white" style={{ color: '#0056D2' }}>Predict now →</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function getExamDate(exam: Exam) {
  const examDate = exam.importantDates?.find((item) => /exam date|exam/i.test(item.event));
  return examDate?.date || exam.importantDates?.[0]?.date || exam.duration;
}

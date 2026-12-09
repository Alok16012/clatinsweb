'use client';
import type { Batch } from '@/data/batches';
import { useSiteSettings } from '@/components/SiteSettingsProvider';

/**
 * "Choose your plan" pricing block for the admission landing page.
 * Plans are built from the real batch data, so fees, EMI, seats and
 * start dates stay in sync with what is edited in the admin panel.
 */
type PlanKey = 'offline' | 'online' | 'mentorship' | 'mock';

const PLAN_META: Record<PlanKey, { title: string; sub: string; icon: string; badge?: string; featured?: boolean }> = {
  offline:    { title: 'Offline Classroom', sub: 'Daily classes at our Patna centre', icon: '🏫', featured: true },
  online:     { title: 'Online Live',       sub: 'Live + recorded — study from anywhere', icon: '💻', badge: '⭐ Most Popular' },
  mentorship: { title: '1-on-1 Mentorship', sub: 'Your personal NLU mentor', icon: '🎯', badge: '👑 Premium' },
  mock:       { title: 'Mock Test Series',  sub: 'Full-length CLAT mocks + analytics', icon: '📝', badge: '💡 Best Value' },
};
const ORDER: PlanKey[] = ['offline', 'online', 'mentorship', 'mock'];

function planOf(b: Batch): PlanKey | null {
  if (b.courseSlug?.startsWith('mentorship')) return 'mentorship';
  if (b.category === 'mock') return 'mock';
  if (b.category === 'online') return 'online';
  if (b.category === 'offline') return 'offline';
  return null;
}

const toNum = (v?: string) => {
  const n = Number(String(v ?? '').replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

type Plan = {
  key: PlanKey;
  count: number;
  from: number;
  fromOriginal: number | null;
  emi: number | null;
  nextStart: string;
  seatsLeft: number | null;
  features: string[];
};

function buildPlans(batches: Batch[]): Plan[] {
  const groups = new Map<PlanKey, Batch[]>();
  for (const b of batches) {
    const k = planOf(b);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  return ORDER.filter((k) => groups.get(k)?.length).map((key) => {
    const list = groups.get(key)!;
    const priced = list.map((b) => ({ b, fee: toNum(b.fee) })).filter((x) => x.fee !== null) as { b: Batch; fee: number }[];
    const cheapest = priced.sort((a, z) => a.fee - z.fee)[0];
    const emis = list.filter((b) => /month/i.test(b.emi)).map((b) => toNum(b.emi)).filter((n): n is number => n !== null);
    const limited = list.filter((b) => b.seats > 0 && b.seats < 900);
    const seatsLeft = limited.length ? limited.reduce((s, b) => s + Math.max(0, b.seats - b.filled), 0) : null;
    const lead = list[0];
    return {
      key,
      count: list.length,
      from: cheapest?.fee ?? 0,
      fromOriginal: cheapest ? toNum(cheapest.b.originalFee) : null,
      emi: emis.length ? Math.min(...emis) : null,
      nextStart: lead.startDate,
      seatsLeft,
      features: (lead.highlights ?? []).slice(0, 4),
    };
  });
}

export default function AdmissionPlans({ batches, onChoose, showScholarship = true }: { batches: Batch[]; onChoose: (program: PlanKey) => void; showScholarship?: boolean }) {
  const plans = buildPlans(batches);
  const { phone } = useSiteSettings();
  if (!plans.length) return null;

  return (
    <section id="plans" className="py-10 md:py-16 scroll-mt-16" style={{ background: '#F2F3F8' }}>
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="text-center mb-8 md:mb-10">
          <span className="inline-block text-xs font-semibold px-3.5 py-1.5 rounded-full mb-3" style={{ background: '#E7EEFF', color: '#0056D2' }}>Fees &amp; Plans 2026–27</span>
          <h2 className="font-bold leading-tight" style={{ color: '#1043E9', fontSize: 'clamp(24px, 3.2vw, 38px)' }}>Choose your CLATians plan</h2>
          <p className="mt-2 mx-auto max-w-xl text-[15px]" style={{ color: '#4B5563' }}>
            Transparent fees with EMI options. Pick what fits your preparation — a counsellor will help you finalise the right batch.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {plans.map((p) => {
            const meta = PLAN_META[p.key];
            const save = p.fromOriginal && p.fromOriginal > p.from ? Math.round((1 - p.from / p.fromOriginal) * 100) : 0;
            const badge = meta.featured
              ? '🏆 Flagship Programme'
              : meta.badge;
            return (
              <div
                key={p.key}
                className="relative flex flex-col rounded-[14px] bg-white overflow-hidden transition hover:-translate-y-1"
                style={meta.featured
                  ? { border: '2px solid #0056D2', boxShadow: '0 12px 28px rgba(36,88,206,0.22)' }
                  : { border: '1px solid #E5E9F2', boxShadow: '0 2px 8px rgba(99,99,99,0.15)' }}
              >
                {/* Badge strip */}
                <div className="px-5 py-2 text-center text-xs font-semibold"
                  style={meta.featured
                    ? { background: 'linear-gradient(90deg,#0047B3,#0056D2,#3FA9F5)', color: 'white' }
                    : { background: '#F5F8FF', color: '#0056D2' }}>
                  {badge}
                </div>

                <div className="px-5 pt-5 pb-5 flex-1 flex flex-col">
                  {/* Title */}
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-full flex items-center justify-center text-2xl flex-shrink-0" style={{ background: '#E7EEFF' }}>{meta.icon}</span>
                    <div className="min-w-0">
                      <h3 className="font-bold text-[17px] leading-snug" style={{ color: '#111827' }}>{meta.title}</h3>
                      <p className="text-xs" style={{ color: '#6B7280' }}>{meta.sub}</p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mt-5">
                    <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: '#6B7280' }}>Starting at</div>
                    <div className="flex items-end gap-2 flex-wrap">
                      <span className="text-[30px] font-bold leading-none" style={{ color: '#111827' }}>{inr(p.from)}</span>
                      {p.fromOriginal && p.fromOriginal > p.from && (
                        <span className="text-sm line-through mb-0.5" style={{ color: '#9CA3AF' }}>{inr(p.fromOriginal)}</span>
                      )}
                      {save > 0 && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded mb-1" style={{ background: '#CAF4DE', color: '#0F7A4E' }}>Save {save}%</span>
                      )}
                    </div>
                    <div className="mt-1.5 text-xs" style={{ color: '#4B5563' }}>
                      {p.emi ? <>EMI from <span className="font-semibold" style={{ color: '#0056D2' }}>{inr(p.emi)}/month</span></> : 'One-time payment'}
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="mt-5 pt-4 space-y-2.5 flex-1" style={{ borderTop: '1px dashed #DCE4F5' }}>
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-[13px] leading-snug" style={{ color: '#374151' }}>
                        <span className="mt-0.5 w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white" style={{ background: '#0056D2' }}>✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  {/* Meta */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="text-[11px] font-medium px-2 py-1 rounded" style={{ background: '#F2F3F8', color: '#374151' }}>📅 {p.nextStart}</span>
                    <span className="text-[11px] font-medium px-2 py-1 rounded" style={{ background: '#F2F3F8', color: '#374151' }}>🎓 {p.count} {p.count === 1 ? 'option' : 'options'}</span>
                  </div>

                  {/* CTAs */}
                  <button
                    onClick={() => onChoose(p.key)}
                    className="mt-5 w-full py-3 rounded-lg text-sm font-semibold transition hover:-translate-y-0.5"
                    style={meta.featured
                      ? { background: '#0056D2', color: 'white', boxShadow: '0 7px 16px rgba(36,88,206,0.3)' }
                      : { background: '#E7EEFF', color: '#0056D2' }}
                  >
                    Enroll now →
                  </button>
                  <a href={`/courses?cat=${p.key}`} className="mt-2.5 block text-center text-xs font-medium hover:underline" style={{ color: '#0056D2' }}>
                    Compare all {p.count} {p.count === 1 ? 'option' : 'options'}
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Assurance strip */}
        <div className="mt-8 rounded-[12px] bg-white px-5 py-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[13px]" style={{ border: '1px solid #E5E9F2', color: '#374151' }}>
          <span>✅ <b>Free counselling</b> before you pay</span>
          <span>💳 <b>EMI</b> on long-term batches</span>
          {showScholarship && <span>🎓 Up to <b>100% scholarship</b> via CSAT</span>}
          {phone && <span>📞 Questions? Call <a href={`tel:${phone}`} className="font-semibold" style={{ color: '#0056D2' }}>{phone}</a></span>}
        </div>
      </div>
    </section>
  );
}

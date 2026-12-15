'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import AdmissionPlans from '@/components/AdmissionPlans';
import type { Batch } from '@/data/batches';
import type { Course } from '@/data/courses';
import type { CourseCategory } from '@/data/courseCategories';
import { defaultHomeContent, type AdmissionContent, type AdmissionTestimonial } from '@/data/homeContent';

/* ─── useReveal hook ────────────────────────────────── */
function useReveal(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

/* ─── Countdown Hook ────────────────────────────────── */
function useCountdown(targetDate: Date) {
  const calc = () => {
    const diff = targetDate.getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, mins: 0, secs: 0 };
    return {
      days:  Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      mins:  Math.floor((diff % 3600000) / 60000),
      secs:  Math.floor((diff % 60000) / 1000),
    };
  };
  const [time, setTime] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setTime(calc()), 1000);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return time;
}

/* ─── Data ──────────────────────────────────────────── */
const enrollments = [
  { name: 'Ankit', city: 'Patna', time: '2 hrs ago', program: 'Offline Batch' },
  { name: 'Priya', city: 'Delhi', time: '25 mins ago', program: 'Online Batch' },
  { name: 'Rohan', city: 'Lucknow', time: '1 hr ago', program: 'Mentorship' },
  { name: 'Sneha', city: 'Mumbai', time: '3 hrs ago', program: 'Offline Batch' },
  { name: 'Vikram', city: 'Jaipur', time: '45 mins ago', program: 'Mock Tests' },
  { name: 'Kavya', city: 'Ranchi', time: '2 hrs ago', program: 'Online Batch' },
  { name: 'Arjun', city: 'Varanasi', time: '4 hrs ago', program: 'Offline Batch' },
  { name: 'Ritika', city: 'Chandigarh', time: '30 mins ago', program: 'Mentorship' },
  { name: 'Dev', city: 'Bhopal', time: '1 hr 15 mins ago', program: 'Online Batch' },
  { name: 'Ananya', city: 'Kolkata', time: '50 mins ago', program: 'Mock Tests' },
];

const recentStudents = [
  { name: 'Rahul K.', city: 'Patna', program: 'Offline Batch', time: '10 min ago', avatar: 'RK', color: '#06b6d4' },
  { name: 'Simran P.', city: 'Delhi', program: 'Online Batch', time: '28 min ago', avatar: 'SP', color: '#8b5cf6' },
  { name: 'Aman S.', city: 'Lucknow', program: 'Mentorship', time: '1 hr ago', avatar: 'AS', color: '#f59e0b' },
  { name: 'Neha B.', city: 'Ranchi', program: 'Mock Tests', time: '2 hrs ago', avatar: 'NB', color: '#ec4899' },
];

const programs = [
  {
    name: 'Offline Batch',
    icon: '🏛️',
    duration: '12 Months',
    fee: '₹75,000',
    emi: '₹6,250/mo',
    seats: 8,
    totalSeats: 30,
    color: '#0E3A8A',
    accent: '#0056D2',
    badge: '🔥 Almost Full',
    features: ['Personal mentorship', 'Daily classes 4hrs', 'Study material', '150+ mocks', 'Doubt sessions'],
  },
  {
    name: 'Online Batch',
    icon: '💻',
    duration: '12 Months',
    fee: '₹45,000',
    emi: '₹3,750/mo',
    seats: 999,
    totalSeats: 999,
    color: '#6d28d9',
    accent: '#8b5cf6',
    badge: '⭐ Most Popular',
    features: ['Live classes', 'Recorded lectures', 'Study material', '150+ mocks', 'Doubt clearing'],
  },
  {
    name: 'Mentorship',
    icon: '🎯',
    duration: '6–12 Months',
    fee: '₹1,20,000',
    emi: '₹10,000/mo',
    seats: 3,
    totalSeats: 10,
    color: '#065f46',
    accent: '#3FA9F5',
    badge: '👑 Premium',
    features: ['1-on-1 sessions', 'Personalized plan', 'All materials', 'Priority doubt', 'NLU counselling'],
  },
  {
    name: 'Mock Tests',
    icon: '📝',
    duration: '12 Months',
    fee: '₹8,999',
    emi: 'One-time',
    seats: 999,
    totalSeats: 999,
    color: '#92400e',
    accent: '#f59e0b',
    badge: '💡 Best Value',
    features: ['150+ full mocks', 'AI analytics', 'Rank predictor', 'Solutions PDF', 'Leaderboard'],
  },
];

const trustPoints = [
  { icon: '🏆', title: '5000+ NLU Selections', desc: 'Track record since 2012. Students from every batch cracked top NLUs.' },
  { icon: '👨‍🏫', title: 'NLU Alumni Faculty', desc: '20+ experts who are NLU graduates, advocates, and CLAT toppers themselves.' },
  { icon: '📝', title: '150+ Mock Tests', desc: 'Most comprehensive mock series with AI analytics and rank predictor.' },
  { icon: '🎯', title: 'Small Batches', desc: '30-seat offline limit ensures personal attention. Not just another number.' },
  { icon: '💰', title: 'EMI Available', desc: 'Flexible payment — fees never a barrier to quality education.' },
  { icon: '📱', title: 'App + Web Access', desc: 'Study anywhere via mobile app and web platform. 24/7 access.' },
];

const toppers = [
  { name: 'Aman Deep', air: 'AIR 23', college: 'NLU Delhi', avatar: 'AD', color: '#6366f1' },
  { name: 'Priya S.', air: 'AIR 47', college: 'NALSAR', avatar: 'PS', color: '#ec4899' },
  { name: 'Rohan G.', air: 'AIR 12', college: 'NLU Delhi', avatar: 'RG', color: '#f59e0b' },
  { name: 'Kavya R.', air: 'AIR 34', college: 'NALSAR', avatar: 'KR', color: '#10b981' },
];

const testimonials = [
  {
    name: 'Aman Deep Singh',
    air: 'AIR 23',
    college: 'NLU Delhi',
    year: 'CLAT 2024',
    avatar: 'AD',
    color: '#6366f1',
    quote: "CLATians gave me the structure, mentors, and mock tests I needed. The legal reasoning coaching is absolutely unmatched. Couldn't have cracked NLU Delhi without this team.",
    stars: 5,
  },
  {
    name: 'Priya Sharma',
    air: 'AIR 47',
    college: 'NALSAR Hyderabad',
    year: 'CLAT 2024',
    avatar: 'PS',
    color: '#ec4899',
    quote: 'The online program was incredibly flexible. I got personalized mentorship while studying from home. Mock analytics helped me improve 40+ ranks in final weeks.',
    stars: 5,
  },
  {
    name: 'Vikram Mishra',
    air: 'AIR 156',
    college: 'GNLU Gandhinagar',
    year: 'CLAT 2024',
    avatar: 'VM',
    color: '#0056D2',
    quote: "I was a dropper who had failed CLAT twice. CLATians' personalized approach completely changed my strategy. Third attempt — AIR 156 and GNLU confirmed.",
    stars: 5,
  },
];

const applySteps = [
  { num: '1', title: 'Call / Fill Form', desc: 'Call 8507700177 or fill the form below. Our counsellor responds within 2 hours.', icon: '📞' },
  { num: '2', title: 'Free Counselling', desc: 'Free 30-min session — expert assesses your level and recommends the right program.', icon: '🤝' },
  { num: '3', title: 'Select Program', desc: 'Choose Offline, Online, Mentorship, or Mock Tests based on your needs.', icon: '🎯' },
  { num: '4', title: 'Pay & Enroll', desc: 'Complete payment (EMI available). Access starts immediately after enrollment.', icon: '✅' },
];

/* ─── Live Enrollment Toast ─────────────────────────── */
function EnrollmentToast({ enrollments }: { enrollments: AdmissionContent['enrollments'] }) {
  const [current, setCurrent] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  const idxRef = useRef(0);

  const showNext = useCallback(() => {
    if (!enrollments.length) return undefined;
    const idx = idxRef.current % enrollments.length;
    idxRef.current += 1;
    setCurrent(idx);
    setVisible(true);
    const hideTimer = setTimeout(() => setVisible(false), 4000);
    return hideTimer;
  }, [enrollments]);

  useEffect(() => {
    if (!enrollments.length) return;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    const runToast = () => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = showNext();
    };
    const delay = setTimeout(() => {
      runToast();
      interval = setInterval(runToast, 5000);
    }, 2000);
    return () => {
      clearTimeout(delay);
      if (hideTimer) clearTimeout(hideTimer);
      if (interval) clearInterval(interval);
    };
  }, [showNext, enrollments.length]);

  if (current === null) return null;
  const enroll = enrollments[current];

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '80px',
        left: '16px',
        zIndex: 9999,
        transform: visible ? 'translateX(0)' : 'translateX(-120%)',
        transition: 'transform 0.4s cubic-bezier(0.34,1.56,0.64,1)',
        maxWidth: '280px',
        background: 'white',
        borderRadius: '14px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
        border: '1.5px solid #E5E9F2',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #0056D2, #2F7BEA)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontWeight: 700, fontSize: '13px',
        }}>
          {enroll.name[0]}
        </div>
        <div style={{
          position: 'absolute', bottom: '1px', right: '1px',
          width: '10px', height: '10px', borderRadius: '50%',
          background: '#22c55e', border: '2px solid white',
        }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#07133B', lineHeight: 1.3 }}>
          {enroll.name} from {enroll.city}
        </div>
        <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '1px' }}>
          Enrolled in {enroll.program} · {enroll.time}
        </div>
      </div>
      <button
        onClick={() => setVisible(false)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '14px', flexShrink: 0, padding: '2px' }}
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────── */
export default function AdmissionPage({
  content = defaultHomeContent.admission,
  batches = [],
  courses = [],
  categories = [],
}: {
  content?: AdmissionContent;
  batches?: Batch[];
  courses?: Course[];
  categories?: CourseCategory[];
}) {
  const heroReveal = useReveal(0.1);
  const urgencyReveal = useReveal(0.1);
  const programsReveal = useReveal(0.1);
  const stepsReveal = useReveal(0.1);
  const formReveal = useReveal(0.1);
  const testimonialsReveal = useReveal(0.1);
  const finalCtaReveal = useReveal(0.1);

  const [formData, setFormData] = useState({
    name: '', mobile: '', email: '', city: '',
    program: '', currentClass: '', requirements: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  }

  function choosePlan(program: string) {
    const known = content.formSection.programOptions.some((o) => o.value === program);
    if (known) setFormData(prev => ({ ...prev, program }));
    document.getElementById('form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const PROGRAM_LABELS = Object.fromEntries(content.formSection.programOptions.map((item) => [item.value, item.label]));
  const CLASS_LABELS = Object.fromEntries(content.formSection.classOptions.map((item) => [item.value, item.label]));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const messageParts = [
      formData.city && `City: ${formData.city}`,
      formData.currentClass && `Class: ${CLASS_LABELS[formData.currentClass] || formData.currentClass}`,
      formData.requirements && `Requirements: ${formData.requirements}`,
    ].filter(Boolean);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: formData.mobile.trim(),
          email: formData.email.trim(),
          program: PROGRAM_LABELS[formData.program] || formData.program,
          exam: 'CLAT',
          message: messageParts.join(' | '),
          source: 'admission',
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Something went wrong');
      }
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Live Enrollment Toast */}
      <EnrollmentToast enrollments={content.enrollments} />

      {/* ── HERO ── */}
      <section
        style={{
          background: 'linear-gradient(180deg,#E7EEFF 0%,#F5F8FF 60%,#FFFFFF 100%)',
          position: 'relative',
          overflow: 'hidden',
          paddingTop: '40px',
          paddingBottom: '40px',
        }}
      >
        {/* Animated orbs */}
        <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,86,210,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-60px', left: '-60px', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(63,169,245,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '30%', left: '30%', width: '200px', height: '200px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div
          ref={heroReveal.ref}
          className="max-w-7xl mx-auto px-4 md:px-10 grid grid-cols-1 md:grid-cols-5 gap-8 md:gap-10 items-center"
          style={{
            opacity: heroReveal.visible ? 1 : 0,
            transform: heroReveal.visible ? 'translateY(0)' : 'translateY(30px)',
            transition: 'opacity 0.6s ease, transform 0.6s ease',
          }}
        >
          {/* Left 3 cols */}
          <div className="md:col-span-3">
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              background: 'rgba(0,86,210,0.15)', border: '1px solid rgba(0,86,210,0.3)',
              borderRadius: '99px', padding: '6px 14px', marginBottom: '20px',
            }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0056D2', animation: 'pulse 2s infinite' }} />
              <span style={{ color: '#0056D2', fontSize: '12px', fontWeight: 700, letterSpacing: '0.05em' }}>
                {content.hero.eyebrow}
              </span>
            </div>

            <h1 style={{
              color: '#07133B', fontWeight: 700, fontSize: 'clamp(28px, 4vw, 48px)',
              lineHeight: 1.15, marginBottom: '16px',
            }}>
              {content.hero.title}<br />
              <span style={{ color: '#0056D2' }}>{content.hero.highlight}</span>
            </h1>

            <p style={{ color: '#4B5563', fontSize: '16px', marginBottom: '28px', lineHeight: 1.6 }}>
              <span style={{ color: '#C2410C', fontWeight: 700 }}>{content.hero.descriptionPrefix}</span>{' '}
              {content.hero.descriptionSuffix}
            </p>

            {/* Trust badges */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '32px' }}>
              {content.hero.badges.map(badge => (
                <span key={badge} style={{
                  background: 'white', boxShadow: '0 2px 8px rgba(99,99,99,0.15)', border: '1px solid #DCE4F5',
                  borderRadius: '8px', padding: '6px 12px',
                  color: '#374151', fontSize: '12px', fontWeight: 600,
                }}>
                  {badge}
                </span>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3">
              <a href={content.hero.primaryHref}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#0056D2', color: 'white', fontWeight: 700, fontSize: '14px', padding: '14px 24px', borderRadius: '12px', textDecoration: 'none', boxShadow: '0 4px 20px rgba(0,86,210,0.4)' }}>
                {content.hero.primaryCta}
              </a>
              <a href={content.hero.secondaryHref} target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#25D366', color: 'white', fontWeight: 700, fontSize: '14px', padding: '14px 24px', borderRadius: '12px', textDecoration: 'none', boxShadow: '0 7px 16px rgba(37,211,102,0.25)' }}>
                {content.hero.secondaryCta}
              </a>
            </div>
          </div>

          {/* Right 2 cols — Quick apply card */}
          <div id="quick-apply" className="md:col-span-2 bg-white rounded-[16px] overflow-hidden" style={{ boxShadow: '0 12px 28px rgba(36,88,206,0.18)', border: '1px solid #DCE6FF' }}>
            <div className="px-5 py-3.5 text-white" style={{ background: 'linear-gradient(90deg,#0047B3,#0056D2,#3FA9F5)' }}>
              <div className="text-[15px] font-bold">Book your seat — free counselling</div>
              <div className="text-xs" style={{ color: 'rgba(255,255,255,0.85)' }}>Our counsellor calls you within 2 hours</div>
            </div>
            {submitted ? (
              <div className="px-5 py-8 text-center">
                <div className="text-4xl mb-2">🎉</div>
                <div className="font-bold text-base" style={{ color: '#111827' }}>Request received!</div>
                <p className="mt-1 text-sm" style={{ color: '#4B5563' }}>We&apos;ll call you on {formData.mobile || 'your number'} shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="px-5 py-5 space-y-3">
                <input name="name" value={formData.name} onChange={handleChange} required placeholder="Full name"
                  className="w-full rounded-lg px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-[#B8D0FF]" style={{ border: '1px solid #DCE4F5', color: '#111827' }} />
                <input name="mobile" value={formData.mobile} onChange={handleChange} required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} placeholder="10-digit mobile number"
                  className="w-full rounded-lg px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-[#B8D0FF]" style={{ border: '1px solid #DCE4F5', color: '#111827' }} />
                <select name="program" value={formData.program} onChange={handleChange} required
                  className="w-full rounded-lg px-3.5 py-3 text-sm outline-none bg-white focus:ring-2 focus:ring-[#B8D0FF]" style={{ border: '1px solid #DCE4F5', color: formData.program ? '#111827' : '#6B7280' }}>
                  <option value="">Program interested in</option>
                  {content.formSection.programOptions.map((o) => <option key={o.value} value={o.value}>{o.label.split(' — ')[0]}</option>)}
                </select>
                {error && <p className="text-xs" style={{ color: '#DC2626' }}>{error}</p>}
                <button type="submit" disabled={submitting}
                  className="w-full py-3.5 rounded-lg text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:opacity-60"
                  style={{ background: '#0056D2', boxShadow: '0 7px 16px rgba(36,88,206,0.3)' }}>
                  {submitting ? 'Sending…' : 'Get a callback →'}
                </button>
                <div className="flex items-center justify-between text-[11px] pt-1" style={{ color: '#6B7280' }}>
                  <span>🔒 No spam. 100% free.</span>
                  <a href="#plans" className="font-semibold" style={{ color: '#0056D2' }}>See fees &amp; plans ↓</a>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ── URGENCY STRIP ── */}
      <div
        ref={urgencyReveal.ref}
        style={{
          background: 'linear-gradient(90deg, #0047B3, #0056D2, #0047B3)',
          padding: '12px 0',
          overflow: 'hidden',
          opacity: urgencyReveal.visible ? 1 : 0,
          transition: 'opacity 0.5s ease',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexWrap: 'wrap', gap: '8px',
        }}>
          <span style={{ color: 'white', fontWeight: 700, fontSize: '13px', textAlign: 'center', padding: '0 16px' }}>
            {content.urgencyText}
          </span>
        </div>
      </div>

      {/* ── PLANS & FEES ── */}
      <AdmissionPlans
        courses={courses}
        categories={categories}
        batches={batches}
        onChoose={choosePlan}
        showScholarship={content.scholarship.enabled}
      />

      {/* ── CSAT 2026 SCHOLARSHIP TEST ── */}
      {content.scholarship.enabled && <CsatSection scholarship={content.scholarship} />}

      {/* ── TESTIMONIALS ── */}
      <section style={{ background: 'white', padding: '72px 0' }}>
        <div className="max-w-7xl mx-auto px-4 md:px-10">
          <div
            ref={testimonialsReveal.ref}
            style={{
              opacity: testimonialsReveal.visible ? 1 : 0,
              transform: testimonialsReveal.visible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'opacity 0.6s ease, transform 0.6s ease',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '48px' }}>
              <span style={{
                background: '#E7EEFF', color: '#0056D2', fontSize: '12px', fontWeight: 700,
                padding: '6px 14px', borderRadius: '99px', display: 'inline-block', marginBottom: '12px',
              }}>
                {content.testimonialsSection.eyebrow}
              </span>
              <h2 style={{ color: '#1043E9', fontWeight: 700, fontSize: 'clamp(24px, 3vw, 36px)', marginBottom: '10px' }}>
                {content.testimonialsSection.title}
              </h2>
              <p style={{ color: '#6B7280', fontSize: '15px' }}>
                {content.testimonialsSection.subtitle}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {content.testimonialsSection.testimonials.map((t) => (
                <TestimonialCard key={t.name} t={t} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW TO APPLY ── */}
      <section style={{ background: 'white' }} className="py-10 md:py-[72px]">
        <div className="max-w-7xl mx-auto px-4 md:px-10">
          <div
            ref={stepsReveal.ref}
            style={{
              opacity: stepsReveal.visible ? 1 : 0,
              transform: stepsReveal.visible ? 'translateY(0)' : 'translateY(30px)',
              transition: 'opacity 0.6s ease, transform 0.6s ease',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '48px' }}>
              <span style={{
                background: '#EFF6FF', color: '#3b82f6', fontSize: '12px', fontWeight: 700,
                padding: '6px 14px', borderRadius: '99px', display: 'inline-block', marginBottom: '12px',
              }}>
                {content.processSection.eyebrow}
              </span>
              <h2 style={{ color: '#1043E9', fontWeight: 700, fontSize: 'clamp(24px, 3vw, 36px)', marginBottom: '10px' }}>
                {content.processSection.title}
              </h2>
              <p style={{ color: '#6B7280', fontSize: '15px' }}>{content.processSection.subtitle}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', position: 'relative' }}>
              {content.processSection.steps.map((step, idx) => (
                <div key={step.num} style={{ textAlign: 'center', position: 'relative' }}>
                  {/* Dashed connector */}
                  {idx < content.processSection.steps.length - 1 && (
                    <div style={{
                      position: 'absolute', top: '28px', left: 'calc(50% + 32px)',
                      width: 'calc(100% - 64px)', height: '2px',
                      borderTop: '2px dashed #D1D5DB',
                      display: 'none',
                    }}
                      className="md:block"
                    />
                  )}

                  {/* Number circle */}
                  <div style={{
                    width: '56px', height: '56px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, #0047B3, #0056D2 60%, #3FA9F5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 16px',
                    boxShadow: '0 4px 16px rgba(7,19,59,0.25)',
                    fontSize: '20px', fontWeight: 700, color: 'white',
                    position: 'relative',
                  }}>
                    {step.num}
                  </div>

                  <div style={{ fontSize: '24px', marginBottom: '8px' }}>{step.icon}</div>

                  <div style={{
                    background: 'white', borderRadius: '16px',
                    border: '1.5px solid #E5E9F2',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                    padding: '16px',
                  }}>
                    <h3 style={{ color: '#07133B', fontWeight: 700, fontSize: '15px', marginBottom: '6px' }}>
                      {step.title}
                    </h3>
                    <p style={{ color: '#6B7280', fontSize: '12px', lineHeight: 1.6 }}>{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FORM + TRUST SIDEBAR ── */}
      <section style={{ background: '#F2F3F8' }} className="py-10 md:py-14 scroll-mt-16" id="form">
        <div className="max-w-7xl mx-auto px-4 md:px-10">
          <div
            ref={formReveal.ref}
            className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 lg:gap-8 items-stretch"
            style={{
              opacity: formReveal.visible ? 1 : 0,
              transform: formReveal.visible ? 'translateY(0)' : 'translateY(24px)',
              transition: 'opacity 0.6s ease, transform 0.6s ease',
            }}
          >
            {/* Form Card */}
            <div
              className="bg-white rounded-[20px] p-6 md:p-8 flex flex-col justify-between"
              style={{
                border: '1.5px solid #E5E9F2',
                boxShadow: '0 4px 20px rgba(15, 23, 42, 0.06)',
              }}
            >
              <div>
                <span style={{
                  background: '#E7EEFF', color: '#0056D2', fontSize: '12px', fontWeight: 700,
                  padding: '6px 14px', borderRadius: '99px', display: 'inline-block', marginBottom: '12px',
                }}>
                  {content.formSection.eyebrow}
                </span>
                <h2 style={{ color: '#1043E9', fontWeight: 700, fontSize: 'clamp(22px, 2.5vw, 30px)', marginBottom: '6px' }}>
                  {content.formSection.title}
                </h2>
                <p style={{ color: '#6B7280', fontSize: '14px', marginBottom: '22px' }}>
                  {content.formSection.subtitle}
                </p>

                {submitted ? (
                  <div style={{
                    background: '#E7EEFF', border: '2px solid #0056D2',
                    borderRadius: '16px', padding: '32px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎉</div>
                    <h3 style={{ color: '#07133B', fontWeight: 700, fontSize: '18px', marginBottom: '6px' }}>
                      {content.formSection.successTitle}
                    </h3>
                    <p style={{ color: '#374151', fontSize: '13px' }}>
                      {content.formSection.successText} {formData.mobile ? `(${formData.mobile})` : ''}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Full Name */}
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                          Full Name *
                        </label>
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          placeholder="Your full name"
                          required
                          style={{
                            width: '100%', padding: '11px 14px', fontSize: '14px',
                            border: '1.5px solid #E5E9F2', borderRadius: '11px',
                            outline: 'none', background: '#F9FAFC', color: '#07133B',
                            boxSizing: 'border-box',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                          onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                        />
                      </div>

                      {/* Mobile */}
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                          Mobile Number *
                        </label>
                        <input
                          type="tel"
                          name="mobile"
                          value={formData.mobile}
                          onChange={handleChange}
                          placeholder="10-digit mobile number"
                          required
                          pattern="[0-9]{10}"
                          style={{
                            width: '100%', padding: '11px 14px', fontSize: '14px',
                            border: '1.5px solid #E5E9F2', borderRadius: '11px',
                            outline: 'none', background: '#F9FAFC', color: '#07133B',
                            boxSizing: 'border-box',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                          onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Email */}
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                          Email Address
                        </label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="your@email.com"
                          style={{
                            width: '100%', padding: '11px 14px', fontSize: '14px',
                            border: '1.5px solid #E5E9F2', borderRadius: '11px',
                            outline: 'none', background: '#F9FAFC', color: '#07133B',
                            boxSizing: 'border-box',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                          onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                        />
                      </div>

                      {/* City */}
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                          City / State
                        </label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          placeholder="e.g. Patna, Bihar"
                          style={{
                            width: '100%', padding: '11px 14px', fontSize: '14px',
                            border: '1.5px solid #E5E9F2', borderRadius: '11px',
                            outline: 'none', background: '#F9FAFC', color: '#07133B',
                            boxSizing: 'border-box',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                          onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Program */}
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                          Program Interested In *
                        </label>
                        <select
                          name="program"
                          value={formData.program}
                          onChange={handleChange}
                          required
                          style={{
                            width: '100%', padding: '11px 14px', fontSize: '14px',
                            border: '1.5px solid #E5E9F2', borderRadius: '11px',
                            outline: 'none', background: '#F9FAFC', color: '#374151',
                            boxSizing: 'border-box',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                          onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                        >
                          <option value="">Select program</option>
                          {content.formSection.programOptions.map((option) => (
                            <option key={option.value} value={option.value}>{option.label.split(' — ')[0]}</option>
                          ))}
                        </select>
                      </div>

                      {/* Current Class */}
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                          Current Class / Year
                        </label>
                        <select
                          name="currentClass"
                          value={formData.currentClass}
                          onChange={handleChange}
                          style={{
                            width: '100%', padding: '11px 14px', fontSize: '14px',
                            border: '1.5px solid #E5E9F2', borderRadius: '11px',
                            outline: 'none', background: '#F9FAFC', color: '#374151',
                            boxSizing: 'border-box',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                          onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                        >
                          <option value="">Select</option>
                          {content.formSection.classOptions.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Requirements */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                        Any specific requirements? <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(optional)</span>
                      </label>
                      <textarea
                        name="requirements"
                        value={formData.requirements}
                        onChange={handleChange}
                        placeholder="Scholarship need, preferred batch timing, etc."
                        rows={3}
                        style={{
                          width: '100%', padding: '11px 14px', fontSize: '14px',
                          border: '1.5px solid #E5E9F2', borderRadius: '11px',
                          outline: 'none', background: '#F9FAFC', color: '#07133B',
                          resize: 'vertical', fontFamily: 'inherit',
                          boxSizing: 'border-box',
                          transition: 'border-color .2s ease, background-color .2s ease',
                        }}
                        onFocus={e => { e.target.style.borderColor = '#0056D2'; e.target.style.background = 'white'; }}
                        onBlur={e => { e.target.style.borderColor = '#E5E9F2'; e.target.style.background = '#F9FAFC'; }}
                      />
                    </div>

                    {error && (
                      <p style={{ color: '#dc2626', fontSize: '13px', fontWeight: 600, margin: 0 }}>
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        width: '100%', padding: '14px',
                        background: 'linear-gradient(135deg, #0056D2, #2F7BEA)',
                        color: 'white', fontWeight: 700, fontSize: '15px',
                        borderRadius: '12px', border: 'none',
                        cursor: submitting ? 'not-allowed' : 'pointer',
                        opacity: submitting ? 0.7 : 1,
                        boxShadow: '0 4px 20px rgba(0,86,210,0.35)',
                        transition: 'transform .2s ease, box-shadow .2s ease',
                      }}
                      onMouseEnter={e => {
                        if (submitting) return;
                        (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
                        (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 28px rgba(0,86,210,0.45)';
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                        (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(0,86,210,0.35)';
                      }}
                    >
                      {submitting ? content.formSection.submittingLabel : content.formSection.submitLabel}
                    </button>

                    <p style={{ textAlign: 'center', fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>
                      {content.formSection.directCallText} <a href={content.trustSection.callHref} style={{ color: '#0056D2', fontWeight: 700, textDecoration: 'none' }}>{content.trustSection.callHref.replace('tel:', '')}</a>
                      <span style={{ margin: '0 6px', color: '#D1D5DB' }}>·</span>
                      {content.formSection.responseText}
                    </p>
                  </form>
                )}
              </div>
            </div>

            {/* Trust Sidebar */}
            <div
              className="flex flex-col justify-between"
              style={{
                background: 'white', borderRadius: '20px',
                border: '1.5px solid #E5E9F2',
                boxShadow: '0 4px 20px rgba(15, 23, 42, 0.06)',
                overflow: 'hidden',
              }}
            >
              {/* Header */}
              <div style={{
                background: 'linear-gradient(135deg, #07133B, #0E3A8A)',
                padding: '20px 24px',
              }}>
                <h3 style={{ color: 'white', fontWeight: 700, fontSize: '17px', marginBottom: '4px' }}>
                  {content.trustSection.title}
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>
                  {content.trustSection.subtitle}
                </p>
              </div>

              <div style={{ padding: '20px 24px' }}>
                {/* Trust points */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                  {content.trustSection.points.map((tp) => (
                    <div key={tp.title} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <span style={{ fontSize: '20px', flexShrink: 0, lineHeight: 1.3 }}>{tp.icon}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13px', color: '#07133B', marginBottom: '2px' }}>{tp.title}</div>
                        <div style={{ fontSize: '11px', color: '#6B7280', lineHeight: 1.5 }}>{tp.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Toppers bar */}
                <div style={{
                  background: '#F2F3F8', borderRadius: '14px',
                  border: '1.5px solid #E5E9F2', padding: '14px',
                  marginBottom: '16px',
                }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {content.trustSection.toppersTitle}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {content.trustSection.toppers.map((t) => (
                      <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: '30px', height: '30px', borderRadius: '50%',
                          background: t.color, display: 'flex', alignItems: 'center',
                          justifyContent: 'center', color: 'white', fontSize: '10px', fontWeight: 700, flexShrink: 0,
                        }}>{t.avatar}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#07133B' }}>{t.name}</div>
                          <div style={{ fontSize: '10px', color: '#6B7280' }}>{t.college}</div>
                        </div>
                        <span style={{
                          background: '#E7EEFF', color: '#0056D2',
                          fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '99px', flexShrink: 0,
                        }}>
                          {t.air}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rating */}
                <div style={{
                  textAlign: 'center', padding: '12px',
                  background: '#FFFBEB', borderRadius: '12px', marginBottom: '14px',
                  border: '1px solid #FDE68A',
                }}>
                  <div style={{ fontSize: '18px', marginBottom: '2px' }}>{content.trustSection.ratingStars}</div>
                  <div style={{ fontWeight: 700, fontSize: '16px', color: '#92400e' }}>{content.trustSection.ratingScore}</div>
                  <div style={{ fontSize: '11px', color: '#78716c', marginTop: '2px' }}>{content.trustSection.ratingText}</div>
                </div>

                {/* Call button */}
                <a
                  href={content.trustSection.callHref}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                    background: 'linear-gradient(135deg, #0056D2, #2F7BEA)',
                    color: 'white', fontWeight: 700, fontSize: '14px',
                    padding: '12px', borderRadius: '12px', textDecoration: 'none',
                    boxShadow: '0 3px 12px rgba(0,86,210,0.3)',
                  }}
                >
                  {content.trustSection.callLabel}
                </a>
                <p style={{ textAlign: 'center', fontSize: '11px', color: '#9CA3AF', marginTop: '6px' }}>
                  {content.trustSection.note}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <FaqSection faq={content.faq} />

      {/* ── FINAL CTA BANNER ── */}
      <section ref={finalCtaReveal.ref} className="bg-white py-10 md:py-14"
        style={{ opacity: finalCtaReveal.visible ? 1 : 0, transform: finalCtaReveal.visible ? 'none' : 'translateY(30px)', transition: 'opacity 0.6s ease, transform 0.6s ease' }}>
        <div className="max-w-7xl mx-auto px-4 md:px-10">
          <div className="relative overflow-hidden rounded-[16px] px-6 md:px-12 py-10 md:py-14 text-center"
            style={{ background: 'linear-gradient(120deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}>
            <span className="absolute -right-16 -bottom-24 w-80 h-80 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
            <span className="absolute -left-10 -top-16 w-48 h-48 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
            <div className="relative">
              <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-4" style={{ background: '#FFC531', color: '#3A2A00' }}>
                {content.finalCta.eyebrow}
              </span>
              <h2 className="font-bold text-white leading-tight" style={{ fontSize: 'clamp(26px, 4vw, 42px)' }}>
                {content.finalCta.title}
              </h2>
              <p className="mt-3 mx-auto max-w-xl text-[15px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.85)' }}>
                {content.finalCta.subtitle}
              </p>
              <div className="mt-7 flex gap-3 flex-wrap justify-center">
                <a href={content.finalCta.primaryHref} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white text-sm font-semibold transition hover:-translate-y-0.5" style={{ color: '#0056D2' }}>
                  {content.finalCta.primaryLabel}
                </a>
                <a href={content.finalCta.secondaryHref} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg text-sm font-semibold text-white transition hover:bg-white/20" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.35)' }}>
                  {content.finalCta.secondaryLabel}
                </a>
              </div>
              <p className="mt-4 text-xs" style={{ color: 'rgba(255,255,255,0.7)' }}>{content.finalCta.note}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── MOBILE STICKY BAR ── */}
      <div
        className="flex md:hidden"
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          zIndex: 9998,
          boxShadow: '0 -4px 20px rgba(0,0,0,0.15)',
        }}
      >
        <a
          href={content.stickyBar.callHref}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
            background: '#0056D2', color: 'white', fontWeight: 700, fontSize: '14px',
            padding: '14px', textDecoration: 'none',
          }}
        >
          {content.stickyBar.callLabel}
        </a>
        <a
          href={content.stickyBar.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
            background: '#25D366', color: 'white', fontWeight: 700, fontSize: '14px',
            padding: '14px', textDecoration: 'none',
          }}
        >
          {content.stickyBar.whatsappLabel}
        </a>
      </div>

      {/* Bottom padding for mobile sticky bar */}
      <div className="md:hidden" style={{ height: '54px' }} />
    </>
  );
}

/* ─── Testimonial Card ───────────────────────────────── */
type Testimonial = AdmissionTestimonial;

function TestimonialCard({ t }: { t: Testimonial }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: 'white',
        borderRadius: '18px',
        border: '1.5px solid #E5E9F2',
        boxShadow: hovered ? '0 10px 32px rgba(0,0,0,0.10)' : '0 2px 6px rgba(0,0,0,0.04)',
        padding: '22px',
        transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'transform .22s ease, box-shadow .22s ease',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      {/* College badge */}
      <div style={{
        position: 'absolute', top: '16px', right: '16px',
        background: t.color + '20', color: t.color,
        fontSize: '10px', fontWeight: 700, padding: '3px 10px', borderRadius: '99px',
      }}>
        {t.college}
      </div>

      {/* Quote mark */}
      <div style={{ fontSize: '48px', fontWeight: 700, color: '#0056D2', lineHeight: 1, marginBottom: '4px', marginTop: '-6px' }}>
        &ldquo;
      </div>

      {/* Stars */}
      <div style={{ color: '#f59e0b', fontSize: '13px', marginBottom: '10px' }}>
        {'⭐'.repeat(t.stars)}
      </div>

      {/* Quote */}
      <p style={{ color: 'rgba(0,0,0,0.78)', fontSize: '13px', lineHeight: 1.65, flex: 1, marginBottom: '16px' }}>
        {t.quote}
      </p>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 'auto' }}>
        <div style={{
          width: '38px', height: '38px', borderRadius: '50%',
          background: t.color, display: 'flex', alignItems: 'center',
          justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '12px', flexShrink: 0,
        }}>
          {t.avatar}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '13px', color: '#07133B' }}>{t.name}</div>
          <div style={{ fontSize: '11px', color: '#0056D2', fontWeight: 600 }}>{t.air} · {t.year}</div>
        </div>
      </div>
    </div>
  );
}

/* ─── CSAT 2026 Scholarship Section ─────────────────── */
const scholarshipSlabs = [
  { marks: '49–50', discount: '100%', bg: '#fef3c7', color: '#92400e', badge: '🏆 Full Scholarship' },
  { marks: '46–48', discount: '70%',  bg: '#dcfce7', color: '#166534', badge: '🥇 Gold' },
  { marks: '41–45', discount: '50%',  bg: '#dbeafe', color: '#1d4ed8', badge: '🥈 Silver' },
  { marks: '36–40', discount: '40%',  bg: '#ede9fe', color: '#6d28d9', badge: '🥉 Bronze' },
  { marks: '31–35', discount: '35%',  bg: '#fce7f3', color: '#be185d', badge: '' },
  { marks: '26–30', discount: '30%',  bg: '#ffedd5', color: '#c2410c', badge: '' },
  { marks: '21–25', discount: '25%',  bg: '#f0fdf4', color: '#15803d', badge: '' },
  { marks: '16–20', discount: '20%',  bg: '#f0f9ff', color: '#0369a1', badge: '' },
  { marks: 'Up to 15', discount: '15%', bg: '#fafafa', color: '#374151', badge: '' },
];

function CsatSection({ scholarship }: { scholarship: AdmissionContent['scholarship'] }) {
  const target = new Date(scholarship.date);
  const { days, hours, mins, secs } = useCountdown(target);
  const hasActiveCountdown = days + hours + mins + secs > 0;

  return (
    <section className="py-8 md:py-12" style={{ background: 'linear-gradient(180deg,#F5F8FF 0%,#E7EEFF 100%)' }}>
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        {/* Header */}
        <div className="text-center mb-6 md:mb-8">
          <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 mb-3 text-xs font-semibold" style={{ background: '#FDF0DC', border: '1px solid #F6DDB4', color: '#A1450F' }}>
            🎓 {scholarship.eyebrow}
          </span>
          <h2 className="font-bold leading-tight" style={{ color: '#111827', fontSize: 'clamp(24px, 3.2vw, 38px)' }}>
            {scholarship.title}{' '}
            <span style={{ color: '#1043E9' }}>{scholarship.highlight}</span>
          </h2>
          <p className="mt-2 mx-auto max-w-xl text-[14px] md:text-[15px]" style={{ color: '#4B5563' }}>
            {scholarship.subtitle}{' '}
            <span className="font-semibold" style={{ color: '#A1450F' }}>{scholarship.note}</span>
          </p>

          {/* Countdown or Active Registration Pill */}
          {hasActiveCountdown ? (
            <div className="flex justify-center gap-2 md:gap-3.5 mt-5">
              {[
                { val: String(days).padStart(2, '0'), label: 'Days' },
                { val: String(hours).padStart(2, '0'), label: 'Hours' },
                { val: String(mins).padStart(2, '0'), label: 'Mins' },
                { val: String(secs).padStart(2, '0'), label: 'Secs' },
              ].map(({ val, label }, i) => (
                <div key={label} className="flex items-center gap-2 md:gap-3.5">
                  <div className="text-center">
                    <div className="bg-white rounded-[12px] px-3.5 md:px-5 py-2.5 md:py-3 min-w-[60px] md:min-w-[78px]" style={{ boxShadow: '0 2px 8px rgba(15,23,42,0.08)', border: '1px solid #E5E9F2' }}>
                      <div className="font-bold leading-none text-[24px] md:text-[32px]" style={{ color: '#0056D2', fontVariantNumeric: 'tabular-nums' }}>{val}</div>
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#6B7280' }}>{label}</div>
                  </div>
                  {i < 3 && <span className="font-bold text-xl mb-4" style={{ color: '#B8D0FF' }}>:</span>}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold" style={{ color: '#0F7A4E', border: '1px solid #BBF7D0', boxShadow: '0 2px 6px rgba(15,23,42,0.06)' }}>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Registrations Open Now — Apply Today
            </div>
          )}
        </div>

        {/* Slabs + CTA (equal height, aligned columns) */}
        <div className="grid lg:grid-cols-[1.15fr_1fr] gap-5 lg:gap-6 items-stretch">
          {/* Scholarship Slabs */}
          <div className="bg-white rounded-[16px] p-5 md:p-6 flex flex-col justify-between h-full" style={{ boxShadow: '0 4px 16px rgba(15,23,42,0.08)', border: '1px solid #E5E9F2' }}>
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-100">
                <h3 className="font-bold text-[17px]" style={{ color: '#111827' }}>{scholarship.slabsTitle}</h3>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: '#E7EEFF', color: '#0056D2' }}>
                  Merit-Based Waiver
                </span>
              </div>
              <div className="flex flex-col divide-y divide-slate-100">
                {scholarship.slabs.map((slab) => (
                  <div key={slab.marks} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                      <span className="text-[13px] font-semibold min-w-[88px]" style={{ color: '#1F2937' }}>{slab.marks} marks</span>
                      {slab.badge && (
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap" style={{ background: slab.bg, color: slab.color }}>
                          {slab.badge}
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-base md:text-lg flex-shrink-0" style={{ color: '#0056D2' }}>
                      {slab.discount} <span className="text-[11px] font-medium" style={{ color: '#6B7280' }}>off</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 pt-3 border-t border-slate-100 text-xs" style={{ color: '#6B7280' }}>
              Scholarship applies directly to your chosen CLATians batch tuition fee.
            </p>
          </div>

          {/* CTA Card */}
          <div
            className="relative overflow-hidden rounded-[16px] p-6 md:p-7 text-white flex flex-col justify-between h-full"
            style={{ background: 'linear-gradient(140deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)', boxShadow: '0 10px 24px rgba(36,88,206,0.25)' }}
          >
            <span className="absolute -right-12 -bottom-16 w-56 h-56 rounded-full pointer-events-none" style={{ background: 'rgba(255,255,255,0.08)' }} />
            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ background: 'rgba(255,255,255,0.16)' }}>
                  {scholarship.cardIcon}
                </span>
                <h3 className="font-bold text-xl leading-snug">{scholarship.cardTitle}</h3>
              </div>
              <p className="text-[13px] leading-relaxed mb-5" style={{ color: 'rgba(255,255,255,0.88)' }}>{scholarship.cardText}</p>
              <div className="flex flex-col gap-2.5 mb-6">
                {scholarship.cardPoints.map((pt) => (
                  <div key={pt} className="flex items-start gap-2.5 text-[13px]" style={{ color: 'rgba(255,255,255,0.95)' }}>
                    <span className="font-bold flex-shrink-0" style={{ color: '#FFC531' }}>✓</span>
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <a href={scholarship.primaryHref} className="flex items-center justify-center gap-2 py-3 rounded-lg bg-white text-sm font-semibold mb-2.5 transition hover:-translate-y-0.5 shadow-sm" style={{ color: '#0056D2' }}>
                {scholarship.primaryLabel}
              </a>
              <a href={scholarship.secondaryHref} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-semibold text-white transition hover:bg-white/20" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.3)' }}>
                {scholarship.secondaryLabel}
              </a>
              <p className="text-center text-[11px] mt-3" style={{ color: 'rgba(255,255,255,0.75)' }}>{scholarship.footnote}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Free Resources Section ─────────────────────────── */
const freeResources = [
  { icon: '📚', title: 'Free CLAT Study Material', desc: 'Comprehensive notes covering all 5 sections of CLAT — English, GK, Legal, Logical & Quant. Updated for CLAT 2026.', cta: 'Download Free', href: 'https://wa.me/918507700177?text=I want free CLAT study material', color: '#6366f1', bg: '#eef2ff' },
  { icon: '📝', title: 'Free Mock Test', desc: 'Experience the real CLAT exam interface. Full 120-question mock with detailed solutions and rank predictor.', cta: 'Attempt Free Mock', href: 'https://wa.me/918507700177?text=I want to attempt a free mock test', color: '#0891b2', bg: '#e0f2fe' },
  { icon: '🤝', title: 'Free Strategy Session', desc: '1-on-1 session with our expert mentors. Get a personalised study plan based on your current level and target NLU.', cta: 'Book Free Session', href: 'https://wa.me/918507700177?text=I want a free strategy session', color: '#0056D2', bg: '#E7EEFF' },
];

function FreeResourcesSection({ resources }: { resources: AdmissionContent['freeResources'] }) {
  return (
    <section className="py-10 md:py-16" style={{ background: '#F2F3F8' }}>
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="text-center mb-8 md:mb-10">
          <span className="inline-block text-xs font-semibold px-3.5 py-1.5 rounded-full mb-3" style={{ background: '#E7EEFF', color: '#0056D2' }}>{resources.eyebrow}</span>
          <h2 className="font-bold" style={{ color: '#1043E9', fontSize: 'clamp(22px, 3vw, 34px)' }}>{resources.title}</h2>
          <p className="mt-2 mx-auto max-w-md text-[15px]" style={{ color: '#6B7280' }}>{resources.subtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.items.map((r) => (
            <div key={r.title} className="group bg-white rounded-[12px] overflow-hidden flex flex-col transition hover:-translate-y-1" style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}>
              <div className="relative px-6 pt-6 pb-5 flex items-center gap-4" style={{ background: 'linear-gradient(135deg,#E7EEFF,#F5F8FF)' }}>
                <span className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-3xl" style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.15)' }}>{r.icon}</span>
                <span className="absolute top-3 right-3 text-[10px] font-bold px-2.5 py-0.5 rounded-full" style={{ background: '#CAF4DE', color: '#0F7A4E' }}>FREE</span>
                <h3 className="font-semibold text-base leading-snug pr-10" style={{ color: '#111827' }}>{r.title}</h3>
              </div>
              <div className="px-6 py-5 flex-1 flex flex-col">
                <p className="text-[13px] leading-relaxed flex-1 mb-5" style={{ color: '#4B5563' }}>{r.desc}</p>
                <a href={r.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 py-3 rounded-lg text-[13px] font-semibold text-white transition group-hover:brightness-110" style={{ background: '#0056D2' }}>
                  {r.cta} →
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── FAQ Section ────────────────────────────────────── */
const faqs = [
  { q: 'Is the Scholarship Test online or offline?', a: 'The CSAT 2026 test is conducted at our Patna centre (Boring Road). For outstation students, we also offer an online proctored mode. Call 8507700177 to confirm your preferred mode.' },
  { q: 'Is personal mentorship included in all programs?', a: 'Personal mentorship is a standard feature in our Offline Batch and Mentorship programs. Online Batch students get group doubt-clearing sessions. Our 1-on-1 Mentorship program includes unlimited 1-on-1 sessions.' },
  { q: 'Do you provide mock test analytics?', a: 'Yes! All enrolled students get access to our AI-powered analytics dashboard. It shows section-wise performance, time management analysis, rank prediction, and personalized improvement suggestions.' },
  { q: 'Is EMI available for fees?', a: 'Yes, EMI options are available for all programs. You can pay in 3–12 monthly instalments. Call us to discuss your preferred EMI plan. Zero-cost EMI available on select payment methods.' },
  { q: 'What if I am from outside Patna?', a: 'Our Online Batch is designed for students across India. For Offline Batch, we have hostel tie-ups near our Patna centre. Many students from Bihar, Jharkhand, UP, and Delhi study with us.' },
  { q: 'Can I switch from Online to Offline mid-session?', a: 'Yes, subject to seat availability. Any fee difference will need to be paid. Contact our admissions team at 8507700177 to initiate the switch.' },
];

function FaqSection({ faq }: { faq: AdmissionContent['faq'] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="bg-white py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-10 grid lg:grid-cols-[1fr_360px] gap-6 lg:gap-10 items-start">
        <div>
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#0056D2' }}>{faq.eyebrow}</p>
            <h2 className="font-bold leading-tight" style={{ color: '#1043E9', fontSize: 'clamp(22px, 3vw, 34px)' }}>{faq.title}</h2>
            <p className="mt-1 text-sm" style={{ color: '#6B7280' }}>{faq.subtitle}</p>
          </div>
          <div className="space-y-3">
            {faq.items.map((item, i) => {
              const isOpen = open === i;
              return (
                <div key={item.q} className="rounded-[10px] bg-white overflow-hidden transition"
                  style={{ border: `1px solid ${isOpen ? '#B8D0FF' : '#E5E9F2'}`, boxShadow: isOpen ? '0 7px 16px rgba(36,88,206,0.12)' : '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                    className="w-full flex items-center gap-3 px-4 md:px-5 py-4 text-left">
                    <span className="flex-shrink-0 text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center"
                      style={{ background: isOpen ? '#0056D2' : '#E7EEFF', color: isOpen ? 'white' : '#0056D2' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="flex-1 font-semibold text-sm md:text-[15px] leading-snug" style={{ color: '#111' }}>{item.q}</span>
                    <span className="flex-shrink-0 text-xl leading-none transition-transform" style={{ color: '#0056D2', transform: isOpen ? 'rotate(45deg)' : 'none' }}>+</span>
                  </button>
                  {isOpen && (
                    <div className="px-4 md:px-5 pb-4 pl-14 md:pl-[60px] text-sm leading-relaxed" style={{ color: '#4B5563' }}>{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Help card */}
        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="relative overflow-hidden rounded-[14px] p-6 text-white"
            style={{ background: 'linear-gradient(140deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}>
            <span className="absolute -right-10 -bottom-14 w-48 h-48 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
            <div className="relative">
              <div className="text-3xl mb-2">💬</div>
              <h3 className="font-bold text-lg leading-snug">{faq.bottomText}</h3>
              <p className="mt-1 text-[13px]" style={{ color: 'rgba(255,255,255,0.85)' }}>Our admission counsellors reply within minutes during office hours.</p>
              <div className="mt-5 flex flex-col gap-2.5">
                <a href={faq.primaryHref} className="flex items-center justify-center py-3 rounded-lg bg-white text-sm font-semibold" style={{ color: '#0056D2' }}>{faq.primaryLabel}</a>
                <a href={faq.secondaryHref} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center py-3 rounded-lg text-sm font-semibold text-white" style={{ background: '#25D366' }}>{faq.secondaryLabel}</a>
              </div>
            </div>
          </div>
          <a href="#form" className="group flex items-center gap-3 rounded-[14px] p-4 transition hover:-translate-y-0.5" style={{ background: '#FDF0DC', border: '1px solid #F6DDB4' }}>
            <span className="text-2xl">📝</span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold" style={{ color: '#111' }}>Prefer a callback?</span>
              <span className="block text-xs" style={{ color: '#A1450F' }}>Fill the free counselling form</span>
            </span>
            <span className="text-sm font-semibold" style={{ color: '#A1450F' }}>→</span>
          </a>
        </aside>
      </div>
    </section>
  );
}

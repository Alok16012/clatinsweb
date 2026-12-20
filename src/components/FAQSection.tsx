'use client';
import { useState } from 'react';
import { defaultHomeContent, type HomeFaqContent } from '@/data/homeContent';
import { useSiteSettings } from '@/components/SiteSettingsProvider';


export default function FAQSection({ content = defaultHomeContent.faq }: { content?: HomeFaqContent }) {
  const faqs = content.items?.length ? content.items : defaultHomeContent.faq.items;
  const [open, setOpen] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);
  const settings = useSiteSettings();
  const INITIAL = 5;
  const visible = showAll ? faqs : faqs.slice(0, INITIAL);

  return (
    <section className="py-8 md:py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 md:px-10 grid lg:grid-cols-[340px_1fr] gap-6 lg:gap-10 items-stretch">

        {/* Left — single compact promo card */}
        <aside className="order-2 lg:order-1">
          <div className="relative overflow-hidden rounded-[14px] p-6 text-white lg:sticky lg:top-24"
            style={{ background: 'linear-gradient(140deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}>
            <span className="absolute -right-10 -bottom-14 w-44 h-44 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
            <div className="relative">
              {content.promoBadge && (
                <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full mb-2.5" style={{ background: '#FFC531', color: '#3A2A00' }}>
                  {content.promoBadge}
                </span>
              )}
              <h3 className="text-lg font-bold leading-snug">{content.promoTitle}</h3>
              {content.promoText && <p className="mt-1.5 text-[13px]" style={{ color: 'rgba(255,255,255,0.88)' }}>{content.promoText}</p>}
              <ul className="mt-5 space-y-3">
                {(content.promoPoints ?? []).map((p, i) => (
                  <li key={`${p.title}-${i}`} className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-lg flex-shrink-0 flex items-center justify-center text-lg" style={{ background: 'rgba(255,255,255,0.16)' }}>{p.icon}</span>
                    <span>
                      <span className="block text-sm font-semibold leading-tight">{p.title}</span>
                      <span className="block text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.8)' }}>{p.desc}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {content.promoButtonLabel && (
                <a href={content.promoButtonLink || '/admission'} className="mt-6 flex items-center justify-center py-2.5 rounded-lg bg-white text-sm font-semibold transition hover:-translate-y-0.5" style={{ color: '#0056D2' }}>
                  {content.promoButtonLabel}
                </a>
              )}
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <a href={content.primaryLink} className="flex items-center justify-center py-2 rounded-lg text-xs font-semibold text-white" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.3)' }}>
                  {content.primaryLabel}
                </a>
                <a href={content.secondaryLink} className="flex items-center justify-center py-2 rounded-lg text-xs font-semibold text-white" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.3)' }}>
                  {content.secondaryLabel}
                </a>
              </div>
              {settings.phone && (
                <a href={`tel:${settings.phone}`} className="mt-2.5 block text-center text-xs" style={{ color: 'rgba(255,255,255,0.85)' }}>
                  {content.ctaTitle} Call <span className="font-semibold text-white">{settings.phone}</span>
                </a>
              )}
            </div>
          </div>
        </aside>

        {/* Right — questions */}
        <div className="order-1 lg:order-2">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#0056D2' }}>{content.eyebrow}</p>
            <h2 className="font-bold leading-tight" style={{ color: '#1043E9', fontSize: 'clamp(22px, 2.6vw, 32px)' }}>
              {content.title}
            </h2>
            <p className="mt-1 text-sm" style={{ color: '#6B7280' }}>{content.subtitle}</p>
          </div>

          <div className="space-y-2">
            {visible.map((faq, i) => {
              const isOpen = open === i;
              return (
                <div key={i} className="rounded-[10px] bg-white overflow-hidden transition"
                  style={{ border: `1px solid ${isOpen ? '#B8D0FF' : '#E5E9F2'}`, boxShadow: isOpen ? '0 7px 16px rgba(36,88,206,0.12)' : '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center gap-3 px-4 md:px-5 py-3 text-left"
                  >
                    <span className="flex-shrink-0 text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center"
                      style={{ background: isOpen ? '#0056D2' : '#E7EEFF', color: isOpen ? 'white' : '#0056D2' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="flex-1 font-semibold text-sm md:text-[15px] leading-snug" style={{ color: '#111' }}>{faq.q}</span>
                    <span className="flex-shrink-0 text-xl leading-none transition-transform" style={{ color: '#0056D2', transform: isOpen ? 'rotate(45deg)' : 'none' }}>+</span>
                  </button>
                  {isOpen && (
                    <div className="px-4 md:px-5 pb-3.5 pl-14 md:pl-[60px] text-sm leading-relaxed animate-fade-in" style={{ color: '#4B5563' }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {faqs.length > INITIAL && (
            <button
              onClick={() => { setShowAll((v) => !v); if (showAll && open !== null && open >= INITIAL) setOpen(null); }}
              className="mt-3 w-full py-2.5 rounded-[10px] text-sm font-semibold transition hover:bg-[#E7EEFF]"
              style={{ color: '#0056D2', border: '1px dashed #B8D0FF' }}
            >
              {showAll ? 'Show fewer questions ↑' : `View all ${faqs.length} questions ↓`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

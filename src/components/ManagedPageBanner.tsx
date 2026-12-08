'use client';

import { useSiteSettings } from '@/components/SiteSettingsProvider';

export default function ManagedPageBanner({ pageKey }: { pageKey: string }) {
  const settings = useSiteSettings();
  const banner = settings.pageBanners.find((item) => item.key === pageKey);

  if (!banner?.enabled) return null;

  return (
    <section style={{ background: 'linear-gradient(180deg,#E7EEFF 0%,#F5F8FF 60%,#FFFFFF 100%)' }} className="px-4 py-8 md:py-12">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-3" style={{ background: 'white', boxShadow: '0 2px 8px rgba(99,99,99,0.15)', border: '1px solid #DCE4F5' }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FFC531' }} />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#1043E9' }}>{banner.eyebrow}</span>
          </div>
          <h1 className="text-2xl md:text-4xl font-bold text-[#07133B] leading-tight">{banner.title}</h1>
          <p className="text-sm md:text-base mt-2 max-w-2xl" style={{ color: '#4B5563' }}>{banner.subtitle}</p>
        </div>
        {banner.ctaLabel && banner.ctaHref && (
          <a href={banner.ctaHref} className="inline-flex justify-center px-6 py-3 rounded-xl font-bold text-sm text-white whitespace-nowrap" style={{ background: '#0056D2' }}>
            {banner.ctaLabel}
          </a>
        )}
      </div>
    </section>
  );
}

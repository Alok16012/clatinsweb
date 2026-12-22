'use client';
import { useState, useEffect } from 'react';
import SiteImage from '@/components/SiteImage';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import type { SiteLink } from '@/data/homeContent';

export default function Navbar() {
  const settings = useSiteSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pathname, setPathname] = useState('/');

  useEffect(() => {
    setPathname(window.location.pathname);
  }, []);

  return (
    <>
      {/* ─── Desktop Navbar ─────────────────────────────────── */}
      <nav
        className="sticky top-0 z-50 hidden md:block"
        style={{ background: 'white', borderBottom: '1px solid #E5E9F2', boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}
      >
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center flex-shrink-0">
            <SiteImage src={settings.logoSrc} alt={settings.logoAlt} width={78} height={44} loading="eager" className="h-11 w-auto object-contain" />
          </a>

          <ul className="flex items-center gap-0.5 flex-1 justify-center">
            {settings.desktopNav.map((link) => (
              <li key={link.label} className="relative group">
                <a
                  href={link.href}
                  className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap"
                  style={{ color: '#111111' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#0056D2'; (e.currentTarget as HTMLElement).style.background = '#F0F5FF'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#111111'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  {link.label}
                  {link.children && link.children.length > 0 && (
                    <svg className="w-3 h-3 opacity-50 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </a>
                {link.children && link.children.length > 0 && (
                  <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-xl shadow-xl border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50 py-1">
                    {link.children.map((s) => (
                      <a key={s.label} href={s.href}
                        className="flex items-center px-4 py-2.5 text-sm font-medium transition-colors"
                        style={{ color: '#111111' }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#0056D2'; (e.currentTarget as HTMLElement).style.background = '#F0F5FF'; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#111111'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                      >
                        {s.label}
                      </a>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 flex-shrink-0">
            <a href={`tel:${settings.phone}`}
              className="flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg transition-colors"
              style={{ color: '#5a6a75' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#0056D2'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#5a6a75'; }}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              {settings.phone}
            </a>
            {settings.desktopCtas.map((cta, index) => (
              <a key={`${cta.href}-${cta.label}`} href={cta.href}
                className={index === 0 ? 'text-sm font-semibold px-4 py-2 rounded-lg border transition-all' : 'text-sm font-bold px-5 py-2 rounded-lg text-white transition-opacity hover:opacity-90'}
                style={index === 0 ? { borderColor: '#B8D0FF', color: '#0056D2', background: '#E7EEFF' } : { background: '#0056D2' }}
                onMouseEnter={(e) => {
                  if (index === 0) {
                    (e.currentTarget as HTMLElement).style.borderColor = '#0056D2';
                    (e.currentTarget as HTMLElement).style.color = '#0056D2';
                  }
                }}
                onMouseLeave={(e) => {
                  if (index === 0) {
                    (e.currentTarget as HTMLElement).style.borderColor = '#B8D0FF';
                    (e.currentTarget as HTMLElement).style.color = '#0056D2';
                  }
                }}
              >
                {cta.label}
              </a>
            ))}
          </div>
        </div>
      </nav>

      {/* ─── Mobile App Top Bar ─────────────────────────────── */}
      <nav className="sticky top-0 z-50 md:hidden" style={{ background: 'white', borderBottom: '1px solid #E5E9F2', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <div className="flex items-center justify-between px-4 h-14">
          {/* Left: Hamburger + Logo */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="w-9 h-9 flex items-center justify-center rounded-xl flex-shrink-0"
              style={{ background: mobileOpen ? '#E7EEFF' : 'transparent', color: '#111' }}
              aria-label="Menu"
            >
              {mobileOpen ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
            <a href="/" className="flex items-center">
              <SiteImage src={settings.logoSrc} alt={settings.logoAlt} width={57} height={32} loading="eager" className="h-8 w-auto object-contain" />
            </a>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Call button */}
            <a href={`tel:${settings.phone}`}
              className="w-9 h-9 flex items-center justify-center rounded-xl"
              style={{ background: '#E7EEFF', color: '#0056D2' }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </a>
            {/* College Predictor CTA */}
            <a href={settings.mobilePredictorHref}
              className="px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1"
              style={{ background: '#E7EEFF', color: '#0056D2' }}>
              {settings.mobilePredictorLabel}
            </a>
          </div>
        </div>

        {/* Hamburger Drawer — simple vertical stack */}
        {mobileOpen && (
          <div className="absolute top-full left-0 right-0 z-50" style={{ background: 'white', borderBottom: '1px solid #E5E9F2', boxShadow: '0 8px 16px rgba(0,0,0,0.08)' }}>
            <div className="px-4 py-3 flex flex-col">
              {settings.mobileMenu.map((link, i) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-3.5 text-sm font-semibold"
                  style={{
                    color: '#111',
                    borderBottom: i < settings.mobileMenu.length - 1 ? '1px solid #EEF1F6' : 'none',
                  }}
                >
                  <span className="text-base w-6 text-center">{link.icon || '•'}</span>
                  {link.label}
                </a>
              ))}
              {/* CTA at bottom */}
              <a href={settings.mobilePredictorHref} onClick={() => setMobileOpen(false)}
                className="mt-3 flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm font-bold"
                style={{ background: '#0056D2', color: 'white' }}>
                {settings.mobilePredictorLabel} — Free Tool
              </a>
            </div>
          </div>
        )}
      </nav>

      {/* ─── Mobile Bottom Navigation ───────────────────────── */}
      <div className="mobile-bottom-nav md:hidden">
        {settings.mobileBottomNav.map((item) => {
          const isActive = isBottomActive(item, pathname);
          return (
            <a key={item.label} href={item.href}
              className="bottom-nav-item flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-all relative">
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                  style={{ background: item.color }} />
              )}
              <span className="nav-icon w-5 h-5 transition-colors"
                style={{ color: isActive ? item.color : '#9CA3AF' }}>
                {getMobileIcon(item.icon)}
              </span>
              <span className="nav-label text-[10px] font-bold leading-tight transition-colors"
                style={{ color: isActive ? item.color : '#9CA3AF' }}>
                {item.label}
              </span>
            </a>
          );
        })}
      </div>
    </>
  );
}

function isBottomActive(item: SiteLink, pathname: string) {
  if (item.href === '/') return pathname === '/';
  if (item.icon === 'more') return pathname.startsWith('/about') || pathname.startsWith('/blogs') || pathname.startsWith('/faculty') || pathname.startsWith('/contact');
  return pathname.startsWith(item.href);
}

function getMobileIcon(icon?: string) {
  if (icon === 'home') return <HomeIcon />;
  if (icon === 'courses') return <BookIcon />;
  if (icon === 'exams') return <LawIcon />;
  if (icon === 'admission') return <GradIcon />;
  if (icon === 'more') return <MenuIcon />;
  return <MenuIcon />;
}

function HomeIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>;
}
function BookIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" /></svg>;
}
function GradIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>;
}
function MenuIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>;
}
function LawIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg>;
}

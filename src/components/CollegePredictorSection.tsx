import { defaultHomeContent, type HomePredictorContent } from '@/data/homeContent';

/** Closing call-to-action banner — sits right above the footer. */
export function StartPreparationCta({ content = defaultHomeContent.predictor }: { content?: HomePredictorContent }) {
  return (
    <section className="bg-white py-8 md:py-12">
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 rounded-[14px] px-6 md:px-10 py-8 md:py-10"
          style={{ background: 'linear-gradient(120deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}>
          <span className="absolute -right-12 -bottom-20 w-64 h-64 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
          <span className="absolute right-40 -top-12 w-32 h-32 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <div className="relative">
            <h2 className="text-2xl md:text-3xl font-bold leading-tight text-white">
              {content.bannerTitle}
            </h2>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4">
              {content.bannerFeatures.map(f => (
                <span key={f} className="flex items-center gap-1.5 text-sm" style={{ color: 'rgba(255,255,255,0.9)' }}>
                  <span style={{ color: '#FFC531' }}>✓</span> {f}
                </span>
              ))}
            </div>
          </div>
          <a href={content.bannerCtaLink}
            className="relative flex-shrink-0 px-7 py-3.5 rounded-lg font-semibold text-sm bg-white transition hover:-translate-y-0.5 whitespace-nowrap"
            style={{ color: '#0056D2' }}>
            {content.bannerCtaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

export default function CollegePredictorSection({ content = defaultHomeContent.predictor }: { content?: HomePredictorContent }) {
  return (
    <section id="predictor" className="py-8 md:py-14 bg-white">
      <div className="max-w-7xl mx-auto px-4 md:px-10">

        {/* College Predictor section */}
        <div className="grid md:grid-cols-2 gap-10 items-center">
          {/* Left */}
          <div>
            <p className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: '#0056D2' }}>{content.eyebrow}</p>
            <h2 className="font-bold mb-4 leading-tight" style={{ color: '#1043E9', fontSize: 'clamp(24px, 3vw, 36px)' }}>
              {content.title}
            </h2>
            <p className="text-base leading-relaxed mb-6" style={{ color: '#4B5563' }}>
              {content.description}
            </p>
            <ul className="space-y-3 mb-8">
              {content.features.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm" style={{ color: '#374151' }}>
                  <span className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs flex-shrink-0"
                    style={{ background: '#0056D2' }}>✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <a href={content.ctaLink}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg font-bold text-white text-sm transition-opacity hover:opacity-90"
              style={{ background: '#0056D2' }}>
              {content.ctaLabel}
            </a>
          </div>

          {/* Right: Predictor Card UI */}
          <div className="rounded-[10px] p-6" style={{ background: 'white', boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
                style={{ background: '#E7EEFF' }}>{content.cardIcon}</div>
              <h3 className="font-bold" style={{ color: '#111827' }}>{content.cardTitle}</h3>
              <span className="ml-auto text-xs font-bold px-2.5 py-1 rounded-full text-white"
                style={{ background: '#0056D2' }}>{content.cardBadge}</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: '#6B7280' }}>
                  {content.rankLabel}
                </label>
                <div className="flex items-center border rounded-lg px-4 py-3 transition-colors"
                  style={{ borderColor: '#E5E9F2' }}>
                  <span className="text-sm mr-2" style={{ color: '#6B7280' }}>#</span>
                  <input type="number" placeholder={content.rankPlaceholder} readOnly
                    className="flex-1 outline-none text-sm font-semibold bg-transparent"
                    style={{ color: '#111827' }} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: '#6B7280' }}>
                  {content.categoryLabel}
                </label>
                <select className="w-full border rounded-lg px-4 py-3 text-sm outline-none bg-white"
                  style={{ borderColor: '#E5E9F2', color: '#111827' }}>
                  {content.categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </div>
              <a href={content.cardButtonLink}
                className="block text-center py-3.5 rounded-lg font-bold text-white text-sm transition-opacity hover:opacity-90"
                style={{ background: '#0056D2', boxShadow: '0 7px 16px rgba(36,88,206,0.25)' }}>
                {content.cardButtonLabel}
              </a>
            </div>

            <p className="text-xs text-center mt-4" style={{ color: '#6B7280' }}>
              {content.footnote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';
import { useEffect, useMemo, useState } from 'react';
import { blogs as staticBlogs, type Blog } from '@/data/blogs';
import { sortBlogsNewestFirst } from '@/lib/blogDate';
import { defaultHomeContent, type HomeSectionHeader } from '@/data/homeContent';

/**
 * The CLATians Journal — a featured article on the left, the latest
 * articles listed on the right, with category filters on top.
 * On mobile the list turns into a swipeable row of cards.
 */
export default function BlogsScrollSection({ header = defaultHomeContent.blogsHeader }: { header?: HomeSectionHeader }) {
  const [blogs, setBlogs] = useState<Blog[]>(() => sortBlogsNewestFirst(staticBlogs));
  const [cat, setCat] = useState('All');

  useEffect(() => {
    fetch('/api/blogs', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: Blog[]) => { if (Array.isArray(data) && data.length) setBlogs(sortBlogsNewestFirst(data)); })
      .catch(() => {});
  }, []);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    blogs.forEach((b) => b.category && seen.add(b.category));
    return ['All', ...Array.from(seen).slice(0, 5)];
  }, [blogs]);

  const filtered = cat === 'All' ? blogs : blogs.filter((b) => b.category === cat);
  const [featured, ...rest] = filtered;
  const side = rest.slice(0, 4);

  if (!featured) return null;

  return (
    <section className="py-8 md:py-14" style={{ background: '#F2F3F8' }}>
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        <div className="flex items-end justify-between gap-4 mb-4 md:mb-6">
          <div>
            {header.eyebrow && <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#0056D2' }}>{header.eyebrow}</p>}
            <h2 className="font-bold leading-tight" style={{ color: '#111827', fontSize: 'clamp(20px, 2.4vw, 30px)' }}>
              {header.title}
            </h2>
            {header.subtitle && <p className="mt-1 text-sm" style={{ color: '#6B7280' }}>{header.subtitle}</p>}
          </div>
          {header.linkLabel && <a href={header.linkHref || '/blogs'} className="text-sm font-semibold flex-shrink-0" style={{ color: '#0056D2' }}>{header.linkLabel}</a>}
        </div>

        {/* Category filter */}
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 pb-4 scrollbar-none">
          {categories.map((c) => {
            const on = c === cat;
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
                className="flex-shrink-0 px-4 py-1.5 rounded-full text-xs md:text-sm font-medium transition"
                style={on
                  ? { background: '#0056D2', color: 'white', boxShadow: '0 4px 10px rgba(36,88,206,0.25)' }
                  : { background: 'white', color: '#444', border: '1px solid #E0E5EF' }}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="grid md:grid-cols-5 gap-4 md:gap-5">
          {/* Featured */}
          <a
            href={`/blogs/${featured.slug}`}
            className="md:col-span-3 group rounded-[10px] overflow-hidden bg-white flex flex-col transition hover:-translate-y-0.5"
            style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}
          >
            <div className="relative flex-1 flex flex-col justify-end min-h-[170px] md:min-h-[230px] px-5 md:px-7 pt-6 md:pt-8 pb-6 md:pb-8 text-white overflow-hidden" style={{ background: 'linear-gradient(120deg,#0047B3 0%,#0056D2 55%,#3FA9F5 100%)' }}>
              <div className="absolute -right-10 -bottom-16 w-56 h-56 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <div className="absolute right-16 -top-10 w-28 h-28 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
              <div className="relative flex items-center gap-2 mb-3">
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: '#FFC531', color: '#3A2A00' }}>Featured</span>
                <span className="text-[11px] font-medium px-2.5 py-1 rounded-full" style={{ background: 'rgba(255,255,255,0.18)' }}>{featured.category}</span>
              </div>
              <h3 className="relative font-bold leading-snug text-lg md:text-[28px] max-w-xl">{featured.title}</h3>
            </div>
            <div className="flex flex-col justify-between px-5 md:px-7 py-4 md:py-5">
              <p className="text-sm leading-relaxed line-clamp-3" style={{ color: '#4B5563' }}>{featured.excerpt}</p>
              <div className="mt-4 flex items-center justify-between">
                <Byline blog={featured} />
                <span className="text-sm font-semibold transition group-hover:translate-x-1" style={{ color: '#0056D2' }}>Read article →</span>
              </div>
            </div>
          </a>

          {/* Latest list (desktop) */}
          <div className="hidden md:flex md:col-span-2 flex-col rounded-[10px] bg-white overflow-hidden" style={{ boxShadow: '0 2px 8px rgba(99,99,99,0.2)' }}>
            <div className="px-5 py-3 text-sm font-semibold" style={{ color: '#111', borderBottom: '1px solid #EEF1F6' }}>Latest articles</div>
            {side.map((b, i) => (
              <a
                key={b.slug}
                href={`/blogs/${b.slug}`}
                className="group flex gap-3.5 px-5 py-3.5 transition hover:bg-[#F7F9FF]"
                style={{ borderBottom: i < side.length - 1 ? '1px solid #EEF1F6' : 'none' }}
              >
                <span className="text-lg font-bold leading-none pt-0.5 w-6 flex-shrink-0" style={{ color: '#B8D0FF' }}>{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: b.categoryColor || '#0056D2' }}>{b.category}</span>
                  <span className="block text-sm font-medium leading-snug line-clamp-2 group-hover:text-[#0056D2] transition-colors" style={{ color: '#111' }}>{b.title}</span>
                  <span className="block mt-1 text-[11px]" style={{ color: '#9CA3AF' }}>{b.date} · {b.readTime}</span>
                </span>
              </a>
            ))}
            {!side.length && <p className="px-5 py-6 text-sm" style={{ color: '#6B7280' }}>More articles coming soon.</p>}
          </div>

          {/* Latest row (mobile) */}
          <div className="md:hidden flex gap-3 overflow-x-auto -mx-4 px-4 pb-1 scrollbar-none">
            {side.map((b) => (
              <a
                key={b.slug}
                href={`/blogs/${b.slug}`}
                className="flex-shrink-0 w-[230px] rounded-[10px] bg-white p-4 flex flex-col"
                style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: b.categoryColor || '#0056D2' }}>{b.category}</span>
                <span className="mt-1 text-sm font-medium leading-snug line-clamp-3 flex-1" style={{ color: '#111' }}>{b.title}</span>
                <span className="mt-3 text-[11px]" style={{ color: '#9CA3AF' }}>{b.readTime}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Byline({ blog }: { blog: Blog }) {
  return (
    <span className="flex items-center gap-2 min-w-0">
      <span className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
        <img src="/logo.png" alt="" className="w-full h-full object-contain p-px" />
      </span>
      <span className="text-xs truncate" style={{ color: '#374151' }}>
        <span className="font-semibold">{blog.author}</span>
        <span style={{ color: '#9CA3AF' }}> · {blog.readTime}</span>
      </span>
    </span>
  );
}

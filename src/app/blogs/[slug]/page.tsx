import { notFound } from 'next/navigation';
import { getBlogs, getBlogBySlug } from '@/lib/getData';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Image from 'next/image';
import { optimizeHtmlImages } from '@/lib/images';
import BlogShare from './BlogShare';
import JsonLd from '@/components/JsonLd';
import { articleLd, blogPath, breadcrumbLd, isoDate, pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';

// The newest articles are built ahead; older ones are cached on their first visit.
export async function generateStaticParams() {
  return (await getBlogs()).slice(0, 30).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);
  if (!blog) return { title: 'Blog Not Found' };
  return pageMeta({ title: `${blog.title} | CLATians`, description: blog.excerpt, path: blogPath(blog.slug), type: 'article', publishedTime: isoDate(blog.date) });
}

function isHtmlContent(content: string): boolean {
  return /<(p|h2|h3|ul|ol|li|img|strong|em|blockquote|a|br)\b/i.test(content);
}

function renderContent(content: string) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="text-xl md:text-2xl font-bold mt-8 mb-3" style={{ color: '#1043E9' }}>
          {line.replace('## ', '')}
        </h2>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="text-lg font-bold mt-5 mb-2 text-gray-800">
          {line.replace('### ', '')}
        </h3>
      );
    } else if (line.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith('- ')) {
        items.push(lines[i].replace('- ', ''));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="space-y-1.5 my-3">
          {items.map((item, j) => (
            <li key={j} className="flex items-start gap-2 text-gray-600 text-sm">
              <span className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: '#0056D2' }} />
              {item}
            </li>
          ))}
        </ul>
      );
      continue;
    } else if (line.match(/^\d+\. /)) {
      const items: string[] = [];
      while (i < lines.length && lines[i].match(/^\d+\. /)) {
        items.push(lines[i].replace(/^\d+\. /, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="space-y-2 my-3">
          {items.map((item, j) => (
            <li key={j} className="flex items-start gap-3 text-sm text-gray-600">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                style={{ background: '#0056D2' }}>
                {j + 1}
              </span>
              {item}
            </li>
          ))}
        </ol>
      );
      continue;
    } else if (line.startsWith('**') && line.endsWith('**')) {
      elements.push(
        <p key={i} className="font-bold text-gray-800 mt-4 mb-1">{line.replace(/\*\*/g, '')}</p>
      );
    } else if (line.trim()) {
      elements.push(
        <p key={i} className="text-gray-600 leading-relaxed text-sm md:text-base break-words">
          {line}
        </p>
      );
    }
    i++;
  }
  return elements;
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  // Full article for this slug only; the list below carries no article bodies.
  const [blog, allBlogs] = await Promise.all([getBlogBySlug(slug), getBlogs()]);
  if (!blog) notFound();

  // getBlogs() is newest-first
  const relatedBlogs = allBlogs
    .filter((b) => b.slug !== decodedSlug && b.slug !== slug && b.slug !== blog.slug)
    .slice(0, 3);

  return (
    <>
      {/* Some posts carry their own Article markup in the body — don't describe them twice. */}
      <JsonLd graph={[breadcrumbLd([['Journal', '/blogs'], [blog.title, blogPath(blog.slug)]]), /"@type":\s*"(Blog|News)?(Article|Posting)"/.test(blog.content) ? null : articleLd(blog)]} />
      <Navbar />
      <main className="pb-20 md:pb-0">

        {/* Hero */}
        <div className="relative overflow-hidden py-14 md:py-20"
          style={{ background: 'linear-gradient(180deg,#E7EEFF 0%,#F5F8FF 60%,#FFFFFF 100%)' }}>
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full opacity-10"
            style={{ background: blog.categoryColor }} />
          <div className="max-w-4xl mx-auto px-4">
            <a href="/blogs" className="inline-flex items-center gap-1 text-gray-500 text-sm mb-5 hover:text-[#0056D2] transition-colors">
              ← All Blogs
            </a>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs font-bold px-3 py-1.5 rounded-full text-white"
                style={{ background: blog.categoryColor }}>
                {blog.category}
              </span>
              <span className="text-gray-500 text-sm">{blog.readTime}</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-bold text-[#07133B] leading-tight">{blog.title}</h1>
            <p className="text-gray-500 mt-3">{blog.excerpt}</p>
            <div className="flex items-center gap-3 mt-6">
              <div className="w-10 h-10 rounded-full bg-white border border-[#DCE4F5] flex items-center justify-center overflow-hidden flex-shrink-0">
                <Image width={40} height={40} src="/logo.png" alt="CLATians" className="w-full h-full object-contain p-0.5" />
              </div>
              <div>
                <div className="text-[#07133B] font-semibold text-sm">{blog.author}</div>
                <div className="text-gray-500 text-xs">{blog.date}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-10 md:py-14">
          <div className="grid md:grid-cols-3 gap-10">

            {/* Article */}
            <article className="md:col-span-2 min-w-0">
              <div className="bg-white border border-gray-100 rounded-2xl p-6 md:p-10 min-w-0">
                {isHtmlContent(blog.content) ? (
                  <div className="blog-content" dangerouslySetInnerHTML={{ __html: optimizeHtmlImages(blog.content) }} />
                ) : (
                  <div className="space-y-2">{renderContent(blog.content)}</div>
                )}
              </div>

              {/* Tags */}
              {(blog.tags?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {(blog.tags ?? []).map((t) => (
                    <span key={t} className="px-3 py-1.5 rounded-full text-xs font-semibold"
                      style={{ background: (blog.categoryColor || '#0056D2') + '15', color: blog.categoryColor || '#0056D2' }}>
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              {/* Share */}
              <BlogShare title={blog.title} slug={blog.slug} />

              {/* CTA */}
              <div className="mt-8 rounded-2xl p-6 md:p-8"
                style={{ background: 'linear-gradient(135deg, #07133B, #163A8A)' }}>
                <h3 className="font-bold text-white text-xl mb-2">Start Your CLAT Journey with CLATians</h3>
                <p className="text-white/60 text-sm mb-5">
                  Expert coaching, 150+ mock tests, and personalized mentorship. Join 5000+ successful students.
                </p>
                <div className="flex gap-3 flex-wrap">
                  <a href="/courses?cat=online" style={{ background: '#0056D2' }}
                    className="px-6 py-2.5 rounded-xl font-bold text-white text-sm">
                    Enroll Now →
                  </a>
                  <a href="tel:8507700177"
                    className="px-6 py-2.5 rounded-xl font-bold text-white border border-white/20 text-sm hover:bg-white/10 transition-colors">
                    📞 Free Counselling
                  </a>
                </div>
              </div>
            </article>

            {/* Sidebar */}
            <aside>
              <div className="sticky top-20 space-y-5">

                {/* Enroll card */}
                <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <h3 className="font-bold text-base mb-3" style={{ color: '#07133B' }}>
                    Start CLAT Prep Today
                  </h3>
                  <div className="space-y-2">
                    <a href="/courses?cat=offline" style={{ background: '#07133B' }}
                      className="block text-center py-3 rounded-xl font-bold text-white text-sm">
                      Offline Course
                    </a>
                    <a href="/courses?cat=online" style={{ background: '#0056D2' }}
                      className="block text-center py-3 rounded-xl font-bold text-white text-sm">
                      Online Course
                    </a>
                    <a href="/courses/mock-tests"
                      className="block text-center py-3 rounded-xl font-bold text-sm border-2"
                      style={{ borderColor: '#0056D2', color: '#0056D2' }}>
                      Mock Test Series
                    </a>
                  </div>
                  <p className="text-center text-xs text-gray-400 mt-3">
                    📞 8507700177 · Free counselling
                  </p>
                </div>

                {/* Related blogs */}
                <div className="bg-white border border-gray-100 rounded-2xl p-5">
                  <h3 className="font-bold text-sm mb-4" style={{ color: '#07133B' }}>Related Articles</h3>
                  <div className="space-y-4">
                    {relatedBlogs.map((rb) => (
                      <a key={rb.slug} href={`/blogs/${encodeURIComponent(rb.slug)}`}
                        className="block group">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                            style={{ background: rb.categoryColor || '#0056D2' }}>
                            {rb.category}
                          </span>
                          <span className="text-[10px] text-gray-400">{rb.readTime}</span>
                        </div>
                        <p className="text-xs font-semibold text-gray-800 leading-snug group-hover:text-green-700 transition-colors">
                          {rb.title}
                        </p>
                      </a>
                    ))}
                  </div>
                </div>

                {/* College Predictor */}
                <div className="rounded-2xl p-5"
                  style={{ background: 'linear-gradient(135deg, #07133B, #163A8A)' }}>
                  <div className="text-2xl mb-2">🔮</div>
                  <h3 className="font-bold text-white text-sm mb-1">College Predictor</h3>
                  <p className="text-white/60 text-xs mb-3">Know your NLU chances based on expected rank.</p>
                  <a href="/college-predictor" style={{ background: '#0056D2' }}
                    className="block text-center py-2.5 rounded-xl font-bold text-white text-xs">
                    Try Free Predictor
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

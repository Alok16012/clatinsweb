import { getBlogs } from '@/lib/getData';
import { supabaseAdmin, CATEGORY_COLUMNS, isSupabaseConfigured } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ManagedPageBanner from '@/components/ManagedPageBanner';
import BlogsList from './BlogsList';
import { blogCard } from '@/lib/cards';
import JsonLd from '@/components/JsonLd';
import { breadcrumbLd, pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'The CLATians Journal: Daily Current Affairs & CLAT Prep',
  path: '/blogs',
  description: 'Expert articles on CLAT, AILET, MH-CET preparation strategy, NLU cutoffs, legal reasoning tips and more from CLATians faculty.',
});

export default async function BlogsPage() {
  const blogs = await getBlogs();

  let categories: { name: string; color: string }[] = [];
  if (isSupabaseConfigured()) {
    // Without a list, the categories come from the articles themselves.
    const { data } = await supabaseAdmin().from('blog_categories').select(CATEGORY_COLUMNS).order('created_at', { ascending: true });
    if (data?.length) categories = data;
  }

  return (
    <>
      <JsonLd graph={[breadcrumbLd([['Journal', '/blogs']])]} />
      <Navbar />
      <ManagedPageBanner pageKey="blogs" />
      <main className="pb-20 md:pb-0">

        {/* Hero */}
        <div className="relative overflow-hidden py-10 md:py-20"
          style={{ background: 'linear-gradient(180deg,#E7EEFF 0%,#F5F8FF 60%,#FFFFFF 100%)' }}>
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full opacity-10" style={{ background: '#06b6d4' }} />
          <div className="max-w-7xl mx-auto px-4 text-center">
            <span className="inline-block text-xs font-bold px-3 py-1.5 rounded-full text-[#07133B] mb-4"
              style={{ background: 'rgba(6,182,212,0.3)', border: '1px solid rgba(6,182,212,0.5)' }}>
              ✍️ The CLATians Journal
            </span>
            <h1 className="text-3xl md:text-5xl font-bold text-[#07133B]">
              CLAT Prep Insights
            </h1>
            <p className="text-gray-500 mt-3 text-base md:text-lg max-w-xl mx-auto">
              Expert articles, strategy guides, and insights from CLATians faculty — updated regularly.
            </p>
          </div>
        </div>

        <BlogsList blogs={blogs.map(blogCard)} categories={categories} />
      </main>
      <Footer />
    </>
  );
}

export const dynamic = "force-dynamic";
import { requirePage } from '@/lib/auth';
import BlogForm from '../BlogForm';
import type { Blog } from '@/data/blogs';

const emptyBlog: Blog = {
  slug: '',
  title: '',
  excerpt: '',
  content: '',
  category: 'Law Preparation',
  categoryColor: '#08BD80',
  author: 'A.K. Singh',
  authorAvatar: 'AK',
  date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  readTime: '5 min read',
  tags: [''],
};

export default async function NewBlogPage() {
  await requirePage('website');
  return <BlogForm blog={emptyBlog} isNew={true} />;
}

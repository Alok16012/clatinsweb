/**
 * Server-side data getters that read from JSON db (admin changes)
 * and fall back to TypeScript defaults.
 * Only usable in Server Components / API routes (uses fs).
 */
import { cache } from 'react';
import { readJSON } from './dataStore';
import { readFaculty } from './facultyStore';
import { supabaseAdmin, BLOG_COLUMNS, BLOG_LIST_COLUMNS, COURSE_COLUMNS, BATCH_COLUMNS, EXAM_COLUMNS, COURSE_CATEGORY_COLUMNS, isSupabaseConfigured } from './supabase';
import { courses as defaultCourses } from '@/data/courses';
import { batches as defaultBatches } from '@/data/batches';
import { exams as defaultExams } from '@/data/exams';
import { blogs as defaultBlogs } from '@/data/blogs';
import { defaultCourseCategories } from '@/data/courseCategories';
import { defaultHomeContent } from '@/data/homeContent';
import { facultyMembers as defaultFaculty } from '@/data/faculty';
import { sortBlogsNewestFirst } from './blogDate';

import type { Course } from '@/data/courses';
import type { Batch } from '@/data/batches';
import type { Exam } from '@/data/exams';
import type { FacultyMember } from '@/data/faculty';
import type { Blog } from '@/data/blogs';
import type { CourseCategory } from '@/data/courseCategories';
import type { AdmissionContent, HomeContent } from '@/data/homeContent';

/**
 * Pages are cached, so sample data must never stand in for real data that just
 * could not be read: it would stay on the site. A table or column that does not
 * exist yet still means "use the defaults"; any other failure is thrown, and the
 * last good page keeps being served.
 */
function defaultsOnlyIfMissing(err: unknown) {
  const code = (err as { code?: string } | null)?.code ?? '';
  if (!['42P01', '42703', 'PGRST204', 'PGRST205'].includes(code)) {
    throw err instanceof Error ? err : new Error((err as { message?: string } | null)?.message || 'Database read failed');
  }
}

export const getCourseCategories = cache(async (): Promise<CourseCategory[]> => {
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin()
        .from('course_categories')
        .select(COURSE_CATEGORY_COLUMNS)
        .order('created_at', { ascending: true });
      if (error) throw error;
      if (data !== null) return data as CourseCategory[];
    } catch (err) {
      defaultsOnlyIfMissing(err);
    }
  }
  return defaultCourseCategories;
});

export const getCourses = cache(async (): Promise<Course[]> => {
  if (!isSupabaseConfigured()) return withDefaultMockCourse(readJSON<Course[]>('courses.json', defaultCourses));
  try {
    const { data, error } = await supabaseAdmin()
      .from('courses')
      .select(COURSE_COLUMNS)
      .order('created_at', { ascending: true });
    if (error) throw error;
    if (data !== null && data.length > 0) return withDefaultMockCourse(data as unknown as Course[]);
  } catch (err) {
    defaultsOnlyIfMissing(err);
  }
  return withDefaultMockCourse(readJSON<Course[]>('courses.json', defaultCourses));
});

export async function getCourseBySlug(slug: string): Promise<Course | undefined> {
  const all = await getCourses();
  return all.find((c) => c.slug === slug);
}

export const getBatches = cache(async (): Promise<Batch[]> => {
  let batches: Batch[];
  if (!isSupabaseConfigured()) {
    batches = readJSON<Batch[]>('batches.json', defaultBatches);
    return withDefaultMentorshipBatch(batches);
  }
  try {
    const { data, error } = await supabaseAdmin()
      .from('batches')
      .select(BATCH_COLUMNS)
      .order('created_at', { ascending: true });
    if (error) throw error;
    if (data !== null) return data as unknown as Batch[];
  } catch (err) {
    defaultsOnlyIfMissing(err);
  }
  batches = readJSON<Batch[]>('batches.json', defaultBatches);
  return withDefaultMentorshipBatch(batches);
});

export async function getBatchesByCourse(courseSlug: string): Promise<Batch[]> {
  const all = await getBatches();
  return all.filter((b) => b.courseSlug === courseSlug);
}

export async function getBatchBySlug(slug: string): Promise<Batch | undefined> {
  const all = await getBatches();
  return all.find((b) => b.slug === slug);
}

async function withDefaultMentorshipBatch(batchList: Batch[]): Promise<Batch[]> {
  const withMocks = withDefaultMockBatches(batchList);
  if (withMocks.some((b) => b.slug === 'clat-navigator')) return withMocks;
  const courses = await getCourses();
  const course = courses.find((c) => c.slug === 'clat-mentorship-program')
    ?? courses.find((c) => c.category === 'mentorship' && /ecosystem|navigator|clat mentorship/i.test(c.title))
    ?? courses.find((c) => c.category === 'mentorship');
  if (!course) return withMocks;
  return [...withMocks, createDefaultClatNavigatorBatch(course.slug)];
}

const notBlank = (s: string) => Boolean(s?.trim());

function withDefaultMockCourse(saved: Course[]): Course[] {
  // The admin form can save empty lines; they would show as ticks with no text.
  const courseList = saved.map((c) => ({ ...c, features: (c.features ?? []).filter(notBlank), whoFor: (c.whoFor ?? []).filter(notBlank) }));
  if (courseList.some((c) => c.slug === 'mock-tests')) return courseList;
  const mockCourse = defaultCourses.find((c) => c.slug === 'mock-tests');
  return mockCourse ? [...courseList, mockCourse] : courseList;
}

function withDefaultMockBatches(batchList: Batch[]): Batch[] {
  const mockBatches = defaultBatches.filter((b) => b.courseSlug === 'mock-tests');
  const missing = mockBatches.filter((mock) => !batchList.some((b) => b.slug === mock.slug));
  return missing.length > 0 ? [...batchList, ...missing] : batchList;
}

function createDefaultClatNavigatorBatch(courseSlug: string): Batch {
  return {
    slug: 'clat-navigator',
    courseSlug,
    category: 'mentorship',
    name: 'CLAT Navigator™',
    exam: 'CLAT',
    batchCode: 'MENTOR-CLAT-NAV',
    startDate: 'Open',
    endDate: 'Till CLAT Examination',
    duration: 'Till CLAT Examination',
    schedule: 'Weekly strategy sessions · Monthly one-to-one reviews',
    mode: 'Online + Offline',
    seats: 999,
    filled: 0,
    fee: 'Call for Fee',
    emi: '',
    color: '#0056D2',
    bg: '#E7EEFF',
    status: 'ongoing',
    language: 'Hinglish',
    batchType: 'Personal Mentorship',
    chips: ['Dedicated Mentor', 'Mock Analysis', 'Study Planner', 'Parent Updates'],
    faculty: ['CLATians Mentor Team'],
    highlights: [
      'Dedicated Personal Mentor',
      'Weekly Strategy Sessions',
      'Monthly One-to-One Reviews',
      'AI-Powered Progress Tracking',
      'Mock Test Analysis',
      'Daily Study Planning',
      'WhatsApp Support',
      'Parent Progress Reports',
      'Goal Monitoring System',
      'NLU Alumni Guidance Sessions',
    ],
    syllabus: [
      'Personal Study Planning',
      'Mock Test Analysis',
      'Performance Tracking',
      'Revision Strategy',
      'Parent Updates',
    ],
    description: 'Preparing for CLAT without proper guidance often leads to confusion, inconsistency, and unnecessary stress. CLAT Navigator™ ensures that you always have an experienced mentor to guide your preparation, monitor your progress, and help you make the right decisions at the right time.',
    details: {
      aboutDuration: 'Till CLAT Examination',
      aboutStrategy: 'Diagnostic Assessment → Strategic Planning → Consistent Execution → Performance Optimisation → Final Push',
      aboutFeaturesLabel: 'Personalised Mentorship Benefits',
      aboutFeatures: [
        { title: 'Dedicated Personal Mentor', subtitle: 'One mentor who understands your preparation journey.' },
        { title: 'Weekly Strategy Sessions', subtitle: 'Structured guidance to optimise preparation.' },
        { title: 'Monthly One-to-One Reviews', subtitle: 'Detailed discussions on progress and improvements.' },
        { title: 'Personal Study Planner', subtitle: 'Targets aligned with your strengths and weaknesses.' },
        { title: 'Mock Test Analysis', subtitle: 'Identify recurring mistakes and improvement opportunities.' },
        { title: 'AI-Powered Dashboard', subtitle: 'Track preparation trends and performance growth.' },
        { title: 'WhatsApp Guidance', subtitle: 'Quick support and updates whenever required.' },
        { title: 'Parent Updates', subtitle: 'Monthly communication regarding progress and goals.' },
        { title: 'Motivation & Accountability', subtitle: 'Helping you stay disciplined throughout preparation.' },
      ],
      strategySections: [
        {
          title: 'Phase 1: Diagnostic Assessment',
          subtitle: 'Weeks 1-2',
          items: ['Preparation audit', 'Goal setting', 'Strength analysis', 'Weakness identification'],
        },
        {
          title: 'Phase 2: Strategic Planning',
          subtitle: 'Month 1',
          items: ['Study roadmap creation', 'Time management planning', 'Resource optimisation'],
        },
        {
          title: 'Phase 3: Consistent Execution',
          subtitle: 'Months 2-6',
          items: ['Weekly targets', 'Mentor reviews', 'Habit development', 'Performance monitoring'],
        },
        {
          title: 'Phase 4: Performance Optimisation',
          subtitle: 'Months 7-9',
          items: ['Advanced mock analysis', 'Revision refinement', 'Accuracy improvement'],
        },
        {
          title: 'Phase 5: Final Push',
          subtitle: 'Last 60-90 Days',
          items: ['Rank improvement strategy', 'Stress management', 'Exam temperament building', 'Last-minute planning'],
        },
      ],
      moreDetails: [
        'AI-supported performance trends, subject-wise analysis, weakness detection, revision recommendations, improvement tracking, goal monitoring, and rank forecasting.',
        'Structured parent updates so families understand progress, strengths, weaknesses, support areas, and realistic expectations.',
        'Built for Class 12 students, self-study aspirants, serious aspirants, and students struggling with consistency, mock performance, or planning.',
      ],
      faqs: [
        { question: 'Who can join CLAT Navigator™?', answer: 'Class 12 students, droppers, and self-study aspirants preparing for CLAT.' },
        { question: 'Is this different from classroom coaching?', answer: 'Yes. Navigator focuses specifically on guidance, accountability, planning, and strategic support.' },
        { question: 'Do I get a dedicated mentor?', answer: 'Yes. Students receive personalised mentorship support.' },
        { question: 'How often are mentor sessions conducted?', answer: 'Weekly strategy sessions and monthly one-to-one reviews are included.' },
        { question: 'Is WhatsApp support available?', answer: 'Yes. Students can seek guidance through designated support channels.' },
        { question: 'Will parents receive updates?', answer: 'Yes. Monthly progress updates are shared with parents.' },
        { question: 'Is this available online?', answer: 'Yes. Support is available in both online and offline formats.' },
      ],
      reviews: [],
    },
  };
}

function mergeExamsWithDefaults(dbExams: Exam[]): Exam[] {
  const merged = new Map<string, Exam>();
  for (const exam of defaultExams) merged.set(exam.slug, exam);
  for (const exam of dbExams) merged.set(exam.slug, exam);
  return Array.from(merged.values());
}

export const getExams = cache(async (): Promise<Exam[]> => {
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin()
        .from('exams')
        .select(EXAM_COLUMNS)
        .order('created_at', { ascending: true });
      if (error) throw error;
      if (data) return mergeExamsWithDefaults(data as unknown as Exam[]);
    } catch (err) {
      defaultsOnlyIfMissing(err);
    }
  }
  return readJSON<Exam[]>('exams.json', defaultExams);
});

export async function getExamBySlug(slug: string): Promise<Exam | undefined> {
  const exams = await getExams();
  return exams.find((e) => e.slug === slug);
}

const PLACEHOLDER_NAME = /^(demo|test|sample|abc|xyz)\b/i;

/** A saved entry counts only if it looks like a real profile (not admin test data). */
function isRealFaculty(f: FacultyMember) {
  const name = f.name?.trim() ?? '';
  return name.length > 1 && !PLACEHOLDER_NAME.test(name) && !!f.designation?.trim() && !!f.subject?.trim();
}

export const getFaculty = cache(async (): Promise<FacultyMember[]> => {
  const saved = (await readFaculty()).filter(isRealFaculty);
  return saved.length ? saved : defaultFaculty;
});

export async function getFacultyBySlug(slug: string): Promise<FacultyMember | undefined> {
  const faculty = await getFaculty();
  return faculty.find((f) => f.slug === slug);
}

/**
 * Blog list for cards/listings, newest first. `content` is always an empty
 * string here — use getBlogBySlug() when the article body is needed.
 */
export const getBlogs = cache(async (): Promise<Blog[]> => {
  return sortBlogsNewestFirst(await fetchBlogList());
});

async function fetchBlogList(): Promise<Blog[]> {
  if (!isSupabaseConfigured()) return defaultBlogs;
  try {
    const { data, error } = await supabaseAdmin()
      .from('blogs')
      .select(BLOG_LIST_COLUMNS)
      .order('created_at', { ascending: false });
    if (error) throw error;
    // Return Supabase data even if empty — only fall back if query itself failed
    if (data !== null) return (data as unknown as Omit<Blog, 'content'>[]).map((b) => ({ ...b, content: '' }));
  } catch (err) {
    defaultsOnlyIfMissing(err);
  }
  return defaultBlogs;
}

const filled = <T,>(list: T[] | undefined, fallback: T[]) => (list?.length ? list : fallback);

function mergeHomeContent(content: Partial<HomeContent> | null | undefined): HomeContent {
  if (!content) return defaultHomeContent;
  return {
    ...defaultHomeContent,
    ...content,
    site: { ...defaultHomeContent.site, ...(content.site || {}) },
    admission: mergeAdmissionContent(content.admission),
    hero: { ...defaultHomeContent.hero, ...(content.hero || {}), slides: filled(content.hero?.slides, defaultHomeContent.hero.slides) },
    banners: content.banners?.some((b) => b.src) ? content.banners : defaultHomeContent.banners,
    facultyStrip: { ...defaultHomeContent.facultyStrip, ...(content.facultyStrip || {}) },
    examsHeader: { ...defaultHomeContent.examsHeader, ...(content.examsHeader || {}) },
    blogsHeader: { ...defaultHomeContent.blogsHeader, ...(content.blogsHeader || {}) },
    courses: { ...defaultHomeContent.courses, ...(content.courses || {}) },
    testimonials: {
      ...defaultHomeContent.testimonials,
      ...(content.testimonials || {}),
      testimonials: filled(content.testimonials?.testimonials, defaultHomeContent.testimonials.testimonials),
      badges: filled(content.testimonials?.badges, defaultHomeContent.testimonials.badges),
      statsBar: filled(content.testimonials?.statsBar, defaultHomeContent.testimonials.statsBar),
    },
    faq: { ...defaultHomeContent.faq, ...(content.faq || {}), items: filled(content.faq?.items, defaultHomeContent.faq.items) },
    predictor: { ...defaultHomeContent.predictor, ...(content.predictor || {}) },
  };
}

function mergeAdmissionContent(content: Partial<AdmissionContent> | undefined): AdmissionContent {
  const base = defaultHomeContent.admission;
  if (!content) return base;
  return {
    ...base,
    ...content,
    hero: { ...base.hero, ...(content.hero || {}) },
    batchSection: { ...base.batchSection, ...(content.batchSection || {}) },
    processSection: { ...base.processSection, ...(content.processSection || {}) },
    formSection: { ...base.formSection, ...(content.formSection || {}) },
    trustSection: { ...base.trustSection, ...(content.trustSection || {}) },
    testimonialsSection: { ...base.testimonialsSection, ...(content.testimonialsSection || {}) },
    scholarship: { ...base.scholarship, ...(content.scholarship || {}) },
    freeResources: { ...base.freeResources, ...(content.freeResources || {}) },
    faq: { ...base.faq, ...(content.faq || {}) },
    finalCta: { ...base.finalCta, ...(content.finalCta || {}) },
    stickyBar: { ...base.stickyBar, ...(content.stickyBar || {}) },
  };
}

export const getHomeContent = cache(async (): Promise<HomeContent> => {
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin()
        .from('home_content')
        .select('content')
        .eq('id', 'main')
        .maybeSingle();
      if (error) throw error;
      if (data?.content) return mergeHomeContent(data.content as Partial<HomeContent>);
    } catch (err) {
      defaultsOnlyIfMissing(err);
    }
  }
  return mergeHomeContent(readJSON<Partial<HomeContent>>('home-content.json', defaultHomeContent));
});

export { mergeHomeContent };

/** Single blog including its full content. Deduped per request via React cache. */
export const getBlogBySlug = cache(async (slug: string): Promise<Blog | undefined> => {
  let decoded = slug;
  try { decoded = decodeURIComponent(slug); } catch { /* already decoded */ }
  const candidates = Array.from(new Set([decoded, slug]));

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin()
        .from('blogs')
        .select(BLOG_COLUMNS)
        .in('slug', candidates)
        .limit(1);
      if (error) throw error;
      return (data?.[0] as unknown as Blog | undefined) ?? undefined;
    } catch (err) {
      defaultsOnlyIfMissing(err);
    }
  }
  return defaultBlogs.find((b) => candidates.includes(b.slug));
});

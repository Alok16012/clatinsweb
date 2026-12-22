import { getBatches, getBlogs, getCourses, getExams, getFaculty, getHomeContent } from '@/lib/getData';
import { abs, batchPath, blogPath, clip, feeNumber, ORG } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/** /llms.txt — a plain, always-current summary of the institute for AI assistants (llmstxt.org). */
export async function GET() {
  const [home, courses, batches, exams, faculty, blogs] = await Promise.all([getHomeContent(), getCourses(), getBatches(), getExams(), getFaculty(), getBlogs()]);
  const fee = (f: string) => { const n = feeNumber(f); return n === null ? f : `₹${n.toLocaleString('en-IN')}`; };
  const line = (title: string, path: string, desc: string) => `- [${title}](${abs(path)})${desc ? `: ${desc}` : ''}`;

  const body = [
    `# ${ORG.name}`,
    `> ${home.site.footerDescription}`,
    [`- Address: ${ORG.street}, ${ORG.city}, ${ORG.region} ${ORG.postalCode}, India`, `- Phone / WhatsApp: +91 ${home.site.phone}`, `- Admissions: ${abs('/admission')}`, `- Contact: ${abs('/contact')}`].join('\n'),
    '## Courses and batches',
    courses.map((c) => [
      line(c.title, `/courses/${c.slug}`, clip(c.tagline || c.overview, 180)),
      ...batches.filter((b) => b.courseSlug === c.slug).map((b) => `  ${line(b.name, batchPath(b), [b.mode, b.startDate && `starts ${b.startDate}`, b.duration, b.fee && `fee ${fee(b.fee)}`].filter(Boolean).join(' · '))}`),
    ].join('\n')).join('\n'),
    '## Law entrance exam guides',
    exams.map((e) => line(`${e.code} — ${e.fullName}`, `/exams/${e.slug}`, clip(e.overview, 180))).join('\n'),
    '## Faculty',
    faculty.map((f) => line(f.name, `/faculty/${f.slug}`, `${f.designation}, ${f.subject}`)).join('\n'),
    '## Recent articles',
    blogs.slice(0, 30).map((b) => line(b.title, blogPath(b.slug), clip(b.excerpt, 160))).join('\n'),
    '## Common questions',
    home.faq.items.map((f) => `### ${f.q}\n${f.a}`).join('\n\n'),
  ].join('\n\n');

  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

import { Pool } from 'pg';

/**
 * The CLATians LMS (github.com/Bushra3010/Clatians-LMS) is a separate app with
 * its own admin, database and logins. The website owns the course catalog
 * (courses, batches, categories, faculty) and the LMS syncs it from
 * /api/courses, /api/batches and /api/course-categories. Everything else —
 * students, teachers, parents, classes, tests, free resources, doubts, fees —
 * is managed in the LMS admin, which this admin links into.
 */

export const LMS_URL = (process.env.LMS_URL || process.env.NEXT_PUBLIC_LMS_URL || 'https://clatians-lms-one.vercel.app').replace(/\/+$/, '');
/** Direct LMS address (shows the LMS login if not signed in there). */
export const lmsDirect = (path: string) => `${LMS_URL}${path.startsWith('/') ? path : `/${path}`}`;
/** Opens an LMS page through website-admin single sign-on — no LMS password. */
export const lmsLink = (path: string) => `/api/admin/lms-sso?to=${encodeURIComponent(path.startsWith('/') ? path : `/${path}`)}`;

export type LmsSection = { href: string; label: string; icon: string; desc: string; stat?: keyof LmsStats };
export type LmsGroup = { title: string; items: LmsSection[] };

/** Mirrors the LMS admin's own navigation (app/admin/(panel)/layout.tsx). */
export const LMS_GROUPS: LmsGroup[] = [
  { title: 'People', items: [
    { href: '/admin/students', label: 'Students', icon: '🧑‍🎓', desc: 'Accounts, enrollments, progress', stat: 'students' },
    { href: '/admin/parents', label: 'Parents', icon: '👪', desc: 'Parent portal logins & linked children', stat: 'parents' },
    { href: '/admin/staff', label: 'Teachers & Staff', icon: '👩‍🏫', desc: 'Teacher portal accounts', stat: 'teachers' },
    { href: '/admin/faculty', label: 'Faculty Profiles', icon: '🏅', desc: 'Teacher profiles & batches in the app' },
    { href: '/admin/leads', label: 'Admissions', icon: '📣', desc: 'App enquiries & conversions', stat: 'newAdmissions' },
  ] },
  { title: 'Courses & Learning', items: [
    { href: '/admin/courses', label: 'Courses in app', icon: '📚', desc: 'Enrollments, roster, catalog sync', stat: 'courses' },
    { href: '/admin/batches', label: 'Batches in app', icon: '🗂️', desc: 'Batch rosters & enrollment', stat: 'batches' },
    { href: '/admin/subjects', label: 'Subjects & Syllabus', icon: '📖', desc: 'Chapters, topics, unlock order' },
  ] },
  { title: 'Live Classes', items: [
    { href: '/admin/classes', label: 'Live Classes', icon: '🎥', desc: 'Schedule, recordings', stat: 'upcomingClasses' },
    { href: '/admin/attendance', label: 'Attendance', icon: '✅', desc: 'Per class & per student' },
    { href: '/admin/reviews', label: 'Class Reviews', icon: '⭐', desc: 'Student feedback' },
    { href: '/admin/slots', label: 'Mentorship Slots', icon: '📅', desc: '1:1 bookings' },
  ] },
  { title: 'Test Series', items: [
    { href: '/admin/tests', label: 'Tests', icon: '📝', desc: 'Mocks, sectionals, results', stat: 'tests' },
    { href: '/admin/leaderboard', label: 'Leaderboard', icon: '🏆', desc: 'Ranks across tests' },
    { href: '/admin/progress', label: 'Student Progress', icon: '📈', desc: 'Completion & scores' },
  ] },
  { title: 'Free Resources', items: [
    { href: '/admin/resources', label: 'Content Library', icon: '🎁', desc: 'Free videos, classes, PYQs' },
    { href: '/admin/content', label: 'Videos, Notes & Practice', icon: '🎬', desc: 'Approve teacher uploads', stat: 'pendingContent' },
    { href: '/admin/knowledge', label: 'AI Knowledge Base', icon: '🧠', desc: 'PDFs the AI tutor answers from' },
  ] },
  { title: 'Doubts & Updates', items: [
    { href: '/admin/doubts', label: 'Doubts', icon: '💬', desc: 'Open student questions', stat: 'openDoubts' },
    { href: '/admin/announcements', label: 'Announcements', icon: '🔔', desc: 'Push to students' },
    { href: '/admin/reels', label: 'Reels', icon: '▶️', desc: 'Short videos in the app' },
  ] },
  { title: 'Fees & Payments', items: [
    { href: '/admin/payments', label: 'Payments', icon: '🧾', desc: 'App payments & offline fees' },
    { href: '/admin/fees', label: 'Fee Dues', icon: '👛', desc: 'Instalments & overdue', stat: 'overdueFees' },
    { href: '/admin/referrals', label: 'Referrals & Credit', icon: '🤝', desc: 'Refer-a-friend rewards' },
  ] },
  { title: 'Settings', items: [
    { href: '/admin/users', label: 'All Users', icon: '👥', desc: 'Roles & password resets' },
    { href: '/admin/audit', label: 'Audit Log', icon: '🛡️', desc: 'Who changed what' },
    { href: '/admin/ai-reports', label: 'AI Reports', icon: '🚩', desc: 'Flagged AI answers' },
    { href: '/admin/account', label: 'My Account', icon: '🔐', desc: 'Your LMS admin password' },
  ] },
];

export type LmsStats = {
  students: number; teachers: number; parents: number; newAdmissions: number;
  courses: number; batches: number; upcomingClasses: number; tests: number;
  pendingContent: number; openDoubts: number; overdueFees: number;
};

let pool: Pool | null = null;
function lmsPool(): Pool | null {
  const url = process.env.LMS_DATABASE_URL;
  if (!url) return null;
  if (!pool) pool = new Pool({ connectionString: url, max: 2, idleTimeoutMillis: 10_000, ssl: { rejectUnauthorized: false } });
  return pool;
}

/**
 * Read-only headline numbers from the LMS database. Returns null when
 * LMS_DATABASE_URL isn't set or the database can't be reached — callers then
 * just show the links without numbers.
 */
export async function getLmsStats(): Promise<LmsStats | null> {
  const p = lmsPool();
  if (!p) return null;
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // IST date, as the LMS stores it
  const q = async (sql: string, args: unknown[] = []) => {
    try { const r = await p.query(sql, args); return Number(r.rows[0]?.n ?? 0); } catch { return 0; }
  };
  try {
    await p.query('SELECT 1');
  } catch {
    return null;
  }
  const [students, teachers, parents, newAdmissions, courses, batches, upcomingClasses, tests, pendingContent, openDoubts, overdueFees] = await Promise.all([
    q("SELECT COUNT(*) AS n FROM users WHERE role = 'student'"),
    q("SELECT COUNT(*) AS n FROM users WHERE role = 'teacher'"),
    q("SELECT COUNT(*) AS n FROM users WHERE role = 'parent'"),
    q("SELECT COUNT(*) AS n FROM leads WHERE status = 'new'"),
    q('SELECT COUNT(*) AS n FROM courses'),
    q('SELECT COUNT(*) AS n FROM batches'),
    q("SELECT COUNT(*) AS n FROM live_classes WHERE status = 'scheduled' AND start_at >= $1", [new Date().toISOString()]),
    q('SELECT COUNT(*) AS n FROM tests'),
    q("SELECT COUNT(*) AS n FROM content WHERE status = 'pending'"),
    q("SELECT COUNT(*) AS n FROM doubts WHERE status = 'open'"),
    q("SELECT COUNT(*) AS n FROM fee_installments WHERE status = 'pending' AND due_date < $1", [today]),
  ]);
  return { students, teachers, parents, newAdmissions, courses, batches, upcomingClasses, tests, pendingContent, openDoubts, overdueFees };
}

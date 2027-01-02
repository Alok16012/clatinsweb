import { lmsPool } from './lms';
import { utc } from './lmsLeads';

/**
 * Students, live-class attendance, tests and payments from the app / LMS.
 * Only read here; changes go through appSync.ts. Every function gives null when the
 * LMS is not connected or cannot be reached, so the CRM keeps working without it.
 */
export type AppStudent = { id: string; name: string; email: string; phone: string; active: boolean; courses: string[]; batches: string[]; online: boolean; offline: boolean; joined: string };
export type AppClass = { id: string; date: string; time: string; title: string; subject: string; course: string; batch: string; teacher: string; people: { id: string; name: string; present: boolean }[] };
export type AppTest = { id: string; name: string; type: string; course: string; date: string; max: number; taken: number; best: number | null; average: number | null };
export type AppResult = { id: string; name: string; total: number; max: number; correct: number; wrong: number; skipped: number; tries: number; date: string };

export const appConnected = () => !!lmsPool();
const istDay = (v: string) => utc(v).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
/** Two decimals: CLAT marking takes off 0.25 for a wrong answer. */
const r2 = (n: number) => Math.round(n * 100) / 100;

async function ask<T>(sql: string, args: unknown[] = []): Promise<T[] | null> {
  const db = lmsPool();
  if (!db) return null;
  try { return (await db.query(sql, args)).rows as T[]; } catch (e) { console.error('[lms students]', e); return null; }
}

/** Everyone who has joined a course or batch in the app. */
export async function appStudents(only?: string): Promise<AppStudent[] | null> {
  type Row = { id: string; name: string; email: string; status: string; created_at: string; phone: string | null; since: string | null; courses: { name: string; category: string }[]; batches: { name: string; category: string }[] };
  const rows = await ask<Row>(`SELECT u.id, u.name, u.email, u.status, u.created_at,
      (SELECT l.phone FROM leads l WHERE lower(l.email) = lower(u.email) AND l.phone <> '' ORDER BY l.created_at DESC LIMIT 1) AS phone,
      (SELECT MIN(e.created_at) FROM enrollments e WHERE e.user_id = u.id) AS since,
      COALESCE((SELECT json_agg(json_build_object('name', c.name, 'category', c.category)) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = u.id), '[]') AS courses,
      COALESCE((SELECT json_agg(json_build_object('name', b.name, 'category', b.category)) FROM batch_enrollments x JOIN batches b ON b.id = x.batch_id WHERE x.user_id = u.id AND x.status = 'active'), '[]') AS batches
    FROM users u WHERE u.role = 'student' ${only ? 'AND u.id = $1' : ''}
      AND (EXISTS (SELECT 1 FROM enrollments e WHERE e.user_id = u.id) OR EXISTS (SELECT 1 FROM batch_enrollments x WHERE x.user_id = u.id) OR EXISTS (SELECT 1 FROM payments p WHERE p.user_id = u.id))
    ORDER BY u.name`, only ? [only] : []);
  return rows && rows.map((r) => {
    const names = (x: { name: string }[]) => [...new Set(x.map((y) => y.name.trim()))];
    // The batch says more than its course: a classroom batch can sit in a mixed course.
    const kinds = (r.batches.length ? r.batches : r.courses).map((x) => x.category), offline = kinds.includes('offline');
    return { id: r.id, name: r.name, email: r.email ?? '', phone: r.phone ?? '', active: r.status === 'active', courses: names(r.courses), batches: names(r.batches), offline, online: !offline || kinds.some((k) => k !== 'offline'), joined: istDay(r.since ?? r.created_at) };
  });
}

/** Who a class is for, named as the LMS names it (see its lib/classes.ts). Names of people deleted there stay with what they attended. */
const BATCH = "CASE lc.audience WHEN 'free' THEN 'Free Resources' WHEN 'all' THEN 'All batches' ELSE COALESCE(b.name, c.name, 'No batch') END";
const JOINS = 'LEFT JOIN courses c ON c.id = lc.course_id LEFT JOIN batches b ON b.id = lc.batch_id LEFT JOIN users t ON t.id = lc.teacher_id';
// Start times are stored in UTC, so look a day wider and then compare the Indian date.
const wide = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const clock = (v: string, locale = 'en-IN') => utc(v).toLocaleTimeString(locale, { hour: locale === 'en-IN' ? 'numeric' : '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

/** Live classes held between two dates, with everyone they were for marked present or absent. */
export async function appClasses(from: string, to: string): Promise<AppClass[] | null> {
  type Row = { id: string; title: string; subject: string | null; start_at: string; course: string | null; batch: string; teacher: string | null; people: AppClass['people'] };
  const rows = await ask<Row>(`SELECT lc.id, lc.title, lc.subject, lc.start_at, COALESCE(c.name, (SELECT x.name FROM courses x WHERE x.id = b.course_id)) AS course, ${BATCH} AS batch, t.name AS teacher,
      COALESCE((SELECT json_agg(json_build_object('id', p.id, 'name', p.name, 'present', p.present) ORDER BY p.name) FROM (
        SELECT u.id, u.name, bool_or(x.present) AS present FROM (SELECT user_id, FALSE AS present FROM class_students s WHERE s.class_id = lc.id UNION ALL SELECT user_id, TRUE FROM class_attendance a WHERE a.class_id = lc.id) x
        JOIN users u ON u.id = x.user_id AND u.role IN ('student', 'deleted') GROUP BY u.id) p), '[]') AS people
    FROM live_classes lc ${JOINS} WHERE lc.status IN ('live', 'ended') AND lc.start_at >= $1 AND lc.start_at < $2 ORDER BY lc.start_at DESC`, [wide(from, -1), wide(to, 2)]);
  return rows && rows.map((c) => ({ id: c.id, date: istDay(c.start_at), time: clock(c.start_at), title: c.title, subject: c.subject ?? '', course: c.course ?? '', batch: c.batch, teacher: c.teacher ?? '', people: c.people })).filter((c) => c.date >= from && c.date <= to);
}

export type TeacherClass = { id: string; date: string; time: string; title: string; subject: string; batch: string; teacher: string; slug: string; status: 'Taken' | 'Not taken' | 'Cancelled'; started: string; ended: string; late: number; students: number };
/** Every live class a teacher had between two dates. A class still to come is left out. */
export async function teacherClasses(from: string, to: string): Promise<TeacherClass[] | null> {
  type Row = { id: string; title: string; subject: string | null; start_at: string; status: string; started_at: string | null; ended_at: string | null; batch: string; teacher: string | null; slug: string | null; students: string };
  const rows = await ask<Row>(`SELECT lc.id, lc.title, lc.subject, lc.start_at, lc.status, lc.started_at, lc.ended_at, ${BATCH} AS batch, t.name AS teacher,
      (SELECT f.slug FROM faculty f WHERE f.user_id = lc.teacher_id LIMIT 1) AS slug, (SELECT COUNT(*) FROM class_attendance a WHERE a.class_id = lc.id) AS students
    FROM live_classes lc ${JOINS} WHERE lc.start_at >= $1 AND lc.start_at < $2 ORDER BY lc.start_at DESC`, [wide(from, -1), wide(to, 2)]);
  return rows && rows.flatMap((r): TeacherClass[] => {
    const date = istDay(r.start_at), begin = utc(r.start_at).getTime(), taken = r.status === 'live' || r.status === 'ended';
    if (date < from || date > to || (r.status === 'scheduled' && begin + 36e5 > Date.now())) return [];
    return [{ id: r.id, date, time: clock(r.start_at), title: r.title, subject: r.subject ?? '', batch: r.batch, teacher: r.teacher ?? 'No teacher', slug: r.slug ?? '', status: taken ? 'Taken' : r.status === 'cancelled' ? 'Cancelled' : 'Not taken',
      started: r.started_at ? clock(r.started_at, 'en-GB') : '', ended: r.ended_at ? clock(r.ended_at, 'en-GB') : '', late: r.started_at ? Math.max(0, Math.round((utc(r.started_at).getTime() - begin) / 60_000)) : 0, students: Number(r.students) }];
  });
}

/** A student's best try in each test counts. */
const BEST = "SELECT DISTINCT ON (a.test_id, a.user_id) a.*, COUNT(*) OVER (PARTITION BY a.test_id, a.user_id) AS tries FROM test_attempts a JOIN users u ON u.id = a.user_id AND u.role = 'student' WHERE a.status = 'submitted' ORDER BY a.test_id, a.user_id, a.score DESC, a.submitted_at";

export async function appTests(): Promise<AppTest[] | null> {
  const rows = await ask<{ id: string; title: string; type: string; created_at: string; course: string | null; max: number | null; taken: string; best: number | null; average: number | null; last: string | null }>(`SELECT t.id, t.title, t.type, t.created_at, c.name AS course, COALESCE(MAX(b.total), (SELECT SUM(q.marks) FROM questions q WHERE q.test_id = t.id)) AS max, COUNT(b.id) AS taken, MAX(b.score) AS best, AVG(b.score) AS average, MAX(b.submitted_at) AS last
    FROM tests t LEFT JOIN courses c ON c.id = t.course_id LEFT JOIN (${BEST}) b ON b.test_id = t.id WHERE t.status <> 'draft' OR b.id IS NOT NULL GROUP BY t.id, c.name`);
  return rows && rows.map((r) => ({ id: r.id, name: r.title, type: r.type, course: r.course ?? '', date: istDay(r.last ?? r.created_at), max: r2(Number(r.max) || 0), taken: Number(r.taken), best: r.best === null ? null : r2(Number(r.best)), average: r.average === null ? null : r2(Number(r.average)) }));
}

type Tried = { user_id: string; test_id: string; name: string; score: number; total: number; correct_cnt: number; wrong_cnt: number; unattempted: number; tries: string; submitted_at: string | null; started_at: string };
const toResult = (r: Tried): AppResult => ({ id: r.user_id, name: r.name, total: r2(Number(r.score)), max: r2(Number(r.total)), correct: r.correct_cnt, wrong: r.wrong_cnt, skipped: r.unattempted, tries: Number(r.tries), date: istDay(r.submitted_at ?? r.started_at) });
export async function appResults(testId: string): Promise<AppResult[] | null> {
  const rows = await ask<Tried>(`SELECT b.*, u.name FROM (${BEST}) b JOIN users u ON u.id = b.user_id WHERE b.test_id = $1 ORDER BY b.score DESC, u.name`, [testId]);
  return rows && rows.map(toResult);
}

export type AppRecord = { held: number; attended: number; classes: { id: string; title: string; date: string; present: boolean }[]; tests: (AppResult & { rank: number; of: number })[]; payments: { date: string; amount: number; method: string; course: string; invoice: string }[] };
/** One student's classes, tests and payments in the app. */
export async function appRecord(id: string): Promise<AppRecord | null> {
  const [classes, tests, payments] = await Promise.all([
    ask<{ id: string; title: string; start_at: string; present: boolean }>(`SELECT lc.id, lc.title, lc.start_at, EXISTS (SELECT 1 FROM class_attendance a WHERE a.class_id = lc.id AND a.user_id = $1) AS present FROM live_classes lc
      WHERE lc.status IN ('live', 'ended') AND lc.id IN (SELECT class_id FROM class_students WHERE user_id = $1 UNION SELECT class_id FROM class_attendance WHERE user_id = $1) ORDER BY lc.start_at DESC`, [id]),
    ask<Tried & { rank: string; of: string }>(`SELECT * FROM (SELECT b.*, t.title AS name, RANK() OVER (PARTITION BY b.test_id ORDER BY b.score DESC) AS rank, COUNT(*) OVER (PARTITION BY b.test_id) AS of FROM (${BEST}) b JOIN tests t ON t.id = b.test_id) x WHERE x.user_id = $1 ORDER BY x.submitted_at DESC`, [id]),
    ask<{ created_at: string; amount: number; method: string; course: string | null; invoice_no: string }>("SELECT p.created_at, p.amount, p.method, p.invoice_no, c.name AS course FROM payments p LEFT JOIN courses c ON c.id = p.course_id WHERE p.user_id = $1 AND p.status = 'paid' AND COALESCE(to_jsonb(p)->>'crm_bill', '') = '' ORDER BY p.created_at DESC", [id]),
  ]);
  if (!classes || !tests || !payments) return null;
  return {
    held: classes.length, attended: classes.filter((c) => c.present).length, classes: classes.slice(0, 15).map((c) => ({ id: c.id, title: c.title, date: istDay(c.start_at), present: c.present })),
    tests: tests.map((t) => ({ ...toResult(t), id: t.test_id, rank: Number(t.rank), of: Number(t.of) })),
    payments: payments.map((p) => ({ date: istDay(p.created_at), amount: Number(p.amount) || 0, method: p.method ?? '', course: p.course ?? '', invoice: p.invoice_no ?? '' })),
  };
}

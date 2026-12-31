import { isClosedLead, todayISO, type CrmLead } from './crm';
import { activityRow, deleteRows, insertRows, listLeads, listRows, StoreError, updateRows } from './crmStore';
import { last10, sharer } from './leadStore';
import { lmsPool } from './lms';

/**
 * Brings enquiries and new sign-ups from the app / LMS into the CRM.
 * Nothing is changed in the LMS. Runs when someone opens the CRM.
 */

export type LmsSync = 'ok' | 'off' | 'setup' | 'error';
type LmsRow = { id: string; name: string; phone: string; email: string; interest: string; demo_date: string; message: string; status: string; created_at: string; kind: 'l' | 'u' };

/** Few at a time, so the hosting never cuts it off half way. The rest come with the next page opened. */
const AT_ONCE = 200;
const EVERY = 2 * 60_000, DAY = 864e5;
const STAGE: Record<string, string> = { contacted: 'contacted', demo: 'demo', enrolled: 'converted', lost: 'lost' };
let last = 0, more = false, result: LmsSync = 'ok', running: Promise<LmsSync> | null = null;

export function syncLmsLeads(): Promise<LmsSync> {
  if (!lmsPool()) return Promise.resolve('off');
  if (running) return running;
  if (Date.now() - last < EVERY) return Promise.resolve(result);
  running = run()
        .catch((e): LmsSync => { console.error('[lms leads]', e); return e instanceof StoreError && e.status === 503 ? 'setup' : 'error'; })
    .then((r) => { last = r === 'setup' || (r === 'ok' && more) ? 0 : Date.now(); result = r; return r; }) // right after the SQL is run, no waiting
    .finally(() => { running = null; });
  return running;
}

/** The LMS stores UTC as "2026-07-24 10:30:00". */
export const utc = (v: string) => { const t = Date.parse(/[TZ]/.test(v) ? v : `${v.replace(' ', 'T')}Z`); return new Date(Number.isNaN(t) ? Date.now() : t); };

async function run(): Promise<LmsSync> {
  const db = lmsPool()!;
  const seen = new Set((await listRows<{ lms_id: string }>('lms_leads')).map((r) => r.lms_id));
  const [enquiries, signups] = await Promise.all([
    db.query("SELECT id, name, phone, email, interest, demo_date, message, status, created_at, 'l' AS kind FROM leads ORDER BY created_at DESC LIMIT 3000"),
    // Someone who has already joined a course is a student, not a lead.
    db.query(`SELECT id, name, '' AS phone, email, '' AS interest, '' AS demo_date, '' AS message, 'new' AS status, created_at, 'u' AS kind FROM users u
      WHERE role = 'student' AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.user_id = u.id) AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.user_id = u.id)
        AND COALESCE(to_jsonb(u)->>'crm_ref', '') = ''
      ORDER BY created_at DESC LIMIT 3000`),
  ]);
  const key = (r: LmsRow) => `${r.kind}:${r.id}`;
  const all = ([...enquiries.rows, ...signups.rows] as LmsRow[]).filter((r) => !seen.has(key(r))).sort((a, b) => utc(a.created_at).getTime() - utc(b.created_at).getTime());
  const rows = all.slice(0, AT_ONCE);
  more = all.length > AT_ONCE;
  if (!rows.length) return 'ok';

  // Claimed first: if two people open the CRM at once, only one of them brings these in.
  try { await insertRows('lms_leads', rows.map((r) => ({ lms_id: key(r) }))); } catch (e) { if (e instanceof StoreError && e.status === 409) return 'ok'; throw e; }
  try { await bringIn(rows); } catch (e) {
    const mine = new Set(rows.map(key));
    const claims = (await listRows<{ id: number; lms_id: string }>('lms_leads')).filter((r) => mine.has(r.lms_id)).map((r) => r.id);
    for (let i = 0; i < claims.length; i += 200) await deleteRows('lms_leads', {}, 'id', claims.slice(i, i + 200));
    throw e;
  }
  return 'ok';
}

async function bringIn(rows: LmsRow[]) {
  const leads = await listLeads(), next = await sharer(), now = Date.now();
  type Row = Record<string, string>;
  const byPhone = new Map<string, CrmLead>(), byEmail = new Map<string, CrmLead>(), newPhone = new Map<string, Row>(), newEmail = new Map<string, Row>();
  for (const l of leads) { if (last10(l.phone).length === 10) byPhone.set(last10(l.phone), l); if (l.email) byEmail.set(l.email.toLowerCase(), l); }
  const fresh: Row[] = [], notes: Record<string, unknown>[] = [], again: number[] = [], reopen: number[] = [];
  for (const r of rows) {
    const t = (v: unknown, max = 160) => String(v ?? '').trim().slice(0, max);
    const phone = last10(t(r.phone)).length === 10 ? last10(t(r.phone)) : '', email = t(r.email).toLowerCase(), age = now - utc(r.created_at).getTime();
    const old = (phone ? byPhone.get(phone) : undefined) ?? (email ? byEmail.get(email) : undefined);
    if (old) {
      const said = [t(r.interest), t(r.message, 500)].filter(Boolean).join(' · ');
      notes.push(activityRow(old.id, 'Note', r.kind === 'u' ? 'Made an account in the app' : `Asked again through the app${said ? `: ${said}` : ''}`));
      if (r.kind === 'l' && age < 3 * DAY && old.status !== 'converted') (isClosedLead(old.status) ? reopen : again).push(old.id);
      continue;
    }
    // The same person twice in this round: one lead that keeps what they said both times.
    const twin = (phone ? newPhone.get(phone) : undefined) ?? (email ? newEmail.get(email) : undefined);
    if (twin) {
      twin.phone ||= t(r.phone, 20); twin.email ||= email; twin.program ||= t(r.interest);
      if (r.message && !twin.message.includes(t(r.message, 2000))) twin.message = [twin.message, t(r.message, 2000)].filter(Boolean).join('\n').slice(0, 2000);
      if (r.demo_date) twin.notes = `Demo asked for: ${t(r.demo_date, 40)}`;
      if (r.kind === 'l') { twin.source = 'app'; if (r.status !== 'new' && STAGE[r.status]) twin.status = STAGE[r.status]; }
      if (phone) newPhone.set(phone, twin);
      if (email) newEmail.set(email, twin);
      continue;
    }
    const status = STAGE[r.status] ?? 'new';
    const row: Row = {
      created_at: utc(r.created_at).toISOString(), name: t(r.name, 120) || 'App user', phone: t(r.phone, 20), email, program: t(r.interest), exam: '', message: t(r.message, 2000),
      source: r.kind === 'u' ? 'app-signup' : 'app', status, city: '', notes: r.demo_date ? `Demo asked for: ${t(r.demo_date, 40)}` : '',
      // Old ones and those without a number wait for the admin to share them out.
      assigned_to: phone && status !== 'converted' && status !== 'lost' && age < 30 * DAY ? next() : '',
    };
    fresh.push(row);
    if (phone) newPhone.set(phone, row);
    if (email) newEmail.set(email, row);
  }
  for (let i = 0; i < fresh.length; i += 200) await insertRows('leads', fresh.slice(i, i + 200));
  // The leads are safe by now, so a problem below must not bring them in twice.
  try {
    await updateRows('leads', 'id', [...new Set(again)], { follow_up: todayISO() });
    await updateRows('leads', 'id', [...new Set(reopen)], { follow_up: todayISO(), status: 'new' });
    await insertRows('crm_activities', notes);
  } catch (e) { console.error('[lms leads] repeat enquiries not noted:', e); }
}

export type AppPayment = { date: string; amount: number; method: string; name: string; course: string; invoice: string };
/** Batches bought inside the app, for reports. Fee dues paid there are on the CRM's invoices already. Null when the LMS is not connected. */
export async function appPayments(from: string, to: string): Promise<AppPayment[] | null> {
  const db = lmsPool();
  if (!db) return null;
  try {
    const r = await db.query(`SELECT p.amount, p.method, p.invoice_no, p.created_at, u.name, c.name AS course FROM payments p LEFT JOIN users u ON u.id = p.user_id LEFT JOIN courses c ON c.id = p.course_id
      WHERE p.status = 'paid' AND COALESCE(to_jsonb(p)->>'crm_bill', '') = '' ORDER BY p.created_at DESC LIMIT 5000`);
    return r.rows.map((p) => ({ date: utc(p.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), amount: Number(p.amount) || 0, method: p.method ?? '', name: p.name ?? '', course: p.course ?? '', invoice: p.invoice_no ?? '' }))
      .filter((p) => p.date >= from && p.date <= to);
  } catch (e) { console.error('[lms payments]', e); return null; }
}

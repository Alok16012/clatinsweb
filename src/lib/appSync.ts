import { createHash } from 'node:crypto';
import { after } from 'next/server';
import { actor } from './actor';
import { feeDues, fineTerms, inr, invoiceTotals, lateFines, spreadFine, type FineRule, type Invoice } from './crm';
import { deleteRows, getRow, insertRows, invoiceRow, listInvoices, listRows, logActivity, getSettings, normalizeInvoice, settingsOrDefault, StoreError, updateRow } from './crmStore';
import { sameText } from './lists';
import { websitePrograms } from './listStore';
import { LMS_URL, lmsPool } from './lms';
import { signLmsToken } from './lmsSso';
import { utc } from './lmsLeads';
import { listBatches, listStudentMarks, listStudents } from './studentStore';
import { DELETED, shiftLabel, type Student } from './students';
import { accountFor } from './accounts';
import type { Ask } from './syllabus';

/**
 * Keeps the app / LMS in step with the CRM, which owns admissions and fees.
 * Each student's whole state (login, batch, unpaid instalments) is sent to the
 * LMS, and fees paid inside the app come back as payments on the invoice.
 * A change that did not get through is sent again when someone opens the CRM.
 */

/** A fee paid in the app that is not on an invoice yet. */
type AppPaid = { id: string; bill: string; /** With the fine. */ amount: number; fine?: number; date: string; method: string; reference: string };
type Answer = { email: string; created: boolean; batch: 'ok' | 'none' | 'missing' | 'nocourse'; waiting: AppPaid[] };
type Bill = { id: string; number: string; dues: { date: string; amount: number; /** The app counts the days itself, so the fine grows there without another message. */ fine?: { day: number; max: number; start: string; less: number } }[] };
type State = { ref: string; name: string; email: string; phone: string; batch: string; course: string; active: boolean; gone?: boolean; bills: Bill[]; hash: string };
/** How a student's app login is doing, in words for the office. */
export type AppLogin = { ok: boolean; text: string };

const hash = (v: string) => createHash('sha256').update(v).digest('hex');
const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v);

/** Sends one signed request to the LMS. The signature covers this exact body and works once, for a minute. */
async function send<T>(body: { student?: State; seen?: string[]; held?: string[]; attendance?: { date: string; marks: { ref: string; status: string; place: string }[] }; notice?: { key: string; to: string; title: string; people: { ref: string; student: string; parent: string }[] } ; syllabus?: Ask }): Promise<T> {
  const raw = JSON.stringify(body), token = signLmsToken(`/crm:${hash(raw)}`);
  if (!token) throw new StoreError('The app is not connected', 503);
  let res: Response;
  try {
    res = await fetch(`${LMS_URL}/api/crm`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: raw, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) });
  } catch { throw new StoreError('The app could not be reached', 503); }
  const data = await res.json().catch(() => null) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new StoreError(res.status === 409 && data?.error ? data.error : 'The app could not be updated', res.status === 409 ? 409 : 503);
  return data;
}

/** Reads or changes the subjects and syllabuses, which live in the app. */
export async function askSyllabus<T>(ask: Ask): Promise<T> {
  const { syllabus } = await send<{ syllabus?: T }>({ syllabus: ask });
  if (!syllabus) throw new StoreError('The app cannot do this until its own update is live', 503); // an older app answers { ok: true }
  return syllabus;
}

type Office = { batches: { id: number; name: string; course: string }[]; places: Awaited<ReturnType<typeof websitePrograms>>; invoices: Invoice[]; rule: FineRule };
const office = async (): Promise<Office> => {
  const [batches, places, invoices, rule] = await Promise.all([listBatches(), websitePrograms(), listInvoices(), getSettings()]);
  return { batches, places, invoices, rule };
};

function stateOf(s: Student, o: Office): State {
  const batch = o.batches.find((b) => b.id === s.batch_id);
  // A classroom batch is named after the website's batch, or belongs to one of its courses.
  const at = batch && (o.places.find((p) => sameText(p.value.slice(0, 80), batch.name)) ?? o.places.find((p) => batch.course && sameText(p.value, batch.course)));
  const bills = o.invoices.filter((i) => i.student_id === s.id).sort((a, b) => a.id - b.id)
    .map((i) => {
      // Parts due on the same day share one fine.
      const terms = new Map(fineTerms(i, o.rule).map((t) => [t.date, t]));
      return { id: String(i.id), number: i.number, dues: feeDues(i).map((d) => {
        const t = terms.get(d.date);
        terms.delete(d.date);
        return { date: d.date || i.date, amount: d.amount, ...(t ? { fine: { day: o.rule.fine_per_day, max: o.rule.fine_max, start: t.start, less: t.less } } : {}) };
      }) };
    }).filter((b) => b.dues.length);
  const state = {
    ref: String(s.id), name: s.name, email: s.email.trim().toLowerCase(), phone: s.phone.replace(/\D/g, '').slice(-10),
    batch: at?.parent ? at.slug ?? '' : '', course: at && !at.parent ? at.slug ?? '' : '', active: s.status !== 'left', bills,
  };
  return { ...state, hash: hash(`1${JSON.stringify(state)}`) };
}

/** Puts a payment made in the app on its invoice, once. False if the invoice has no room for it. */
async function takePayment(p: AppPaid): Promise<boolean> {
  const raw = Number(p.bill) ? await getRow<Invoice>('invoices', Number(p.bill)) : null;
  if (!raw) return false;
  const inv = normalizeInvoice(raw), reference = `App ${p.reference}`;
  if (inv.payments.some((x) => x.reference === reference)) return true;
  // The app asks for whole rupees, so it may take a few paise more than the balance.
  const { balance } = invoiceTotals(inv), fine = Math.max(0, Number(p.fine) || 0), fee = p.amount - fine;
  if (inv.status === 'cancelled' || fee - balance >= 1) return false;
  // Claimed first, so two people opening the CRM together cannot record it twice.
  const claim = `p:${p.id}`;
  try { await insertRows('lms_leads', [{ lms_id: claim }]); } catch (e) { if (e instanceof StoreError && e.status === 409) return false; throw e; }
  try {
    const date = utc(p.date).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), late = fine ? { late: spreadFine(fine, lateFines(inv, await settingsOrDefault(), date), date) } : {};
    const paid = { date, amount: Math.min(fee, balance) + fine, ...late, mode: 'Online gateway', reference, by: 'Paid in the app', ...(await accountFor('Online gateway')) };
    const saved = normalizeInvoice(await updateRow<Invoice>('invoices', inv.id, invoiceRow({ ...inv, payments: [...inv.payments, paid] }, inv.number, inv.payments)));
    await logActivity(saved.lead_id, 'Payment', `${inr(paid.amount)} paid in the app (${saved.payments.at(-1)?.receipt})`);
    return true;
  } catch (e) {
    const mine = (await listRows<{ id: number; lms_id: string }>('lms_leads').catch(() => [])).filter((r) => r.lms_id === claim).map((r) => r.id);
    await deleteRows('lms_leads', {}, 'id', mine).catch(() => {});
    throw e;
  }
}

/** Takes the waiting payments onto their invoices, then makes the app match. */
async function push(s: Student, o: Office): Promise<Answer> {
  const seen: string[] = [], held: string[] = [];
  let answer = await send<Answer>({ student: stateOf(s, o) });
  if (answer.waiting.length) {
    for (const p of answer.waiting) (await takePayment(p) ? seen : held).push(p.id);
    answer = await send<Answer>({ student: stateOf(s, { ...o, invoices: await listInvoices() }), seen, held });
  }
  return answer;
}

/** Nobody in the office did this, so no name is written next to it. */
const alone = <T,>(fn: () => Promise<T>) => actor.run({ id: null, name: '', admin: true, areas: [] }, fn);

const told = (a: Answer): AppLogin =>
  a.batch === 'ok' ? { ok: true, text: `App login ready: ${a.email}` }
  : a.batch === 'nocourse' ? { ok: false, text: `App login ready (${a.email}), but this batch has no course on the website, so nothing opens in the app. Choose its course under Batches.` }
  : a.batch === 'missing' ? { ok: false, text: `App login ready (${a.email}), but the app does not have this batch yet. It will be tried again.` }
  : { ok: false, text: `App login ready (${a.email}), but without a course: no batch is chosen, or the batch is not on the website.` };

const why = (s: Student) =>
  s.status === DELETED.value ? 'This student is deleted, so the CRM no longer manages an app login for them.'
  : s.status === 'pending' ? 'The app login is made when the admission is approved.'
  : !isEmail(s.email) ? 'No app login yet: add the student’s email, which they log in with.' : '';

/** Sends one student to the app now. Never throws: the CRM's own work is already saved. */
export async function syncStudent(s: Student | null | undefined): Promise<AppLogin | null> {
  if (!s) return null;
  const no = why(s);
  if (no) return { ok: false, text: no };
  if (s.status !== 'active' && (await appLinks())?.every((l) => l.ref !== String(s.id))) return null;
  try { return told(await alone(async () => push(s, await office()))); } catch (e) {
    console.error('[app sync]', s.id, e);
    const known = e instanceof StoreError && e.status === 409;
    return { ok: false, text: known ? `No app login: ${(e as Error).message.replace(/\.$/, '')}.` : 'The app could not be updated just now. It will be tried again by itself.' };
  }
}

/** After a change to many students: sends each one, or lets go of the deleted ones. The rest is caught up by syncApp. */
export async function syncMany(before: Student[], now: Student[]): Promise<void> {
  try {
    const links = await appLinks();
    if (!links) return;
    const known = new Set(links.map((l) => l.ref)), here = new Map(now.map((s) => [s.id, s])), o = await alone(office);
    const jobs = before.flatMap((old): (() => Promise<unknown>)[] => {
      const s = here.get(old.id);
      if (!s || s.status === DELETED.value) return known.has(String(old.id)) ? [() => releaseStudent(old)] : [];
      return why(s) || (s.status !== 'active' && !known.has(String(s.id))) ? [] : [() => alone(() => push(s, o))];
    });
    for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((j) => j().catch((e) => console.error('[app sync]', (e as Error).message))));
  } catch (e) { console.error('[app sync]', e); }
}

/** For the student's page: how the login is doing, sending it first if the app is behind. */
export async function appLogin(s: Student): Promise<AppLogin | null> {
  const links = why(s) ? null : await appLinks(), l = links?.find((x) => x.ref === String(s.id));
  if (!why(s) && !links) return null;
  if (l && !l.waiting) {
    const now = stateOf(s, await office());
    if (now.hash === l.hash && (now.batch || now.course)) return { ok: true, text: `App login ready: ${l.email}` };
  }
  return syncStudent(s);
}

/** After a change to an invoice: the students it belongs, or belonged, to. */
export async function syncBills(...bills: ({ student_id?: number | null } | null | undefined)[]): Promise<void> {
  const ids = new Set(bills.map((b) => Number(b?.student_id)).filter(Boolean));
  if (!ids.size) return;
  try { for (const s of await listStudents()) if (ids.has(s.id)) await syncStudent(s); } catch (e) { console.error('[app sync]', e); }
}

/** A student deleted in the CRM: takes back the batch, and lets the email be used again. */
export async function releaseStudent(s: { id: number | string; name: string; email: string }): Promise<void> {
  const state = { ref: String(s.id), name: s.name, email: s.email.trim().toLowerCase(), phone: '', batch: '', course: '', active: false, gone: true, bills: [], hash: '' };
  await send({ student: state }).catch((e) => console.error('[app sync] not released:', s.id, (e as Error).message));
}

type Link = { ref: string; name: string; email: string; hash: string; waiting: boolean };
/** The app's students that came from the CRM. Null when the LMS is not connected or not updated yet. */
async function appLinks(): Promise<Link[] | null> {
  try {
    const r = await lmsPool()?.query(`SELECT u.crm_ref AS ref, u.name, u.email, u.crm_hash AS hash,
        EXISTS (SELECT 1 FROM payments p WHERE p.user_id = u.id AND p.crm_bill <> '' AND p.crm_seen = 0 AND p.status = 'paid') AS waiting FROM users u WHERE u.crm_ref <> ''`);
    return (r?.rows as Link[]) ?? null;
  } catch (e) { console.error('[app sync]', (e as Error).message); return null; }
}

const EVERY = 60_000, FEW = 12;
let last = 0, running: Promise<void> | null = null;

/** Finds students whose app does not match the CRM and sends a few of them. Runs when the CRM is opened, and with a larger number after a change for everyone. */
export function syncApp(atOnce = FEW): Promise<void> {
  if (running) return atOnce > FEW ? running.then(() => syncApp(atOnce)) : running;
  if (!lmsPool() || (atOnce === FEW && Date.now() - last < EVERY)) return Promise.resolve();
  running = alone(async () => {
    const links = await appLinks();
    if (!links) return;
    const [students, o] = await Promise.all([listStudents(), office()]);
    const link = new Map(links.map((l) => [l.ref, l])), here = new Set(students.map((s) => String(s.id)));
    const wrong = students.filter((s) => {
      const l = link.get(String(s.id));
      return !why(s) && (l ? l.waiting || l.hash !== stateOf(s, o).hash : s.status === 'active');
    });
    // In a random order, so a few that keep failing never stand in the way of the rest. Payments go first.
    const todo = wrong.map((s) => ({ s, at: link.get(String(s.id))?.waiting ? 0 : Math.random() + 1 })).sort((a, b) => a.at - b.at).slice(0, atOnce);
    for (let i = 0; i < todo.length; i += 4) {
      await Promise.all(todo.slice(i, i + 4).map(({ s }) => push(s, o).catch((e) => console.error('[app sync]', s.id, (e as Error).message))));
    }
    for (const l of links.filter((x) => !here.has(x.ref)).slice(0, atOnce)) await releaseStudent({ id: l.ref, name: l.name, email: l.email });
  }).catch((e) => console.error('[app sync]', e)).finally(() => { last = Date.now(); running = null; });
  return running;
}

/** For pages about fees: waits a moment, so a fee just paid in the app is already on its invoice. */
export async function syncAppFirst(): Promise<void> {
  const job = syncApp();
  after(() => job);
  await Promise.race([job, new Promise((r) => setTimeout(r, 3000))]);
}

export type HeldPayment = { id: string; invoice_id: number; name: string; amount: number; date: string; reference: string };
/** Paid in the app for an invoice that had no such balance any more, so the office has to decide. */
export async function heldPayments(): Promise<HeldPayment[]> {
  try {
    const r = await lmsPool()?.query(`SELECT p.id, p.crm_bill, p.amount, p.created_at, COALESCE(NULLIF(p.gateway_payment_id, ''), p.invoice_no) AS reference, u.name FROM payments p JOIN users u ON u.id = p.user_id
      WHERE p.crm_bill <> '' AND p.crm_seen = 0 AND p.status = 'paid' ORDER BY p.created_at`);
    return (r?.rows ?? []).map((p) => ({ id: p.id, invoice_id: Number(p.crm_bill), name: p.name, amount: Number(p.amount), date: utc(p.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), reference: p.reference }));
  } catch { return []; }
}
/** The office has refunded it or recorded it by hand. */
export const settleHeld = (id: string) => send({ seen: [id] });

/** Who was told about a day's attendance. `reached` is by student id, and missing when nothing could be sent. */
export type AttendanceNotice = { ok: boolean; text: string; reached?: Record<string, { student: boolean; parents: number }> };

/**
 * Tells students and their linked parents what was just saved. The app keeps one notice per person and day,
 * so sending again changes nothing, a corrected mark corrects the notice, and a cleared one takes it away.
 * The attendance is saved already, so a failure here is only reported.
 */
export async function tellAttendance(b: Record<string, unknown>): Promise<AttendanceNotice> {
  try {
    const date = String(b.date), batch_id = Number(b.batch_id);
    const [batches, marks] = await Promise.all([listBatches(), listStudentMarks({ from: date, to: date })]), batch = batches.find((x) => x.id === batch_id);
    const told = (Array.isArray(b.records) ? b.records : []).map((r) => {
      const m = marks.find((x) => x.student_id === Number(r.student_id)), shift = batch?.shifts.find((s) => s.id === m?.shift);
      return { ref: String(Number(r.student_id)), status: m?.status ?? '', place: [batch?.name, shift && shiftLabel(shift)].filter(Boolean).join(', ') };
    });
    const { attendance: reached } = await send<{ attendance?: AttendanceNotice['reached'] }>({ attendance: { date, marks: told } });
    if (!reached) return { ok: false, text: 'Saved, but the app cannot show attendance notices until its own update is live. Use WhatsApp for now.' };
    const now = told.filter((t) => t.status), students = now.filter((t) => reached[t.ref]?.student).length, parents = now.filter((t) => reached[t.ref]?.parents).length;
    return { ok: true, reached, text: `App notifications: ${students} of ${now.length} students and the parents of ${parents}.${students < now.length || parents < now.length ? ' The rest have no app login, so tell them on WhatsApp.' : ''}` };
  } catch (e) {
    console.error('[attendance notice]', e);
    return { ok: false, text: `Saved, but no notification went out: ${e instanceof StoreError ? e.message : 'something went wrong'}. Try “Send notifications” again, or use WhatsApp.` };
  }
}

/** Sends one written message to students, their linked parents, or both, as a notice in the app. */
export async function tellPeople(b: Record<string, unknown>): Promise<AttendanceNotice> {
  const to = ['all', 'student', 'parent'].find((x) => x === b.to), title = String(b.title ?? '').trim().slice(0, 100), text = String(b.text ?? '').trim().slice(0, 1000);
  const ids = new Set((Array.isArray(b.ids) ? b.ids : []).map(Number));
  if (!to || !title || !text) throw new StoreError('Write a title and a message', 400);
  if (/\[[^\]]+\]/.test(text)) throw new StoreError('Fill in the parts in [brackets] first', 400);
  const people = (await listStudents()).filter((s) => ids.has(s.id) && s.status === 'active');
  if (!people.length || people.length > 1000) throw new StoreError('Choose between 1 and 1000 students', 400);
  const fill = (s: Student, name: string) => text.replaceAll('{to}', name).replaceAll('{name}', s.name), key = hash(JSON.stringify([to, title, text, Date.now()])).slice(0, 16);
  const reached: NonNullable<AttendanceNotice['reached']> = {};
  // In parts, so a long message to everyone stays within what the app takes at once.
  for (let i = 0; i < people.length; i += 50) {
    const r = await send<{ notice?: AttendanceNotice['reached'] }>({ notice: { key, to, title, people: people.slice(i, i + 50).map((s) => ({ ref: String(s.id), student: fill(s, s.name), parent: fill(s, s.guardian_name || 'Parent') })) } });
    if (!r.notice) return { ok: false, text: 'The app cannot show these notices until its own update is live. Use WhatsApp for now.' };
    Object.assign(reached, r.notice);
  }
  const all = Object.values(reached), students = all.filter((x) => x.student).length, parents = all.filter((x) => x.parents).length;
  const missing = (to !== 'parent' && students < people.length) || (to !== 'student' && parents < people.length);
  return { ok: true, reached, text: `Sent in the app to ${[to !== 'parent' && `${students} of ${people.length} students`, to !== 'student' && `the parents of ${parents} of ${people.length}`].filter(Boolean).join(' and ')}.${missing ? ' The rest have no app login, so use WhatsApp for them.' : ''}` };
}

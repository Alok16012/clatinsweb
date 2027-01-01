import { leadScope, type Session } from './access';
import { byName } from './actor';
import { CALL_RESULTS, fmtDate, isClosedLead, LEAD_SOURCES, LEAD_STATUSES, statusMeta, todayISO, type CrmLead, type LeadDetails } from './crm';
import { activityRow, deleteRow, deleteRows, getRow, insertRow, insertRows, leadsByPhone, listLeads, listRows, logActivity, normalizeLead, StoreError, updateRow, updateRows } from './crmStore';
import { answerProblem, digitsOf, FIELD_TYPES, KNOWN_FIELDS, slugify, THANKS, type FormField, type LeadForm } from './leadForms';
import { isOption, shownOptions } from './listStore';
import { isDate, type Member } from './office';
import { dropPending } from './studentStore';
import { listMembers } from './team';

/** Leads: who may see which, sharing new ones out, and public lead forms. */

const text = (v: unknown, max = 160) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
const same = (a: string, b: string) => !!a.trim() && a.trim().toLowerCase() === b.trim().toLowerCase();
export const last10 = (p: string) => digitsOf(p).slice(-10);

/* ── Who sees what ───────────────────────────────────────────────────────── */

/** Telecallers only have the leads given to them. Member names are unique (see saveMember). */
export const canOpenLead = (who: Session, l: Pick<CrmLead, 'assigned_to'>) => leadScope(who) === 'all' || (leadScope(who) === 'own' && same(l.assigned_to, who.name));
export const visibleLeads = async (who: Session) => (await listLeads()).filter((l) => canOpenLead(who, l));

/** A lead this person may open, or null. */
export async function findLead(who: Session, id: unknown): Promise<CrmLead | null> {
  const raw = Number.isInteger(Number(id)) && Number(id) > 0 && leadScope(who) ? await getRow<Record<string, unknown>>('leads', Number(id)) : null;
  const lead = raw ? normalizeLead(raw) : null;
  return lead && canOpenLead(who, lead) ? lead : null;
}
export async function leadFor(who: Session, id: unknown): Promise<CrmLead> {
  const lead = await findLead(who, id);
  if (!lead) throw new StoreError('Lead not found', 404);
  return lead;
}
export function needAllLeads(who: Session) {
  if (leadScope(who) !== 'all') throw new StoreError('Your login can only work on the leads given to you', 403);
}

/* ── Sharing ─────────────────────────────────────────────────────────────── */

const opensLeads = (m: Member) => m.active && m.can_login && (m.is_admin || m.areas.includes('leads') || m.areas.includes('my_leads'));
export const leadPeople = async () => (await listMembers()).filter(opensLeads);

/** Gives each new lead to whoever got the fewest today; on a tie, to whoever has waited longest. */
export async function sharer(): Promise<() => string> {
  const people = (await leadPeople()).filter((m) => m.takes_leads).map((m) => m.name);
  if (!people.length) return () => '';
  const midnight = Date.parse(`${todayISO()}T00:00:00+05:30`);
  const recent = (await listRows<Record<string, unknown>>('leads', { column: 'created_at', from: new Date(midnight - 14 * 864e5).toISOString(), to: '9999-12-31' })).map(normalizeLead);
  const load = people.map((name) => {
    const times = recent.filter((l) => same(l.assigned_to, name)).map((l) => Date.parse(l.created_at));
    return { name, today: times.filter((t) => t >= midnight).length, last: Math.max(0, ...times) };
  });
  return () => {
    const next = load.reduce((a, b) => (b.today < a.today || (b.today === a.today && b.last < a.last) ? b : a));
    next.today++; next.last = Math.max(Date.now(), ...load.map((l) => l.last + 1));
    return next.name;
  };
}

/** '' = nobody, 'share' = equally, anything else must be someone who can open leads. */
async function assigner(to: string): Promise<() => string> {
  if (!to) return () => '';
  if (to === 'share') {
    const next = await sharer(), first = next();
    if (!first) throw new StoreError('Nobody is set to receive new leads. Turn it on for someone in Team & Access.', 400);
    let used = false;
    return () => { if (used) return next(); used = true; return first; };
  }
  const person = (await leadPeople()).find((m) => same(m.name, to));
  if (!person) throw new StoreError(`${to} cannot open leads. Give them access in Team & Access first.`, 400);
  return () => person.name;
}

export async function assignLeads(ids: unknown, to: unknown): Promise<CrmLead[]> {
  const wanted = new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0));
  if (!wanted.size || wanted.size > 1000) throw new StoreError('Choose between 1 and 1000 leads', 400);
  const next = await assigner(text(to)), groups = new Map<string, number[]>();
  const leads = (await listLeads()).filter((l) => wanted.has(l.id));
  for (const l of leads) { const name = next(); groups.set(name, [...(groups.get(name) ?? []), l.id]); }
  for (const [name, list] of groups) {
    await updateRows('leads', 'id', list, { assigned_to: name });
    await insertRows('crm_activities', list.map((id) => activityRow(id, 'Status', name ? `Assigned to ${name}` : 'Unassigned'))).catch((e) => console.error('[leads] not logged:', e));
  }
  return (await listLeads()).filter((l) => wanted.has(l.id));
}

/** One change for many leads: `stage`, `follow_up` or `delete`. Telecallers can change their own leads, not delete them. */
export async function changeLeads(who: Session, b: Record<string, unknown>): Promise<CrmLead[]> {
  const wanted = new Set((Array.isArray(b.ids) ? b.ids : []).map(Number)), value = text(b.value, 80);
  if (!wanted.size || wanted.size > 1000) throw new StoreError('Choose between 1 and 1000 leads', 400);
  const leads = (await visibleLeads(who)).filter((l) => wanted.has(l.id)), ids = leads.map((l) => l.id);
  if (!leads.length) throw new StoreError('Lead not found', 404);
  const note = (list: CrmLead[], type: string, say: (l: CrmLead) => string) => insertRows('crm_activities', list.map((l) => activityRow(l.id, type, say(l)))).catch((e) => console.error('[leads] not logged:', e));
  if (b.action === 'delete') {
    needAllLeads(who);
    await dropPending(...ids).catch((e) => console.error('[crm] waiting students not removed:', e));
    // Bills stay on record, without the lead.
    for (const table of ['invoices', 'quotations'] as const) await updateRows(table, 'lead_id', ids, { lead_id: null }).catch((e) => { if (!(e instanceof StoreError && e.status === 503)) throw e; });
    await deleteRows('leads', {}, 'id', ids);
    await deleteRows('crm_activities', {}, 'lead_id', ids).catch((e) => console.error('[crm] timeline not deleted:', e));
    return [];
  }
  if (b.action === 'stage') {
    if (!(await isOption('stages', value))) throw new StoreError('Choose a stage', 400);
    if (value === 'converted') throw new StoreError('An admission needs its batch and fee, so open each lead for that', 400);
    const moving = leads.filter((l) => l.status !== value), won = moving.filter((l) => l.status === 'converted').map((l) => l.id);
    await updateRows('leads', 'id', moving.map((l) => l.id), { status: value });
    if (won.length) await dropPending(...won).catch((e) => console.error('[crm] waiting students not removed:', e));
    await note(moving, 'Status', (l) => `${statusMeta(LEAD_STATUSES, l.status).label} → ${statusMeta(LEAD_STATUSES, value).label}`);
  } else if (b.action === 'follow_up') {
    if (value && !isDate(value)) throw new StoreError('Date is not valid', 400);
    await updateRows('leads', 'id', ids, { follow_up: value });
    await note(leads, 'Follow-up', () => (value ? `Next follow-up on ${fmtDate(value)}` : 'Follow-up cleared'));
  } else throw new StoreError('Choose what to change', 400);
  return (await listLeads()).filter((l) => wanted.has(l.id));
}

/* ── Details ─────────────────────────────────────────────────────────────── */

const EDITABLE_DETAILS = ['guardian_name', 'guardian_phone', 'class', 'school', 'mode', 'lost_reason', 'batch', 'fee_agreed', 'fee_paid', 'pay_mode', 'pay_ref'] as const;
/** Changes what a person may edit; answers and the form a lead came from stay as they were. */
export function mergeDetails(before: LeadDetails, v: unknown): LeadDetails {
  const input = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, out: LeadDetails = { ...before };
  for (const k of EDITABLE_DETAILS) if (k in input) { const t = text(input[k]); if (t) out[k] = t; else delete out[k]; }
  for (const k of ['fee_agreed', 'fee_paid'] as const) if (out[k] && !(Number(out[k]) >= 0)) throw new StoreError('Fee amounts must be numbers', 400);
  return out;
}
/** Left out when empty, so databases without the column keep working. */
const withDetails = (d: LeadDetails) => (Object.keys(d).length ? { details: d } : {});

/* ── Adding ──────────────────────────────────────────────────────────────── */

export async function addLead(who: Session, b: Record<string, unknown>): Promise<CrmLead> {
  const all = leadScope(who) === 'all', phone = text(b.phone, 20), name = text(b.name);
  if (!name || !phone) throw new StoreError('Name and phone are required', 400);
  if (last10(phone).length < 10) throw new StoreError('Enter a 10-digit phone number', 400);
  const twin = !(all && b.allow_duplicate) && (await leadsByPhone(last10(phone)))[0];
  if (twin) {
    throw new StoreError(canOpenLead(who, twin) ? `This number is already a lead: ${twin.name}. Open that lead${all ? ', or tick “Add anyway”' : ''}.`
      : 'This number is already a lead with someone else. Ask your admin to give it to you.', 409);
  }
  const to = all ? (await assigner(text(b.assigned_to)))() : who.name;
  const lead = normalizeLead(await insertRow<Record<string, unknown>>('leads', {
    name, phone, email: text(b.email), program: text(b.program), exam: text(b.exam, 80), message: text(b.message, 2000), source: text(b.source, 80) || 'walk-in', status: (await isOption('stages', text(b.status, 80))) ? text(b.status, 80) : 'new',
    notes: text(b.notes, 5000), follow_up: text(b.follow_up, 10), city: text(b.city), ...(to ? { assigned_to: to } : {}), ...withDetails(mergeDetails({}, b.details)),
  }));
  await logActivity(lead.id, 'Status', to && to !== byName() ? `Lead added and given to ${to}` : 'Lead added');
  return lead;
}

/** Adds leads copied from a sheet. Numbers that are already leads are skipped. */
export async function importLeads(b: Record<string, unknown>): Promise<{ added: number; skipped: string[] }> {
  const rows = (Array.isArray(b.rows) ? b.rows : []) as Record<string, unknown>[];
  if (!rows.length || rows.length > 1000) throw new StoreError('Paste between 1 and 1000 leads', 400);
  const source = text(b.source, 80);
  if (!(await isOption('sources', source))) throw new StoreError('Choose where these leads came from', 400);
  const seen = new Set((await listLeads()).map((l) => last10(l.phone))), skipped: string[] = [];
  const fresh = rows.flatMap((r, i) => {
    const name = text(r?.name), phone = text(r?.phone, 20);
    if (!name || last10(phone).length < 10) throw new StoreError(`Row ${i + 1}: needs a name and a 10-digit phone number`, 400);
    if (seen.has(last10(phone))) { skipped.push(name); return []; }
    seen.add(last10(phone));
    return [{ name, phone, program: text(r.program), exam: 'CLAT', city: text(r.city), notes: text(r.notes, 5000), source, status: 'new', details: mergeDetails({}, { class: r.class, guardian_name: r.guardian_name }) }];
  });
  if (fresh.length) {
    const next = await assigner(text(b.assign_to)), anyDetails = fresh.some((r) => Object.keys(r.details).length);
    await insertRows('leads', fresh.map(({ details, ...r }) => ({ ...r, assigned_to: next(), ...(anyDetails ? { details } : {}) })));
  }
  return { added: fresh.length, skipped };
}

/** What logging a call does to the stage. A stage further along is never moved back. */
export function stageAfterCall(result: string, stage: string): string {
  const r = CALL_RESULTS.find((c) => c.value === result);
  if (!r) throw new StoreError('Unknown call result', 400);
  return r.stage && (r.from as readonly string[]).includes(stage) ? r.stage : stage;
}

/* ── From the website ────────────────────────────────────────────────────── */

type Incoming = Pick<CrmLead, 'name' | 'phone' | 'email' | 'program' | 'exam' | 'message' | 'source'> & { city?: string; details?: LeadDetails; assign_to?: string };

/**
 * A lead from a public form. Someone who asks again stays one lead with the same person,
 * comes back to today's follow-ups, and is reopened if they had been closed.
 */
export async function receiveLead(l: Incoming): Promise<number> {
  const via = l.details?.form ? `form “${l.details.form}”` : LEAD_SOURCES[l.source] ?? l.source;
  const old = (await leadsByPhone(last10(l.phone)).catch(() => []))[0];
  if (old) {
    const said = [l.program, l.exam, l.message, ...Object.entries(l.details?.answers ?? {}).map(([q, a]) => `${q}: ${a}`)].filter(Boolean).join(' · ');
    await logActivity(old.id, 'Note', `Asked again through ${via}${said ? `: ${said}` : ''}`);
    if (old.status !== 'converted') {
      const patch: Record<string, unknown> = { follow_up: todayISO(), ...(isClosedLead(old.status) ? { status: 'new' } : {}) };
      for (const k of ['email', 'city', 'program'] as const) if (!old[k] && l[k]) patch[k] = l[k];
      if (!old.assigned_to) { const name = await freeCaller(l.assign_to); if (name) patch.assigned_to = name; }
      await updateRow('leads', old.id, patch).catch((e) => console.error('[leads] repeat enquiry not updated:', e));
    }
    return old.id;
  }
  const to = await freeCaller(l.assign_to);
  const base = { name: l.name, phone: l.phone, email: l.email, program: l.program, exam: l.exam, message: l.message };
  const flat = Object.entries({ ...l.details, ...l.details?.answers, answers: '', form_id: '', page: '' }).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' | ');
  // An enquiry is never lost to a database that is missing the newer columns.
  const attempts = [
    { ...base, source: l.source, status: 'new', city: l.city ?? '', ...(to ? { assigned_to: to } : {}), ...withDetails(l.details ?? {}) },
    { ...base, message: [l.message, l.city && `City: ${l.city}`, flat].filter(Boolean).join(' | '), source: l.source },
    { ...base, message: [l.message, l.city && `City: ${l.city}`, flat].filter(Boolean).join(' | ') },
  ];
  for (const [i, row] of attempts.entries()) {
    try {
      const { id } = await insertRow<{ id: number }>('leads', row);
      if (i === 0) await logActivity(id, 'Status', `Came in through ${via}${to ? `, given to ${to}` : ''}`);
      return Number(id);
    } catch (e) {
      if (i === attempts.length - 1 || !(e instanceof StoreError) || e.status !== 503) throw e;
    }
  }
  return 0;
}
async function freeCaller(wanted = ''): Promise<string> {
  try {
    if (wanted) { const m = (await leadPeople()).find((p) => same(p.name, wanted)); if (m) return m.name; }
    return (await sharer())();
  } catch (e) { console.error('[leads] not assigned:', e); return ''; }
}

/* ── Lead forms ──────────────────────────────────────────────────────────── */

const toForm = (r: LeadForm): LeadForm => ({ id: Number(r.id), slug: r.slug, title: r.title, subtitle: r.subtitle ?? '', source: r.source || 'form', fields: Array.isArray(r.fields) ? r.fields : [], success_message: r.success_message ?? '', assign_to: r.assign_to ?? '', active: r.active !== false });
export const listForms = async () => (await listRows<LeadForm>('lead_forms')).map(toForm);
/** The live form at a public address. Its course question always offers the website's current courses. */
export async function formBySlug(slug: string): Promise<LeadForm | null> {
  const form = (await listForms()).find((f) => f.active && f.slug === slug);
  if (!form) return null;
  const courses = form.fields.some((f) => f.key === 'program') ? await shownOptions('programs') : [];
  if (!courses.length) return form;
  return { ...form, fields: form.fields.map((f) => (f.key === 'program' ? { ...f, type: 'select', options: courses.map((o) => o.value), choices: courses.map(({ value, group, parent }) => ({ value, group, parent })) } : f)) };
}

export async function saveForm(id: number | null, b: Record<string, unknown>): Promise<LeadForm> {
  const all = await listForms();
  if (id !== null && !all.some((f) => f.id === id)) throw new StoreError('Form not found', 404);
  const used = new Set<string>();
  const fields: FormField[] = (Array.isArray(b.fields) ? b.fields : []).slice(0, 25).map((x: Record<string, unknown>, i: number) => {
    const known = KNOWN_FIELDS.find((k) => k.key === x?.key);
    const label = text(x?.label, 120);
    if (!label) throw new StoreError(`Question ${i + 1} has no text`, 400);
    const type = known && known.type !== 'text' ? known.type : FIELD_TYPES.find((t) => t.value === x.type)?.value ?? 'text';
    const options = type === 'select' ? [...new Set((Array.isArray(x.options) ? x.options : []).map((o) => text(o, 80)).filter(Boolean))].slice(0, 40) : [];
    if (type === 'select' && options.length < 2) throw new StoreError(`“${label}” needs at least two options`, 400);
    let key = known?.key ?? `q_${slugify(label).replace(/-/g, '_') || i + 1}`;
    while (used.has(key)) { if (known) throw new StoreError(`“${label}” is there twice`, 400); key += '_'; }
    used.add(key);
    return { key, label, type, options, required: ['name', 'phone'].includes(key) || x.required === true };
  });
  if (!used.has('name') || !used.has('phone')) throw new StoreError('The form must ask for the name and the mobile number', 400);
  const title = text(b.title, 120), slug = slugify(text(b.slug) || title), assign = text(b.assign_to);
  if (!title) throw new StoreError('Give the form a title', 400);
  if (slug.length < 3) throw new StoreError('The link needs at least 3 letters or numbers', 400);
  if (all.some((f) => f.slug === slug && f.id !== id)) throw new StoreError('Another form already uses this link', 409);
  const row = { slug, title, subtitle: text(b.subtitle, 300), source: (await isOption('sources', text(b.source, 80))) ? text(b.source, 80) : 'form', fields, success_message: text(b.success_message, 300) || THANKS, assign_to: assign ? (await assigner(assign))() : '', active: b.active !== false };
  return toForm(id === null ? await insertRow<LeadForm>('lead_forms', row) : await updateRow<LeadForm>('lead_forms', id, row));
}

export async function deleteForm(id: number): Promise<void> {
  if (!(await getRow('lead_forms', id))) throw new StoreError('Form not found', 404);
  await deleteRow('lead_forms', id);
}

export async function submitForm(slug: string, b: Record<string, unknown>): Promise<string> {
  const form = await formBySlug(slug);
  if (!form) throw new StoreError('This form is closed', 404);
  const given = (b.values && typeof b.values === 'object' ? b.values : {}) as Record<string, unknown>;
  const v = Object.fromEntries(form.fields.map((q) => [q.key, text(given[q.key], q.type === 'textarea' ? 2000 : 200)]));
  const problem = answerProblem(form.fields, v);
  if (problem) throw new StoreError(problem, 400);
  const page = text(b.page, 500);
  // Ads add their own mark to the link, so one form can serve every campaign.
  const source = /[?&](gclid|gbraid|wbraid)=|[?&]utm_source=google/i.test(page) ? 'google-ads' : /[?&]fbclid=|[?&]utm_source=(facebook|instagram|meta|fb|ig)\b/i.test(page) ? 'meta-ads' : form.source;
  const answers = Object.fromEntries(form.fields.filter((q) => q.key.startsWith('q_') && v[q.key]).map((q) => [q.label, v[q.key]]));
  await receiveLead({
    name: v.name, phone: v.phone, email: v.email ?? '', program: v.program ?? '', exam: v.exam ?? '', message: v.message ?? '', city: v.city ?? '', source, assign_to: form.assign_to,
    details: { ...mergeDetails({}, v), form_id: form.id, form: form.title, ...(Object.keys(answers).length ? { answers } : {}) },
  });
  return form.success_message || THANKS;
}

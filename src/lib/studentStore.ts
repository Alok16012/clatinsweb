import { byName } from './actor';
import { todayISO, type Invoice } from './crm';
import { deleteRow, deleteRows, getRow, insertRow, insertRows, leadPaid, listInvoices, listRows, logActivity, normalizeLead, StoreError, updateRow, updateRows } from './crmStore';
import { batchChoices, sameText } from './lists';
import { websitePrograms } from './listStore';
import { isDate } from './office';
import { DELETED, STUDENT_ATTENDANCE, STUDENT_STATUSES, type Batch, type OfflineTest, type Shift, type Student, type StudentMark, type StudentName, type TestMark } from './students';

/** Storage and checks for offline students, batches, attendance and tests. */

const text = (v: unknown, max = 160) => String(v ?? '').trim().slice(0, max);
const list = <T,>(v: unknown) => (Array.isArray(v) ? v : []) as T[];
const day = (v: unknown, what: string) => { const d = text(v, 10); if (d && !isDate(d)) throw new StoreError(`${what} is not valid`, 400); return d; };
const digits = (v: string) => v.replace(/\D/g, '');

/* ── Batches ─────────────────────────────────────────────────────────────── */

const toBatch = (b: Batch): Batch => ({
  id: Number(b.id), name: b.name, course: b.course ?? '', room: b.room ?? '', capacity: Number(b.capacity) || 0,
  start_date: b.start_date ?? '', end_date: b.end_date ?? '', shifts: list(b.shifts), timetable: list(b.timetable), active: b.active !== false,
});
export const listBatches = async () => (await listRows<Batch>('student_batches')).map(toBatch).sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));

export async function saveBatch(id: number | null, b: Record<string, unknown>): Promise<Batch> {
  const all = await listBatches();
  if (id !== null && !all.some((x) => x.id === id)) throw new StoreError('Batch not found', 404);
  const before = all.find((x) => x.id === id), time = /^([01]\d|2[0-3]):[0-5]\d$/;
  const shifts: Shift[] = (b.shifts === undefined ? before?.shifts ?? [] : list<Record<string, unknown>>(b.shifts)).slice(0, 30)
    .map((s) => ({ id: text(s?.id, 20), name: text(s?.name, 40), from: text(s?.from, 5), to: text(s?.to, 5) })).sort((x, y) => x.from.localeCompare(y.from));
  if (shifts.some((s) => !s.name || !time.test(s.from) || !time.test(s.to) || s.from >= s.to)) throw new StoreError('Every shift needs a name, a start time and a later end time', 400);
  if (shifts.some((s, i) => !/^[a-z0-9]{6,20}$/.test(s.id) || shifts.some((x, j) => j !== i && (x.id === s.id || sameText(x.name, s.name))))) throw new StoreError('Two shifts of one batch cannot have the same name', 400);
  const dropped = (before?.shifts ?? []).filter((s) => !shifts.some((x) => x.id === s.id));
  if (dropped.length) {
    const inside = (await listStudents()).filter((s) => s.batch_id === id && s.status === 'active'), busy = dropped.find((x) => inside.some((s) => s.shift === x.id));
    if (busy) throw new StoreError(`Students are in the ${busy.name} shift. Move them to another shift first.`, 409);
  }
  const timetable = list<Record<string, unknown>>(b.timetable).slice(0, 200).map((c) => {
    const shift = shifts.find((s) => s.id === c?.shift), own = !shift || c?.own === true;
    return { day: Number(c?.day), from: own ? text(c?.from, 5) : shift.from, to: own ? text(c?.to, 5) : shift.to, subject: text(c?.subject, 80), teacher: text(c?.teacher, 80), ...(shift ? { shift: shift.id, ...(own ? { own } : {}) } : {}) };
  });
  if (timetable.some((c) => !(c.day >= 1 && c.day <= 7) || !time.test(c.from) || !time.test(c.to) || c.from >= c.to)) throw new StoreError('Every class needs a start time and a later end time', 400);
  const row = {
    name: text(b.name, 80), course: text(b.course), room: text(b.room, 60), capacity: Math.max(0, Math.floor(Number(b.capacity) || 0)),
    start_date: day(b.start_date, 'Start date'), end_date: day(b.end_date, 'End date'), active: b.active !== false,
    timetable: timetable.sort((x, y) => x.day - y.day || x.from.localeCompare(y.from)),
    // Left out while there are none, so batches can be saved before the shifts SQL is run.
    ...(shifts.length || before?.shifts.length ? { shifts } : {}),
  };
  if (!row.name) throw new StoreError('Batch name is required', 400);
  if (all.some((x) => x.id !== id && x.name.toLowerCase() === row.name.toLowerCase())) throw new StoreError('A batch with this name already exists', 409);
  if (!row.active && id !== null && (await listStudents()).some((s) => s.batch_id === id && s.status === 'active')) throw new StoreError('Students are still studying in this batch. Move them or mark them completed first.', 409);
  return toBatch(id === null ? await insertRow<Batch>('student_batches', row) : await updateRow<Batch>('student_batches', id, row));
}

/** The batch with this name. A batch that is only on the website yet gets its classroom batch now. */
async function batchIdFor(input: unknown): Promise<number | null> {
  const name = text(input, 80);
  if (!name) return null;
  const known = (await listBatches()).find((b) => sameText(b.name, name));
  if (known) return known.id;
  const site = batchChoices(await websitePrograms()).find((o) => sameText(o.value.slice(0, 80), name));
  if (!site) throw new StoreError(`There is no batch called “${name}”`, 400);
  return (await saveBatch(null, { name: site.value, course: site.value })).id;
}

export async function deleteBatch(id: number): Promise<void> {
  if (!(await getRow('student_batches', id))) throw new StoreError('Batch not found', 404);
  const [students, marks, tests] = await Promise.all([allStudents(), listRows<StudentMark>('student_attendance'), listTests()]);
  if (students.some((s) => s.batch_id === id) || marks.some((m) => Number(m.batch_id) === id) || tests.some((t) => t.batch_id === id)) {
    throw new StoreError('This batch has students or records. Untick “Running” instead.', 409);
  }
  await deleteRow('student_batches', id);
}

/* ── Students ────────────────────────────────────────────────────────────── */

const toStudent = (s: Student): Student => ({
  id: Number(s.id), created_at: s.created_at, roll: s.roll, name: s.name, phone: s.phone ?? '', email: s.email ?? '', dob: s.dob ?? '', guardian_name: s.guardian_name ?? '',
  guardian_phone: s.guardian_phone ?? '', address: s.address ?? '', school: s.school ?? '', target: s.target ?? '', batch_id: s.batch_id ? Number(s.batch_id) : null, shift: s.shift ?? '',
  joined: s.joined ?? '', status: s.status || 'active', left_on: s.left_on ?? '', documents: list(s.documents), kit: list(s.kit), notes: s.notes ?? '', lead_id: s.lead_id ? Number(s.lead_id) : null,
});
/** Deleted students too: for old records, free roll numbers and the Deleted list. */
export const allStudents = async () => (await listRows<Student>('offline_students')).map(toStudent).sort((a, b) => a.name.localeCompare(b.name));
export const listStudents = async () => (await allStudents()).filter((s) => s.status !== DELETED.value);
export const getStudent = async (id: number) => { const s = Number.isInteger(id) ? await getRow<Student>('offline_students', id) : null; return s ? toStudent(s) : null; };
/** For teachers: no phone numbers, addresses or notes. */
export const listStudentNames = async (): Promise<StudentName[]> =>
  (await listStudents()).map(({ id, roll, name, batch_id, shift, joined, status }) => ({ id, roll, name, batch_id, shift, joined, status }));

function studentRow(b: Record<string, unknown>) {
  // 'pending' is only set and cleared by the verify step below.
  const status = STUDENT_STATUSES.find((s) => s.value === b.status && s.value !== 'pending')?.value ?? 'active';
  const row = {
    name: text(b.name, 120), phone: text(b.phone, 20), email: text(b.email), dob: day(b.dob, 'Date of birth'), guardian_name: text(b.guardian_name, 120), guardian_phone: text(b.guardian_phone, 20),
    address: text(b.address, 400), school: text(b.school), target: text(b.target, 60), batch_id: Number(b.batch_id) || null, joined: day(b.joined, 'Joining date') || todayISO(),
    status, left_on: status === 'active' ? '' : day(b.left_on, 'Leaving date') || todayISO(),
    documents: [...new Set(list(b.documents).map((d) => text(d, 60)).filter(Boolean))].slice(0, 30),
    kit: list<Record<string, unknown>>(b.kit).map((k) => ({ item: text(k?.item, 60), date: day(k?.date, 'Date') || todayISO() })).filter((k) => k.item).slice(0, 50),
    notes: text(b.notes, 2000),
  };
  if (!row.name) throw new StoreError('Student name is required', 400);
  for (const p of [row.phone, row.guardian_phone]) if (p && (digits(p).length < 10 || digits(p).length > 15)) throw new StoreError(`${p} is not a valid phone number`, 400);
  if (!row.phone && !row.guardian_phone) throw new StoreError('Add the student’s or a parent’s phone number', 400);
  return row;
}

/** Roll numbers run through the year: S26-001, S26-002 … */
const addWithRoll = (rows: Record<string, unknown>[]) => withRoll(rows, () => insertRows('offline_students', rows));
async function withRoll<T>(rows: Record<string, unknown>[], save: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const prefix = `S${todayISO().slice(2, 4)}-`;
    const last = (await allStudents()).reduce((m, s) => (s.roll.startsWith(prefix) ? Math.max(m, Number(s.roll.slice(prefix.length)) || 0) : m), 0);
    rows.forEach((r, i) => { r.roll = prefix + String(last + i + 1).padStart(3, '0'); });
    try { return await save(); } catch (e) {
      // Someone else took the number in the same moment: count again.
      if (attempt >= 15 || !(e instanceof StoreError) || !/roll/.test(e.message)) throw e;
      await new Promise((r) => setTimeout(r, Math.random() * 60 * (attempt + 1)));
    }
  }
}

const checkBatch = async (id: number | null) => { if (id && !(await getRow('student_batches', id))) throw new StoreError('Batch not found', 404); };

/** Puts the chosen shift on the row if it is one of the row's batch, else none. Not written while there is nothing to write. */
async function setShift(row: Record<string, unknown>, wanted: unknown, before = ''): Promise<void> {
  const shift = wanted ? (await listBatches()).find((b) => b.id === row.batch_id)?.shifts.find((s) => s.id === wanted)?.id ?? '' : '';
  if (shift || before) row.shift = shift;
}

export async function admitStudent(b: Record<string, unknown>, leadId: number | null): Promise<Student> {
  const row: Record<string, unknown> = { ...studentRow(b), lead_id: leadId };
  await checkBatch(row.batch_id as number | null);
  const all = await listStudents();
  if (leadId && all.some((s) => s.lead_id === leadId)) throw new StoreError('This lead is already in Students', 409);
  if (leadId && !(await getRow('leads', leadId))) throw new StoreError('Lead not found', 404);
  const twin = all.find((s) => s.name.toLowerCase() === String(row.name).toLowerCase() && [s.phone, s.guardian_phone].some((p) => p && [row.phone, row.guardian_phone].includes(p)));
  if (twin && !b.allow_duplicate) throw new StoreError(`${twin.name} is already a student (${twin.roll})`, 409);
  if ('batch_name' in b) row.batch_id = await batchIdFor(b.batch_name);
  await setShift(row, b.shift);
  await addWithRoll([row]);
  const student = (await listStudents()).find((s) => s.roll === row.roll)!;
  if (leadId) {
    await leadPaid(leadId, 'admission taken').catch((e) => console.error('[crm] lead not marked converted:', e));
    await logActivity(leadId, 'Status', `Admission done: roll no. ${student.roll}`);
    await linkBills(leadId, student.id);
  }
  return student;
}
/** Bills already made for the enquiry now belong to the student. */
async function linkBills(leadId: number, studentId: number) {
  const bills = (await listInvoices().catch(() => [] as Invoice[])).filter((i) => i.lead_id === leadId && !i.student_id);
  await Promise.all(bills.map((i) => updateRow('invoices', i.id, { student_id: studentId })));
}

/* ── From lead to student ────────────────────────────────────────────────── */

/** A won lead waits in Students until the office checks it. The roll number comes with the approval. */
export async function studentFromLead(leadId: number): Promise<void> {
  const raw = await getRow<Record<string, unknown>>('leads', leadId);
  if (!raw || (await listStudents()).some((s) => s.lead_id === leadId)) return;
  const l = normalizeLead(raw), d = l.details;
  const batch = d.batch ? (await listBatches()).find((b) => b.active && b.name === d.batch) : undefined;
  try {
    await insertRow('offline_students', {
      roll: `NEW-${leadId}`, name: l.name, phone: l.phone, email: l.email, guardian_name: d.guardian_name ?? '', guardian_phone: d.guardian_phone ?? '', address: l.city,
      school: [d.school, d.class].filter(Boolean).join(', '), target: l.exam, batch_id: batch?.id ?? null, joined: todayISO(), status: 'pending', notes: l.program ? `Interested in: ${l.program}` : '', lead_id: leadId,
    });
    await logActivity(leadId, 'Status', 'Sent to Students for checking');
  } catch (e) { if (!(e instanceof StoreError && e.status === 409)) throw e; } // someone else just did
}

/** These leads are no longer won, so their unchecked students go away too. */
export async function dropPending(...leadIds: number[]): Promise<void> {
  const ids = (await listStudents()).filter((x) => x.status === 'pending' && x.lead_id && leadIds.includes(x.lead_id)).map((s) => s.id);
  await deleteRows('offline_students', {}, 'id', ids);
}

/** Office check: approve (gives the roll number) or send back to the telecaller. */
export async function verifyStudent(id: number, b: Record<string, unknown>): Promise<Student | null> {
  const before = await getStudent(id);
  if (!before) throw new StoreError('Student not found', 404);
  if (before.status !== 'pending') throw new StoreError('This student is already checked', 409);
  if (b.decision === 'approve') {
    const row: Record<string, unknown> = studentRow({ ...before, ...b, status: 'active' });
    if ('batch_name' in b) row.batch_id = await batchIdFor(b.batch_name);
    else await checkBatch(row.batch_id as number | null);
    await setShift(row, 'shift' in b ? b.shift : before.shift, before.shift);
    const student = toStudent(await withRoll([row], () => updateRow<Student>('offline_students', id, row)));
    if (before.lead_id) { await logActivity(before.lead_id, 'Status', `Admission checked: roll no. ${student.roll}`); await linkBills(before.lead_id, id); }
    return student;
  }
  if (b.decision !== 'back') throw new StoreError('Choose what to do with this admission', 400);
  const reason = text(b.reason, 300);
  if (!reason) throw new StoreError('Write why it is going back, so the telecaller knows what to do', 400);
  if ((await listInvoices()).some((i) => i.status !== 'cancelled' && i.paid > 0 && (i.student_id === id || (before.lead_id && i.lead_id === before.lead_id)))) {
    throw new StoreError('A fee is already recorded for this person. Cancel that invoice first.', 409);
  }
  await deleteRow('offline_students', id);
  if (before.lead_id) await updateRow('leads', before.lead_id, { status: 'fee_pending', follow_up: todayISO() });
  await logActivity(before.lead_id, 'Status', `Admission sent back: ${reason}`);
  return null;
}

export async function editStudent(id: number, b: Record<string, unknown>): Promise<Student> {
  const before = await getStudent(id);
  if (!before) throw new StoreError('Student not found', 404);
  const row: Record<string, unknown> & { batch_id: number | null } = studentRow({ ...before, ...b });
  if (before.status === DELETED.value) throw new StoreError('This student is deleted. Restore them first.', 409);
  if (before.status === 'pending') Object.assign(row, { status: 'pending', left_on: '' });
  if ('batch_name' in b) row.batch_id = await batchIdFor(b.batch_name);
  else if (row.batch_id !== before.batch_id) await checkBatch(row.batch_id);
  await setShift(row, 'shift' in b ? b.shift : before.shift, before.shift);
  return toStudent(await updateRow<Student>('offline_students', id, row));
}

/**
 * One change for many students. `delete` takes them out of every list and keeps their invoices, payments,
 * attendance and marks; `restore` brings them back. Gives the students as they were and as they are now.
 */
export async function changeStudents(ids: unknown, b: Record<string, unknown>): Promise<{ before: Student[]; now: Student[] }> {
  const wanted = new Set(list<unknown>(ids).map(Number).filter((n) => Number.isInteger(n) && n > 0));
  if (!wanted.size || wanted.size > 1000) throw new StoreError('Choose between 1 and 1000 students', 400);
  const found = (await allStudents()).filter((s) => wanted.has(s.id)), gone = (s: Student) => s.status === DELETED.value;
  let before = found.filter((s) => !gone(s));
  const set = (patch: Record<string, unknown>) => updateRows('offline_students', 'id', before.map((s) => s.id), patch);
  if (b.action === 'delete') {
    // An admission nobody has checked yet has no records, so it goes away completely.
    const unchecked = before.filter((s) => s.status === 'pending').map((s) => s.id), rest = before.filter((s) => s.status !== 'pending').map((s) => s.id);
    await deleteRows('offline_students', {}, 'id', unchecked);
    // The lead is let go, so the same person can be admitted from it again.
    await updateRows('offline_students', 'id', rest, { status: DELETED.value, left_on: todayISO(), lead_id: null });
  } else if (b.action === 'restore') {
    before = found.filter(gone);
    await set({ status: 'active', left_on: '' });
  } else {
    before = before.filter((s) => s.status !== 'pending');
    if (b.action === 'batch') {
      const batch_id = await batchIdFor(b.value), moved = before.filter((s) => s.shift && s.batch_id !== batch_id).map((s) => s.id);
      await set({ batch_id });
      if (moved.length) await updateRows('offline_students', 'id', moved, { shift: '' });
    } else if (b.action === 'shift') {
      const batch = (await listBatches()).find((x) => x.shifts.some((s) => s.id === b.value)), out = before.filter((s) => s.batch_id !== batch?.id);
      if (!batch) throw new StoreError('Shift not found', 404);
      if (out.length) throw new StoreError(`Not in ${batch.name}: ${out.slice(0, 5).map((s) => s.name).join(', ')}. Move them to the batch first.`, 409);
      await set({ shift: b.value });
    }
    else if (b.action === 'status' && STUDENT_STATUSES.some((s) => s.value === b.value && s.value !== 'pending')) await set({ status: b.value, left_on: b.value === 'active' ? '' : todayISO() });
    else throw new StoreError('Choose what to change', 400);
  }
  if (!before.length) throw new StoreError('Student not found', 404);
  const ids2 = new Set(before.map((s) => s.id));
  return { before, now: (await allStudents()).filter((s) => ids2.has(s.id)) };
}

/** Adds students copied from a sheet. Nothing is saved unless every row is right. */
export async function importStudents(input: unknown): Promise<{ added: number; skipped: string[] }> {
  const rows = list<Record<string, unknown>>(input);
  if (!rows.length || rows.length > 500) throw new StoreError('Paste between 1 and 500 students', 400);
  const [batches, all] = await Promise.all([listBatches(), listStudents()]);
  const key = (s: { name: string; phone: string; guardian_phone: string }) => `${s.name.toLowerCase()}|${digits(s.phone || s.guardian_phone).slice(-10)}`;
  const seen = new Set(all.map(key)), skipped: string[] = [];
  const fresh = rows.flatMap((r, i) => {
    try {
      const batch = text(r?.batch), match = batches.find((x) => x.name.toLowerCase() === batch.toLowerCase());
      if (batch && !match) throw new StoreError(`there is no batch called “${batch}”. Add it first.`, 400);
      const row = { ...studentRow({ ...r, batch_id: match?.id }), lead_id: null };
      if (seen.has(key(row))) { skipped.push(row.name); return []; }
      seen.add(key(row));
      return [row];
    } catch (e) { throw new StoreError(`Row ${i + 1}: ${(e as Error).message}`, 400); }
  });
  if (fresh.length) await addWithRoll(fresh);
  return { added: fresh.length, skipped };
}

/* ── Attendance ──────────────────────────────────────────────────────────── */

export const listStudentMarks = async (range?: { from: string; to: string }): Promise<StudentMark[]> =>
  (await listRows<StudentMark>('student_attendance', range && { column: 'date', ...range })).map((m) => ({ student_id: Number(m.student_id), batch_id: Number(m.batch_id), date: m.date, status: m.status, shift: m.shift ?? '' }));

/** Saves one batch for one day. An empty status goes back to "not marked". */
export async function saveStudentAttendance(b: Record<string, unknown>): Promise<StudentMark[]> {
  const { date } = b, batch_id = Number(b.batch_id);
  if (!isDate(date)) throw new StoreError('Date is not valid', 400);
  if (date > todayISO()) throw new StoreError('Attendance cannot be marked for a future date', 400);
  if (!batch_id || !(await getRow('student_batches', batch_id))) throw new StoreError('Choose a batch', 400);
  const known = new Map((await listStudents()).map((s) => [s.id, s]));
  const before = new Map((await listStudentMarks({ from: date, to: date })).filter((m) => m.batch_id === batch_id).map((m) => [m.student_id, m]));
  const marked = new Map<number, Record<string, unknown>>(), cleared = new Set<number>(), shifts = new Map<number, string>();
  for (const r of list<Record<string, unknown>>(b.records)) {
    const student_id = Number(r?.student_id);
    const s = known.get(student_id);
    if (!s) throw new StoreError('Student not found', 404);
    if (!r.status) { cleared.add(student_id); continue; }
    if (!STUDENT_ATTENDANCE.some((s) => s.value === r.status)) throw new StoreError('Unknown attendance status', 400);
    marked.set(student_id, { student_id, batch_id, date, status: r.status, by_name: byName() });
    // A mark keeps the shift it was made in, also after the student moves to another one.
    shifts.set(student_id, before.get(student_id)?.shift || (s.batch_id === batch_id ? s.shift : ''));
  }
  // Every row of one save must have the same columns.
  if ([...shifts.values()].some(Boolean) || [...before.values()].some((m) => m.shift)) for (const [id, row] of marked) row.shift = shifts.get(id);
  await insertRows('student_attendance', [...marked.values()], ['student_id', 'date']);
  await deleteRows('student_attendance', { date, batch_id }, 'student_id', [...cleared]);
  return (await listStudentMarks({ from: date, to: date })).filter((m) => m.batch_id === batch_id);
}

/* ── Tests ───────────────────────────────────────────────────────────────── */

const toTest = (t: OfflineTest): OfflineTest => ({ id: Number(t.id), name: t.name, date: t.date, course: t.course ?? '', batch_id: t.batch_id ? Number(t.batch_id) : null, shift: t.shift ?? '', subject: t.subject ?? '', start_time: t.start_time ?? '', end_time: t.end_time ?? '', sections: list(t.sections), by_name: t.by_name ?? '' });
export const listTests = async () => (await listRows<OfflineTest>('offline_tests')).map(toTest).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
export const getTest = async (id: number) => { const t = Number.isInteger(id) ? await getRow<OfflineTest>('offline_tests', id) : null; return t ? toTest(t) : null; };
export const listTestMarks = async (): Promise<TestMark[]> =>
  (await listRows<TestMark>('test_marks')).map((m) => ({ test_id: Number(m.test_id), student_id: Number(m.student_id), marks: list<number>(m.marks).map(Number), total: Number(m.total) || 0 }));

export async function saveTest(id: number | null, b: Record<string, unknown>): Promise<OfflineTest> {
  const before = id === null ? null : await getTest(id);
  if (id !== null && !before) throw new StoreError('Test not found', 404);
  const sections = list<Record<string, unknown>>(b.sections).map((s) => ({ name: text(s?.name, 60), max: Number(s?.max) || 0 })).filter((s) => s.name || s.max);
  const row = { name: text(b.name), date: day(b.date, 'Date') || todayISO(), batch_id: 'batch_name' in b ? await batchIdFor(b.batch_name) : Number(b.batch_id) || null, sections };
  const more: Record<string, string> = { course: text(b.course ?? before?.course), shift: '', subject: text(b.subject ?? before?.subject, 80), start_time: text(b.start_time ?? before?.start_time, 5), end_time: text(b.end_time ?? before?.end_time, 5) };
  if (!row.name) throw new StoreError('Test name is required', 400);
  if (!sections.length || sections.length > 12 || sections.some((s) => !s.name || !(s.max > 0))) throw new StoreError('Every section needs a name and maximum marks', 400);
  await checkBatch(row.batch_id);
  const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
  if ([more.start_time, more.end_time].some((t) => t && !clock.test(t))) throw new StoreError('The time is not valid', 400);
  if (more.end_time && !(more.start_time && more.start_time < more.end_time)) throw new StoreError('The test needs a start time before its end time', 400);
  const wanted = b.shift ?? before?.shift;
  if (wanted) more.shift = (await listBatches()).find((x) => x.id === row.batch_id)?.shifts.find((s) => s.id === wanted)?.id ?? '';
  // Only what is filled in or was before, so a plain test can be saved before the new SQL is run.
  for (const [k, v] of Object.entries(more)) if (v || before?.[k as 'course']) Object.assign(row, { [k]: v });
  if (before && JSON.stringify(before.sections.map((s) => [s.name, s.max])) !== JSON.stringify(sections.map((s) => [s.name, s.max])) && (await listTestMarks()).some((m) => m.test_id === id)) {
    throw new StoreError('Marks are already entered, so the sections cannot change', 409);
  }
  return toTest(before ? await updateRow<OfflineTest>('offline_tests', before.id, row) : await insertRow<OfflineTest>('offline_tests', { ...row, by_name: byName() }));
}

export async function deleteTest(id: number, admin: boolean): Promise<void> {
  if (!(await getTest(id))) throw new StoreError('Test not found', 404);
  const students = (await listTestMarks()).filter((m) => m.test_id === id).map((m) => m.student_id);
  if (students.length && !admin) throw new StoreError('This test has marks. Only an admin can delete it.', 403);
  await deleteRows('test_marks', { test_id: id }, 'student_id', students);
  await deleteRow('offline_tests', id);
}

/** Saves marks; `marks: null` means the student did not take the test. */
export async function saveTestMarks(id: number, input: unknown): Promise<TestMark[]> {
  const test = await getTest(id);
  if (!test) throw new StoreError('Test not found', 404);
  const names = new Map((await listStudents()).map((s) => [s.id, s.name]));
  const rows = new Map<number, Record<string, unknown>>(), cleared = new Set<number>();
  for (const r of list<{ student_id: unknown; marks: unknown }>(input)) {
    const student_id = Number(r?.student_id), name = names.get(student_id);
    if (!name) throw new StoreError('Student not found', 404);
    if (r.marks === null) { cleared.add(student_id); continue; }
    const marks = list<unknown>(r.marks).map(Number);
    if (marks.length !== test.sections.length || marks.some((m) => !Number.isFinite(m))) throw new StoreError(`${name}: fill the marks of every section`, 400);
    // Negative marking can take a section below zero, but not by more than its maximum.
    marks.forEach((m, i) => { if (Math.abs(m) > test.sections[i].max) throw new StoreError(`${name}: ${test.sections[i].name} is out of ${test.sections[i].max}`, 400); });
    rows.set(student_id, { test_id: id, student_id, marks, total: Math.round(marks.reduce((s, m) => s + m, 0) * 100) / 100 });
  }
  await insertRows('test_marks', [...rows.values()], ['test_id', 'student_id']);
  await deleteRows('test_marks', { test_id: id }, 'student_id', [...cleared]);
  return (await listTestMarks()).filter((m) => m.test_id === id);
}

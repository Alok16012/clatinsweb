/** Offline students, batches, attendance and tests: types and pure helpers (safe for client and server). */

export const STUDENT_STATUSES = [
  { value: 'pending',   label: 'To verify', color: '#854D0E', bg: '#FEF9C3' },
  { value: 'active',    label: 'Studying',  color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'completed', label: 'Completed', color: '#0056D2', bg: '#E7EEFF' },
  { value: 'left',      label: 'Left',      color: '#6B7280', bg: '#F3F4F6' },
] as const;
export const DELETE_NOTE = 'They leave the student list and their batch closes in the app. Invoices, payments, attendance and marks stay on record. You can bring them back from Students → Deleted.';
/** Taken out of every list, but kept with their invoices, attendance and marks. Can be brought back. */
export const DELETED = { value: 'deleted', label: 'Deleted', color: '#B42318', bg: '#FEE4E2' } as const;
export const STUDENT_ATTENDANCE = [
  { value: 'present', short: 'P',  label: 'Present', color: '#0F7A4E', bg: '#CAF4DE' },
  { value: 'late',    short: 'LT', label: 'Late',    color: '#A1450F', bg: '#FDF0DC' },
  { value: 'absent',  short: 'A',  label: 'Absent',  color: '#B42318', bg: '#FEE4E2' },
  { value: 'leave',   short: 'L',  label: 'Leave',   color: '#7C3AED', bg: '#EDE9FE' },
] as const;
export type StudentAttendanceStatus = (typeof STUDENT_ATTENDANCE)[number]['value'];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const SUBJECTS = ['English', 'Current Affairs & GK', 'Legal Reasoning', 'Logical Reasoning', 'Quantitative Techniques', 'Mock test', 'Doubt class'];
export const DOCUMENTS = ['Photo', 'Aadhaar copy', 'Class 10 marksheet', 'Class 12 marksheet', 'Address proof', 'Signed admission form'];
export const KIT_ITEMS = ['Books set', 'Bag', 'ID card', 'T-shirt', 'Notebook'];
/** The UG CLAT paper: 120 questions, one mark each. */
export const CLAT_SECTIONS: TestSection[] = [{ name: 'English', max: 24 }, { name: 'Current Affairs & GK', max: 30 }, { name: 'Legal Reasoning', max: 30 }, { name: 'Logical Reasoning', max: 24 }, { name: 'Quantitative', max: 12 }];

/** A batch can run in several shifts. `id` stays the same when the shift is renamed. */
export type Shift = { id: string; name: string; from: string; to: string };
/** A class in a shift takes the shift's timing, unless `own` is set: then it has its own within that shift. */
export type ClassSlot = { day: number; from: string; to: string; subject: string; teacher: string; shift?: string; own?: boolean };
export type Batch = { id: number; name: string; course: string; room: string; capacity: number; start_date: string; end_date: string; shifts: Shift[]; timetable: ClassSlot[]; active: boolean };
export const NEW_BATCH: Omit<Batch, 'id'> = { name: '', course: '', room: '', capacity: 0, start_date: '', end_date: '', shifts: [], timetable: [], active: true };
/** A batch on the Batches screen. `id` is null for one that is only on the website so far. */
export type BatchCard = Omit<Batch, 'id'> & { id: number | null; site: boolean; online: boolean; hint: string; students: number; in_shift: Record<string, number> };
export type KitItem = { item: string; date: string };
export type Student = {
  id: number; created_at: string; roll: string; name: string; phone: string; email: string; dob: string; guardian_name: string; guardian_phone: string;
  address: string; school: string; target: string; batch_id: number | null; shift: string; joined: string; status: string; left_on: string;
  documents: string[]; kit: KitItem[]; notes: string; lead_id: number | null;
};
/** A student from the office register, the app, or both. `id` is 0 when they are only in the app. */
export type Person = Student & { app_id: string; online: boolean; offline: boolean; batches: string[] };
export const MODES = [{ value: 'all', label: 'All' }, { value: 'offline', label: 'Offline' }, { value: 'online', label: 'Online' }] as const;
export type Mode = (typeof MODES)[number]['value'];
export const inMode = (x: { online: boolean; offline: boolean }, mode: Mode) => mode === 'all' || x[mode];
/** All a teacher sees of a student. */
export type StudentName = Pick<Student, 'id' | 'roll' | 'name' | 'batch_id' | 'shift' | 'joined' | 'status'>;
export type StudentMark = { student_id: number; batch_id: number; date: string; status: StudentAttendanceStatus; shift: string };
export type TestSection = { name: string; max: number };
/** `course`, `batch_id` and `shift` say who it is for; empty means everyone. No `subject` means a full mock test. */
export type OfflineTest = { id: number; name: string; date: string; course: string; batch_id: number | null; shift: string; subject: string; start_time: string; end_time: string; sections: TestSection[]; by_name: string };
export type TestState = 'ongoing' | 'upcoming' | 'finished';
/** `now` is Indian time, such as 2027-01-05 16:30. Without an end time a test runs to the end of its day. */
export function testState(t: Pick<OfflineTest, 'date' | 'start_time' | 'end_time'>, now: string): TestState {
  return now < `${t.date} ${t.start_time || '00:00'}` ? 'upcoming' : now <= `${t.date} ${t.end_time || '23:59'}` ? 'ongoing' : 'finished';
}
export type TestMark = { test_id: number; student_id: number; marks: number[]; total: number };

export const maxMarks = (t: Pick<OfflineTest, 'sections'>) => t.sections.reduce((s, x) => s + x.max, 0);
/** Equal totals share a rank: 1, 2, 2, 4. */
export const rankOf = (total: number, all: { total: number }[]) => 1 + all.filter((m) => m.total > total).length;
export const parentPhone = (s: Pick<Student, 'phone' | 'guardian_phone'>) => s.guardian_phone || s.phone;

/** Late counts as attended; leave is not counted either way. */
export function attendanceRate(marks: Pick<StudentMark, 'status'>[]): number | null {
  const counted = marks.filter((m) => m.status !== 'leave');
  return counted.length ? Math.round((counted.filter((m) => m.status !== 'absent').length / counted.length) * 100) : null;
}

/** 16:05 → 4:05 pm */
export const clock = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const shiftLabel = (s: Shift) => `${s.name} (${clock(s.from)} – ${clock(s.to)})`;
/** In the address and the pickers: students of a batch with shifts who are in none of them. */
export const NO_SHIFT = 'none';
/** The shift of this batch a student counts under: the one on the mark, else the one they are in now. */
export function shiftOf(batch: Pick<Batch, 'id' | 'shifts'>, s: Pick<Student, 'batch_id' | 'shift'>, mark?: Pick<StudentMark, 'shift'>): string {
  const known = (id?: string) => !!id && batch.shifts.some((x) => x.id === id);
  return known(mark?.shift) ? mark!.shift : s.batch_id === batch.id && known(s.shift) ? s.shift : NO_SHIFT;
}

/** The same teacher, or the same room, in two classes at once. Two shifts of one batch may run side by side. */
export function findClashes(batches: Batch[]): string[] {
  const all = batches.filter((b) => b.active).flatMap((b) => b.timetable.map((c) => ({ ...c, batch: b.name, room: b.room })));
  const out: string[] = [];
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    if (a.day !== b.day || a.from >= b.to || b.from >= a.to) return;
    const same = (x: string, y: string) => !!x && x.trim().toLowerCase() === y.trim().toLowerCase();
    const apart = !!a.shift && !!b.shift && a.shift !== b.shift;
    const what = same(a.teacher, b.teacher) ? a.teacher : same(a.room, b.room) && (a.batch !== b.batch || apart) ? `Room ${a.room}` : a.batch === b.batch && !apart ? a.batch : '';
    if (what) out.push(`${what} has two classes on ${DAYS[a.day - 1]}: ${a.batch} ${a.from}–${a.to} and ${b.batch} ${b.from}–${b.to}`);
  }));
  return out;
}

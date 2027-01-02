/** Course → batch → shift, the same way on every CRM screen (safe for client and server). */
import { batchChoices, courseOfBatch, isOnlineBatch, sameText, type Option } from './lists';
import { NO_SHIFT, shiftLabel, shiftOf, type Batch, type Shift, type Student } from './students';

/** `key` is the batch's id, or its name while it is only on the website. */
export type BatchOption = { key: string; name: string; course: string; online: boolean; shifts: Shift[] };
/** Empty means any. `batch` is a BatchOption key, `shift` a shift's id or NO_SHIFT. */
export type Place = { course: string; batch: string; shift: string };
export const ANYWHERE: Place = { course: '', batch: '', shift: '' };

/** The office's batches, then the ones on the website that nobody has been admitted to yet. */
export const placeOptions = (programs: Option[], batches: Batch[]): BatchOption[] => [
  ...batches.map((b) => ({ key: String(b.id), name: b.name, course: courseOfBatch(programs, b), online: isOnlineBatch(programs, b), shifts: b.shifts })),
  ...batchChoices(programs).filter((o) => !batches.some((b) => sameText(b.name, o.value.slice(0, 80)))).map((o) => ({ key: o.value, name: o.value, course: o.parent ?? o.value, online: !!o.online, shifts: [] })),
];

export function placeOf(options: BatchOption[], s?: Pick<Student, 'batch_id' | 'shift'> | null): Place {
  const b = s?.batch_id ? options.find((o) => o.key === String(s.batch_id)) : undefined;
  return b ? { course: b.course, batch: b.key, shift: b.shifts.length ? shiftOf({ id: Number(b.key), shifts: b.shifts }, s!) : '' } : ANYWHERE;
}
export const inPlace = (p: Place, f: Place) => (!f.course || p.course === f.course) && (!f.batch || p.batch === f.batch) && (!f.shift || p.shift === f.shift);
/** For something meant for many, such as a test: an empty part covers everyone. */
export const covers = (t: Place, f: Place) => (!f.course || !t.course || t.course === f.course) && (!f.batch || !t.batch || t.batch === f.batch) && (!f.shift || !t.shift || t.shift === f.shift);

/** The names of a place, for columns. */
export function placeNames(options: BatchOption[], p: Place): { course: string; batch: string; shift: string } {
  const b = options.find((o) => o.key === p.batch), s = b?.shifts.find((x) => x.id === p.shift);
  return { course: p.course, batch: b?.name ?? '', shift: s ? shiftLabel(s) : p.shift === NO_SHIFT ? 'Not decided' : '' };
}

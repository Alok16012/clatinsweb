'use client';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import type { BatchOption, Place } from '@/lib/places';
import { NO_SHIFT, shiftLabel } from '@/lib/students';

/** Course, then its batches, then the batch's shifts. Choosing a batch fills in its course. */
export default function PlaceFilter({ options, value, onChange, any = true }: { options: BatchOption[]; value: Place; onChange: (p: Place) => void; /** Also offer students who are in no shift. */ any?: boolean }) {
  const courses = [...new Set([...options.map((b) => b.course), ...(value.course ? [value.course] : [])])].sort(), inCourse = options.filter((b) => !value.course || b.course === value.course), batch = options.find((b) => b.key === value.batch);
  return (
    <>
      <label><span className={labelCls}>Course</span><select className={inputCls} value={value.course} onChange={(e) => onChange({ course: e.target.value, batch: '', shift: '' })}><option value="">All courses</option>{courses.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label><span className={labelCls}>Batch</span><select className={inputCls} value={value.batch} onChange={(e) => onChange({ course: options.find((b) => b.key === e.target.value)?.course ?? value.course, batch: e.target.value, shift: '' })}><option value="">All batches</option>{inCourse.map((b) => <option key={b.key} value={b.key}>{b.name}</option>)}</select></label>
      <label><span className={labelCls}>Shift</span><select className={inputCls} disabled={!batch?.shifts.length} value={value.shift} onChange={(e) => onChange({ ...value, shift: e.target.value })}><option value="">{!batch ? 'Choose a batch first' : batch.shifts.length ? 'All shifts' : 'No shifts in this batch'}</option>{batch?.shifts.map((s) => <option key={s.id} value={s.id}>{shiftLabel(s)}</option>)}{any && !!batch?.shifts.length && <option value={NO_SHIFT}>Without a shift</option>}</select></label>
    </>
  );
}

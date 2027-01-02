'use client';
import PlaceFilter from '@/components/crm/PlaceFilter';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import type { AppTest } from '@/lib/lmsStudents';
import { ANYWHERE, covers, type BatchOption, type Place } from '@/lib/places';
import { clock, type OfflineTest } from '@/lib/students';
import type { TestRow } from '@/lib/testBook';

/** The filters and names that the Tests and Results pages share. */
export type TestFilter = { place: Place; kind: '' | 'mock' | 'subject'; q: string };
export const ALL_TESTS: TestFilter = { place: ANYWHERE, kind: '', q: '' };
export const testPlace = (t: Pick<OfflineTest, 'course' | 'batch_id' | 'shift'>): Place => ({ course: t.course, batch: t.batch_id ? String(t.batch_id) : '', shift: t.shift });
const named = (name: string, f: TestFilter) => name.toLowerCase().includes(f.q.trim().toLowerCase());
export const offlineIn = (t: TestRow, f: TestFilter) => covers(testPlace(t), f.place) && (!f.kind || (f.kind === 'subject') === !!t.subject) && named(`${t.name} ${t.subject}`, f);
/** The app gives a test to a whole course, so a batch or shift only narrows it down to the course. */
export const onlineIn = (t: AppTest, f: TestFilter) => covers({ ...ANYWHERE, course: t.course }, { ...ANYWHERE, course: f.place.course }) && (!f.kind || (f.kind === 'mock') === (t.type === 'mock')) && named(t.name, f);

export const timeOf = (t: Pick<OfflineTest, 'start_time' | 'end_time'>) => (t.start_time ? `${clock(t.start_time)}${t.end_time ? ` – ${clock(t.end_time)}` : ''}` : '');

export function TestFilters({ options, value: f, onChange }: { options: BatchOption[]; value: TestFilter; onChange: (f: TestFilter) => void }) {
  return (
    <div className="mb-5 bg-white rounded-2xl border border-[#E5E9F2] p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
      <PlaceFilter any={false} options={options} value={f.place} onChange={(place) => onChange({ ...f, place })} />
      <label><span className={labelCls}>Type</span><select className={inputCls} value={f.kind} onChange={(e) => onChange({ ...f, kind: e.target.value as TestFilter['kind'] })}><option value="">Mock and subject tests</option><option value="mock">Mock tests</option><option value="subject">Subject tests</option></select></label>
      <label><span className={labelCls}>Test</span><input className={inputCls} placeholder="Search by name" value={f.q} onChange={(e) => onChange({ ...f, q: e.target.value })} /></label>
    </div>
  );
}

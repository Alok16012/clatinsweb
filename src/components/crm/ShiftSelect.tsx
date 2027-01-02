'use client';
import { inputCls, labelCls } from '@/components/admin/AdminUI';
import { sameText } from '@/lib/lists';
import { shiftLabel, type Batch } from '@/lib/students';

/** The shift of a student, out of the shifts of the batch chosen next to it. Not shown for a batch without shifts. */
export default function ShiftSelect({ batches, batch, value, onChange }: { batches: Batch[]; batch: string; value: string; onChange: (id: string) => void }) {
  const shifts = batches.find((b) => batch && sameText(b.name, batch))?.shifts ?? [];
  if (!shifts.length) return null;
  return (
    <label className="block"><span className={labelCls}>Shift</span>
      <select className={inputCls} value={shifts.some((s) => s.id === value) ? value : ''} onChange={(e) => onChange(e.target.value)}><option value="">Not decided</option>{shifts.map((s) => <option key={s.id} value={s.id}>{shiftLabel(s)}</option>)}</select>
    </label>
  );
}

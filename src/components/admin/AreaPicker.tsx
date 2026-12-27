'use client';
import { AREA_GROUPS, AREAS, type Area } from '@/lib/access';

const LEADS: Area[] = ['leads', 'my_leads'];

/** Ticks for what a person or role can open. All leads and only their own leads replace each other. */
export default function AreaPicker({ value, onChange }: { value: Area[]; onChange: (areas: Area[]) => void }) {
  const toggle = (a: Area, on: boolean) => onChange(on ? [...value.filter((x) => !(LEADS.includes(a) && LEADS.includes(x))), a] : value.filter((x) => x !== a));
  return (
    <div className="space-y-4">
      {AREA_GROUPS.map((g) => {
        const inGroup = AREAS.filter((a) => a.group === g);
        const all = g === 'Leads' ? null : inGroup.every((a) => value.includes(a.value));
        return (
          <fieldset key={g}>
            <legend className="mb-1.5 flex w-full items-center justify-between text-xs font-semibold text-[#07133B]"><span>{g}</span>
              {all !== null && <button type="button" className="font-semibold text-[#0056D2] hover:underline" onClick={() => onChange(all ? value.filter((v) => !inGroup.some((a) => a.value === v)) : [...new Set([...value, ...inGroup.map((a) => a.value)])])}>{all ? 'Untick all' : 'Tick all'}</button>}</legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {inGroup.map((a) => (
                <label key={a.value} className="flex items-start gap-2 rounded-xl border border-[#E5E9F2] p-3 text-sm cursor-pointer has-checked:border-[#0056D2] has-checked:bg-[#F3F7FF]"><input type="checkbox" className="mt-1" checked={value.includes(a.value)} onChange={(e) => toggle(a.value, e.target.checked)} />
                  <span><b className="text-gray-900">{a.label}</b><span className="block text-xs text-gray-600">{a.hint}</span></span></label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

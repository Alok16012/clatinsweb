export type CourseChoice = { value: string; group?: string; parent?: string };

/** Courses under their headings, with batches set in below their course, for a native select. */
export default function CourseOptions({ choices }: { choices: CourseChoice[] }) {
  return [...new Set(choices.map((c) => c.group ?? ''))].map((g) => (
    <optgroup key={g} label={g || 'Courses'}>
      {choices.filter((c) => (c.group ?? '') === g).map((c) => <option key={c.value} value={c.value}>{c.parent ? `\u00a0\u00a0\u00a0${c.value}` : c.value}</option>)}
    </optgroup>
  ));
}

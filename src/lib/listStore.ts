import { getCourseCategories, getBatches, getCourses, getExams } from './getData';
import { readContent, StoreError, writeContent } from './crmStore';
import { LISTS, optionsOf, sameText, type BaseLists, type ListEdits, type ListName, type Option } from './lists';
import { inr } from './crm';
import { feeNumber } from './seo';

/** Where the CRM dropdowns get their choices: the website's courses and batches, plus the admin's changes. */

/** Courses with their batches under them, in the website's own order. A new course or batch shows up by itself. */
export async function websitePrograms(): Promise<Option[]> {
  const [courses, batches, categories] = await Promise.all([getCourses(), getBatches(), getCourseCategories().catch(() => [])]);
  const kinds = [...new Set([...categories.map((c) => c.key), ...courses.map((c) => c.category)])];
  const out: Option[] = [];
  const add = (o: Option) => { if (o.value && !out.some((x) => sameText(x.value, o.value))) out.push(o); };
  for (const kind of kinds) {
    const group = categories.find((c) => c.key === kind)?.label ?? kind;
    for (const c of courses.filter((x) => x.category === kind)) {
      const title = c.title.trim();
      // "CLAT" is both a classroom and an online course, so those say which one.
      const online = kind !== 'offline';
      const twice = courses.some((x) => x.slug !== c.slug && sameText(x.title, title));
      const course = twice ? `${title} (${group.replace(/ courses?$/i, '')})` : title;
      add({ value: course, label: course, group, online, slug: c.slug, rate: feeNumber(c.fee) ?? undefined });
      for (const b of batches.filter((x) => x.courseSlug === c.slug)) {
        const name = b.name.trim(), rate = feeNumber(b.fee) ?? undefined;
        add({ value: name, label: name, group, parent: course, online, slug: b.slug, rate, hint: [rate && inr(rate), b.startDate?.trim()].filter(Boolean).join(' · ') });
      }
    }
  }
  return out;
}

export async function baseLists(): Promise<BaseLists> {
  const [programs, exams] = await Promise.all([
    websitePrograms().catch((e) => { console.error('[lists] website courses not read:', e); return []; }),
    getExams().catch(() => []),
  ]);
  const codes = exams.map((e) => e.code?.trim()).filter((c) => c && !LISTS.exams.some((o) => sameText(o.value, c)));
  return { ...LISTS, programs, exams: [...LISTS.exams.slice(0, -1), ...[...new Set(codes)].map((c) => ({ value: c, label: c })), ...LISTS.exams.slice(-1)] };
}

const readEdits = async () => (await readContent<ListEdits>('lists')) ?? {};
/** Without the settings table there are simply no changes yet. */
export const listEdits = () => readEdits().catch((e): ListEdits => { console.error('[lists] not read:', e); return {}; });

export const shownOptions = async (name: ListName): Promise<Option[]> => {
  const [base, edits] = await Promise.all([name === 'programs' || name === 'exams' ? baseLists().then((b) => b[name]) : LISTS[name], listEdits()]);
  return optionsOf(base, edits[name]).shown;
};
/** Is this a choice of the list, also one that was removed later? */
export async function isOption(name: Exclude<ListName, 'programs' | 'exams'>, value: string): Promise<boolean> {
  return LISTS[name].some((o) => o.value === value) || !!(await listEdits())[name]?.added.includes(value);
}

/** One change by an admin. Removing a ready-made choice only hides it, so it can be put back. */
export async function editList(b: Record<string, unknown>): Promise<ListEdits> {
  const name = b.list as ListName, value = String(b.value ?? '').replace(/\s+/g, ' ').trim();
  if (!Object.hasOwn(LISTS, name)) throw new StoreError('Unknown list', 400);
  if (!value) throw new StoreError('Write the name first', 400);
  const edits = await readEdits(), base = (await baseLists())[name];
  const edit = { added: [...(edits[name]?.added ?? [])], hidden: [...(edits[name]?.hidden ?? [])] };
  const known = base.find((o) => sameText(o.value, value) || sameText(o.label, value));
  const unhide = (v: string) => { edit.hidden = edit.hidden.filter((h) => h !== v); };
  if (b.action === 'add') {
    if (value.length > 80) throw new StoreError('Keep the name under 80 letters', 400);
    // The reports recognise these words in a lead's history.
    if ((name === 'stages' && sameText(value, 'Converted')) || (name === 'activities' && ['status', 'follow-up'].includes(value.toLowerCase()))) throw new StoreError(`“${value}” is used by the CRM itself. Choose another name.`, 400);
    if (known && edit.hidden.includes(known.value)) unhide(known.value);
    else if (known || edit.added.some((v) => sameText(v, value))) throw new StoreError(`“${value}” is already in the list`, 409);
    else if (edit.added.length >= 200) throw new StoreError('This list is full', 400);
    else edit.added.push(value);
  } else if (b.action === 'remove') {
    if (known?.locked) throw new StoreError(`“${known.label}” is used by the CRM itself, so it has to stay`, 400);
    edit.added = edit.added.filter((v) => !sameText(v, value));
    if (known && !edit.hidden.includes(known.value)) edit.hidden.push(known.value);
  } else if (b.action === 'restore') unhide(known?.value ?? value);
  else throw new StoreError('Unknown change', 400);
  const next = { ...edits, [name]: edit };
  await writeContent('lists', next);
  return next;
}

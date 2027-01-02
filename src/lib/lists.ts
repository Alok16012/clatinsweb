/** The choices inside CRM dropdowns, and the admin's changes to them (safe for client and server). */
import { ACTIVITY_TYPES, LEAD_CLASSES, LEAD_MODES, LEAD_SOURCES, LEAD_STATUSES, LOST_REASONS, PAYMENT_MODES } from './crm';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './office';
import { SUBJECTS } from './students';

/**
 * `group` is the heading it stands under, `parent` the course a batch belongs to.
 * `slug` is its address on the website. `locked` choices cannot be removed, because the CRM itself uses them.
 */
export type Option = { value: string; label: string; group?: string; parent?: string; hint?: string; rate?: number; online?: boolean; slug?: string; locked?: boolean };
export type ListEdit = { added: string[]; hidden: string[] };

const plain = (values: readonly string[]): Option[] => values.map((v) => ({ value: v, label: v }));
const year = new Date().getFullYear();
/** Stages that calls, admissions and reports move leads into by themselves. */
const FIXED_STAGES = ['new', 'no_answer', 'contacted', 'fee_pending', 'converted', 'not_interested', 'lost', 'invalid'];

/** Every dropdown an admin may change. `programs` and `exams` are filled in from the website. */
export const LISTS = {
  programs: [] as Option[],
  exams: plain(['CLAT', 'AILET', 'CUET', 'MH-CET Law', 'Not sure yet']),
  targets: plain(['CLAT', 'AILET', 'CUET'].flatMap((x) => [1, 2, 3].map((n) => `${x} ${year + n}`))),
  stages: LEAD_STATUSES.map((s): Option => ({ value: s.value, label: s.label, locked: FIXED_STAGES.includes(s.value) })),
  sources: Object.entries(LEAD_SOURCES).map(([value, label]): Option => ({ value, label })),
  classes: plain(LEAD_CLASSES),
  modes: plain(LEAD_MODES),
  lost_reasons: plain(LOST_REASONS),
  payment_modes: plain(PAYMENT_MODES),
  activities: plain(ACTIVITY_TYPES),
  subjects: plain(SUBJECTS),
  expense_categories: plain(EXPENSE_CATEGORIES),
  income_categories: plain(INCOME_CATEGORIES),
};
export type ListName = keyof typeof LISTS;
export type ListEdits = Partial<Record<ListName, ListEdit>>;
/** The choices before the admin's changes, with the website's courses and exams in place. */
export type BaseLists = Record<ListName, Option[]>;

export const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What the dropdown shows, and what the admin took out of it. */
export function optionsOf(base: Option[], edit?: ListEdit): { shown: Option[]; removed: Option[] } {
  const hidden = new Set(edit?.hidden);
  const own = (edit?.added ?? []).filter((v) => !base.some((o) => sameText(o.value, v) || sameText(o.label, v)));
  const all: Option[] = [...base, ...own.map((v) => ({ value: v, label: v, ...(base.some((o) => o.group) ? { group: 'Added by admin' } : {}) }))];
  const gone = (o: Option) => !o.locked && hidden.has(o.value);
  return { shown: all.filter((o) => !gone(o) && !(o.parent && hidden.has(o.parent))), removed: all.filter(gone) };
}

/** What a student can be admitted to: every batch, and courses that have no batches. */
export const batchChoices = (programs: Option[]) => programs.filter((o) => o.parent || !programs.some((x) => x.parent === o.value));
/** Does this batch belong to an online course on the website? */
export const isOnlineBatch = (programs: Option[], b: { name: string; course: string }) =>
  !!(programs.find((o) => sameText(o.value, b.name)) ?? programs.find((o) => b.course && sameText(o.value, b.course)))?.online;

/** The website course a classroom batch belongs to, or the course written on the batch. */
export function courseOfBatch(programs: Option[], b: { name: string; course: string }): string {
  const o = programs.find((x) => sameText(x.value.slice(0, 80), b.name)) ?? programs.find((x) => b.course && sameText(x.value, b.course));
  return o ? o.parent ?? o.value : b.course || 'Other batches';
}

/** Name of a stage or source, also for ones the admin added (those are saved under their name). */
export const optionLabel = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? value;

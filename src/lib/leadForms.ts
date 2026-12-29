/** Public lead forms: types and pure helpers (safe for client and server). */
import { LEAD_CLASSES, LEAD_MODES } from './crm';

export type FieldType = 'text' | 'phone' | 'email' | 'number' | 'textarea' | 'select';
export type FormField = { key: string; label: string; type: FieldType; required: boolean; options: string[]; /** Courses with their headings, for the course question. */ choices?: { value: string; group?: string; parent?: string }[] };
export type LeadForm = { id: number; slug: string; title: string; subtitle: string; source: string; fields: FormField[]; success_message: string; assign_to: string; active: boolean };
/** What a visitor's browser gets. */
export type PublicLeadForm = Pick<LeadForm, 'slug' | 'title' | 'subtitle' | 'fields'>;

const f = (key: string, label: string, type: FieldType = 'text', options: string[] = [], required = false): FormField => ({ key, label, type, options, required });
/** Questions whose answers go to their own place on the lead. Any other question is kept under its label. */
export const KNOWN_FIELDS: FormField[] = [
  f('name', 'Student name', 'text', [], true),
  f('phone', 'Mobile number', 'phone', [], true),
  f('class', 'Class', 'select', [...LEAD_CLASSES]),
  f('exam', 'Which exam?', 'select', ['CLAT', 'AILET', 'CUET', 'MH-CET Law', 'Not sure yet']),
  f('mode', 'Classroom or online?', 'select', [...LEAD_MODES]),
  f('program', 'Course interested in'),
  f('city', 'City'),
  f('school', 'School / college'),
  f('guardian_name', 'Parent name'),
  f('guardian_phone', 'Parent mobile number', 'phone'),
  f('email', 'Email', 'email'),
  f('message', 'Anything you want to ask?', 'textarea'),
];
export const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Short answer' }, { value: 'textarea', label: 'Long answer' }, { value: 'select', label: 'Choose one' },
  { value: 'number', label: 'Number' }, { value: 'phone', label: 'Phone' }, { value: 'email', label: 'Email' },
];
export const DEFAULT_FIELDS = KNOWN_FIELDS.filter((x) => ['name', 'phone', 'class', 'exam', 'mode', 'city'].includes(x.key));
export const THANKS = 'Thank you! Our counsellor will call you soon.';
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const digitsOf = (p: string) => p.replace(/\D/g, '');

/** The first problem with the answers, or '' when they are fine. */
export function answerProblem(fields: FormField[], values: Record<string, string>): string {
  for (const q of fields) { const p = fieldProblem(q, values[q.key] ?? ''); if (p) return `${q.label}: ${p}`; }
  return '';
}
/** What is wrong with one answer, or ''. */
export function fieldProblem(q: FormField, value: string): string {
  const v = value.trim();
  if (!v) return q.required ? (q.type === 'select' ? 'please choose one' : 'please fill this in') : '';
  if (q.type === 'phone' && (digitsOf(v).length < 10 || digitsOf(v).length > 13)) return 'enter a 10-digit number';
  if (q.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'enter an email like name@gmail.com';
  if (q.type === 'number' && !Number.isFinite(Number(v))) return 'enter a number';
  if (q.type === 'select' && !q.options.includes(v)) return 'choose one of the options';
  return '';
}

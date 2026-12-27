/**
 * Who may open what in the admin (safe for client and server).
 * The owner (main admin password) and team members with full access can do everything.
 * Everyone else only gets the areas ticked for them in CRM → Team & Access.
 */
export const AREAS = [
  { value: 'my_leads',   label: 'Only their own leads', hint: 'For telecallers: calls and follows up the leads given to them. Cannot see others’ leads, delete or export' },
  { value: 'leads',      label: 'All leads',           hint: 'Every enquiry, giving leads to people, lead forms and the calling report' },
  { value: 'students',   label: 'Offline students',    hint: 'Admissions, student details, batches and messages to parents' },
  { value: 'classes',    label: 'Student attendance & tests', hint: 'For teachers: attendance and marks only, no phone numbers or fees' },
  { value: 'billing',    label: 'Quotations & invoices', hint: 'Create bills and record fee payments' },
  { value: 'accounts',   label: 'Accounts & salaries', hint: 'Income, expenses, balances and staff salaries' },
  { value: 'attendance', label: 'Staff attendance',    hint: 'Mark daily attendance and see the monthly sheet' },
  { value: 'website',    label: 'Website Management',  hint: 'Website pages, blogs, exams and photos' },
  { value: 'lms',        label: 'LMS',                 hint: 'Courses, batches, faculty and the full LMS admin' },
] as const;
export type Role = { name: string; about: string; areas: Area[] };
/** Ready-made access for common jobs in a coaching institute. */
export const ROLES: Role[] = [
  { name: 'Telecaller',     about: 'Calls the leads given to them', areas: ['my_leads'] },
  { name: 'Counsellor',     about: 'Handles all leads, admissions and fees', areas: ['leads', 'students', 'billing'] },
  { name: 'Front desk',     about: 'Walk-ins, admissions, fees and attendance', areas: ['leads', 'students', 'classes', 'billing', 'attendance'] },
  { name: 'Teacher',        about: 'Student attendance and marks only', areas: ['classes'] },
  { name: 'Accountant',     about: 'Fees, expenses and salaries', areas: ['billing', 'accounts'] },
  { name: 'Centre manager', about: 'The whole CRM, but not logins or settings', areas: ['leads', 'students', 'classes', 'billing', 'accounts', 'attendance'] },
  { name: 'Content writer', about: 'Website pages and blogs', areas: ['website'] },
  { name: 'Academic head',  about: 'LMS, students and tests', areas: ['students', 'classes', 'lms'] },
];
/** The job whose access is exactly this, or 'Custom'. Worked out each time, so the name never hides a changed tick. */
export function roleOf(m: { is_admin: boolean; areas: readonly Area[] }): string {
  if (m.is_admin) return 'Admin';
  return ROLES.find((r) => r.areas.length === m.areas.length && r.areas.every((a) => m.areas.includes(a)))?.name ?? 'Custom';
}
export type Area = (typeof AREAS)[number]['value'];
/** 'admin' = only the owner and full-access members. */
export type Need = Area | 'admin';

export const CRM_AREAS: Area[] = ['my_leads', 'leads', 'students', 'classes', 'billing', 'accounts', 'attendance'];

/** `id` is null for the owner, who logs in with the main password. */
export type Session = { id: number | null; name: string; admin: boolean; areas: Area[] };

export const can = (s: Session, need: Need) => s.admin || (need !== 'admin' && s.areas.includes(need));

/** Every lead, only the ones given to this person, or none. */
export const leadScope = (s: Session): 'all' | 'own' | null => (can(s, 'leads') ? 'all' : can(s, 'my_leads') ? 'own' : null);

const API_RULES: [prefix: string, needs: Need[]][] = [
  // These routes check the person against each lead themselves (see leadStore).
  ['/api/admin/leads', ['leads', 'my_leads']],
  ['/api/admin/crm/leads', ['leads', 'my_leads']],
  ['/api/admin/crm/activities', ['leads', 'my_leads']],
  ['/api/admin/crm/lead-forms', ['leads']],
  ['/api/admin/crm/students', ['students']],
  ['/api/admin/crm/batches', ['students']],
  ['/api/admin/crm/student-attendance', ['students', 'classes']],
  ['/api/admin/crm/tests', ['students', 'classes']],
  ['/api/admin/crm/quotations', ['billing']],
  ['/api/admin/crm/invoices', ['billing']],
  ['/api/admin/crm/accounts', ['accounts']],
  ['/api/admin/crm/salaries', ['accounts']],
  ['/api/admin/crm/attendance', ['attendance']],
  ['/api/admin/blogs', ['website']],
  ['/api/admin/categories', ['website']],
  ['/api/admin/exams', ['website']],
  ['/api/admin/home-content', ['website']],
  ['/api/admin/courses', ['lms']],
  ['/api/admin/course-categories', ['lms']],
  ['/api/admin/batches', ['lms']],
  ['/api/admin/faculty', ['lms']],
];

/** May this person call this admin API? Any address not listed is for admins only. */
export function canCallApi(s: Session, path: string, method: string): boolean {
  if (s.admin) return true;
  const under = (prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
  if (under('/api/admin/my-password')) return true;
  // Course and faculty forms upload photos too, but only website editors may delete them.
  if (under('/api/admin/media')) return can(s, 'website') || (method !== 'DELETE' && can(s, 'lms'));
  return API_RULES.some(([prefix, needs]) => under(prefix) && needs.some((n) => can(s, n)));
}

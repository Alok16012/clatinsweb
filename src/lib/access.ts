/**
 * Who may open what in the admin (safe for client and server).
 * The owner (main admin password) and team members with full access can do everything.
 * Everyone else only gets the areas ticked for them in CRM → Team & Access.
 */
export const AREAS = [
  { value: 'leads',      label: 'Leads',               hint: 'Enquiries, follow-ups and call notes' },
  { value: 'students',   label: 'Offline students',    hint: 'Admissions, student details, batches and messages to parents' },
  { value: 'classes',    label: 'Student attendance & tests', hint: 'For teachers: attendance and marks only, no phone numbers or fees' },
  { value: 'billing',    label: 'Quotations & invoices', hint: 'Create bills and record fee payments' },
  { value: 'accounts',   label: 'Accounts & salaries', hint: 'Income, expenses, balances and staff salaries' },
  { value: 'attendance', label: 'Staff attendance',    hint: 'Mark daily attendance and see the monthly sheet' },
  { value: 'website',    label: 'Website Management',  hint: 'Website pages, blogs, exams and photos' },
  { value: 'lms',        label: 'LMS',                 hint: 'Courses, batches, faculty and the full LMS admin' },
] as const;
export type Area = (typeof AREAS)[number]['value'];
/** 'admin' = only the owner and full-access members. */
export type Need = Area | 'admin';

export const CRM_AREAS: Area[] = ['leads', 'students', 'classes', 'billing', 'accounts', 'attendance'];

/** `id` is null for the owner, who logs in with the main password. */
export type Session = { id: number | null; name: string; admin: boolean; areas: Area[] };

export const can = (s: Session, need: Need) => s.admin || (need !== 'admin' && s.areas.includes(need));

const API_RULES: [prefix: string, needs: Need[]][] = [
  ['/api/admin/leads', ['leads']],
  ['/api/admin/crm/leads', ['leads']],
  ['/api/admin/crm/activities', ['leads']],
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

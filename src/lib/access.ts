/**
 * Who may open what in the admin (safe for client and server).
 * The owner (main admin password) and team members with full access can do everything.
 * Everyone else only gets the areas ticked for them in CRM → Team & Access.
 */
export const AREAS = [
  { value: 'my_leads',     group: 'Leads', label: 'Only their own leads', hint: 'For telecallers: calls and follows up the leads given to them. Cannot see others’ leads, delete or export' },
  { value: 'leads',        group: 'Leads', label: 'All leads',            hint: 'Every enquiry, giving leads to people, lead forms' },
  { value: 'students',     group: 'Students', label: 'Students',  hint: 'Checking new admissions, student details, batches and messages to parents' },
  { value: 'classes',      group: 'Students', label: 'Student attendance & tests', hint: 'For teachers: attendance and marks only, no phone numbers or fees' },
  { value: 'billing',      group: 'Fees & office', label: 'Quotations & invoices', hint: 'Create bills and record fee payments' },
  { value: 'accounts',     group: 'Fees & office', label: 'Accounts & salaries',   hint: 'Income, expenses, balances and staff salaries' },
  { value: 'attendance',   group: 'Fees & office', label: 'Staff attendance',      hint: 'Mark daily attendance and see the monthly sheet' },
  { value: 'rep_fees',     group: 'Reports', label: 'Fee report',            hint: 'Fees collected, billed, pending and overdue totals' },
  { value: 'rep_money',    group: 'Reports', label: 'Income & expense report', hint: 'Profit, expenses by category and account balances' },
  { value: 'rep_leads',    group: 'Reports', label: 'Leads & calling report', hint: 'Sources, stages, conversions and each telecaller’s calls' },
  { value: 'rep_students', group: 'Reports', label: 'Students report',       hint: 'Admissions, batch strength, attendance and test averages' },
  { value: 'rep_staff',    group: 'Reports', label: 'Staff report',          hint: 'Staff attendance and work done, without salaries' },
  { value: 'website',      group: 'Website & LMS', label: 'Website Management', hint: 'Website pages, blogs, exams and photos' },
  { value: 'lms',          group: 'Website & LMS', label: 'LMS',             hint: 'Courses, batches, faculty and the full LMS admin' },
] as const;
export const AREA_GROUPS = [...new Set(AREAS.map((a) => a.group))];
export const REPORT_AREAS = ['rep_fees', 'rep_money', 'rep_leads', 'rep_students', 'rep_staff'] as const satisfies Area[];
export type Role = { name: string; about: string; areas: Area[] };
/** A role the admin made. People who have it follow its access when it changes. */
export type CustomRole = Role & { id: number };
/** Ready-made access for common jobs in a coaching institute. */
export const ROLES: Role[] = [
  { name: 'Telecaller',     about: 'Calls the leads given to them', areas: ['my_leads'] },
  { name: 'Counsellor',     about: 'Handles all leads, admissions and fees', areas: ['leads', 'students', 'billing', 'rep_leads'] },
  { name: 'Front desk',     about: 'Walk-ins, admissions, fees and attendance', areas: ['leads', 'students', 'classes', 'billing', 'attendance'] },
  { name: 'Teacher',        about: 'Student attendance and marks only', areas: ['classes'] },
  { name: 'Accountant',     about: 'Fees, expenses, salaries and money reports', areas: ['billing', 'accounts', 'rep_fees', 'rep_money'] },
  { name: 'Centre manager', about: 'The whole CRM and every report, but not logins or settings', areas: ['leads', 'students', 'classes', 'billing', 'accounts', 'attendance', ...REPORT_AREAS] },
  { name: 'Director',       about: 'Sees every report, changes nothing', areas: [...REPORT_AREAS] },
  { name: 'Content writer', about: 'Website pages and blogs', areas: ['website'] },
  { name: 'Academic head',  about: 'LMS, students, tests and their report', areas: ['students', 'classes', 'rep_students', 'lms'] },
];
/** Ready-made roles still in use: not removed, and not replaced by an own role of the same name. */
export const readyRoles = (removed: string[], custom: CustomRole[]) => ROLES.filter((r) => !removed.includes(r.name) && !custom.some((c) => c.name.toLowerCase() === r.name.toLowerCase()));
/** The name of someone's access: their own role, a ready-made one with exactly these ticks, or 'Custom'. */
export function roleOf(m: { is_admin: boolean; areas: readonly Area[]; role_id?: number | null }, custom: CustomRole[], ready: Role[]): string {
  if (m.is_admin) return 'Admin';
  const own = custom.find((r) => r.id === m.role_id);
  return own?.name ?? ready.find((r) => r.areas.length === m.areas.length && r.areas.every((a) => m.areas.includes(a)))?.name ?? 'Custom';
}
export type Area = (typeof AREAS)[number]['value'];
/** 'admin' = only the owner and full-access members. */
export type Need = Area | 'admin';

export const CRM_AREAS: Area[] = ['my_leads', 'leads', 'students', 'classes', 'billing', 'accounts', 'attendance', ...REPORT_AREAS];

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
  ['/api/admin/crm/notifications', ['students']],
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
  ['/api/admin/syllabus', ['lms']],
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

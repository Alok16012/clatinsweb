import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { AREAS, readyRoles, roleOf, type Area, type CustomRole, type Session } from './access';
import { deleteRow, getRow, insertRow, listRows, readContent, StoreError, updateRow, updateRows, writeContent } from './crmStore';
import { isDate, PAY_MODES, type Attendance, type Entry, type Member, type MemberRow, type StaffName } from './office';

/** Team members: staff records, with an optional login of their own. */

const derive = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 32)).toString('hex')}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  const given = await derive(password, salt || 'none', 32);
  const expected = Buffer.from(hash ?? '', 'hex');
  return expected.length === given.length && timingSafeEqual(given, expected);
}

/** What the admin screen may see: everything but the password hash. */
export const toMember = (r: MemberRow): Member => ({
  id: r.id, name: r.name, phone: r.phone ?? '', designation: r.designation ?? '', joined: r.joined ?? '', salary: Number(r.salary) || 0, active: !!r.active,
  can_login: !!r.can_login, username: r.username ?? '', is_admin: !!r.is_admin, areas: Array.isArray(r.areas) ? r.areas : [], last_login: r.last_login ?? '', takes_leads: !!r.takes_leads, role_id: r.role_id ? Number(r.role_id) : null,
  pay_mode: PAY_MODES.find((m) => m.value === r.pay_mode)?.value ?? 'monthly', day_rate: Number(r.day_rate) || 0, rate_online: Number(r.rate_online) || 0, rate_offline: Number(r.rate_offline) || 0,
});
const byNameOrder = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export const listMembers = async (): Promise<Member[]> => (await listRows<MemberRow>('team_members')).map(toMember).sort(byNameOrder);
/** Names only, for screens used by people who must not see phones, salaries or logins. */
export const listStaffNames = async (): Promise<StaffName[]> =>
  (await listMembers()).map(({ id, name, designation, joined, active, pay_mode }) => ({ id, name, designation, joined, active, per_class: pay_mode === 'class' }));

/* ── Login ───────────────────────────────────────────────────────────────── */

const MAX_FAILS = 8, LOCK_MINUTES = 15;

export async function memberLogin(username: string, password: unknown): Promise<{ member: MemberRow } | { error: string; status: number }> {
  const wrong = { error: 'Email or password is not correct', status: 401 };
  const id = username.trim().toLowerCase();
  const row = (await listRows<MemberRow>('team_members')).find((m) => m.username === id && m.can_login && m.active);
  if (typeof password !== 'string' || password.length > 200) return wrong;
  if (row?.locked_until && row.locked_until > new Date().toISOString()) {
    return { error: `Too many wrong passwords. Try again after ${LOCK_MINUTES} minutes, or ask the admin for a new password.`, status: 429 };
  }
  // The same work is done for unknown IDs, so timing does not reveal who exists.
  const ok = await passwordMatches(password, row?.password_hash ?? '');
  if (!row) return wrong;
  if (!ok) {
    const fails = (Number(row.login_fails) || 0) + 1;
    const lock = fails >= MAX_FAILS;
    await updateRow('team_members', row.id, { login_fails: lock ? 0 : fails, ...(lock ? { locked_until: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() } : {}) });
    return wrong;
  }
  return { member: await updateRow<MemberRow>('team_members', row.id, { login_fails: 0, locked_until: '', last_login: new Date().toISOString() }) };
}

export function checkNewPassword(password: unknown): string {
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) throw new StoreError('Password must be at least 8 characters', 400);
  return password;
}

export async function changeOwnPassword(who: Session, current: unknown, next: unknown): Promise<MemberRow> {
  if (!who.id) throw new StoreError('The main admin password is changed in the hosting settings (ADMIN_PASSWORD).', 400);
  const row = await getRow<MemberRow>('team_members', who.id);
  if (!row || typeof current !== 'string' || !(await passwordMatches(current.slice(0, 200), row.password_hash))) throw new StoreError('Your current password is not correct', 400);
  return updateRow<MemberRow>('team_members', row.id, { password_hash: await hashPassword(checkNewPassword(next)) });
}

/* ── Add, edit, delete ───────────────────────────────────────────────────── */

const text = (v: unknown, max = 120) => String(v ?? '').trim().slice(0, max);

/** Known areas only, in their usual order. 'All leads' already includes a person's own. */
function cleanAreas(v: unknown): Area[] {
  const ticked = AREAS.map((a) => a.value).filter((a) => Array.isArray(v) && v.includes(a));
  return ticked.filter((a) => a !== 'my_leads' || !ticked.includes('leads'));
}

export const listRoles = async (): Promise<CustomRole[]> =>
  (await listRows<CustomRole>('crm_roles')).map((r) => ({ id: Number(r.id), name: r.name, about: r.about ?? '', areas: cleanAreas(r.areas) })).sort(byNameOrder);

/** Names of ready-made roles the admin deleted or changed. */
export const removedRoles = async (): Promise<string[]> => (await readContent<{ removed: string[] }>('roles'))?.removed ?? [];
/** A ready-made role that is still in use, and the people who have it. They are known by its exact ticks. */
async function readyRole(name: unknown) {
  const [custom, removed, members] = await Promise.all([listRoles(), removedRoles(), listMembers()]);
  const ready = readyRoles(removed, custom);
  if (!ready.some((r) => r.name === name)) throw new StoreError('Role not found. Reload the page.', 404);
  return { name: String(name), removed, people: members.filter((m) => !m.is_admin && m.areas.length > 0 && roleOf(m, custom, ready) === name) };
}
const inUse = (people: { name: string }[]) => { if (people.length) throw new StoreError(`${people.map((m) => m.name).join(', ')} ${people.length === 1 ? 'has' : 'have'} this role. Give them another role first.`, 409); };
export async function deleteReadyRole(name: string): Promise<void> {
  const r = await readyRole(name);
  inUse(r.people);
  await writeContent('roles', { removed: [...r.removed, r.name] });
}
export async function restoreReadyRole(name: string): Promise<void> {
  if ((await listRoles()).some((r) => r.name.toLowerCase() === name.toLowerCase())) throw new StoreError('There is already a role with this name', 409);
  await writeContent('roles', { removed: (await removedRoles()).filter((n) => n !== name) });
}

/** Everyone who has the role gets its new access at once. Changing a ready-made role (`replaces`) turns it into an own one. */
export async function saveRole(id: number | null, b: Record<string, unknown>): Promise<CustomRole> {
  const [all, removed] = await Promise.all([listRoles(), removedRoles()]);
  const old = id === null && b.replaces ? await readyRole(b.replaces) : null;
  if (id !== null && !all.some((r) => r.id === id)) throw new StoreError('Role not found', 404);
  const row = { name: text(b.name, 60), about: text(b.about, 160), areas: cleanAreas(b.areas) };
  if (!row.name) throw new StoreError('Give the role a name', 400);
  if (!row.areas.length) throw new StoreError('Tick at least one thing this role can open', 400);
  if ([...readyRoles(removed, all).map((r) => r.name).filter((n) => n !== old?.name), 'Admin', 'Custom', ...all.filter((r) => r.id !== id).map((r) => r.name)].some((n) => n.toLowerCase() === row.name.toLowerCase())) throw new StoreError('There is already a role with this name', 409);
  const saved = id === null ? await insertRow<CustomRole>('crm_roles', row) : await updateRow<CustomRole>('crm_roles', id, row);
  const opensLeads = row.areas.includes('leads') || row.areas.includes('my_leads'), access = { areas: row.areas, ...(opensLeads ? {} : { takes_leads: false }) };
  if (id !== null) await updateRows('team_members', 'role_id', [id], access);
  if (old) {
    if (old.people.length) await updateRows('team_members', 'id', old.people.map((m) => m.id), { ...access, role_id: Number(saved.id) });
    await writeContent('roles', { removed: [...old.removed, old.name] });
  }
  return { id: Number(saved.id), ...row };
}

export async function deleteRole(id: number): Promise<void> {
  inUse((await listMembers()).filter((m) => m.role_id === id));
  await deleteRow('crm_roles', id);
}

/** The salary part of a person's row. The newer columns are only written when used, so databases without them keep working. */
export function payRow(b: Record<string, unknown>, before?: Partial<MemberRow> | null): Record<string, number | string> {
  const value = (k: 'salary' | 'day_rate' | 'rate_online' | 'rate_offline') => {
    const n = Number(b[k] ?? before?.[k] ?? 0);
    if (!(n >= 0) || n > 1e8) throw new StoreError('Write the salary as a plain amount', 400);
    return n;
  };
  const more = { pay_mode: PAY_MODES.find((m) => m.value === (b.pay_mode ?? before?.pay_mode))?.value ?? 'monthly', day_rate: value('day_rate'), rate_online: value('rate_online'), rate_offline: value('rate_offline') };
  const used = more.pay_mode !== 'monthly' || more.day_rate || more.rate_online || more.rate_offline || (before?.pay_mode && before.pay_mode !== 'monthly') || before?.day_rate || before?.rate_online || before?.rate_offline;
  return { salary: value('salary'), ...(used ? more : {}) };
}

/** Leads, forms and notes carry people's names, so a new name goes there too. */
export async function renameInCrm(from: string, to: string): Promise<void> {
  await updateRows('leads', 'assigned_to', [from], { assigned_to: to });
  await updateRows('lead_forms', 'assign_to', [from], { assign_to: to }).catch((e) => console.error('[team] lead forms keep the old name:', e));
  await updateRows('crm_activities', 'by_name', [from], { by_name: to }).catch((e) => console.error('[team] old notes keep the old name:', e));
}

export async function saveMember(who: Session, id: number | null, b: Record<string, unknown>): Promise<Member> {
  const all = await listRows<MemberRow>('team_members');
  const current = id === null ? null : all.find((m) => m.id === id);
  if (current === undefined) throw new StoreError('Team member not found', 404);

  const role = b.role_id && b.is_admin !== true ? (await listRoles()).find((r) => r.id === Number(b.role_id)) : null;
  if (role === undefined) throw new StoreError('This role was deleted. Choose another one.', 400);
  const areas = role?.areas ?? cleanAreas(b.areas);
  const row: Record<string, unknown> = {
    name: text(b.name), phone: text(b.phone, 20), designation: text(b.designation), joined: text(b.joined, 10), ...payRow(b, current), active: b.active !== false,
    can_login: b.can_login === true, username: text(b.username, 60).toLowerCase(), is_admin: b.is_admin === true, areas,
  };
  if (!row.name) throw new StoreError('Name is required', 400);
  // Leads belong to people by name, so two people cannot share one.
  const renamed = !current || current.name.trim().toLowerCase() !== String(row.name).toLowerCase();
  if (renamed && all.some((m) => m.id !== id && m.name.trim().toLowerCase() === String(row.name).toLowerCase())) throw new StoreError('Someone in the team already has this name. Add a surname or initial.', 409);
  if (row.joined && !isDate(row.joined)) throw new StoreError('Joining date is not valid', 400);
  if (row.can_login) {
    if (!/^[a-z0-9][a-z0-9._@+-]{2,59}$/.test(String(row.username))) throw new StoreError('Enter the email this person will log in with', 400);
    if (String(row.username).includes('@') && !/^[^@]+@[^@]+\.[a-z]{2,}$/.test(String(row.username))) throw new StoreError('This email is not valid', 400);
    if (!row.is_admin && !areas.length) throw new StoreError('Tick at least one section this person can open', 400);
    if (!b.password && !current?.password_hash) throw new StoreError('Set a password for this login', 400);
  }
  if (row.username && all.some((m) => m.username === row.username && m.id !== id)) throw new StoreError('This email is already used by another login', 409);
  if (b.password) Object.assign(row, { password_hash: await hashPassword(checkNewPassword(b.password)), login_fails: 0, locked_until: '' });
  if (current && who.id === current.id && !(row.active && row.can_login && row.is_admin)) {
    throw new StoreError('You cannot remove your own access. Ask the owner or another admin.', 400);
  }
  // Only sent when it matters, so databases without the column keep working.
  const takes = b.takes_leads === true && row.can_login === true && row.active === true && (row.is_admin === true || areas.includes('leads') || areas.includes('my_leads'));
  if (takes || current?.takes_leads) row.takes_leads = takes;
  if (role || current?.role_id) row.role_id = role?.id ?? null;
  const saved = toMember(current ? await updateRow<MemberRow>('team_members', current.id, row) : await insertRow<MemberRow>('team_members', row));
  if (current && current.name !== saved.name) await renameInCrm(current.name, saved.name);
  return saved;
}

export async function deleteMember(who: Session, id: number): Promise<void> {
  if (who.id === id) throw new StoreError('You cannot delete yourself', 400);
  if (!(await getRow('team_members', id))) throw new StoreError('Team member not found', 404);
  const [attendance, entries] = await Promise.all([listRows<Attendance>('staff_attendance'), listRows<Entry>('account_entries')]);
  if (attendance.some((a) => Number(a.member_id) === id) || entries.some((e) => Number(e.member_id) === id)) {
    throw new StoreError('This person has attendance or salary records. Untick “Working here” instead, which also stops their login.', 409);
  }
  await deleteRow('team_members', id);
}


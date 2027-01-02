import { deleteMember, listMembers, payRow, renameInCrm, toMember } from './team';
import { getRow, insertRow, readContent, StoreError, updateRow, writeContent } from './crmStore';
import { readFaculty } from './facultyStore';
import { isDate, type Member, type MemberRow, type PayMode } from './office';

/**
 * Teachers on the website's Faculty page are also staff in the CRM, so their
 * attendance and salary are kept there. It goes one way: staff added in
 * CRM → Team & access never show on the website or in the app.
 */
type Link = { id: number; /** Added here, not by someone in the CRM. */ made: boolean };
type Links = Record<string, Link>;
export type FacultyStaff = { phone: string; joined: string; salary: string; pay_mode: PayMode; day_rate: string; rate_online: string; rate_offline: string };

const readLinks = async (): Promise<Links> => (await readContent<Links>('faculty-team')) ?? {};
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const add = (name: string, designation: string, more: Record<string, unknown> = {}) =>
  insertRow<MemberRow>('team_members', { name: name.trim(), phone: '', designation: designation || 'Faculty', joined: '', salary: 0, active: true, can_login: false, username: '', is_admin: false, areas: [], ...more });

let running: Promise<void> | null = null;
/** Brings the team in line with the Faculty page. Safe to call often: it writes only what has changed. */
export const syncFacultyTeam = (): Promise<void> => (running ??= bring().catch((e) => console.error('[faculty team]', e)).finally(() => { running = null; }));

async function bring(): Promise<void> {
  const [faculty, links, members] = await Promise.all([readFaculty(), readLinks(), listMembers()]);
  const next: Links = {};
  for (const f of faculty.filter((x) => x.slug && x.name?.trim())) {
    const link = links[f.slug];
    if (!link) {
      const had = members.find((m) => same(m.name, f.name));
      next[f.slug] = had ? { id: had.id, made: false } : { id: Number((await add(f.name, f.designation)).id), made: true };
      continue;
    }
    // Someone deleted in the CRM on purpose does not come back by themselves.
    next[f.slug] = link;
    const m = members.find((x) => x.id === link.id);
    if (!m || m.name === f.name.trim() || members.some((x) => x.id !== m.id && same(x.name, f.name))) continue;
    await updateRow('team_members', m.id, { name: f.name.trim() });
    await renameInCrm(m.name, f.name.trim());
  }
  for (const [slug, link] of Object.entries(links)) {
    const m = members.find((x) => x.id === link.id);
    if (next[slug] || !link.made || !m || m.can_login) continue;
    // Off the website: gone from the team too, or marked as left when there are salary or attendance records.
    await deleteMember({ id: null, name: '', admin: true, areas: [] }, m.id).catch((e) => {
      if (e instanceof StoreError && e.status === 409) return updateRow('team_members', m.id, { active: false });
      throw e;
    });
  }
  if (JSON.stringify(next) !== JSON.stringify(links)) await writeContent('faculty-team', next);
}

/** Mobile, joining date and salary for the faculty form. They are kept only in the CRM. */
export async function staffOf(slug: string): Promise<FacultyStaff> {
  const link = (await readLinks())[slug], m = link && await getRow<MemberRow>('team_members', link.id);
  const p = m && toMember(m), n = (v?: number) => (v ? String(v) : '');
  return { phone: m?.phone ?? '', joined: m?.joined ?? '', salary: n(p?.salary), pay_mode: p?.pay_mode ?? 'monthly', day_rate: n(p?.day_rate), rate_online: n(p?.rate_online), rate_offline: n(p?.rate_offline) };
}

/** Checked before the teacher is saved, so a wrong date does not leave things half done. */
type StaffPart = { phone: string; joined: string } & Record<string, unknown>;
export function checkStaff(b: unknown): StaffPart | null {
  if (!b || typeof b !== 'object') return null;
  const s = b as Record<string, unknown>, joined = String(s.joined ?? '').trim();
  if (joined && !isDate(joined)) throw new StoreError('Joining date is not valid', 400);
  payRow(s);
  return { phone: String(s.phone ?? '').trim().slice(0, 20), joined, salary: s.salary, pay_mode: s.pay_mode, day_rate: s.day_rate, rate_online: s.rate_online, rate_offline: s.rate_offline };
}

export async function saveStaff(slug: string, s: StaffPart): Promise<void> {
  await syncFacultyTeam();
  const links = await readLinks(), link = links[slug];
  const had = link && await getRow<MemberRow>('team_members', link.id), staffRow = { phone: s.phone, joined: s.joined, ...payRow(s, had) };
  if (had) { await updateRow('team_members', link.id, staffRow); return; }
  const f = (await readFaculty()).find((x) => x.slug === slug);
  if (!f) return;
  const row = await add(f.name, f.designation, staffRow);
  await writeContent('faculty-team', { ...links, [slug]: { id: Number(row.id), made: true } });
}

/** Team members who are teachers on the website's Faculty page. */
export const facultyIds = async (): Promise<number[]> => Object.values(await readLinks().catch((): Links => ({}))).map((l) => l.id);

/** Which team member a teacher of the app is: by their website profile, or else by name. */
export async function teacherMembers(members: Pick<Member, 'id' | 'name'>[]): Promise<(slug: string, name: string) => number | null> {
  const links = await readLinks().catch((): Links => ({}));
  return (slug, name) => (slug && members.find((m) => m.id === links[slug]?.id)?.id) || members.find((m) => same(m.name, name))?.id || null;
}

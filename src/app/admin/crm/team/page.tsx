import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import type { Member } from '@/lib/office';
import { facultyIds, syncFacultyTeam } from '@/lib/facultyTeam';
import { listMembers, listRoles, removedRoles } from '@/lib/team';
import TeamClient from './TeamClient';

export const dynamic = 'force-dynamic';

export default async function TeamPage() {
  const who = await requirePage('admin');
  await syncFacultyTeam();
  let members: Member[] = [], warning: string | undefined;
  try { members = await listMembers(); } catch (e) { warning = (e as Error).message; }
  const roles = await listRoles().catch((e) => { warning ??= (e as Error).message; return []; });
  const removed = await removedRoles().catch(() => []);
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM" title="Team & access" subtitle="Add your staff, set their email and password, and choose or make the role that decides what they can see." />
      <DbNotice message={warning} />
      <TeamClient initial={members} myId={who.id} facultyIds={await facultyIds()} initialRoles={roles} initialRemoved={removed} />
    </div>
  );
}

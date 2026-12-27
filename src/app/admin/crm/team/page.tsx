import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import type { Member } from '@/lib/office';
import { listMembers } from '@/lib/team';
import TeamClient from './TeamClient';

export const dynamic = 'force-dynamic';

export default async function TeamPage() {
  const who = await requirePage('admin');
  let members: Member[] = [], warning: string | undefined;
  try { members = await listMembers(); } catch (e) { warning = (e as Error).message; }
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM" title="Team & access" subtitle="Add your staff, set their email and password, and choose the role that decides what they can open." />
      <DbNotice message={warning} />
      <TeamClient initial={members} myId={who.id} />
    </div>
  );
}

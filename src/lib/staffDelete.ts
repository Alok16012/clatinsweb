import type { Session } from './access';
import { listEntries, salarySlip } from './accounts';
import { deleteRow, deleteRows, getRow, readContent, StoreError, updateRows, writeContent } from './crmStore';

/**
 * Deletes a person for good, with their login and attendance. Salaries already paid stay in Accounts
 * under their name, and each slip is kept, because that money did leave the account.
 */
export async function deleteStaff(who: Session, id: number): Promise<void> {
  if (who.id === id) throw new StoreError('You cannot delete yourself', 400);
  if (!(await getRow('team_members', id))) throw new StoreError('Team member not found', 404);
  const paid = (await listEntries()).filter((e) => e.member_id === id);
  for (const e of paid) {
    if (!e.salary_month || await readContent(`slip-${e.id}`).catch(() => null)) continue;
    const s = await salarySlip(e.id);
    if (s) await writeContent(`slip-${e.id}`, s.slip);
  }
  if (paid.length) await updateRows('account_entries', 'id', paid.map((e) => e.id), { member_id: null });
  await deleteRows('staff_attendance', {}, 'member_id', [id]);
  await deleteRow('team_members', id);
}

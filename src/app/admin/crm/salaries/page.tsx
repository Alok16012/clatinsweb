import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { listAccounts, listAttendance, listEntries } from '@/lib/accounts';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { isMonth, monthSummary, salaryDue, type Attendance, type Entry, type Member, type MoneyAccount } from '@/lib/office';
import { syncFacultyTeam } from '@/lib/facultyTeam';
import { listMembers } from '@/lib/team';
import { docPath } from '@/lib/docLink';
import { settingsOrDefault } from '@/lib/crmStore';
import SalariesClient, { type SalaryRow } from './SalariesClient';

export const dynamic = 'force-dynamic';

export default async function SalariesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requirePage('accounts');
  await syncFacultyTeam();
  const asked = (await searchParams).month, now = todayISO().slice(0, 7);
  const month = isMonth(asked) && asked <= now ? asked : now;
  let data: [Member[], Attendance[], Entry[], MoneyAccount[]] = [[], [], [], []], warning: string | undefined;
  try { data = await Promise.all([listMembers(), listAttendance(`${month}-01`, `${month}-31`), listEntries(), listAccounts()]); } catch (e) { warning = (e as Error).message; }
  const [members, records, entries, accounts] = data;

  const rows: SalaryRow[] = members.flatMap((m) => {
    const paid = entries.find((e) => e.member_id === m.id && e.salary_month === month) ?? null;
    const s = monthSummary(m, month, records);
    const worked = s.present + s.half + s.leave > 0;
    if (!paid && (s.beforeJoining === s.days || (!m.active && !worked) || !m.salary)) return [];
    return [{ id: m.id, name: m.name, designation: m.designation, salary: m.salary, present: s.present, half: s.half, absent: s.absent, leave: s.leave, notMarked: s.notMarked, phone: m.phone, slipPath: paid ? docPath('s', paid.id) : '', beforeJoining: s.beforeJoining, due: salaryDue(m.salary, s), paid }];
  });
  const withoutSalary = members.filter((m) => m.active && !m.salary).map((m) => m.name);

  const { name: institute } = await settingsOrDefault();

  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Accounts" title="Salaries" subtitle="Worked out from attendance. Marking one as paid adds it to the expenses and makes the salary slip." />
      <DbNotice message={warning} />
      <SalariesClient key={month} rows={rows} month={month} institute={institute} accounts={accounts.filter((a) => a.active)} withoutSalary={withoutSalary} />
    </div>
  );
}

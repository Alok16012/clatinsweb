import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { listAccounts, listAttendance, listEntries } from '@/lib/accounts';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { teacherClasses } from '@/lib/lmsStudents';
import { ADVANCE, advancesLeft, hasPay, isMonth, monthSummary, payLabel, salaryDue, type Attendance, type Entry, type Member, type MoneyAccount } from '@/lib/office';
import { syncFacultyTeam } from '@/lib/facultyTeam';
import { listMembers } from '@/lib/team';
import { docPath } from '@/lib/docLink';
import { settingsOrDefault } from '@/lib/crmStore';
import SalariesClient, { type AdvancePerson, type SalaryRow } from './SalariesClient';

export const dynamic = 'force-dynamic';

export default async function SalariesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requirePage('accounts');
  await syncFacultyTeam();
  const asked = (await searchParams).month, now = todayISO().slice(0, 7);
  const month = isMonth(asked) && asked <= now ? asked : now;
  let data: [Member[], Attendance[], Entry[], MoneyAccount[]] = [[], [], [], []], warning: string | undefined;
  try { data = await Promise.all([listMembers(), listAttendance(`${month}-01`, `${month}-31`), listEntries(), listAccounts()]); } catch (e) { warning = (e as Error).message; }
  const [members, records, entries, accounts] = data;

  const left = advancesLeft(entries);
  const rows: SalaryRow[] = members.flatMap((m) => {
    const paid = entries.find((e) => e.member_id === m.id && e.salary_month === month) ?? null;
    const s = monthSummary(m, month, records);
    const worked = s.present + s.half + s.leave + s.online + s.offline > 0;
    if (!paid && (s.beforeJoining === s.days || (!m.active && !worked) || !hasPay(m))) return [];
    return [{ id: m.id, name: m.name, designation: m.designation, pay: payLabel(m), mode: m.pay_mode, present: s.present, half: s.half, absent: s.absent, leave: s.leave, notMarked: s.notMarked, online: s.online, offline: s.offline, phone: m.phone, slipPath: paid ? docPath('s', paid.id) : '', due: salaryDue(m, s), advance: Math.max(0, left.get(m.id) ?? 0), paid }];
  });
  const withoutSalary = members.filter((m) => m.active && !hasPay(m)).map((m) => m.name);
  const people: AdvancePerson[] = members.filter((m) => m.active || (left.get(m.id) ?? 0) > 0).map((m) => ({ id: m.id, name: m.name, active: m.active, given: entries.filter((e) => e.member_id === m.id && e.category === ADVANCE).reduce((n, e) => n + e.amount, 0), left: Math.max(0, left.get(m.id) ?? 0) }));
  const noApp = rows.some((r) => r.mode === 'class') && (await teacherClasses(`${month}-01`, `${month}-01`)) === null;

  const { name: institute } = await settingsOrDefault();

  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM · Accounts" title="Salaries" subtitle="Worked out from attendance and classes, less any advance. Marking one as paid adds it to the expenses and makes the salary slip." />
      <DbNotice message={warning} />
      {noApp && <p role="alert" className="mb-4 rounded-xl bg-[#FEF4E8] px-4 py-3 text-sm text-[#A1450F]"><b>Online classes are not counted now.</b> The app cannot be reached, so salaries per class are missing them. Do not pay these until this note is gone.</p>}
      <SalariesClient people={people} key={month} rows={rows} month={month} institute={institute} accounts={accounts.filter((a) => a.active)} withoutSalary={withoutSalary} />
    </div>
  );
}

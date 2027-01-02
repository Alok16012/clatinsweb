import { StatCard } from '@/components/admin/AdminUI';
import { loadBook } from '@/lib/accounts';
import { feeDues, fmtDate, inr, lateFine, lateSum, overdueAmount, todayISO, type Invoice } from '@/lib/crm';
import { listInvoices, settingsOrDefault } from '@/lib/crmStore';
import { appPayments } from '@/lib/lmsLeads';
import { accountBalance, buildLedger, FEES, NOT_PROFIT, sumOf } from '@/lib/office';
import { before, buckets, change, daysBetween, groupBy, shiftDay, sum, within, type Period } from '@/lib/reports';
import { allStudents, listBatches } from '@/lib/studentStore';
import { BLUE, Bars, Columns, ORANGE } from './Charts';
import ReportTable from './ReportTable';

/** Every payment on every invoice. A cancelled invoice's payment still came in, as in Accounts. */
const payments = (invoices: Invoice[]) => invoices.flatMap((i) => i.payments.map((p) => ({ ...p, inv: i })));

const refunds = (invoices: Invoice[]) => invoices.flatMap((i) => (i.refunds ?? []).map((r) => ({ ...r, inv: i })));

export async function feeNumbers(p: Period) {
  const [invoices, rule] = await Promise.all([listInvoices(), settingsOrDefault()]), live = invoices.filter((i) => i.status !== 'cancelled'), all = payments(invoices), given = refunds(invoices);
  const got = all.filter((x) => within(x.date, p)), back = given.filter((x) => within(x.date, p)), prev = before(p), inPrev = (list: { date: string; amount: number }[]) => sum(list.filter((x) => within(x.date, prev)), (x) => x.amount);
  return {
    // Fees given back are taken off, as in Accounts.
    invoices, live, fineOf: (i: Invoice) => lateFine(i, rule), fine: sum(live, (i) => lateFine(i, rule)), got, back, received: sum(got, (x) => x.amount), refunded: sum(back, (x) => x.amount), collected: sum(got, (x) => x.amount) - sum(back, (x) => x.amount), earlier: inPrev(all) - inPrev(given),
    billed: sum(live.filter((i) => within(i.date, p)), (i) => i.total), pending: sum(live, (i) => i.total - i.paid), overdue: sum(live, overdueAmount),
  };
}
export const FeeCards = ({ n, p }: { n: Awaited<ReturnType<typeof feeNumbers>>; p: Period }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <StatCard label="Fees received" value={inr(n.collected)} hint={n.refunded ? `${inr(n.received)} received, ${inr(n.refunded)} refunded` : change(n.collected, n.earlier, daysBetween(p.from, p.to))} tone="#0F7A4E" />
    <StatCard label="New invoices made" value={inr(n.billed)} hint={`${n.live.filter((i) => within(i.date, p)).length} invoices`} />
    <StatCard label="Still to receive (today)" value={inr(n.pending)} hint={`${n.live.filter((i) => i.total > i.paid).length} students have a balance`} tone="#A1450F" />
    <StatCard label="Overdue (today)" value={inr(n.overdue)} hint={`${n.live.filter((i) => overdueAmount(i) > 0).length} invoices are late${n.fine ? `, and ${inr(n.fine)} late fine` : ''}`} tone="#B42318" />
  </div>
);
export const FeeChart = ({ n, p }: { n: Awaited<ReturnType<typeof feeNumbers>>; p: Period }) => {
  const b = buckets(p);
  return <Columns title={n.refunded ? 'Fees received, before refunds' : 'Fees received'} money labels={b.map((x) => x.label)} series={[{ name: 'Received', color: BLUE, values: b.map((x) => sum(n.got.filter((g) => within(g.date, x)), (g) => g.amount)) }]} empty="No fee was received in this period." />;
};

export async function FeesReport({ p }: { p: Period }) {
  const [n, students, batches, app] = await Promise.all([feeNumbers(p), allStudents().catch(() => []), listBatches().catch(() => []), appPayments(p.from, p.to)]);
  const today = todayISO(), tag = `${p.from}-to-${p.to}`;
  const batchOf = (i: Invoice) => { const s = students.find((x) => x.id === i.student_id); return batches.find((b) => b.id === s?.batch_id)?.name ?? 'No batch'; };
  const due = n.live.flatMap((i) => { const d = feeDues(i); return d.length ? [{ i, balance: i.total - i.paid, late: overdueAmount(i), oldest: d[0].date }] : []; }).sort((a, b) => b.late - a.late || b.balance - a.balance);
  const age = (d: string) => (d && d < today ? daysBetween(d, today) - 1 : 0);
  const parts = n.live.flatMap(feeDues), late = parts.filter((d) => d.date && d.date < today);
  const range = (a: number, b: number) => sum(late.filter((d) => age(d.date) >= a && age(d.date) <= b), (d) => d.amount);
  const coming = (a: number, b: number) => sum(parts.filter((d) => d.date >= shiftDay(today, a) && d.date <= shiftDay(today, b)), (d) => d.amount);
  const fines = n.invoices.flatMap((i) => [
    ...i.payments.filter((x) => lateSum(x.late) > 0).map((x) => ({ i, ...x, what: x.receipt ?? i.number, reason: '', got: lateSum(x.late), let: 0 })),
    ...(i.waivers ?? []).map((x) => ({ i, ...x, what: i.number, got: 0, let: lateSum(x.late) })),
  ]).filter((x) => within(x.date, p)).sort((a, b) => b.date.localeCompare(a.date)).map((x) => [x.i.bill_name, fmtDate(x.date), x.what, x.by || 'Main admin', x.reason, x.got, x.let]);
  const perBatch = groupBy(n.live, batchOf, (i) => i.total);
  return (
    <div className="space-y-6">
      <FeeCards n={n} p={p} />
      <FeeChart n={n} p={p} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Bars title="How it was paid" money rows={groupBy(n.got, (g) => g.mode, (g) => g.amount)} empty="No fee was received." />
        <Bars title="From which batch" money rows={groupBy(n.got, (g) => batchOf(g.inv), (g) => g.amount)} empty="No fee was received." />
        <Bars title="Who received it" money rows={groupBy(n.got, (g) => g.by || 'Main admin', (g) => g.amount)} empty="No fee was received." />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ReportTable title="How late the overdue fee is" file={`overdue-age-${today}`} total cols={[{ name: 'Late by' }, { name: 'Amount', kind: 'money' }]} rows={late.length ? [['Up to 30 days', range(1, 30)], ['31 to 60 days', range(31, 60)], ['61 to 90 days', range(61, 90)], ['More than 90 days', range(91, 1e6)]] : []} empty="Nothing is overdue." />
        <ReportTable title="Fee expected next" file={`fee-expected-${today}`} total cols={[{ name: 'Due in' }, { name: 'Amount', kind: 'money' }]} rows={[['Next 7 days', coming(0, 7)], ['8 to 30 days', coming(8, 30)], ['31 to 90 days', coming(31, 90)], ['Later', coming(91, 5000)]].filter((r) => Number(r[1]) > 0)} empty="No instalments are coming up." />
      </div>
      <ReportTable title="Fee by batch (all time)" file={`fee-by-batch-${today}`} total cols={[{ name: 'Batch' }, { name: 'Invoices', kind: 'number' }, { name: 'Total fee', kind: 'money' }, { name: 'Received', kind: 'money' }, { name: 'Balance', kind: 'money' }, { name: 'Overdue', kind: 'money' }]}
        rows={perBatch.map((b) => [b.label, b.rows.length, b.value, sum(b.rows, (i) => i.paid), sum(b.rows, (i) => i.total - i.paid), sum(b.rows, overdueAmount)])} empty="No invoices yet." />
      <ReportTable title="Who still has to pay" file={`fee-pending-${today}`} total cols={[{ name: 'Student' }, { name: 'Invoice' }, { name: 'Batch' }, { name: 'Total', kind: 'money' }, { name: 'Paid', kind: 'money' }, { name: 'Balance', kind: 'money' }, { name: 'Overdue', kind: 'money' }, { name: 'Late fine', kind: 'money' }, { name: 'Oldest due' }]}
        rows={due.map(({ i, balance, late: l, oldest }) => [i.bill_name, i.number, batchOf(i), i.total, i.paid, balance, l, n.fineOf(i), oldest ? fmtDate(oldest) : ''])} empty="Every fee is paid." />
      <ReportTable title="Receipts" file={`receipts-${tag}`} total cols={[{ name: 'Student' }, { name: 'Date' }, { name: 'Receipt' }, { name: 'Paid by' }, { name: 'Reference' }, { name: 'Received by' }, { name: 'Amount', kind: 'money' }]}
        rows={[...n.got].sort((a, b) => b.date.localeCompare(a.date)).map((g) => [g.inv.bill_name, fmtDate(g.date), g.receipt ?? g.inv.number, g.mode, g.reference, g.by || 'Main admin', g.amount])} />
      {fines.length > 0 && <ReportTable title="Late fines received and waived" file={`late-fines-${tag}`} total cols={[{ name: 'Student' }, { name: 'Date' }, { name: 'Receipt' }, { name: 'By' }, { name: 'Reason' }, { name: 'Received', kind: 'money' }, { name: 'Waived', kind: 'money' }]} rows={fines} />}
      {n.back.length > 0 && <ReportTable title="Refunds" file={`refunds-${tag}`} total cols={[{ name: 'Student' }, { name: 'Date' }, { name: 'Voucher' }, { name: 'Given by' }, { name: 'Reason' }, { name: 'Recorded by' }, { name: 'Amount', kind: 'money' }]} rows={n.back.map((g) => [g.inv.bill_name, fmtDate(g.date), g.voucher, g.mode, g.reason, g.by || 'Main admin', g.amount])} />}
      {app && <ReportTable title="Paid inside the app (separate from the fees above)" file={`app-payments-${tag}`} total cols={[{ name: 'Student' }, { name: 'Date' }, { name: 'Course' }, { name: 'Paid by' }, { name: 'Invoice' }, { name: 'Amount', kind: 'money' }]} rows={app.map((a) => [a.name, fmtDate(a.date), a.course, a.method, a.invoice, a.amount])} />}
    </div>
  );
}

export async function moneyNumbers(p: Period) {
  const book = await loadBook(), ledger = buildLedger(book.invoices, book.entries, book.accounts), rows = ledger.filter((r) => within(r.date, p)), old = ledger.filter((r) => within(r.date, before(p)));
  const of = (list: typeof rows, kind: 'income' | 'expense') => sumOf(list, kind);
  return { book, ledger, rows, income: of(rows, 'income'), expense: of(rows, 'expense'), oldIncome: of(old, 'income'), oldExpense: of(old, 'expense') };
}
export const MoneyCards = ({ n, p }: { n: Awaited<ReturnType<typeof moneyNumbers>>; p: Period }) => {
  const net = n.income - n.expense, days = daysBetween(p.from, p.to);
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Income" value={inr(n.income)} hint={change(n.income, n.oldIncome, days)} tone="#0F7A4E" />
      <StatCard label="Expenses" value={inr(n.expense)} hint={change(n.expense, n.oldExpense, days)} tone="#B42318" />
      <StatCard label={net < 0 ? 'Loss' : 'Profit'} value={inr(Math.abs(net))} hint={n.income ? `${Math.round((net / n.income) * 100)}% of income` : undefined} tone={net < 0 ? '#B42318' : '#0056D2'} />
      <StatCard label="In cash and bank (today)" value={inr(sum(n.book.accounts, (a) => accountBalance(a, n.ledger)))} hint={`${n.book.accounts.length} accounts`} tone="#07133B" />
    </div>
  );
};

export async function MoneyReport({ p }: { p: Period }) {
  const n = await moneyNumbers(p), b = buckets(p), tag = `${p.from}-to-${p.to}`;
  const earned = n.rows.filter((r) => !NOT_PROFIT.includes(r.category)), income = earned.filter((r) => r.kind === 'income'), expense = earned.filter((r) => r.kind === 'expense'), other = n.rows.filter((r) => NOT_PROFIT.includes(r.category));
  const at = (list: typeof income, x: { from: string; to: string }) => sum(list.filter((r) => within(r.date, x)), (r) => r.amount);
  const kinds = [...groupBy(income, (r) => r.category, (r) => r.amount).map((g) => ['Income', g.label, g.value] as [string, string, number]), ...groupBy(expense, (r) => r.category, (r) => r.amount).map((g) => ['Expense', g.label, g.value] as [string, string, number])];
  return (
    <div className="space-y-6">
      <MoneyCards n={n} p={p} />
      <Columns title="Income and expenses" money labels={b.map((x) => x.label)} series={[{ name: 'Income', color: BLUE, values: b.map((x) => at(income, x)) }, { name: 'Expenses', color: ORANGE, values: b.map((x) => at(expense, x)) }]} empty="No income or expense in this period." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Bars title="Where money came from" money rows={groupBy(income, (r) => r.category, (r) => r.amount)} empty="No income in this period." />
        <Bars title="Where money went" money rows={groupBy(expense, (r) => r.category, (r) => r.amount)} empty="No expenses in this period." />
      </div>
      <ReportTable title="Profit and loss" file={`profit-loss-${tag}`} cols={[{ name: 'Item' }, { name: 'Type' }, { name: 'Amount', kind: 'money' }]} rows={kinds.length ? [...kinds.map(([t, c, v]) => [c, t, v]), ['Total income', '', n.income], ['Total expenses', '', n.expense], [n.income < n.expense ? 'Loss' : 'Profit', '', n.income - n.expense]] : []} />
      <ReportTable title={daysBetween(p.from, p.to) <= 31 ? 'Day by day' : 'Month by month'} file={`income-expense-${tag}`} total cols={[{ name: 'When' }, { name: 'Fees', kind: 'money' }, { name: 'Other income', kind: 'money' }, { name: 'Expenses', kind: 'money' }, { name: 'Left', kind: 'money' }]}
        rows={b.map((x) => { const fee = at(income.filter((r) => r.category === FEES), x), inc = at(income, x), exp = at(expense, x); return [x.label, fee, inc - fee, exp, inc - exp]; }).filter((r) => Number(r[1]) || Number(r[2]) || Number(r[3]))} />
      <ReportTable title="Money in each account (today)" file={`balances-${todayISO()}`} total cols={[{ name: 'Account' }, { name: 'Kind' }, { name: 'In, this period', kind: 'money' }, { name: 'Out, this period', kind: 'money' }, { name: 'Balance now', kind: 'money' }]}
        rows={n.book.accounts.map((a) => [a.name, a.kind, sum(n.rows.filter((r) => (r.kind === 'income' && r.account_id === a.id) || (r.kind === 'transfer' && r.to_account_id === a.id)), (r) => r.amount), sum(n.rows.filter((r) => r.kind !== 'income' && r.account_id === a.id), (r) => r.amount), accountBalance(a, n.ledger)])} />
      {other.length > 0 && <ReportTable title="Owner’s money and loans (not in the profit)" file={`capital-${tag}`} cols={[{ name: 'What' }, { name: 'Date' }, { name: 'Name' }, { name: 'Note' }, { name: 'In', kind: 'money' }, { name: 'Out', kind: 'money' }]} rows={other.map((r) => [r.category, fmtDate(r.date), r.party, r.note, r.kind === 'income' ? r.amount : 0, r.kind === 'expense' ? r.amount : 0])} />}
      <ReportTable title="All expenses" file={`expenses-${tag}`} total cols={[{ name: 'Category' }, { name: 'Date' }, { name: 'Paid to' }, { name: 'Note' }, { name: 'Added by' }, { name: 'Amount', kind: 'money' }]} rows={expense.map((r) => [r.category, fmtDate(r.date), r.party, r.note, r.by || 'Main admin', r.amount])} />
    </div>
  );
}

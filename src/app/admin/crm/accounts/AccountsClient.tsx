'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls, Panel, StatCard } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import { fmtDate, inr, PAYMENT_MODES, statusMeta, todayISO } from '@/lib/crm';
import { downloadCsv } from '@/lib/csv';
import { accountBalance, ACCOUNT_KINDS, addMonths, ENTRY_KINDS, EXPENSE_CATEGORIES, FEES, INCOME_CATEGORIES, monthDays, monthLabel, sumOf, type EntryKind, type LedgerRow, type MoneyAccount } from '@/lib/office';

type EntryDraft = { id: number | null; kind: EntryKind; date: string; amount: string; account_id: number; to_account_id: number; category: string; party: string; reference: string; note: string; salary: boolean };
type AccountDraft = Omit<MoneyAccount, 'id' | 'opening_balance'> & { id: number | null; opening_balance: string };
const PAGE = 100;

function periods() {
  const today = todayISO(), month = today.slice(0, 7), last = addMonths(month, -1);
  // The Indian financial year starts in April.
  const fy = Number(today.slice(0, 4)) - (today.slice(5, 7) < '04' ? 1 : 0);
  return [
    { value: 'month', label: 'This month', from: `${month}-01`, to: monthDays(month).at(-1)! },
    { value: 'last', label: 'Last month', from: `${last}-01`, to: monthDays(last).at(-1)! },
    { value: 'fy', label: `Year ${fy}-${String(fy + 1).slice(2)}`, from: `${fy}-04-01`, to: `${fy + 1}-03-31` },
    { value: 'all', label: 'All time', from: '', to: '9999' },
  ];
}

export default function AccountsClient({ accounts, ledger, canDelete, canOpenInvoices }: { accounts: MoneyAccount[]; ledger: LedgerRow[]; canDelete: boolean; canOpenInvoices: boolean }) {
  const router = useRouter();
  const [range, setRange] = useState(() => periods()[0]);
  const [kind, setKind] = useState('all');
  const [account, setAccount] = useState(0);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [entry, setEntry] = useState<EntryDraft | null>(null);
  const [acc, setAcc] = useState<AccountDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const open = accounts.filter((a) => a.active);
  const nameOf = (id: number | null) => accounts.find((a) => a.id === id)?.name ?? 'No account';

  const inRange = useMemo(() => ledger.filter((r) => r.date >= range.from && r.date <= range.to), [ledger, range]);
  const shown = inRange.filter((r) => (kind === 'all' || r.kind === kind) && (!account || r.account_id === account || r.to_account_id === account)
    && (!q || [r.category, r.party, r.reference, r.note, r.by, String(r.amount)].some((v) => v.toLowerCase().includes(q.toLowerCase()))));
  const income = sumOf(inRange, 'income'), expense = sumOf(inRange, 'expense');
  const lost = ledger.filter((r) => r.account_id === null);
  const byCategory = (k: EntryKind) => {
    const m = new Map<string, number>();
    for (const r of inRange) if (r.kind === k) m.set(r.category, (m.get(r.category) ?? 0) + r.amount);
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => addMonths(todayISO().slice(0, 7), -i)).map((m) => {
    const rows = ledger.filter((r) => r.date.startsWith(m));
    return { m, income: sumOf(rows, 'income'), expense: sumOf(rows, 'expense') };
  }), [ledger]);

  const startEntry = (k: EntryKind) => { setErr(''); setEntry({ id: null, kind: k, date: todayISO(), amount: '', account_id: open[0]?.id ?? 0, to_account_id: open[1]?.id ?? 0, category: '', party: '', reference: '', note: '', salary: false }); };
  const editRow = (r: LedgerRow) => { if (!r.entry) return; const e = r.entry; setErr(''); setEntry({ id: e.id, kind: e.kind, date: e.date, amount: String(e.amount), account_id: e.account_id, to_account_id: e.to_account_id ?? 0, category: e.category, party: e.party, reference: e.reference, note: e.note, salary: !!e.salary_month }); };
  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setErr('');
    try { await fn(); setEntry(null); setAcc(null); router.refresh(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const E = '/api/admin/crm/accounts/entries', M = '/api/admin/crm/accounts/money';
  const saveEntry = () => entry && run(() => adminApi(entry.id ? `${E}/${entry.id}` : E, entry.id ? 'PUT' : 'POST', entry));
  const deleteEntry = () => entry?.id && confirm(`Delete this ${entry.kind} of ${inr(Number(entry.amount))}? This cannot be undone.`) && run(() => adminApi(`${E}/${entry.id}`, 'DELETE'));
  const saveAcc = () => acc && run(() => adminApi(acc.id ? `${M}/${acc.id}` : M, acc.id ? 'PUT' : 'POST', acc));
  const deleteAcc = () => acc?.id && confirm(`Delete the account ${acc.name}? This cannot be undone.`) && run(() => adminApi(`${M}/${acc.id}`, 'DELETE'));
  const exportCsv = () => downloadCsv(`accounts-${range.value}-${todayISO()}`, ['Date', 'Type', 'Category', 'Name', 'Details', 'Reference', 'Account', 'To account', 'Money in', 'Money out', 'Transfer', 'Added by'],
    shown.map((r) => [r.date, statusMeta(ENTRY_KINDS, r.kind).label, r.category, r.party, r.note, r.reference, nameOf(r.account_id), r.to_account_id ? nameOf(r.to_account_id) : '', r.kind === 'income' ? r.amount : '', r.kind === 'expense' ? r.amount : '', r.kind === 'transfer' ? r.amount : '', r.by]));
  const accountOptions = (current: number) => accounts.filter((a) => a.active || a.id === current).map((a) => <option key={a.id} value={a.id}>{a.name}</option>);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button className={btnPrimary} onClick={() => startEntry('expense')}>+ Expense</button>
        <button className={btnSecondary} onClick={() => startEntry('income')}>+ Other income</button>
        <button className={btnSecondary} onClick={() => startEntry('transfer')} disabled={open.length < 2}>Transfer between accounts</button>
      </div>

      <Panel title="Balances now" action={<button className={btnGhost} onClick={() => { setErr(''); setAcc({ id: null, name: '', kind: 'Bank', opening_balance: '', modes: [], active: true }); }}>+ Add account</button>}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
          {accounts.map((a) => (
            <button key={a.id} onClick={() => { setErr(''); setAcc({ ...a, opening_balance: String(a.opening_balance || '') }); }} className="text-left rounded-xl border border-[#E5E9F2] p-4 hover:border-[#B8D0FF]">
              <span className="block text-xs font-medium text-[#7A8B94]">{a.name}{a.name !== a.kind && ` · ${a.kind}`}{!a.active && ' · closed'}</span>
              <span className="block text-xl font-bold mt-1" style={{ color: accountBalance(a, ledger) < 0 ? '#B42318' : '#07133B' }}>{inr(accountBalance(a, ledger))}</span>
              <span className="block text-[11px] text-[#7A8B94] mt-1">{a.modes.length ? `Fees by ${a.modes.join(', ')}` : 'No fees come here'}</span>
            </button>
          ))}
        </div>
        {lost.length > 0 && <p className="px-4 pb-4 text-sm text-[#A1450F]">{inr(lost.reduce((s, r) => s + r.amount, 0))} of fees is in no account. Open an account above and tick its payment mode ({[...new Set(lost.map((r) => r.note.split(' · ')[0]))].join(', ')}).</p>}
      </Panel>

      <div>
        <div className="flex flex-wrap gap-1.5 mb-3">{periods().map((p) => <button key={p.value} onClick={() => { setRange(p); setLimit(PAGE); }} aria-pressed={range.value === p.value} className="px-3 py-1.5 rounded-lg text-xs font-semibold" style={range.value === p.value ? { background: '#0056D2', color: 'white' } : { background: 'white', color: '#374151', border: '1px solid #E5E7EB' }}>{p.label}</button>)}</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Money in" value={inr(income)} tone="#0F7A4E" />
          <StatCard label="Money out" value={inr(expense)} tone="#B42318" />
          <StatCard label={income - expense < 0 ? 'Loss' : 'Profit'} value={inr(Math.abs(income - expense))} tone={income - expense < 0 ? '#B42318' : '#0056D2'} hint="Money in less money out" />
          <StatCard label="Student fees" value={inr(inRange.reduce((s, r) => s + (r.category === FEES ? r.amount : 0), 0))} tone="#07133B" />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 items-start">
        {(['expense', 'income'] as const).map((k) => (
          <Panel key={k} title={k === 'expense' ? 'Where money went' : 'Where money came from'}>
            {byCategory(k).length === 0 ? <p className="px-5 py-6 text-sm text-gray-500 text-center">Nothing in this period.</p> : (
              <ul className="divide-y divide-gray-50">{byCategory(k).map(([c, n]) => <li key={c} className="px-5 py-2.5 flex justify-between gap-3 text-sm"><span>{c}</span><b>{inr(n)}</b></li>)}</ul>
            )}
          </Panel>
        ))}
        <Panel title="Last 6 months">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-xs text-gray-500 text-right"><th className="text-left px-5 py-2 font-semibold">Month</th><th className="px-2 font-semibold">In</th><th className="px-2 font-semibold">Out</th><th className="px-5 font-semibold">Left</th></tr></thead>
            <tbody className="divide-y divide-gray-50">{months.map((m) => <tr key={m.m} className="text-right"><td className="text-left px-5 py-2 whitespace-nowrap">{monthLabel(m.m, 'short')}</td><td className="px-2">{inr(Math.round(m.income))}</td><td className="px-2">{inr(Math.round(m.expense))}</td><td className="pl-2 pr-5 font-bold" style={{ color: m.income < m.expense ? '#B42318' : undefined }}>{inr(Math.round(m.income - m.expense))}</td></tr>)}</tbody></table></div>
        </Panel>
      </div>

      <Panel title={`Account book (${shown.length})`} action={<button className={btnGhost} onClick={exportCsv}>Export CSV</button>}>
        <div className="flex flex-col sm:flex-row gap-2 p-4">
          <input aria-label="Search" placeholder="Search name, category, reference…" className={`${inputCls} sm:max-w-sm`} value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Type" className={`${inputCls} sm:max-w-[160px]`} value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">In and out</option>{ENTRY_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</select>
          <select aria-label="Account" className={`${inputCls} sm:max-w-[180px]`} value={account} onChange={(e) => setAccount(Number(e.target.value))}><option value={0}>All accounts</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead><tr className="text-left text-xs text-gray-500 border-y border-gray-100">{['Date', 'Type', 'What for', 'Details', 'Account'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}<th className="px-4 text-right font-semibold">Amount</th><th className="px-4" /></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {shown.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">Nothing here in this period.</td></tr>}
              {shown.slice(0, limit).map((r) => (
                <tr key={r.key}>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-600">{fmtDate(r.date)}</td><td className="px-4"><Badge {...statusMeta(ENTRY_KINDS, r.kind)} /></td>
                  <td className="px-4"><div className="font-semibold text-gray-900">{r.category}</div><div className="text-xs text-gray-500">{r.party}</div></td>
                  <td className="px-4 text-xs text-gray-600"><div>{[r.note, r.reference].filter(Boolean).join(' · ') || '—'}</div>{(r.by || r.entry?.updated_by) && <div className="text-gray-400">{[r.by && `by ${r.by}`, r.entry?.updated_by && `changed by ${r.entry.updated_by}`].filter(Boolean).join(', ')}</div>}</td>
                  <td className="px-4 text-xs text-gray-600 whitespace-nowrap">{nameOf(r.account_id)}{r.to_account_id && ` → ${nameOf(r.to_account_id)}`}</td>
                  <td className="px-4 text-right font-bold whitespace-nowrap" style={{ color: r.kind === 'income' ? '#0F7A4E' : r.kind === 'expense' ? '#B42318' : '#07133B' }}>{r.kind === 'income' ? '+' : r.kind === 'expense' ? '−' : ''}{inr(r.amount)}</td>
                  <td className="px-4 text-right">{r.entry ? <button className={btnGhost} onClick={() => editRow(r)}>Edit</button> : canOpenInvoices && <Link className={btnGhost} href={`/admin/crm/invoices/${r.invoice_id}`}>Invoice</Link>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length > limit && <div className="p-4 text-center"><button className={btnSecondary} onClick={() => setLimit(limit + PAGE)}>Show more</button></div>}
      </Panel>

      {entry && (
        <Modal title={`${entry.id ? 'Edit' : 'Add'} ${statusMeta(ENTRY_KINDS, entry.kind).label.toLowerCase()}`} onClose={() => setEntry(null)}
          footer={<>{entry.id && canDelete && <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={deleteEntry}>Delete</button>}<button className={btnPrimary} disabled={busy} onClick={saveEntry}>{busy ? 'Saving…' : 'Save'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Amount (₹) *</span><input type="number" min={0} step="any" className={inputCls} value={entry.amount} onChange={(e) => setEntry({ ...entry, amount: e.target.value })} /></label>
            <label><span className={labelCls}>Date *</span><input type="date" max={todayISO()} className={inputCls} value={entry.date} onChange={(e) => setEntry({ ...entry, date: e.target.value })} /></label>
            <label><span className={labelCls}>{entry.kind === 'income' ? 'Received in' : entry.kind === 'expense' ? 'Paid from' : 'From'} *</span><select className={inputCls} value={entry.account_id} onChange={(e) => setEntry({ ...entry, account_id: Number(e.target.value) })}>{accountOptions(entry.account_id)}</select></label>
            {entry.kind === 'transfer' ? <label><span className={labelCls}>To *</span><select className={inputCls} value={entry.to_account_id} onChange={(e) => setEntry({ ...entry, to_account_id: Number(e.target.value) })}>{accountOptions(entry.to_account_id)}</select></label> : <>
              <label><span className={labelCls}>Category *</span><input list="entry-categories" disabled={entry.salary} className={inputCls} placeholder="Pick or type" value={entry.category} onChange={(e) => setEntry({ ...entry, category: e.target.value })} /><datalist id="entry-categories">{(entry.kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => <option key={c} value={c} />)}</datalist></label>
              <label><span className={labelCls}>{entry.kind === 'income' ? 'Received from' : 'Paid to'}</span><input disabled={entry.salary} className={inputCls} value={entry.party} onChange={(e) => setEntry({ ...entry, party: e.target.value })} /></label></>}
            <label><span className={labelCls}>Bill / UTR no.</span><input className={inputCls} value={entry.reference} onChange={(e) => setEntry({ ...entry, reference: e.target.value })} /></label>
            <label className="sm:col-span-2"><span className={labelCls}>Note</span><input className={inputCls} value={entry.note} onChange={(e) => setEntry({ ...entry, note: e.target.value })} /></label>
          </div>
          {entry.kind === 'income' && !entry.id && <p className="mt-3 text-xs text-gray-500">Student fees are recorded on the invoice, not here, so they are not counted twice.</p>}
        </Modal>
      )}

      {acc && (
        <Modal title={acc.id ? `Account: ${acc.name}` : 'Add account'} onClose={() => setAcc(null)}
          footer={<>{acc.id && <button className="mr-auto text-sm font-semibold text-red-600 hover:underline" disabled={busy} onClick={deleteAcc}>Delete</button>}<button className={btnPrimary} disabled={busy} onClick={saveAcc}>{busy ? 'Saving…' : 'Save'}</button></>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <label><span className={labelCls}>Name *</span><input className={inputCls} placeholder="SBI current account" value={acc.name} onChange={(e) => setAcc({ ...acc, name: e.target.value })} /></label>
            <label><span className={labelCls}>Type</span><select className={inputCls} value={acc.kind} onChange={(e) => setAcc({ ...acc, kind: e.target.value })}>{ACCOUNT_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="sm:col-span-2"><span className={labelCls}>Opening balance (₹), before the first entry here</span><input type="number" step="any" className={inputCls} value={acc.opening_balance} onChange={(e) => setAcc({ ...acc, opening_balance: e.target.value })} /></label>
          </div>
          <fieldset className="mt-4"><legend className={labelCls}>Fees paid by these modes come into this account</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">{PAYMENT_MODES.map((m) => <label key={m} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={acc.modes.includes(m)} onChange={(e) => setAcc({ ...acc, modes: e.target.checked ? [...acc.modes, m] : acc.modes.filter((x) => x !== m) })} /> {m}</label>)}</div>
            <p className="mt-2 text-xs text-gray-500">Each mode goes to one account. Moving it also moves the fees already received by that mode.</p></fieldset>
          {acc.id && <label className="mt-4 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={acc.active} onChange={(e) => setAcc({ ...acc, active: e.target.checked })} /> In use</label>}
        </Modal>
      )}
    </div>
  );
}

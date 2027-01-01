export const dynamic = 'force-dynamic';
import Link from 'next/link';
import PrintButton from '@/components/crm/PrintButton';
import { loadBook } from '@/lib/accounts';
import { requirePage } from '@/lib/auth';
import { fmtDate, inr, todayISO } from '@/lib/crm';
import { settingsOrDefault } from '@/lib/crmStore';
import { buildLedger, isDate, statement } from '@/lib/office';

export const metadata = { title: 'Account statement' };

/** One account, or all of them, between two dates: for printing and for the accountant. */
export default async function StatementPage({ searchParams }: { searchParams: Promise<{ account?: string; from?: string; to?: string }> }) {
  await requirePage('accounts');
  const q = await searchParams, [book, s] = await Promise.all([loadBook(), settingsOrDefault()]);
  const account = book.accounts.find((a) => a.id === Number(q.account)), from = isDate(q.from) ? q.from : '', to = isDate(q.to) && q.to < todayISO() ? q.to : todayISO();
  const b = statement(buildLedger(book.invoices, book.entries, book.accounts), book.accounts, account?.id ?? 0, from, to);
  const name = (id: number | null) => book.accounts.find((a) => a.id === id)?.name ?? 'No account';
  const edge = (label: string, n: number) => <tr className="border-y border-gray-300 font-bold"><td colSpan={5} className="py-2 pr-2">{label}</td><td className="py-2 text-right tabular-nums">{inr(n)}</td></tr>;
  return (
    <div className="mx-auto max-w-[210mm]">
      <div className="print:hidden mb-4 flex items-center justify-between"><Link href="/admin/crm/accounts" className="text-sm font-semibold text-gray-500 hover:text-[#0056D2]">← Accounts</Link><PrintButton /></div>
      <article className="bg-white p-8 print:p-0 text-[12px] text-gray-800">
        <header className="flex justify-between gap-6 border-b-2 border-[#0056D2] pb-4">
          <div><p className="text-lg font-bold text-[#07133B]">{s.name}</p><p className="max-w-[320px]">{s.address}</p>{s.gstin && <p>GSTIN {s.gstin}</p>}</div>
          <div className="text-right"><h1 className="text-lg font-bold text-[#0056D2]">Account Statement</h1><p className="font-semibold">{account ? `${account.name}${account.name === account.kind ? '' : ` (${account.kind})`}` : 'All accounts'}</p><p>{from ? fmtDate(from) : 'From the start'} to {fmtDate(to)}</p></div>
        </header>
        <dl className="my-5 grid grid-cols-4 gap-4">{([['Opening balance', b.opening], ['Money in', b.into], ['Money out', b.out], ['Closing balance', b.closing]] as const).map(([k, n]) => <div key={k}><dt className="text-gray-500">{k}</dt><dd className="text-[15px] font-bold text-[#07133B] tabular-nums">{inr(n)}</dd></div>)}</dl>
        <table className="w-full"><thead><tr className="text-left text-gray-500">{['Date', 'Voucher', 'Particulars'].map((h) => <th key={h} className="py-2 pr-2 font-semibold">{h}</th>)}{['Money in', 'Money out', 'Balance'].map((h) => <th key={h} className="py-2 pl-2 text-right font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {edge('Opening balance', b.opening)}
            {b.lines.map((r) => <tr key={r.key} className="border-b border-gray-200 align-top" style={{ breakInside: 'avoid' }}><td className="py-1.5 pr-2 whitespace-nowrap">{fmtDate(r.date)}</td><td className="py-1.5 pr-2 whitespace-nowrap">{r.voucher}</td>
              <td className="py-1.5 pr-2"><b className="font-semibold">{[r.category, r.party].filter(Boolean).join(': ')}</b>{r.kind === 'transfer' && ` ${name(r.account_id)} to ${name(r.to_account_id)}${account ? '' : `, ${inr(r.amount)}`}`}<span className="block text-gray-500">{[r.note, r.reference, !account && r.kind !== 'transfer' && name(r.account_id)].filter(Boolean).join(' · ')}</span></td>
              <td className="py-1.5 pl-2 text-right tabular-nums">{r.into ? inr(r.into) : ''}</td><td className="py-1.5 pl-2 text-right tabular-nums">{r.out ? inr(r.out) : ''}</td><td className="py-1.5 pl-2 text-right font-semibold tabular-nums">{inr(r.balance)}</td></tr>)}
            {edge('Closing balance', b.closing)}
          </tbody></table>
        <p className="mt-6 text-gray-500">Printed on {fmtDate(todayISO())}. Computer-generated from the CRM accounts.</p>
      </article>
    </div>
  );
}

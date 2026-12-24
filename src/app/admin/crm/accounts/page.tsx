import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { can } from '@/lib/access';
import { loadBook } from '@/lib/accounts';
import { requirePage } from '@/lib/auth';
import { buildLedger, type LedgerRow, type MoneyAccount } from '@/lib/office';
import AccountsClient from './AccountsClient';

export const dynamic = 'force-dynamic';

export default async function AccountsPage() {
  const who = await requirePage('accounts');
  let accounts: MoneyAccount[] = [], ledger: LedgerRow[] = [], warning: string | undefined;
  try {
    const book = await loadBook();
    accounts = book.accounts;
    ledger = buildLedger(book.invoices, book.entries, accounts);
  } catch (e) { warning = (e as Error).message; }
  return (
    <div className="max-w-7xl">
      <PageHeader eyebrow="CRM" title="Accounts" subtitle="All money in and out. Fees recorded on invoices appear here by themselves." />
      <DbNotice message={warning} />
      {!warning && <AccountsClient accounts={accounts} ledger={ledger} canDelete={who.admin} canOpenInvoices={can(who, 'billing')} />}
    </div>
  );
}

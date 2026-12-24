export const dynamic = 'force-dynamic';
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import { todayISO } from '@/lib/crm';
import { editorData, newBill } from '@/lib/crmPage';
import QuotationEditor from '../QuotationEditor';

export default async function NewQuotationPage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  const who = await requirePage('billing');
  const { settings: s, props } = await editorData();
  const bill = await newBill(can(who, 'leads') ? (await searchParams).lead : undefined, s.tax_percent, s.quote_terms);
  return <QuotationEditor {...props} initial={{ ...bill, valid_until: todayISO(s.quote_valid_days), subject: '', invoice_id: null, status: 'draft' }} />;
}

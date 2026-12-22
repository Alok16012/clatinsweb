export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { getSettings } from '@/lib/crmStore';
import { DEFAULT_SETTINGS } from '@/lib/crm';
import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import SettingsForm from './SettingsForm';

export default async function CrmSettingsPage() {
  if (!(await isAuthenticated())) redirect('/admin/login');
  let settings = DEFAULT_SETTINGS, warning: string | undefined;
  try { settings = await getSettings(); } catch (e) { warning = (e as Error).message; }
  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="CRM" title="Billing settings" subtitle="These details are printed on every quotation, invoice and receipt." />
      <DbNotice message={warning} />
      <SettingsForm initial={settings} />
    </div>
  );
}

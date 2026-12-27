import { DbNotice, PageHeader } from '@/components/admin/AdminUI';
import { requirePage } from '@/lib/auth';
import { listLeads } from '@/lib/crmStore';
import type { LeadForm } from '@/lib/leadForms';
import { leadPeople, listForms } from '@/lib/leadStore';
import FormsClient from './FormsClient';

export const dynamic = 'force-dynamic';

export default async function LeadFormsPage() {
  await requirePage('leads');
  let forms: LeadForm[] = [], warning: string | undefined;
  const counts: Record<number, { n: number; won: number }> = {};
  const people = await leadPeople().catch(() => []);
  try {
    forms = await listForms();
    for (const l of await listLeads()) {
      if (!l.details.form_id) continue;
      const c = (counts[l.details.form_id] ??= { n: 0, won: 0 });
      c.n++; if (l.status === 'converted') c.won++;
    }
  } catch (e) { warning = (e as Error).message; }
  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="CRM" title="Lead forms" subtitle="Make a form, share its link or QR code. Every answer becomes a lead and goes to a telecaller." />
      <DbNotice message={warning} />
      <FormsClient initial={forms} counts={counts} team={people.map((p) => p.name)} sharing={people.some((p) => p.takes_leads)} />
    </div>
  );
}

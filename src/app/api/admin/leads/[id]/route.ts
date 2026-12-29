import { leadScope } from '@/lib/access';
import { adminHandler, str } from '@/lib/apiHelpers';
import { deleteRow, deleteTimeline, listInvoices, logActivity, normalizeLead, StoreError, updateRow } from '@/lib/crmStore';
import { LEAD_STATUSES, statusMeta, fmtDate } from '@/lib/crm';
import { leadFor, mergeDetails, needAllLeads, stageAfterCall } from '@/lib/leadStore';
import { isOption } from '@/lib/listStore';
import { dropPending, studentFromLead } from '@/lib/studentStore';

const EDITABLE = ['name', 'phone', 'email', 'program', 'exam', 'message', 'source', 'status', 'notes', 'follow_up', 'city', 'assigned_to'] as const;
type Ctx = { params: Promise<{ id: string }> };

/** `call` logs a call and moves a fresh lead to the matching stage. */
export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => {
    const before = await leadFor(who, (await params).id), id = before.id;
    const b = await req.json();
    const call = str(b.call);
    if (call) b.status = stageAfterCall(call, before.status);
    const patch: Record<string, unknown> = {};
    // Only real changes, so older databases without the newest columns keep working.
    for (const k of EDITABLE) if (k in b && str(b[k]) !== before[k]) patch[k] = str(b[k]);
    if ('details' in b) {
      const details = mergeDetails(before.details, b.details), sorted = (d: object) => JSON.stringify(Object.entries(d).sort());
      if (sorted(details) !== sorted(before.details)) patch.details = details;
    }
    if ('name' in patch && !patch.name) throw new StoreError('Name is required', 400);
    if ('phone' in patch && !patch.phone) throw new StoreError('Phone is required', 400);
    if ('status' in patch && !(await isOption('stages', String(patch.status)))) throw new StoreError('Unknown status', 400);
    if ('assigned_to' in patch && leadScope(who) !== 'all') throw new StoreError('Only a counsellor or admin can give a lead to someone else', 403);

    const lead = Object.keys(patch).length ? normalizeLead(await updateRow<Record<string, unknown>>('leads', id, patch)) : before;
    if ('status' in patch) {
      try {
        if (lead.status === 'converted') await studentFromLead(id);
        else if (before.status === 'converted') await dropPending(id);
      } catch (e) { console.error('[crm] student list not updated for lead', id, e); }
    }
    if (call) await logActivity(id, 'Call', call);
    if ('status' in patch) await logActivity(id, 'Status', `${statusMeta(LEAD_STATUSES, before.status).label} → ${statusMeta(LEAD_STATUSES, lead.status).label}`);
    if ('follow_up' in patch) await logActivity(id, 'Follow-up', lead.follow_up ? `Next follow-up on ${fmtDate(lead.follow_up)}` : 'Follow-up cleared');
    if ('assigned_to' in patch) await logActivity(id, 'Status', lead.assigned_to ? `Assigned to ${lead.assigned_to}` : 'Unassigned');
    return { lead };
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => {
    needAllLeads(who);
    const { id } = await leadFor(who, (await params).id);
    const billed = (await listInvoices().catch(() => [])).some((i) => i.lead_id === id);
    if (billed) throw new StoreError('This lead has invoices. Mark it Lost instead of deleting.', 409);
    await dropPending(id).catch((e) => console.error('[crm] waiting student not removed:', e));
    await deleteRow('leads', id);
    await deleteTimeline(id);
    return { success: true };
  });
}

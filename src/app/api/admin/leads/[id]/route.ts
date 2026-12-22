import { adminHandler, str } from '@/lib/apiHelpers';
import { deleteRow, deleteTimeline, getRow, listInvoices, logActivity, normalizeLead, StoreError, updateRow } from '@/lib/crmStore';
import { LEAD_STATUSES, statusMeta, fmtDate } from '@/lib/crm';

const EDITABLE = ['name', 'phone', 'email', 'program', 'exam', 'message', 'source', 'status', 'notes', 'follow_up', 'city', 'assigned_to'] as const;
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const id = Number((await params).id);
    const raw = await getRow<Record<string, unknown>>('leads', id);
    if (!raw) throw new StoreError('Lead not found', 404);
    const before = normalizeLead(raw);
    const b = await req.json();
    const patch: Record<string, unknown> = {};
    // Only real changes, so older databases without the newest columns keep working.
    for (const k of EDITABLE) if (k in b && str(b[k]) !== before[k]) patch[k] = str(b[k]);
    if ('name' in patch && !patch.name) throw new StoreError('Name is required', 400);
    if ('phone' in patch && !patch.phone) throw new StoreError('Phone is required', 400);
    if ('status' in patch && !LEAD_STATUSES.some((s) => s.value === patch.status)) throw new StoreError('Unknown status', 400);
    if (!Object.keys(patch).length) return { lead: before };

    const lead = normalizeLead(await updateRow<Record<string, unknown>>('leads', id, patch));
    if ('status' in patch) await logActivity(id, 'Status', `${statusMeta(LEAD_STATUSES, before.status).label} → ${statusMeta(LEAD_STATUSES, lead.status).label}`);
    if ('follow_up' in patch) await logActivity(id, 'Follow-up', lead.follow_up ? `Next follow-up on ${fmtDate(lead.follow_up)}` : 'Follow-up cleared');
    if ('assigned_to' in patch) await logActivity(id, 'Status', lead.assigned_to ? `Assigned to ${lead.assigned_to}` : 'Unassigned');
    return { lead };
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const id = Number((await params).id);
    const billed = (await listInvoices().catch(() => [])).some((i) => i.lead_id === id);
    if (billed) throw new StoreError('This lead has invoices. Mark it Lost instead of deleting.', 409);
    await deleteRow('leads', id);
    await deleteTimeline(id);
    return { success: true };
  });
}

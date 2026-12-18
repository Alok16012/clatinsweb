import { adminHandler, str } from '@/lib/apiHelpers';
import { deleteRow, normalizeLead, updateRow } from '@/lib/crmStore';

const EDITABLE = ['name', 'phone', 'email', 'program', 'exam', 'message', 'source', 'status', 'notes', 'follow_up', 'city'] as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    const b = await req.json();
    const patch: Record<string, unknown> = {};
    for (const k of EDITABLE) if (k in b) patch[k] = str(b[k]);
    patch.updated_at = new Date().toISOString();
    const row = await updateRow<Record<string, unknown>>('leads', Number(id), patch);
    return { lead: normalizeLead(row) };
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    await deleteRow('leads', Number(id));
    return { success: true };
  });
}

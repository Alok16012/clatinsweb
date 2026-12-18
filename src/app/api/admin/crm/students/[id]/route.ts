import { adminHandler, studentFields } from '@/lib/apiHelpers';
import { deleteRow, updateRow } from '@/lib/crmStore';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    const b = await req.json();
    const full = studentFields(b);
    const patch = Object.fromEntries(Object.entries(full).filter(([k]) => k in b));
    return { student: await updateRow('students', Number(id), patch) };
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => {
    const { id } = await params;
    await deleteRow('students', Number(id));
    return { success: true };
  });
}

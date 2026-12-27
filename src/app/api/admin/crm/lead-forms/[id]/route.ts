import { adminHandler } from '@/lib/apiHelpers';
import { deleteForm, saveForm } from '@/lib/leadStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ form: await saveForm(Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => deleteForm(Number((await params).id)));
}

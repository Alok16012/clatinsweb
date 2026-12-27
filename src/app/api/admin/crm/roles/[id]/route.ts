import { adminHandler } from '@/lib/apiHelpers';
import { deleteRole, saveRole } from '@/lib/team';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ role: await saveRole(Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => deleteRole(Number((await params).id)));
}

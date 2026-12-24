import { adminHandler } from '@/lib/apiHelpers';
import { deleteTest, saveTest } from '@/lib/studentStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ test: await saveTest(Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => deleteTest(Number((await params).id), who.admin));
}

import { adminHandler } from '@/lib/apiHelpers';
import { deleteBatch, saveBatch } from '@/lib/studentStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ batch: await saveBatch(Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => deleteBatch(Number((await params).id)));
}

import { deleteAccount, saveAccount } from '@/lib/accounts';
import { adminHandler } from '@/lib/apiHelpers';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ account: await saveAccount(Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => deleteAccount(Number((await params).id)));
}

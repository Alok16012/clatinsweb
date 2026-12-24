import { editEntry, removeEntry } from '@/lib/accounts';
import { adminHandler } from '@/lib/apiHelpers';
import { StoreError } from '@/lib/crmStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ entry: await editEntry(Number((await params).id), await req.json()) }));
}

/** Only admins, so money cannot quietly disappear from the book. */
export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => {
    if (!who.admin) throw new StoreError('Only an admin can delete an entry', 403);
    await removeEntry(Number((await params).id));
  });
}

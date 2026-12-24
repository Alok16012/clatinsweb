import { adminHandler } from '@/lib/apiHelpers';
import { deleteMember, saveMember } from '@/lib/team';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => ({ member: await saveMember(who, Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => deleteMember(who, Number((await params).id)));
}

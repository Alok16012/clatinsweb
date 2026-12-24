import { adminHandler } from '@/lib/apiHelpers';
import { deleteStudent, editStudent } from '@/lib/studentStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => ({ student: await editStudent(Number((await params).id), await req.json()) }));
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => deleteStudent(Number((await params).id)));
}

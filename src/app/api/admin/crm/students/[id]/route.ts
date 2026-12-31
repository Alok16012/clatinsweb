import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { releaseStudent, syncStudent } from '@/lib/appSync';
import { deleteStudent, editStudent, getStudent } from '@/lib/studentStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const student = await editStudent(Number((await params).id), await req.json());
    after(() => syncStudent(student));
    return { student };
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const student = await getStudent(Number((await params).id));
    await deleteStudent(Number((await params).id));
    if (student && student.status !== 'pending') after(() => releaseStudent(student));
  });
}

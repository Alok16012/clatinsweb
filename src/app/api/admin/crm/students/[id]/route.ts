import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncMany, syncStudent } from '@/lib/appSync';
import { changeStudents, editStudent } from '@/lib/studentStore';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const student = await editStudent(Number((await params).id), await req.json());
    after(() => syncStudent(student));
    return { student };
  });
}

/** Takes the student out of the lists. Invoices, attendance and marks stay. */
export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const { before, now } = await changeStudents([(await params).id], { action: 'delete' });
    after(() => syncMany(before, now));
  });
}

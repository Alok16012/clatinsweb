import { adminHandler, str, studentFields } from '@/lib/apiHelpers';
import { insertRow, listStudents, StoreError } from '@/lib/crmStore';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => ({ students: await listStudents() }));
}

export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = await req.json();
    if (!str(b.name)) throw new StoreError('Student name is required', 400);
    return { student: await insertRow('students', studentFields(b)) };
  });
}

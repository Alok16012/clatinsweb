import { adminHandler } from '@/lib/apiHelpers';
import { saveStudentAttendance } from '@/lib/studentStore';

export async function PUT(req: Request) {
  return adminHandler(req, async () => ({ records: await saveStudentAttendance(await req.json()) }));
}

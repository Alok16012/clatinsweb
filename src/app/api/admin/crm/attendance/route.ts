import { saveAttendance } from '@/lib/accounts';
import { adminHandler } from '@/lib/apiHelpers';

export async function PUT(req: Request) {
  return adminHandler(req, async () => { const b = await req.json(); return { records: await saveAttendance(b.date, b.records) }; });
}

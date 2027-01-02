import { adminHandler } from '@/lib/apiHelpers';
import { tellAttendance } from '@/lib/appSync';
import { saveStudentAttendance } from '@/lib/studentStore';

/** Saves one batch for one day. With `notify`, the students and their parents are told in the app. */
export async function PUT(req: Request) {
  return adminHandler(req, async () => {
    const b = await req.json(), records = await saveStudentAttendance(b);
    return { records, notice: b.notify === true ? await tellAttendance(b) : null };
  });
}

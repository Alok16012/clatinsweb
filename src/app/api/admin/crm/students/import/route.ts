import { adminHandler } from '@/lib/apiHelpers';
import { importStudents } from '@/lib/studentStore';

export async function POST(req: Request) {
  return adminHandler(req, async () => importStudents((await req.json()).rows));
}

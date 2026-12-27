import { adminHandler } from '@/lib/apiHelpers';
import { verifyStudent } from '@/lib/studentStore';

/** The office checks an admission that came from a lead. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => ({ student: await verifyStudent(Number((await params).id), await req.json()) }));
}

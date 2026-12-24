import { adminHandler } from '@/lib/apiHelpers';
import { saveTestMarks } from '@/lib/studentStore';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async () => ({ marks: await saveTestMarks(Number((await params).id), (await req.json()).records) }));
}

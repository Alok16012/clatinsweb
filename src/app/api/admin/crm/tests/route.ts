import { adminHandler } from '@/lib/apiHelpers';
import { saveTest } from '@/lib/studentStore';

export async function POST(req: Request) {
  return adminHandler(req, async () => ({ test: await saveTest(null, await req.json()) }));
}

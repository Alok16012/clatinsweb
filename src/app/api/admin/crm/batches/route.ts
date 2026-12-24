import { adminHandler } from '@/lib/apiHelpers';
import { saveBatch } from '@/lib/studentStore';

export async function POST(req: Request) {
  return adminHandler(req, async () => ({ batch: await saveBatch(null, await req.json()) }));
}

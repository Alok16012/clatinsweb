import { addEntry } from '@/lib/accounts';
import { adminHandler } from '@/lib/apiHelpers';

export async function POST(req: Request) {
  return adminHandler(req, async () => ({ entry: await addEntry(await req.json()) }));
}

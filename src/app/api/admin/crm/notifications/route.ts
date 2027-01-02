import { adminHandler } from '@/lib/apiHelpers';
import { tellPeople } from '@/lib/appSync';

/** One notice in the app for many students, their parents, or both: { ids, to, title, text }. */
export async function POST(req: Request) {
  return adminHandler(req, async () => ({ notice: await tellPeople(await req.json()) }));
}

import { adminHandler } from '@/lib/apiHelpers';
import { editList } from '@/lib/listStore';

/** Adds to or removes from a CRM dropdown. Not in the access list (lib/access), so only admins get through. */
export async function POST(req: Request) {
  return adminHandler(req, async () => ({ lists: await editList((await req.json()) ?? {}) }));
}

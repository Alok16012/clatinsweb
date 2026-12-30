import { adminHandler } from '@/lib/apiHelpers';
import { refreshesSite } from '@/lib/refreshSite';
import { editList } from '@/lib/listStore';

/** Adds to or removes from a CRM dropdown. Not in the access list (lib/access), so only admins get through. The contact page offers the same courses. */
export const POST = refreshesSite(async (req: Request) => {
  return adminHandler(req, async () => ({ lists: await editList((await req.json()) ?? {}) }));
});

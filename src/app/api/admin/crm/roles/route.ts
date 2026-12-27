import { adminHandler } from '@/lib/apiHelpers';
import { saveRole } from '@/lib/team';

/** Roles are for admins only (see canCallApi: not listed there). */
export async function POST(req: Request) {
  return adminHandler(req, async () => ({ role: await saveRole(null, await req.json()) }));
}

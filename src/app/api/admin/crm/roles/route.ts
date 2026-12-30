import { adminHandler } from '@/lib/apiHelpers';
import { deleteReadyRole, restoreReadyRole, saveRole } from '@/lib/team';

/** Roles are for admins only (see canCallApi: not listed there). */
export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = await req.json();
    return b.restore ? restoreReadyRole(String(b.restore)) : { role: await saveRole(null, b) };
  });
}

/** Removes a ready-made role: DELETE ?name=Telecaller */
export async function DELETE(req: Request) {
  return adminHandler(req, async () => deleteReadyRole(new URL(req.url).searchParams.get('name') ?? ''));
}

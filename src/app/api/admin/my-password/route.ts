import { adminHandler } from '@/lib/apiHelpers';
import { createSessionToken, sessionResponse } from '@/lib/auth';
import { changeOwnPassword } from '@/lib/team';

/** A team member changes their own password. Their other logins end; this one continues. */
export async function PUT(req: Request) {
  return adminHandler(req, async (who) => {
    const b = await req.json();
    return sessionResponse(createSessionToken(await changeOwnPassword(who, b.current, b.next)));
  });
}

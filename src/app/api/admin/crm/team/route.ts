import { adminHandler } from '@/lib/apiHelpers';
import { saveMember } from '@/lib/team';

export async function POST(req: Request) {
  return adminHandler(req, async (who) => ({ member: await saveMember(who, null, await req.json()) }));
}

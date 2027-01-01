import { adminHandler } from '@/lib/apiHelpers';
import { changeLeads } from '@/lib/leadStore';

/** One change for many leads: { ids, action: 'stage' | 'follow_up' | 'delete', value }. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => ({ leads: await changeLeads(who, await req.json()) }));
}

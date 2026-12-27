import { adminHandler } from '@/lib/apiHelpers';
import { importLeads, needAllLeads } from '@/lib/leadStore';

export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    needAllLeads(who);
    return importLeads(await req.json());
  });
}

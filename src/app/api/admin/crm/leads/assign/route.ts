import { adminHandler } from '@/lib/apiHelpers';
import { assignLeads, needAllLeads } from '@/lib/leadStore';

/** Gives many leads to one person, or shares them out equally. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    needAllLeads(who);
    const b = await req.json();
    return { leads: await assignLeads(b.ids, b.to) };
  });
}

import { adminHandler } from '@/lib/apiHelpers';
import { addLead, visibleLeads } from '@/lib/leadStore';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async (who) => ({ leads: await visibleLeads(who) }));
}

/** Manually add a lead (walk-in, phone call, referral …). A telecaller's new lead is their own. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => ({ lead: await addLead(who, (await req.json()) ?? {}) }));
}

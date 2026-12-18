import { adminHandler, str } from '@/lib/apiHelpers';
import { insertRow, listLeads, normalizeLead, StoreError } from '@/lib/crmStore';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => ({ leads: await listLeads() }));
}

/** Manually add a lead (walk-in, phone call, referral …). */
export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = await req.json();
    if (!str(b.name) || !str(b.phone)) throw new StoreError('Name and phone are required', 400);
    const row = await insertRow<Record<string, unknown>>('leads', {
      name: str(b.name), phone: str(b.phone), email: str(b.email), program: str(b.program), exam: str(b.exam),
      message: str(b.message), source: str(b.source) || 'walk-in', status: str(b.status) || 'new',
      notes: str(b.notes), follow_up: str(b.follow_up), city: str(b.city),
    });
    return { lead: normalizeLead(row) };
  });
}

import { NextResponse } from 'next/server';
import { adminHandler, str } from '@/lib/apiHelpers';
import { insertRow, listLeads, logActivity, normalizeLead, StoreError } from '@/lib/crmStore';
import { isAuthenticatedRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => ({ leads: await listLeads() }));
}

const last10 = (p: string) => p.replace(/\D/g, '').slice(-10);

/** Manually add a lead (walk-in, phone call, referral …). */
export async function POST(req: Request) {
  if (!isAuthenticatedRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  return adminHandler(req, async () => {
    if (!str(b.name) || !str(b.phone)) throw new StoreError('Name and phone are required', 400);
    if (last10(str(b.phone)).length < 10) throw new StoreError('Enter a 10-digit phone number', 400);
    if (!b.allow_duplicate) {
      const same = (await listLeads()).find((l) => last10(l.phone) === last10(str(b.phone)));
      if (same) throw new StoreError(`This number is already a lead: ${same.name}. Open that lead, or tick “Add anyway”.`, 409);
    }
    const row = await insertRow<Record<string, unknown>>('leads', {
      name: str(b.name), phone: str(b.phone), email: str(b.email), program: str(b.program), exam: str(b.exam),
      message: str(b.message), source: str(b.source) || 'walk-in', status: str(b.status) || 'new',
      notes: str(b.notes), follow_up: str(b.follow_up), city: str(b.city), ...(str(b.assigned_to) ? { assigned_to: str(b.assigned_to) } : {}),
    });
    const lead = normalizeLead(row);
    await logActivity(lead.id, 'Status', 'Lead added by admin');
    return { lead };
  });
}

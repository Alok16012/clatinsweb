import { NextResponse } from 'next/server';
import { isAuthenticatedRequest } from './auth';
import { StoreError } from './crmStore';
import { todayISO } from './crm';

/** Runs an admin API handler with auth + consistent JSON errors. */
export async function adminHandler(req: Request, fn: () => Promise<unknown>) {
  if (!isAuthenticatedRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const result = await fn();
    return NextResponse.json(result ?? { success: true });
  } catch (e) {
    const status = e instanceof StoreError ? e.status : 500;
    const message = e instanceof Error ? e.message : 'Something went wrong';
    return NextResponse.json({ error: message }, { status });
  }
}

export const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v));

export function studentFields(b: Record<string, unknown>) {
  return {
    name: str(b.name), phone: str(b.phone), email: str(b.email),
    guardian_name: str(b.guardian_name), guardian_phone: str(b.guardian_phone),
    city: str(b.city), current_class: str(b.current_class),
    course_slug: str(b.course_slug), batch_slug: str(b.batch_slug), batch_name: str(b.batch_name),
    fee_total: Number(b.fee_total) || 0, joined_on: str(b.joined_on) || todayISO(),
    status: str(b.status) || 'active', lead_id: b.lead_id ? Number(b.lead_id) : null, notes: str(b.notes),
  };
}


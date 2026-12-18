import { NextResponse } from 'next/server';
import { isAuthenticatedRequest } from './auth';
import { StoreError } from './crmStore';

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

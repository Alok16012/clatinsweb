import { NextResponse } from 'next/server';
import { actor } from './actor';
import { denied, requestSession } from './auth';
import type { Session } from './access';
import { StoreError } from './crmStore';

/** Runs an admin API handler with login + access check and consistent JSON errors. */
export async function adminHandler(req: Request, fn: (who: Session) => Promise<unknown>) {
  const no = await denied(req);
  if (no) return no;
  const who = await requestSession(req);
  if (!who) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const result = await actor.run(who, () => fn(who));
    return result instanceof Response ? result : NextResponse.json(result ?? { success: true });
  } catch (e) {
    const status = e instanceof StoreError ? e.status : e instanceof SyntaxError ? 400 : 500;
    const message = e instanceof Error ? e.message : 'Something went wrong';
    return NextResponse.json({ error: message }, { status });
  }
}

export const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v));

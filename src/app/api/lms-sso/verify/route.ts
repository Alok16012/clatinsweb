import { NextResponse } from 'next/server';
import { verifyLmsToken } from '@/lib/lmsSso';

export const dynamic = 'force-dynamic';

/**
 * POST /api/lms-sso/verify  { token }  →  { ok, to, exp, n }
 * Called server-to-server by the LMS to confirm a sign-on token was issued by
 * this website (it holds the signing key). Says nothing beyond valid / invalid.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const payload = verifyLmsToken(String((body as { token?: unknown }).token ?? ''));
  if (!payload) return NextResponse.json({ ok: false }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  return NextResponse.json({ ok: true, ...payload }, { headers: { 'Cache-Control': 'no-store' } });
}

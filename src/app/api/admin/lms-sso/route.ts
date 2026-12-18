import { NextResponse, type NextRequest } from 'next/server';
import { createHmac, randomBytes } from 'node:crypto';
import { isAuthenticated } from '@/lib/auth';
import { LMS_URL } from '@/lib/lms';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/lms-sso?to=/admin/students
 * Signed-in website admins are handed straight into the LMS admin — no second
 * password. Signs a one-time, 60-second token with LMS_SSO_SECRET (same value
 * on the LMS), which the LMS checks at /api/sso before opening an admin session.
 */
export async function GET(req: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.redirect(new URL('/admin/login', req.url));

  const raw = req.nextUrl.searchParams.get('to') ?? '/admin';
  const to = raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\') ? raw : '/admin';

  const secret = process.env.LMS_SSO_SECRET?.trim();
  if (!secret || secret.length < 32) return NextResponse.redirect(`${LMS_URL}${to}`); // SSO not set up: LMS asks for its own login

  const body = Buffer.from(JSON.stringify({ to, exp: Math.floor(Date.now() / 1000) + 60, n: randomBytes(16).toString('hex') })).toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  const res = NextResponse.redirect(`${LMS_URL}/api/sso?token=${encodeURIComponent(`${body}.${sig}`)}`);
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}

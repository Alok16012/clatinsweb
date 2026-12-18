import { NextResponse, type NextRequest } from 'next/server';
import { isAuthenticated } from '@/lib/auth';
import { LMS_URL } from '@/lib/lms';
import { safePath, signLmsToken } from '@/lib/lmsSso';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/lms-sso?to=/admin/students
 * Hands a signed-in website admin straight into the LMS admin — no LMS password.
 * The LMS checks the one-time, 60-second token at /api/sso (see src/lib/lmsSso.ts).
 */
export async function GET(req: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.redirect(new URL('/admin/login', req.url));
  const to = safePath(req.nextUrl.searchParams.get('to') ?? '/admin');
  const token = signLmsToken(to);
  if (!token) return NextResponse.redirect(`${LMS_URL}${to}`); // no signing key: LMS shows its own login

  const res = NextResponse.redirect(`${LMS_URL}/api/sso?token=${encodeURIComponent(token)}`);
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}

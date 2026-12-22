import { cookies } from 'next/headers';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const DEFAULT_PASSWORD = 'clatians@admin2026';
const SESSION_COOKIE = 'admin_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

const adminPassword = () => process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;

/** True while the site still runs on the password written in the source code. */
export const usingDefaultPassword = () => !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD === DEFAULT_PASSWORD;

const sha = (v: string) => createHash('sha256').update(v).digest();

/** A key only the server can derive. Changing the password (or service key) signs everyone out. */
export function serverKey(purpose: string): Buffer {
  return sha(`${purpose}:${process.env.ADMIN_SESSION_SECRET ?? ''}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}:${adminPassword()}`);
}

const sign = (exp: string) => createHmac('sha256', serverKey('admin-session')).update(exp).digest('base64url');

/** Signed session token: "<expiry>.<signature>". */
export function createSessionToken(): string {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return `${exp}.${sign(exp)}`;
}

function isValidToken(token: string | null | undefined): boolean {
  const [exp, sig] = (token ?? '').split('.');
  if (!exp || !sig || !(Number(exp) > Date.now() / 1000)) return false;
  return timingSafeEqual(sha(sig), sha(sign(exp)));
}

/** For Server Components — uses next/headers cookies(). */
export async function isAuthenticated(): Promise<boolean> {
  try {
    return isValidToken((await cookies()).get(SESSION_COOKIE)?.value);
  } catch {
    return false;
  }
}

/**
 * For Route Handlers. Accepts the signed token from either the X-Admin-Token
 * header (sent by adminFetch, needed on some Netlify setups) or the cookie.
 */
export function isAuthenticatedRequest(request: Request): boolean {
  if (isValidToken(request.headers.get('x-admin-token'))) return true;
  const cookie = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return isValidToken(cookie ? decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1)) : null);
}

export function checkPassword(password: unknown): boolean {
  return typeof password === 'string' && timingSafeEqual(sha(password), sha(adminPassword()));
}

export { SESSION_COOKIE };

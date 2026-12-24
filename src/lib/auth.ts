import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { AREAS, can, canCallApi, type Need, type Session } from './access';
import { getRow } from './crmStore';
import type { MemberRow } from './office';

const DEFAULT_PASSWORD = 'clatians@admin2026';
const SESSION_COOKIE = 'admin_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days
const OWNER: Session = { id: null, name: 'Owner', admin: true, areas: [] };

const adminPassword = () => process.env.ADMIN_PASSWORD?.trim() || DEFAULT_PASSWORD;

/** True while the site still runs on the password written in the source code. */
export const usingDefaultPassword = () => adminPassword() === DEFAULT_PASSWORD;

const sha = (v: string) => createHash('sha256').update(v).digest();

/** A key only the server can derive. Changing the password (or service key) signs everyone out. */
export function serverKey(purpose: string): Buffer {
  return sha(`${purpose}:${process.env.ADMIN_SESSION_SECRET ?? ''}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}:${adminPassword()}`);
}

const sign = (what: string) => createHmac('sha256', serverKey('admin-session')).update(what).digest('base64url');
const matches = (sig: string, what: string) => timingSafeEqual(sha(sig), sha(sign(what)));

/**
 * Signed session token. Owner: "<expiry>.<signature>". Team member:
 * "<expiry>.<member id>.<signature>", where the signature also covers their
 * password hash, so a new password signs out every old login.
 */
export function createSessionToken(member?: Pick<MemberRow, 'id' | 'password_hash'>): string {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return member ? `${exp}.${member.id}.${sign(`${exp}.${member.id}.${member.password_hash}`)}` : `${exp}.${sign(exp)}`;
}

/** The person behind a token, or null. Members are looked up every time, so access changes apply at once. */
async function readToken(token: string | null | undefined): Promise<Session | null> {
  const m = (token ?? '').match(/^(\d{1,12})(?:\.(\d{1,12}))?\.([\w-]+)$/);
  if (!m || !(Number(m[1]) > Date.now() / 1000)) return null;
  const [, exp, id, sig] = m;
  if (!id) return matches(sig, exp) ? OWNER : null;
  const row = await getRow<MemberRow>('team_members', Number(id)).catch((e) => { console.error('[auth] team lookup failed:', e); return null; });
  if (!row?.active || !row.can_login || !row.password_hash || !matches(sig, `${exp}.${id}.${row.password_hash}`)) return null;
  const areas = AREAS.map((a) => a.value).filter((a) => Array.isArray(row.areas) && row.areas.includes(a));
  return { id: row.id, name: row.name, admin: !!row.is_admin, areas };
}

/** For Server Components: who is signed in (looked up once per page). */
export const getSession = cache(async (): Promise<Session | null> => {
  return readToken((await cookies()).get(SESSION_COOKIE)?.value);
});

/** First line of every admin page: signs in, checks access, returns the person. */
export async function requirePage(...anyOf: Need[]): Promise<Session> {
  const s = await getSession();
  if (!s) redirect('/admin/login');
  if (anyOf.length && !anyOf.some((n) => can(s, n))) redirect('/admin');
  return s;
}

/**
 * For Route Handlers. Accepts the signed token from either the X-Admin-Token
 * header (sent by adminFetch, needed on some Netlify setups) or the cookie.
 */
export async function requestSession(request: Request): Promise<Session | null> {
  const fromHeader = await readToken(request.headers.get('x-admin-token'));
  if (fromHeader) return fromHeader;
  const cookie = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return readToken(cookie?.slice(SESSION_COOKIE.length + 1));
}

/** The error to send back if this person may not call this API, or null when they may. */
export async function denied(request: Request): Promise<NextResponse | null> {
  const s = await requestSession(request);
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (canCallApi(s, new URL(request.url).pathname, request.method)) return null;
  return NextResponse.json({ error: 'Your login does not have access to this. Ask the admin.' }, { status: 403 });
}

export function checkPassword(password: unknown): boolean {
  return typeof password === 'string' && timingSafeEqual(sha(password.trim()), sha(adminPassword()));
}

/** Sends the session as a cookie and in the body (see adminFetch). */
export function sessionResponse(token: string) {
  const response = NextResponse.json({ success: true, token });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_SECONDS,
    path: '/',
  });
  return response;
}

export { SESSION_COOKIE };

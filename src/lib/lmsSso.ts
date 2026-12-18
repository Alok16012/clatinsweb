import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Website → LMS single sign-on tokens.
 *
 * Signed with a key only this website knows. If LMS_SSO_SECRET is set (same
 * value on the LMS) the LMS checks the signature itself; otherwise the LMS asks
 * this website to check it via POST /api/lms-sso/verify — so no shared secret
 * has to be configured anywhere.
 *
 * Token: base64url(JSON { to, exp, n }) + "." + base64url(HMAC-SHA256)
 */
export type SsoPayload = { to: string; exp: number; n: string };

function signingKey(): string | null {
  const shared = process.env.LMS_SSO_SECRET?.trim();
  if (shared && shared.length >= 32) return shared;
  // Derived from a server-only secret the site already has; never leaves the server.
  const base = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return base ? createHash('sha256').update(`clatians-lms-sso:${base}`).digest('hex') : null;
}

export function safePath(to: unknown): string {
  return typeof to === 'string' && to.startsWith('/') && !to.startsWith('//') && !to.includes('\\') ? to : '/admin';
}

export function signLmsToken(to: string): string | null {
  const key = signingKey();
  if (!key) return null;
  const body = Buffer.from(JSON.stringify({ to: safePath(to), exp: Math.floor(Date.now() / 1000) + 60, n: randomBytes(16).toString('hex') })).toString('base64url');
  return `${body}.${createHmac('sha256', key).update(body).digest('base64url')}`;
}

export function verifyLmsToken(token: string): SsoPayload | null {
  const key = signingKey();
  if (!key || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', key).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SsoPayload;
    if (typeof p.exp !== 'number' || p.exp < Math.floor(Date.now() / 1000)) return null;
    if (typeof p.n !== 'string' || p.n.length < 16) return null;
    return { to: safePath(p.to), exp: p.exp, n: p.n };
  } catch {
    return null;
  }
}

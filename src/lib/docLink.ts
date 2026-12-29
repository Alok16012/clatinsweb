import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Private links customers open without logging in: /d/<kind><id>-<signature>.
 * The signature can't be guessed, so knowing one link never opens another.
 * Not tied to the admin password, so links already sent survive a password change.
 */
export type DocKind = 'i' | 'q' | 's'; // invoice, quotation, salary slip

const sign = (ref: string) =>
  createHmac('sha256', createHash('sha256').update(`crm-doc:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'local-dev'}`).digest())
    .update(ref).digest('base64url').slice(0, 27);

export const docPath = (kind: DocKind, id: number) => `/d/${kind}${id}-${sign(`${kind}${id}`)}`;

export function readDocToken(token: string): { kind: DocKind; id: number } | null {
  const m = token.match(/^([iqs])(\d{1,12})-([\w-]{27})$/);
  if (!m || !timingSafeEqual(Buffer.from(m[3]), Buffer.from(sign(m[1] + m[2])))) return null;
  return { kind: m[1] as DocKind, id: Number(m[2]) };
}

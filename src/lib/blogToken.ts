import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import sanitizeHtml from 'sanitize-html';
import { denied, requestSession } from './auth';
import { isSupabaseConfigured, supabaseAdmin } from './supabase';

/**
 * Blog-only API token (Authorization: Bearer …) for the daily blog automation.
 *
 * BLOG_API_TOKEN_HASH holds the SHA-256 hash of the token, never the token.
 * Several hashes can be listed with commas while changing tokens. Removing a
 * hash turns that token off. Create one with: node scripts/new-blog-token.mjs
 */
export const BLOG_API_HOURLY_LIMIT = 20;

const bearer = (req: Request) => req.headers.get('authorization')?.match(/^Bearer\s+(.*)$/i)?.[1].trim();

/** Short id of a valid token (safe to log), or null. */
function tokenId(token: string): string | null {
  const given = createHash('sha256').update(token).digest();
  const known = (process.env.BLOG_API_TOKEN_HASH ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter((h) => /^[0-9a-f]{64}$/.test(h));
  return known.some((h) => timingSafeEqual(given, Buffer.from(h, 'hex'))) ? given.toString('hex').slice(0, 8) : null;
}

const json = (error: string, status: number, headers?: HeadersInit) => NextResponse.json({ error }, { status, headers });

type Handler<C> = (req: NextRequest, ctx: C, viaToken: boolean) => Promise<Response>;

/** Lets a blog route accept the admin login (unchanged) or the blog API token. */
export function adminOrBlogToken<C>(handler: Handler<C>) {
  return async (req: NextRequest, ctx: C): Promise<Response> => {
    const token = bearer(req);
    if (token === undefined) {
      return (await denied(req)) ?? handler(req, ctx, false);
    }

    const path = req.nextUrl.pathname;
    const ip = req.headers.get('x-nf-client-connection-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
    const id = tokenId(token);
    if (!id) {
      console.warn(`[blog-api] 401 invalid token: ${req.method} ${path} ip=${ip}`);
      return json('Unauthorized', 401);
    }
    if (!isSupabaseConfigured()) return json('Database is not configured', 503);

    // Log first, then count: parallel requests cannot slip past the limit, and
    // nothing runs unlogged.
    const log = () => supabaseAdmin().from('blog_api_log');
    const { data: entry, error } = await log()
      .insert({ token_id: id, method: req.method, path, ip, user_agent: (req.headers.get('user-agent') ?? '').slice(0, 200) })
      .select('id')
      .single();
    if (error) {
      console.error('[blog-api] cannot write blog_api_log:', error.message);
      return json('Request log is unavailable. Run create_blog_api_log.sql in Supabase.', 503);
    }

    const finish = async (res: Response) => {
      const { error: e } = await log().update({ status: res.status }).eq('id', entry.id);
      if (e) console.error('[blog-api] cannot update blog_api_log:', e.message);
      return res;
    };

    const { count, error: countError } = await log()
      .select('id', { count: 'exact', head: true })
      .gte('created_at', new Date(Date.now() - 3600_000).toISOString())
      .neq('status', 429);
    if (countError || count === null) return finish(json('Rate limit check failed', 503));
    if (count > BLOG_API_HOURLY_LIMIT) {
      return finish(json(`Rate limit: ${BLOG_API_HOURLY_LIMIT} requests per hour`, 429, { 'Retry-After': '3600' }));
    }

    try {
      return await finish(await handler(req, ctx, true));
    } catch (e) {
      console.error('[blog-api]', e);
      return finish(json('Something went wrong', 500));
    }
  };
}

/**
 * Blogs share a domain with the admin panel, so a script inside one could take
 * over an admin's login. Team members without full access get scripts removed
 * and keep all the editor's formatting; owner and full admins are unchanged.
 */
export async function safeForMember(req: Request, body: unknown) {
  const blog = body as { content?: unknown } | null;
  if (typeof blog?.content !== 'string' || (await requestSession(req))?.admin) return;
  blog.content = sanitizeHtml(blog.content, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'del', 'ins', 'font'],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      th: ['colspan', 'rowspan', 'scope'],
      td: ['colspan', 'rowspan'],
      ol: ['start', 'type'],
      font: ['color', 'size', 'face'],
      '*': ['id', 'class', 'style', 'align'],
    },
  });
}

const TEXT_FIELDS = ['slug', 'title', 'excerpt', 'content', 'category', 'categoryColor', 'author', 'authorAvatar', 'date', 'readTime'];

/**
 * Checks a blog sent with the token and removes scripts from its HTML. Blogs
 * share a domain with the admin panel, so a script in one could take over an
 * admin login. Returns only known fields, or an error message.
 */
export function cleanBlogInput(body: unknown): { blog: Record<string, unknown> } | { error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Send the blog as a JSON object' };
  const input = body as Record<string, unknown>;
  const blog: Record<string, unknown> = {};
  for (const key of TEXT_FIELDS) {
    if (input[key] === undefined) continue;
    if (typeof input[key] !== 'string') return { error: `${key} must be text` };
    blog[key] = input[key];
  }
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags) || !input.tags.every((t) => typeof t === 'string')) return { error: 'tags must be a list of text' };
    blog.tags = input.tags;
  }
  if (typeof blog.title === 'string' && !blog.title.trim()) return { error: 'title cannot be empty' };
  if (typeof blog.content === 'string') {
    blog.content = sanitizeHtml(blog.content, {
      allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'del', 'ins'],
      allowedAttributes: {
        a: ['href', 'title', 'target', 'rel'],
        img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
        th: ['colspan', 'rowspan', 'scope'],
        td: ['colspan', 'rowspan'],
        ol: ['start'],
        '*': ['id', 'style'],
      },
      allowedStyles: { '*': { 'text-align': [/^(left|right|center|justify)$/] } },
    });
  }
  return { blog };
}

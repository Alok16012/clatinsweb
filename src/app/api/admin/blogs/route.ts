import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticatedRequest } from '@/lib/auth';
import { adminOrBlogToken, cleanBlogInput } from '@/lib/blogToken';
import { refreshesSite } from '@/lib/refreshSite';
import { generateSlug } from '@/lib/dataStore';
import { supabaseAdmin, BLOG_COLUMNS, BLOG_LIST_COLUMNS, blogToRow } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  if (!isAuthenticatedRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await supabaseAdmin()
    .from('blogs')
    .select(BLOG_LIST_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: 'Failed to load blogs' }, { status: 500 });
  return NextResponse.json(data ?? []);
}

async function create(request: NextRequest, _ctx: unknown, viaToken: boolean) {
  let body = await request.json().catch(() => null);
  if (viaToken) {
    const clean = cleanBlogInput(body);
    if ('error' in clean) return NextResponse.json({ error: clean.error }, { status: 400 });
    body = clean.blog;
    if (!body.title || !body.content) return NextResponse.json({ error: 'title and content are required' }, { status: 400 });
  }
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  // Always sanitize slug to be URL-safe
  body.slug = generateSlug(body.slug || body.title);
  if (viaToken && !body.slug) {
    return NextResponse.json({ error: 'Send a slug with English letters or numbers' }, { status: 400 });
  }
  if (!body.date) {
    const now = new Date();
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    body.date = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  }

  const { data, error } = await supabaseAdmin()
    .from('blogs')
    .insert(blogToRow(body))
    .select(BLOG_COLUMNS)
    .single();
  if (error?.code === '23505') {
    return NextResponse.json({ error: `A blog with slug "${body.slug}" already exists` }, { status: 409 });
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

export const POST = refreshesSite(adminOrBlogToken(create));

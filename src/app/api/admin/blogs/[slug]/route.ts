import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticatedRequest } from '@/lib/auth';
import { adminOrBlogToken, cleanBlogInput } from '@/lib/blogToken';
import { refreshesSite } from '@/lib/refreshSite';
import { generateSlug } from '@/lib/dataStore';
import { supabaseAdmin, BLOG_COLUMNS, blogToRow } from '@/lib/supabase';

type Ctx = { params: Promise<{ slug: string }> };

async function read(_req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const { data, error } = await supabaseAdmin()
    .from('blogs')
    .select(BLOG_COLUMNS)
    .eq('slug', decodedSlug)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data);
}

async function update(request: NextRequest, { params }: Ctx, viaToken: boolean) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  let body = await request.json().catch(() => null);
  if (viaToken) {
    const clean = cleanBlogInput(body);
    if ('error' in clean) return NextResponse.json({ error: clean.error }, { status: 400 });
    // Fields the automation leaves out keep their current value.
    const { data: current, error } = await supabaseAdmin().from('blogs').select(BLOG_COLUMNS).eq('slug', decodedSlug).maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!current) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    body = { ...current, ...clean.blog };
  }
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  // Always sanitize the new slug
  // An old slug that generateSlug would alter must not change by itself.
  const newSlug = viaToken && body.slug === decodedSlug ? decodedSlug : generateSlug(body.slug ?? decodedSlug);
  if (viaToken && !newSlug) return NextResponse.json({ error: 'Send a slug with English letters or numbers' }, { status: 400 });
  const row = blogToRow({ ...body, slug: newSlug });

  const { data, error } = await supabaseAdmin()
    .from('blogs')
    .update(row)
    .eq('slug', decodedSlug)
    .select(BLOG_COLUMNS)
    .maybeSingle();
  if (error?.code === '23505') return NextResponse.json({ error: `A blog with slug "${newSlug}" already exists` }, { status: 409 });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data);
}

async function remove(req: NextRequest, { params }: Ctx) {
  if (!isAuthenticatedRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const { error } = await supabaseAdmin().from('blogs').delete().eq('slug', decodedSlug);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export const GET = adminOrBlogToken(read);
export const PUT = refreshesSite(adminOrBlogToken(update));
export const DELETE = refreshesSite(remove);

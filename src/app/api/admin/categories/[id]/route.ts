import { NextRequest, NextResponse } from 'next/server';
import { denied } from '@/lib/auth';
import { refreshesSite } from '@/lib/refreshSite';
import { supabaseAdmin } from '@/lib/supabase';

async function remove(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const no = await denied(req);
  if (no) return no;
  const { id } = await params;
  const { error } = await supabaseAdmin().from('blog_categories').delete().eq('id', Number(id));
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export const DELETE = refreshesSite(remove);

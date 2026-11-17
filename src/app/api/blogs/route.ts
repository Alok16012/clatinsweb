import { NextResponse } from 'next/server';
import { getBlogs } from '@/lib/getData';

export const dynamic = 'force-dynamic';

export async function GET() {
  // Cards only (no article body). Cached at the CDN for a few minutes so
  // homepage traffic doesn't hit the database on every visit.
  return NextResponse.json(await getBlogs(), {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600' },
  });
}

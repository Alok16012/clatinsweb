import { NextResponse } from 'next/server';
import { StoreError } from '@/lib/crmStore';
import { submitForm } from '@/lib/leadStore';

/** Answers from a public lead form. Anyone can post here. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const b = await req.json().catch(() => null);
    // People never see this box; only spam programs fill it.
    if (b?.website) return NextResponse.json({ message: 'Thank you!' });
    return NextResponse.json({ message: await submitForm((await params).slug, b ?? {}) }, { status: 201 });
  } catch (e) {
    if (e instanceof StoreError && e.status < 500) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[lead form]', e);
    return NextResponse.json({ error: 'Could not save. Please try again, or call us.' }, { status: 500 });
  }
}

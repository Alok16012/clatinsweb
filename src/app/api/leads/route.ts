import { NextRequest, NextResponse } from 'next/server';
import { receiveLead } from '@/lib/leadStore';

/** Contact and admission forms of the website. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Anyone can post here: keep plain text only, within sensible lengths.
    const field = (v: unknown, max: number) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
    const name = field(body.name, 120), phone = field(body.phone, 20);
    if (!name || !phone) return NextResponse.json({ error: 'Name and phone are required' }, { status: 400 });
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return NextResponse.json({ error: 'Please enter a valid phone number' }, { status: 400 });

    const id = await receiveLead({
      name, phone, email: field(body.email, 160), program: field(body.program, 160), exam: field(body.exam, 80), message: field(body.message, 2000), source: field(body.source, 40) || 'contact',
    });
    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (e) {
    console.error('[leads]', e);
    return NextResponse.json({ error: 'Failed to save lead' }, { status: 500 });
  }
}

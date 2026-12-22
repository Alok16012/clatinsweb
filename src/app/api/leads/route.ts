import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isSupabaseConfigured, LEAD_COLUMNS, LEAD_COLUMNS_BASE } from '@/lib/supabase';
import { insertRow } from '@/lib/crmStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Anyone can post here: keep plain text only, within sensible lengths.
    const field = (v: unknown, max: number) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
    const name = field(body.name, 120), phone = field(body.phone, 20), email = field(body.email, 160);
    const program = field(body.program, 160), exam = field(body.exam, 80), message = field(body.message, 2000), source = field(body.source, 40);

    if (!name || !phone) {
      return NextResponse.json({ error: 'Name and phone are required' }, { status: 400 });
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json({ error: 'Please enter a valid phone number' }, { status: 400 });
    }

    const row = {
      name,
      phone,
      email: email || '',
      program: program || '',
      exam: exam || '',
      message: message || '',
      source: source || 'contact',
    };

    // Local dev without Supabase: keep leads in a JSON file so the CRM works.
    if (!isSupabaseConfigured()) {
      const lead = await insertRow<{ id: number }>('leads', { ...row, status: 'new', notes: '', follow_up: '', city: '' });
      return NextResponse.json({ success: true, id: lead.id }, { status: 201 });
    }

    // Try inserting with source; if column doesn't exist yet, retry without it.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: { data: any; error: any } = await supabaseAdmin().from('leads').insert(row).select(LEAD_COLUMNS).single();

    if (result.error && (result.error.code === '42703' || result.error.message?.includes('source'))) {
      const { source: _s, ...rowWithoutSource } = row;
      result = await supabaseAdmin().from('leads').insert(rowWithoutSource).select(LEAD_COLUMNS_BASE).single();
    }

    if (result.error) throw result.error;

    return NextResponse.json({ success: true, id: result.data?.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to save lead' }, { status: 500 });
  }
}

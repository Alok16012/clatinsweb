import { NextRequest, NextResponse } from 'next/server';
import { denied } from '@/lib/auth';
import { refreshesSite } from '@/lib/refreshSite';
import { generateSlug } from '@/lib/dataStore';
import { readFaculty, writeFaculty } from '@/lib/facultyStore';
import type { FacultyMember } from '@/data/faculty';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const no = await denied(req);
  if (no) return no;
  return NextResponse.json(await readFaculty());
}

async function create(request: NextRequest) {
  const no = await denied(request);
  if (no) return no;
  const body = await request.json();
  const data = await readFaculty();
  if (!body.slug) body.slug = generateSlug(body.name);
  if (!body.slug) return NextResponse.json({ error: 'Please enter a faculty name or slug.' }, { status: 400 });
  if (data.some((f) => f.slug === body.slug)) {
    return NextResponse.json({ error: `A faculty member with slug "${body.slug}" already exists.` }, { status: 409 });
  }

  try {
    data.push(body as FacultyMember);
    await writeFaculty(data);
    return NextResponse.json(body, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export const POST = refreshesSite(create);

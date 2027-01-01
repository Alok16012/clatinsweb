import { NextRequest, NextResponse } from 'next/server';
import { can } from '@/lib/access';
import { denied, requestSession } from '@/lib/auth';
import { StoreError } from '@/lib/crmStore';
import { checkStaff, saveStaff, syncFacultyTeam } from '@/lib/facultyTeam';
import { refreshesSite } from '@/lib/refreshSite';
import { readFaculty, writeFaculty } from '@/lib/facultyStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const no = await denied(req);
  if (no) return no;
  const { slug } = await params;
  const item = (await readFaculty()).find((f) => f.slug === slug);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(item);
}

async function update(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const no = await denied(request);
  if (no) return no;
  const { slug } = await params;
  // The address of a teacher stays as it is: the app and the CRM know them by it.
  const { staff: asked, slug: _slug, ...body } = await request.json();
  void _slug;
  const who = await requestSession(request), data = await readFaculty();
  const idx = data.findIndex((f) => f.slug === slug);
  if (idx === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  data[idx] = { ...data[idx], ...body };
  try {
    const staff = who && can(who, 'accounts') ? checkStaff(asked) : null;
    await writeFaculty(data);
    await (staff ? saveStaff(slug, staff) : syncFacultyTeam());
    return NextResponse.json(data[idx]);
  } catch (e) {
    if (e instanceof StoreError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

async function remove(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const no = await denied(req);
  if (no) return no;
  const { slug } = await params;
  const data = (await readFaculty()).filter((f) => f.slug !== slug);
  try {
    await writeFaculty(data);
    await syncFacultyTeam();
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export const PUT = refreshesSite(update);
export const DELETE = refreshesSite(remove);

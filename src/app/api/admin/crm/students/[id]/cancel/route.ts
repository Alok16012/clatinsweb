import { after } from 'next/server';
import { can } from '@/lib/access';
import { adminHandler } from '@/lib/apiHelpers';
import { syncStudent } from '@/lib/appSync';
import { cancelAdmission } from '@/lib/refunds';
import { getStudent } from '@/lib/studentStore';

/** Cancels an admission: last day, refund and unpaid fees together. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async (who) => {
    const id = Number((await params).id), b = await req.json();
    // Also when only the first part was saved, so the app never stays behind.
    after(async () => { const s = await getStudent(id); if (s?.status === 'left') await syncStudent(s); });
    return { student: await cancelAdmission(id, b, can(who, 'billing')) };
  });
}

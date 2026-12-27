import { adminHandler } from '@/lib/apiHelpers';
import { leadFor } from '@/lib/leadStore';
import { admitStudent } from '@/lib/studentStore';

/** New admission, optionally from a lead. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    const b = await req.json();
    const lead = Number(b.lead_id) || null;
    if (lead) await leadFor(who, lead);
    return { student: await admitStudent(b, lead) };
  });
}

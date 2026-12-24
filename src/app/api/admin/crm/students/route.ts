import { can } from '@/lib/access';
import { adminHandler } from '@/lib/apiHelpers';
import { StoreError } from '@/lib/crmStore';
import { admitStudent } from '@/lib/studentStore';

/** New admission, optionally from a lead. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    const b = await req.json();
    const lead = Number(b.lead_id) || null;
    if (lead && !can(who, 'leads')) throw new StoreError('Your login cannot open leads', 403);
    return { student: await admitStudent(b, lead) };
  });
}

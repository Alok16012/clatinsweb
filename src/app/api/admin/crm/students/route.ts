import { admissionFee, welcome } from '@/lib/admission';
import { adminHandler } from '@/lib/apiHelpers';
import { syncStudent } from '@/lib/appSync';
import { leadFor } from '@/lib/leadStore';
import { admitStudent } from '@/lib/studentStore';

/** New admission, optionally from a lead. The fee invoice is made in the same step. */
export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    const b = await req.json();
    const lead = Number(b.lead_id) || null;
    if (lead) await leadFor(who, lead);
    const fee = await admissionFee(who, b), student = await admitStudent(b, lead);
    return { student, welcome: await welcome(who, student, fee, syncStudent) };
  });
}

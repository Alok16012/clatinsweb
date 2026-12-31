import { admissionFee, welcome } from '@/lib/admission';
import { adminHandler } from '@/lib/apiHelpers';
import { syncStudent } from '@/lib/appSync';
import { verifyStudent } from '@/lib/studentStore';

/** The office checks an admission that came from a lead. Approving it also makes the fee invoice. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminHandler(req, async (who) => {
    const b = await req.json(), fee = await admissionFee(who, b), student = await verifyStudent(Number((await params).id), b);
    return { student, welcome: student && await welcome(who, student, fee, syncStudent) };
  });
}

import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncBills } from '@/lib/appSync';
import { logActivity, StoreError } from '@/lib/crmStore';
import { changeRefunds, giveRefund } from '@/lib/refunds';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  return adminHandler(req, async () => {
    const invoice = await giveRefund(Number((await params).id), await req.json());
    after(() => syncBills(invoice));
    return { invoice, voucher: invoice.refunds!.at(-1)!.voucher };
  });
}

/** Removes a refund entered by mistake: DELETE ?voucher=… Only admins, as it puts money back into the book. */
export async function DELETE(req: Request, { params }: Ctx) {
  return adminHandler(req, async (who) => {
    if (!who.admin) throw new StoreError('Only an admin can remove a refund', 403);
    const voucher = new URL(req.url).searchParams.get('voucher') ?? '';
    const invoice = await changeRefunds(Number((await params).id), (i) => {
      if (!i.refunds?.some((r) => r.voucher === voucher)) throw new StoreError('Refund not found', 404);
      return i.refunds.filter((r) => r.voucher !== voucher);
    });
    after(() => syncBills(invoice));
    await logActivity(invoice.lead_id, 'Payment', `Refund ${voucher} removed`);
    return { invoice };
  });
}

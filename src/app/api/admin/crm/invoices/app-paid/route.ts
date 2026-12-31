import { adminHandler, str } from '@/lib/apiHelpers';
import { settleHeld } from '@/lib/appSync';
import { StoreError } from '@/lib/crmStore';

/** A fee paid in the app that fitted no invoice: the office has refunded it or recorded it by hand. */
export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const id = str((await req.json()).id);
    if (!id) throw new StoreError('Choose a payment', 400);
    await settleHeld(id);
  });
}

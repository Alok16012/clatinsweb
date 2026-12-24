import { saveAccount } from '@/lib/accounts';
import { adminHandler } from '@/lib/apiHelpers';

export async function POST(req: Request) {
  return adminHandler(req, async () => ({ account: await saveAccount(null, await req.json()) }));
}

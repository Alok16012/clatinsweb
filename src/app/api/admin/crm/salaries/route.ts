import { paySalary } from '@/lib/accounts';
import { adminHandler } from '@/lib/apiHelpers';

export async function POST(req: Request) {
  return adminHandler(req, async () => ({ entry: await paySalary(await req.json()) }));
}

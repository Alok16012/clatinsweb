import { adminHandler } from '@/lib/apiHelpers';
import { saveForm } from '@/lib/leadStore';

export async function POST(req: Request) {
  return adminHandler(req, async () => ({ form: await saveForm(null, await req.json()) }));
}

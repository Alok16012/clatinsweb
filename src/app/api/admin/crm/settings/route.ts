import { adminHandler } from '@/lib/apiHelpers';
import { saveSettings } from '@/lib/crmStore';

export async function PUT(req: Request) {
  return adminHandler(req, async () => ({ settings: await saveSettings(await req.json()) }));
}

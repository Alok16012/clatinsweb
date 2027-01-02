import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncApp } from '@/lib/appSync';
import { getSettings, saveSettings } from '@/lib/crmStore';

export async function PUT(req: Request) {
  return adminHandler(req, async () => {
    const before = await getSettings(), settings = await saveSettings(await req.json());
    // The late fine is counted in the app too. Whoever is not reached now is caught up later.
    if ((['fine_per_day', 'fine_max', 'fine_from'] as const).some((k) => before[k] !== settings[k])) after(() => syncApp(500));
    return { settings };
  });
}

import { adminHandler, str } from '@/lib/apiHelpers';
import { activityRow, insertRow, listRows, StoreError } from '@/lib/crmStore';
import type { Activity } from '@/lib/crm';
import { isOption } from '@/lib/listStore';
import { leadFor } from '@/lib/leadStore';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async (who) => {
    const { id } = await leadFor(who, new URL(req.url).searchParams.get('lead'));
    return { activities: (await listRows<Activity>('crm_activities')).filter((a) => Number(a.lead_id) === id) };
  });
}

export async function POST(req: Request) {
  return adminHandler(req, async (who) => {
    const b = await req.json();
    const type = (await isOption('activities', str(b.type))) ? str(b.type) : 'Note';
    if (!Number(b.lead_id) || !str(b.text)) throw new StoreError('Write what happened first', 400);
    const { id } = await leadFor(who, b.lead_id);
    return { activity: await insertRow<Activity>('crm_activities', activityRow(id, type, str(b.text))) };
  });
}

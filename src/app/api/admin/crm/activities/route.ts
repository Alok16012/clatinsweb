import { adminHandler, str } from '@/lib/apiHelpers';
import { insertRow, listRows, StoreError } from '@/lib/crmStore';
import { ACTIVITY_TYPES, type Activity } from '@/lib/crm';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return adminHandler(req, async () => {
    const lead = Number(new URL(req.url).searchParams.get('lead'));
    return { activities: (await listRows<Activity>('crm_activities')).filter((a) => Number(a.lead_id) === lead) };
  });
}

export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = await req.json();
    const type = ACTIVITY_TYPES.find((t) => t === b.type) ?? 'Note';
    if (!Number(b.lead_id) || !str(b.text)) throw new StoreError('Write what happened first', 400);
    return { activity: await insertRow<Activity>('crm_activities', { lead_id: Number(b.lead_id), type, text: str(b.text) }) };
  });
}

import { after } from 'next/server';
import { adminHandler } from '@/lib/apiHelpers';
import { syncMany } from '@/lib/appSync';
import { changeStudents } from '@/lib/studentStore';

/** One change for many students: { ids, action: 'batch' | 'status' | 'delete' | 'restore', value }. */
export async function POST(req: Request) {
  return adminHandler(req, async () => {
    const b = await req.json(), { before, now } = await changeStudents(b.ids, b);
    after(() => syncMany(before, now));
    return { changed: before.length };
  });
}

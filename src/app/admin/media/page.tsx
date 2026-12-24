export const dynamic = "force-dynamic";
import { requirePage } from '@/lib/auth';
import MediaManager from './MediaManager';

export default async function AdminMedia() {
  await requirePage('website');
  return <MediaManager />;
}

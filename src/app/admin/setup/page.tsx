import { requirePage } from '@/lib/auth';
import SetupClient from './SetupClient';

export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  await requirePage('admin');
  return <SetupClient />;
}

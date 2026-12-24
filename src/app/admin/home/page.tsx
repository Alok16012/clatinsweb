export const dynamic = 'force-dynamic';

import { requirePage } from '@/lib/auth';
import { getHomeContent } from '@/lib/getData';
import HomeContentForm from './HomeContentForm';

export default async function AdminHomePage() {
  await requirePage('website');
  const content = await getHomeContent();
  return <HomeContentForm initialContent={content} />;
}

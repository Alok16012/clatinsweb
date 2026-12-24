export const dynamic = 'force-dynamic';

import { requirePage } from '@/lib/auth';
import { getHomeContent } from '@/lib/getData';
import FooterContentForm from './FooterContentForm';

export default async function AdminFooterPage() {
  await requirePage('website');
  const content = await getHomeContent();
  return <FooterContentForm initialContent={content} />;
}

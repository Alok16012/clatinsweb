export const dynamic = 'force-dynamic';

import { requirePage } from '@/lib/auth';
import { getHomeContent } from '@/lib/getData';
import AdmissionContentForm from './AdmissionContentForm';

export default async function AdminAdmissionPage() {
  await requirePage('website');
  const content = await getHomeContent();
  return <AdmissionContentForm initialContent={content} />;
}

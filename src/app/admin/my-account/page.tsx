import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/AdminUI';
import { AREAS } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import PasswordForm from './PasswordForm';

export const dynamic = 'force-dynamic';

export default async function MyAccountPage() {
  const who = await requirePage();
  if (who.id === null) redirect('/admin'); // the owner has no team account
  return (
    <div className="max-w-xl">
      <PageHeader title={who.name} subtitle={`You can open: ${who.admin ? 'everything' : AREAS.filter((a) => who.areas.includes(a.value)).map((a) => a.label).join(', ') || 'nothing yet'}`} />
      <PasswordForm />
    </div>
  );
}

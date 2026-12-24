import AdminShell from '@/components/admin/AdminShell';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell who={await getSession()}>{children}</AdminShell>;
}

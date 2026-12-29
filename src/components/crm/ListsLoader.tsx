import type { ReactNode } from 'react';
import { getSession } from '@/lib/auth';
import { baseLists, listEdits } from '@/lib/listStore';
import { ListsProvider } from './ListSelect';

/** Gives the CRM screens their dropdown choices. The pages inside check the login themselves. */
export default async function ListsLoader({ children }: { children: ReactNode }) {
  const who = await getSession();
  if (!who) return children;
  const [base, edits] = await Promise.all([baseLists(), listEdits()]);
  return <ListsProvider base={base} edits={edits} admin={who.admin}>{children}</ListsProvider>;
}

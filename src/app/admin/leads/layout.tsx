import type { ReactNode } from 'react';
import ListsLoader from '@/components/crm/ListsLoader';

export default function Layout({ children }: { children: ReactNode }) {
  return <ListsLoader>{children}</ListsLoader>;
}

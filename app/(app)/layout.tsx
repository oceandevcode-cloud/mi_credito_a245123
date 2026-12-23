import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { CreditAppProvider } from '@/components/layout/CreditAppProvider';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <CreditAppProvider>
      <AppShell>{children}</AppShell>
    </CreditAppProvider>
  );
}

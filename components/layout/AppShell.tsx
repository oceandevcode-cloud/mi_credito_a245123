'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { findSectionKeyByPath, getVisibleSections, isSectionAllowed } from '@/constants/common/sections';
import { ROLE_CODES } from '@/constants/common/roles';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { classNames } from '@/utils/common/classNames';
import { PaymentDialog } from '@/components/payments/PaymentDialog';
import { Sidebar } from '@/components/layout/Sidebar';
import styles from '@/components/layout/AppShell.module.css';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { roleId, role, notice, paymentTarget } = useCreditApp();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const sectionKey = findSectionKeyByPath(pathname);
  const isAllowed = isSectionAllowed(role, sectionKey);

  // Routes outside the current role's sections fall back to the portfolio.
  useEffect(() => {
    if (!isAllowed) router.replace('/');
  }, [isAllowed, router]);

  if (!isAllowed || !sectionKey) return null;

  const visibleSections = getVisibleSections(role);
  const fullHeightSection =
    sectionKey === 'payments' || (roleId === ROLE_CODES.MANAGER && sectionKey === 'portfolio');
  const isManagerPortfolio = roleId === ROLE_CODES.MANAGER && sectionKey === 'portfolio';

  return (
    <div className={classNames(styles.shell, fullHeightSection && styles.viewportShell, isManagerPortfolio && styles.managerCanvas)}>
      <a href="#contenido" className={styles.skipLink}>
        Saltar al contenido
      </a>
      <Sidebar
        navigationItems={visibleSections}
        isMenuOpen={isMenuOpen}
        onToggleMenu={() => setIsMenuOpen(open => !open)}
        onCloseMenu={() => setIsMenuOpen(false)}
      />
      <div className={styles.workspace}>
        <main id="contenido" className={classNames(styles.main, fullHeightSection && styles.viewportMain)} tabIndex={-1}>
          <div
            className={styles.noticeRegion}
            aria-live="polite"
            role={notice?.tone === 'error' ? 'alert' : 'status'}
          >
            {notice && !paymentTarget && (
              <p className={classNames(styles.notice, notice.tone === 'error' && styles.noticeError)}>
                {notice.message}
              </p>
            )}
          </div>
          {children}
        </main>
      </div>
      <PaymentDialog />
    </div>
  );
}

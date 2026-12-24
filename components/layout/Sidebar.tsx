'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { IconCommon } from '@/components/common/IconCommon';
import { SidebarProfile } from '@/components/layout/SidebarProfile';
import type { NavigationItem } from '@/types/roles';
import styles from '@/components/layout/Sidebar.module.css';

interface SidebarProps {
  navigationItems: NavigationItem[];
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}

export function Sidebar({ navigationItems, isMenuOpen, onToggleMenu, onCloseMenu }: SidebarProps) {
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Escape closes the mobile menu from anywhere, even when the toggle was tapped without focus.
  useEffect(() => {
    if (!isMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      onCloseMenu();
      menuButtonRef.current?.focus();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, onCloseMenu]);

  function isActivePath(path: string): boolean {
    if (path === '/') return pathname === '/';
    return pathname === path || pathname.startsWith(`${path}/`);
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
          <Link href="/" className={styles.brand} aria-label="Mi Crédito, ir a Cartera general" onClick={onCloseMenu}>
          <Image
            src="/brand/logo-mi-credito.png"
            alt="Mi Crédito, crecemos juntos"
            width={320}
            height={510}
            priority
            className={styles.brandLogo}
          />
          <span className={styles.brandCompact} aria-hidden="true">
            <Image
              src="/brand/logo-mi-credito-mark.png"
              alt=""
              width={160}
              height={158}
              priority
              className={styles.brandMark}
            />
            <span className={styles.brandCompactName}>Mi Crédito</span>
          </span>
          </Link>
          <button type="button" className={styles.mobileBrand} aria-label="Abrir menú" onClick={onToggleMenu}>
            <Image
              src="/brand/logo-mi-credito-mark.png"
              alt=""
              width={160}
              height={158}
              priority
              className={styles.brandMark}
            />
            <span className={styles.mobileBrandName}>Mi Crédito</span>
          </button>
        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuToggle}
          aria-controls="operations-menu"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={onToggleMenu}
        >
          <IconCommon name={isMenuOpen ? 'close' : 'menu'} size={20} />
        </button>
        <div className={styles.mobileProfile}>
          <SidebarProfile compact onCompactClick={onToggleMenu} />
        </div>
      </div>

      <nav
        id="operations-menu"
        className={isMenuOpen ? `${styles.nav} ${styles.menuOpen}` : styles.nav}
        aria-label="Operación"
      >
        <p className={styles.navLabel}>Operación</p>
        <ul className={styles.navList}>
          {navigationItems.map(item => (
            <li key={item.key}>
              <Link
                href={item.path}
                className={styles.navLink}
                aria-current={isActivePath(item.path) ? 'page' : undefined}
                onClick={onCloseMenu}
              >
                <IconCommon name={item.icon} size={18} />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className={styles.profileWrapper}>
          <SidebarProfile />
        </div>
      </nav>
    </aside>
  );
}

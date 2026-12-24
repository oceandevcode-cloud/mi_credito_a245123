'use client';

import { useCreditApp } from '@/hooks/common/useCreditApp';
import { getInitials } from '@/utils/common/getInitials';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import styles from '@/components/layout/SidebarProfile.module.css';

interface SidebarProfileProps {
  compact?: boolean;
  onCompactClick?: () => void;
}

export function SidebarProfile({ compact = false, onCompactClick }: SidebarProfileProps) {
  const { role } = useCreditApp();
  const router = useRouter();
  const [employeeName, setEmployeeName] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEmployeeName() {
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user) return;

      const { data } = await client
        .from('app_users')
        .select('name')
        .eq('id', user.id)
        .maybeSingle();

      if (active && data?.name) setEmployeeName(data.name);
    }

    void loadEmployeeName();
    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  if (compact) {
    return (
      <button type="button" className={styles.compact} onClick={onCompactClick} aria-label="Abrir menú de usuario">
        <span className={styles.compactCopy}>
          <strong>{employeeName || role.name}</strong>
          <span>{role.name}</span>
        </span>
        <span className={styles.compactAvatar} aria-hidden="true">
          {getInitials(employeeName || role.name)}
        </span>
      </button>
    );
  }

  return (
    <div className={styles.profile}>
      <button type="button" className={styles.signOut} onClick={handleSignOut}>
        <span aria-hidden="true">↪</span>
        Cerrar sesión
      </button>
      <div className={styles.userRow}>
        <span className={styles.avatar} aria-hidden="true">{getInitials(role.name)}</span>
        <div>
          <strong>{role.name}</strong>
          <p className={styles.caption}>{employeeName || role.name}</p>
        </div>
      </div>
    </div>
  );
}

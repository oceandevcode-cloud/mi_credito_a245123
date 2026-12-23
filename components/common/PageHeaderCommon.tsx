import type { ReactNode } from 'react';
import styles from '@/components/common/PageHeaderCommon.module.css';

interface PageHeaderCommonProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeaderCommon({ title, description, actions }: PageHeaderCommonProps) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}

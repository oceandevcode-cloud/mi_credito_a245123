import type { ReactNode } from 'react';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/PanelCommon.module.css';

interface PanelCommonProps {
  children: ReactNode;
  className?: string;
  'aria-label'?: string;
}

export function PanelCommon({ children, className, ...sectionProps }: PanelCommonProps) {
  return (
    <section className={classNames(styles.panel, className)} {...sectionProps}>
      {children}
    </section>
  );
}

interface PanelHeaderCommonProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PanelHeaderCommon({ title, description, action }: PanelHeaderCommonProps) {
  return (
    <div className={styles.header}>
      <div>
        <h2 className={styles.title}>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {action}
    </div>
  );
}

interface PanelBodyCommonProps {
  children: ReactNode;
  className?: string;
}

export function PanelBodyCommon({ children, className }: PanelBodyCommonProps) {
  return <div className={classNames(styles.body, className)}>{children}</div>;
}

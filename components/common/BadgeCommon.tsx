import type { ReactNode } from 'react';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/BadgeCommon.module.css';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeCommonProps {
  tone?: BadgeTone;
  variant?: 'label' | 'dot';
  className?: string;
  title?: string;
  'aria-label'?: string;
  children: ReactNode;
}

export function BadgeCommon({
  tone = 'neutral',
  variant = 'label',
  className,
  title,
  'aria-label': ariaLabel,
  children,
}: BadgeCommonProps) {
  return (
    <span
      className={classNames(styles.badge, styles[tone], variant === 'dot' && styles.dot, className)}
      title={title}
      aria-label={ariaLabel}
    >
      {variant === 'dot' ? <span className={styles.visuallyHidden}>{children}</span> : children}
    </span>
  );
}

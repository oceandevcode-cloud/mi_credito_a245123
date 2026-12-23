import type { ReactNode } from 'react';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/TableCommon.module.css';

interface TableCommonProps {
  label: string;
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  isEmpty?: boolean;
  emptyMessage?: string;
  className?: string;
  scrollable?: boolean;
}

/** Shared data table: horizontal scroll on desktop and labeled cards on mobile. */
export function TableCommon({
  label,
  header,
  children,
  footer,
  isEmpty = false,
  emptyMessage = 'No hay información para mostrar.',
  className,
  scrollable = false,
}: TableCommonProps) {
  return (
    <div className={classNames(className, scrollable && styles.scrollable)}>
      <div
        className={styles.scroll}
        tabIndex={scrollable ? 0 : undefined}
        role={scrollable ? 'region' : undefined}
        aria-label={scrollable ? label : undefined}
      >
        <table className={styles.table} aria-label={label}>
          <thead>{header}</thead>
          <tbody>{children}</tbody>
        </table>
        {isEmpty && <p className={styles.empty}>{emptyMessage}</p>}
      </div>
      {footer && <p className={styles.footer}>{footer}</p>}
    </div>
  );
}

import type { FormHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/FormCommon.module.css';

interface FormCommonProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'children'> {
  children: ReactNode;
}

export function FormCommon({ children, className, ...formProps }: FormCommonProps) {
  return (
    <form className={classNames(styles.form, className)} {...formProps}>
      {children}
    </form>
  );
}

export function FormSectionCommon({ children, className, ...sectionProps }: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return (
    <section className={classNames(styles.section, className)} {...sectionProps}>
      {children}
    </section>
  );
}

export function FormSectionTitleCommon({ children }: { children: ReactNode }) {
  return <h2 className={styles.sectionTitle}>{children}</h2>;
}

interface FormGridCommonProps {
  children: ReactNode;
  /** Column count on wide screens: 2 (default), 6 for 1/3-based spans, or 12 for fine spans. */
  columns?: 2 | 6 | 12;
  className?: string;
}

export function FormGridCommon({ children, columns = 2, className }: FormGridCommonProps) {
  return (
    <div
      className={classNames(
        styles.grid,
        columns === 6 && styles.gridSix,
        columns === 12 && styles.gridTwelve,
        className,
      )}
    >
      {children}
    </div>
  );
}

export function FormNoteCommon({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

export function FormActionsCommon({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={classNames(styles.actions, className)}>{children}</div>;
}

import { useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import { IconCommon } from '@/components/common/IconCommon';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/TextFieldCommon.module.css';

interface SelectFieldCommonProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: string;
  /** Inline error message. When present, the hint is replaced and the select is marked invalid. */
  error?: string;
  children: ReactNode;
}

export function SelectFieldCommon({
  label,
  hint,
  error,
  id,
  className,
  children,
  'aria-describedby': describedBy,
  ...selectProps
}: SelectFieldCommonProps) {
  const generatedId = useId();
  const selectId = id ?? selectProps.name ?? generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;
  const description = [describedBy, error ? errorId : hint ? hintId : null].filter(Boolean).join(' ');

  return (
    <label className={styles.field} htmlFor={selectId}>
      <span className={styles.label}>{label}</span>
      <select
        id={selectId}
        className={classNames(styles.input, className)}
        {...selectProps}
        aria-invalid={error ? true : undefined}
        aria-describedby={description || undefined}
      >
        {children}
      </select>
      {error ? (
        <span id={errorId} className={styles.error} role="alert">
          <IconCommon name="alert" size={14} className={styles.errorIcon} />
          <span>{error}</span>
        </span>
      ) : hint ? (
        <span id={hintId} className={styles.hint}>{hint}</span>
      ) : null}
    </label>
  );
}

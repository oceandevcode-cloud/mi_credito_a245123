import { useId, type InputHTMLAttributes } from 'react';
import { IconCommon } from '@/components/common/IconCommon';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/TextFieldCommon.module.css';

interface TextFieldCommonProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  /** Inline error message. When present, the hint is replaced and the input is marked invalid. */
  error?: string;
}

export function TextFieldCommon({
  label,
  hint,
  error,
  id,
  className,
  'aria-describedby': describedBy,
  ...inputProps
}: TextFieldCommonProps) {
  const generatedId = useId();
  const inputId = id ?? inputProps.name ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const description = [describedBy, error ? errorId : hint ? hintId : null].filter(Boolean).join(' ');

  return (
    <label className={styles.field} htmlFor={inputId}>
      <span className={styles.label}>{label}</span>
      <input
        id={inputId}
        className={classNames(styles.input, className)}
        {...inputProps}
        aria-invalid={error ? true : undefined}
        aria-describedby={description || undefined}
      />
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

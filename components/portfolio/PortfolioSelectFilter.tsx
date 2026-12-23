'use client';

import { useRef, type ReactNode } from 'react';
import { classNames } from '@/utils/common/classNames';
import { IconCommon } from '@/components/common/IconCommon';
import styles from '@/components/portfolio/PortfolioSelectFilter.module.css';

interface PortfolioSelectFilterProps {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  children: ReactNode;
}

export function PortfolioSelectFilter({ name, label, value, onChange, className, children }: PortfolioSelectFilterProps) {
  const selectRef = useRef<HTMLSelectElement>(null);

  return (
    <div className={classNames(styles.filter, className)} data-selected={Boolean(value)}>
      <select
        ref={selectRef}
        className={styles.select}
        name={name}
        aria-label={label}
        value={value}
        onChange={event => onChange(event.target.value)}
      >
        <option value="" disabled hidden>{label}</option>
        {children}
      </select>
      {value ? (
        <button
          type="button"
          className={styles.clear}
          aria-label={`Quitar filtro de ${label.toLowerCase()}`}
          onClick={() => {
            onChange('');
            selectRef.current?.focus();
          }}
        >
          <IconCommon name="close" size={16} />
        </button>
      ) : <IconCommon name="chevronDown" className={styles.chevron} size={14} />}
    </div>
  );
}

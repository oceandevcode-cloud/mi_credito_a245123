import { IconCommon } from '@/components/common/IconCommon';
import { classNames } from '@/utils/common/classNames';
import styles from '@/components/common/SearchFieldCommon.module.css';

interface SearchFieldCommonProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SearchFieldCommon({ label, placeholder, value, onChange, className }: SearchFieldCommonProps) {
  return (
    <label className={classNames(styles.search, className)}>
      <IconCommon name="search" size={17} />
      <input
        type="search"
        className={styles.input}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={event => onChange(event.target.value)}
        autoComplete="off"
        spellCheck={false}
      />
    </label>
  );
}

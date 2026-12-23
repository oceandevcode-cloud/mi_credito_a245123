import type { ButtonHTMLAttributes } from 'react';
import type { IconName } from '@/types/icon';
import { classNames } from '@/utils/common/classNames';
import { IconCommon } from '@/components/common/IconCommon';
import styles from '@/components/common/ButtonCommon.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'small' | 'default' | 'large';

interface ButtonCommonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: 'start' | 'end';
}

export function ButtonCommon({
  variant = 'secondary',
  size = 'default',
  icon,
  iconPosition = 'start',
  className,
  children,
  type = 'button',
  ...buttonProps
}: ButtonCommonProps) {
  const iconSize = size === 'small' ? 15 : size === 'large' ? 18 : 17;
  const iconElement = icon ? <IconCommon name={icon} size={iconSize} className={styles.icon} /> : null;

  return (
    <button
      type={type}
      className={classNames(
        styles.button,
        styles[variant],
        size === 'small' && styles.small,
        size === 'large' && styles.large,
        className,
      )}
      {...buttonProps}
    >
      {iconPosition === 'start' && iconElement}
      {children}
      {iconPosition === 'end' && iconElement}
    </button>
  );
}

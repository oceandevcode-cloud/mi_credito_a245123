import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ButtonSize, ButtonVariant } from '@/components/common/ButtonCommon';
import type { IconName } from '@/types/icon';
import { classNames } from '@/utils/common/classNames';
import { IconCommon } from '@/components/common/IconCommon';
import styles from '@/components/common/ButtonCommon.module.css';

interface ButtonLinkCommonProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: 'start' | 'end';
  className?: string;
  'aria-label'?: string;
  title?: string;
  children: ReactNode;
}

export function ButtonLinkCommon({
  href,
  variant = 'secondary',
  size = 'default',
  icon,
  iconPosition = 'start',
  className,
  children,
  ...linkProps
}: ButtonLinkCommonProps) {
  const iconSize = size === 'small' ? 15 : size === 'large' ? 18 : 17;
  const iconElement = icon ? <IconCommon name={icon} size={iconSize} className={styles.icon} /> : null;

  return (
    <Link
      href={href}
      className={classNames(
        styles.button,
        styles[variant],
        size === 'small' && styles.small,
        size === 'large' && styles.large,
        className,
      )}
      {...linkProps}
    >
      {iconElement && iconPosition === 'start' && iconElement}
      {children}
      {iconElement && iconPosition === 'end' && iconElement}
    </Link>
  );
}

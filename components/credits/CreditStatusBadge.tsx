import { BadgeCommon, type BadgeTone } from '@/components/common/BadgeCommon';
import { STATUS_LABELS } from '@/constants/credits/creditStatus';
import type { CreditStatus } from '@/types/credit';

const STATUS_TONES: Record<CreditStatus, BadgeTone> = {
  healthy: 'success',
  overdue: 'danger',
  settled: 'info',
};

interface CreditStatusBadgeProps {
  status: CreditStatus;
  variant?: 'label' | 'dot';
  className?: string;
}

export function CreditStatusBadge({ status, variant, className }: CreditStatusBadgeProps) {
  return <BadgeCommon tone={STATUS_TONES[status]} variant={variant} className={className}>{STATUS_LABELS[status]}</BadgeCommon>;
}

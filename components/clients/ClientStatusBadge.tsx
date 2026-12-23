import { BadgeCommon, type BadgeTone } from '@/components/common/BadgeCommon';
import { CLIENT_STATUS_LABELS, getClientStatus, type ClientStatus } from '@/constants/clients/clientStatus';
import type { Credit } from '@/types/credit';

const STATUS_TONES: Record<ClientStatus, BadgeTone> = {
  active: 'info',
  pending: 'warning',
  settled: 'success',
};

interface ClientStatusBadgeProps {
  credit: Credit;
}

export function ClientStatusBadge({ credit }: ClientStatusBadgeProps) {
  const status = getClientStatus(credit);
  return <BadgeCommon tone={STATUS_TONES[status]}>{CLIENT_STATUS_LABELS[status]}</BadgeCommon>;
}

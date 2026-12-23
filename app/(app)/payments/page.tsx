import type { Metadata } from 'next';
import { PaymentsView } from '@/components/payments/PaymentsView';

export const metadata: Metadata = {
  title: 'Movimientos',
};

export default function PaymentsPage() {
  return <PaymentsView />;
}

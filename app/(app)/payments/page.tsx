import type { Metadata } from 'next';
import { PaymentsView } from '@/components/payments/PaymentsView';

export const metadata: Metadata = {
  title: 'Aprobación de pagos',
};

export default function PaymentsPage() {
  return <PaymentsView />;
}

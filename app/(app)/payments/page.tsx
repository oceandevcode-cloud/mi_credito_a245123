import type { Metadata } from 'next';
import { PaymentsView } from '@/components/payments/PaymentsView';
import { getPaymentApplicationsForReview } from '@/lib/data/paymentApplications';

export const metadata: Metadata = {
  title: 'Aprobación de pagos',
};

export default async function PaymentsPage() {
  const initialPaymentApplications = await getPaymentApplicationsForReview();

  return <PaymentsView initialPaymentApplications={initialPaymentApplications} />;
}

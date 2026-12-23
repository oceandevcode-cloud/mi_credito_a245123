import type { Metadata } from 'next';
import { NewPromoterView } from '@/components/promoters/NewPromoterView';

export const metadata: Metadata = {
  title: 'Nuevo ejecutivo',
};

export default function NewPromoterPage() {
  return <NewPromoterView />;
}

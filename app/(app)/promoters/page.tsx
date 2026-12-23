import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PromotersView } from '@/components/promoters/PromotersView';

export const metadata: Metadata = {
  title: 'Ejecutivos',
};

export default function PromotersPage() {
  return (
    <Suspense fallback={null}>
      <PromotersView />
    </Suspense>
  );
}

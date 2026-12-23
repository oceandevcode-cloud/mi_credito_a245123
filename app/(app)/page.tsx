import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PortfolioView } from '@/components/portfolio/PortfolioView';

export const metadata: Metadata = {
  title: 'Cartera',
};

export default function PortfolioPage() {
  return (
    <Suspense fallback={null}>
      <PortfolioView />
    </Suspense>
  );
}

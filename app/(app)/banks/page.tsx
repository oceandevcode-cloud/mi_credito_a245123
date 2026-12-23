import type { Metadata } from 'next';
import { BanksView } from '@/components/banks/BanksView';

export const metadata: Metadata = {
  title: 'Sucursales',
};

export default function BanksPage() {
  return <BanksView />;
}

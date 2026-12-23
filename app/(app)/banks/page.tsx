import type { Metadata } from 'next';
import { BanksView } from '@/components/banks/BanksView';

export const metadata: Metadata = {
  title: 'Bancos',
};

export default function BanksPage() {
  return <BanksView />;
}

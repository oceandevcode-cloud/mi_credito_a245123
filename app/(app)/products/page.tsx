import type { Metadata } from 'next';
import { DEMO_CATALOG } from '@/data/demoData';
import { ProductsView } from '@/components/products/ProductsView';

export const metadata: Metadata = {
  title: 'Productos',
};

export default function ProductsPage() {
  return <ProductsView products={DEMO_CATALOG.products} holidays={DEMO_CATALOG.holidays} />;
}

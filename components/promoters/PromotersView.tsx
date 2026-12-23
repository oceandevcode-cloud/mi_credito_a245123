'use client';

import { PromotersTable } from '@/components/promoters/PromotersTable';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { usePromoterDirectory } from '@/hooks/promoters/usePromoterDirectory';
import { filterPromoters, getPromoterFilterOptions } from '@/utils/promoters/promoterDirectory';

export function PromotersView() {
  const { promoters } = useCreditApp();
  const { filters, setQuery, setBranch, setProduct } = usePromoterDirectory();
  const visiblePromoters = filterPromoters(promoters, filters);
  const { branches, products } = getPromoterFilterOptions(promoters);

  return (
    <PromotersTable
      promoters={visiblePromoters}
      totalCount={promoters.length}
      searchQuery={filters.query}
      onSearchChange={setQuery}
      branchFilter={filters.branch}
      branches={branches}
      onBranchChange={setBranch}
      productFilter={filters.product}
      products={products}
      onProductChange={setProduct}
    />
  );
}

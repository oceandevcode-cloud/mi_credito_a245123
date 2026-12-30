'use client';

import { ClientsTable, type ClientFilters } from '@/components/clients/ClientsTable';
import { useClientDirectory } from '@/hooks/clients/useClientDirectory';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { buildDirectorySearch, filterDirectoryClients, getDirectoryFilterOptions } from '@/utils/clients/clientDirectory';

export function ClientsView() {
  const { clients, role } = useCreditApp();
  const { filters, setQuery, setStatus, setAdvisor, setBranch, setProduct } = useClientDirectory();

  const isManager = role.scope.type === 'all';
  const visibleClients = filterDirectoryClients(clients, filters, isManager);
  const directorySearch = buildDirectorySearch(filters);
  const filterOptions = getDirectoryFilterOptions(clients);

  const tableFilters: ClientFilters = {
    advisors: filterOptions.advisors,
    branches: filterOptions.branches,
    products: filterOptions.products,
    statusFilter: filters.status,
    advisorFilter: filters.advisor,
    branchFilter: filters.branch,
    productFilter: filters.product,
    onStatusChange: setStatus,
    onAdvisorChange: setAdvisor,
    onBranchChange: setBranch,
    onProductChange: setProduct,
  };

  return (
    <>
      <ClientsTable
        clients={visibleClients}
        totalCount={clients.length}
        searchQuery={filters.query}
        onSearchChange={setQuery}
        managerView={isManager}
        filters={isManager ? tableFilters : undefined}
        directorySearch={directorySearch}
      />
    </>
  );
}

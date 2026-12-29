'use client';

import { ROLE_CODES } from '@/constants/common/roles';
import { ManagerPortfolioSummary } from '@/components/portfolio/ManagerPortfolioSummary';
import { PortfolioTable } from '@/components/portfolio/PortfolioTable';
import { ExecutivePortfolioView } from '@/components/portfolio/ExecutivePortfolioView';
import { usePortfolioFilters } from '@/hooks/portfolio/usePortfolioFilters';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import type { Credit } from '@/types/credit';
import { getCreditStatus, getPartialPaymentAmount, getScheduledEndDate } from '@/utils/credits/credit';
import { summarizePortfolio } from '@/utils/portfolio/summarizePortfolio';

export function PortfolioView() {
  const {
    roleId,
    portfolio,
    banks,
    payments,
    products,
    holidays,
    today,
    openPaymentDialog,
    paymentApplication,
    submitPaymentApplication,
    openPaymentApplicationEditor,
    removePaymentApplicationItem,
  } = useCreditApp();
  const {
    searchQuery, statusFilter, advisorFilter, branchFilter,
    setSearchQuery, setStatusFilter, setAdvisorFilter, setBranchFilter,
  } = usePortfolioFilters();

  const activePortfolio = portfolio.filter(credit => credit.statusCode !== 'settled');
  const summary = summarizePortfolio(activePortfolio, today);
  const isManager = roleId === ROLE_CODES.MANAGER;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleCredits = activePortfolio.filter(credit => {
    const matchesStatus = !statusFilter || getCreditStatus(credit, today) === statusFilter;
    const matchesQuery = `${credit.name} ${credit.id}`.toLowerCase().includes(normalizedQuery);
    const matchesAdvisor = !isManager || !advisorFilter || credit.promoter === advisorFilter;
    const matchesBranch = !isManager || !branchFilter || credit.bank === branchFilter;
    return matchesStatus && matchesQuery && matchesAdvisor && matchesBranch;
  });

  const advisors = Array.from(new Set(activePortfolio.flatMap(credit => credit.promoter ? [credit.promoter] : [])))
    .sort((first, second) => first.localeCompare(second, 'es-MX'));
  const lastPaymentDates = new Map<string, string>();
  for (const payment of payments) {
    const previousDate = lastPaymentDates.get(payment.creditId);
    if (!previousDate || payment.date > previousDate) lastPaymentDates.set(payment.creditId, payment.date);
  }
  const partialPayments = new Map<string, number>();
  const paymentCounts = new Map<string, number>();
  for (const credit of activePortfolio) {
    const partialAmount = getPartialPaymentAmount(credit, payments);
    if (partialAmount > 0) partialPayments.set(credit.id, partialAmount);
  }
  for (const payment of payments) {
    paymentCounts.set(payment.creditId, (paymentCounts.get(payment.creditId) ?? 0) + 1);
  }

  function getEndDate(credit: Credit): string | null {
    const intervalDays = products.find(product => product.name === credit.product)?.intervalDays;
    return getScheduledEndDate(credit, intervalDays, holidays);
  }

  return (
    <>
      {isManager ? (
        <>
          <ManagerPortfolioSummary summary={summary} />
          <PortfolioTable
            credits={visibleCredits}
             totalCount={activePortfolio.length}
            today={today}
            holidays={holidays}
            managerFilters={{
              advisors, banks, advisorFilter, branchFilter, setAdvisorFilter, setBranchFilter,
            }}
            lastPaymentDates={lastPaymentDates}
            partialPayments={partialPayments}
            paymentCounts={paymentCounts}
            getEndDate={getEndDate}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onSearchChange={setSearchQuery}
            onStatusChange={setStatusFilter}
            onCollect={openPaymentDialog}
          />
        </>
      ) : (
        <ExecutivePortfolioView
           credits={activePortfolio}
           summary={summary}
           today={today}
           holidays={holidays}
           searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onCollect={openPaymentDialog}
          paymentApplication={paymentApplication}
          onSubmitApplication={submitPaymentApplication}
          onEditApplicationItem={openPaymentApplicationEditor}
          onRemoveApplicationItem={removePaymentApplicationItem}
        />
      )}
    </>
  );
}

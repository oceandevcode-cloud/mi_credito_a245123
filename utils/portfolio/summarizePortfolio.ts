import type { Credit } from '@/types/credit';
// Pure utils are also executed directly by `node --test`, so values use explicit relative paths.
import { getPendingAmount } from '../credits/credit.ts';

export interface PortfolioSummary {
  totalBalance: number;
  healthyBalance: number;
  overdueBalance: number;
  /** Pending installments that are due today or already overdue. */
  amountDueNow: number;
  dueNowCount: number;
  dueTodayCount: number;
  overdueAmount: number;
  dueTodayAmount: number;
  scheduledAmount: number;
  /** Share of the active balance in each bucket (0–1), used by the collection bar. */
  overdueShare: number;
  dueTodayShare: number;
  scheduledShare: number;
  totalCredits: number;
  healthyCredits: number;
  overdueCredits: number;
  settledCredits: number;
}

export function summarizePortfolio(credits: Credit[], today: string): PortfolioSummary {
  const summary: PortfolioSummary = {
    totalBalance: 0,
    healthyBalance: 0,
    overdueBalance: 0,
    amountDueNow: 0,
    dueNowCount: 0,
    dueTodayCount: 0,
    overdueAmount: 0,
    dueTodayAmount: 0,
    scheduledAmount: 0,
    overdueShare: 0,
    dueTodayShare: 0,
    scheduledShare: 0,
    totalCredits: credits.length,
    healthyCredits: 0,
    overdueCredits: 0,
    settledCredits: 0,
  };

  for (const credit of credits) {
    summary.totalBalance += credit.balance;

    if (credit.balance <= 0) {
      summary.settledCredits += 1;
      continue;
    }

    const pendingAmount = getPendingAmount(credit);
    if (!credit.dueDate || credit.dueDate < today) {
      summary.overdueBalance += credit.balance;
      summary.overdueCredits += 1;
      summary.overdueAmount += pendingAmount;
      summary.dueNowCount += 1;
    } else if (credit.dueDate === today) {
      summary.dueTodayAmount += pendingAmount;
      summary.dueNowCount += 1;
      summary.dueTodayCount += 1;
    } else {
      summary.scheduledAmount += pendingAmount;
    }
  }

  summary.amountDueNow = summary.overdueAmount + summary.dueTodayAmount;
  summary.healthyBalance = summary.totalBalance - summary.overdueBalance;
  summary.healthyCredits = summary.totalCredits - summary.overdueCredits - summary.settledCredits;

  const totalPending = summary.overdueAmount + summary.dueTodayAmount + summary.scheduledAmount;
  if (totalPending > 0) {
    summary.overdueShare = summary.overdueAmount / totalPending;
    summary.dueTodayShare = summary.dueTodayAmount / totalPending;
    summary.scheduledShare = summary.scheduledAmount / totalPending;
  }

  return summary;
}

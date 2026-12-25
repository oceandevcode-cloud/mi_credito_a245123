'use client';

import { createContext } from 'react';
import type {
  Credit,
  CreditProduct,
  Payment,
  PaymentApplication,
  PaymentApplicationItem,
  PaymentInput,
  Promoter,
  PromoterDraft,
} from '@/types/credit';
import type { Role, RoleId } from '@/types/roles';

export interface Notice {
  message: string;
  tone: 'success' | 'error';
}

export interface CreditAppContextValue {
  roleId: RoleId;
  role: Role;
  employeeNumber: string | null;
  today: string;
  products: CreditProduct[];
  banks: string[];
  holidays: string[];
  /** Every client in the store, already filtered by the current role scope. */
  clients: Credit[];
  /** Active credits for the current role scope. */
  portfolio: Credit[];
  /** Pending credit requests for the current role scope. */
  requests: Credit[];
  payments: Payment[];
  promoters: Promoter[];
  /** Notice produced on the current pathname; null after navigating away. */
  notice: Notice | null;
  paymentTarget: Credit | null;
  switchRole: (nextRoleId: RoleId) => void;
  createPromoter: (input: PromoterDraft) => boolean;
  activateCreditRequest: (creditId: string) => boolean;
  openPaymentDialog: (credit: Credit) => void;
  openPaymentApplicationEditor: (credit: Credit, item: PaymentApplicationItem) => void;
  closePaymentDialog: () => void;
  cancelPaymentDialog: () => void;
  registerPayment: (input: PaymentInput) => Promise<boolean>;
  paymentEditingItem: PaymentApplicationItem | null;
  paymentApplication: PaymentApplication | null;
  removePaymentApplicationItem: (itemId: string) => Promise<boolean>;
  submitPaymentApplication: () => Promise<boolean>;
}

export const CreditAppContext = createContext<CreditAppContextValue | null>(null);

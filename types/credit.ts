export type CreditStatus = 'healthy' | 'overdue' | 'settled';

export type CreditStatusFilter = Exclude<CreditStatus, 'settled'> | '';

export type PaymentMethod = 'Efectivo' | 'Transferencia';

export interface ClientReference {
  name: string;
  phone: string;
}

export interface Credit {
  id: string;
  name: string;
  phone?: string;
  birthDate?: string;
  curp?: string;
  street?: string;
  houseNumber?: string;
  postalCode?: string;
  neighborhood?: string;
  houseReferences?: string;
  references?: ClientReference[];
  promoter: string | null;
  bank: string | null;
  product: string;
  principal: number;
  installment: number;
  balance: number;
  regularizationAmount?: number;
  term?: number;
  startDate?: string;
  dueDate: string | null;
  pending?: boolean;
  remainingInstallment?: number;
  paymentNumber?: number;
  statusCode?: CreditStatus;
}

export interface CreditProduct {
  name: string;
  terms: number[];
  intervalDays: number;
  ratesPerThousand: number[];
}

export interface Payment {
  id: string;
  creditId: string;
  clientName: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  /** Scheduled due date of the installment this payment covers; used to measure days late. */
  dueDate?: string;
  /** 1-based installment number paid by this movement. */
  installmentNumber?: number;
  /** Advisor snapshot when the payment was registered. */
  advisor?: string | null;
}

export interface Promoter {
  id: string;
  employeeNumber: string;
  name: string;
  birthDate: string;
  curp: string;
  phone: string;
  street: string;
  neighborhood: string;
  municipality: string;
  postalCode: string;
  /** Branch the executive reports to; drives the directory filter. */
  branch: string;
  /** Product the executive mainly places; drives the directory filter. */
  product: string;
}

export interface PromoterDraft {
  employeeNumber?: string;
  name: string;
  birthDate: string;
  curp: string;
  phone: string;
  street: string;
  neighborhood: string;
  municipality: string;
  postalCode: string;
  branch: string;
  product: string;
  password: string;
}

export interface PaymentInput {
  date: string;
  amount: number;
  method: PaymentMethod;
}

export type PaymentApplicationStatus = 'draft' | 'submitted' | 'accepted' | 'rejected';

export interface PaymentApplicationItem {
  id: string;
  applicationId: string;
  creditId: string;
  creditNumber: string;
  amount: number;
  date: string;
}

export interface PaymentApplication {
  id: string;
  status: PaymentApplicationStatus;
  items: PaymentApplicationItem[];
}

export interface PaymentApplicationReviewItem {
  id: string;
  creditNumber: string;
  clientName: string;
  productName: string;
  amount: number;
  date: string;
}

export interface PaymentApplicationReview {
  id: string;
  employeeName: string;
  employeeNumber: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  status: Exclude<PaymentApplicationStatus, 'draft'>;
  items: PaymentApplicationReviewItem[];
}

export interface DemoCatalog {
  banks: string[];
  holidays: string[];
  products: CreditProduct[];
}

import type { Credit, Payment, Promoter } from '@/types/credit';

export interface CreditAppStore {
  clients: Credit[];
  payments: Payment[];
  promoters: Promoter[];
}

export type CreditAppAction =
  | { type: 'credit/activated'; payload: Credit }
  | {
      type: 'payment/registered';
      payload: {
        creditId: string;
        balance: number;
        dueDate: string | null;
        remainingInstallment: number;
        paymentNumber?: number;
        payment: Payment;
      };
    }
  | { type: 'promoter/created'; payload: Promoter };

export const initialCreditAppStore: CreditAppStore = {
  clients: [],
  payments: [],
  promoters: [],
};

/** Pure reducer: due dates, balances and ids are calculated by the caller. */
export function creditAppReducer(state: CreditAppStore, action: CreditAppAction): CreditAppStore {
  switch (action.type) {
    case 'credit/activated':
      return {
        ...state,
        clients: state.clients.map(credit => (credit.id === action.payload.id ? action.payload : credit)),
      };

    case 'payment/registered':
      return {
        ...state,
        clients: state.clients.map(credit =>
          credit.id === action.payload.creditId
            ? {
                ...credit,
                balance: action.payload.balance,
                dueDate: action.payload.dueDate,
                remainingInstallment: action.payload.remainingInstallment,
                paymentNumber: action.payload.paymentNumber,
              }
            : credit,
        ),
        payments: [action.payload.payment, ...state.payments],
      };

    case 'promoter/created':
      return { ...state, promoters: [...state.promoters, action.payload] };

    default:
      return state;
  }
}

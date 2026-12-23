'use client';

import { useContext } from 'react';
import { CreditAppContext, type CreditAppContextValue } from '@/hooks/common/creditAppContext';

export function useCreditApp(): CreditAppContextValue {
  const context = useContext(CreditAppContext);
  if (!context) {
    throw new Error('useCreditApp must be used inside CreditAppProvider.');
  }
  return context;
}

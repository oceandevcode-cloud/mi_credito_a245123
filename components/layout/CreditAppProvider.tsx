'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { DEFAULT_ROLE_ID, ROLE_CODES, ROLES } from '@/constants/common/roles';
import { findSectionKeyByPath, isSectionAllowed } from '@/constants/common/sections';
import { CreditAppContext, type CreditAppContextValue, type Notice } from '@/hooks/common/creditAppContext';
import { creditAppReducer, initialCreditAppStore } from '@/hooks/common/creditAppReducer';
import type { Credit, Payment, PaymentInput, Promoter, PromoterDraft } from '@/types/credit';
import type { RoleId } from '@/types/roles';
import { createClient } from '@/lib/supabase/client';
import { AppLoader } from '@/components/common/AppLoader';
import {
  activateCredit,
  creditsForScope,
  filterByScope,
  getNextPaymentNumber,
  getPendingAmount,
  isBusinessDay,
  nextPaymentDate,
} from '@/utils/credits/credit';
import {
  getFirstPromoterError,
  normalizePromoterDraft,
  validatePromoterForm,
} from '@/utils/promoters/promoterValidation';

interface CreditAppProviderProps {
  children: ReactNode;
}

/**
 * Client-side demo store. It mimics the future server data layer: components
 * read scoped data and call actions instead of touching the store directly.
 */
export function CreditAppProvider({ children }: CreditAppProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [store, dispatch] = useReducer(creditAppReducer, initialCreditAppStore);
  const [roleId, setRoleId] = useState<RoleId>(DEFAULT_ROLE_ID);
  const [noticeState, setNoticeState] = useState<(Notice & { pathname: string }) | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Credit | null>(null);
  const [remoteCredits, setRemoteCredits] = useState<Credit[] | null>(null);
  const [remotePayments, setRemotePayments] = useState<Payment[] | null>(null);
  const [remotePromoters, setRemotePromoters] = useState<Promoter[] | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ name: string; branch: string } | null>(null);
  const [roleResolved, setRoleResolved] = useState(false);
  const [catalog, setCatalog] = useState<{ products: CreditAppContextValue['products']; banks: string[]; holidays: string[] }>({
    products: [],
    banks: [],
    holidays: [],
  });
  const [catalogResolved, setCatalogResolved] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentRole() {
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user) {
        setRoleResolved(true);
        return;
      }

      const { data: appUser, error: appUserError } = await client
        .from('app_users')
        .select('role_id')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled || appUserError || !appUser) {
        if (!cancelled) setRoleResolved(true);
        return;
      }

      const { data: roleRow, error: roleError } = await client
        .from('roles')
        .select('code')
        .eq('id', appUser.role_id)
        .maybeSingle();

      if (cancelled || roleError || !roleRow) {
        if (!cancelled) setRoleResolved(true);
        return;
      }

      if (roleRow.code === ROLE_CODES.MANAGER) {
        setRoleId(ROLE_CODES.MANAGER);
        setCurrentEmployee(null);
        setRoleResolved(true);
        return;
      }

      if (roleRow.code !== ROLE_CODES.EXECUTIVE) {
        setRoleResolved(true);
        return;
      }

      const { data: employee, error: employeeError } = await client
        .from('employees')
        .select('name,branch_id')
        .eq('app_user_id', user.id)
        .eq('active', true)
        .maybeSingle();

      if (cancelled || employeeError || !employee) {
        if (!cancelled) setRoleResolved(true);
        return;
      }

      const { data: branch } = await client
        .from('branches')
        .select('name')
        .eq('id', employee.branch_id)
        .maybeSingle();

      if (cancelled) return;
      setRoleId('promoter');
      setCurrentEmployee({
        name: employee.name,
        branch: branch?.name ?? '',
      });
      setRoleResolved(true);
    }

    void loadCurrentRole();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      const client = createClient();
      const [{ data: products }, { data: terms }, { data: branches }, { data: holidays }] = await Promise.all([
        client.from('products').select('id,name,frequency').eq('active', true).order('name'),
        client.from('product_terms').select('product_id,term_count,interest_per_thousand').eq('active', true),
        client.from('branches').select('name').eq('active', true).order('name'),
        client.from('holidays').select('holiday_date').order('holiday_date'),
      ]);

      if (cancelled) return;

      const termsByProduct = new Map<string, { term_count: number; interest_per_thousand: number }[]>();
      for (const term of terms ?? []) {
        const productTerms = termsByProduct.get(term.product_id) ?? [];
        productTerms.push({
          term_count: Number(term.term_count),
          interest_per_thousand: Number(term.interest_per_thousand),
        });
        termsByProduct.set(term.product_id, productTerms);
      }

      setCatalog({
        products: (products ?? []).map(product => {
          const productTerms = termsByProduct.get(product.id) ?? [];
          return {
            name: product.name,
            terms: productTerms.map(term => term.term_count),
            intervalDays: product.frequency === 'daily' ? 1 : product.frequency === 'weekly' ? 7 : 14,
            ratesPerThousand: productTerms.map(term => term.interest_per_thousand),
          };
        }),
        banks: (branches ?? []).map(branch => branch.name),
        holidays: (holidays ?? []).map(holiday => holiday.holiday_date),
      });
      setCatalogResolved(true);
    }

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPortfolio() {
      const client = createClient();
      const { data, error } = await client
        .from('cartera_general')
        .select('*')
        .order('credit_number');

      if (cancelled || error || !data) {
        if (!cancelled) setRemoteCredits([]);
        return;
      }

      const credits: Credit[] = data.map(row => ({
        id: row.credit_number,
        name: row.client_name,
        promoter: row.employee_name,
        bank: row.branch_name,
        product: row.product_name,
        principal: Number(row.principal ?? 0),
        installment: Number(row.payment_amount ?? 0),
        balance: Number(row.balance ?? 0),
        term: Number(row.term ?? 0),
        startDate: row.disbursed_date ?? undefined,
        dueDate: row.next_payment_expected_date ?? null,
        paymentNumber: Number(row.payments_completed ?? 0),
        remainingInstallment: Number(row.next_payment_amount ?? row.payment_amount ?? 0),
      }));

      setRemoteCredits(credits);

      const { data: paymentRows } = await client
        .from('payments')
        .select('id,credit_id,amount,payment_date')
        .order('payment_date', { ascending: false });
      const creditsById = new Map(credits.map(credit => [credit.id, credit]));
      setRemotePayments((paymentRows ?? []).map(row => {
        const credit = creditsById.get(row.credit_id);
        return {
          id: row.id,
          creditId: row.credit_id,
          clientName: credit?.name ?? '',
          date: row.payment_date,
          amount: Number(row.amount ?? 0),
          method: 'Efectivo' as const,
          advisor: credit?.promoter ?? null,
        };
      }));
    }

    void loadPortfolio();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPromoters() {
      const client = createClient();
      const { data: roleRow, error: roleError } = await client
        .from('roles')
        .select('id')
        .eq('code', ROLE_CODES.EXECUTIVE)
        .maybeSingle();

      if (roleError || !roleRow) {
        if (!cancelled) setRemotePromoters([]);
        return;
      }

      const { data: userRows, error: userError } = await client
        .from('app_users')
        .select('id')
        .eq('role_id', roleRow.id)
        .eq('active', true);

      const userIds = (userRows ?? []).map(row => row.id);
      if (userError || userIds.length === 0) {
        if (!cancelled) setRemotePromoters([]);
        return;
      }

      const { data, error } = await client
        .from('employees')
        .select('id,app_user_id,branch_id,employee_number,name,phone,curp,birth_date')
        .in('app_user_id', userIds)
        .eq('active', true)
        .order('employee_number');

      if (cancelled || error || !data) {
        if (!cancelled) setRemotePromoters([]);
        return;
      }

      const branchIds = Array.from(new Set(data.map(row => row.branch_id).filter(Boolean)));
      const { data: branches } = branchIds.length
        ? await client.from('branches').select('id,name').in('id', branchIds)
        : { data: [] };
      const branchNames = new Map((branches ?? []).map(branch => [branch.id, branch.name]));

      const promoters: Promoter[] = data.map(row => {
        return {
          id: row.employee_number,
          employeeNumber: row.employee_number,
          name: row.name,
          birthDate: row.birth_date ?? '',
          curp: row.curp ?? 'Sin CURP',
          phone: row.phone ?? 'Sin teléfono',
          street: 'Sin domicilio',
          neighborhood: '',
          municipality: '',
          postalCode: '',
          branch: branchNames.get(row.branch_id) ?? 'Sin sucursal',
          product: 'Sin asignar',
        };
      });

      setRemotePromoters(promoters);
    }

    void loadPromoters();
    return () => {
      cancelled = true;
    };
  }, []);

  const role = roleId === 'promoter' && currentEmployee
    ? {
        ...ROLES.promoter,
        scope: {
          type: 'promoter' as const,
          promoterName: currentEmployee.name,
          bank: currentEmployee.branch,
        },
      }
    : ROLES[roleId];
  if (!roleResolved || !remoteCredits || !catalogResolved) {
    return <AppLoader />;
  }
  const sourceCredits = remoteCredits;
  const sourcePromoters = remotePromoters ?? [];
  const { active: portfolio, requests } = creditsForScope(sourceCredits, role.scope);
  const clients = filterByScope(sourceCredits, role.scope);
  const visibleClientIds = new Set(clients.map(client => client.id));
  const payments = (remotePayments ?? []).filter(payment => visibleClientIds.has(payment.creditId));
  const notice = noticeState && noticeState.pathname === pathname ? noticeState : null;

  function showNotice(message: string, tone: Notice['tone'], targetPathname: string = pathname) {
    setNoticeState({ message, tone, pathname: targetPathname });
  }

  function showError(message: string) {
    showNotice(message, 'error');
  }

  function switchRole(nextRoleId: RoleId) {
    if (nextRoleId === roleId) return;

    const nextRole = ROLES[nextRoleId];
    setRoleId(nextRoleId);
    setNoticeState(null);
    setPaymentTarget(null);

    if (!isSectionAllowed(nextRole, findSectionKeyByPath(pathname))) {
      router.push('/');
    }
  }

  function createPromoter(input: PromoterDraft): boolean {
    if (!role.can.createPromoter) {
      showError('No tienes permiso para registrar ejecutivos.');
      return false;
    }

    const errors = validatePromoterForm(input, new Date().toISOString().slice(0, 10));
    const firstError = getFirstPromoterError(errors);
    if (firstError) {
      showError(firstError);
      return false;
    }

    const draft = normalizePromoterDraft(input);
    const promoter: Promoter = {
      id: `PR-${String(store.promoters.length + 1).padStart(3, '0')}`,
      ...draft,
      employeeNumber: `EMP-${String(store.promoters.length + 1).padStart(3, '0')}`,
    };
    dispatch({ type: 'promoter/created', payload: promoter });
    showNotice(`Ejecutivo ${draft.name} registrado correctamente.`, 'success', '/promoters');
    return true;
  }

  function activateCreditRequest(creditId: string): boolean {
    if (!role.can.activateCredits) {
      showError('No tienes permiso para activar créditos.');
      return false;
    }

    const request = sourceCredits.find(credit => credit.id === creditId && credit.pending);
    if (!request) {
      showError('La solicitud ya no está pendiente.');
      return false;
    }

    const productPlan = catalog.products.find(product => product.name === request.product);
    if (!productPlan) {
      showError('No se encontró el producto del crédito.');
      return false;
    }

    const activated = activateCredit(request, new Date().toISOString().slice(0, 10), productPlan.intervalDays, catalog.holidays);
    dispatch({ type: 'credit/activated', payload: activated });
    showNotice(`Crédito ${creditId} activado. Ya se puede cobrar desde la cartera.`, 'success');
    return true;
  }

  function openPaymentDialog(credit: Credit) {
    setPaymentTarget(credit);
    setNoticeState(null);
  }

  function closePaymentDialog() {
    setPaymentTarget(null);
  }

  function cancelPaymentDialog() {
    setNoticeState(null);
    setPaymentTarget(null);
  }

  function registerPayment(input: PaymentInput): boolean {
    if (!paymentTarget) return false;

    if (!isBusinessDay(input.date, catalog.holidays)) {
      showError('Selecciona un día hábil, de lunes a viernes.');
      return false;
    }

    const currentCredit = sourceCredits.find(credit => credit.id === paymentTarget.id) ?? paymentTarget;
    const pendingAmount = getPendingAmount(currentCredit);
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > pendingAmount) {
      showError('Ingresa un importe mayor a cero y hasta el pago moda pendiente.');
      return false;
    }

    const balance = Math.round((currentCredit.balance - amount) * 100) / 100;
    const remainingAmount = Math.round((pendingAmount - amount) * 100) / 100;
    const productPlan = catalog.products.find(product => product.name === currentCredit.product);
    const dueDate =
      remainingAmount === 0 && currentCredit.dueDate
          ? nextPaymentDate(currentCredit.dueDate, productPlan?.intervalDays ?? 1, catalog.holidays)
        : currentCredit.dueDate;

    const installmentNumber =
      currentCredit.paymentNumber ??
      payments.filter(payment => payment.creditId === currentCredit.id).length + 1;
    const payment: Payment = {
      id: `PAY-${String(payments.length + 1).padStart(3, '0')}`,
      creditId: currentCredit.id,
      clientName: currentCredit.name,
      date: input.date,
      dueDate: currentCredit.dueDate ?? undefined,
      installmentNumber,
      advisor: currentCredit.promoter,
      amount,
      method: input.method,
    };

    dispatch({
      type: 'payment/registered',
      payload: {
        creditId: currentCredit.id,
        balance,
        dueDate,
        remainingInstallment: remainingAmount || currentCredit.installment,
        paymentNumber: getNextPaymentNumber(currentCredit, amount),
        payment,
      },
    });
    setPaymentTarget(null);
    showNotice('Pago registrado. El saldo del crédito se actualizó.', 'success');
    return true;
  }

  const contextValue: CreditAppContextValue = {
    roleId,
    role,
    today: new Date().toISOString().slice(0, 10),
    products: catalog.products,
    banks: catalog.banks,
    holidays: catalog.holidays,
    clients,
    portfolio,
    requests,
    payments,
    promoters: sourcePromoters,
    notice,
    paymentTarget,
    switchRole,
    createPromoter,
    activateCreditRequest,
    openPaymentDialog,
    closePaymentDialog,
    cancelPaymentDialog,
    registerPayment,
  };

  return <CreditAppContext value={contextValue}>{children}</CreditAppContext>;
}

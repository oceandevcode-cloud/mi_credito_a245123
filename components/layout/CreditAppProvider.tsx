'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { DEFAULT_ROLE_ID, ROLE_CODES, ROLES } from '@/constants/common/roles';
import { findSectionKeyByPath, isSectionAllowed } from '@/constants/common/sections';
import { DEMO_CATALOG, DEMO_TODAY } from '@/data/demoData';
import { CreditAppContext, type CreditAppContextValue, type Notice } from '@/hooks/common/creditAppContext';
import { creditAppReducer, initialCreditAppStore } from '@/hooks/common/creditAppReducer';
import type { Credit, Payment, PaymentInput, Promoter, PromoterDraft } from '@/types/credit';
import type { RoleId } from '@/types/roles';
import { createClient } from '@/lib/supabase/client';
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
  const [remotePromoters, setRemotePromoters] = useState<Promoter[] | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ name: string; branch: string } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentRole() {
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user) return;

      const { data: appUser, error: appUserError } = await client
        .from('app_users')
        .select('role_id')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled || appUserError || !appUser) return;

      const { data: roleRow, error: roleError } = await client
        .from('roles')
        .select('code')
        .eq('id', appUser.role_id)
        .maybeSingle();

      if (cancelled || roleError || !roleRow) return;

      if (roleRow.code === ROLE_CODES.MANAGER) {
        setRoleId(ROLE_CODES.MANAGER);
        setCurrentEmployee(null);
        return;
      }

      if (roleRow.code !== ROLE_CODES.EXECUTIVE) return;

      const { data: employee, error: employeeError } = await client
        .from('employees')
        .select('name,branch_id')
        .eq('app_user_id', user.id)
        .eq('active', true)
        .maybeSingle();

      if (cancelled || employeeError || !employee) return;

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
    }

    void loadCurrentRole();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPortfolio() {
      const { data, error } = await createClient()
        .from('cartera_general')
        .select('*')
        .order('credit_number');

      if (cancelled || error || !data) return;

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
  const sourceCredits = remoteCredits ?? store.clients;
  const sourcePromoters = remotePromoters ?? store.promoters;
  const { active: portfolio, requests } = creditsForScope(sourceCredits, role.scope);
  const clients = filterByScope(sourceCredits, role.scope);
  const visibleClientIds = new Set(clients.map(client => client.id));
  const payments = store.payments.filter(payment => visibleClientIds.has(payment.creditId));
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

    const errors = validatePromoterForm(input, DEMO_TODAY);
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

    const request = store.clients.find(credit => credit.id === creditId && credit.pending);
    if (!request) {
      showError('La solicitud ya no está pendiente.');
      return false;
    }

    const productPlan = DEMO_CATALOG.products.find(product => product.name === request.product);
    if (!productPlan) {
      showError('No se encontró el producto del crédito.');
      return false;
    }

    const activated = activateCredit(request, DEMO_TODAY, productPlan.intervalDays, DEMO_CATALOG.holidays);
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

    if (!isBusinessDay(input.date, DEMO_CATALOG.holidays)) {
      showError('Selecciona un día hábil, de lunes a viernes.');
      return false;
    }

    const currentCredit = store.clients.find(credit => credit.id === paymentTarget.id) ?? paymentTarget;
    const pendingAmount = getPendingAmount(currentCredit);
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > pendingAmount) {
      showError('Ingresa un importe mayor a cero y hasta el pago moda pendiente.');
      return false;
    }

    const balance = Math.round((currentCredit.balance - amount) * 100) / 100;
    const remainingAmount = Math.round((pendingAmount - amount) * 100) / 100;
    const productPlan = DEMO_CATALOG.products.find(product => product.name === currentCredit.product);
    const dueDate =
      remainingAmount === 0 && currentCredit.dueDate
        ? nextPaymentDate(currentCredit.dueDate, productPlan?.intervalDays ?? 1, DEMO_CATALOG.holidays)
        : currentCredit.dueDate;

    const installmentNumber =
      currentCredit.paymentNumber ??
      store.payments.filter(payment => payment.creditId === currentCredit.id).length + 1;
    const payment: Payment = {
      id: `PAY-${String(store.payments.length + 1).padStart(3, '0')}`,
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
    today: DEMO_TODAY,
    products: DEMO_CATALOG.products,
    banks: DEMO_CATALOG.banks,
    holidays: DEMO_CATALOG.holidays,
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

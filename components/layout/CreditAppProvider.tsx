'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { DEFAULT_ROLE_ID, ROLE_CODES, ROLES } from '@/constants/common/roles';
import { findSectionKeyByPath, isSectionAllowed } from '@/constants/common/sections';
import { CreditAppContext, type CreditAppContextValue, type Notice } from '@/hooks/common/creditAppContext';
import { creditAppReducer, initialCreditAppStore } from '@/hooks/common/creditAppReducer';
import type {
  Credit,
  Payment,
  PaymentApplication,
  PaymentApplicationItem,
  PaymentInput,
  Promoter,
  PromoterDraft,
} from '@/types/credit';
import type { RoleId } from '@/types/roles';
import { createClient } from '@/lib/supabase/client';
import { AppLoader } from '@/components/common/AppLoader';
import {
  activateCredit,
  creditsForScope,
  filterByScope,
  getPendingAmount,
  isBusinessDay,
} from '@/utils/credits/credit';
import {
  getFirstPromoterError,
  normalizePromoterDraft,
  validatePromoterForm,
} from '@/utils/promoters/promoterValidation';
import {
  loadLocalPaymentApplication,
  removeLocalPaymentApplication,
  saveLocalPaymentApplication,
} from '@/utils/storage/paymentApplicationDb';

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
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string; name: string; employeeNumber: string; branch: string } | null>(null);
  const [paymentEditingItem, setPaymentEditingItem] = useState<PaymentApplicationItem | null>(null);
  const [paymentApplication, setPaymentApplication] = useState<PaymentApplication | null>(null);
  const [paymentApplicationResolved, setPaymentApplicationResolved] = useState(false);
  const [roleResolved, setRoleResolved] = useState(false);
  const [catalog, setCatalog] = useState<{ products: CreditAppContextValue['products']; banks: string[]; holidays: string[] }>({
    products: [],
    banks: [],
    holidays: [],
  });
  const [catalogResolved, setCatalogResolved] = useState(false);

  useEffect(() => {
    if (!noticeState) return;
    const timeout = window.setTimeout(() => setNoticeState(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [noticeState]);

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
        .select('id,name,employee_number,branch_id')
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
      setPaymentApplicationResolved(false);
      setCurrentEmployee({
        id: employee.id,
        name: employee.name,
        employeeNumber: employee.employee_number,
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

    async function loadPaymentApplication() {
      if (!currentEmployee?.id) {
        setPaymentApplication(null);
        setPaymentApplicationResolved(true);
        return;
      }

      setPaymentApplicationResolved(false);
      const localDraft = await loadLocalPaymentApplication(currentEmployee.id);
      if (localDraft?.status === 'draft' && localDraft.items.length > 0) {
        if (!cancelled) {
          setPaymentApplication(localDraft);
          setPaymentApplicationResolved(true);
        }
        return;
      }

      const client = createClient();
      const { data: application } = await client
        .from('payment_applications')
        .select('id,status')
        .eq('employee_id', currentEmployee.id)
        .in('status', ['submitted', 'accepted', 'rejected'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;
      if (application?.status === 'accepted') {
        setPaymentApplication(null);
        setPaymentApplicationResolved(true);
        return;
      }

      if (!application) {
        setPaymentApplication(null);
        setPaymentApplicationResolved(true);
        return;
      }

      const { data: items } = await client
        .from('payment_application_items')
        .select('id,application_id,credit_id,amount,payment_date')
        .eq('application_id', application.id)
        .order('created_at');

      if (cancelled) return;
      const creditIds = (items ?? []).map(item => item.credit_id);
      const { data: creditRows } = creditIds.length > 0
        ? await client.from('credits').select('id,credit_number').in('id', creditIds)
        : { data: [] };
      const creditNumbers = new Map((creditRows ?? []).map(credit => [credit.id, credit.credit_number]));

      setPaymentApplication({
        id: application.id,
        // A rejected application is returned to the executive as an editable
        // draft. The rejected record remains in Supabase as history.
        status: application.status === 'rejected' ? 'draft' : application.status,
        items: (items ?? []).map(item => ({
          id: item.id,
          applicationId: item.application_id,
          creditId: item.credit_id,
          creditNumber: creditNumbers.get(item.credit_id) ?? '',
          amount: Number(item.amount),
          date: item.payment_date,
        })),
      });
      setPaymentApplicationResolved(true);
    }

    void loadPaymentApplication();
    return () => {
      cancelled = true;
    };
  }, [currentEmployee?.id]);

  useEffect(() => {
    if (!currentEmployee?.id || !paymentApplicationResolved) return;

    if (paymentApplication?.status === 'draft' && paymentApplication.items.length > 0) {
      void saveLocalPaymentApplication(currentEmployee.id, paymentApplication);
    } else {
      void removeLocalPaymentApplication(currentEmployee.id);
    }
  }, [currentEmployee?.id, paymentApplication, paymentApplicationResolved]);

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
        regularizationAmount: Number(row.regularization_amount ?? 0),
        term: Number(row.term ?? 0),
        startDate: row.disbursed_date ?? undefined,
        dueDate: row.next_payment_expected_date ?? null,
        paymentNumber: Number(row.payments_completed ?? 0),
        remainingInstallment: Number(row.next_payment_amount ?? row.payment_amount ?? 0),
        statusCode: row.status_code,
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
  if (!roleResolved || !remoteCredits || !catalogResolved || !paymentApplicationResolved) {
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
    setPaymentEditingItem(null);
    setPaymentTarget(credit);
    setNoticeState(null);
  }

  function openPaymentApplicationEditor(credit: Credit, item: PaymentApplicationItem) {
    setPaymentEditingItem(item);
    setPaymentTarget(credit);
    setNoticeState(null);
  }

  function closePaymentDialog() {
    setPaymentEditingItem(null);
    setPaymentTarget(null);
  }

  function cancelPaymentDialog() {
    setNoticeState(null);
    setPaymentEditingItem(null);
    setPaymentTarget(null);
  }

  async function registerPayment(input: PaymentInput): Promise<boolean> {
    if (!paymentTarget) return false;

    if (!isBusinessDay(input.date, catalog.holidays)) {
      showError('Selecciona un día hábil, de lunes a viernes.');
      return false;
    }

    const currentCredit = sourceCredits.find(credit => credit.id === paymentTarget.id) ?? paymentTarget;
    const pendingAmount = getPendingAmount(currentCredit);
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount < 1 || amount > currentCredit.balance) {
      showError('Ingresa un importe mínimo de $1 y no mayor a la cartera pendiente.');
      return false;
    }

    if (!currentEmployee?.id) {
      showError('No se encontró el ejecutivo que registra la aplicación.');
      return false;
    }

    if (paymentApplication?.status === 'submitted') {
      showError('Ya existe una aplicación enviada al gerente. Espera su revisión.');
      return false;
    }

    const existingItem = paymentEditingItem
      ?? paymentApplication?.items.find(item => item.creditNumber === currentCredit.id)
      ?? null;

    if (existingItem) {
      setPaymentApplication(previous => previous ? {
        ...previous,
        items: previous.items.map(item => (
          item.id === existingItem.id ? { ...item, amount } : item
        )),
      } : previous);
      setPaymentEditingItem(null);
      setPaymentTarget(null);
      setNoticeState(null);
      return true;
    }

    const applicationId = paymentApplication?.id ?? (
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `local-${Date.now()}`
    );
    const newItem: PaymentApplicationItem = {
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `local-item-${Date.now()}`,
      applicationId,
      creditId: currentCredit.id,
      creditNumber: currentCredit.id,
      amount,
      date: input.date,
    };

    setPaymentApplication(previous => previous ? {
      ...previous,
      items: [...previous.items, newItem],
    } : {
      id: applicationId,
      status: 'draft',
      items: [newItem],
    });
    setPaymentTarget(null);
    setNoticeState(null);
    return true;
  }

  async function removePaymentApplicationItem(itemId: string): Promise<boolean> {
    if (!paymentApplication || paymentApplication.status !== 'draft') {
      showError('La aplicación ya fue enviada al gerente.');
      return false;
    }

    setPaymentApplication(previous => previous ? {
      ...previous,
      items: previous.items.filter(item => item.id !== itemId),
    } : previous);
    setNoticeState(null);
    return true;
  }

  async function submitPaymentApplication(): Promise<boolean> {
    if (!paymentApplication || paymentApplication.items.length === 0) {
      showError('Agrega al menos un pago antes de enviar la aplicación.');
      return false;
    }

    if (paymentApplication.status === 'submitted') {
      showError('La aplicación ya fue enviada al gerente.');
      return false;
    }

    const client = createClient();
    const { data: application, error: applicationError } = await client
      .from('payment_applications')
      .insert({
        employee_id: currentEmployee?.id,
        status: 'draft',
      })
      .select('id')
      .single();

    if (applicationError || !application) {
      showError('No fue posible crear la aplicación de pagos.');
      return false;
    }

    const creditNumbers = paymentApplication.items.map(item => item.creditNumber);
    const { data: creditRows, error: creditsError } = await client
      .from('credits')
      .select('id,credit_number')
      .in('credit_number', creditNumbers);

    const creditIds = new Map((creditRows ?? []).map(credit => [credit.credit_number, credit.id]));
    if (creditsError || creditIds.size !== creditNumbers.length) {
      await client.from('payment_applications').delete().eq('id', application.id);
      showError('No se encontraron todos los créditos de la aplicación.');
      return false;
    }

    const { error: itemsError } = await client
      .from('payment_application_items')
      .insert(paymentApplication.items.map(item => ({
        application_id: application.id,
        credit_id: creditIds.get(item.creditNumber),
        amount: item.amount,
        payment_date: item.date,
      })));

    if (itemsError) {
      await client.from('payment_applications').delete().eq('id', application.id);
      showError('No fue posible guardar los pagos de la aplicación.');
      return false;
    }

    const { error: submitError } = await client
      .from('payment_applications')
      .update({
        status: 'submitted',
        submitted_at: new Date().toISOString(),
      })
      .eq('id', application.id)
      .eq('status', 'draft');

    if (submitError) {
      showError('No fue posible enviar la aplicación al gerente.');
      return false;
    }

    setPaymentApplication(previous => previous ? {
      ...previous,
      id: application.id,
      status: 'submitted',
    } : previous);
    showNotice('Aplicación de pagos enviada al gerente.', 'success');
    return true;
  }

  const contextValue: CreditAppContextValue = {
    roleId,
    role,
    employeeNumber: currentEmployee?.employeeNumber ?? null,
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
    paymentEditingItem,
    paymentApplication,
    switchRole,
    createPromoter,
    activateCreditRequest,
    openPaymentDialog,
    openPaymentApplicationEditor,
    closePaymentDialog,
    cancelPaymentDialog,
    registerPayment,
    removePaymentApplicationItem,
    submitPaymentApplication,
  };

  return <CreditAppContext value={contextValue}>{children}</CreditAppContext>;
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatMediumDate } from '@/utils/common/formatDate';
import { createClient } from '@/lib/supabase/client';
import styles from '@/components/payments/ManagerPaymentApplications.module.css';

interface ApplicationItem {
  id: string;
  creditNumber: string;
  clientName: string;
  productName: string;
  amount: number;
  date: string;
}

interface PaymentApplicationRow {
  id: string;
  employeeName: string;
  submittedAt: string | null;
  status: 'submitted' | 'accepted' | 'rejected';
  items: ApplicationItem[];
}

export function ManagerPaymentApplications() {
  const [applications, setApplications] = useState<PaymentApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [query, setQuery] = useState('');

  async function loadApplications() {
    setLoading(true);
    const client = createClient();
    const { data: applicationRows } = await client
      .from('payment_applications')
      .select('id,employee_id,submitted_at,status')
      .in('status', ['submitted', 'accepted', 'rejected'])
      .order('submitted_at', { ascending: true });

    const rows = applicationRows ?? [];
    if (rows.length === 0) {
      setApplications([]);
      setLoading(false);
      return;
    }

    const applicationIds = rows.map(row => row.id);
    const employeeIds = rows.map(row => row.employee_id);
    const { data: items } = await client
      .from('payment_application_items')
      .select('id,application_id,credit_id,amount,payment_date')
      .in('application_id', applicationIds)
      .order('created_at');
    const creditIds = (items ?? []).map(item => item.credit_id);
    const [{ data: employees }, { data: creditRows }] = await Promise.all([
      client.from('employees').select('id,name').in('id', employeeIds),
      client.from('credits').select('id,credit_number').in('id', creditIds),
    ]);
    const creditNumbers = new Map((creditRows ?? []).map(credit => [credit.id, credit.credit_number]));
    const numbers = Array.from(creditNumbers.values());
    const { data: portfolioRows } = numbers.length > 0
      ? await client.from('cartera_general').select('credit_number,client_name,product_name').in('credit_number', numbers)
      : { data: [] };
    const portfolioByNumber = new Map((portfolioRows ?? []).map(credit => [credit.credit_number, credit]));
    const employeeNames = new Map((employees ?? []).map(employee => [employee.id, employee.name]));
    const itemsByApplication = new Map<string, ApplicationItem[]>();

    for (const item of items ?? []) {
      const creditNumber = creditNumbers.get(item.credit_id) ?? '';
      const portfolio = portfolioByNumber.get(creditNumber);
      const applicationItem: ApplicationItem = {
        id: item.id,
        creditNumber,
        clientName: portfolio?.client_name ?? creditNumber,
        productName: portfolio?.product_name ?? 'Crédito',
        amount: Number(item.amount),
        date: item.payment_date,
      };
      const current = itemsByApplication.get(item.application_id) ?? [];
      current.push(applicationItem);
      itemsByApplication.set(item.application_id, current);
    }

    setApplications(rows.map(row => ({
      id: row.id,
      employeeName: employeeNames.get(row.employee_id) ?? 'Ejecutivo',
      submittedAt: row.submitted_at,
      status: row.status,
      items: itemsByApplication.get(row.id) ?? [],
    })));
    setLoading(false);
  }

  useEffect(() => {
    void loadApplications();
  }, []);

  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return applications.filter(application => {
      if (tab === 'pending' && application.status !== 'submitted') return false;
      if (tab === 'history' && application.status === 'submitted') return false;
      if (!normalizedQuery) return true;
      return `${application.employeeName} ${application.items.map(item => `${item.clientName} ${item.creditNumber}`).join(' ')}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [applications, query, tab]);

  const pendingCount = applications.filter(application => application.status === 'submitted').length;

  async function reviewApplication(applicationId: string, status: 'accepted' | 'rejected') {
    setBusyId(applicationId);
    const client = createClient();
    const result = status === 'accepted'
      ? await client.rpc('approve_payment_application', { p_application_id: applicationId })
      : await client
        .from('payment_applications')
        .update({
          status,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', applicationId)
        .eq('status', 'submitted');

    if (!result.error) {
      setApplications(previous => previous.filter(application => application.id !== applicationId));
    }
    setBusyId(null);
  }

  return (
    <section className={styles.section} aria-labelledby="payment-approval-title">
      <div className={styles.breadcrumb}>Operación <span>/</span> Pagos</div>
      <div className={styles.sectionHeader}>
        <div>
          <h1 id="payment-approval-title">Gestión de pagos</h1>
          <p>Control y autorización de la cobranza.</p>
        </div>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Gestión de pagos">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending'}
          className={tab === 'pending' ? styles.activeTab : undefined}
          onClick={() => setTab('pending')}
        >
          Por autorizar <span>{pendingCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={tab === 'history' ? styles.activeTab : undefined}
          onClick={() => setTab('history')}
        >
          Historial de pagos
        </button>
      </div>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <IconCommon name="search" size={17} />
          <span className={styles.visuallyHidden}>Buscar ejecutivo o cliente</span>
          <input
            type="search"
            placeholder="Buscar ejecutivo o cliente"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </label>
        <time dateTime={new Date().toISOString().slice(0, 10)}>
          {formatMediumDate(new Date().toISOString().slice(0, 10))}
        </time>
      </div>

      {loading && <p className={styles.empty}>Cargando aplicaciones…</p>}
      {!loading && visibleApplications.length === 0 && (
        <div className={styles.empty}>
          <IconCommon name="checkCircle" size={24} />
          <span>
            {tab === 'pending'
              ? 'No hay solicitudes pendientes de aprobación.'
              : 'No hay pagos en el historial.'}
          </span>
        </div>
      )}
      <div className={styles.list}>
        {visibleApplications.map(application => {
          const total = application.items.reduce((sum, item) => sum + item.amount, 0);
          return (
            <article className={styles.card} key={application.id}>
              <header className={styles.cardHeader}>
                <div>
                  <strong>{application.employeeName}</strong>
                  <span>
                    Enviada {application.submittedAt ? formatMediumDate(application.submittedAt.slice(0, 10)) : 'hoy'}
                  </span>
                </div>
                <div className={styles.total}>
                  {application.status !== 'submitted' && (
                    <span className={application.status === 'accepted' ? styles.approved : styles.rejected}>
                      {application.status === 'accepted' ? 'Aprobada' : 'Rechazada'}
                    </span>
                  )}
                  <small>Total</small>
                  <strong>{formatCurrency(total)}</strong>
                </div>
              </header>
              <div className={styles.items}>
                {application.items.map(item => (
                  <div className={styles.item} key={item.id}>
                    <div>
                      <strong>{item.clientName}</strong>
                      <span>{item.creditNumber} · {item.productName}</span>
                    </div>
                    <div>
                      <time dateTime={item.date}>{formatMediumDate(item.date)}</time>
                      <strong>{formatCurrency(item.amount)}</strong>
                    </div>
                  </div>
                ))}
              </div>
              {application.status === 'submitted' && (
                <div className={styles.actions}>
                  <ButtonCommon
                    type="button"
                    variant="ghost"
                    disabled={busyId === application.id}
                    onClick={() => void reviewApplication(application.id, 'rejected')}
                  >
                    Rechazar
                  </ButtonCommon>
                  <ButtonCommon
                    type="button"
                    variant="primary"
                    disabled={busyId === application.id}
                    onClick={() => void reviewApplication(application.id, 'accepted')}
                  >
                    Aprobar pagos
                  </ButtonCommon>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

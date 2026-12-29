'use client';

import { useEffect, useMemo, useState } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatMediumDate } from '@/utils/common/formatDate';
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
  employeeNumber: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  status: 'submitted' | 'accepted' | 'rejected';
  items: ApplicationItem[];
}

type ApplicationTab = 'pending' | 'history';

export function ManagerPaymentApplications() {
  const [applications, setApplications] = useState<PaymentApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<ApplicationTab>('pending');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function loadApplications() {
    setLoading(true);
    const client = createClient();
    const { data: applicationRows } = await client
      .from('payment_applications')
      .select('id,employee_id,submitted_at,reviewed_at,status')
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
      client.from('employees').select('id,name,employee_number').in('id', employeeIds),
      client.from('credits').select('id,credit_number').in('id', creditIds),
    ]);
    const creditNumbers = new Map((creditRows ?? []).map(credit => [credit.id, credit.credit_number]));
    const numbers = Array.from(creditNumbers.values());
    const { data: portfolioRows } = numbers.length > 0
      ? await client
        .from('cartera_general')
        .select('credit_number,client_name,product_name')
        .in('credit_number', numbers)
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

    const nextApplications = rows.map(row => ({
      id: row.id,
      employeeName: employeeNames.get(row.employee_id) ?? 'Ejecutivo',
      employeeNumber: employees?.find(employee => employee.id === row.employee_id)?.employee_number ?? '',
      submittedAt: row.submitted_at,
      reviewedAt: row.reviewed_at,
      status: row.status as PaymentApplicationRow['status'],
      items: itemsByApplication.get(row.id) ?? [],
    }));
    setApplications(nextApplications);
    setSelectedId(current => current ?? nextApplications.find(item => item.status === 'submitted')?.id ?? nextApplications[0]?.id ?? null);
    setLoading(false);
  }

  useEffect(() => {
    void loadApplications();
  }, []);

  const pendingApplications = useMemo(
    () => applications.filter(application => application.status === 'submitted'),
    [applications],
  );
  const historyApplications = useMemo(
    () => applications
      .filter(application => application.status !== 'submitted')
      .sort((first, second) => {
        const firstReviewedAt = Date.parse(first.reviewedAt ?? first.submittedAt ?? '');
        const secondReviewedAt = Date.parse(second.reviewedAt ?? second.submittedAt ?? '');
        const firstTime = Number.isFinite(firstReviewedAt) ? firstReviewedAt : 0;
        const secondTime = Number.isFinite(secondReviewedAt) ? secondReviewedAt : 0;
        return secondTime - firstTime;
      }),
    [applications],
  );
  const visibleApplications = tab === 'pending' ? pendingApplications : historyApplications;
  const selectedApplication = visibleApplications.find(application => application.id === selectedId)
    ?? visibleApplications[0]
    ?? null;
  const pendingTotal = pendingApplications.reduce(
    (total, application) => total + application.items.reduce((sum, item) => sum + item.amount, 0),
    0,
  );
  const today = new Date().toISOString().slice(0, 10);
  const selectedTotal = selectedApplication?.items.reduce((sum, item) => sum + item.amount, 0) ?? 0;

  async function reviewApplication(status: 'accepted' | 'rejected') {
    if (!selectedApplication) return;
    setBusyId(selectedApplication.id);
    const client = createClient();
    const reviewedAt = new Date().toISOString();
    const result = status === 'accepted'
      ? await client.rpc('approve_payment_application', { p_application_id: selectedApplication.id })
      : await client
        .from('payment_applications')
        .update({ status, reviewed_at: reviewedAt })
        .eq('id', selectedApplication.id)
        .eq('status', 'submitted');

    if (!result.error) {
      const remaining = pendingApplications.filter(item => item.id !== selectedApplication.id);
      setApplications(previous => previous.map(application => (
        application.id === selectedApplication.id
          ? { ...application, status, reviewedAt }
          : application
      )));
      setSelectedId(remaining[0]?.id ?? null);
    }
    setBusyId(null);
  }

  return (
    <section className={styles.section} aria-labelledby="payment-approval-title">
      <header className={styles.pageHeader}>
        <h1>Cobranza</h1>
        <div className={styles.pendingSummary}>
          <span>Total pendiente</span>
          <strong>{formatCurrency(pendingTotal)}</strong>
        </div>
      </header>

      <div className={styles.topBar}>
      <div className={styles.tabs} role="tablist" aria-label="Control de cobranza">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending'}
          className={tab === 'pending' ? styles.activeTab : undefined}
          onClick={() => {
            setTab('pending');
            setSelectedId(pendingApplications[0]?.id ?? null);
          }}
        >
          Solicitudes <span>{pendingApplications.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={tab === 'history' ? styles.activeTab : undefined}
          onClick={() => {
            setTab('history');
            setSelectedId(historyApplications[0]?.id ?? null);
          }}
        >
          Pagos aplicados
        </button>
      </div>
      </div>

      {loading && <p className={styles.empty}>Cargando solicitudes…</p>}
      {!loading && visibleApplications.length === 0 && (
        <div className={styles.empty}>No hay solicitudes en esta sección.</div>
      )}

      {!loading && visibleApplications.length > 0 && (
        <div className={styles.workspace}>
          <aside className={styles.executives} aria-label="Ejecutivos">
            <div className={styles.listHeader}>
              <strong>Ejecutivos</strong>
              <span>{pendingApplications.length}</span>
            </div>
            <div className={styles.executiveList}>
              {visibleApplications.map(application => {
                const total = application.items.reduce((sum, item) => sum + item.amount, 0);
                return (
                  <button
                    type="button"
                    key={application.id}
                    className={application.id === selectedApplication?.id ? styles.selectedExecutive : styles.executive}
                    onClick={() => setSelectedId(application.id)}
                  >
                    <span className={styles.executiveTop}>
                      <span className={styles.avatar}>{application.employeeName.slice(0, 1).toUpperCase()}</span>
                      <span className={styles.executiveIdentity}>
                        <strong>{application.employeeName}</strong>
                      </span>
                      <strong className={styles.executiveTotal}>{formatCurrency(total)}</strong>
                      <span className={styles.chevron}>›</span>
                    </span>
                    <span className={styles.executiveBottom}>
                      <small>
                        {application.employeeNumber || 'Sin número'} · {application.items.length} {application.items.length === 1 ? 'pago' : 'pagos'}
                      </small>
                      <time dateTime={application.submittedAt ?? today}>
                        {application.submittedAt ? formatMediumDate(application.submittedAt) : formatMediumDate(today)}
                      </time>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {selectedApplication && (
            <article className={styles.detail}>
              <header className={styles.detailHeader}>
                <div>
                  <h2>{selectedApplication.employeeName}</h2>
                  <p>
                    {selectedApplication.employeeNumber || 'Sin número'} ·{' '}
                    {selectedApplication.submittedAt
                      ? formatMediumDate(selectedApplication.submittedAt)
                      : formatMediumDate(today)}
                  </p>
                </div>
                <div className={styles.detailTotal}>
                  <span>Total de solicitud</span>
                  <strong>{formatCurrency(selectedTotal)}</strong>
                </div>
              </header>

              <div className={styles.itemHeader}>
                <span>Cliente</span>
                <span>Crédito</span>
                <span>Producto</span>
                <span>Pago</span>
              </div>
              <div className={styles.paymentList}>
                {selectedApplication.items.map(item => (
                  <div className={styles.paymentItem} key={item.id}>
                    <strong className={styles.clientName}>{item.clientName}</strong>
                    <span className={styles.creditNumber}>{item.creditNumber}</span>
                    <span className={styles.productName}>{item.productName}</span>
                    <strong className={styles.itemAmount}>{formatCurrency(item.amount)}</strong>
                  </div>
                ))}
              </div>

              <footer className={styles.detailFooter}>
                <span>{selectedApplication.items.length} pagos incluidos</span>
                {selectedApplication.status === 'submitted' ? (
                  <div className={styles.actions}>
                    <ButtonCommon
                      type="button"
                      variant="secondary"
                      disabled={busyId === selectedApplication.id}
                      onClick={() => void reviewApplication('rejected')}
                    >
                      Rechazar
                    </ButtonCommon>
                    <ButtonCommon
                      type="button"
                      variant="primary"
                      disabled={busyId === selectedApplication.id}
                      onClick={() => void reviewApplication('accepted')}
                    >
                      ✓&nbsp; Autorizar {selectedApplication.items.length} {selectedApplication.items.length === 1 ? 'pago' : 'pagos'}
                    </ButtonCommon>
                  </div>
                ) : (
                  <strong className={selectedApplication.status === 'accepted' ? styles.approved : styles.rejected}>
                    {selectedApplication.status === 'accepted' ? 'Pagos autorizados' : 'Solicitud rechazada'}
                  </strong>
                )}
              </footer>
            </article>
          )}
        </div>
      )}
    </section>
  );
}

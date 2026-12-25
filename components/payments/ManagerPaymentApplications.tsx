'use client';

import { useEffect, useState } from 'react';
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
  items: ApplicationItem[];
}

export function ManagerPaymentApplications() {
  const [applications, setApplications] = useState<PaymentApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadApplications() {
    setLoading(true);
    const client = createClient();
    const { data: applicationRows } = await client
      .from('payment_applications')
      .select('id,employee_id,submitted_at')
      .eq('status', 'submitted')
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
      items: itemsByApplication.get(row.id) ?? [],
    })));
    setLoading(false);
  }

  useEffect(() => {
    void loadApplications();
  }, []);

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
      <div className={styles.sectionHeader}>
        <div>
          <p className={styles.eyebrow}>Gerencia</p>
          <h2 id="payment-approval-title">Aprobación de pagos</h2>
          <p>Revisa las aplicaciones enviadas por los ejecutivos.</p>
        </div>
        <span className={styles.pendingCount}>{applications.length} pendientes</span>
      </div>

      {loading && <p className={styles.empty}>Cargando aplicaciones…</p>}
      {!loading && applications.length === 0 && (
        <div className={styles.empty}>
          <IconCommon name="checkCircle" size={24} />
          <span>No hay aplicaciones pendientes de aprobación.</span>
        </div>
      )}
      <div className={styles.list}>
        {applications.map(application => {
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
            </article>
          );
        })}
      </div>
    </section>
  );
}

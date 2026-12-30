'use client';

import { useMemo, useState } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatMediumDate } from '@/utils/common/formatDate';
import { getMexicoToday } from '@/utils/common/today';
import type { PaymentApplicationReview } from '@/types/credit';
import styles from '@/components/payments/ManagerPaymentApplications.module.css';

interface ManagerPaymentApplicationsProps {
  initialApplications: PaymentApplicationReview[];
}

type ApplicationTab = 'pending' | 'history';

export function ManagerPaymentApplications({ initialApplications }: ManagerPaymentApplicationsProps) {
  const [applications, setApplications] = useState<PaymentApplicationReview[]>(initialApplications);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<ApplicationTab>('pending');
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
  const today = getMexicoToday();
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

      {visibleApplications.length === 0 && (
        <div className={styles.empty}>No hay solicitudes en esta sección.</div>
      )}

      {visibleApplications.length > 0 && (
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

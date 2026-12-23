'use client';

import { PanelCommon } from '@/components/common/PanelCommon';
import type { Payment } from '@/types/credit';
import { summarizePayments } from '@/utils/clients/clientDetail';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate } from '@/utils/common/formatDate';
import styles from '@/components/clients/ClientDetail.module.css';

interface ClientPaymentHistoryProps {
  payments: Payment[];
  creditCount: number;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('es-MX', { month: 'short', timeZone: 'UTC' });

function getDay(date: string): string {
  return String(Number(date.slice(8, 10))).padStart(2, '0');
}

function getMonth(date: string): string {
  return MONTH_FORMATTER.format(new Date(`${date}T00:00:00Z`)).replace('.', '');
}

export function ClientPaymentHistory({ payments, creditCount }: ClientPaymentHistoryProps) {
  const summary = summarizePayments(payments);
  const description =
    summary.count === 0
      ? 'Aún no hay abonos de este cliente.'
      : `${summary.count} ${summary.count === 1 ? 'pago registrado' : 'pagos registrados'} por ${formatCurrency(summary.total)}`;

  return (
    <PanelCommon aria-label="Pagos realizados" className={styles.panel}>
      <header className={styles.panelHead}>
        <h2 className={styles.panelTitle}>Pagos realizados</h2>
        <p className={styles.panelSub}>{description}</p>
      </header>
      <div className={styles.panelBody}>
        {payments.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>Sin pagos registrados</p>
            <p className={styles.emptyText}>
              Cuando registres un pago del crédito actual aparecerá aquí con su fecha, importe y método.
            </p>
          </div>
        ) : (
          <ol className={styles.paymentList} tabIndex={0} aria-label="Pagos del cliente">
            {payments.map(payment => (
              <li key={payment.id} className={styles.paymentRow}>
                <time
                  className={styles.paymentDate}
                  dateTime={payment.date}
                  title={formatLongDate(payment.date)}
                >
                  <span className={styles.paymentDay}>{getDay(payment.date)}</span>
                  <span className={styles.paymentMonth}>{getMonth(payment.date)}</span>
                </time>
                <div className={styles.paymentInfo}>
                  <span className={styles.paymentAmount}>{formatCurrency(payment.amount)}</span>
                  <span className={styles.paymentMeta}>
                    <span>{payment.method}</span>
                    <span>Recibo {payment.id}</span>
                  </span>
                </div>
                {creditCount > 1 && <span className={styles.paymentCredit}>{payment.creditId}</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </PanelCommon>
  );
}

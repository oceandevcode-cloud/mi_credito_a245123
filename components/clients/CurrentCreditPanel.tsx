'use client';

import type { CSSProperties } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { CreditStatusBadge } from '@/components/credits/CreditStatusBadge';
import type { Credit, CreditProduct, CreditStatus, Payment } from '@/types/credit';
import { classNames } from '@/utils/common/classNames';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatMediumDate } from '@/utils/common/formatDate';
import { getInstallmentProgress, getPaidAmount } from '@/utils/clients/clientDetail';
import {
  getCreditStatus,
  getCreditTotal,
  getDaysOverdue,
  getPendingAmount,
  getScheduledEndDate,
} from '@/utils/credits/credit';
import styles from '@/components/clients/ClientDetail.module.css';

interface CurrentCreditPanelProps {
  credit: Credit;
  payments: Payment[];
  today: string;
  products: CreditProduct[];
  holidays: string[];
  onRegisterPayment: (credit: Credit) => void;
}

type InstallmentState = 'paid' | 'next' | 'overdue' | 'future';

const INSTALLMENT_CLASS: Record<InstallmentState, string> = {
  paid: styles.installmentPaid,
  next: styles.installmentNext,
  overdue: styles.installmentOverdue,
  future: styles.installmentFuture,
};

const DAY_IN_MS = 86_400_000;
const MAX_CARTILLA_COLUMNS = 14;

function getCartillaColumns(total: number): number {
  if (total <= 12) return Math.max(total, 1);
  return Math.min(MAX_CARTILLA_COLUMNS, Math.ceil(total / 2));
}

function getDueCopy(
  credit: Credit,
  status: CreditStatus,
  today: string,
): { note: string; tone: 'normal' | 'due' | 'overdue' } {
  if (credit.pending) return { note: 'Solicitud pendiente', tone: 'normal' };
  if (!credit.balance || !credit.dueDate) return { note: 'Sin pagos pendientes', tone: 'normal' };
  if (status === 'overdue') {
    const days = getDaysOverdue(credit, today) ?? 0;
    return { note: `${days} ${days === 1 ? 'día' : 'días'} de atraso`, tone: 'overdue' };
  }
  if (credit.dueDate === today) return { note: 'Vence hoy', tone: 'due' };

  const days = Math.max(
    1,
    Math.round((Date.parse(`${credit.dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_IN_MS),
  );
  return { note: `En ${days} ${days === 1 ? 'día' : 'días'}`, tone: 'normal' };
}

export function CurrentCreditPanel({
  credit,
  payments,
  today,
  products,
  holidays,
  onRegisterPayment,
}: CurrentCreditPanelProps) {
  const status = getCreditStatus(credit, today);
  const total = getCreditTotal(credit);
  const paidAmount = getPaidAmount(credit);
  const pendingAmount = getPendingAmount(credit);
  const progress = getInstallmentProgress(credit);
  const paidPercent = total && total > 0 ? Math.min(100, Math.round(((paidAmount ?? 0) / total) * 100)) : 0;
  const intervalDays = products.find(product => product.name === credit.product)?.intervalDays;
  const endDate = getScheduledEndDate(credit, intervalDays, holidays);
  const dueCopy = getDueCopy(credit, status, today);
  const canPay = credit.balance > 0 && !credit.pending;
  const installmentNumber = credit.paymentNumber ?? progress.next ?? progress.total;
  const columns = getCartillaColumns(progress.total);
  const paidPayments = [...payments].reverse().slice(0, progress.paid);

  const cells = Array.from({ length: progress.total }, (_, index) => {
    const number = index + 1;
    let state: InstallmentState = 'future';
    if (number <= progress.paid) state = 'paid';
    else if (canPay && progress.next === number) state = status === 'overdue' ? 'overdue' : 'next';
    return { number, state, payment: paidPayments[number - 1] };
  });

  const nextLabel = status === 'overdue' ? 'Pago vencido' : 'Próximo pago';

  return (
    <section className={styles.creditPanel} aria-labelledby="current-credit-title">
      <header className={styles.creditHead}>
        <div className={styles.creditHeading}>
          <h2 id="current-credit-title" className={styles.creditTitle}>Crédito actual</h2>
          <p className={styles.creditSub}>{credit.product}</p>
        </div>
        <CreditStatusBadge status={status} />
      </header>

      <div className={styles.creditBody}>
        <div className={styles.balanceBlock}>
          <p className={styles.balanceLabel}>
            <span className={styles.balanceDot} aria-hidden="true" />
             Cartera actual
          </p>
          <p className={styles.balanceAmount}>{formatCurrency(credit.balance)}</p>
          <p className={styles.balanceFoot}>
            <span>{total !== null ? `de ${formatCurrency(total)}` : 'Total por definir'}</span>
            <span className={styles.balanceShare}>{paidPercent}% pagado</span>
          </p>
          <div className={styles.balanceTrack} aria-hidden="true">
            <span className={styles.balanceFill} style={{ width: `${paidPercent}%` }} />
          </div>

          <div className={styles.balanceAction}>
            {canPay ? (
              <ButtonCommon
                variant="primary"
                icon="payments"
                onClick={() => onRegisterPayment(credit)}
                className={styles.payButton}
              >
                Registrar pago
              </ButtonCommon>
            ) : (
              <p className={styles.balanceNote}>
                {credit.pending
                  ? 'Solicitud pendiente de activación; aún no hay pagos.'
                  : 'Crédito liquidado. No hay pagos pendientes.'}
              </p>
            )}
          </div>
        </div>

        <div className={styles.creditDetail}>
          <dl className={styles.metrics}>
            <div className={styles.metric}>
              <dt>Pago moda</dt>
              <dd className={styles.metricValue}>{formatCurrency(credit.installment)}</dd>
              <dd className={styles.metricNote}>
                {credit.balance <= 0
                  ? 'Sin adeudo'
                  : progress.total > 0
                    ? `Pago ${installmentNumber} de ${progress.total}`
                    : 'Por cubrir'}
              </dd>
            </div>
            <div className={styles.metric}>
              <dt>Saldo pendiente</dt>
              <dd className={styles.metricValue}>{formatCurrency(pendingAmount)}</dd>
            </div>

            <div className={styles.metric}>
              <dt>Próximo pago</dt>
              <dd className={styles.metricValue}>
                {canPay && credit.dueDate ? (
                  <time dateTime={credit.dueDate}>{formatMediumDate(credit.dueDate)}</time>
                ) : '—'}
              </dd>
              <dd
                className={classNames(
                  styles.metricNote,
                  dueCopy.tone === 'overdue' && styles.metricOverdue,
                  dueCopy.tone === 'due' && styles.metricDue,
                )}
              >
                {dueCopy.note}
              </dd>
            </div>

            <div className={styles.metric}>
              <dt>Plazo</dt>
              <dd className={styles.metricValue}>{credit.term ? `${credit.term} pagos` : '—'}</dd>
              <dd className={styles.metricNote}>
                {credit.startDate ? (
                  <>
                    Inicio{' '}
                    <time dateTime={credit.startDate}>{formatMediumDate(credit.startDate)}</time>
                  </>
                ) : 'Inicio por definir'}
              </dd>
            </div>

            <div className={styles.metric}>
              <dt>Total del crédito</dt>
              <dd className={styles.metricValue}>{total !== null ? formatCurrency(total) : '—'}</dd>
              <dd className={styles.metricNote}>
                {total !== null ? 'Monto total a pagar' : 'Plan por definir'}
              </dd>
            </div>

            <div className={styles.metric}>
              <dt>Abonado</dt>
              <dd className={styles.metricValue}>{paidAmount !== null ? formatCurrency(paidAmount) : '—'}</dd>
              <dd className={styles.metricNote}>
                {payments.length > 0
                  ? `${payments.length} ${payments.length === 1 ? 'pago registrado' : 'pagos registrados'}`
                  : 'Sin pagos registrados'}
              </dd>
            </div>

            <div className={styles.metric}>
              <dt>Fin programado</dt>
              <dd className={styles.metricValue}>
                {endDate ? <time dateTime={endDate}>{formatMediumDate(endDate)}</time> : '—'}
              </dd>
              <dd className={styles.metricNote}>{endDate ? 'Último pago del plazo' : 'Por definir'}</dd>
            </div>
          </dl>

          {progress.total > 0 && (
            <div className={styles.cartillaBlock}>
              <div className={styles.cartillaHead}>
                <h3 className={styles.cartillaTitle}>Cartilla de pagos</h3>
                <p className={styles.cartillaCount}>
                  <strong>{progress.paid}</strong> de {progress.total} pagados
                </p>
              </div>
              <ol
                className={styles.cartilla}
                style={{ '--cartilla-columns': columns } as CSSProperties}
                aria-hidden="true"
              >
                {cells.map(cell => (
                  <li
                    key={cell.number}
                    className={classNames(styles.installment, INSTALLMENT_CLASS[cell.state])}
                    title={cell.payment ? `${formatCurrency(cell.payment.amount)} · ${cell.payment.date}` : `Pago ${cell.number}`}
                  >
                    {cell.number}
                  </li>
                ))}
              </ol>
              <ul className={styles.legend}>
                <li>
                  <span className={classNames(styles.swatch, styles.swatchPaid)} aria-hidden="true" />
                  Pagado
                </li>
                {canPay && (
                  <li>
                    <span
                      className={classNames(
                        styles.swatch,
                        status === 'overdue' ? styles.swatchOverdue : styles.swatchNext,
                      )}
                      aria-hidden="true"
                    />
                    {nextLabel}
                  </li>
                )}
                {progress.remaining > 0 && (
                  <li>
                    <span className={classNames(styles.swatch, styles.swatchFuture)} aria-hidden="true" />
                    Pendiente
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

'use client';

import { PanelCommon } from '@/components/common/PanelCommon';
import { CreditStatusBadge } from '@/components/credits/CreditStatusBadge';
import type { Credit, CreditProduct } from '@/types/credit';
import { classNames } from '@/utils/common/classNames';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate, formatNumericDate } from '@/utils/common/formatDate';
import { getCreditStatus, getScheduledEndDate } from '@/utils/credits/credit';
import styles from '@/components/clients/ClientDetail.module.css';

interface ClientCreditHistoryProps {
  credits: Credit[];
  currentId: string;
  today: string;
  products: CreditProduct[];
  holidays: string[];
}

export function ClientCreditHistory({
  credits,
  currentId,
  today,
  products,
  holidays,
}: ClientCreditHistoryProps) {
  const description = `${credits.length} ${credits.length === 1 ? 'crédito registrado' : 'créditos registrados'} para este cliente`;

  return (
    <PanelCommon aria-label="Historial de créditos" className={styles.panel}>
      <header className={styles.panelHead}>
        <h2 className={styles.panelTitle}>Historial de créditos</h2>
        <p className={styles.panelSub}>{description}</p>
      </header>
      <div className={styles.panelBody}>
        <ol className={styles.creditList}>
          {credits.map(credit => {
            const isCurrent = credit.id === currentId;
            const intervalDays = products.find(product => product.name === credit.product)?.intervalDays;
            const endDate = getScheduledEndDate(credit, intervalDays, holidays);

            return (
              <li
                key={credit.id}
                className={classNames(styles.creditItem, isCurrent && styles.creditItemCurrent)}
              >
                <div className={styles.creditItemHead}>
                  <span className={styles.creditFolio}>{credit.id}</span>
                  {isCurrent && <span className={styles.currentTag}>Actual</span>}
                  <CreditStatusBadge status={getCreditStatus(credit, today)} />
                </div>
                <p className={styles.creditPlan}>
                  {credit.product}, {credit.term ?? '—'} pagos de {formatCurrency(credit.installment)}
                </p>
                <dl className={styles.creditFacts}>
                  <div>
                    <dt>Inicio</dt>
                    <dd>
                      {credit.startDate ? (
                        <time dateTime={credit.startDate} title={formatLongDate(credit.startDate)}>
                          {formatNumericDate(credit.startDate)}
                        </time>
                      ) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt>Fin</dt>
                    <dd>
                      {endDate ? (
                        <time dateTime={endDate} title={formatLongDate(endDate)}>
                          {formatNumericDate(endDate)}
                        </time>
                      ) : '—'}
                    </dd>
                  </div>
                  <div className={styles.creditBalanceFact}>
                    <dt>Saldo</dt>
                    <dd>{formatCurrency(credit.balance)}</dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ol>
      </div>
    </PanelCommon>
  );
}

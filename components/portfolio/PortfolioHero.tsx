import type { PortfolioSummary } from '@/utils/portfolio/summarizePortfolio';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate } from '@/utils/common/formatDate';
import styles from '@/components/portfolio/PortfolioHero.module.css';

interface PortfolioHeroProps {
  summary: PortfolioSummary;
  today: string;
}

export function PortfolioHero({ summary, today }: PortfolioHeroProps) {
  const pendingLabel =
    summary.dueNowCount === 0
      ? 'Sin créditos por cobrar hoy'
      : summary.dueNowCount === 1
        ? '1 crédito por cobrar'
        : `${summary.dueNowCount} créditos por cobrar`;

  const mixDescription = `Pagos moda por cobrar: vencido ${formatCurrency(summary.overdueAmount)}, vence hoy ${formatCurrency(summary.dueTodayAmount)}, programado ${formatCurrency(summary.scheduledAmount)}.`;

  return (
    <section className={styles.hero} aria-label="Ruta de cobranza de hoy">
      <div className={styles.lead}>
        <p className={styles.kicker}>Ruta de cobranza de hoy</p>
        <p className={styles.amount}>{formatCurrency(summary.amountDueNow)}</p>
        <p className={styles.caption}>
          {pendingLabel} al {formatLongDate(today)}
        </p>
        <p className={styles.detail}>Pagos vencidos y con vencimiento hoy en tu cartera.</p>
      </div>

      <div className={styles.mix}>
        <p className={styles.mixLabel}>Pagos moda por cobrar</p>
        <div className={styles.bar} role="img" aria-label={mixDescription}>
          <span
            className={`${styles.segment} ${styles.segmentOverdue}`}
            style={{ width: `${summary.overdueShare * 100}%` }}
          />
          <span
            className={`${styles.segment} ${styles.segmentToday}`}
            style={{ width: `${summary.dueTodayShare * 100}%` }}
          />
          <span
            className={`${styles.segment} ${styles.segmentScheduled}`}
            style={{ width: `${summary.scheduledShare * 100}%` }}
          />
        </div>
        <ul className={styles.legend}>
          <li className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.segmentOverdue}`} aria-hidden="true" />
            <span className={styles.legendLabel}>Vencido</span>
            <span className={styles.legendAmount}>{formatCurrency(summary.overdueAmount)}</span>
          </li>
          <li className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.segmentToday}`} aria-hidden="true" />
            <span className={styles.legendLabel}>Vence hoy</span>
            <span className={styles.legendAmount}>{formatCurrency(summary.dueTodayAmount)}</span>
          </li>
          <li className={styles.legendItem}>
            <span className={`${styles.dot} ${styles.segmentScheduled}`} aria-hidden="true" />
            <span className={styles.legendLabel}>Programado</span>
            <span className={styles.legendAmount}>{formatCurrency(summary.scheduledAmount)}</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

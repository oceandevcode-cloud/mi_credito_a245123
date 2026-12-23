import type { PortfolioSummary } from '@/utils/portfolio/summarizePortfolio';
import { formatCurrency } from '@/utils/common/formatCurrency';
import styles from '@/components/portfolio/PortfolioStats.module.css';

interface PortfolioStatsProps {
  summary: PortfolioSummary;
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function PortfolioStats({ summary }: PortfolioStatsProps) {
  const activeCredits = summary.totalCredits - summary.settledCredits;

  return (
    <dl className={styles.stats} aria-label="Indicadores de cartera">
      <div className={styles.stat}>
        <dt className={styles.term}>Saldo de cartera</dt>
        <dd className={styles.value}>{formatCurrency(summary.totalBalance)}</dd>
        <p className={styles.note}>{pluralize(activeCredits, 'crédito activo', 'créditos activos')}</p>
      </div>
      <div className={styles.stat}>
        <dt className={styles.term}>Por cobrar hoy</dt>
        <dd className={styles.value}>{formatCurrency(summary.amountDueNow)}</dd>
        <p className={styles.note}>{pluralize(summary.dueNowCount, 'pago pendiente', 'pagos pendientes')}</p>
      </div>
      <div className={styles.stat}>
        <dt className={styles.term}>Clientes en cartera</dt>
        <dd className={styles.value}>{summary.totalCredits}</dd>
        <p className={styles.note}>{pluralize(summary.settledCredits, 'crédito liquidado', 'créditos liquidados')}</p>
      </div>
    </dl>
  );
}

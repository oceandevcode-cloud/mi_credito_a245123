import type { PortfolioSummary } from '@/utils/portfolio/summarizePortfolio';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate } from '@/utils/common/formatDate';
import styles from '@/components/portfolio/PortfolioHero.module.css';

interface PortfolioHeroProps {
  summary: PortfolioSummary;
  today: string;
}

export function PortfolioHero({ summary, today }: PortfolioHeroProps) {
  const healthyShare = summary.totalBalance > 0
    ? Math.round((summary.healthyBalance / summary.totalBalance) * 100)
    : 0;

  return (
    <section className={styles.hero} aria-label="Ruta de cobranza de hoy">
      <div className={styles.lead}>
        <p className={styles.kicker}>Cobranza del día</p>
        <p className={styles.amount}>{formatCurrency(summary.amountDueNow)}</p>
        <p className={styles.caption}>{formatLongDate(today)}</p>
      </div>

      <div className={styles.mix}>
        <div className={styles.mixInfo}>
          <p className={styles.mixLabel}>Cartera actual</p>
          <p className={styles.balance}>{formatCurrency(summary.totalBalance)}</p>
          <p className={styles.balanceNote}>
            {summary.totalCredits - summary.settledCredits} créditos activos
          </p>
        </div>
        <div className={styles.health}>
          <div className={styles.progressHeader}>
            <strong>{healthyShare}%</strong>
          </div>
          <div
            className={styles.progress}
            role="progressbar"
            aria-label={`Cartera sana: ${healthyShare}%`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={healthyShare}
          >
            <span style={{ width: `${healthyShare}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
}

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

  return (
    <section className={styles.hero} aria-label="Ruta de cobranza de hoy">
      <div className={styles.lead}>
        <p className={styles.kicker}>Cobranza de hoy</p>
        <p className={styles.amount}>{formatCurrency(summary.amountDueNow)}</p>
        <p className={styles.caption}>
          {pendingLabel} · {formatLongDate(today)}
        </p>
      </div>

      <div className={styles.mix}>
        <p className={styles.mixLabel}>Saldo de cartera</p>
        <p className={styles.balance}>{formatCurrency(summary.totalBalance)}</p>
        <p className={styles.balanceNote}>{summary.totalCredits - summary.settledCredits} créditos activos</p>
      </div>
    </section>
  );
}

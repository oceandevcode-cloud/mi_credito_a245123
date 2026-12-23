import Image from 'next/image';
import type { PortfolioSummary } from '@/utils/portfolio/summarizePortfolio';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { IconCommon } from '@/components/common/IconCommon';
import styles from '@/components/portfolio/PortfolioSummary.module.css';

const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function ManagerPortfolioSummary({ summary }: { summary: PortfolioSummary }) {
  const activeCredits = summary.totalCredits - summary.settledCredits;
  const healthyRatio = summary.totalBalance > 0
    ? Math.min(1, Math.max(0, summary.healthyBalance / summary.totalBalance))
    : 0;
  const healthyShare = Math.round(healthyRatio * 100);
  const overdueShare = summary.totalBalance > 0 ? 100 - healthyShare : 0;
  const healthyDash = RING_CIRCUMFERENCE * healthyRatio;
  const overdueDash = RING_CIRCUMFERENCE - healthyDash;

  return (
    <section className={styles.summary} aria-label="Resumen de cartera">
      <div className={styles.board}>
        <Image
          src="/brand/logo-mi-credito-mark.png"
          alt=""
          width={160}
          height={158}
          loading="eager"
          className={styles.watermark}
          aria-hidden="true"
        />
        <div className={styles.totalBlock}>
          <p className={styles.metricLabel}>
            <IconCommon name="wallet" size={19} />
            Cartera total
          </p>
          <p className={styles.totalAmount}>{formatCurrency(summary.totalBalance)}</p>
          <p className={styles.totalNote}>{pluralize(activeCredits, 'crédito activo', 'créditos activos')}</p>
        </div>

        <div className={styles.health}>
          <div
            className={styles.ring}
            role="img"
            aria-label={`Calidad de cartera: ${healthyShare}% sana, ${overdueShare}% en mora`}
          >
            <svg viewBox="0 0 120 120" className={styles.ringSvg} aria-hidden="true" focusable="false">
              <circle className={styles.ringTrack} cx="60" cy="60" r={RING_RADIUS} />
              {overdueDash > 0.5 && (
                <circle
                  className={styles.ringOverdue}
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  strokeDasharray={`${overdueDash} ${RING_CIRCUMFERENCE - overdueDash}`}
                />
              )}
              {healthyDash > 0.5 && (
                <circle
                  className={styles.ringHealthy}
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  strokeDasharray={`${healthyDash} ${RING_CIRCUMFERENCE - healthyDash}`}
                  strokeDashoffset={-overdueDash}
                />
              )}
            </svg>
            <div className={styles.ringCenter}>
              <strong>{healthyShare}%</strong>
              <span>Calidad de cartera</span>
            </div>
          </div>

          <dl className={styles.legend}>
            <div className={styles.legendItem}>
              <dt><span className={styles.dotHealthy} aria-hidden="true" />Cartera sana</dt>
              <dd>
                <strong>{formatCurrency(summary.healthyBalance)}</strong>
                <span>{pluralize(summary.healthyCredits, 'crédito', 'créditos')}</span>
              </dd>
            </div>
            <div className={styles.legendItem}>
              <dt><span className={styles.dotOverdue} aria-hidden="true" />Cartera en mora</dt>
              <dd>
                <strong>{formatCurrency(summary.overdueBalance)}</strong>
                <span>{pluralize(summary.overdueCredits, 'crédito', 'créditos')}</span>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <aside className={styles.pendingCard} aria-label="Pagos pendientes">
        <p className={styles.pendingLabel}>
          <IconCommon name="clock" size={19} className={styles.pendingIcon} />
          Pagos pendientes
        </p>
        <p className={styles.pendingAmount}>{formatCurrency(summary.amountDueNow)}</p>
        <p className={styles.pendingNote}>Cobranza del día</p>
      </aside>
    </section>
  );
}

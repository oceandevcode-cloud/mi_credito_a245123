import styles from '@/components/portfolio/PortfolioHeader.module.css';

interface PortfolioHeaderProps {
  count: number;
}

export function PortfolioHeader({ count }: PortfolioHeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>Resumen</p>
        <h1 className={styles.title}>Cartera</h1>
        <p className={styles.description}>Vista general de créditos, cobranza y calidad de cartera.</p>
      </div>
      <div className={styles.count} aria-label={`${count} créditos visibles`}>
        <strong>{count}</strong>
        <span>créditos</span>
      </div>
    </header>
  );
}

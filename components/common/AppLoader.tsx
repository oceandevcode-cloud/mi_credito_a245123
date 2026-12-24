import styles from '@/components/common/AppLoader.module.css';

export function AppLoader({ label = 'Cargando información…' }: { label?: string }) {
  return (
    <main className={styles.loader} aria-live="polite" aria-label={label}>
      <div className={styles.content}>
        <div className={styles.logoHalo}>
          <img src="/brand/logo-mi-credito-mark.png" alt="" className={styles.logo} />
        </div>
        <span className={styles.spinner} aria-hidden="true" />
        <p>{label}</p>
      </div>
    </main>
  );
}

import Link from 'next/link';
import styles from '@/app/not-found.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <p className={styles.code}>Error 404</p>
      <h1 className={styles.title}>No encontramos esta página</h1>
      <p className={styles.text}>
        Revisa la dirección o vuelve a la cartera para seguir trabajando con tus créditos.
      </p>
      <Link href="/" className={styles.link}>
        Volver a la cartera
      </Link>
    </main>
  );
}

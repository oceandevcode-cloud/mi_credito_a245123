'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import type { Credit, PaymentApplication } from '@/types/credit';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatMediumDate } from '@/utils/common/formatDate';
import styles from '@/components/portfolio/PaymentApplicationReviewSheet.module.css';

interface PaymentApplicationReviewSheetProps {
  application: PaymentApplication;
  credits: Credit[];
  onClose: () => void;
  onEdit: (credit: Credit, item: PaymentApplication['items'][number]) => void;
  onRemove: (itemId: string) => Promise<boolean>;
  onSubmit: () => Promise<boolean>;
}

export function PaymentApplicationReviewSheet({
  application,
  credits,
  onClose,
  onEdit,
  onRemove,
  onSubmit,
}: PaymentApplicationReviewSheetProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const total = application.items.reduce((sum, item) => sum + item.amount, 0);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  async function handleSubmit() {
    setIsSubmitting(true);
    const submitted = await onSubmit();
    setIsSubmitting(false);
    if (submitted) onClose();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  function getInitials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase();
  }

  return (
    <div className={styles.viewport} onClick={handleBackdropClick}>
      <section className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="application-review-title">
        <header className={styles.header}>
          <button type="button" className={styles.back} onClick={onClose} aria-label="Regresar">
            <IconCommon name="arrowLeft" size={22} />
          </button>
          <div>
            <h2 id="application-review-title">Mis cobros</h2>
            <p>Aplicación de pagos</p>
          </div>
        </header>

        <section className={styles.totalCard} aria-label="Resumen de aplicación">
          <span>Total por enviar</span>
          <strong>{formatCurrency(total)}</strong>
          <em>{application.items.length} pagos registrados</em>
        </section>

        <div className={styles.detailHeader}>
          <h3>Detalle de pagos</h3>
          <span><i aria-hidden="true" /> Pendientes</span>
        </div>

        <div className={styles.items}>
          {application.items.map(item => {
            const credit = credits.find(candidate => candidate.id === item.creditNumber);
            return (
              <article className={styles.item} key={item.id}>
                <div className={styles.itemTop}>
                  <span className={styles.avatar} aria-hidden="true">
                    {getInitials(credit?.name ?? item.creditNumber)}
                  </span>
                  <div className={styles.client}>
                    <strong>{credit?.name ?? item.creditNumber}</strong>
                    <small>{credit?.id ?? 'Crédito'}</small>
                  </div>
                  <b>{formatCurrency(item.amount)}</b>
                </div>
                <div className={styles.itemBottom}>
                  <time dateTime={item.date}>{formatMediumDate(item.date)}</time>
                  <div className={styles.itemActions}>
                    {credit && (
                      <ButtonCommon type="button" variant="ghost" onClick={() => onEdit(credit, item)}>
                        Editar
                      </ButtonCommon>
                    )}
                    <button type="button" className={styles.remove} onClick={() => void onRemove(item.id)} aria-label="Eliminar pago">
                      <span aria-hidden="true">⌫</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className={styles.footer}>
          <ButtonCommon type="button" variant="primary" disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting ? 'Enviando…' : 'Enviar aplicación'}
            {!isSubmitting && ` · ${formatCurrency(total)}`}
          </ButtonCommon>
        </div>
      </section>
    </div>
  );
}

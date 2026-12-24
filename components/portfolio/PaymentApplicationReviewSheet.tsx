'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import type { Credit, PaymentApplication } from '@/types/credit';
import { formatCurrency } from '@/utils/common/formatCurrency';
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

  return (
    <div className={styles.viewport} onClick={handleBackdropClick}>
      <section className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="application-review-title">
        <span className={styles.handle} aria-hidden="true" />
        <header className={styles.header}>
          <div>
            <h2 id="application-review-title">Revisar aplicación</h2>
            <p>{application.items.length} pagos por enviar</p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar revisión">
            ×
          </button>
        </header>

        <div className={styles.items}>
          {application.items.map(item => {
            const credit = credits.find(candidate => candidate.id === item.creditNumber);
            return (
              <article className={styles.item} key={item.id}>
                <div>
                  <span>Pago recibido</span>
                  <strong>{formatCurrency(item.amount)}</strong>
                  {credit && <small>{credit.name} · {credit.id}</small>}
                </div>
                {credit && (
                  <div className={styles.itemActions}>
                    <ButtonCommon type="button" variant="ghost" onClick={() => onEdit(credit, item)}>
                      Editar
                    </ButtonCommon>
                    <button type="button" className={styles.remove} onClick={() => void onRemove(item.id)}>
                      Eliminar
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className={styles.footer}>
          <div>
            <span>Total a enviar</span>
            <strong>{formatCurrency(total)}</strong>
          </div>
          <ButtonCommon type="button" variant="primary" disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting ? 'Enviando…' : 'Enviar aplicación'}
          </ButtonCommon>
        </div>
      </section>
    </div>
  );
}

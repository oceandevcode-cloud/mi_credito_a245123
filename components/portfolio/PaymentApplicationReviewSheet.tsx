'use client';

import { useLayoutEffect, useState, type MouseEvent } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import type { Credit, PaymentApplication } from '@/types/credit';
import { formatCurrency } from '@/utils/common/formatCurrency';
import styles from '@/components/portfolio/PaymentApplicationReviewSheet.module.css';

interface PaymentApplicationReviewSheetProps {
  application: PaymentApplication;
  credits: Credit[];
  readOnly?: boolean;
  onClose: () => void;
  onEdit: (credit: Credit, item: PaymentApplication['items'][number]) => void;
  onRemove: (itemId: string) => Promise<boolean>;
  onSubmit: () => Promise<boolean>;
}

export function PaymentApplicationReviewSheet({
  application,
  credits,
  readOnly = false,
  onClose,
  onEdit,
  onRemove,
  onSubmit,
}: PaymentApplicationReviewSheetProps) {
  const { employeeNumber } = useCreditApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const total = application.items.reduce((sum, item) => sum + item.amount, 0);

  useLayoutEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    const previousScrollY = window.scrollY;

    window.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      window.scrollTo(0, previousScrollY);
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

  async function handleRemove(itemId: string) {
    const removed = await onRemove(itemId);
    if (removed && application.items.length === 1) onClose();
  }

  return (
    <div className={styles.viewport} onClick={handleBackdropClick}>
      <header className={styles.header}>
        <button type="button" className={styles.back} onClick={onClose} aria-label="Regresar">
          <IconCommon name="arrowLeft" size={28} />
        </button>
        <div>
          <h2 id="application-review-title">Aplicación</h2>
          {employeeNumber && <small className={styles.employeeNumber}>Ejecutivo {employeeNumber}</small>}
        </div>
        <div className={styles.headerSummary} aria-label="Monto total">
          <div className={styles.headerAmount}>
            <span>Monto total</span>
            <strong>{formatCurrency(total)}</strong>
          </div>
        </div>
      </header>

      <section className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="application-review-title">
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
                    <small>
                      {credit?.id ?? 'Crédito'}
                      {credit?.product ? ` · ${credit.product}` : ''}
                    </small>
                  </div>
                  <b>{formatCurrency(item.amount)}</b>
                </div>
                <div className={styles.itemBottom}>
                    {!readOnly && (
                      <div className={styles.itemActions}>
                        <button type="button" className={styles.remove} onClick={() => void handleRemove(item.id)} aria-label="Eliminar pago">
                          <IconCommon name="trash" size={19} />
                        </button>
                        {credit && (
                          <ButtonCommon type="button" variant="ghost" icon="edit" onClick={() => onEdit(credit, item)}>
                            Editar
                          </ButtonCommon>
                        )}
                      </div>
                    )}
                </div>
              </article>
            );
          })}
        </div>

        <div className={styles.footer}>
          {readOnly ? (
            <div className={styles.readOnlyStatus}>
              <IconCommon name="clock" size={20} />
              <span>Aplicación pendiente de aprobación</span>
            </div>
          ) : (
            <ButtonCommon type="button" variant="primary" icon="send" disabled={isSubmitting} onClick={() => void handleSubmit()}>
              {isSubmitting
                ? 'Enviando…'
                : `Enviar · ${formatCurrency(total)} (${application.items.length} pagos)`}
            </ButtonCommon>
          )}
        </div>
      </section>
    </div>
  );
}

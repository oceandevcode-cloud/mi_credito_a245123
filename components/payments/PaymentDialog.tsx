'use client';

import { useEffect, useRef, type FormEvent, type MouseEvent } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { TextFieldCommon } from '@/components/common/TextFieldCommon';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { getPendingAmount } from '@/utils/credits/credit';
import styles from '@/components/payments/PaymentDialog.module.css';

export function PaymentDialog() {
  const { paymentTarget, today, notice, registerPayment, closePaymentDialog } = useCreditApp();
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!paymentTarget) return;

    const sheet = sheetRef.current;
    const container = sheet?.parentElement;
    const viewport = window.visualViewport;
    if (!sheet || !container) return;

    const syncViewport = () => {
      const visibleTop = viewport?.offsetTop ?? 0;
      const visibleHeight = viewport?.height ?? window.innerHeight;
      container.style.top = `${visibleTop}px`;
      container.style.bottom = 'auto';
      container.style.height = `${visibleHeight}px`;
    };

    syncViewport();
    const focusTimer = window.setTimeout(() => {
      sheet.querySelector<HTMLInputElement>('input[name="amount"]')?.focus();
    }, 40);

    viewport?.addEventListener('resize', syncViewport);
    viewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);

    return () => {
      window.clearTimeout(focusTimer);
      viewport?.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
    };
  }, [paymentTarget]);

  if (!paymentTarget) return null;

  const pendingAmount = getPendingAmount(paymentTarget);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    registerPayment({
      date: today,
      amount: Number(formData.get('amount')),
      method: 'Efectivo',
    });
  }

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) closePaymentDialog();
  }

  return (
    <div className={styles.viewport} onClick={handleBackdropClick}>
      <div
        ref={sheetRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-dialog-title"
      >
        <form className={styles.form} onSubmit={handleSubmit}>
          <span className={styles.handle} aria-hidden="true" />
          <div className={styles.header}>
            <div>
              <h2 id="payment-dialog-title" className={styles.title}>Registrar cobro</h2>
              <p className={styles.subtitle}>{paymentTarget.name}</p>
              <p className={styles.currency}>Importe recibido · MXN</p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Cerrar" onClick={closePaymentDialog}>
              <IconCommon name="close" size={18} />
            </button>
          </div>

          <div className={styles.fields}>
            <TextFieldCommon
              label="Importe recibido"
              name="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max={pendingAmount}
              defaultValue={pendingAmount}
              className={styles.amountInput}
              required
            />
          </div>

          {notice?.tone === 'error' && (
            <p className={styles.error} role="alert">
              {notice.message}
            </p>
          )}

          <div className={styles.actions}>
            <ButtonCommon type="submit" variant="primary">
              Confirmar cobro · {formatCurrency(pendingAmount)}
            </ButtonCommon>
          </div>
        </form>
      </div>
    </div>
  );
}

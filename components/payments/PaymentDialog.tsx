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
  const { paymentTarget, today, notice, registerPayment, closePaymentDialog, cancelPaymentDialog } =
    useCreditApp();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const viewport = window.visualViewport;
    const syncViewport = () => {
      const visibleTop = viewport?.offsetTop ?? 0;
      const visibleHeight = viewport?.height ?? window.innerHeight;
      dialog.style.maxHeight = `${Math.max(0, Math.min(640, visibleHeight - 12))}px`;

      window.requestAnimationFrame(() => {
        const sheetHeight = dialog.getBoundingClientRect().height;
        const sheetTop = Math.max(visibleTop, visibleTop + visibleHeight - sheetHeight);
        dialog.style.setProperty('--sheet-top', `${sheetTop}px`);
        dialog.dataset.positioned = 'true';
      });
    };
    const resetAfterKeyboard = () => {
      window.setTimeout(() => {
        dialog.style.maxHeight = 'min(640px, calc(100dvh - 12px))';
        dialog.style.setProperty('--sheet-top', `${Math.max(0, window.innerHeight - dialog.getBoundingClientRect().height)}px`);
      }, 80);
    };

    if (paymentTarget && !dialog.open) {
      dialog.dataset.positioned = 'false';
      dialog.showModal();
      dialog.querySelector<HTMLInputElement>('input[name="amount"]')?.focus();
    }
    if (!paymentTarget && dialog.open) {
      dialog.dataset.positioned = 'false';
      dialog.close();
    }

    syncViewport();
    viewport?.addEventListener('resize', syncViewport);
    viewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    dialog.querySelector<HTMLInputElement>('input[name="amount"]')?.addEventListener('blur', resetAfterKeyboard);

    return () => {
      viewport?.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      dialog.querySelector<HTMLInputElement>('input[name="amount"]')?.removeEventListener('blur', resetAfterKeyboard);
    };
  }, [paymentTarget]);

  const pendingAmount = paymentTarget ? getPendingAmount(paymentTarget) : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    registerPayment({
      date: String(formData.get('date') ?? today),
      amount: Number(formData.get('amount')),
      method: 'Efectivo',
    });
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) cancelPaymentDialog();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="payment-dialog-title"
      onClose={closePaymentDialog}
      onClick={handleBackdropClick}
    >
      {paymentTarget && (
        <form className={styles.form} onSubmit={handleSubmit} key={`${paymentTarget.id}-${paymentTarget.balance}`}>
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
            <input type="hidden" name="date" value={today} />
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
      )}
    </dialog>
  );
}

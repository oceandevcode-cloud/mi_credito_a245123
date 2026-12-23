'use client';

import { useEffect, useRef, type FormEvent, type MouseEvent } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { SelectFieldCommon } from '@/components/common/SelectFieldCommon';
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

    if (paymentTarget && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLInputElement>('input[name="amount"]')?.focus();
    }
    if (!paymentTarget && dialog.open) dialog.close();
  }, [paymentTarget]);

  const pendingAmount = paymentTarget ? getPendingAmount(paymentTarget) : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    registerPayment({
      date: String(formData.get('date') ?? today),
      amount: Number(formData.get('amount')),
      method: formData.get('method') === 'Transferencia' ? 'Transferencia' : 'Efectivo',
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
          <div className={styles.header}>
            <div>
              <h2 id="payment-dialog-title" className={styles.title}>
                Registrar pago
              </h2>
              <p className={styles.subtitle}>
                {paymentTarget.name}, {paymentTarget.id}
              </p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Cerrar" onClick={closePaymentDialog}>
              <IconCommon name="close" size={18} />
            </button>
          </div>

          <dl className={styles.summary}>
            <div>
              <dt>Pago moda pendiente</dt>
              <dd>{formatCurrency(pendingAmount)}</dd>
            </div>
            <div>
              <dt>Saldo actual</dt>
              <dd>{formatCurrency(paymentTarget.balance)}</dd>
            </div>
          </dl>

          <div className={styles.fields}>
            <TextFieldCommon
              label="Importe (MXN)"
              name="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max={pendingAmount}
              defaultValue={pendingAmount}
              required
            />
            <TextFieldCommon label="Fecha de pago" name="date" type="date" defaultValue={today} required />
            <SelectFieldCommon label="Método" name="method" defaultValue="Efectivo">
              <option value="Efectivo">Efectivo</option>
              <option value="Transferencia">Transferencia</option>
            </SelectFieldCommon>
          </div>

          {notice?.tone === 'error' && (
            <p className={styles.error} role="alert">
              {notice.message}
            </p>
          )}

          <div className={styles.actions}>
            <ButtonCommon onClick={cancelPaymentDialog}>Cancelar</ButtonCommon>
            <ButtonCommon type="submit" variant="primary">
              Registrar pago
            </ButtonCommon>
          </div>
        </form>
      )}
    </dialog>
  );
}

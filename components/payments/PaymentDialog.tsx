'use client';

import { useEffect, useRef, type FormEvent, type MouseEvent, type PointerEvent } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { TextFieldCommon } from '@/components/common/TextFieldCommon';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { getPendingAmount } from '@/utils/credits/credit';
import styles from '@/components/payments/PaymentDialog.module.css';

export function PaymentDialog() {
  const {
    paymentTarget,
    paymentEditingItem,
    today,
    notice,
    registerPayment,
    closePaymentDialog,
  } = useCreditApp();
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startY: 0, offset: 0 });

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

    void registerPayment({
      date: today,
      amount: Number(formData.get('amount')),
      method: 'Efectivo',
    });
  }

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) closePaymentDialog();
  }

  function handleDragStart(event: PointerEvent<HTMLSpanElement>) {
    const sheet = sheetRef.current;
    if (!sheet) return;
    dragRef.current = { active: true, startY: event.clientY, offset: 0 };
    sheet.style.transition = 'none';
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDragMove(event: PointerEvent<HTMLSpanElement>) {
    if (!dragRef.current.active) return;
    const sheet = sheetRef.current;
    if (!sheet) return;
    const offset = Math.max(0, event.clientY - dragRef.current.startY);
    dragRef.current.offset = offset;
    sheet.style.transform = `translateY(${offset}px)`;
    event.preventDefault();
  }

  function handleDragEnd() {
    const sheet = sheetRef.current;
    if (!sheet || !dragRef.current.active) return;
    const shouldClose = dragRef.current.offset > 96;
    dragRef.current = { active: false, startY: 0, offset: 0 };

    if (shouldClose) {
      closePaymentDialog();
      return;
    }

    sheet.style.transition = 'transform 180ms ease-out';
    sheet.style.transform = 'translateY(0)';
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
          <span
            className={styles.handle}
            aria-hidden="true"
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
          />
          <div className={styles.header}>
            <div>
              <h2 id="payment-dialog-title" className={styles.title}>Registrar cobro</h2>
              <p className={styles.subtitle}>{paymentTarget.name}</p>
              <p className={styles.currency}>Importe recibido · MXN</p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Cerrar" onClick={closePaymentDialog}>
              <IconCommon name="close" size={25} />
            </button>
          </div>

          <div className={styles.fields}>
            <TextFieldCommon
              label="Importe recibido"
              name="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
               min="1"
               max={paymentTarget.balance}
              defaultValue={paymentEditingItem?.amount ?? pendingAmount}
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
              {paymentEditingItem ? 'Actualizar pago' : 'Agregar a aplicación'}
              {' · '}
              {formatCurrency(paymentEditingItem?.amount ?? pendingAmount)}
            </ButtonCommon>
          </div>
        </form>
      </div>
    </div>
  );
}

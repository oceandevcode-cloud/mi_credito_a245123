'use client';

import { useEffect, useRef } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { CreditStatusBadge } from '@/components/credits/CreditStatusBadge';
import type { Credit } from '@/types/credit';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate } from '@/utils/common/formatDate';
import { getBusinessDaysOverdue, getCreditStatus, getPendingAmount, getRegularizationAmount } from '@/utils/credits/credit';
import styles from '@/components/portfolio/CreditDetailDialog.module.css';

interface CreditDetailDialogProps {
  credit: Credit | undefined;
  today: string;
  holidays: string[];
  lastPaymentDate?: string;
  partialPaymentAmount?: number;
  endDate: string | null;
  showCollect?: boolean;
  onClose: () => void;
  onCollect: (credit: Credit) => void;
}

export function CreditDetailDialog({
  credit,
  today,
  holidays,
  lastPaymentDate,
  partialPaymentAmount = 0,
  endDate,
  showCollect = true,
  onClose,
  onCollect,
}: CreditDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (credit && !dialog.open) dialog.showModal();
    if (!credit && dialog.open) dialog.close();
  }, [credit]);

  const dueDate = credit && credit.balance > 0 ? credit.dueDate : null;
  const status = credit ? getCreditStatus(credit, today) : null;

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="credit-detail-title" onClose={onClose}>
      {credit && status && (
        <>
          <header className={styles.header}>
            <div>
              <p className={styles.reference}>Crédito {credit.id}</p>
              <h2 id="credit-detail-title">{credit.name}</h2>
              <CreditStatusBadge status={status} />
            </div>
            <form method="dialog">
              <ButtonCommon
                type="submit"
                variant="ghost"
                icon="close"
                className={styles.closeButton}
                aria-label="Cerrar detalle"
              />
            </form>
          </header>

          <dl className={styles.details}>
            <div><dt>Cartera actual</dt><dd>{formatCurrency(credit.balance)}</dd></div>
            <div><dt>Pago moda</dt><dd>{formatCurrency(credit.installment)}</dd></div>
            <div>
              <dt>{status === 'healthy' ? 'Cobranza del día' : 'Saldo pendiente'}</dt>
              <dd>{formatCurrency(getPendingAmount(credit))}</dd>
            </div>
            <div><dt>Para regularizar</dt><dd>{formatCurrency(getRegularizationAmount(credit, today))}</dd></div>
            {partialPaymentAmount > 0 && (
              <div><dt>Pago parcial</dt><dd>{formatCurrency(partialPaymentAmount)}</dd></div>
            )}
            <div><dt>Ejecutivo</dt><dd>{credit.promoter ?? 'Sin asignar'}</dd></div>
            <div><dt>Sucursal</dt><dd>{credit.bank ?? 'Sin sucursal'}</dd></div>
            <div><dt>Producto</dt><dd>{credit.product}</dd></div>
            <div><dt>Plazo</dt><dd>{credit.term ?? '—'}</dd></div>
            <div>
              <dt>Fecha inicio</dt>
              <dd>{credit.startDate ? <time dateTime={credit.startDate}>{formatLongDate(credit.startDate)}</time> : '—'}</dd>
            </div>
            <div>
              <dt>Fecha fin</dt>
              <dd>{endDate ? <time dateTime={endDate}>{formatLongDate(endDate)}</time> : '—'}</dd>
            </div>
            <div><dt>Pagos realizados</dt><dd>{credit.paymentNumber ?? 0}</dd></div>
            <div>
              <dt>Fecha pago</dt>
              <dd>{dueDate ? <time dateTime={dueDate}>{formatLongDate(dueDate)}</time> : '—'}</dd>
            </div>
            <div><dt>Días de atraso</dt><dd>{getBusinessDaysOverdue(credit.dueDate, today, holidays)}</dd></div>
            <div>
              <dt>Último pago</dt>
              <dd>{lastPaymentDate ? <time dateTime={lastPaymentDate}>{formatLongDate(lastPaymentDate)}</time> : 'Sin registro'}</dd>
            </div>
          </dl>
          {showCollect && credit.balance > 0 && (
            <div className={styles.actions}>
              <ButtonCommon variant="primary" onClick={() => {
                dialogRef.current?.close();
                onCollect(credit);
              }}>
                Cobrar
              </ButtonCommon>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}

'use client';

import { useState } from 'react';
import { BadgeCommon, type BadgeTone } from '@/components/common/BadgeCommon';
import { PanelCommon, PanelHeaderCommon } from '@/components/common/PanelCommon';
import { SearchFieldCommon } from '@/components/common/SearchFieldCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { PortfolioSelectFilter } from '@/components/portfolio/PortfolioSelectFilter';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { classNames } from '@/utils/common/classNames';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatMediumDate } from '@/utils/common/formatDate';
import { getPaymentTiming, type PaymentTiming } from '@/utils/payments/movement';
import { ManagerPaymentApplications } from '@/components/payments/ManagerPaymentApplications';
import type { PaymentApplicationReview } from '@/types/credit';
import styles from '@/components/payments/PaymentsView.module.css';

const TIMING_TONES: Record<PaymentTiming, BadgeTone> = {
  onTime: 'success',
  late: 'danger',
  early: 'info',
  unknown: 'neutral',
};

function uniqueSorted(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))))
    .sort((first, second) => first.localeCompare(second, 'es-MX'));
}

interface PaymentsViewProps {
  initialPaymentApplications?: PaymentApplicationReview[];
}

export function PaymentsView({ initialPaymentApplications = [] }: PaymentsViewProps) {
  const { role, clients, payments } = useCreditApp();
  const isAllScope = role.scope.type === 'all';
  const [query, setQuery] = useState('');
  const [advisor, setAdvisor] = useState('');
  const [branch, setBranch] = useState('');

  if (isAllScope) {
    return <ManagerPaymentApplications initialApplications={initialPaymentApplications} />;
  }

  const creditById = new Map(clients.map(credit => [credit.id, credit]));
  const movements = payments.map(payment => {
    const credit = creditById.get(payment.creditId);
    return {
      payment,
      advisor: payment.advisor ?? credit?.promoter ?? null,
      branch: credit?.bank ?? null,
    };
  });
  const advisors = uniqueSorted(movements.map(movement => movement.advisor));
  const branches = uniqueSorted(movements.map(movement => movement.branch));
  const normalizedQuery = query.trim().toLowerCase();
  const hasFilters = Boolean(normalizedQuery || (isAllScope && (advisor || branch)));

  const visibleMovements = movements.filter(movement => {
    const haystack = `${movement.payment.clientName} ${movement.payment.creditId} ${movement.payment.id}`.toLowerCase();
    if (normalizedQuery && !haystack.includes(normalizedQuery)) return false;
    if (!isAllScope) return true;
    if (advisor && movement.advisor !== advisor) return false;
    if (branch && movement.branch !== branch) return false;
    return true;
  });

  return (
    <>
    <PanelCommon aria-label="Movimientos de cobranza" className={styles.panel}>
      <h1 className={styles.visuallyHidden}>{isAllScope ? 'Movimientos' : 'Mis cobros'}</h1>
      <PanelHeaderCommon
        title="Pagos registrados"
        description={
          hasFilters
            ? `${visibleMovements.length} de ${movements.length} pagos con los filtros actuales`
            : `${movements.length} ${movements.length === 1 ? 'pago registrado' : 'pagos registrados'}`
        }
      />

      <div className={classNames(styles.toolbar, isAllScope && styles.managerToolbar)}>
        <SearchFieldCommon
          label="Buscar cliente o folio"
          placeholder="Cliente o folio…"
          value={query}
          onChange={setQuery}
          className={isAllScope ? styles.managerSearch : undefined}
        />
        {isAllScope && (
          <>
            <PortfolioSelectFilter
              name="ejecutivo"
              label="Ejecutivo"
              value={advisor}
              onChange={setAdvisor}
            >
              {advisors.map(value => <option key={value}>{value}</option>)}
            </PortfolioSelectFilter>
            <PortfolioSelectFilter
              name="sucursal"
              label="Sucursal"
              value={branch}
              onChange={setBranch}
            >
              {branches.map(value => <option key={value}>{value}</option>)}
            </PortfolioSelectFilter>
          </>
        )}
      </div>

      <div className={styles.toolbarLegend}>
        <ul className={styles.legend} aria-label="Referencia de días de atraso">
          <li>
            <span className={classNames(styles.swatch, styles.swatchOnTime)} aria-hidden="true" />
            En tiempo: 0
          </li>
          <li>
            <span className={classNames(styles.swatch, styles.swatchLate)} aria-hidden="true" />
            Atrasado: 1, 2…
          </li>
          <li>
            <span className={classNames(styles.swatch, styles.swatchEarly)} aria-hidden="true" />
            Anticipado: -1, -2…
          </li>
        </ul>
      </div>

      <TableCommon
        label="Movimientos de cobranza"
        className={styles.movementsTable}
        scrollable
        isEmpty={visibleMovements.length === 0}
        emptyMessage={
          movements.length === 0
            ? 'Aún no hay pagos registrados. Registra un cobro desde la cartera.'
            : 'No hay pagos que coincidan con la búsqueda o los filtros.'
        }
        footer={`Mostrando ${visibleMovements.length} de ${movements.length} pagos`}
        header={
          <tr>
            <th scope="col">Cliente</th>
            <th scope="col">Fecha de pago</th>
            <th scope="col">N.º de pago</th>
            <th scope="col" className={styles.amount}>Importe</th>
            <th scope="col">Días de atraso</th>
            <th scope="col">Asesor</th>
          </tr>
        }
      >
        {visibleMovements.map(({ payment, advisor: paymentAdvisor }) => {
          const timing = getPaymentTiming(payment);

          return (
            <tr key={payment.id}>
              <td>
                <span className={tableStyles.cellMain}>{payment.clientName}</span>
                <span className={tableStyles.cellMuted}>
                  {payment.creditId} · {payment.id}
                </span>
              </td>
              <td data-label="Fecha de pago" className={tableStyles.numeric}>
                <time dateTime={payment.date}>{formatMediumDate(payment.date)}</time>
              </td>
              <td data-label="N.º de pago" className={tableStyles.numeric}>
                {payment.installmentNumber ?? '—'}
              </td>
              <td data-label="Importe" className={classNames(tableStyles.numeric, styles.amount)}>
                <span className={tableStyles.cellMain}>{formatCurrency(payment.amount)}</span>
              </td>
              <td data-label="Días de atraso">
                <BadgeCommon
                  tone={TIMING_TONES[timing.timing]}
                  className={styles.timingBadge}
                  title={timing.daysLate === null ? timing.label : `${timing.label} (${timing.daysLate})`}
                  aria-label={
                    timing.daysLate === null
                      ? 'Sin fecha compromiso'
                      : `${timing.daysLate} días de atraso, ${timing.label}`
                  }
                >
                  {timing.daysLate ?? '—'}
                </BadgeCommon>
              </td>
              <td data-label="Asesor">{paymentAdvisor ?? 'Sin asignar'}</td>
            </tr>
          );
        })}
      </TableCommon>
    </PanelCommon>
    </>
  );
}

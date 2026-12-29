'use client';

import { useState } from 'react';
import type { Credit, CreditStatus, CreditStatusFilter } from '@/types/credit';
import type { IconName } from '@/types/icon';
import { IconCommon } from '@/components/common/IconCommon';
import { PanelCommon } from '@/components/common/PanelCommon';
import { SearchFieldCommon } from '@/components/common/SearchFieldCommon';
import { TableCommon } from '@/components/common/TableCommon';
import { CreditDetailDialog } from '@/components/portfolio/CreditDetailDialog';
import { PortfolioSelectFilter } from '@/components/portfolio/PortfolioSelectFilter';
import { STATUS_LABELS, STATUS_OPTIONS } from '@/constants/credits/creditStatus';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatNumericDate, formatShortDate } from '@/utils/common/formatDate';
import { classNames } from '@/utils/common/classNames';
import { getBusinessDaysOverdue, getCreditStatus, getPendingAmount, getRegularizationAmount } from '@/utils/credits/credit';
import styles from '@/components/portfolio/PortfolioTable.module.css';

interface ManagerFilters {
  advisors: string[];
  banks: string[];
  advisorFilter: string;
  branchFilter: string;
  setAdvisorFilter: (value: string) => void;
  setBranchFilter: (value: string) => void;
}

interface PortfolioTableProps {
  credits: Credit[];
  totalCount: number;
  today: string;
  holidays: string[];
  managerFilters: ManagerFilters;
  lastPaymentDates: ReadonlyMap<string, string>;
  partialPayments: ReadonlyMap<string, number>;
  paymentCounts: ReadonlyMap<string, number>;
  getEndDate: (credit: Credit) => string | null;
  searchQuery: string;
  statusFilter: CreditStatusFilter;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: CreditStatusFilter) => void;
  onCollect: (credit: Credit) => void;
}

function ManagerColumnLabel({ icon, children, end = false }: { icon: IconName; children: string; end?: boolean }) {
  return (
    <span className={classNames(styles.thInner, end && styles.thInnerEnd)}>
      <IconCommon name={icon} size={15} />
      <span className={styles.thText}>{children}</span>
    </span>
  );
}

export function PortfolioTable({
  credits,
  totalCount,
  today,
  holidays,
  managerFilters,
  lastPaymentDates,
  partialPayments,
  paymentCounts,
  getEndDate,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusChange,
  onCollect,
}: PortfolioTableProps) {
  const [detailId, setDetailId] = useState<string | null>(null);
  const detailCredit = credits.find(credit => credit.id === detailId);

  return (
    <PanelCommon aria-label="Créditos de clientes" className={styles.managerPanel}>
      <h1 className={styles.visuallyHidden}>Cartera de créditos</h1>

      <div className={classNames(styles.toolbar, styles.managerToolbar)}>
        <SearchFieldCommon
          label="Buscar cliente o folio"
          placeholder="Cliente o folio…"
          value={searchQuery}
          onChange={onSearchChange}
          className={styles.managerSearch}
        />
        <PortfolioSelectFilter
          name="estado"
          label="Estatus"
          value={statusFilter}
          onChange={value => onStatusChange(STATUS_OPTIONS.find(status => status === value) ?? '')}
          className={styles.managerFilter}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {STATUS_LABELS[status as CreditStatus]}
            </option>
          ))}
        </PortfolioSelectFilter>
        <PortfolioSelectFilter
          name="asesor"
          label="Ejecutivo"
          value={managerFilters.advisorFilter}
          onChange={managerFilters.setAdvisorFilter}
          className={styles.managerFilter}
        >
          {managerFilters.advisors.map(advisor => <option key={advisor}>{advisor}</option>)}
        </PortfolioSelectFilter>
        <PortfolioSelectFilter
          name="sucursal"
          label="Sucursal"
          value={managerFilters.branchFilter}
          onChange={managerFilters.setBranchFilter}
          className={styles.managerFilter}
        >
          {managerFilters.banks.map(bank => <option key={bank}>{bank}</option>)}
        </PortfolioSelectFilter>
      </div>

      <TableCommon
        label="Créditos de clientes"
        className={styles.managerTable}
        scrollable
        isEmpty={credits.length === 0}
        emptyMessage="No hay créditos que coincidan con la búsqueda o el filtro."
        footer={`Mostrando ${credits.length} de ${totalCount} créditos`}
        header={(
          <tr>
            <th scope="col"><ManagerColumnLabel icon="user">Cliente</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="users">Asignación</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="layers">Producto</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="coins">Capital</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="checkCircle">Pagos realizados</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="calendar">Inicio - fin</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="clock">Días de atraso</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="coins">Monto a regularizar</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="wallet">Pago moda</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="coins">Cobranza del día</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="calendar">Fecha de pago</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="shieldCheck">Estatus</ManagerColumnLabel></th>
            <th scope="col" className={styles.balanceHead}>
              <ManagerColumnLabel icon="coins" end>Cartera actual</ManagerColumnLabel>
            </th>
          </tr>
        )}
      >
        {credits.map(credit => {
          const status = getCreditStatus(credit, today);
          const endDate = getEndDate(credit);
          const businessDaysOverdue = getBusinessDaysOverdue(credit.dueDate, today, holidays);
          const regularizationAmount = getRegularizationAmount(credit, today);
          const collectionToday = getPendingAmount(credit);
          const isOverdue = status === 'overdue';

          return (
            <tr
              key={credit.id}
              className={styles.managerRow}
              data-overdue={isOverdue ? true : undefined}
              data-status={status}
            >
              <td className={classNames(styles.cell, styles.cellClient)} data-label="Cliente">
                <button
                  type="button"
                  className={styles.rowButton}
                  aria-haspopup="dialog"
                  aria-label={`Ver detalle de ${credit.name}, folio ${credit.id}`}
                  onClick={() => setDetailId(credit.id)}
                >
                  <span className={styles.clientAvatar} aria-hidden="true">{credit.name.trim().charAt(0).toUpperCase()}</span>
                  <span className={styles.clientInfo}>
                    <span className={styles.clientName}>{credit.name}</span>
                    <small className={styles.clientFolio}>{credit.id}</small>
                  </span>
                </button>
              </td>
              <td className={classNames(styles.cell, styles.cellAssignment)} data-label="Asignación">
                <span className={styles.cellStrong}>{credit.promoter ?? 'Sin asignar'}</span>
                <span className={styles.cellMuted}>{credit.bank ?? 'Sin sucursal'}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellProduct)} data-label="Producto">
                <span className={styles.cellStrong}>{credit.product}</span>
                <span className={styles.termLine}>Plazo: {credit.term ?? '—'}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellCapital)} data-label="Capital">
                <span className={styles.metricValue}>{formatCurrency(credit.principal)}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellPayments)} data-label="Pagos realizados">
                <span className={styles.metricValue}>{paymentCounts.get(credit.id) ?? 0}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellValidity)} data-label="Inicio - fin">
                <span className={styles.vigenciaRange}>
                  <span className={styles.vigenciaLine}>
                    {credit.startDate
                      ? <time dateTime={credit.startDate}>{formatNumericDate(credit.startDate)}</time>
                      : <span>—</span>}
                  </span>
                  <span className={classNames(styles.vigenciaLine, styles.vigenciaEnd)}>
                    <span className={styles.vigenciaArrow} aria-hidden="true">→</span>
                    {endDate
                      ? <time dateTime={endDate}>{formatNumericDate(endDate)}</time>
                      : <span>—</span>}
                  </span>
                </span>
              </td>
              <td className={classNames(styles.cell, styles.cellDelay)} data-label="Días de atraso">
                <span className={styles.metricValue}>{businessDaysOverdue}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellRegularize)} data-label="Monto a regularizar">
                <span className={styles.metricValue}>{formatCurrency(regularizationAmount)}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellPayment)} data-label="Pago moda">
                <span className={styles.metricValue}>{formatCurrency(credit.installment)}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellCollection)} data-label="Cobranza del día">
                <span className={styles.metricValue}>{formatCurrency(collectionToday)}</span>
              </td>
              <td className={classNames(styles.cell, styles.cellPaymentDate)} data-label="Fecha de pago">
                <span className={styles.metricValue}>
                  {credit.dueDate
                    ? <time dateTime={credit.dueDate}>{formatShortDate(credit.dueDate)}</time>
                    : '—'}
                </span>
              </td>
              <td className={classNames(styles.cell, styles.cellStatus)} data-label="Estatus">
                <span className={classNames(styles.statusPill, isOverdue ? styles.statusOverdue : styles.statusHealthy)}>
                  <i aria-hidden="true" />
                  {STATUS_LABELS[status]}
                </span>
              </td>
              <td className={classNames(styles.cell, styles.cellBalance)} data-label="Cartera actual">
                <span className={styles.balanceBlock}>
                  <span className={styles.balanceValue}>{formatCurrency(credit.balance)}</span>
                  <IconCommon name="chevronRight" size={17} className={styles.balanceChevron} />
                </span>
              </td>
            </tr>
          );
        })}
      </TableCommon>

      <CreditDetailDialog
        credit={detailCredit}
        today={today}
        holidays={holidays}
        lastPaymentDate={detailId ? lastPaymentDates.get(detailId) : undefined}
        partialPaymentAmount={detailId ? partialPayments.get(detailId) ?? 0 : 0}
        endDate={detailCredit ? getEndDate(detailCredit) : null}
        onClose={() => setDetailId(null)}
        onCollect={onCollect}
      />
    </PanelCommon>
  );
}

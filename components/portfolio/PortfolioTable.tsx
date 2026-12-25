'use client';

import { useState } from 'react';
import type { Credit, CreditStatus, CreditStatusFilter } from '@/types/credit';
import type { IconName } from '@/types/icon';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { PanelCommon, PanelHeaderCommon } from '@/components/common/PanelCommon';
import { PersonCellCommon } from '@/components/common/PersonCellCommon';
import { SearchFieldCommon } from '@/components/common/SearchFieldCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { CreditStatusBadge } from '@/components/credits/CreditStatusBadge';
import { CreditDetailDialog } from '@/components/portfolio/CreditDetailDialog';
import { PortfolioSelectFilter } from '@/components/portfolio/PortfolioSelectFilter';
import { STATUS_LABELS, STATUS_OPTIONS } from '@/constants/credits/creditStatus';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate, formatNumericDate, formatShortDate } from '@/utils/common/formatDate';
import { classNames } from '@/utils/common/classNames';
import { getCreditStatus, getDaysOverdue, getPendingAmount, getRegularizationAmount } from '@/utils/credits/credit';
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
  managerFilters?: ManagerFilters;
  lastPaymentDates: ReadonlyMap<string, string>;
  partialPayments: ReadonlyMap<string, number>;
  getEndDate: (credit: Credit) => string | null;
  searchQuery: string;
  statusFilter: CreditStatusFilter;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: CreditStatusFilter) => void;
  onCollect: (credit: Credit) => void;
}

function getStatusIcon(status: CreditStatus): IconName {
  return status === 'overdue' ? 'alertCircle' : 'checkCircle';
}

function formatStatusNote(
  credit: Credit,
  status: CreditStatus,
  today: string,
  daysOverdue: number | null,
): string {
  if (status === 'overdue') {
    const days = Math.max(1, daysOverdue ?? 0);
    return `${days} ${days === 1 ? 'día' : 'días'} de atraso`;
  }
  if (!credit.balance) return 'Sin adeudo';
  if (!credit.dueDate) return 'Al corriente';
  if (credit.dueDate === today) return 'Vence hoy';

  const days = Math.max(
    1,
    Math.round((Date.parse(`${credit.dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000),
  );
  return `En ${days} ${days === 1 ? 'día' : 'días'}`;
}

function ManagerColumnLabel({ icon, children, end = false }: { icon: IconName; children: string; end?: boolean }) {
  return (
    <span className={classNames(styles.thInner, end && styles.thInnerEnd)}>
      <IconCommon name={icon} size={15} />
      {children}
    </span>
  );
}

export function PortfolioTable({
  credits,
  totalCount,
  today,
  managerFilters,
  lastPaymentDates,
  partialPayments,
  getEndDate,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusChange,
  onCollect,
}: PortfolioTableProps) {
  const [detailId, setDetailId] = useState<string | null>(null);
  const detailCredit = credits.find(credit => credit.id === detailId);
  const paymentLabel = 'Pago moda';
  const balanceLabel = 'Cartera actual';

  return (
    <PanelCommon
      aria-label="Créditos de clientes"
      className={managerFilters ? styles.managerPanel : styles.executivePanel}
    >
      {managerFilters ? <h1 className={styles.visuallyHidden}>Cartera de créditos</h1> : <PanelHeaderCommon
        title="Créditos de clientes"
        description={`Vista de cartera al ${formatLongDate(today)}`}
      />}

      <div className={classNames(
        styles.toolbar,
        managerFilters ? styles.managerToolbar : styles.executiveToolbar,
      )}>
        <SearchFieldCommon
          label="Buscar cliente o folio"
          placeholder="Cliente o folio…"
          value={searchQuery}
          onChange={onSearchChange}
          className={managerFilters ? styles.managerSearch : undefined}
        />
        <PortfolioSelectFilter
          name="estado"
          label="Estatus"
          value={statusFilter}
           onChange={value => onStatusChange(STATUS_OPTIONS.find(status => status === value) ?? '')}
          className={managerFilters ? styles.managerFilter : undefined}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {STATUS_LABELS[status as CreditStatus]}
            </option>
          ))}
        </PortfolioSelectFilter>
        {managerFilters && (
          <>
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
          </>
        )}
      </div>

      <TableCommon
        label="Créditos de clientes"
        className={managerFilters ? styles.managerTable : undefined}
        scrollable={Boolean(managerFilters)}
        isEmpty={credits.length === 0}
        emptyMessage="No hay créditos que coincidan con la búsqueda o el filtro."
        footer={`Mostrando ${credits.length} de ${totalCount} créditos`}
        header={managerFilters ? (
          <tr>
            <th scope="col"><ManagerColumnLabel icon="user">Cliente</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="users">Asignación</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="layers">Crédito</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="calendar">Vigencia</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="calendar">Próximo pago</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="chart">Progreso</ManagerColumnLabel></th>
            <th scope="col"><ManagerColumnLabel icon="shieldCheck">Estatus</ManagerColumnLabel></th>
             <th scope="col" className={styles.balanceHead}><ManagerColumnLabel icon="coins" end>Cartera actual</ManagerColumnLabel></th>
          </tr>
        ) : (
          <tr>
            <th scope="col">Cliente</th>
            <th scope="col">Producto</th>
            <th scope="col">Próximo pago</th>
             <th scope="col" className={styles.amount}>{paymentLabel}</th>
             <th scope="col" className={styles.amount}>Saldo pendiente</th>
             <th scope="col" className={styles.amount}>{balanceLabel}</th>
            <th scope="col">Estado</th>
            <th scope="col">Acción</th>
          </tr>
        )}
      >
        {credits.map(credit => {
          const status = getCreditStatus(credit, today);
          const hasPendingBalance = credit.balance > 0;
          const daysOverdue = getDaysOverdue(credit, today);
          const endDate = managerFilters ? getEndDate(credit) : null;
          const pendingAmount = getPendingAmount(credit);
          const regularizationAmount = getRegularizationAmount(credit, today);
          const partialPaymentAmount = partialPayments.get(credit.id) ?? 0;
          const term = credit.term;
          const progress = term && credit.paymentNumber !== undefined
            ? Math.min(100, Math.max(0, (credit.paymentNumber / term) * 100))
            : null;

          if (managerFilters) {
            return (
              <tr
                key={credit.id}
                className={styles.managerRow}
                data-overdue={status === 'overdue' ? true : undefined}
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
                <td className={classNames(styles.cell, styles.cellProduct)} data-label="Crédito">
                  <span className={styles.cellStrong}>{credit.product}</span>
                  {term ? <span className={styles.cellMuted}>{term} plazos</span> : null}
                </td>
                <td className={classNames(styles.cell, styles.cellTerm)} data-label="Vigencia">
                  <span className={styles.vigenciaStart}>
                    {credit.startDate ? <time dateTime={credit.startDate}>{formatNumericDate(credit.startDate)}</time> : '—'}
                  </span>
                  <span className={styles.vigenciaEnd}>
                    {endDate ? <time dateTime={endDate}>{formatNumericDate(endDate)}</time> : '—'}
                  </span>
                </td>
                <td className={classNames(styles.cell, styles.cellNext)} data-label="Próximo pago">
                  {hasPendingBalance && credit.dueDate ? (
                    <>
                      <span className={styles.cellStrong}>
                        <time dateTime={credit.dueDate}>{formatShortDate(credit.dueDate)}</time>
                      </span>
                      <span className={styles.cellMuted}>{formatCurrency(pendingAmount)}</span>
                    </>
                  ) : <span className={styles.cellMuted}>Sin pagos</span>}
                </td>
                <td className={classNames(styles.cell, styles.cellProgress)} data-label="Progreso">
                  {progress !== null ? (
                    <span
                      className={styles.progressGroup}
                      role="progressbar"
                      aria-label={`Progreso: ${credit.paymentNumber} de ${term} pagos`}
                      aria-valuemin={0}
                      aria-valuemax={term}
                      aria-valuenow={credit.paymentNumber}
                    >
                      <span className={styles.progressText}>{credit.paymentNumber}/{term} pagos</span>
                      <span className={styles.progressTrack} aria-hidden="true">
                        <span className={styles.progressFill} style={{ width: `${progress}%` }} />
                      </span>
                    </span>
                  ) : <span className={styles.cellMuted}>—</span>}
                  {partialPaymentAmount > 0 && (
                    <span
                      className={styles.partialAmount}
                      title={`Pago parcial aplicado al pago pendiente: ${formatCurrency(partialPaymentAmount)}`}
                    >
                      Pago parcial {formatCurrency(partialPaymentAmount)}
                    </span>
                  )}
                  <span
                    className={classNames(
                      styles.regularizeAmount,
                      regularizationAmount === 0 && styles.regularizeZero,
                    )}
                  >
                    Regularizar {formatCurrency(regularizationAmount)}
                  </span>
                </td>
                <td className={classNames(styles.cell, styles.cellStatus)} data-label="Estatus">
                  <span className={styles.statusBlock}>
                    <IconCommon name={getStatusIcon(status)} size={18} className={styles.statusIcon} />
                    <span className={styles.statusCopy}>
                      <span className={styles.statusLabel}>{STATUS_LABELS[status]}</span>
                      <span className={styles.statusDetail}>
                        {formatStatusNote(credit, status, today, daysOverdue)}
                      </span>
                    </span>
                  </span>
                </td>
                <td className={classNames(styles.cell, styles.cellBalance)} data-label="Saldo actual">
                  <span className={styles.balanceBlock}>
                    <span className={styles.balanceValue}>{formatCurrency(credit.balance)}</span>
                    <IconCommon name="chevronRight" size={17} className={styles.balanceChevron} />
                  </span>
                </td>
              </tr>
            );
          }

          return (
            <tr key={credit.id}>
              <td>
                <PersonCellCommon name={credit.name} meta={credit.id} />
              </td>
              <td data-label="Producto">{credit.product}</td>
              <td data-label="Próximo pago" className={tableStyles.numeric}>
                {hasPendingBalance && credit.dueDate ? (
                  <time dateTime={credit.dueDate}>{formatShortDate(credit.dueDate)}</time>
                ) : '—'}
              </td>
              <td data-label={paymentLabel} className={tableStyles.numeric}>
                {formatCurrency(credit.installment)}
              </td>
              <td data-label="Saldo pendiente" className={tableStyles.numeric}>
                {formatCurrency(pendingAmount)}
              </td>
              <td data-label={balanceLabel} className={tableStyles.numeric}>
                <span className={tableStyles.cellMain}>{formatCurrency(credit.balance)}</span>
              </td>
              <td data-label="Estado">
                <CreditStatusBadge status={status} />
              </td>
              <td>
                {hasPendingBalance && (
                  <ButtonCommon
                    variant="ghost"
                    size="small"
                    icon="arrow"
                    iconPosition="end"
                    aria-label={`Cobrar a ${credit.name}`}
                    onClick={() => onCollect(credit)}
                  >
                    Cobrar
                  </ButtonCommon>
                )}
              </td>
            </tr>
          );
        })}
      </TableCommon>
      {managerFilters && (
        <CreditDetailDialog
          credit={detailCredit}
          today={today}
          lastPaymentDate={detailId ? lastPaymentDates.get(detailId) : undefined}
          partialPaymentAmount={detailId ? partialPayments.get(detailId) ?? 0 : 0}
          endDate={detailCredit ? getEndDate(detailCredit) : null}
          onClose={() => setDetailId(null)}
          onCollect={onCollect}
        />
      )}
    </PanelCommon>
  );
}

'use client';

import { useMemo, useState } from 'react';
import type { Credit, PaymentApplication } from '@/types/credit';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatShortDate } from '@/utils/common/formatDate';
import { getBusinessDaysOverdue, getCreditStatus, getPendingAmount } from '@/utils/credits/credit';
import type { PortfolioSummary } from '@/utils/portfolio/summarizePortfolio';
import { PaymentApplicationReviewSheet } from '@/components/portfolio/PaymentApplicationReviewSheet';
import styles from '@/components/portfolio/ExecutivePortfolioView.module.css';

type PortfolioTab = 'all' | 'due' | 'settled';

interface ExecutivePortfolioViewProps {
  credits: Credit[];
  summary: PortfolioSummary;
  today: string;
  holidays: string[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onCollect: (credit: Credit) => void;
  paymentApplication: PaymentApplication | null;
  onSubmitApplication: () => Promise<boolean>;
  onEditApplicationItem: (credit: Credit, item: PaymentApplication['items'][number]) => void;
  onRemoveApplicationItem: (itemId: string) => Promise<boolean>;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();
}

export function ExecutivePortfolioView({
  credits,
  summary,
  today,
  holidays,
  searchQuery,
  onSearchChange,
  onCollect,
  paymentApplication,
  onSubmitApplication,
  onEditApplicationItem,
  onRemoveApplicationItem,
}: ExecutivePortfolioViewProps) {
  const [tab, setTab] = useState<PortfolioTab>('due');
  const [reviewOpen, setReviewOpen] = useState(false);
  const healthyShare = summary.totalBalance > 0
    ? Math.round((summary.healthyBalance / summary.totalBalance) * 100)
    : 0;
  const overdueShare = summary.totalBalance > 0
    ? Math.round((summary.overdueBalance / summary.totalBalance) * 100)
    : 0;
  const applicationTotal = paymentApplication?.items.reduce((total, item) => total + item.amount, 0) ?? 0;

  const visibleCredits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return credits.filter(credit => {
      const matchesQuery = `${credit.name} ${credit.id}`.toLowerCase().includes(query);
      const hasApplicationPayment = paymentApplication?.items.some(item => item.creditNumber === credit.id) ?? false;
      const isOverdue = !credit.dueDate || credit.dueDate < today;
      const isDueToday = credit.dueDate === today;
      const matchesTab =
          tab === 'all' ||
          (tab === 'due' && credit.balance > 0 && !hasApplicationPayment && (isDueToday || isOverdue)) ||
          (tab === 'settled' && (credit.balance <= 0 || hasApplicationPayment));
      return matchesQuery && matchesTab;
    });
  }, [credits, paymentApplication, searchQuery, tab, today]);

  const dueTodayCredits = tab === 'due'
    ? visibleCredits.filter(credit => credit.dueDate === today)
    : [];
  const overdueCredits = tab === 'due'
    ? visibleCredits.filter(credit => !credit.dueDate || credit.dueDate < today)
    : [];

  const renderCreditCard = (credit: Credit) => {
    const status = getCreditStatus(credit, today);
    const isSettled = credit.balance <= 0;
    const isOverdue = !credit.dueDate || credit.dueDate < today;
    const isDueToday = credit.dueDate === today;
    const canCollect = !paymentApplication || paymentApplication.status === 'draft';
    const applicationItem = paymentApplication?.items.find(item => item.creditNumber === credit.id);
    const isCollectible = isOverdue || isDueToday || Boolean(applicationItem);
    const pendingAmount = isCollectible ? getPendingAmount(credit) : 0;
    const collectionAmount = status === 'overdue'
      ? Math.max(credit.regularizationAmount ?? pendingAmount, pendingAmount)
      : pendingAmount;
    const businessDaysOverdue = getBusinessDaysOverdue(credit.dueDate, today, holidays);
    const statusClass = status === 'settled'
      ? styles.settledStatus
      : status === 'overdue'
        ? styles.overdueStatus
        : styles.pendingStatus;
    const statusLabel = status === 'settled'
      ? 'Liquidado'
      : status === 'overdue'
        ? 'Mora'
        : 'Sano';

    return (
      <article className={styles.card} key={credit.id}>
        <div className={styles.cardTop}>
          <span className={styles.avatar} aria-hidden="true">{initials(credit.name)}</span>
          <div className={styles.client}>
            <strong>{credit.name}</strong>
            <span>{credit.id} · {credit.product}</span>
          </div>
          <span className={statusClass}>
            <i aria-hidden="true" />
            {statusLabel}
          </span>
        </div>
        <div className={styles.cardBottom}>
          {(isOverdue || isDueToday) && (
            <div>
              <span>{isOverdue ? 'Regularizar' : 'Cobranza del día'}</span>
              <strong>{formatCurrency(collectionAmount)}</strong>
            </div>
          )}
          <div>
            <span>Pago moda</span>
            <strong>{formatCurrency(credit.installment)}</strong>
          </div>
          <div>
            <span>Fecha de pago</span>
            <strong>{formatShortDate(credit.dueDate ?? '')}</strong>
          </div>
          <div>
            <span>Días de atraso</span>
            <strong>{businessDaysOverdue}</strong>
          </div>
          <div>
            <span>Cartera actual</span>
            <strong>{formatCurrency(credit.balance)}</strong>
          </div>
          {!isSettled && canCollect && applicationItem && (
            <ButtonCommon
              type="button"
              variant="ghost"
              icon="edit"
              className={styles.collectButton}
              onClick={() => onEditApplicationItem(credit, applicationItem)}
            >
              Editar · {formatCurrency(applicationItem.amount)}
            </ButtonCommon>
          )}
          {!isSettled && canCollect && !applicationItem && isCollectible && (
            <ButtonCommon
              type="button"
              variant="ghost"
              icon="coins"
              className={styles.collectButton}
              onClick={() => onCollect(credit)}
            >
              Cobrar
            </ButtonCommon>
          )}
        </div>
      </article>
    );
  };

  if (reviewOpen && paymentApplication) {
    return (
      <PaymentApplicationReviewSheet
        application={paymentApplication}
        credits={credits}
        readOnly={paymentApplication.status === 'submitted'}
        onClose={() => setReviewOpen(false)}
        onEdit={(credit, item) => {
          onEditApplicationItem(credit, item);
        }}
        onRemove={onRemoveApplicationItem}
        onSubmit={onSubmitApplication}
      />
    );
  }

  return (
    <div className={styles.view}>
      <section className={styles.summary} aria-label="Resumen de cartera">
        <div className={styles.summaryMetric}>
            <p>Cobranza del día</p>
            <div className={styles.amountRow}>
              <strong>{formatCurrency(summary.dueTodayAmount)}</strong>
              <span>{summary.dueTodayCount}</span>
          </div>
        </div>
        <div className={styles.summaryMetric}>
          <p>Cartera actual</p>
          <strong>{formatCurrency(summary.totalBalance)}</strong>
        </div>
        <div className={styles.health}>
          <div className={styles.healthLabels}>
            <span>Cartera sana <strong>{healthyShare}%</strong></span>
            <span>Cartera mora <strong>{overdueShare}%</strong></span>
          </div>
          <div className={styles.healthBar} aria-label={`Cartera sana ${healthyShare}%, cartera en mora ${overdueShare}%`}>
            <span className={styles.healthyBar} style={{ width: `${healthyShare}%` }} />
            <span className={styles.overdueBar} style={{ width: `${overdueShare}%` }} />
          </div>
        </div>
      </section>

      <div className={styles.searchRow}>
        <label className={styles.search}>
          <IconCommon name="search" size={20} />
          <span className={styles.visuallyHidden}>Buscar cliente o folio</span>
          <input
            type="search"
            placeholder="Buscar cliente o folio…"
            value={searchQuery}
            onChange={event => onSearchChange(event.target.value)}
          />
        </label>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Filtrar cartera">
        {([
          ['all', 'Todos'],
          ['due', 'Por cobrar'],
          ['settled', 'Cobrados'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? styles.activeTab : undefined}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {paymentApplication?.status === 'draft' && paymentApplication.items.length > 0 && (
        <>
          <section className={styles.applicationBar} aria-label="Aplicación de pagos del día">
            <div>
              <strong>{formatCurrency(applicationTotal)}</strong>
              <span>{paymentApplication.items.length} pagos por enviar</span>
            </div>
            <ButtonCommon
              type="button"
              variant="primary"
              onClick={() => setReviewOpen(true)}
            >
              Revisar
            </ButtonCommon>
          </section>
        </>
      )}
      {paymentApplication?.status === 'submitted' && (
        <div className={styles.applicationSubmittedBar} role="status">
          <IconCommon name="clock" size={19} />
          <span>Aplicación pendiente de aprobación</span>
          <ButtonCommon
            type="button"
            variant="ghost"
            icon="eye"
            onClick={() => setReviewOpen(true)}
          >
            Ver aplicación
          </ButtonCommon>
        </div>
      )}
      <section className={styles.cards} aria-label="Créditos de clientes">
        {tab === 'due' ? (
          <>
            {dueTodayCredits.length > 0 && (
              <section className={styles.collectionSection}>
                <div className={styles.collectionDivider}>
                  <span>Cobranza del día</span>
                </div>
                {dueTodayCredits.map(renderCreditCard)}
              </section>
            )}
            {overdueCredits.length > 0 && (
              <section className={styles.collectionSection}>
                <div className={styles.collectionDivider}>
                  <span>Atrasos</span>
                </div>
                {overdueCredits.map(renderCreditCard)}
              </section>
            )}
          </>
        ) : visibleCredits.map(renderCreditCard)}
        {visibleCredits.length === 0 && (
          <div className={styles.empty}>
            No hay créditos que coincidan con la búsqueda.
          </div>
        )}
      </section>
    </div>
  );
}

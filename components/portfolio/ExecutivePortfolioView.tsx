'use client';

import { useMemo, useState } from 'react';
import type { Credit, PaymentApplication } from '@/types/credit';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { IconCommon } from '@/components/common/IconCommon';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatLongDate } from '@/utils/common/formatDate';
import { getCreditStatus, getPendingAmount } from '@/utils/credits/credit';
import type { PortfolioSummary } from '@/utils/portfolio/summarizePortfolio';
import styles from '@/components/portfolio/ExecutivePortfolioView.module.css';

type PortfolioTab = 'all' | 'due' | 'settled';

interface ExecutivePortfolioViewProps {
  credits: Credit[];
  totalCount: number;
  summary: PortfolioSummary;
  today: string;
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
  totalCount,
  summary,
  today,
  searchQuery,
  onSearchChange,
  onCollect,
  paymentApplication,
  onSubmitApplication,
  onEditApplicationItem,
  onRemoveApplicationItem,
}: ExecutivePortfolioViewProps) {
  const [tab, setTab] = useState<PortfolioTab>('due');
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
        const matchesTab =
          tab === 'all' ||
          (tab === 'due' && credit.balance > 0) ||
          (tab === 'settled' && credit.balance <= 0);
      return matchesQuery && matchesTab;
    });
  }, [credits, searchQuery, tab]);

  return (
    <div className={styles.view}>
      <section className={styles.summary} aria-label="Resumen de cartera">
        <div className={styles.summaryMetric}>
          <p>Cobranza de hoy</p>
          <div className={styles.amountRow}>
            <strong>{formatCurrency(summary.amountDueNow)}</strong>
            <span>{summary.dueNowCount}</span>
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

      {paymentApplication && (
        <>
          {paymentApplication.items.length > 0 && (
            <div className={styles.applicationItems} aria-label="Pagos de la aplicación">
              {paymentApplication.items.map(item => {
                const credit = credits.find(candidate => candidate.id === item.creditNumber);
                return (
                  <article className={styles.applicationItem} key={item.id}>
                    <div>
                      <span>Pago recibido</span>
                      <strong>{formatCurrency(item.amount)}</strong>
                      {credit && <small>{credit.name} · {credit.id}</small>}
                    </div>
                    {paymentApplication.status === 'draft' && credit && (
                      <div className={styles.applicationItemActions}>
                        <ButtonCommon
                          type="button"
                          variant="ghost"
                          onClick={() => onEditApplicationItem(credit, item)}
                        >
                          Editar
                        </ButtonCommon>
                        <button
                          type="button"
                          className={styles.removeButton}
                          onClick={() => void onRemoveApplicationItem(item.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
          <section className={styles.applicationBar} aria-label="Aplicación de pagos del día">
            <div>
              <strong>{formatCurrency(applicationTotal)}</strong>
              <span>{paymentApplication.items.length} pagos por enviar</span>
            </div>
            {paymentApplication.status === 'draft' ? (
              <ButtonCommon type="button" variant="primary" onClick={() => void onSubmitApplication()}>
                Revisar
              </ButtonCommon>
            ) : (
              <span className={styles.applicationSent}>Enviada al gerente</span>
            )}
          </section>
        </>
      )}

      <section className={styles.cards} aria-label="Créditos de clientes">
        {visibleCredits.map(credit => {
          const status = getCreditStatus(credit, today);
          const isSettled = credit.balance <= 0;
          const canCollect = !paymentApplication || paymentApplication.status === 'draft';
          const pendingAmount = getPendingAmount(credit);

          return (
            <article className={styles.card} key={credit.id}>
              <div className={styles.cardTop}>
                <span className={styles.avatar} aria-hidden="true">{initials(credit.name)}</span>
                <div className={styles.client}>
                  <strong>{credit.name}</strong>
                  <span>{credit.id} · {credit.product}</span>
                </div>
                <span className={isSettled ? styles.settledStatus : status === 'overdue' ? styles.overdueStatus : styles.pendingStatus}>
                  <i aria-hidden="true" />
                  {isSettled ? 'Cobrado' : status === 'overdue' ? 'Vencido' : 'Pendiente'}
                </span>
              </div>
              <div className={styles.cardBottom}>
                <div>
                  <span>Cuota</span>
                  <strong>{formatCurrency(pendingAmount)}</strong>
                </div>
                <div>
                  <span>Saldo actual</span>
                  <strong>{formatCurrency(credit.balance)}</strong>
                </div>
                {!isSettled && canCollect && (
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
                {!isSettled && !canCollect && (
                  <span className={styles.collectDisabled}>Aplicación enviada</span>
                )}
              </div>
            </article>
          );
        })}
        {visibleCredits.length === 0 && (
          <div className={styles.empty}>
            No hay créditos que coincidan con la búsqueda.
          </div>
        )}
      </section>
      <p className={styles.footer}>Mostrando {visibleCredits.length} de {totalCount} créditos · {formatLongDate(today)}</p>
    </div>
  );
}

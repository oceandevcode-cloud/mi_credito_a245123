'use client';

import { useRouter } from 'next/navigation';
import { useState, type FocusEvent, type FormEvent, type KeyboardEvent } from 'react';
import { ButtonLinkCommon } from '@/components/common/ButtonLinkCommon';
import { SearchFieldCommon } from '@/components/common/SearchFieldCommon';
import { ClientCreditHistory } from '@/components/clients/ClientCreditHistory';
import { ClientProfileCard } from '@/components/clients/ClientProfileCard';
import { ClientStatusBadge } from '@/components/clients/ClientStatusBadge';
import { CurrentCreditPanel } from '@/components/clients/CurrentCreditPanel';
import { PortfolioSelectFilter } from '@/components/portfolio/PortfolioSelectFilter';
import { CLIENT_STATUS_LABELS, CLIENT_STATUS_OPTIONS, type ClientStatus } from '@/constants/clients/clientStatus';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import {
  filterDirectoryClients,
  buildDirectorySearch,
  getDirectoryFilterOptions,
  parseDirectoryFilters,
  type DirectoryFilters,
} from '@/utils/clients/clientDirectory';
import {
  getClientCredits,
  getPaymentsForCredits,
  pickCurrentCredit,
  sortClientCredits,
} from '@/utils/clients/clientDetail';
import { getInitials } from '@/utils/common/getInitials';
import styles from '@/components/clients/ClientDetail.module.css';

interface ClientDetailViewProps {
  clientId: string;
  /** Normalized directory query (`?q=...&ejecutivo=...`) carried from the clients table. */
  directorySearch?: string;
}

interface DetailSearchProps {
  directorySearch: string;
  clients: ReturnType<typeof useCreditApp>['clients'];
  managerView: boolean;
}

const SEARCH_RESULT_LIMIT = 8;

function DetailSearch({ directorySearch, clients, managerView }: DetailSearchProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<DirectoryFilters>(() =>
    parseDirectoryFilters(new URLSearchParams(directorySearch)),
  );
  const [isOpen, setIsOpen] = useState(false);
  const filterOptions = getDirectoryFilterOptions(clients);
  const allMatches = filterDirectoryClients(clients, filters, managerView);
  const matches = allMatches.slice(0, SEARCH_RESULT_LIMIT);
  const hasFilters = Boolean(
    filters.status || filters.advisor || filters.branch || filters.product,
  );
  const hasRefinement = Boolean(filters.query.trim() || (managerView && hasFilters));

  function updateFilter(patch: Partial<DirectoryFilters>) {
    setFilters(current => ({ ...current, ...patch }));
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasRefinement) return;
    if (allMatches[0]) {
      router.push(`/clients/${allMatches[0].id}${buildDirectorySearch(filters)}`);
      close();
      return;
    }
    router.push(`/clients${buildDirectorySearch(filters)}`);
    close();
  }

  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== 'Escape') return;
    close();
    (event.target as HTMLElement).blur();
  }

  function selectClient(id: string) {
    router.push(`/clients/${id}${buildDirectorySearch(filters)}`);
    close();
  }

  return (
    <form
      className={styles.detailSearchForm}
      onSubmit={handleSubmit}
      onFocus={() => setIsOpen(true)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      role="search"
    >
      <SearchFieldCommon
        label="Buscar cliente o folio"
        placeholder="Cliente o folio…"
        value={filters.query}
        onChange={value => updateFilter({ query: value })}
        className={styles.detailSearch}
      />
      {isOpen && (
        <div className={styles.searchPanel}>
          {managerView && (
            <div className={styles.searchFilters} aria-label="Filtros de clientes">
              <PortfolioSelectFilter
                name="estado"
                label="Estado"
                value={filters.status}
                onChange={value => updateFilter({ status: value as ClientStatus | '' })}
                className={styles.searchFilter}
              >
                {CLIENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {CLIENT_STATUS_LABELS[status]}
                  </option>
                ))}
              </PortfolioSelectFilter>
              <PortfolioSelectFilter
                name="ejecutivo"
                label="Ejecutivo"
                value={filters.advisor}
                onChange={value => updateFilter({ advisor: value })}
                className={styles.searchFilter}
              >
                {filterOptions.advisors.map(advisor => <option key={advisor}>{advisor}</option>)}
              </PortfolioSelectFilter>
              <PortfolioSelectFilter
                name="sucursal"
                label="Sucursal"
                value={filters.branch}
                onChange={value => updateFilter({ branch: value })}
                className={styles.searchFilter}
              >
                {filterOptions.branches.map(branch => <option key={branch}>{branch}</option>)}
              </PortfolioSelectFilter>
              <PortfolioSelectFilter
                name="producto"
                label="Producto"
                value={filters.product}
                onChange={value => updateFilter({ product: value })}
                className={styles.searchFilter}
              >
                {filterOptions.products.map(product => <option key={product}>{product}</option>)}
              </PortfolioSelectFilter>
            </div>
          )}

          <div className={styles.searchSummary}>
            <span>{hasRefinement ? 'Clientes encontrados' : 'Todos los clientes'}</span>
            <small>{allMatches.length} {allMatches.length === 1 ? 'cliente' : 'clientes'}</small>
          </div>

          {matches.length > 0 ? (
            <div className={styles.searchList} role="listbox" aria-label="Clientes encontrados">
              {matches.map(client => (
                <button
                  key={client.id}
                  className={styles.searchResult}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => selectClient(client.id)}
                >
                  <span className={styles.searchResultInitials} aria-hidden="true">
                    {getInitials(client.name)}
                  </span>
                  <span className={styles.searchResultInfo}>
                    <strong>{client.name}</strong>
                    <small>{client.id} · {client.phone ?? 'Sin teléfono'}</small>
                  </span>
                  <span className={styles.searchResultMeta}>
                    <span>{client.bank ?? 'Sin sucursal'}</span>
                    <span>{client.product}</span>
                    <span>{client.promoter ?? 'Sin ejecutivo'}</span>
                  </span>
                  <ClientStatusBadge credit={client} />
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.searchEmpty}>No hay clientes con esa búsqueda o filtros.</p>
          )}

          {allMatches.length > matches.length && (
            <p className={styles.searchHint}>
              Mostrando {matches.length} de {allMatches.length}. Afina la búsqueda o los filtros.
            </p>
          )}
        </div>
      )}
    </form>
  );
}

export function ClientDetailView({ clientId, directorySearch = '' }: ClientDetailViewProps) {
  const { clients, payments, today, products, holidays, role, openPaymentDialog } = useCreditApp();
  const selected = clients.find(credit => credit.id === clientId);

  const related = selected ? getClientCredits(selected, clients) : [];
  const currentCredit = pickCurrentCredit(related);
  const creditHistory = currentCredit ? sortClientCredits(related, currentCredit.id) : [];
  const clientPayments = getPaymentsForCredits(creditHistory, payments);
  const currentPayments = currentCredit
    ? clientPayments.filter(payment => payment.creditId === currentCredit.id)
    : [];

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <ButtonLinkCommon
          href={`/clients${directorySearch}`}
          variant="ghost"
          size="small"
          icon="arrowLeft"
          className={styles.back}
        >
          Regresar
        </ButtonLinkCommon>
        <DetailSearch
          key={clientId}
          directorySearch={directorySearch}
          clients={clients}
          managerView={role.scope.type === 'all'}
        />
      </div>

      {selected && currentCredit ? (
        <>
          <header className={styles.profile}>
            <span className={styles.avatar} aria-hidden="true">
              {getInitials(currentCredit.name)}
            </span>
            <div className={styles.identity}>
              <div className={styles.nameLine}>
                <h1 className={styles.name}>{currentCredit.name}</h1>
                <ClientStatusBadge credit={currentCredit} />
              </div>
              <dl className={styles.profileMeta}>
                <div>
                  <dt>Folio</dt>
                  <dd>{currentCredit.id}</dd>
                </div>
                <div>
                  <dt>Sucursal</dt>
                  <dd>{currentCredit.bank ?? 'Sin asignar'}</dd>
                </div>
                <div>
                  <dt>Ejecutivo</dt>
                  <dd>{currentCredit.promoter ?? 'Sin asignar'}</dd>
                </div>
              </dl>
            </div>
          </header>

          <div className={styles.content}>
            <CurrentCreditPanel
              credit={currentCredit}
              payments={currentPayments}
              today={today}
              products={products}
              holidays={holidays}
              onRegisterPayment={openPaymentDialog}
            />
            <div className={styles.board}>
              <ClientProfileCard credit={currentCredit} />
              <ClientCreditHistory
                credits={creditHistory}
                currentId={currentCredit.id}
                today={today}
                products={products}
                holidays={holidays}
              />
            </div>
          </div>
        </>
      ) : (
        <section className={styles.missing} aria-labelledby="client-missing-title">
          <h1 id="client-missing-title" className={styles.missingTitle}>Cliente no encontrado</h1>
          <p className={styles.missingText}>
            No hay ningún cliente con el folio {clientId} en tu cartera. Revisa el folio o vuelve al directorio de clientes.
          </p>
        </section>
      )}
    </div>
  );
}

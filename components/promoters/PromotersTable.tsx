'use client';

import { ButtonLinkCommon } from '@/components/common/ButtonLinkCommon';
import { PanelCommon } from '@/components/common/PanelCommon';
import { SearchFieldCommon } from '@/components/common/SearchFieldCommon';
import { TableCommon } from '@/components/common/TableCommon';
import { PortfolioSelectFilter } from '@/components/portfolio/PortfolioSelectFilter';
import type { Promoter } from '@/types/credit';
import { getInitials } from '@/utils/common/getInitials';
import { formatShortDate } from '@/utils/common/formatDate';
import styles from '@/components/promoters/PromotersTable.module.css';

interface PromotersTableProps {
  promoters: Promoter[];
  totalCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  branchFilter: string;
  branches: string[];
  onBranchChange: (value: string) => void;
  productFilter: string;
  products: string[];
  onProductChange: (value: string) => void;
}

export function PromotersTable({
  promoters,
  totalCount,
  searchQuery,
  onSearchChange,
  branchFilter,
  branches,
  onBranchChange,
  productFilter,
  products,
  onProductChange,
}: PromotersTableProps) {
  return (
    <PanelCommon aria-label="Ejecutivos" className={styles.managerPanel}>
      <div className={styles.directoryIntro}>
        <div>
          <p className={styles.directoryKicker}>Directorio</p>
          <h2 className={styles.directoryTitle}>Ejecutivos</h2>
        </div>
        <div className={styles.directoryCount} aria-label={`${promoters.length} ejecutivos visibles`}>
          <strong>{promoters.length}</strong>
          <span>visibles</span>
        </div>
      </div>
      <div className={styles.toolbar}>
        <SearchFieldCommon
          label="Buscar ejecutivo"
          placeholder="Nombre, CURP, teléfono o folio…"
          value={searchQuery}
          onChange={onSearchChange}
          className={styles.search}
        />
        <PortfolioSelectFilter
          name="sucursal"
          label="Sucursal"
          value={branchFilter}
          onChange={onBranchChange}
        >
          {branches.map(branch => <option key={branch}>{branch}</option>)}
        </PortfolioSelectFilter>
        <PortfolioSelectFilter
          name="producto"
          label="Producto"
          value={productFilter}
          onChange={onProductChange}
        >
          {products.map(product => <option key={product}>{product}</option>)}
        </PortfolioSelectFilter>
        <ButtonLinkCommon
          href="/promoters/nuevo"
          variant="primary"
          icon="plus"
          className={styles.newButton}
        >
          Nuevo ejecutivo
        </ButtonLinkCommon>
      </div>

      <TableCommon
        label="Ejecutivos"
        scrollable
        className={styles.managerTable}
        isEmpty={promoters.length === 0}
        emptyMessage="No hay ejecutivos que coincidan con la búsqueda o los filtros."
        footer={`Mostrando ${promoters.length} de ${totalCount} ${totalCount === 1 ? 'ejecutivo' : 'ejecutivos'}`}
        header={
          <tr>
            <th scope="col">Ejecutivo</th>
            <th scope="col">CURP</th>
            <th scope="col">Teléfono</th>
            <th scope="col">Sucursal</th>
            <th scope="col">Producto</th>
            <th scope="col" className={styles.addressColumn}>Domicilio</th>
          </tr>
        }
      >
        {promoters.map(promoter => (
          <tr key={promoter.id}>
            <td>
              <div className={styles.person}>
                <span className={styles.initials} aria-hidden="true">{getInitials(promoter.name)}</span>
                <span className={styles.personInfo}>
                  <span className={styles.name}>{promoter.name}</span>
                  <small className={styles.meta}>
                    {promoter.id} · Nac. {formatShortDate(promoter.birthDate)}
                  </small>
                </span>
              </div>
            </td>
            <td data-label="CURP" className={styles.curp}>{promoter.curp}</td>
            <td data-label="Teléfono" className={styles.numeric}>{promoter.phone}</td>
            <td data-label="Sucursal">{promoter.branch ?? 'Sin asignar'}</td>
            <td data-label="Producto">{promoter.product ?? 'Sin asignar'}</td>
            <td data-label="Domicilio" className={`${styles.address} ${styles.addressColumn}`}>
              {promoter.street}, {promoter.neighborhood}, {promoter.municipality} · C.P. {promoter.postalCode}
            </td>
          </tr>
        ))}
      </TableCommon>
    </PanelCommon>
  );
}

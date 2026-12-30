'use client';

import { ButtonLinkCommon } from '@/components/common/ButtonLinkCommon';
import { PanelCommon } from '@/components/common/PanelCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import styles from '@/components/banks/BanksView.module.css';

export function BanksView() {
  const { banks, clients, requests } = useCreditApp();

  return (
    <PanelCommon aria-label="Sucursales" className={styles.dashboardPanel}>
      <div className={styles.directoryIntro}>
        <div>
          <p className={styles.directoryKicker}>Directorio</p>
          <h1 className={styles.directoryTitle}>Sucursales</h1>
          <p className={styles.directoryDescription}>
            Consulta la cartera y las solicitudes pendientes por sucursal.
          </p>
        </div>
        <div className={styles.directoryCount} aria-label={`${banks.length} sucursales visibles`}>
          <strong>{banks.length}</strong>
          <span>visibles</span>
        </div>
      </div>
        <TableCommon
          label="Sucursales"
          header={
            <tr>
              <th scope="col">Sucursal</th>
              <th scope="col">Clientes registrados</th>
              <th scope="col">Solicitudes pendientes</th>
              <th scope="col">Acción</th>
            </tr>
          }
        >
          {banks.map(bank => {
            const clientCount = clients.filter(client => client.bank === bank).length;
            const requestCount = requests.filter(request => request.bank === bank).length;

            return (
              <tr key={bank}>
                <td>
                  <span className={tableStyles.cellMain}>{bank}</span>
                </td>
                <td data-label="Clientes registrados" className={tableStyles.numeric}>
                  {clientCount}
                </td>
                <td data-label="Solicitudes pendientes" className={tableStyles.numeric}>
                  {requestCount}
                </td>
                <td>
                  <ButtonLinkCommon
                    href={`/clients?q=${encodeURIComponent(bank)}`}
                    variant="ghost"
                    size="small"
                    icon="arrow"
                    iconPosition="end"
                    aria-label={`Ver clientes de ${bank}`}
                  >
                    Ver clientes
                  </ButtonLinkCommon>
                </td>
              </tr>
            );
          })}
        </TableCommon>
    </PanelCommon>
  );
}

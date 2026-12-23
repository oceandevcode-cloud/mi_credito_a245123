'use client';

import { ButtonLinkCommon } from '@/components/common/ButtonLinkCommon';
import { PageHeaderCommon } from '@/components/common/PageHeaderCommon';
import { PanelCommon, PanelHeaderCommon } from '@/components/common/PanelCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { useCreditApp } from '@/hooks/common/useCreditApp';

export function BanksView() {
  const { banks, clients, requests } = useCreditApp();

  return (
    <>
      <PageHeaderCommon
        title="Bancos"
        description="Clientes y solicitudes de crédito por banco."
      />
      <PanelCommon aria-label="Bancos">
        <PanelHeaderCommon
          title="Cobertura por banco"
          description="Consulta cuántos clientes y solicitudes tiene cada banco."
        />
        <TableCommon
          label="Bancos"
          header={
            <tr>
              <th scope="col">Banco</th>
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
    </>
  );
}

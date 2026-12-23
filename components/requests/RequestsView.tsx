'use client';

import { ButtonCommon } from '@/components/common/ButtonCommon';
import { PageHeaderCommon } from '@/components/common/PageHeaderCommon';
import { PanelCommon, PanelHeaderCommon } from '@/components/common/PanelCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { BadgeCommon } from '@/components/common/BadgeCommon';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatShortDate } from '@/utils/common/formatDate';

export function RequestsView() {
  const { role, requests, products, activateCreditRequest } = useCreditApp();
  const canActivate = role.can.activateCredits;
  const showPromoter = role.scope.type !== 'promoter';

  const title = canActivate ? 'Activar créditos' : 'Mis solicitudes';
  const description = canActivate
    ? 'Revisa los créditos capturados por los ejecutivos y activa los que correspondan.'
    : 'Créditos enviados al gerente. Cuando se activen aparecerán en tu cartera.';

  return (
    <>
      <PageHeaderCommon title={title} description={description} />
      <PanelCommon aria-label="Solicitudes pendientes">
        <PanelHeaderCommon
          title="Solicitudes pendientes"
          description={`${requests.length} ${requests.length === 1 ? 'solicitud en espera' : 'solicitudes en espera'} de activación`}
        />
        <TableCommon
          label="Solicitudes de crédito"
          isEmpty={requests.length === 0}
          emptyMessage="No hay solicitudes pendientes por ahora."
          header={
            <tr>
              <th scope="col">Cliente</th>
              {showPromoter && <th scope="col">Ejecutivo</th>}
              <th scope="col">Producto</th>
              <th scope="col">Capital</th>
              <th scope="col">Plazo</th>
              <th scope="col">Pago moda</th>
              <th scope="col">Inicio propuesto</th>
              <th scope="col">Estado</th>
              {canActivate && <th scope="col">Acción</th>}
            </tr>
          }
        >
          {requests.map(request => {
            const product = products.find(item => item.name === request.product);
            const termLabel =
              product?.intervalDays === 1
                ? `${request.term ?? '—'} días hábiles`
                : `${request.term ?? '—'} pagos`;
            const clientMeta = request.phone ? `${request.id} · ${request.phone}` : request.id;

            return (
              <tr key={request.id}>
                <td>
                  <span className={tableStyles.cellMain}>{request.name}</span>
                  <span className={tableStyles.cellMuted}>{clientMeta}</span>
                </td>
                {showPromoter && (
                  <td data-label="Ejecutivo">
                    <span className={tableStyles.cellMain}>{request.promoter ?? 'Sin ejecutivo'}</span>
                    <span className={tableStyles.cellMuted}>{request.bank ?? 'Sin banco'}</span>
                  </td>
                )}
                <td data-label="Producto">{request.product}</td>
                <td data-label="Capital" className={tableStyles.numeric}>
                  {formatCurrency(request.principal)}
                </td>
                <td data-label="Plazo">{termLabel}</td>
                <td data-label="Pago moda" className={tableStyles.numeric}>
                  {formatCurrency(request.installment)}
                </td>
                <td data-label="Inicio propuesto" className={tableStyles.numeric}>
                  {request.startDate ? formatShortDate(request.startDate) : '—'}
                </td>
                <td data-label="Estado">
                  <BadgeCommon tone="warning">Pendiente</BadgeCommon>
                </td>
                {canActivate && (
                  <td>
                    <ButtonCommon
                      variant="ghost"
                      size="small"
                      icon="arrow"
                      iconPosition="end"
                      aria-label={`Activar crédito de ${request.name}`}
                      onClick={() => activateCreditRequest(request.id)}
                    >
                      Activar
                    </ButtonCommon>
                  </td>
                )}
              </tr>
            );
          })}
        </TableCommon>
      </PanelCommon>
    </>
  );
}

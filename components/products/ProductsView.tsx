import type { CreditProduct } from '@/types/credit';
import { PageHeaderCommon } from '@/components/common/PageHeaderCommon';
import { PanelCommon, PanelHeaderCommon } from '@/components/common/PanelCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatShortDate } from '@/utils/common/formatDate';

interface ProductsViewProps {
  products: CreditProduct[];
  holidays: string[];
}

export function ProductsView({ products, holidays }: ProductsViewProps) {
  return (
    <>
      <PageHeaderCommon
        title="Productos"
        description="Plazos y pagos moda disponibles para capturar créditos nuevos."
      />
      <PanelCommon aria-label="Productos de crédito">
        <PanelHeaderCommon title="Catálogo de productos" description="Pago moda por cada $1,000 de capital." />
        <TableCommon
          label="Productos de crédito"
          footer={`Los pagos se registran de lunes a viernes. Festivos de ejemplo: ${holidays
            .map(holiday => formatShortDate(holiday))
            .join(', ')}.`}
          header={
            <tr>
              <th scope="col">Producto</th>
              <th scope="col">Plazo</th>
              <th scope="col">Pago moda por cada $1,000</th>
            </tr>
          }
        >
          {products.map(product => (
            <tr key={product.name}>
              <td>
                <span className={tableStyles.cellMain}>{product.name}</span>
              </td>
              <td data-label="Plazo">
                {product.terms.join(' o ')} {product.name === 'Diario' ? 'días hábiles' : 'pagos'}
              </td>
              <td data-label="Pago moda por cada $1,000" className={tableStyles.numeric}>
                {product.ratesPerThousand.map(rate => formatCurrency(rate)).join(' o ')}
              </td>
            </tr>
          ))}
        </TableCommon>
      </PanelCommon>
    </>
  );
}

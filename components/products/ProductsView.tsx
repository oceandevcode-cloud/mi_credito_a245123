 'use client';

import { useEffect, useState } from 'react';
import type { CreditProduct } from '@/types/credit';
import { PanelCommon } from '@/components/common/PanelCommon';
import { TableCommon } from '@/components/common/TableCommon';
import tableStyles from '@/components/common/TableCommon.module.css';
import { formatCurrency } from '@/utils/common/formatCurrency';
import { formatShortDate } from '@/utils/common/formatDate';
import { createClient } from '@/lib/supabase/client';
import styles from '@/components/products/ProductsView.module.css';

export function ProductsView() {
  const [products, setProducts] = useState<CreditProduct[]>([]);
  const [holidays, setHolidays] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      const client = createClient();
      const [{ data: productRows }, { data: termRows }, { data: holidayRows }] = await Promise.all([
        client.from('products').select('id,name,frequency').eq('active', true).order('name'),
        client.from('product_terms').select('product_id,term_count,interest_per_thousand').eq('active', true),
        client.from('holidays').select('holiday_date').order('holiday_date'),
      ]);

      if (cancelled) return;

      const termsByProduct = new Map<string, { term_count: number; interest_per_thousand: number }[]>();
      for (const term of termRows ?? []) {
        const current = termsByProduct.get(term.product_id) ?? [];
        current.push({
          term_count: Number(term.term_count),
          interest_per_thousand: Number(term.interest_per_thousand),
        });
        termsByProduct.set(term.product_id, current);
      }

      setProducts((productRows ?? []).map(product => {
        const terms = termsByProduct.get(product.id) ?? [];
        return {
          name: product.name,
          terms: terms.map(term => term.term_count),
          intervalDays: product.frequency === 'daily' ? 1 : product.frequency === 'weekly' ? 7 : 14,
          ratesPerThousand: terms.map(term => term.interest_per_thousand),
        };
      }));
      setHolidays((holidayRows ?? []).map(holiday => holiday.holiday_date));
    }

    void loadProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  const productRows = products.flatMap(product =>
    product.terms.map((term, index) => ({
      name: product.name,
      term,
      rate: product.ratesPerThousand[index] ?? 0,
    })),
  );

  return (
    <PanelCommon aria-label="Productos de crédito" className={styles.dashboardPanel}>
      <div className={styles.directoryIntro}>
        <div>
          <p className={styles.directoryKicker}>Directorio</p>
          <h1 className={styles.directoryTitle}>Productos</h1>
          <p className={styles.directoryDescription}>Plazos y pagos moda disponibles para créditos nuevos.</p>
        </div>
        <div className={styles.directoryCount} aria-label={`${productRows.length} productos visibles`}>
          <strong>{productRows.length}</strong>
          <span>visibles</span>
        </div>
      </div>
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
        {productRows.map(row => (
          <tr key={`${row.name}-${row.term}`}>
            <td>
              <span className={tableStyles.cellMain}>{row.name}</span>
            </td>
            <td data-label="Plazo">
              {row.term} {row.name === 'Diario' ? 'días hábiles' : 'pagos'}
            </td>
            <td data-label="Pago moda por cada $1,000" className={tableStyles.numeric}>
              {formatCurrency(row.rate)}
            </td>
          </tr>
        ))}
      </TableCommon>
    </PanelCommon>
  );
}

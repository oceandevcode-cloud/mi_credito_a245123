import { PanelCommon } from '@/components/common/PanelCommon';
import type { ClientReference, Credit } from '@/types/credit';
import { classNames } from '@/utils/common/classNames';
import { formatLongDate } from '@/utils/common/formatDate';
import { formatPhone } from '@/utils/common/formatPhone';
import styles from '@/components/clients/ClientDetail.module.css';

function displayValue(value: string | undefined): string {
  return value?.trim() ? value : 'Sin registro';
}

function ReferenceList({ references }: { references: ClientReference[] | undefined }) {
  if (!references || references.length === 0) {
    return <span className={styles.mutedValue}>Sin registro</span>;
  }

  return (
    <ul className={styles.referenceList}>
      {references.map((reference, index) => (
        <li key={`${reference.name}-${index}`}>
          <span className={styles.referenceName}>{reference.name}</span>
          <span className={styles.referencePhone}>{formatPhone(reference.phone)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ClientProfileCard({ credit }: { credit: Credit }) {
  return (
    <PanelCommon aria-label="Datos del cliente" className={styles.panel}>
      <header className={styles.panelHead}>
        <h2 className={styles.panelTitle}>Datos del cliente</h2>
        <p className={styles.panelSub}>Información capturada en su solicitud.</p>
      </header>
      <div className={styles.panelBody}>
        <div className={styles.profileGrid}>
          <div className={styles.profileGroup}>
            <h3 className={styles.groupTitle}>Contacto</h3>
            <dl className={styles.dataList}>
              <dt>Teléfono</dt>
              <dd>
                {credit.phone ? (
                  <a className={styles.phoneLink} href={`tel:${credit.phone}`}>
                    {formatPhone(credit.phone)}
                  </a>
                ) : 'Sin registro'}
              </dd>
              <dt>Fecha de nacimiento</dt>
              <dd>
                {credit.birthDate ? (
                  <time dateTime={credit.birthDate}>{formatLongDate(credit.birthDate)}</time>
                ) : 'Sin registro'}
              </dd>
              <dt>CURP</dt>
              <dd className={styles.curp}>{displayValue(credit.curp)}</dd>
            </dl>
          </div>

          <div className={styles.profileGroup}>
            <h3 className={styles.groupTitle}>Domicilio</h3>
            <dl className={styles.dataList}>
              <dt>Calle</dt>
              <dd>{displayValue(credit.street)}</dd>
              <dt>Número de casa</dt>
              <dd>{displayValue(credit.houseNumber)}</dd>
              <dt>Colonia</dt>
              <dd>{displayValue(credit.neighborhood)}</dd>
              <dt>Código postal</dt>
              <dd>{displayValue(credit.postalCode)}</dd>
            </dl>
          </div>

          <div className={styles.profileGroup}>
            <h3 className={styles.groupTitle}>Referencias</h3>
            <dl className={classNames(styles.dataList, styles.dataListStacked)}>
              <dt>Referencias de la casa</dt>
              <dd>{displayValue(credit.houseReferences)}</dd>
              <dt>Referencias personales</dt>
              <dd>
                <ReferenceList references={credit.references} />
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </PanelCommon>
  );
}

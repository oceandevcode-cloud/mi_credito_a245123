'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { ButtonCommon } from '@/components/common/ButtonCommon';
import { ButtonLinkCommon } from '@/components/common/ButtonLinkCommon';
import {
  FormActionsCommon,
  FormCommon,
  FormGridCommon,
  FormSectionCommon,
  FormSectionTitleCommon,
} from '@/components/common/FormCommon';
import { PanelCommon } from '@/components/common/PanelCommon';
import { SelectFieldCommon } from '@/components/common/SelectFieldCommon';
import { TextFieldCommon } from '@/components/common/TextFieldCommon';
import { useCreditApp } from '@/hooks/common/useCreditApp';
import type { PromoterDraft } from '@/types/credit';
import { classNames } from '@/utils/common/classNames';
import {
  EMPTY_PROMOTER_DRAFT,
  PROMOTER_FIELD_ORDER,
  normalizePromoterDraft,
  validatePromoterForm,
  type PromoterField,
  type PromoterFormErrors,
} from '@/utils/promoters/promoterValidation';
import styles from '@/components/promoters/PromoterForm.module.css';

type TouchedFields = Partial<Record<PromoterField, boolean>>;
type Step = 1 | 2 | 3;

const PERSONAL_FIELDS: PromoterField[] = ['name', 'birthDate', 'curp', 'phone'];
const ADDRESS_FIELDS: PromoterField[] = ['street', 'postalCode', 'neighborhood', 'municipality'];
const ASSIGNMENT_FIELDS: PromoterField[] = ['branch', 'product', 'password'];
const STEP_FIELDS: Record<Step, PromoterField[]> = {
  1: PERSONAL_FIELDS,
  2: ADDRESS_FIELDS,
  3: ASSIGNMENT_FIELDS,
};

function sanitizeFieldValue(field: PromoterField, rawValue: string): string {
  if (field === 'curp') return rawValue.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 18);
  if (field === 'phone') return rawValue.replace(/\D/g, '').slice(0, 10);
  if (field === 'postalCode') return rawValue.replace(/\D/g, '').slice(0, 5);
  return rawValue;
}

function visibleFieldErrors(
  errors: PromoterFormErrors,
  touched: TouchedFields,
  fields: PromoterField[],
): PromoterFormErrors {
  const visible: PromoterFormErrors = {};
  for (const field of fields) {
    if (touched[field] && errors[field]) visible[field] = errors[field];
  }
  return visible;
}

export function PromoterForm() {
  const router = useRouter();
  const { today, banks, products, promoters, createPromoter } = useCreditApp();
  const [values, setValues] = useState<PromoterDraft>(EMPTY_PROMOTER_DRAFT);
  const [touched, setTouched] = useState<TouchedFields>({});
  const [step, setStep] = useState<Step>(1);
  const formRef = useRef<HTMLDivElement>(null);

  const errors = useMemo(() => validatePromoterForm(values, today), [values, today]);
  const isValid = Object.keys(errors).length === 0;
  const currentFields = STEP_FIELDS[step];
  const visibleErrors = visibleFieldErrors(errors, touched, currentFields);
  const stepValid = (target: Step) => STEP_FIELDS[target].every(field => !errors[field]);
  const canVisitStep2 = stepValid(1);
  const canVisitStep3 = canVisitStep2 && stepValid(2);
  const employeeNumber = `EMP-${String(promoters.length + 1).padStart(3, '0')}`;

  function handleChange(field: PromoterField, event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const value = sanitizeFieldValue(field, event.target.value);
    setValues(current => ({ ...current, [field]: value }));
  }

  function handleBlur(field: PromoterField) {
    setTouched(current => (current[field] ? current : { ...current, [field]: true }));
  }

  function markTouched(fields: PromoterField[]) {
    setTouched(current => {
      const next = { ...current };
      for (const field of fields) next[field] = true;
      return next;
    });
  }

  function focusField(field: PromoterField) {
    formRef.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  }

  function goToStep(target: Step) {
    if (target === 2 && !canVisitStep2) return;
    if (target === 3 && !canVisitStep3) return;
    setStep(target);
  }

  function handleContinue() {
    const firstInvalid = currentFields.find(field => errors[field]);
    if (firstInvalid) {
      markTouched(currentFields);
      window.setTimeout(() => focusField(firstInvalid), 0);
      return;
    }
    if (step < 3) setStep((step + 1) as Step);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) {
      const firstInvalid = PROMOTER_FIELD_ORDER.find(field => errors[field]);
      if (!firstInvalid) return;
      const targetStep = (Object.entries(STEP_FIELDS).find(([, fields]) => fields.includes(firstInvalid))?.[0] ?? '1') as `${Step}`;
      const nextStep = Number(targetStep) as Step;
      markTouched(STEP_FIELDS[nextStep]);
      setStep(nextStep);
      window.setTimeout(() => focusField(firstInvalid), 0);
      return;
    }

    if (createPromoter(normalizePromoterDraft({ ...values, employeeNumber }))) router.push('/promoters');
  }

  return (
    <PanelCommon aria-label="Registro de ejecutivo" className={styles.panel}>
      <div ref={formRef}>
        <FormCommon onSubmit={handleSubmit} noValidate aria-label="Registrar ejecutivo">
          <div className={styles.formTopBar}>
            <ButtonLinkCommon href="/promoters" variant="ghost" size="small" icon="arrowLeft">
              Volver a Ejecutivos
            </ButtonLinkCommon>
          </div>
          <nav className={styles.steps} aria-label="Progreso del registro">
            <StepButton step={1} currentStep={step} shortLabel="Datos" onClick={() => goToStep(1)}>
              Datos personales
            </StepButton>
            <span className={styles.stepTrack} aria-hidden="true"><span className={styles.stepProgress} data-step={step} /></span>
            <StepButton step={2} currentStep={step} shortLabel="Dirección" disabled={!canVisitStep2} onClick={() => goToStep(2)}>
              Dirección
            </StepButton>
            <span className={styles.stepTrack} aria-hidden="true"><span className={styles.stepProgress} data-step={step} /></span>
            <StepButton step={3} currentStep={step} shortLabel="Asignación" disabled={!canVisitStep3} onClick={() => goToStep(3)}>
              Asignación
            </StepButton>
          </nav>
          <p className={styles.srOnly} aria-live="polite">
            Paso {step} de 3: {step === 1 ? 'Datos personales' : step === 2 ? 'Dirección' : 'Asignación'}.
          </p>

          {step === 1 && (
            <FormSectionCommon aria-label="Datos personales">
              <FormSectionTitleCommon>Datos personales</FormSectionTitleCommon>
              <FormGridCommon columns={6}>
                <FieldCell className={styles.span4}><TextFieldCommon label="Nombre completo" name="name" autoComplete="name" required maxLength={100} placeholder="Ej. Ana Ruiz Mendoza" value={values.name} onChange={event => handleChange('name', event)} onBlur={() => handleBlur('name')} error={visibleErrors.name} /></FieldCell>
                <FieldCell className={styles.span2}><TextFieldCommon label="Fecha de nacimiento" name="birthDate" type="date" autoComplete="bday" min="1900-01-01" max={today} required value={values.birthDate} onChange={event => handleChange('birthDate', event)} onBlur={() => handleBlur('birthDate')} error={visibleErrors.birthDate} /></FieldCell>
                <FieldCell className={styles.span3}><TextFieldCommon label="CURP" name="curp" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} required maxLength={18} placeholder="Ej. RUMA900314MVZZRN05" hint="18 caracteres, con dígito verificador." value={values.curp} onChange={event => handleChange('curp', event)} onBlur={() => handleBlur('curp')} error={visibleErrors.curp} /></FieldCell>
                <FieldCell className={styles.span3}><TextFieldCommon label="Teléfono" name="phone" type="tel" inputMode="numeric" autoComplete="tel" required maxLength={10} placeholder="Ej. 9611234567" hint="10 dígitos, sin espacios." value={values.phone} onChange={event => handleChange('phone', event)} onBlur={() => handleBlur('phone')} error={visibleErrors.phone} /></FieldCell>
              </FormGridCommon>
            </FormSectionCommon>
          )}

          {step === 2 && (
            <FormSectionCommon aria-label="Dirección">
              <FormSectionTitleCommon>Dirección</FormSectionTitleCommon>
              <FormGridCommon columns={6}>
                <FieldCell className={styles.span4}><TextFieldCommon label="Calle" name="street" autoComplete="address-line1" required maxLength={120} placeholder="Ej. Av. Juárez 120" value={values.street} onChange={event => handleChange('street', event)} onBlur={() => handleBlur('street')} error={visibleErrors.street} /></FieldCell>
                <FieldCell className={styles.span2}><TextFieldCommon label="Código postal" name="postalCode" inputMode="numeric" autoComplete="postal-code" required maxLength={5} placeholder="Ej. 96700" hint="5 dígitos." value={values.postalCode} onChange={event => handleChange('postalCode', event)} onBlur={() => handleBlur('postalCode')} error={visibleErrors.postalCode} /></FieldCell>
                <FieldCell className={styles.span3}><TextFieldCommon label="Colonia" name="neighborhood" autoComplete="address-line2" required maxLength={100} placeholder="Ej. Centro" value={values.neighborhood} onChange={event => handleChange('neighborhood', event)} onBlur={() => handleBlur('neighborhood')} error={visibleErrors.neighborhood} /></FieldCell>
                <FieldCell className={styles.span3}><TextFieldCommon label="Municipio" name="municipality" autoComplete="address-level2" required maxLength={100} placeholder="Ej. Minatitlán" value={values.municipality} onChange={event => handleChange('municipality', event)} onBlur={() => handleBlur('municipality')} error={visibleErrors.municipality} /></FieldCell>
              </FormGridCommon>
            </FormSectionCommon>
          )}

          {step === 3 && (
            <FormSectionCommon aria-label="Asignación">
              <FormSectionTitleCommon>Asignación</FormSectionTitleCommon>
              <p className={styles.assignmentNote}>Configura el acceso y la asignación de este ejecutivo.</p>
              <FormGridCommon columns={6}>
                <FieldCell className={styles.span3}><TextFieldCommon label="Número de empleado" name="employeeNumber" readOnly value={employeeNumber} hint="Se genera automáticamente." /></FieldCell>
                <FieldCell className={styles.span3}><TextFieldCommon label="Contraseña" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="Mínimo 8 caracteres" value={values.password} onChange={event => handleChange('password', event)} onBlur={() => handleBlur('password')} error={visibleErrors.password} /></FieldCell>
                <SelectFieldCommon label="Sucursal" name="branch" required value={values.branch} onChange={event => handleChange('branch', event)} onBlur={() => handleBlur('branch')} error={visibleErrors.branch}>
                  <option value="" disabled>Selecciona una sucursal</option>
                  {banks.map(bank => <option key={bank} value={bank}>{bank}</option>)}
                </SelectFieldCommon>
                <SelectFieldCommon label="Producto" name="product" required value={values.product} onChange={event => handleChange('product', event)} onBlur={() => handleBlur('product')} error={visibleErrors.product}>
                  <option value="" disabled>Selecciona un producto</option>
                  {products.map(product => <option key={product.name} value={product.name}>{product.name}</option>)}
                </SelectFieldCommon>
              </FormGridCommon>
            </FormSectionCommon>
          )}

          <FormActionsCommon className={styles.stickyActions}>
            {step > 1 && <ButtonCommon type="button" variant="ghost" size="small" icon="arrowLeft" className={styles.backStepButton} onClick={() => setStep((step - 1) as Step)}>Regresar</ButtonCommon>}
            {step < 3 ? (
              <ButtonCommon type="button" variant="primary" size="large" className={styles.continueButton} disabled={!stepValid(step)} onClick={handleContinue}>Continuar</ButtonCommon>
            ) : (
              <>
                <ButtonCommon type="submit" variant="primary" size="large" className={styles.continueButton} disabled={!isValid}>Registrar ejecutivo</ButtonCommon>
              </>
            )}
          </FormActionsCommon>
        </FormCommon>
      </div>
    </PanelCommon>
  );
}

function StepButton({ step, currentStep, shortLabel, disabled, onClick, children }: { step: Step; currentStep: Step; shortLabel: string; disabled?: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" className={styles.step} aria-current={step === currentStep ? 'step' : undefined} disabled={disabled} onClick={onClick}>
      <span className={styles.stepNumber} aria-hidden="true">{step}</span>
      <span className={styles.stepLabel}><span className={styles.stepLabelFull}>{children}</span><span className={styles.stepLabelShort}>{shortLabel}</span></span>
    </button>
  );
}

function FieldCell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={classNames(styles.cell, className)}>{children}</div>;
}

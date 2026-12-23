import type { PromoterDraft } from '../../types/credit.ts';
import {
  CURP_PATTERN,
  getCurpCheckDigit,
  isValidPhone,
  isValidPostalCode,
  normalizeCurp,
} from '../credits/credit.ts';

export type PromoterField = Exclude<keyof PromoterDraft, 'employeeNumber'>;

export type PromoterFormErrors = Partial<Record<PromoterField, string>>;

/** Visual and focus order of the fields in the registration form. */
export const PROMOTER_FIELD_ORDER: PromoterField[] = [
  'name',
  'birthDate',
  'curp',
  'phone',
  'street',
  'neighborhood',
  'municipality',
  'postalCode',
  'branch',
  'product',
  'password',
];

export const EMPTY_PROMOTER_DRAFT: PromoterDraft = {
  employeeNumber: '',
  name: '',
  birthDate: '',
  curp: '',
  phone: '',
  street: '',
  neighborhood: '',
  municipality: '',
  postalCode: '',
  branch: '',
  product: '',
  password: '',
};

function getFieldError(field: PromoterField, values: PromoterDraft, today: string): string | undefined {
  const value = String(values[field] ?? '').trim();

  switch (field) {
    case 'name':
      return value ? undefined : 'Escribe el nombre completo del ejecutivo.';

    case 'birthDate': {
      if (!value) return 'Selecciona la fecha de nacimiento.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
        return 'Selecciona una fecha de nacimiento válida.';
      }
      if (value > today) return 'La fecha de nacimiento no puede ser posterior a hoy.';
      if (value < '1900-01-01') return 'La fecha de nacimiento no puede ser anterior a 1900.';
      return undefined;
    }

    case 'curp': {
      if (!value) return 'Escribe la CURP.';
      const curp = normalizeCurp(value);
      if (!CURP_PATTERN.test(curp)) {
        return 'La CURP debe tener 18 caracteres con el formato correcto.';
      }
      if (getCurpCheckDigit(curp.slice(0, 17)) !== curp[17]) {
        return 'El dígito verificador de la CURP no coincide. Revísala.';
      }
      return undefined;
    }

    case 'phone':
      if (!value) return 'Escribe el teléfono.';
      return isValidPhone(value) ? undefined : 'El teléfono debe tener 10 dígitos.';

    case 'street':
      return value ? undefined : 'Escribe la calle.';

    case 'neighborhood':
      return value ? undefined : 'Escribe la colonia.';

    case 'municipality':
      return value ? undefined : 'Escribe el municipio.';

    case 'postalCode':
      if (!value) return 'Escribe el código postal.';
      return isValidPostalCode(value) ? undefined : 'El código postal debe tener 5 dígitos.';

    case 'branch':
      return value ? undefined : 'Selecciona la sucursal.';

    case 'product':
      return value ? undefined : 'Selecciona el producto.';

    case 'password':
      if (!value) return 'Crea una contraseña.';
      return value.length >= 8 ? undefined : 'La contraseña debe tener al menos 8 caracteres.';
  }
}

export function validatePromoterField(
  field: PromoterField,
  values: PromoterDraft,
  today: string,
): string | undefined {
  return getFieldError(field, values, today);
}

/** Returns only the fields with errors; an empty object means the draft is ready to register. */
export function validatePromoterForm(values: PromoterDraft, today: string): PromoterFormErrors {
  const errors: PromoterFormErrors = {};

  for (const field of PROMOTER_FIELD_ORDER) {
    const error = getFieldError(field, values, today);
    if (error) errors[field] = error;
  }

  return errors;
}

export function getFirstPromoterError(errors: PromoterFormErrors): string | undefined {
  for (const field of PROMOTER_FIELD_ORDER) {
    if (errors[field]) return errors[field];
  }
  return undefined;
}

/** Trims text fields and normalizes CURP before sending the draft to the store. */
export function normalizePromoterDraft(values: PromoterDraft): PromoterDraft {
  return {
    name: String(values.name ?? '').trim(),
    birthDate: String(values.birthDate ?? '').trim(),
    curp: normalizeCurp(String(values.curp ?? '')),
    phone: String(values.phone ?? '').trim(),
    street: String(values.street ?? '').trim(),
    neighborhood: String(values.neighborhood ?? '').trim(),
    municipality: String(values.municipality ?? '').trim(),
    postalCode: String(values.postalCode ?? '').trim(),
    branch: String(values.branch ?? '').trim(),
    product: String(values.product ?? '').trim(),
    password: String(values.password ?? '').trim(),
  };
}

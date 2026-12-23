import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EMPTY_PROMOTER_DRAFT,
  getFirstPromoterError,
  normalizePromoterDraft,
  validatePromoterField,
  validatePromoterForm,
} from '../utils/promoters/promoterValidation.ts';

const TODAY = '2026-12-11';

const VALID_DRAFT = {
  name: 'Ana Ruiz Mendoza',
  birthDate: '1990-03-14',
  curp: 'RUMA900314MVZZRN05',
  phone: '9611234567',
  street: 'Av. Juárez 120',
  neighborhood: 'Centro',
  municipality: 'Minatitlán',
  postalCode: '96700',
  branch: 'Choapas',
  product: 'Semanal',
  password: 'segura123',
};

test('a complete promoter draft passes every field validation', () => {
  assert.deepEqual(validatePromoterForm(VALID_DRAFT, TODAY), {});
  assert.equal(getFirstPromoterError(validatePromoterForm(VALID_DRAFT, TODAY)), undefined);
});

test('empty promoter draft reports one message per required field', () => {
  const errors = validatePromoterForm(EMPTY_PROMOTER_DRAFT, TODAY);

  assert.equal(errors.name, 'Escribe el nombre completo del ejecutivo.');
  assert.equal(errors.birthDate, 'Selecciona la fecha de nacimiento.');
  assert.equal(errors.curp, 'Escribe la CURP.');
  assert.equal(errors.phone, 'Escribe el teléfono.');
  assert.equal(errors.street, 'Escribe la calle.');
  assert.equal(errors.neighborhood, 'Escribe la colonia.');
  assert.equal(errors.municipality, 'Escribe el municipio.');
  assert.equal(errors.postalCode, 'Escribe el código postal.');
  assert.equal(errors.branch, 'Selecciona la sucursal.');
  assert.equal(errors.product, 'Selecciona el producto.');
  assert.equal(errors.password, 'Crea una contraseña.');
  assert.equal(getFirstPromoterError(errors), 'Escribe el nombre completo del ejecutivo.');
});

test('CURP validation separates format errors from check digit mismatches', () => {
  assert.equal(
    validatePromoterField('curp', { ...VALID_DRAFT, curp: 'ABC' }, TODAY),
    'La CURP debe tener 18 caracteres con el formato correcto.',
  );
  assert.equal(
    validatePromoterField('curp', { ...VALID_DRAFT, curp: 'ABCD900101XABXYZ18' }, TODAY),
    'La CURP debe tener 18 caracteres con el formato correcto.',
  );
  assert.equal(
    validatePromoterField('curp', { ...VALID_DRAFT, curp: 'ABCD900101HABXYZ12' }, TODAY),
    'El dígito verificador de la CURP no coincide. Revísala.',
  );
  assert.equal(validatePromoterField('curp', { ...VALID_DRAFT, curp: 'abcd900101habxyz18' }, TODAY), undefined);
});

test('phone and postal code require exact digit lengths', () => {
  assert.equal(validatePromoterField('phone', { ...VALID_DRAFT, phone: '961123456' }, TODAY), 'El teléfono debe tener 10 dígitos.');
  assert.equal(validatePromoterField('phone', { ...VALID_DRAFT, phone: '96112345678' }, TODAY), 'El teléfono debe tener 10 dígitos.');
  assert.equal(validatePromoterField('postalCode', { ...VALID_DRAFT, postalCode: '9670' }, TODAY), 'El código postal debe tener 5 dígitos.');
  assert.equal(validatePromoterField('postalCode', { ...VALID_DRAFT, postalCode: '967000' }, TODAY), 'El código postal debe tener 5 dígitos.');
});

test('birth date rejects future and malformed dates', () => {
  assert.equal(
    validatePromoterField('birthDate', { ...VALID_DRAFT, birthDate: '2026-12-12' }, TODAY),
    'La fecha de nacimiento no puede ser posterior a hoy.',
  );
  assert.equal(
    validatePromoterField('birthDate', { ...VALID_DRAFT, birthDate: '14/03/1990' }, TODAY),
    'Selecciona una fecha de nacimiento válida.',
  );
  assert.equal(validatePromoterField('birthDate', { ...VALID_DRAFT, birthDate: TODAY }, TODAY), undefined);
});

test('draft normalization trims text and uppercases CURP', () => {
  assert.deepEqual(
    normalizePromoterDraft({
      ...VALID_DRAFT,
      name: '  Ana Ruiz  ',
      curp: ' rumA900314mvzzrn05 ',
      phone: ' 9611234567 ',
      postalCode: ' 96700 ',
    }),
    { ...VALID_DRAFT, name: 'Ana Ruiz', curp: 'RUMA900314MVZZRN05' },
  );
});

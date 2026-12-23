import assert from 'node:assert/strict';
import { activarCredito, creditosDelRol, cuotaPorCapital, diaHabil, siguientePago } from './app/demo.mjs';

assert.equal(cuotaPorCapital(3500, 50), 175);
assert.equal(cuotaPorCapital(3000, 50) * 28, 4200);
assert.equal(cuotaPorCapital(1000.10, 50), 50.01);

assert.equal(diaHabil('2026-12-25', ['2026-12-25']), false);
assert.equal(diaHabil('2026-12-26', []), false);
assert.equal(diaHabil('2026-12-28', []), true);
assert.equal(siguientePago('2026-12-18', 7, ['2026-12-25']), '2026-12-28');
assert.equal(siguientePago('2026-12-18', 14, ['2027-01-01']), '2027-01-04');
assert.equal(siguientePago('2026-12-24', 1, ['2026-12-25']), '2026-12-28');

const solicitud = { id: 'MC-1', responsable: 'Ana Ruiz', pendiente: true, inicio: '2026-12-17' };
const otro = { id: 'MC-2', responsable: 'Luis Vega' };
assert.deepEqual(creditosDelRol([solicitud, otro], 'Ana Ruiz'), { activos: [], solicitudes: [solicitud] });
assert.deepEqual(creditosDelRol([solicitud, otro]), { activos: [otro], solicitudes: [solicitud] });
assert.equal(activarCredito(solicitud, 'Ana Ruiz', '2026-12-18', 7, []), solicitud);
const activo = activarCredito(solicitud, undefined, '2026-12-18', 7, ['2026-12-25']);
assert.equal(activo.vence, '2026-12-28');
assert.deepEqual(creditosDelRol([activo, otro], 'Ana Ruiz'), { activos: [activo], solicitudes: [] });

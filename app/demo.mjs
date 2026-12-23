export function diaHabil(fecha, festivos) {
  const dia = new Date(fecha + 'T00:00:00Z').getUTCDay();
  return dia >= 1 && dia <= 5 && !festivos.includes(fecha);
}

export function cuotaPorCapital(capital, porCadaMil) {
  return Math.round((Math.round(capital * 100) * porCadaMil) / 1000) / 100;
}

export function siguientePago(fecha, cada, festivos) {
  const dia = new Date(fecha + 'T00:00:00Z');
  dia.setUTCDate(dia.getUTCDate() + cada);
  while (!diaHabil(dia.toISOString().slice(0, 10), festivos)) {
    dia.setUTCDate(dia.getUTCDate() + 1);
  }
  return dia.toISOString().slice(0, 10);
}

export function creditosDelRol(creditos, responsable) {
  const visibles = creditos.filter(c => !responsable || c.responsable === responsable);
  return {
    activos: visibles.filter(c => !c.pendiente),
    solicitudes: visibles.filter(c => c.pendiente),
  };
}

export function activarCredito(credito, responsable, hoy, cada, festivos) {
  if (responsable || !credito.pendiente) return credito;
  const inicio = credito.inicio < hoy ? hoy : credito.inicio;
  return { ...credito, pendiente: false, vence: siguientePago(inicio, cada, festivos) };
}

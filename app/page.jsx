'use client';

import { useRef, useState } from 'react';
import demo from '../demo.json';
import { activarCredito, creditosDelRol, cuotaPorCapital, diaHabil, siguientePago } from './demo.mjs';

const hoy = '2026-12-11';
const dinero = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const fecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const ejemplos = [
  ['MC-1048', 'Mariana Torres', 'Ana Ruiz', 'Semanal', 4000, 620, 3720, hoy],
  ['MC-1047', 'Jorge Méndez', 'Luis Vega', 'Diario', 2500, 125, 1875, hoy],
  ['MC-1046', 'Elena Navarro', 'Ana Ruiz', 'Bisemanal', 5000, 775, 4650, '2026-12-10'],
  ['MC-1045', 'Daniela Castro', 'Luis Vega', 'Semanal', 3000, 402, 2814, '2026-12-14'],
  ['MC-1044', 'Ricardo Salas', 'Ana Ruiz', 'Diario', 2000, 100, 1400, '2026-12-14'],
].map(([id, nombre, responsable, producto, capital, cuota, saldo, vence]) =>
  ({ id, nombre, responsable, banco: responsable === 'Ana Ruiz' ? 'Choapas' : 'Agua Dulce', producto, capital, cuota, saldo, vence }));

const trazos = {
  logo: 'M3 19V5m6 14v-6m6 6V9m6 10V3',
  cartera: 'M3 6h18v13H3z M3 10h18 M7 15h4',
  alta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a4 4 0 0 1 4-4h6m5-2v8m-4-4h8',
  cobros: 'M4 4h16v16H4z M8 9h8m-8 5h8',
  solicitudes: 'M5 3h14v18H5z M8 8h8m-8 4h8m-8 4h4',
  bancos: 'm3 8 9-5 9 5H3zm2 3v6m7-6v6m7-6v6M3 21h18',
  ajustes: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4M9 16v4',
  buscar: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 6 6',
  flecha: 'M5 12h14m-5-5 5 5-5 5',
  mas: 'M12 5v14M5 12h14',
  menu: 'M4 6h16M4 12h16M4 18h16',
  cerrar: 'm6 6 12 12M18 6 6 18',
};

function Icono({ tipo }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={trazos[tipo]} /></svg>;
}

function estado(cliente) {
  if (!cliente.saldo) return 'Liquidado';
  if (cliente.vence < hoy) return 'Vencido';
  return cliente.vence === hoy ? 'Por cobrar' : 'Programado';
}

function pendiente(cliente) {
  return Math.min(cliente.restoCuota ?? cliente.cuota, cliente.saldo);
}

export default function Page() {
  const [rol, cambiarRol] = useState(demo.rolInicial);
  const [vista, cambiarVista] = useState('cartera');
  const [menuAbierto, abrirMenu] = useState(false);
  const botonMenu = useRef(null);
  const [clientes, guardarClientes] = useState(ejemplos);
  const [movimientos, guardarMovimientos] = useState([]);
  const [busqueda, buscar] = useState('');
  const [filtro, filtrar] = useState('');
  const [producto, elegirProducto] = useState(demo.productos[0].nombre);
  const [capitalCapturado, capturarCapital] = useState('');
  const [aviso, avisar] = useState('');
  const [cobro, seleccionarCobro] = useState(null);

  const perfil = demo.roles[rol];
  const promotor = Boolean(perfil.responsable);
  const { activos: cartera, solicitudes } = creditosDelRol(clientes, perfil.responsable);
  const historial = movimientos.filter(m => !perfil.responsable || m.responsable === perfil.responsable);
  const visibles = cartera.filter(c => (!filtro || estado(c) === filtro) &&
    (c.nombre + ' ' + c.id).toLowerCase().includes(busqueda.trim().toLowerCase()));
  const pendientes = cartera.filter(c => c.saldo && c.vence <= hoy);
  const plan = demo.productos.find(p => p.nombre === producto);

  function navegar(destino) {
    if (menuAbierto) {
      abrirMenu(false);
      botonMenu.current?.focus();
    }
    cambiarVista(destino);
    if (destino === 'clientes') buscar('');
    avisar('');
    window.scrollTo(0, 0);
  }

  function alta(evento) {
    evento.preventDefault();
    if (!promotor) return;
    const datos = new FormData(evento.currentTarget);
    const nombre = datos.get('nombre').trim();
    if (!nombre) return avisar('Escribe el nombre del cliente.');
    const capital = Number(datos.get('capital'));
    const plazo = Number(datos.get('plazo'));
    const tasa = plan.cuotas.length === 1 ? plan.cuotas[0] : Number(datos.get('tasa'));
    const cuota = cuotaPorCapital(capital, tasa);
    if (!Number.isFinite(cuota) || cuota <= 0) return avisar('Ingresa una cuota mayor a cero.');
    const id = 'MC-' + (1049 + clientes.length - ejemplos.length);
    const inicio = datos.get('inicio');
    // ponytail: una sola cuota por crédito; si cambian las reglas, usar un calendario por crédito.
    guardarClientes([...clientes, { id, nombre, telefono: datos.get('telefono'), responsable: perfil.responsable, banco: perfil.banco,
      producto, capital, cuota, plazo, inicio, saldo: Math.round(cuota * plazo * 100) / 100,
      pendiente: true, vence: null }]);
    buscar('');
    filtrar('');
    elegirProducto(demo.productos[0].nombre);
    capturarCapital('');
    navegar('solicitudes');
    avisar('Cliente registrado. La solicitud está pendiente de activación por el gerente.');
  }

  function activar(solicitud) {
    if (promotor) return;
    const { cada } = demo.productos.find(p => p.nombre === solicitud.producto);
    guardarClientes(actuales => actuales.map(c => c.id === solicitud.id
      ? activarCredito(c, perfil.responsable, hoy, cada, demo.festivos) : c));
    avisar('Crédito ' + solicitud.id + ' activado. Ya se puede cobrar desde Cartera.');
  }

  function registrar(evento) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const dia = datos.get('fecha');
    if (!diaHabil(dia, demo.festivos)) return avisar('Selecciona un día hábil, de lunes a viernes.');
    const monto = Number(datos.get('monto'));
    if (monto <= 0 || monto > pendiente(cobro)) return avisar('Ingresa un importe de hasta una cuota pendiente.');
    const saldo = Math.round((cobro.saldo - monto) * 100) / 100;
    const resto = Math.round((pendiente(cobro) - monto) * 100) / 100;
    const frecuencia = demo.productos.find(p => p.nombre === cobro.producto).cada;
    // ponytail: la demo captura una cuota o un abono parcial; aplicar pagos a varias cuotas requiere su calendario.
    const vence = resto === 0
      ? siguientePago(cobro.vence, frecuencia, demo.festivos)
      : cobro.vence;
    guardarClientes(clientes.map(c => c.id === cobro.id ? { ...c, saldo, vence, restoCuota: resto || c.cuota } : c));
    guardarMovimientos([{ ...cobro, fecha: dia, monto, metodo: datos.get('metodo') }, ...movimientos]);
    seleccionarCobro(null);
    evento.currentTarget.closest('dialog').close();
    avisar('Pago registrado en la demo.');
  }

  function abrirCobro(cliente) {
    seleccionarCobro(cliente);
    avisar('');
    document.getElementById('pago').showModal();
  }

  const secciones = [['cartera', promotor ? 'Mi cartera' : 'Cartera general'],
    [promotor ? 'alta' : 'clientes', promotor ? 'Capturar cliente' : 'Todos los clientes'],
    ['solicitudes', promotor ? 'Mis solicitudes' : 'Activar créditos'],
    ['cobros', promotor ? 'Mis cobros' : 'Movimientos'], ['ajustes', 'Productos'],
    ...(!promotor ? [['bancos', 'Bancos']] : [])];

  return <div className={promotor ? 'shell promotor' : 'shell'}>
    <aside className="sidebar" onKeyDown={e => {
      if (e.key === 'Escape' && menuAbierto) {
        abrirMenu(false);
        botonMenu.current?.focus();
      }
    }}>
      <div className="sidebar-header">
        <div className="marca"><span><Icono tipo="logo" /></span>micredito<span className="punto">.</span></div>
        {promotor && <button ref={botonMenu} type="button" className="menu-toggle" aria-controls="menu-operacion" aria-expanded={menuAbierto}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'} onClick={() => abrirMenu(!menuAbierto)}>
          <Icono tipo={menuAbierto ? 'cerrar' : 'menu'} />
        </button>}
      </div>
      <nav id="menu-operacion" className={menuAbierto ? 'menu-abierto' : undefined} aria-label="Operación">
        <p>OPERACIÓN</p>
        {secciones.map(([clave, nombre]) => <button key={clave} aria-current={vista === clave ? 'page' : undefined} onClick={() => navegar(clave)}><Icono tipo={clave === 'clientes' ? 'alta' : clave} />{nombre}</button>)}
      </nav>
      <div className="sesion"><span className="avatar">{perfil.nombre[0]}</span><div><b>{perfil.nombre}</b><small>Sesión de demostración</small></div></div>
    </aside>
    <div className="workspace">
      <header className="top"><span>Panel administrativo <i>/</i> <strong>{secciones.find(([clave]) => clave === vista)[1]}</strong></span>
        <div className="role-control" role="group" aria-label="Rol de prueba">
          <span>Rol de prueba</span>
          {Object.entries(demo.roles).map(([id, r]) => <button key={id} type="button" aria-pressed={rol === id} onClick={() => {
            if (rol === id) return;
            abrirMenu(false);
            cambiarRol(id);
            window.scrollTo(0, 0);
            if (vista === 'alta' || vista === 'clientes') cambiarVista(demo.roles[id].responsable ? 'alta' : 'clientes');
            if (vista === 'bancos') cambiarVista('cartera');
            buscar('');
            filtrar('');
            avisar('');
          }}>{r.nombre}</button>)}
        </div>
      </header>
      <main>
        {vista === 'cartera' && <>
          <div className="intro"><div aria-live="polite"><p className="eyebrow">COBRANZA · {perfil.nombre.toUpperCase()}</p><h1>{perfil.alcance}</h1><p>{promotor ? perfil.responsable + ' · Banco ' + perfil.banco : 'Clientes de todos los bancos y promotores.'}</p></div>
            {promotor && <button className="primary" onClick={() => navegar('alta')}><Icono tipo="mas" /> Capturar cliente</button>}
          </div>
          <section aria-label="Resumen de cartera" className="metricas">
            <div><span className="tile"><Icono tipo="cartera" /></span><small>Saldo de cartera</small><strong>{dinero.format(cartera.reduce((total, c) => total + c.saldo, 0))}</strong><p>{perfil.alcance}</p></div>
            <div><span className="tile naranja"><Icono tipo="cobros" /></span><small>Cuotas pendientes</small><strong>{dinero.format(pendientes.reduce((total, c) => total + pendiente(c), 0))}</strong><p>{pendientes.length} créditos con vencimiento al 11 dic.</p></div>
            <div><span className="tile verde"><Icono tipo="alta" /></span><small>Clientes en cartera</small><strong>{cartera.length}</strong><p>En el alcance de este rol</p></div>
          </section>
          <section className="panel">
            <div className="panelHead"><div><h2>Créditos de clientes</h2><p>Vista de cartera al 11 de diciembre de 2026</p></div></div>
            <div className="filters"><label className="search"><Icono tipo="buscar" /><input aria-label="Buscar cliente o folio" placeholder="Buscar cliente o folio" value={busqueda} onChange={e => buscar(e.target.value)} /></label>
              <select aria-label="Filtrar por estado" value={filtro} onChange={e => filtrar(e.target.value)}><option value="">Todos los estados</option>{['Por cobrar','Vencido','Programado','Liquidado'].map(s => <option key={s}>{s}</option>)}</select>
            </div>
            <div className="scroll"><table className="mobile-cards" role="table" aria-label="Créditos de clientes"><thead><tr><th>Cliente</th><th>Producto</th><th>Próximo pago</th><th>Cuota</th><th>Saldo</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>{visibles.map(c => <tr key={c.id}>
                <td><div className="persona"><span className="iniciales">{c.nombre.split(/\s+/).slice(0,2).map(n => n[0]).join('')}</span><div><b>{c.nombre}</b><small>{c.id} · {promotor ? c.responsable : c.banco}</small></div></div></td>
                <td data-label="Producto">{c.producto}</td><td data-label="Próximo pago">{c.saldo ? fecha.format(new Date(c.vence)) : '—'}</td><td data-label="Cuota">{dinero.format(pendiente(c))}</td><td data-label="Saldo"><b>{dinero.format(c.saldo)}</b></td>
                <td data-label="Estado"><span className={'badge ' + estado(c).toLowerCase().replaceAll(' ', '-')}>{estado(c)}</span></td>
                <td>{c.saldo > 0 && <button className="accion" aria-label={'Cobrar a ' + c.nombre} onClick={() => abrirCobro(c)}>Cobrar <Icono tipo="flecha" /></button>}</td>
              </tr>)}</tbody></table>{!visibles.length && <p className="empty">Sin créditos para esta búsqueda.</p>}</div>
            <footer>{visibles.length} de {cartera.length} créditos</footer>
          </section>
        </>}
        {vista === 'clientes' && !promotor && <>
          <div className="intro"><div><h1>Todos los clientes</h1><p>Directorio de clientes de todos los promotores.</p></div></div>
          <section className="panel" aria-label="Directorio de clientes">
            <div className="panelHead"><h2>{clientes.length} clientes registrados</h2></div>
            <div className="filters"><label className="search"><Icono tipo="buscar" /><input aria-label="Buscar en el directorio" placeholder="Nombre, folio, promotor o banco" value={busqueda} onChange={e => buscar(e.target.value)} /></label></div>
            <div className="scroll"><table><thead><tr><th>Cliente</th><th>Folio</th><th>Teléfono</th><th>Banco</th><th>Promotor</th><th>Producto</th><th>Estado del crédito</th></tr></thead>
              <tbody>{clientes.filter(c => [c.nombre, c.id, c.responsable, c.banco].some(valor => valor.toLowerCase().includes(busqueda.trim().toLowerCase()))).map(c =>
                <tr key={c.id}><td><b>{c.nombre}</b></td><td>{c.id}</td><td>{c.telefono || '—'}</td><td>{c.banco}</td><td>{c.responsable}</td><td>{c.producto}</td>
                  <td><span className={'badge ' + (c.pendiente ? 'por-cobrar' : c.saldo ? 'programado' : 'liquidado')}>{c.pendiente ? 'Pendiente de activación' : c.saldo ? 'Activo' : 'Liquidado'}</span></td></tr>)}</tbody>
            </table></div>
          </section>
        </>}
        {vista === 'bancos' && !promotor && <>
          <div className="intro"><div><h1>Bancos</h1><p>Clientes y solicitudes de crédito por banco.</p></div></div>
          <section className="panel scroll" aria-label="Bancos">
            <table><thead><tr><th>Banco</th><th>Clientes registrados</th><th>Solicitudes pendientes</th><th>Acción</th></tr></thead>
              <tbody>{demo.bancos.map(banco => <tr key={banco}>
                <td><b>{banco}</b></td><td>{clientes.filter(c => c.banco === banco).length}</td>
                <td>{solicitudes.filter(c => c.banco === banco).length}</td>
                <td><button className="accion" aria-label={'Ver clientes de ' + banco} onClick={() => { navegar('clientes'); buscar(banco); }}>Ver clientes <Icono tipo="flecha" /></button></td>
              </tr>)}</tbody>
            </table>
          </section>
        </>}
        {vista === 'alta' && promotor && <>
          <div className="intro"><div><p className="eyebrow">GESTIÓN DE CARTERA</p><h1>Capturar cliente y crédito</h1><p>Envía el crédito al gerente para que lo active.</p></div></div>
          <form className="panel form" onSubmit={alta}>
            <h2>Datos del cliente</h2><div className="fields">
              <label>Nombre completo<input name="nombre" required maxLength={100} /></label>
              <label>Teléfono<input name="telefono" type="tel" pattern="[0-9]{10}" title="10 dígitos" placeholder="10 dígitos" required /></label>
              <label>Promotor<input value={perfil.responsable} readOnly /></label>
              <label>Banco<input value={perfil.banco} readOnly /></label>
            </div>
            <h2>Crédito inicial</h2><div className="fields">
              <label>Producto<select value={producto} onChange={e => elegirProducto(e.target.value)}>{demo.productos.map(p => <option key={p.nombre}>{p.nombre}</option>)}</select></label>
              <label>Plazo<select key={producto + '-plazo'} name="plazo">{plan.plazos.map(p => <option value={p} key={p}>{p} {producto === 'Diario' ? 'días hábiles' : 'pagos'}</option>)}</select></label>
              <label>Capital (MXN)<input type="number" name="capital" min="1" max="1000000" step=".01" value={capitalCapturado} onChange={e => capturarCapital(e.target.value)} required /></label>
              {plan.cuotas.length > 1 ? <label>Cuota por cada $1,000<select key={producto + '-tasa'} name="tasa">{plan.cuotas.map(c => <option value={c} key={c}>${c}</option>)}</select></label> :
                <label>{producto === 'Diario' ? 'Cuota diaria calculada' : 'Cuota calculada'}<input readOnly value={Number(capitalCapturado) >= 1 ? dinero.format(cuotaPorCapital(Number(capitalCapturado), plan.cuotas[0])) : ''} placeholder={dinero.format(plan.cuotas[0]) + ' por cada $1,000'} /></label>}
              <label>Fecha propuesta de desembolso<input type="date" name="inicio" defaultValue={hoy} required min="2020-01-01" max="2099-12-31" /></label>
            </div><p className="nota">Pagos de lunes a viernes, excepto los festivos configurados.</p>
            <div className="buttons"><button type="button" onClick={() => navegar('cartera')}>Cancelar</button><button className="primary">Guardar y solicitar activación</button></div>
          </form>
        </>}
        {vista === 'solicitudes' && <>
          <div className="intro"><div><p className="eyebrow">CRÉDITOS</p><h1>{promotor ? 'Mis solicitudes' : 'Activar créditos'}</h1>
            <p>{promotor ? 'Créditos enviados al gerente. Una vez activos aparecerán en Mi cartera.' : 'Revisa los créditos capturados por los promotores y activa los que correspondan.'}</p></div></div>
          <section className="panel scroll" aria-label="Solicitudes pendientes">
            <table className="mobile-cards" role="table" aria-label="Solicitudes de crédito"><thead><tr><th>Cliente</th>{!promotor && <th>Promotor</th>}<th>Producto</th><th>Capital</th><th>Plazo</th><th>Cuota</th><th>Inicio propuesto</th><th>Estado</th>{!promotor && <th>Acción</th>}</tr></thead>
              <tbody>{solicitudes.map(c => <tr key={c.id}><td><b>{c.nombre}</b><small>{c.id} · {c.telefono}</small></td>
                {!promotor && <td>{c.responsable}<small>{c.banco}</small></td>}<td data-label="Producto">{c.producto}</td><td data-label="Capital">{dinero.format(c.capital)}</td><td data-label="Plazo">{c.plazo} pagos</td>
                <td data-label="Cuota">{dinero.format(c.cuota)}</td><td data-label="Inicio propuesto">{fecha.format(new Date(c.inicio))}</td><td data-label="Estado"><span className="badge por-cobrar">Pendiente</span></td>
                {!promotor && <td><button className="accion" aria-label={'Activar crédito de ' + c.nombre} onClick={() => activar(c)}>Activar <Icono tipo="flecha" /></button></td>}
              </tr>)}</tbody></table>
            {!solicitudes.length && <p className="empty">Sin solicitudes pendientes.</p>}
          </section>
        </>}
        {vista === 'cobros' && <>
          <div className="intro"><div><p className="eyebrow">COBRANZA</p><h1>Movimientos</h1><p>Consulta los abonos registrados durante la demo.</p></div></div>
          <section className="panel scroll"><table className="mobile-cards" role="table" aria-label="Movimientos de cobranza"><thead><tr><th>Cliente</th><th>Fecha</th><th>Importe</th><th>Método</th></tr></thead><tbody>
            {historial.map((m, i) => <tr key={i}><td><b>{m.nombre}</b><small>{m.id}</small></td><td data-label="Fecha">{fecha.format(new Date(m.fecha))}</td><td data-label="Importe">{dinero.format(m.monto)}</td><td data-label="Método">{m.metodo}</td></tr>)}</tbody></table>
            {!historial.length && <p className="empty">Aún no hay pagos registrados en esta sesión.</p>}
          </section>
        </>}
        {vista === 'ajustes' && <>
          <div className="intro"><div><p className="eyebrow">CATÁLOGO</p><h1>Productos</h1><p>Plazos y cuotas disponibles para el alta de prueba.</p></div></div>
          <section className="panel scroll"><table className="mobile-cards" role="table" aria-label="Productos de crédito"><thead><tr><th>Producto</th><th>Plazo</th><th>Cuota por cada $1,000</th></tr></thead><tbody>
            {demo.productos.map(p => <tr key={p.nombre}><td><b>{p.nombre}</b></td><td data-label="Plazo">{p.plazos.join(' o ')} {p.nombre === 'Diario' ? 'días hábiles' : 'pagos'}</td><td data-label="Cuota por cada $1,000">{p.cuotas.map(c => dinero.format(c)).join(' o ')}</td></tr>)}</tbody></table>
            <footer>Pagos de lunes a viernes · Festivos de ejemplo: {demo.festivos.map(d => fecha.format(new Date(d))).join(', ')}</footer>
          </section>
        </>}
        <p className={aviso ? 'status' : 'visually-hidden'} role="status">{aviso}</p>
      </main>
    </div>
    <dialog id="pago" onClose={() => { seleccionarCobro(null); }}>
      {cobro && <form className="form" onSubmit={registrar} key={cobro.id}>
        <h2>Registrar pago</h2><p>{cobro.nombre} · {cobro.id}</p>
        <dl><div><dt>Cuota pendiente</dt><dd>{dinero.format(pendiente(cobro))}</dd></div><div><dt>Saldo actual</dt><dd>{dinero.format(cobro.saldo)}</dd></div></dl>
        <div className="fields">
          <label>Importe (MXN)<input name="monto" type="number" step=".01" min=".01" max={pendiente(cobro)} defaultValue={pendiente(cobro)} required /></label>
          <label>Fecha de pago<input name="fecha" type="date" defaultValue={hoy} required /></label>
          <label>Método<select name="metodo"><option>Efectivo</option><option>Transferencia</option></select></label>
        </div>
        {aviso && <p role="alert" className="error">{aviso}</p>}
        <div className="buttons"><button type="button" onClick={() => { avisar(''); document.getElementById('pago').close(); }}>Cancelar</button><button className="primary">Registrar pago</button></div>
      </form>}
    </dialog>
  </div>;
}

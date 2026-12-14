// Interfaz de la pagina de ventanillas: estado de la jornada, dibujo y reproductor.

const $ = (id) => document.getElementById(id);

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// ---------- Estado ----------

let vals = [];         // vals[1..n]: operaciones de cada ventanilla
let iniciales = [];    // valores con los que empezo la jornada
let fenwick = null;
let eventos = [];      // { ev, estado: 'pendiente' | 'animando' | 'listo' | 'error', resultado }
let modo = 'Q';
let anclaRango = null; // primer clic de un rango

let pasos = [];
let actual = 0;
let temporizador = null;

function iniciarJornada(jornada) {
  vals = jornada.vals.slice();
  iniciales = vals.slice();
  fenwick = new Fenwick(vals.length - 1);
  for (let i = 1; i < vals.length; i++) fenwick.actualizar(i, vals[i]);
  eventos = jornada.eventos.map((ev) => ({ ev, estado: 'pendiente' }));

  const n = fenwick.n;
  for (const id of ['campo-l', 'campo-r', 'campo-p']) $(id).max = n;
  $('campo-l').value = Math.min(2, n);
  $('campo-r').value = Math.min(7, n);
  $('campo-p').value = Math.min(3, n);
  anclaRango = null;
  mostrarError('');

  armarTablero(n);
  const paso = pasoInicial(fenwick, vals);
  paso.texto = eventos.length
    ? 'Jornada cargada. Ejecute el primer evento para ver cómo lo resuelve el árbol.'
    : 'Cada barra es un bloque del árbol: guarda la suma de las ventanillas que tiene encima.';
  mostrarPasos([paso], false);
  dibujarEventos();
}

// ---------- Eventos ----------

const textoEvento = (ev) => (ev.tipo === 'U' ? `U ${ev.p} ${ev.x}` : `Q ${ev.l} ${ev.r}`);

const describir = (ev) => (ev.tipo === 'U'
  ? `Ventanilla ${ev.p}: ${conSigno(ev.x)} operaciones`
  : `Total de las ventanillas ${ev.l} a ${ev.r}`);

// Aplica el evento al arbol y devuelve los pasos para animarlo
function aplicar(entrada) {
  const { ev } = entrada;
  if (ev.tipo === 'U') return pasosActualizar(fenwick, vals, ev.p, ev.x);
  const { pasos: lista, total } = pasosConsultar(fenwick, vals, ev.l, ev.r);
  entrada.resultado = total;
  return lista;
}

function cerrarAnimados() {
  for (const e of eventos) if (e.estado === 'animando') e.estado = 'listo';
}

function ejecutar(entrada) {
  cerrarAnimados();
  const lista = aplicar(entrada);
  entrada.estado = 'animando';
  mostrarPasos(lista, true);
  dibujarEventos();
}

function ejecutarNuevo(ev) {
  const error = errorEvento(vals, ev);
  mostrarError(error);
  if (error) return;
  const entrada = { ev };
  // Va antes de los pendientes, para que la bitacora respete el orden de ejecucion
  const k = eventos.findIndex((e) => e.estado === 'pendiente');
  eventos.splice(k === -1 ? eventos.length : k, 0, entrada);
  ejecutar(entrada);
}

const siguientePendiente = () => eventos.find((e) => e.estado === 'pendiente');

// Un evento cargado puede dejar de ser valido si se registraron otras operaciones antes
function descartarSiInvalido(entrada) {
  const error = errorEvento(vals, entrada.ev);
  if (!error) return false;
  entrada.estado = 'error';
  mostrarError(`No se aplicó ${textoEvento(entrada.ev)}. ${error}`);
  return true;
}

function ejecutarPendiente() {
  mostrarError('');
  const entrada = siguientePendiente();
  if (descartarSiInvalido(entrada)) dibujarEventos();
  else ejecutar(entrada);
}

function procesarTodos() {
  mostrarError('');
  cerrarAnimados();
  let aplicados = 0;
  for (let entrada = siguientePendiente(); entrada; entrada = siguientePendiente()) {
    if (descartarSiInvalido(entrada)) continue;
    aplicar(entrada);
    entrada.estado = 'listo';
    aplicados++;
  }
  const paso = pasoInicial(fenwick, vals);
  paso.texto = `Eventos procesados: ${aplicados}. Los resultados están en la bitácora.`;
  mostrarPasos([paso], false);
  dibujarEventos();
}

function dibujarEventos() {
  const pendientes = eventos.filter((e) => e.estado === 'pendiente');
  $('cola').hidden = pendientes.length === 0;
  if (pendientes.length) {
    $('cola-texto').textContent = `Eventos pendientes: ${pendientes.length}. Sigue ${textoEvento(pendientes[0].ev)}.`;
  }

  $('bitacora-vacia').hidden = eventos.length > 0;
  $('bitacora-tabla').hidden = eventos.length === 0;
  $('eventos').replaceChildren(...eventos.map((e, i) => {
    const conTotal = e.estado === 'listo' && e.ev.tipo === 'Q';
    const resultado = conTotal ? num(e.resultado) : {
      pendiente: 'Pendiente',
      animando: 'En curso',
      error: 'No aplicado',
      listo: 'Registrado',
    }[e.estado];
    const fila = crear('tr', e.estado === 'pendiente' ? 'pendiente' : '');
    fila.append(
      crear('td', '', i + 1),
      crear('td', '', textoEvento(e.ev)),
      crear('td', '', describir(e.ev)),
      crear('td', conTotal ? 'total' : '', resultado),
    );
    return fila;
  }));
}

// ---------- Tablero ----------

const SVG = 'http://www.w3.org/2000/svg';
let vistaVentanillas = [];
let vistaBloques = [];
let flechas = null;

function armarTablero(n) {
  const tablero = $('tablero');
  tablero.style.setProperty('--n', n);
  tablero.replaceChildren();
  vistaVentanillas = [];
  vistaBloques = [];

  for (let i = 1; i <= n; i++) {
    const boton = crear('button', 'ventanilla');
    boton.type = 'button';
    boton.style.gridColumn = i;
    boton.append(crear('span', 'rotulo', `V${i}`), crear('strong'), crear('span', 'signo'));
    boton.addEventListener('click', () => elegir(i));
    tablero.append(boton);
    vistaVentanillas[i] = boton;
  }

  // bit[i] ocupa las columnas que resume; cuanto mayor es lowbit(i), mas abajo va
  for (let i = 1; i <= n; i++) {
    const ancho = lowbit(i);
    const bloque = crear('div', 'bloque');
    bloque.style.gridColumn = `${inicioBloque(i)} / span ${ancho}`;
    bloque.style.gridRow = Math.log2(ancho) + 2;
    const nudo = crear('div', 'nudo');
    nudo.style.width = `${100 / ancho}%`;
    nudo.append(crear('span', '', `bit[${i}]`), crear('strong'));
    if (ancho > 1) bloque.append(crear('span', 'alcance', `V${inicioBloque(i)} a V${i}`));
    bloque.append(nudo);
    tablero.append(bloque);
    vistaBloques[i] = bloque;
  }

  flechas = document.createElementNS(SVG, 'svg');
  flechas.setAttribute('class', 'flechas');
  flechas.setAttribute('aria-hidden', 'true');
  tablero.append(flechas);
}

const SIGNOS = { mas: 'se suma', menos: 'se resta', rango: 'en el tramo', foco: 'registra' };

function dibujarTablero(paso) {
  for (let i = 1; i < vistaVentanillas.length; i++) {
    const marca = paso.ventanillas[i] || '';
    const valor = num(paso.vals[i]);
    const el = vistaVentanillas[i];
    el.className = `ventanilla ${marca} ${valor.length > 6 ? 'valor-largo' : ''}`;
    el.children[1].textContent = valor;
    el.children[2].textContent = SIGNOS[marca] || '';
    el.setAttribute('aria-label', `Ventanilla ${i}, ${valor} operaciones`);
  }

  for (let i = 1; i < vistaBloques.length; i++) {
    const el = vistaBloques[i];
    el.className = `bloque ${paso.bloques[i] || ''} ${paso.activo === i ? 'activo' : ''}`;
    el.querySelector('strong').textContent = num(paso.bit[i]);
    el.querySelector('.chip')?.remove();
    if (paso.chip?.i === i) el.append(crear('span', 'chip', paso.chip.texto));
  }

  marcarEleccion();
  dibujarFlechas(paso);
  if (paso.activo) acercar(vistaBloques[paso.activo].querySelector('.nudo'));
}

function caja(el) {
  const base = $('tablero').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - base.left + r.width / 2, arriba: r.top - base.top, abajo: r.bottom - base.top };
}

function dibujarFlechas(paso) {
  flechas.innerHTML = '<defs><marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>';
  paso.saltos.forEach(([de, a], k) => {
    const A = caja(vistaBloques[de].querySelector('.nudo'));
    const B = caja(vistaBloques[a].querySelector('.nudo'));
    const medio = (A.abajo + B.arriba) / 2;
    const linea = document.createElementNS(SVG, 'path');
    linea.setAttribute('d', `M${A.x} ${A.abajo}C${A.x} ${medio + 6} ${B.x} ${medio - 6} ${B.x} ${B.arriba - 3}`);
    linea.setAttribute('marker-end', 'url(#punta)');
    if (paso.tipo === 'saltar' && k === paso.saltos.length - 1) {
      linea.setAttribute('pathLength', '1');
      linea.setAttribute('class', 'nueva');
    }
    flechas.append(linea);
  });
}

// Con muchas ventanillas el tablero se desliza: mantiene a la vista el bloque activo
function acercar(el) {
  const marco = $('desliza');
  const r = el.getBoundingClientRect();
  const m = marco.getBoundingClientRect();
  if (r.left < m.left || r.right > m.right) {
    marco.scrollLeft += r.left + r.width / 2 - (m.left + m.width / 2);
  }
}

// ---------- Codigo, variables y binario ----------

function dibujarCodigo(paso) {
  const principal = paso.funciones.at(-1);
  $('codigo').replaceChildren(...paso.funciones.map((fn) => {
    const pre = crear('pre');
    CODIGO[fn].forEach((linea, i) => {
      let clase = '';
      if (paso.lineas[fn] === i) {
        // consultar queda en espera mientras se ejecuta prefijo
        clase = fn === principal || paso.lineas[principal] === undefined ? 'actual' : 'en-espera';
      }
      pre.append(crear('span', clase, linea));
    });
    return pre;
  }));

  $('variables').replaceChildren(...paso.variables.map(([nombre, valor]) => {
    const par = crear('div');
    par.append(crear('dt', '', nombre), crear('dd', '', valor));
    return par;
  }));
}

const BITS = 8;
const aBinario = (v) => (v & (2 ** BITS - 1)).toString(2).padStart(BITS, '0');

function dibujarBinario(b) {
  const zona = $('binario');
  if (!b) {
    zona.replaceChildren(crear('p', 'vacio', 'Cada salto depende del último bit encendido de pos. Aquí se ve la cuenta pos & -pos mientras el ciclo avanza.'));
    return;
  }
  const salto = lowbit(b.pos);
  const columna = BITS - 1 - Math.log2(salto);
  const tabla = crear('table');
  for (const [nombre, valor] of [[`pos = ${b.pos}`, b.pos], [`-pos = −${b.pos}`, -b.pos], [`pos & -pos = ${salto}`, salto]]) {
    const fila = crear('tr');
    fila.append(crear('th', '', nombre));
    [...aBinario(valor)].forEach((c, i) => fila.append(crear('td', i === columna ? 'bit' : '', c)));
    tabla.append(fila);
  }
  const cuenta = b.destino === undefined
    ? `bit[${b.pos}] resume ${salto} ${salto === 1 ? 'ventanilla' : 'ventanillas'}.`
    : `Siguiente pos: ${b.pos} ${b.signo} ${b.salto} = ${b.destino}`;
  zona.replaceChildren(tabla, crear('p', 'cuenta', cuenta));
}

// ---------- Reproductor ----------

function mostrarPasos(lista, reproducirYa) {
  pausar();
  pasos = lista;
  $('linea-tiempo').max = pasos.length - 1;
  irA(0);
  if (reproducirYa) reproducir();
}

function irA(k) {
  actual = Math.max(0, Math.min(k, pasos.length - 1));
  const paso = pasos[actual];
  dibujarTablero(paso);
  dibujarCodigo(paso);
  dibujarBinario(paso.binario);
  $('narracion').textContent = paso.texto;

  const ultimo = actual === pasos.length - 1;
  const unico = pasos.length === 1;
  $('linea-tiempo').value = actual;
  $('linea-tiempo').disabled = unico;
  $('contador').textContent = unico ? '' : `Paso ${actual + 1} de ${pasos.length}`;
  $('inicio').disabled = $('atras').disabled = actual === 0;
  $('adelante').disabled = $('final').disabled = ultimo;
  $('reproducir').disabled = unico;

  if (ultimo) {
    pausar();
    if (eventos.some((e) => e.estado === 'animando')) {
      cerrarAnimados();
      dibujarEventos();
    }
  }
}

function programar() {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    irA(actual + 1);
    if (temporizador) programar(); // irA pausa al llegar al ultimo paso
  }, Number($('velocidad').value));
}

function reproducir() {
  if (pasos.length < 2) return;
  if (actual === pasos.length - 1) irA(0);
  $('reproducir').classList.add('sonando');
  $('reproducir').setAttribute('aria-label', 'Pausar');
  programar();
}

function pausar() {
  clearTimeout(temporizador);
  temporizador = null;
  $('reproducir').classList.remove('sonando');
  $('reproducir').setAttribute('aria-label', 'Reproducir');
}

const alternar = () => (temporizador ? pausar() : reproducir());
const moverA = (k) => { pausar(); irA(k); };

// ---------- Formulario ----------

function mostrarError(texto) {
  $('error').textContent = texto || '';
  $('error').hidden = !texto;
}

function cambiarModo(nuevo) {
  modo = nuevo;
  anclaRango = null;
  document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === modo));
  document.querySelectorAll('[data-para]').forEach((l) => { l.hidden = l.dataset.para !== modo; });
  $('ejecutar').textContent = modo === 'Q' ? 'Consultar' : 'Registrar';
  mostrarError('');
  marcarEleccion();
}

// Clic en una ventanilla: en modo U la elige; en modo Q, dos clics marcan los extremos
function elegir(i) {
  if (modo === 'U') {
    $('campo-p').value = i;
  } else if (anclaRango === null) {
    anclaRango = i;
    $('campo-l').value = i;
    $('campo-r').value = i;
  } else {
    $('campo-l').value = Math.min(anclaRango, i);
    $('campo-r').value = Math.max(anclaRango, i);
    anclaRango = null;
  }
  mostrarError('');
  marcarEleccion();
}

// Campo vacio -> NaN, para que no se confunda con 0
const leerCampo = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));

function marcarEleccion() {
  const [a, b] = modo === 'U'
    ? [leerCampo('campo-p'), leerCampo('campo-p')]
    : [leerCampo('campo-l'), leerCampo('campo-r')];
  vistaVentanillas.forEach((el, i) => el.classList.toggle('elegida', i >= a && i <= b));
}

function mostrarErrorCarga(texto) {
  $('error-carga').textContent = texto;
  $('error-carga').hidden = !texto;
}

// Abre el cuadro con la jornada actual, para poder copiarla o corregirla
function abrirCarga() {
  const validos = eventos.filter((e) => e.estado !== 'error');
  $('texto-carga').value = [
    `${fenwick.n} ${validos.length}`,
    iniciales.slice(1).join(' '),
    ...validos.map((e) => textoEvento(e.ev)),
  ].join('\n');
  mostrarErrorCarga('');
  pausar();
  $('carga').showModal();
}

// ---------- Conexion con la pagina ----------

document.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
['campo-l', 'campo-r', 'campo-p'].forEach((id) => $(id).addEventListener('input', () => {
  anclaRango = null;
  marcarEleccion();
}));

$('formulario').addEventListener('submit', (e) => {
  e.preventDefault();
  anclaRango = null;
  ejecutarNuevo(modo === 'U'
    ? { tipo: 'U', p: leerCampo('campo-p'), x: leerCampo('campo-x') }
    : { tipo: 'Q', l: leerCampo('campo-l'), r: leerCampo('campo-r') });
});

$('cola-siguiente').addEventListener('click', ejecutarPendiente);
$('cola-todos').addEventListener('click', procesarTodos);
$('construir').addEventListener('click', () => {
  cerrarAnimados();
  dibujarEventos();
  mostrarPasos(pasosConstruir(vals), true);
});

$('inicio').addEventListener('click', () => moverA(0));
$('atras').addEventListener('click', () => moverA(actual - 1));
$('adelante').addEventListener('click', () => moverA(actual + 1));
$('final').addEventListener('click', () => moverA(pasos.length - 1));
$('reproducir').addEventListener('click', alternar);
$('linea-tiempo').addEventListener('input', (e) => moverA(Number(e.target.value)));
$('velocidad').addEventListener('change', () => { if (temporizador) programar(); });

// Teclado: flechas para avanzar y retroceder, espacio para reproducir o pausar
document.addEventListener('keydown', (e) => {
  if ($('carga').open || e.target.closest('input, select, textarea')) return;
  if (e.key === 'ArrowRight') moverA(actual + 1);
  else if (e.key === 'ArrowLeft') moverA(actual - 1);
  else if (e.key === ' ' && !e.target.closest('button, a')) alternar();
  else return;
  e.preventDefault();
});

$('abrir-carga').addEventListener('click', abrirCarga);
$('cancelar-carga').addEventListener('click', () => $('carga').close());
document.querySelectorAll('[data-ejemplo]').forEach((b) => b.addEventListener('click', () => {
  $('texto-carga').value = EJEMPLOS[b.dataset.ejemplo];
  mostrarErrorCarga('');
}));
$('form-carga').addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    const jornada = leerJornada($('texto-carga').value);
    $('carga').close();
    iniciarJornada(jornada);
  } catch (error) {
    mostrarErrorCarga(error.message);
  }
});
$('azar').addEventListener('click', () => {
  const n = leerCampo('azar-n');
  if (!Number.isInteger(n) || n < 1 || n > LIMITE.n) {
    mostrarErrorCarga(`Indique entre 1 y ${LIMITE.n} ventanillas.`);
    return;
  }
  $('carga').close();
  iniciarJornada(jornadaAlAzar(n));
});

new ResizeObserver(() => dibujarFlechas(pasos[actual])).observe($('tablero'));

iniciarJornada({ vals: [0, 5, 8, 4, 9, 6, 3, 7, 2], eventos: [] });

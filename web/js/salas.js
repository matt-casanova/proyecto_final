// Interfaz de la pagina de salas: plano editable, tabla memo, arbol de llamadas y pila.

const MAX_NODOS_ARBOL = 100; // con mas llamadas el arbol deja de ser legible

let casos = [];
let filas = 0;
let corrida = null;       // resultado de pasosSalas, o null si el plano cambio y falta resolver
let detalle = 'resumido';
let vista = 'tabla';

let vistaPlano = [];      // [fila] -> { numero, salas: [izq, der], campos: [izq, der] }
let vistaMemo = [];       // [fila][restantes][anterior] -> td
let vistaArbol = null;    // [id] -> { grupo, valor, rama }
let camino = null;

const reproductor = new Reproductor($('controles'), dibujar);

// indices de los pasos que se recorren segun el nivel de detalle
const indices = () => (detalle === 'resumido' ? corrida.resumidos : corrida.pasos.map((_, i) => i));

// ---------- Plano y datos ----------

function leerPlano() {
  const leer = (campo) => (campo.value.trim() === '' ? NaN : Number(campo.value));
  return {
    a: vistaPlano.map((f) => leer(f.campos[0])),
    b: vistaPlano.map((f) => leer(f.campos[1])),
    k: leerCampo('campo-k'),
  };
}

function ponerCaso({ a, b, k }) {
  filas = a.length;
  $('campo-k').value = k;
  armarPlano(a, b);
  reiniciar();
}

function armarPlano(a, b) {
  const plano = $('plano');
  plano.replaceChildren(crear('div', 'umbral', 'Entrada'));
  plano.style.gridTemplateRows = `var(--encabezado) repeat(${filas}, var(--alto)) 26px`;
  vistaPlano = a.map((_, i) => {
    const numero = crear('span', 'n-fila', i);
    numero.style.gridRow = i + 2;
    const campos = [];
    const salas = [a[i], b[i]].map((v, lado) => {
      const sala = crear('div', `sala ${lado ? 'der' : 'izq'}`);
      sala.style.gridRow = i + 2;
      sala.style.gridColumn = lado + 2;
      const campo = crear('input');
      campo.type = 'number';
      campo.min = 0;
      campo.max = LIMITE_SALAS.valor;
      campo.inputMode = 'numeric';
      campo.value = v;
      campo.setAttribute('aria-label', `Utilidad de la sala ${lado ? 'derecha' : 'izquierda'}, fila ${i}`);
      campo.addEventListener('input', reiniciar);
      campos.push(campo);
      sala.append(campo);
      return sala;
    });
    plano.append(numero, ...salas);
    return { numero, salas, campos };
  });
  const salida = crear('div', 'umbral salida', 'Salida');
  salida.style.gridRow = filas + 2;
  camino = crearSvg('svg', { class: 'camino', 'aria-hidden': 'true' });
  plano.append(salida, camino);
}

// El plano cambio: lo calculado ya no vale
function reiniciar() {
  corrida = null;
  vistaArbol = null;
  ponerError('error', '');
  $('campo-k').max = filas;
  $('cantidad-filas').textContent = filas;
  $('quitar-fila').disabled = filas === LIMITE_SALAS.minFilas;
  $('agregar-fila').disabled = filas === LIMITE_SALAS.maxFilas;
  const k = leerCampo('campo-k');
  armarMemo(Number.isInteger(k) && k >= 0 && k <= filas ? k : 0);
  $('marco-arbol').replaceChildren();
  mostrarVista();
  reproductor.cargar(1);
}

function cambiarFilas(delta) {
  const { a, b, k } = leerPlano();
  if (delta > 0) {
    a.push(5);
    b.push(5);
  } else {
    a.pop();
    b.pop();
  }
  // Un campo vacio o invalido se conserva vacio
  const texto = (v) => (Number.isNaN(v) ? '' : v);
  ponerCaso({ a: a.map(texto), b: b.map(texto), k: Number.isNaN(k) ? '' : Math.min(k, a.length) });
}

function resolverPlano() {
  const caso = leerPlano();
  const error = errorCaso(caso);
  ponerError('error', error);
  if (error) return;
  corrida = pasosSalas(caso.a, caso.b, caso.k);
  armarMemo(caso.k);
  armarArbol();
  mostrarVista();
  reproductor.cargar(indices().length, { reproducir: true });
}

// ---------- Dibujo de un paso ----------

function dibujar(k) {
  const indice = corrida ? indices()[k] : -1;
  const paso = corrida ? corrida.pasos[indice] : null;

  dibujarPlano(paso);
  dibujarTotales(paso);
  dibujarMemo(paso, indice);
  dibujarArbol(paso, indice);
  pintarCodigo($('codigo'), CODIGO_SALAS, paso?.lineas.main !== undefined ? ['resolver', 'main'] : ['main', 'resolver'], lineasDe(paso));
  dibujarPila(paso);
  $('narracion').textContent = paso
    ? paso.texto
    : 'Presione Resolver para ver cómo el algoritmo prueba cada opción y recuerda lo que ya calculó.';
}

// Mientras resolver esta en la pila, la linea del main queda en espera
const lineasDe = (paso) => (paso?.pila.length ? { main: 0, ...paso.lineas } : paso?.lineas ?? {});

function dibujarPlano(paso) {
  const nodos = corrida?.nodos;
  const marcos = paso ? paso.pila.map((m) => nodos[m.id]) : [];
  const actual = marcos.at(-1);

  // Lo decidido hasta aqui: cada llamada de la pila recuerda que hizo la fila previa
  const decisiones = paso?.decisiones ?? marcos.slice(1).map((n) => n.anterior);
  const explorando = marcos.length > 0 || paso?.tipo === 'ruta';

  vistaPlano.forEach(({ numero, salas }, fila) => {
    numero.classList.toggle('en-curso', actual?.fila === fila);
    salas.forEach((el, lado) => {
      let clase = '';
      if (decisiones[fila] === lado + 1) clase = 'cerrada';
      else if (explorando && fila >= decisiones.length) clase = 'indecisa';
      el.className = `sala ${lado ? 'der' : 'izq'} ${clase}`;
    });
  });

  // Opcion que se esta evaluando en la fila actual
  const opcion = { cerrarA: [0, 'probando'], trasA: [0, 'probando'], prohibidaA: [0, 'prohibida'], cerrarB: [1, 'probando'], trasB: [1, 'probando'], prohibidaB: [1, 'prohibida'] }[paso?.tipo];
  if (opcion) {
    const el = vistaPlano[actual.fila].salas[opcion[0]];
    el.classList.remove('indecisa');
    el.classList.add(opcion[1]);
  }

  dibujarCamino(paso?.camino);
}

function dibujarCamino(puntos) {
  camino.replaceChildren();
  if (!puntos) return;
  // La linea va por el lado interior de cada sala, para no tapar los numeros
  const centro = ([fila, lado]) => {
    const el = vistaPlano[fila].salas[lado];
    return [el.offsetLeft + el.offsetWidth * (lado ? 0.25 : 0.75), el.offsetTop + el.offsetHeight / 2];
  };
  const lista = puntos.map(centro);
  const mitad = vistaPlano[0].salas[0].offsetHeight / 2;
  const [x0, y0] = lista[0];
  const [x1, y1] = lista.at(-1);
  const trazo = [[x0, y0 - mitad], ...lista, [x1, y1 + mitad]];
  camino.append(crearSvg('path', { d: `M${trazo.map((p) => p.join(' ')).join('L')}`, pathLength: 1 }));
}

function dibujarTotales(paso) {
  const zona = $('totales');
  const { a, b } = leerPlano();
  const total = [...a, ...b].reduce((s, v) => s + v, 0);
  zona.replaceChildren('Utilidad total: ', crear('strong', '', Number.isNaN(total) ? '–' : num(total)));
  if (paso && !paso.pila.length) {
    zona.append(crear('br'), 'Queda abierta: ', crear('strong', '', num(corrida.respuesta)));
  }
}

// ---------- Tabla memo ----------

function armarMemo(k) {
  const tabla = $('memo');
  vistaMemo = [];
  if (k === 0) {
    tabla.replaceChildren(crear('caption', 'nota', 'Con 0 cierres no se usa la tabla: resolver devuelve 0 de inmediato.'));
    return;
  }
  const cabeza = crear('thead');
  const arriba = crear('tr');
  const abajo = crear('tr');
  for (let r = 1; r <= k; r++) {
    const th = crear('th', '', r === 1 ? 'restantes = 1' : r);
    th.colSpan = 3;
    arriba.append(th);
    for (let ant = 0; ant < 3; ant++) abajo.append(crear('th', '', ant));
  }
  cabeza.append(arriba, abajo);

  const cuerpo = crear('tbody');
  for (let f = 0; f < filas; f++) {
    const tr = crear('tr');
    vistaMemo[f] = [];
    for (let r = 1; r <= k; r++) {
      vistaMemo[f][r] = [0, 1, 2].map((ant) => {
        const td = crear('td');
        td.title = `memo[${f}][${r}][${ant}]`;
        tr.append(td);
        return td;
      });
    }
    cuerpo.append(tr);
  }
  tabla.replaceChildren(cabeza, cuerpo);
}

function dibujarMemo(paso, indice) {
  for (const fila of vistaMemo) {
    for (const grupo of fila) {
      grupo?.forEach((td) => { // restantes = 0 no tiene celda
        td.className = 'sin-calcular';
        td.textContent = '−1';
      });
    }
  }
  if (!paso) return;

  for (const c of corrida.escritas) {
    if (c.paso > indice) break; // estan en orden
    const td = vistaMemo[c.fila][c.restantes][c.anterior];
    td.className = 'lista';
    td.textContent = num(c.valor);
  }

  const celda = (n) => vistaMemo[n.fila]?.[n.restantes]?.[n.anterior];
  paso.pila.forEach((m, i) => {
    const nodo = corrida.nodos[m.id];
    const td = celda(nodo);
    if (!td) return;
    if (nodo.tipo === 'calculo' && nodo.fin > indice) td.className = 'en-pila';
    if (i === paso.pila.length - 1) {
      if (paso.tipo === 'reuso') td.className = 'reusada';
      td.classList.add('actual');
      if (vista === 'tabla') acercar($('marco-tabla'), td);
    }
  });

  paso.ruta?.forEach(([f, r, ant]) => { vistaMemo[f][r][ant].className = 'en-ruta'; });
}

// ---------- Arbol de llamadas ----------

const ARBOL = { ancho: 62, alto: 42, dx: 70, dy: 76, margen: 14 };
const RAMAS = ['abierta', 'izq.', 'der.'];

function armarArbol() {
  const { nodos } = corrida;
  vistaArbol = null;
  if (nodos.length > MAX_NODOS_ARBOL) return;

  // Las hojas se reparten de izquierda a derecha; cada padre se centra sobre sus hijos
  const hijos = nodos.map(() => []);
  nodos.forEach((n) => { if (n.padre !== null) hijos[n.padre].push(n.id); });
  const x = [];
  let hojas = 0;
  const ubicar = (id) => {
    if (hijos[id].length === 0) {
      x[id] = hojas++;
    } else {
      hijos[id].forEach(ubicar);
      x[id] = (x[hijos[id][0]] + x[hijos[id].at(-1)]) / 2;
    }
  };
  ubicar(0);

  const { ancho, alto, dx, dy, margen } = ARBOL;
  const px = (id) => margen + ancho / 2 + x[id] * dx;
  const py = (id) => margen + nodos[id].fila * dy;
  const W = 2 * margen + ancho + (hojas - 1) * dx;
  const H = 2 * margen + alto + Math.max(...nodos.map((n) => n.fila)) * dy;

  const svg = crearSvg('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Árbol con ${nodos.length} llamadas a resolver` });
  const ramas = crearSvg('g', {});
  const cajas = crearSvg('g', {});
  svg.append(ramas, cajas);

  vistaArbol = nodos.map((n) => {
    let rama = null;
    if (n.padre !== null) {
      const [x0, y0, x1, y1] = [px(n.padre), py(n.padre) + alto, px(n.id), py(n.id)];
      rama = crearSvg('g', { class: 'rama' });
      rama.append(
        crearSvg('path', { d: `M${x0} ${y0}L${x1} ${y1}` }),
        crearSvg('text', { x: x0 + (x1 - x0) * 0.68, y: y0 + (y1 - y0) * 0.68 + 4 }, RAMAS[n.anterior]),
      );
      ramas.append(rama);
    }
    const grupo = crearSvg('g', { class: 'nodo' });
    const valor = crearSvg('text', { class: 'valor', x: px(n.id), y: py(n.id) + 34 });
    grupo.append(
      crearSvg('rect', { x: px(n.id) - ancho / 2, y: py(n.id), width: ancho, height: alto, rx: 4 }),
      crearSvg('text', { x: px(n.id), y: py(n.id) + 16 }, `${n.fila}, ${n.restantes}, ${n.anterior}`),
      valor,
    );
    cajas.append(grupo);
    return { grupo, valor, rama };
  });

  $('marco-arbol').replaceChildren(svg);
  ajustarArbol();
}

function dibujarArbol(paso, indice) {
  if (!paso || !vistaArbol) return;
  corrida.nodos.forEach((n) => {
    const { grupo, valor, rama } = vistaArbol[n.id];
    const visible = n.inicio <= indice;
    const terminado = n.fin <= indice;
    const estado = !terminado ? 'en-pila' : { reuso: 'reuso', imposible: 'imposible' }[n.tipo] ?? 'lista';
    grupo.setAttribute('class', `nodo ${visible ? 'visible' : ''} ${estado} ${paso.nodo === n.id ? 'actual' : ''}`);
    rama?.setAttribute('class', `rama ${visible ? 'visible' : ''}`);
    valor.textContent = terminado ? perdida(n.valor) : '…';
  });
  if (vista === 'arbol' && paso.nodo !== null && !$('ajustar').checked) {
    acercar($('marco-arbol'), vistaArbol[paso.nodo].grupo);
  }
}

function ajustarArbol() {
  $('marco-arbol').querySelector('svg')?.classList.toggle('ajustado', $('ajustar').checked);
}

function mostrarVista() {
  document.querySelectorAll('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.vista === vista));
  $('vista-tabla').hidden = vista !== 'tabla';
  $('vista-arbol').hidden = vista !== 'arbol';
  $('zona-ajuste').hidden = vista !== 'arbol' || !vistaArbol;
  $('con-arbol').hidden = !vistaArbol;
  $('aviso-arbol').hidden = Boolean(vistaArbol);
  $('aviso-arbol').textContent = corrida
    ? `Este caso hace ${corrida.nodos.length} llamadas y el árbol se dibuja hasta con ${MAX_NODOS_ARBOL}. Use la tabla memo o pruebe con menos filas.`
    : 'Presione Resolver para dibujar el árbol.';
}

// ---------- Pila y variables ----------

function dibujarPila(paso) {
  const marcos = paso?.pila ?? [];
  $('pila').replaceChildren(...marcos.slice().reverse().map((m) => {
    const n = corrida.nodos[m.id];
    const li = crear('li', '', `resolver(${n.fila}, ${n.restantes}, ${n.anterior})`);
    li.append(crear('span', '', m.res === null ? '' : `res = ${perdida(m.res)}`));
    return li;
  }));

  let nota = '';
  if (!paso) nota = 'Aquí se ven las llamadas abiertas, con la actual arriba.';
  else if (paso.tipo === 'ruta' || paso.tipo === 'fin') nota = 'Paso extra de esta página: recorre la tabla para saber qué salas se cerraron. El programa en C++ solo imprime la utilidad.';
  else if (!marcos.length) nota = 'Todas las llamadas terminaron.';
  $('nota-pila').textContent = nota;

  const actual = marcos.length ? corrida.nodos[marcos.at(-1).id] : null;
  if (!actual) {
    pintarVariables($('variables'), []);
    return;
  }
  const { a, b } = leerPlano();
  const { res } = marcos.at(-1);
  const enPlano = actual.fila < filas;
  pintarVariables($('variables'), [
    ['fila', actual.fila],
    ['restantes', actual.restantes],
    ['anterior', actual.anterior],
    [`a[${actual.fila}]`, enPlano ? num(a[actual.fila]) : '–'],
    [`b[${actual.fila}]`, enPlano ? num(b[actual.fila]) : '–'],
    ['res', res === null ? '–' : perdida(res)],
  ]);
}

// ---------- Conexion con la pagina ----------

$('formulario').addEventListener('submit', (e) => {
  e.preventDefault();
  resolverPlano();
});
$('campo-k').addEventListener('input', reiniciar);
$('agregar-fila').addEventListener('click', () => cambiarFilas(1));
$('quitar-fila').addEventListener('click', () => cambiarFilas(-1));

document.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => {
  vista = b.dataset.vista;
  mostrarVista();
  dibujar(reproductor.k);
}));
$('ajustar').addEventListener('change', () => {
  ajustarArbol();
  dibujar(reproductor.k);
});

// Cambiar el detalle conserva el punto de la ejecucion en el que se esta
document.querySelectorAll('[data-detalle]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.detalle === detalle) return;
  const indice = corrida ? indices()[reproductor.k] : 0;
  const sonaba = Boolean(reproductor.temporizador);
  detalle = b.dataset.detalle;
  document.querySelectorAll('[data-detalle]').forEach((o) => o.setAttribute('aria-pressed', o === b));
  if (corrida) {
    const lista = indices();
    reproductor.cargar(lista.length, { desde: lista.findLastIndex((i) => i <= indice), reproducir: sonaba });
  }
}));

$('caso').addEventListener('change', () => ponerCaso(casos[$('caso').value]));

$('abrir-carga').addEventListener('click', () => {
  const { a, b, k } = leerPlano();
  const texto = (v) => (Number.isNaN(v) ? '?' : v);
  $('texto-carga').value = [`${filas} ${texto(k)}`, ...a.map((v, i) => `${texto(v)} ${texto(b[i])}`), '0 0'].join('\n');
  ponerError('error-carga', '');
  reproductor.pausar();
  $('carga').showModal();
});
$('cancelar-carga').addEventListener('click', () => $('carga').close());
document.querySelectorAll('[data-ejemplo]').forEach((b) => b.addEventListener('click', () => {
  $('texto-carga').value = EJEMPLOS_SALAS[b.dataset.ejemplo];
  ponerError('error-carga', '');
}));
$('form-carga').addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    cargarCasos(leerCasos($('texto-carga').value));
    $('carga').close();
  } catch (error) {
    ponerError('error-carga', error.message);
  }
});

function cargarCasos(lista) {
  casos = lista;
  $('zona-caso').hidden = casos.length < 2;
  $('caso').replaceChildren(...casos.map((_, i) => {
    const opcion = crear('option', '', `${i + 1} de ${casos.length}`);
    opcion.value = i;
    return opcion;
  }));
  ponerCaso(casos[0]);
}

cargarCasos(leerCasos(EJEMPLOS_SALAS[0]));

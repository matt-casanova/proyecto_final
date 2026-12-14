// Pasos de la animacion de Salas y lectura de casos con el formato del enunciado.

// Copia de dp.cpp, sin comentarios ni lineas en blanco y con sangria mas corta
const CODIGO_SALAS = {
  main: ["cout << total - resolver(0, k, 0) << '\\n';"],
  resolver: [
    'int resolver(int fila, int restantes, int anterior){',
    '  if(restantes==0) return 0;',
    '  if (restantes > N-fila) return inf;',
    '  if(memo[fila][restantes][anterior] != -1){',
    '    return memo[fila][restantes][anterior];',
    '  }',
    '  int res = resolver(fila+1,restantes,0);',
    '  if(anterior!=2){',
    '    res = min(a[fila] + resolver(fila+1,restantes-1,1),res);',
    '  }',
    '  if(anterior!=1){',
    '    res = min(b[fila]+ resolver(fila+1,restantes-1,2),res);',
    '  }',
    '  memo[fila][restantes][anterior] = res;',
    '  return res;',
    '}',
  ],
};

const LINEA_RESOLVER = {
  entrar: 0, cero: 1, imposible: 2, reuso: 4,
  saltar: 6, trasSaltar: 6,
  cerrarA: 8, trasA: 8, prohibidaA: 7,
  cerrarB: 11, trasB: 11, prohibidaB: 10,
  guardar: 13,
};

// Pasos que se ven en el modo resumido
const RESUMIDO = new Set(['reuso', 'guardar', 'total', 'ruta', 'fin']);

const perdida = (v) => (v >= INF ? '∞' : num(v));
const LADO = ['', 'la izquierda', 'la derecha'];
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

function narrar(tipo, d, nodo, sala) {
  const { fila, restantes, anterior } = nodo;
  const celda = `memo[${fila}][${restantes}][${anterior}]`;
  switch (tipo) {
    case 'entrar':
      if (fila === 0) return `¿Cuál es la menor utilidad que se pierde al cerrar ${plural(restantes, 'sala', 'salas')}? Se empieza en la fila 0.`;
      return `Quedan ${plural(restantes, 'cierre', 'cierres')} por hacer desde la fila ${fila}. La fila ${fila - 1} ${anterior === 0 ? 'no cerró nada' : `cerró ${LADO[anterior]}`}.`;
    case 'cero':
      return 'Ya no quedan cierres por hacer: no se pierde nada más. Devuelve 0.';
    case 'imposible':
      return `Cierres por hacer: ${restantes}. Filas disponibles: ${sala.N - fila}. Se cierra a lo sumo una sala por fila, así que no alcanza: devuelve inf.`;
    case 'reuso':
      return `${celda} ya vale ${perdida(d.valor)}. Se devuelve sin repetir el cálculo.`;
    case 'saltar':
      return `Primera opción: dejar abiertas las dos salas de la fila ${fila}.`;
    case 'trasSaltar':
      return d.res >= INF
        ? `Sin cerrar nada en la fila ${fila} no alcanzan las filas que quedan. Por ahora, res = inf.`
        : `Sin cerrar nada en la fila ${fila}, la pérdida es ${perdida(d.res)}.`;
    case 'cerrarA':
      return `Segunda opción: cerrar la izquierda de la fila ${fila}, que vale ${num(sala.a[fila])}.`;
    case 'cerrarB':
      return `Tercera opción: cerrar la derecha de la fila ${fila}, que vale ${num(sala.b[fila])}.`;
    case 'trasA':
    case 'trasB': {
      const v = tipo === 'trasA' ? sala.a[fila] : sala.b[fila];
      const lado = tipo === 'trasA' ? 'la izquierda' : 'la derecha';
      return d.resto >= INF
        ? `Cerrar ${lado} de la fila ${fila} no permite llegar a ${sala.k} cierres. La mejor opción sigue en ${perdida(d.res)}.`
        : `Cerrar ${lado} de la fila ${fila} pierde ${num(v)} + ${num(d.resto)} = ${num(v + d.resto)}. La mejor opción hasta ahora pierde ${perdida(d.res)}.`;
    }
    case 'prohibidaA':
      return `La fila ${fila - 1} cerró la derecha: cerrar aquí la izquierda bloquearía el paso en diagonal. Se descarta.`;
    case 'prohibidaB':
      return `La fila ${fila - 1} cerró la izquierda: cerrar aquí la derecha bloquearía el paso en diagonal. Se descarta.`;
    default: // guardar
      return `Cerrar ${plural(restantes, 'sala', 'salas')} desde la fila ${fila} pierde como mínimo ${perdida(d.res)}. Se guarda en ${celda}.`;
  }
}

// Ejecuta el DP y devuelve todo lo necesario para dibujar cualquier paso:
//   nodos    cada llamada a resolver, con el paso en que empieza y en el que termina
//   escritas cada celda de memo, con el paso en que se guarda
//   pasos    que linea, que llamada y que pila hay en cada momento
function pasosSalas(a, b, k) {
  const nodos = [];
  const escritas = [];
  const pasos = [];
  const pila = [];
  const sala = { a, b, k, N: a.length };

  const salas = new Salas(a, b, k, (tipo, d) => {
    if (tipo === 'entrar') {
      const nodo = { id: nodos.length, ...d, padre: pila.at(-1)?.id ?? null, inicio: pasos.length, fin: Infinity, valor: null, tipo: 'calculo' };
      nodos.push(nodo);
      pila.push({ id: nodo.id, res: null });
    }
    const marco = pila.at(-1);
    const nodo = nodos[marco.id];
    if (d.res !== undefined) marco.res = d.res;

    const paso = pasos.length;
    pasos.push({
      tipo,
      nodo: nodo.id,
      lineas: { resolver: LINEA_RESOLVER[tipo] },
      pila: pila.map((m) => ({ ...m })),
      texto: narrar(tipo, d, nodo, sala),
    });

    if (d.valor !== undefined) { // la llamada termina
      nodo.valor = d.valor;
      nodo.fin = paso;
      if (tipo !== 'guardar') nodo.tipo = tipo;
      else escritas.push({ fila: nodo.fila, restantes: nodo.restantes, anterior: nodo.anterior, paso, valor: d.valor });
      pila.pop();
    }
  });

  const minima = salas.resolver(0, k, 0);
  const total = [...a, ...b].reduce((s, v) => s + v, 0);
  const respuesta = total - minima;

  const cierre = (tipo, texto, extra = {}) => pasos.push({ tipo, nodo: null, lineas: { main: 0 }, pila: [], texto, ...extra });

  cierre('total', `Utilidad total ${num(total)} − pérdida mínima ${num(minima)} = ${num(respuesta)}. Es lo que imprime el programa.`);

  const decisiones = salas.reconstruir(k);
  const ruta = [];
  let restantes = k;
  let anterior = 0;
  for (let fila = 0; fila < sala.N && restantes > 0; fila++) {
    const eleccion = decisiones[fila];
    const valor = salas.consultar(fila, restantes, anterior);
    ruta.push([fila, restantes, anterior]);
    const inicio = `memo[${fila}][${restantes}][${anterior}] = ${num(valor)}`;
    let texto;
    if (eleccion === 0) {
      texto = `${inicio} es lo mismo que se pierde sin cerrar nada en la fila ${fila}: sus dos salas quedan abiertas.`;
    } else {
      const v = eleccion === 1 ? a[fila] : b[fila];
      texto = `${inicio} sale de ${num(v)} + ${num(valor - v)}: en la fila ${fila} se cierra ${LADO[eleccion]}.`;
      restantes--;
    }
    anterior = eleccion;
    cierre('ruta', texto, { lineas: {}, decisiones: decisiones.slice(0, fila + 1), ruta: ruta.slice() });
  }

  cierre('fin', k === 0
    ? `Con k = 0 no se cierra nada: quedan ${num(respuesta)} de utilidad.`
    : `Se ${k === 1 ? 'cierra 1 sala' : `cierran ${k} salas`}, quedan ${num(respuesta)} de utilidad y hay paso desde la entrada hasta la salida.`,
  { lineas: {}, decisiones, ruta, camino: caminoAbierto(decisiones) });

  const resumidos = [0];
  pasos.forEach((p, i) => { if (i > 0 && RESUMIDO.has(p.tipo)) resumidos.push(i); });

  return { nodos, escritas, pasos, resumidos, total, minima, respuesta, decisiones };
}

// ---------- Lectura de casos ----------

const LIMITE_SALAS = { minFilas: 3, maxFilas: 12, valor: 100, casos: 20 };

const EJEMPLOS_SALAS = [
  '6 4\n3 1\n2 1\n1 2\n1 3\n3 3\n0 0\n0 0',
  '4 3\n3 4\n1 1\n1 1\n5 6\n0 0',
  '10 5\n7 8\n4 9\n3 7\n5 9\n7 2\n10 3\n0 10\n3 2\n6 3\n7 9\n0 0',
];

const valorValido = (v) => Number.isInteger(v) && v >= 0 && v <= LIMITE_SALAS.valor;

// Devuelve el motivo por el que un caso no se puede resolver, o null si es valido
function errorCaso({ a, b, k }) {
  const N = a.length;
  const { minFilas, maxFilas, valor } = LIMITE_SALAS;
  if (N < minFilas || N > maxFilas) return `N debe estar entre ${minFilas} y ${maxFilas} para que el plano se pueda ver en pantalla.`;
  if (!Number.isInteger(k) || k < 0 || k > N) return `Las salas a cerrar deben estar entre 0 y ${N}, una por fila como máximo.`;
  for (let i = 0; i < N; i++) {
    if (!valorValido(a[i]) || !valorValido(b[i])) return `Las utilidades de la fila ${i} deben ser enteros entre 0 y ${valor}.`;
  }
  return null;
}

// Lee uno o varios casos hasta "0 0". Lanza Error con un mensaje para el usuario.
function leerCasos(texto) {
  const lector = crearLector(texto);
  const casos = [];

  while (lector.quedan() || casos.length === 0) {
    const n = lector.entero('N, la cantidad de filas');
    const k = lector.entero('k, la cantidad de salas a cerrar');
    if (n === 0 && k === 0) {
      if (lector.quedan()) throw new Error(`Sobran datos después de "0 0": "${lector.ver()}".`);
      if (casos.length === 0) throw new Error('No hay ningún caso antes de "0 0".');
      break;
    }
    const donde = `Caso ${casos.length + 1}: `;
    if (casos.length === LIMITE_SALAS.casos) throw new Error(`Se aceptan hasta ${LIMITE_SALAS.casos} casos.`);
    if (n < LIMITE_SALAS.minFilas || n > LIMITE_SALAS.maxFilas) {
      throw new Error(donde + errorCaso({ a: new Array(Math.max(0, Math.min(n, 99))), b: [], k }));
    }
    const a = [];
    const b = [];
    for (let i = 0; i < n; i++) {
      a.push(lector.entero(`la sala izquierda de la fila ${i}`));
      b.push(lector.entero(`la sala derecha de la fila ${i}`));
    }
    const error = errorCaso({ a, b, k });
    if (error) throw new Error(donde + error);
    casos.push({ a, b, k });
  }
  return casos;
}

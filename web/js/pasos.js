// Convierte una operacion del Fenwick en una lista de pasos para la animacion.
// Cada paso es una foto completa de lo que se dibuja: por eso se puede avanzar,
// retroceder o saltar a cualquier punto sin recalcular nada.

const CODIGO = {
  actualizar: [
    'void actualizar(int pos, long long x){',
    '    while(pos <= n){',
    '        bit[pos] += x;',
    '        pos += pos & -pos;',
    '    }',
    '}',
  ],
  consultar: [
    'long long consultar(int l, int r){',
    '    return prefijo(r) - prefijo(l - 1);',
    '}',
  ],
  prefijo: [
    'long long prefijo(int pos){',
    '    long long suma = 0;',
    '    while(pos > 0){',
    '        suma += bit[pos];',
    '        pos -= pos & -pos;',
    '    }',
    '    return suma;',
    '}',
  ],
};

const LINEA_ACTUALIZAR = { entrar: 0, condicion: 1, sumar: 2, saltar: 3, salir: 1 };
const LINEA_PREFIJO = { entrar: 1, condicion: 2, sumar: 3, saltar: 4, salir: 6 };

const lowbit = (i) => i & -i;
// Un solo formateador reutilizado: crear uno por llamada es muy lento
const FORMATO = new Intl.NumberFormat('es-BO', { useGrouping: 'always' });
const num = (v) => FORMATO.format(v).replace('-', '−');
const conSigno = (v) => (v > 0 ? '+' : '') + num(v);

// Ventanillas que resume bit[i]: desde i - lowbit(i) + 1 hasta i
const inicioBloque = (i) => i - lowbit(i) + 1;

function cobertura(i) {
  const desde = inicioBloque(i);
  return desde === i ? `solo la ventanilla ${i}` : `las ventanillas ${desde} a ${i}`;
}

function pasoInicial(fw, vals) {
  return {
    funciones: ['actualizar'],
    lineas: {},
    vals: vals.slice(),
    bit: fw.bit.slice(),
    ventanillas: {}, // i -> foco | mas | menos | rango
    bloques: {},     // i -> mas | menos | ambos | tocado
    activo: null,
    chip: null,
    saltos: [],
    binario: null,
    variables: [],
    texto: '',
  };
}

function pasosActualizar(fw, vals, p, x) {
  vals[p] += x;
  const pasos = [];
  const tocados = [];
  const saltos = [];
  let previo = fw.bit.slice();

  fw.actualizar(p, x, (tipo, d) => {
    let activo = d.pos <= fw.n ? d.pos : null;
    let pos = d.pos;
    let chip = null;
    let binario = { pos: d.pos };
    let texto;

    if (tipo === 'entrar') {
      texto = `La ventanilla ${p} registra ${conSigno(x)}. Hay que corregir cada bloque del árbol que la incluye, empezando por bit[${p}].`;
    } else if (tipo === 'condicion') {
      texto = `pos = ${d.pos} no supera n = ${fw.n}: el ciclo continúa.`;
    } else if (tipo === 'sumar') {
      tocados.push(d.pos);
      chip = { i: d.pos, texto: conSigno(x) };
      texto = `bit[${d.pos}] resume ${cobertura(d.pos)}. Pasa de ${num(previo[d.pos])} a ${num(fw.bit[d.pos])}.`;
      previo = fw.bit.slice();
    } else if (tipo === 'saltar') {
      pos = d.destino;
      activo = pos <= fw.n ? pos : null;
      if (activo) saltos.push([d.pos, d.destino]);
      binario = { pos: d.pos, salto: d.salto, destino: d.destino, signo: '+' };
      texto = `El último bit encendido de ${d.pos} vale ${d.salto}: pos pasa a ${d.pos} + ${d.salto} = ${d.destino}.`;
    } else {
      binario = null;
      texto = `pos = ${d.pos} supera n = ${fw.n}: termina. Bloques corregidos: ${tocados.length} (${tocados.map((i) => `bit[${i}]`).join(', ')}).`;
    }

    pasos.push({
      ...pasoInicial(fw, vals),
      tipo,
      funciones: ['actualizar'],
      lineas: { actualizar: LINEA_ACTUALIZAR[tipo] },
      ventanillas: { [p]: 'foco' },
      bloques: Object.fromEntries(tocados.map((i) => [i, 'tocado'])),
      activo,
      chip,
      saltos: saltos.slice(),
      binario,
      variables: [['pos', num(pos)], ['x', num(x)], ['n', num(fw.n)]],
      texto,
    });
  });

  return pasos;
}

function pasosConsultar(fw, vals, l, r) {
  const pasos = [];
  const bloques = {};
  const ventanillas = {};
  const resultado = { r: null, l: null };

  const agregar = (extra) => pasos.push({
    ...pasoInicial(fw, vals),
    funciones: ['consultar', 'prefijo'],
    ventanillas: { ...ventanillas },
    bloques: { ...bloques },
    ...extra,
  });

  const variables = (pos, suma) => [
    ['pos', pos === null ? '–' : num(pos)],
    ['suma', suma === null ? '–' : num(suma)],
    [`prefijo(${r})`, resultado.r === null ? '–' : num(resultado.r)],
    [`prefijo(${l - 1})`, resultado.l === null ? '–' : num(resultado.l)],
  ];

  // lado = 'r' para lo que suma, 'l' para lo que se descuenta
  const anotador = (lado) => {
    const inicio = lado === 'r' ? r : l - 1;
    const marca = lado === 'r' ? 'mas' : 'menos';
    const saltos = [];

    return (tipo, d) => {
      let activo = d.pos > 0 ? d.pos : null;
      let pos = d.pos;
      let chip = null;
      let binario = d.pos > 0 ? { pos: d.pos } : null;
      let texto;

      if (tipo === 'entrar') {
        texto = lado === 'r'
          ? `Primero, prefijo(${inicio}): todo lo acumulado desde la ventanilla 1 hasta la ${inicio}.`
          : l === 1
            ? 'Ahora, prefijo(0): no hay nada antes de la ventanilla 1, así que no se descuenta nada.'
            : `Ahora, prefijo(${inicio}): lo que está antes de la ventanilla ${l} y sobra.`;
      } else if (tipo === 'condicion') {
        texto = `pos = ${d.pos} es mayor que 0: el ciclo continúa.`;
      } else if (tipo === 'sumar') {
        bloques[d.pos] = bloques[d.pos] ? 'ambos' : marca;
        for (let i = inicioBloque(d.pos); i <= d.pos; i++) ventanillas[i] = marca;
        chip = { i: d.pos, texto: lado === 'r' ? 'suma' : 'resta' };
        texto = `bit[${d.pos}] resume ${cobertura(d.pos)} y vale ${num(fw.bit[d.pos])}. La suma llega a ${num(d.suma)}.`;
      } else if (tipo === 'saltar') {
        pos = d.destino;
        activo = pos > 0 ? pos : null;
        if (activo) saltos.push([d.pos, d.destino]);
        binario = { pos: d.pos, salto: d.salto, destino: d.destino, signo: '−' };
        texto = `El último bit encendido de ${d.pos} vale ${d.salto}: pos pasa a ${d.pos} − ${d.salto} = ${d.destino}.`;
      } else {
        resultado[lado] = d.suma;
        texto = `pos llegó a 0: prefijo(${inicio}) devuelve ${num(d.suma)}.`;
      }

      agregar({
        tipo,
        lineas: { consultar: 1, prefijo: LINEA_PREFIJO[tipo] },
        activo,
        chip,
        saltos: saltos.slice(),
        binario,
        variables: variables(pos, d.suma),
        texto,
      });
    };
  };

  agregar({
    tipo: 'inicio',
    lineas: { consultar: 1 },
    ventanillas: rango(l, r),
    variables: variables(null, null),
    texto: `Suma de las ventanillas ${l} a ${r} = prefijo(${r}) − prefijo(${l - 1}).`,
  });

  const total = fw.consultar(l, r, anotador('r'), anotador('l'));

  agregar({
    tipo: 'fin',
    lineas: { consultar: 1 },
    ventanillas: rango(l, r),
    variables: variables(null, null),
    texto: `${num(resultado.r)} − ${num(resultado.l)} = ${num(total)} operaciones entre las ventanillas ${l} y ${r}.`,
  });

  return { pasos, total };
}

function rango(l, r) {
  const marcas = {};
  for (let i = l; i <= r; i++) marcas[i] = 'rango';
  return marcas;
}

// Construccion inicial: n llamadas a actualizar. Solo se muestra el paso en que se suma.
function pasosConstruir(vals) {
  const n = vals.length - 1;
  const fw = new Fenwick(n);
  const parcial = new Array(n + 1).fill(0);
  const pasos = [];

  for (let i = 1; i <= n; i++) {
    for (const paso of pasosActualizar(fw, parcial, i, vals[i])) {
      if (paso.tipo !== 'sumar') continue;
      paso.vals = vals.slice();
      paso.variables.unshift(['ventanilla', num(i)]);
      paso.texto = `Ventanilla ${i}, valor ${num(vals[i])}. ${paso.texto}`;
      pasos.push(paso);
    }
  }

  const fin = pasoInicial(fw, vals);
  fin.texto = `Árbol construido con ${n} ${n === 1 ? 'llamada' : 'llamadas'} a actualizar.`;
  pasos.push(fin);
  return pasos;
}

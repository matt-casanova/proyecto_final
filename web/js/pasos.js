// Convierte una operacion del Fenwick en una lista de pasos para la animacion.
// Cada paso es una foto completa de lo que se dibuja: por eso se puede avanzar,
// retroceder o saltar a cualquier punto sin recalcular nada.

// Copia de "Fenwick Tree.cpp", sin lineas en blanco
const CODIGO = {
  mainU: ['actualizacion(p-1, v[p-1] + x);'],
  mainQ: ["cout << consulta(l,r) << '\\n';"],
  crear: [
    'void crear_fenwick_tree(int N){',
    '    ft.assign(N+1,0);',
    '    for(int i=1;i<=N;i++){',
    '        ft[i] += v[i-1];',
    '        if(i + bit_bajo(i) <= N){',
    '            ft[i + bit_bajo(i)] += ft[i];',
    '        }',
    '    }',
    '}',
  ],
  consulta: [
    'long long consulta(int a, int b){',
    '    if(a == 1){',
    '        int i = b;',
    '        long long acum = 0;',
    '        while(i > 0){',
    '            acum += ft[i];',
    '            i -= bit_bajo(i);',
    '        }',
    '        return acum;',
    '    }',
    '    else{',
    '        return consulta(1,b) - consulta(1,a-1);',
    '    }',
    '}',
  ],
  actualizacion: [
    'void actualizacion(int pos, long long val){',
    '    long long delta = val - v[pos];',
    '    v[pos] = val;',
    '    pos++;',
    '    while(pos <= N){',
    '        ft[pos] += delta;',
    '        pos += bit_bajo(pos);',
    '    }',
    '}',
  ],
};

const LINEA_CREAR = { vaciar: 1, propio: 3, pasar: 5, sinPadre: 4 };
const LINEA_CONSULTA = { iniciar: 3, condicion: 4, sumar: 5, saltar: 6, devolver: 8 };
const LINEA_DIVIDIR = 11;
const LINEA_ACTUALIZACION = { delta: 1, valor: 2, ajuste: 3, condicion: 4, sumar: 5, saltar: 6, salir: 4 };

// Ventanillas que resume ft[i]: desde i - bit_bajo(i) + 1 hasta i
const inicioBloque = (i) => i - bit_bajo(i) + 1;

function cobertura(i) {
  const desde = inicioBloque(i);
  return desde === i ? `solo la ventanilla ${i}` : `las ventanillas ${desde} a ${i}`;
}

function marcar(desde, hasta, marca) {
  const marcas = {};
  for (let i = desde; i <= hasta; i++) marcas[i] = marca;
  return marcas;
}

function pasoInicial(fw) {
  return {
    funciones: ['mainQ', 'consulta'],
    lineas: {},
    espera: {},        // funcion -> linea de una llamada que aguarda a otra (recursion)
    vals: [0, ...fw.v], // desde 1, como se numeran las ventanillas
    ft: fw.ft.slice(),
    ventanillas: {},   // i -> foco | lee | mas | menos | rango
    bloques: {},       // i -> mas | menos | ambos | tocado
    activo: null,
    chip: null,
    saltos: [],
    binario: null,
    variables: [],
    texto: '',
  };
}

// ---------- U p x ----------

function pasosActualizar(fw, p, x) {
  const pasos = [];
  const tocados = [];
  const saltos = [];
  const { N } = fw;
  const antes = fw.v[p - 1];
  const val = antes + x;
  let previo = fw.ft.slice();

  const agregar = (extra) => pasos.push({
    ...pasoInicial(fw),
    funciones: ['mainU', 'actualizacion'],
    ventanillas: { [p]: 'foco' },
    bloques: Object.fromEntries(tocados.map((i) => [i, 'tocado'])),
    saltos: saltos.slice(),
    ...extra,
  });

  agregar({
    tipo: 'inicio',
    lineas: { mainU: 0 },
    variables: [['p', num(p)], ['x', num(x)], [`v[${p - 1}]`, num(antes)]],
    texto: `La ventanilla ${p} registra ${conSigno(x)}. Como v empieza en 0, es v[${p - 1}], y su valor nuevo será ${num(antes)} ${x < 0 ? '−' : '+'} ${num(Math.abs(x))} = ${num(val)}.`,
  });

  fw.actualizacion(p - 1, val, (tipo, d) => {
    let { pos } = d;
    let activo = null;
    let chip = null;
    let binario = null;
    let texto;

    if (tipo === 'delta') {
      texto = `delta = ${num(val)} − ${num(antes)} = ${num(d.delta)}: es lo que cambió y lo que hay que sumar en el árbol.`;
    } else if (tipo === 'valor') {
      texto = `Se guarda el valor nuevo: v[${pos}] = ${num(val)}.`;
    } else if (tipo === 'ajuste') {
      activo = pos;
      binario = { nombre: 'pos', valor: pos };
      texto = `El árbol empieza en 1, así que pos pasa de ${pos - 1} a ${pos}. Se empieza por ft[${pos}].`;
    } else if (tipo === 'condicion') {
      activo = pos;
      binario = { nombre: 'pos', valor: pos };
      texto = `pos = ${pos} no supera N = ${N}: el ciclo continúa.`;
    } else if (tipo === 'sumar') {
      tocados.push(pos);
      activo = pos;
      chip = { i: pos, texto: conSigno(d.delta) };
      binario = { nombre: 'pos', valor: pos };
      texto = `ft[${pos}] resume ${cobertura(pos)}. Pasa de ${num(previo[pos])} a ${num(fw.ft[pos])}.`;
      previo = fw.ft.slice();
    } else if (tipo === 'saltar') {
      binario = { nombre: 'pos', valor: pos, signo: '+', destino: d.destino };
      texto = `bit_bajo(${pos}) = ${bit_bajo(pos)}: pos pasa a ${pos} + ${bit_bajo(pos)} = ${d.destino}.`;
      if (d.destino <= N) {
        saltos.push([pos, d.destino]);
        activo = d.destino;
      }
      pos = d.destino;
    } else {
      texto = `pos = ${pos} supera N = ${N}: termina. Bloques corregidos: ${tocados.length} (${tocados.map((i) => `ft[${i}]`).join(', ')}).`;
    }

    agregar({
      tipo,
      lineas: { mainU: 0, actualizacion: LINEA_ACTUALIZACION[tipo] },
      activo,
      chip,
      binario,
      variables: [['pos', num(pos)], ['val', num(val)], ['delta', num(d.delta)], ['N', num(N)]],
      texto,
    });
  });

  return pasos;
}

// ---------- Q l r ----------

function pasosConsultar(fw, l, r) {
  const pasos = [];
  const directa = l === 1; // consulta(1, r) no necesita partirse en dos
  const bloques = {};
  const ventanillas = {};
  const devueltos = [];    // lo que ya devolvio cada consulta(1, b)
  let saltos = [];

  const nombres = directa ? [] : [`consulta(1,${r})`, `consulta(1,${l - 1})`];
  const variables = (i, acum) => [
    ['i', i === null ? '–' : num(i)],
    ['acum', acum === null ? '–' : num(acum)],
    ...nombres.map((nombre, k) => [nombre, devueltos[k] === undefined ? '–' : num(devueltos[k])]),
  ];

  const agregar = (extra) => pasos.push({
    ...pasoInicial(fw),
    ventanillas: { ...ventanillas },
    bloques: { ...bloques },
    ...extra,
  });

  const total = fw.consulta(l, r, (tipo, d) => {
    if (tipo === 'dividir') {
      agregar({
        tipo,
        lineas: { mainQ: 0, consulta: LINEA_DIVIDIR },
        ventanillas: marcar(l, r, 'rango'),
        variables: variables(null, null),
        texto: `a = ${l} no es 1. La función se llama a sí misma dos veces: consulta(1,${r}) − consulta(1,${l - 1}).`,
      });
      return;
    }

    const resta = devueltos.length === 1; // la segunda llamada es la que se descuenta
    const marca = resta ? 'menos' : 'mas';
    let { i } = d;
    let activo = i > 0 ? i : null;
    let chip = null;
    let binario = i > 0 ? { nombre: 'i', valor: i } : null;
    let texto;

    if (tipo === 'iniciar') {
      saltos = [];
      if (directa) texto = `a = 1: se suma desde la ventanilla 1 hasta la ${d.b} recorriendo el árbol desde i = ${i}.`;
      else if (resta) texto = `Ahora consulta(1,${d.b}): lo que está antes de la ventanilla ${l} y sobra. Se empieza en i = ${i}.`;
      else texto = `Primero consulta(1,${d.b}): todo desde la ventanilla 1 hasta la ${d.b}. Se empieza en i = ${i}.`;
    } else if (tipo === 'condicion') {
      texto = `i = ${i} es mayor que 0: el ciclo continúa.`;
    } else if (tipo === 'sumar') {
      bloques[i] = bloques[i] ? 'ambos' : marca;
      Object.assign(ventanillas, marcar(inicioBloque(i), i, marca));
      chip = { i, texto: resta ? 'resta' : 'suma' };
      texto = `ft[${i}] resume ${cobertura(i)} y vale ${num(fw.ft[i])}. acum llega a ${num(d.acum)}.`;
    } else if (tipo === 'saltar') {
      binario = { nombre: 'i', valor: i, signo: '−', destino: d.destino };
      texto = `bit_bajo(${i}) = ${bit_bajo(i)}: i pasa a ${i} − ${bit_bajo(i)} = ${d.destino}.`;
      activo = d.destino > 0 ? d.destino : null;
      if (activo) saltos.push([i, d.destino]);
      i = d.destino;
    } else {
      devueltos.push(d.acum);
      texto = directa
        ? `i llegó a 0. Hay ${num(d.acum)} operaciones entre las ventanillas 1 y ${r}.`
        : `i llegó a 0: consulta(1,${d.b}) devuelve ${num(d.acum)}.`;
    }

    agregar({
      tipo,
      lineas: { mainQ: 0, consulta: LINEA_CONSULTA[tipo] },
      espera: directa ? {} : { consulta: LINEA_DIVIDIR },
      activo,
      chip,
      saltos: saltos.slice(),
      binario,
      variables: variables(i, d.acum),
      texto,
      ...(directa && tipo === 'devolver' ? { ventanillas: marcar(l, r, 'rango') } : {}),
    });
  });

  if (!directa) {
    agregar({
      tipo: 'fin',
      lineas: { mainQ: 0, consulta: LINEA_DIVIDIR },
      ventanillas: marcar(l, r, 'rango'),
      variables: variables(null, null),
      texto: `${num(devueltos[0])} − ${num(devueltos[1])} = ${num(total)} operaciones entre las ventanillas ${l} y ${r}.`,
    });
  }

  return { pasos, total };
}

// ---------- Construccion ----------

// Cada bloque se completa con su ventanilla y pasa su suma al siguiente que lo contiene
function pasosConstruir(v) {
  const pasos = [];
  const N = v.length;
  const listos = [];
  let previo = new Array(N + 1).fill(0);

  let fw = null;

  const anotar = (tipo, d, arbol) => {
    fw = arbol; // el constructor avisa antes de terminar, por eso pasa el arbol
    const { i, destino } = d;
    let extra;
    if (tipo === 'vaciar') {
      extra = { texto: `ft empieza con ${N + 1} ceros. La posición 0 no se usa.`, variables: [['N', num(N)]] };
    } else if (tipo === 'propio') {
      listos.push(i);
      extra = {
        ventanillas: { [i]: 'lee' },
        activo: i,
        chip: { i, texto: conSigno(v[i - 1]) },
        binario: { nombre: 'i', valor: i },
        texto: `ft[${i}] suma su propia ventanilla, v[${i - 1}] = ${num(v[i - 1])}. ${
          bit_bajo(i) === 1 ? 'Queda' : `Ya tenía ${num(previo[i])} de los bloques anteriores: queda`} completo con ${num(fw.ft[i])}.`,
      };
    } else if (tipo === 'pasar') {
      extra = {
        ventanillas: marcar(inicioBloque(i), i, 'lee'),
        activo: destino,
        chip: { i: destino, texto: conSigno(fw.ft[i]) },
        saltos: [[i, destino]],
        binario: { nombre: 'i', valor: i, signo: '+', destino, rotulo: 'Bloque que lo contiene' },
        texto: `${i} + bit_bajo(${i}) = ${destino}: ft[${i}] le pasa su suma a ft[${destino}], que va de ${num(previo[destino])} a ${num(fw.ft[destino])}.`,
      };
    } else {
      extra = {
        activo: i,
        binario: { nombre: 'i', valor: i, signo: '+', destino, rotulo: 'Bloque que lo contiene' },
        texto: `${i} + bit_bajo(${i}) = ${destino} supera N = ${N}: ningún bloque contiene a ft[${i}].`,
      };
    }
    pasos.push({
      ...pasoInicial(fw),
      tipo,
      funciones: ['crear'],
      lineas: { crear: LINEA_CREAR[tipo] },
      bloques: Object.fromEntries(listos.map((k) => [k, 'tocado'])),
      variables: i ? [['i', num(i)], ['bit_bajo(i)', num(bit_bajo(i))], ['N', num(N)]] : [],
      ...extra,
    });
    previo = fw.ft.slice();
  };

  fw = new Fenwick(v, anotar);

  pasos.push({
    ...pasoInicial(fw),
    tipo: 'fin',
    funciones: ['crear'],
    texto: `Árbol construido en una sola pasada: el ciclo dio ${N} ${N === 1 ? 'vuelta' : 'vueltas'}, una por ventanilla.`,
  });
  return pasos;
}

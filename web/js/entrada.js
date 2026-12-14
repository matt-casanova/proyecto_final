// Lectura y validacion de datos con el formato del enunciado.

const LIMITE = { n: 32, q: 200, valor: 1000000 };

const EJEMPLOS = [
  '5 4\n5 8 4 9 6\nQ 2 4\nU 3 6\nQ 2 4\nQ 1 5',
  '4 5\n10 20 30 40\nQ 1 4\nU 2 -5\nU 4 10\nQ 2 3\nQ 1 4',
  '3 3\n1000000 1000000 1000000\nU 1 1000000\nQ 1 3\nQ 2 2',
];

// Devuelve el motivo por el que un evento no se puede aplicar, o null si es valido
function errorEvento(vals, ev) {
  const n = vals.length - 1;
  const esVentanilla = (i) => Number.isInteger(i) && i >= 1 && i <= n;

  if (ev.tipo === 'U') {
    if (!esVentanilla(ev.p)) return `La ventanilla debe estar entre 1 y ${n}.`;
    if (!Number.isInteger(ev.x) || Math.abs(ev.x) > LIMITE.valor) {
      return 'La cantidad debe ser un entero entre −1.000.000 y 1.000.000.';
    }
    if (vals[ev.p] + ev.x < 0) {
      return `La ventanilla ${ev.p} quedaría en negativo: tiene ${num(vals[ev.p])} y se descuentan ${num(-ev.x)}.`;
    }
    return null;
  }

  if (!esVentanilla(ev.l) || !esVentanilla(ev.r)) return `Las ventanillas deben estar entre 1 y ${n}.`;
  if (ev.l > ev.r) return 'La primera ventanilla del rango no puede ser mayor que la última.';
  return null;
}

// Lanza Error con un mensaje para el usuario si el texto no cumple el formato
function leerJornada(texto) {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  let k = 0;

  const entero = (que) => {
    if (k >= partes.length) throw new Error(`Falta ${que}.`);
    const t = partes[k++];
    if (!/^[+-]?\d+$/.test(t)) throw new Error(`Se esperaba ${que} y se encontró "${t}".`);
    return Number(t);
  };

  const n = entero('N, la cantidad de ventanillas');
  const q = entero('Q, la cantidad de eventos');
  if (n < 1 || n > LIMITE.n) throw new Error(`N debe estar entre 1 y ${LIMITE.n} para que el árbol se pueda ver en pantalla.`);
  if (q < 0 || q > LIMITE.q) throw new Error(`Q debe estar entre 0 y ${LIMITE.q}.`);

  const vals = [0];
  for (let i = 1; i <= n; i++) {
    const a = entero(`el valor de la ventanilla ${i}`);
    if (a < 0 || a > LIMITE.valor) throw new Error(`El valor de la ventanilla ${i} debe estar entre 0 y 1.000.000.`);
    vals.push(a);
  }

  const eventos = [];
  const simulados = vals.slice(); // para comprobar que ninguna ventanilla quede negativa
  for (let i = 1; i <= q; i++) {
    if (k >= partes.length) throw new Error(`Se anunciaron ${q} eventos y solo hay ${i - 1}.`);
    const tipo = partes[k++].toUpperCase();
    let ev;
    if (tipo === 'U') ev = { tipo, p: entero(`la ventanilla del evento ${i}`), x: entero(`la cantidad del evento ${i}`) };
    else if (tipo === 'Q') ev = { tipo, l: entero(`el inicio del rango del evento ${i}`), r: entero(`el final del rango del evento ${i}`) };
    else throw new Error(`El evento ${i} debe empezar con U o Q, no con "${tipo}".`);

    const error = errorEvento(simulados, ev);
    if (error) throw new Error(`Evento ${i}: ${error}`);
    if (tipo === 'U') simulados[ev.p] += ev.x;
    eventos.push(ev);
  }

  if (k < partes.length) throw new Error(`Sobran datos después del evento ${q}: "${partes[k]}".`);
  return { vals, eventos };
}

function jornadaAlAzar(n) {
  const vals = [0];
  for (let i = 1; i <= n; i++) vals.push(Math.floor(Math.random() * 50));
  return { vals, eventos: [] };
}

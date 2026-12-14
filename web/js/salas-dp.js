// Problema de las salas: la misma recursion con memoizacion de dp.cpp.
//
// resolver(fila, restantes, anterior) = menor utilidad que se pierde al cerrar "restantes"
// salas desde "fila" en adelante. anterior: 0 = la fila previa no cerro nada,
// 1 = cerro la izquierda, 2 = cerro la derecha.
//
// "anotar" recibe cada instruccion ejecutada; con esos avisos se arma la animacion.

const INF = 100000000;

class Salas {
  constructor(a, b, k, anotar = () => {}) {
    this.a = a;
    this.b = b;
    this.N = a.length;
    this.anotar = anotar;
    this.memo = a.map(() => Array.from({ length: k + 1 }, () => [-1, -1, -1]));
  }

  resolver(fila, restantes, anterior) {
    const { a, b, N, memo, anotar } = this;
    anotar('entrar', { fila, restantes, anterior });

    if (restantes === 0) {
      anotar('cero', { valor: 0 });
      return 0;
    }
    if (restantes > N - fila) {
      anotar('imposible', { valor: INF });
      return INF;
    }
    if (memo[fila][restantes][anterior] !== -1) {
      anotar('reuso', { valor: memo[fila][restantes][anterior] });
      return memo[fila][restantes][anterior];
    }

    anotar('saltar', {});
    let res = this.resolver(fila + 1, restantes, 0);
    anotar('trasSaltar', { res });

    if (anterior !== 2) {
      anotar('cerrarA', { res });
      const resto = this.resolver(fila + 1, restantes - 1, 1);
      res = Math.min(a[fila] + resto, res);
      anotar('trasA', { res, resto });
    } else {
      anotar('prohibidaA', { res });
    }

    if (anterior !== 1) {
      anotar('cerrarB', { res });
      const resto = this.resolver(fila + 1, restantes - 1, 2);
      res = Math.min(b[fila] + resto, res);
      anotar('trasB', { res, resto });
    } else {
      anotar('prohibidaB', { res });
    }

    memo[fila][restantes][anterior] = res;
    anotar('guardar', { res, valor: res });
    return res;
  }

  // Igual que resolver, pero sin recursion: todo lo que hace falta ya esta en memo
  consultar(fila, restantes, anterior) {
    if (restantes === 0) return 0;
    if (restantes > this.N - fila) return INF;
    return this.memo[fila][restantes][anterior];
  }

  // Paso extra de la web (dp.cpp solo devuelve el numero): en cada fila busca que opcion
  // produjo el valor guardado. Devuelve un arreglo con 0, 1 o 2 por fila.
  reconstruir(k) {
    const decisiones = [];
    let restantes = k;
    let anterior = 0;
    for (let fila = 0; fila < this.N; fila++) {
      const valor = this.consultar(fila, restantes, anterior);
      let eleccion = 0;
      // Si hay empate da igual cual se elija: la utilidad final es la misma
      if (restantes > 0) {
        if (anterior !== 2 && this.a[fila] + this.consultar(fila + 1, restantes - 1, 1) === valor) eleccion = 1;
        else if (anterior !== 1 && this.b[fila] + this.consultar(fila + 1, restantes - 1, 2) === valor) eleccion = 2;
      }
      decisiones.push(eleccion);
      if (eleccion) restantes--;
      anterior = eleccion;
    }
    return decisiones;
  }
}

// Camino de la entrada a la salida por salas abiertas: lista de [fila, lado] con lado 0 o 1.
// Si la sala de abajo esta cerrada, la de al lado esta abierta: cerrarla seria una diagonal.
function caminoAbierto(decisiones) {
  const cerrada = (fila, lado) => decisiones[fila] === lado + 1;
  const desde = (lado) => {
    const camino = [[0, lado]];
    for (let fila = 1; fila < decisiones.length; fila++) {
      if (cerrada(fila, lado)) {
        lado = 1 - lado;
        camino.push([fila - 1, lado]);
      }
      camino.push([fila, lado]);
    }
    return camino;
  };
  // Se puede entrar por cualquiera de las dos que este abierta: gana la que gira menos
  return [0, 1].filter((lado) => !cerrada(0, lado)).map(desde).sort((p, q) => p.length - q.length)[0];
}
